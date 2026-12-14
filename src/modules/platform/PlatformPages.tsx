import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartFrame, axisTick, gridColor } from '../../components/charts.tsx'
import { DataTable } from '../../components/data-table.tsx'
import { EmptyState, PageHeader, Panel } from '../../components/page-header.tsx'
import { Badge, FutureTag, SimTag } from '../../components/ui/badge.tsx'
import { Button } from '../../components/ui/button.tsx'
import { Field, SelectInput, TextArea, TextInput } from '../../components/ui/field.tsx'
import { apiConfig, apiRoutes } from '../../config/api.ts'
import { alertDomainLabel, alertStatusLabel, severityLabel } from '../../config/labels.ts'
import { futureModules } from '../../config/modules.ts'
import { useDb, useWaterStore } from '../../store/useWaterStore.ts'
import type { AlertStatus } from '../../types/domain.ts'
import { answerQuestion } from '../../utils/assistant.ts'
import { downloadText, toCsv } from '../../utils/csv.ts'
import { formatDateTime, formatNumber } from '../../utils/format.ts'
import { uid } from '../../utils/ids.ts'
import { roleLabels } from '../../utils/permissions.ts'
import { descriptive, demoLinearForecast, pearson } from '../../utils/stats.ts'

export function IotPage() {
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const [domain, setDomain] = useState('all')
  const stations = db.stations.filter((station) => domain === 'all' || station.domain === domain)
  return (
    <div>
      <PageHeader title="Stations et capteurs" description="Inventaire commun aux modules qualité et stockage. La simulation ajoute une mesure, elle n'interroge aucun équipement." actions={<SimTag />} />
      <SelectInput aria-label="Domaine" className="mb-3 max-w-xs" value={domain} onChange={(event) => setDomain(event.target.value)}>
        <option value="all">Tous</option>
        <option value="quality">Qualité</option>
        <option value="storage">Stockage</option>
        <option value="mixed">Mixte</option>
      </SelectInput>
      <DataTable rows={stations} rowKey={(row) => row.id} columns={[
        { key: 'n', header: 'Station', render: (row) => row.name },
        { key: 'd', header: 'Domaine', render: (row) => row.domain },
        { key: 's', header: 'État', render: (row) => row.status },
        { key: 'r', header: 'Ressource', render: (row) => <Link className="text-brand" to={`/quality/resources/${row.resourceId}`}>{db.resources.find((item) => item.id === row.resourceId)?.name}</Link> },
      ]} />
      <h2 className="mb-2 mt-6 text-sm font-semibold">Capteurs</h2>
      <DataTable rows={db.sensors.filter((sensor) => stations.some((station) => station.id === sensor.stationId))} rowKey={(row) => row.id} columns={[
        { key: 'n', header: 'Capteur', render: (row) => row.name },
        { key: 'k', header: 'Type', render: (row) => row.kind },
        { key: 'c', header: 'Connexion', render: (row) => <Badge tone={row.connection === 'online' ? 'ok' : row.connection === 'degraded' ? 'warn' : 'danger'}>{row.connection}</Badge> },
        { key: 'b', header: 'Batterie', render: (row) => row.batteryPct == null ? '—' : `${row.batteryPct} %` },
        { key: 'a', header: '', render: (row) => <Button size="sm" variant="secondary" onClick={() => commit('simulate', 'Mesure capteur simulée', (draft) => {
          const station = draft.stations.find((item) => item.id === row.stationId)
          const parameterId = row.parameterIds[0]
          const parameter = draft.parameters.find((item) => item.id === parameterId)
          if (!station || !parameter) return
          draft.measurements.push({ id: uid('usr'), parameterId, value: (parameter.plausibleMin + parameter.plausibleMax) / 2, unit: parameter.unit, timestamp: new Date().toISOString(), resourceId: station.resourceId, stationId: station.id, samplingPointId: null, infrastructureId: station.infrastructureId, location: station.location, source: 'sensor', validationStatus: 'pending', nature: 'simulated', suspect: false })
        })}>Simuler</Button> },
      ]} />
    </div>
  )
}

export function AnalyticsPage() {
  const db = useDb()
  const [leftId, setLeftId] = useState('par-turb')
  const [rightId, setRightId] = useState('par-do')
  const [resourceId, setResourceId] = useState('wr-lumen')
  const paired = useMemo(() => {
    const byDay = new Map<string, { left?: number; right?: number }>()
    for (const measurement of db.measurements) {
      if (measurement.resourceId !== resourceId || measurement.validationStatus !== 'validated') continue
      const day = measurement.timestamp.slice(0, 10)
      const slot = byDay.get(day) ?? {}
      if (measurement.parameterId === leftId) slot.left = measurement.value
      if (measurement.parameterId === rightId) slot.right = measurement.value
      byDay.set(day, slot)
    }
    return [...byDay.entries()].filter((entry) => entry[1].left != null && entry[1].right != null).sort(([a], [b]) => a.localeCompare(b))
  }, [db.measurements, leftId, rightId, resourceId])
  const xs = paired.map((entry) => entry[1].left ?? 0)
  const ys = paired.map((entry) => entry[1].right ?? 0)
  const correlation = pearson(xs, ys)
  const stats = descriptive(xs)
  return (
    <div>
      <PageHeader title="Analyses et statistiques" description="Statistiques descriptives et corrélation de Pearson. Une corrélation n'établit pas une causalité." />
      <div className="mb-3 grid gap-2 md:grid-cols-3">
        <Field label="Ressource"><SelectInput value={resourceId} onChange={(event) => setResourceId(event.target.value)}>{db.resources.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</SelectInput></Field>
        <Field label="Paramètre A"><SelectInput value={leftId} onChange={(event) => setLeftId(event.target.value)}>{db.parameters.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</SelectInput></Field>
        <Field label="Paramètre B"><SelectInput value={rightId} onChange={(event) => setRightId(event.target.value)}>{db.parameters.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</SelectInput></Field>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <Panel title="Observations appariées"><p className="text-lg font-semibold">{paired.length}</p></Panel>
        <Panel title="Moyenne de A"><p className="text-lg font-semibold">{stats.mean == null ? '—' : formatNumber(stats.mean, 2)}</p><p className="text-xs text-muted">Min {stats.min ?? '—'} · max {stats.max ?? '—'}</p></Panel>
        <Panel title="Pearson"><p className="text-lg font-semibold">{correlation == null ? 'Insuffisant' : formatNumber(correlation, 2)}</p></Panel>
      </div>
      <div className="mt-4">
        <ChartFrame title="Série du paramètre A" height={260}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={paired.map(([day, value]) => ({ day: day.slice(5), left: value.left }))}>
              <CartesianGrid stroke={gridColor} />
              <XAxis dataKey="day" tick={axisTick} interval={4} />
              <YAxis tick={axisTick} />
              <Tooltip />
              <Line dataKey="left" stroke="#6650b8" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartFrame>
      </div>
      <Button className="mt-3" variant="secondary" onClick={() => downloadText('correlation-demo.csv', toCsv([['jour', 'a', 'b'], ...paired.map(([day, value]) => [day, value.left ?? '', value.right ?? ''])]))}>Exporter</Button>
    </div>
  )
}

const models = [
  { id: 'mdl-anomaly', name: 'Détection d\'anomalies', target: 'Règles simples déjà appliquées dans le module qualité.' },
  { id: 'mdl-quality', name: 'Prévision de qualité', target: 'Extrapolation linéaire, non validée scientifiquement.' },
  { id: 'mdl-volume', name: 'Prévision de volume', target: 'Extrapolation du volume stocké.' },
  { id: 'mdl-shortage', name: 'Prévision de pénurie', target: 'Seuil de démonstration à 25 % de remplissage.' },
]

export function AiPage() {
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const [modelId, setModelId] = useState(models[1]?.id ?? '')
  const [resourceId, setResourceId] = useState('wr-lumen')
  return (
    <div>
      <PageHeader title="Intelligence artificielle" description="Catalogue de démonstration. Chaque résultat est simulé, explicable par la méthode affichée, et reste soumis à une validation humaine." actions={<SimTag />} />
      <div className="grid gap-3 md:grid-cols-2">
        {models.map((model) => <Panel key={model.id} title={model.name}><p className="text-sm text-muted">{model.target}</p></Panel>)}
      </div>
      <form className="mt-4 grid gap-2 md:grid-cols-[1fr_1fr_auto] md:items-end" onSubmit={(event) => {
        event.preventDefault()
        const values = db.measurements.filter((item) => item.resourceId === resourceId && item.parameterId === 'par-turb' && item.validationStatus === 'validated').slice(-20).map((item) => item.value)
        const forecast = demoLinearForecast(values, values.map((_, index) => String(index)), 7)
        const last = forecast.filter((point) => point.kind === 'forecast').at(-1)
        commit('simulate', 'Prédiction simulée enregistrée', (draft) => {
          draft.predictions.unshift({ id: uid('prd'), modelId, targetType: modelId === 'mdl-volume' || modelId === 'mdl-shortage' ? 'volume' : 'quality', targetId: resourceId, parameterId: 'par-turb', createdAt: new Date().toISOString(), horizonDays: 7, summary: last ? `Valeur extrapolée ${formatNumber(last.value, 2)}, bande ${formatNumber(last.low, 2)} à ${formatNumber(last.high, 2)}.` : 'Série insuffisante.', fictitious: true, uncertainty: 'Écart résiduel simulé, pas un intervalle de confiance.', validatedBy: null })
        })
      }}>
        <Field label="Modèle"><SelectInput value={modelId} onChange={(event) => setModelId(event.target.value)}>{models.map((model) => <option key={model.id} value={model.id}>{model.name}</option>)}</SelectInput></Field>
        <Field label="Ressource"><SelectInput value={resourceId} onChange={(event) => setResourceId(event.target.value)}>{db.resources.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</SelectInput></Field>
        <Button type="submit">Lancer</Button>
      </form>
      <div className="mt-4">
        <DataTable rows={db.predictions} rowKey={(row) => row.id} columns={[
          { key: 'm', header: 'Modèle', render: (row) => row.modelId },
          { key: 's', header: 'Résultat', render: (row) => row.summary },
          { key: 'u', header: 'Incertitude', render: (row) => row.uncertainty },
          { key: 'v', header: '', render: (row) => row.validatedBy ? 'Validée' : <Button size="sm" variant="secondary" onClick={() => commit('simulate', 'Prédiction validée par un humain', (draft) => {
            const target = draft.predictions.find((item) => item.id === row.id)
            if (target) target.validatedBy = draft.users.find((user) => user.id === draft.currentUserId)?.name ?? 'Opérateur'
          })}>Valider</Button> },
        ]} />
      </div>
    </div>
  )
}

export function ScenariosPage() {
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const [name, setName] = useState('Scénario de décision')
  const [kind, setKind] = useState('contamination')
  const [infraId, setInfraId] = useState('res-sidi')
  return (
    <div>
      <PageHeader title="Simulation et aide à la décision" description="Les scénarios enregistrés restent des hypothèses. La vue intégrée détaille les six parcours qualité-stockage." actions={<Link className="text-sm text-brand" to="/integrated">Ouvrir la vue intégrée</Link>} />
      <form className="mb-4 grid gap-2 md:grid-cols-4 md:items-end" onSubmit={(event) => {
        event.preventDefault()
        commit('simulate', 'Scénario de décision créé', (draft) => {
          draft.scenarios.unshift({ id: uid('scn'), name, kind, createdAt: new Date().toISOString(), assumptions: { infrastructureId: infraId }, results: { status: 'à comparer dans la vue intégrée' } })
        })
      }}>
        <Field label="Nom"><TextInput value={name} onChange={(event) => setName(event.target.value)} required /></Field>
        <Field label="Type"><SelectInput value={kind} onChange={(event) => setKind(event.target.value)}>
          <option value="contamination">Contamination</option>
          <option value="drawdown">Baisse des réserves</option>
          <option value="inflow">Hausse des apports</option>
          <option value="loss">Pertes</option>
          <option value="shortage">Pénurie</option>
          <option value="treatment">Traitement</option>
        </SelectInput></Field>
        <Field label="Infrastructure"><SelectInput value={infraId} onChange={(event) => setInfraId(event.target.value)}>{db.infrastructures.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</SelectInput></Field>
        <Button type="submit">Créer</Button>
      </form>
      <DataTable rows={db.scenarios} rowKey={(row) => row.id} columns={[
        { key: 'n', header: 'Scénario', render: (row) => row.name },
        { key: 'k', header: 'Type', render: (row) => row.kind },
        { key: 'r', header: 'Résultat', render: (row) => Object.entries(row.results).map(([key, value]) => `${key}: ${value}`).join(' · ') },
      ]} />
    </div>
  )
}

export function AlertsPage() {
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const [domain, setDomain] = useState('all')
  const [status, setStatus] = useState('all')
  const rows = db.alerts.filter((alert) => (domain === 'all' || alert.domain === domain) && (status === 'all' || alert.status === status))
  const move = (id: string, next: AlertStatus) => commit('alert.manage', 'Statut d\'alerte mis à jour', (draft) => {
    const alert = draft.alerts.find((item) => item.id === id)
    if (!alert) return
    alert.status = next
    if (next === 'acknowledged') alert.acknowledgedAt = new Date().toISOString()
    if (next === 'assigned') alert.assigneeId = draft.currentUserId
    if (next === 'resolved') alert.resolvedAt = new Date().toISOString()
  })
  return (
    <div>
      <PageHeader title="Alertes et risques" description="Centre commun : qualité, stockage, technique et alertes intermodules." />
      <div className="mb-3 grid gap-2 md:grid-cols-2">
        <SelectInput aria-label="Domaine" value={domain} onChange={(event) => setDomain(event.target.value)}>
          <option value="all">Tous les domaines</option>
          {Object.entries(alertDomainLabel).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </SelectInput>
        <SelectInput aria-label="Statut" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="all">Tous les statuts</option>
          {Object.entries(alertStatusLabel).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </SelectInput>
      </div>
      <DataTable rows={rows} rowKey={(row) => row.id} columns={[
        { key: 't', header: 'Alerte', render: (row) => row.title },
        { key: 'd', header: 'Domaine', render: (row) => alertDomainLabel[row.domain] },
        { key: 's', header: 'Gravité', render: (row) => <Badge tone={row.severity === 'critical' ? 'danger' : row.severity === 'warning' ? 'warn' : 'neutral'}>{severityLabel[row.severity]}</Badge> },
        { key: 'st', header: 'Statut', render: (row) => alertStatusLabel[row.status] },
        { key: 'a', header: '', render: (row) => (
          <span className="flex gap-1">
            <Button size="sm" variant="secondary" onClick={() => move(row.id, 'acknowledged')}>Accuser</Button>
            <Button size="sm" variant="secondary" onClick={() => move(row.id, 'assigned')}>Affecter</Button>
            <Button size="sm" onClick={() => move(row.id, 'resolved')}>Résoudre</Button>
          </span>
        ) },
      ]} />
    </div>
  )
}

export function AlertDetailPage() {
  const { id = '' } = useParams()
  const db = useDb()
  const alert = db.alerts.find((item) => item.id === id)
  if (!alert) return <EmptyState title="Alerte introuvable" />
  return (
    <div>
      <PageHeader title={alert.title} description={alert.message} />
      <Panel title={alertStatusLabel[alert.status]}>
        <p className="text-sm">{alertDomainLabel[alert.domain]} · {severityLabel[alert.severity]}</p>
        {alert.infrastructureId ? <p className="mt-2 text-sm"><Link className="text-brand" to={db.infrastructures.find((item) => item.id === alert.infrastructureId)?.kind === 'dam' ? `/storage/dams/${alert.infrastructureId}` : `/storage/reservoirs/${alert.infrastructureId}`}>Ouvrir l'infrastructure</Link></p> : null}
        {alert.resourceId ? <p className="mt-2 text-sm"><Link className="text-brand" to={`/quality/resources/${alert.resourceId}`}>Ouvrir la ressource</Link></p> : null}
      </Panel>
    </div>
  )
}

export function IncidentsPage() {
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [resourceId, setResourceId] = useState(db.resources[0]?.id ?? '')
  return (
    <div>
      <PageHeader title="Incidents et interventions" description="Création et suivi. Un incident peut être relié à une ressource et à son infrastructure de stockage." />
      <form className="mb-4 grid gap-2" onSubmit={(event) => {
        event.preventDefault()
        if (title.trim().length < 4 || description.trim().length < 8) return
        const infra = db.infrastructures.find((item) => item.resourceId === resourceId)
        commit('alert.manage', 'Incident créé', (draft) => {
          draft.incidents.unshift({ id: uid('inc'), code: `INC-U-${draft.incidents.length + 1}`, domain: 'cross', title: title.trim(), description: description.trim(), severity: 'warning', status: 'open', resourceId, infrastructureId: infra?.id ?? null, detectedAt: new Date().toISOString(), ownerId: draft.currentUserId, contaminationId: null, history: [{ at: new Date().toISOString(), status: 'open', by: 'Saisie', note: 'Création.' }] })
        })
        setTitle('')
        setDescription('')
      }}>
        <Field label="Titre"><TextInput value={title} onChange={(event) => setTitle(event.target.value)} required /></Field>
        <Field label="Ressource"><SelectInput value={resourceId} onChange={(event) => setResourceId(event.target.value)}>{db.resources.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</SelectInput></Field>
        <Field label="Description"><TextArea value={description} onChange={(event) => setDescription(event.target.value)} /></Field>
        <Button type="submit" className="w-fit">Créer l'incident</Button>
      </form>
      <DataTable rows={db.incidents} rowKey={(row) => row.id} columns={[
        { key: 'c', header: 'Code', render: (row) => row.code },
        { key: 't', header: 'Titre', render: (row) => row.title },
        { key: 'i', header: 'Ouvrage', render: (row) => row.infrastructureId ? <Link className="text-brand" to={db.infrastructures.find((item) => item.id === row.infrastructureId)?.kind === 'dam' ? `/storage/dams/${row.infrastructureId}` : `/storage/reservoirs/${row.infrastructureId}`}>{db.infrastructures.find((item) => item.id === row.infrastructureId)?.name}</Link> : '—' },
        { key: 's', header: 'Statut', render: (row) => row.status },
        { key: 'a', header: '', render: (row) => <Button size="sm" variant="secondary" onClick={() => commit('alert.manage', 'Incident avancé', (draft) => {
          const incident = draft.incidents.find((item) => item.id === row.id)
          if (!incident) return
          incident.status = incident.status === 'open' ? 'in_progress' : 'resolved'
          incident.history.push({ at: new Date().toISOString(), status: incident.status, by: 'Suivi', note: 'Changement de statut.' })
        })}>Avancer</Button> },
      ]} />
    </div>
  )
}

export function IncidentDetailPage() {
  const { id = '' } = useParams()
  const db = useDb()
  const incident = db.incidents.find((item) => item.id === id)
  if (!incident) return <EmptyState title="Incident introuvable" />
  return (
    <div>
      <PageHeader title={incident.title} description={incident.description} />
      <Panel title={incident.code}>
        <ol className="space-y-1 text-sm">{incident.history.map((entry) => <li key={`${entry.at}-${entry.status}`}>{formatDateTime(entry.at)} — {entry.status}. {entry.note}</li>)}</ol>
      </Panel>
    </div>
  )
}

export function ReportsPage() {
  const db = useDb()
  const [id, setId] = useState(db.reports[0]?.id ?? '')
  const report = db.reports.find((item) => item.id === id) ?? db.reports[0]
  return (
    <div>
      <PageHeader title="Rapports" description="Catalogue commun. L'export reprend la synthèse stockée, sans générer un document réglementaire." />
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <DataTable rows={db.reports} rowKey={(row) => row.id} onRow={(row) => setId(row.id)} columns={[
          { key: 't', header: 'Titre', render: (row) => row.title },
          { key: 'd', header: 'Domaine', render: (row) => row.domain },
          { key: 'k', header: 'Type', render: (row) => row.kind },
        ]} />
        {report ? (
          <Panel title={report.title}>
            <p className="text-sm">{report.summary}</p>
            <p className="mt-2 text-xs text-muted">{report.periodLabel} · {formatDateTime(report.createdAt)}</p>
            <Button className="mt-3" variant="secondary" onClick={() => downloadText(`${report.id}.csv`, toCsv([['titre', 'domaine', 'synthese'], [report.title, report.domain, report.summary]]))}>Exporter</Button>
          </Panel>
        ) : null}
      </div>
    </div>
  )
}

const prompts = [
  'Quelles sont les réserves disponibles ?',
  'Quels réservoirs présentent des anomalies de qualité ?',
  'Quels barrages ont un faible taux de remplissage ?',
  'Quels paramètres nécessitent une surveillance ?',
  'Quelles ressources alternatives sont disponibles ?',
  'Quels incidents sont encore actifs ?',
  'Quel est l\'impact potentiel d\'une contamination sur les réserves ?',
]

export function AssistantPage() {
  const db = useDb()
  const [question, setQuestion] = useState(prompts[0] ?? '')
  const [reply, setReply] = useState<ReturnType<typeof answerQuestion> | null>(null)
  return (
    <div>
      <PageHeader title="Assistant" description="Réponses limitées au jeu chargé. Si la question sort de ce périmètre, aucune valeur n'est inventée." actions={<SimTag />} />
      <form className="grid gap-2" onSubmit={(event) => { event.preventDefault(); setReply(answerQuestion(db, question)) }}>
        <Field label="Question"><TextArea value={question} onChange={(event) => setQuestion(event.target.value)} /></Field>
        <Button type="submit" className="w-fit">Interroger</Button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2">{prompts.map((prompt) => <Button key={prompt} size="sm" variant="secondary" onClick={() => { setQuestion(prompt); setReply(answerQuestion(db, prompt)) }}>{prompt}</Button>)}</div>
      {reply ? (
        <Panel title={reply.title}>
          <ul className="space-y-1 text-sm">{reply.lines.map((line) => <li key={line}>{line}</li>)}</ul>
          <div className="mt-3 flex flex-wrap gap-3">{reply.links.map((link) => <Link key={link.to + link.label} className="text-sm text-brand" to={link.to}>{link.label}</Link>)}</div>
        </Panel>
      ) : null}
    </div>
  )
}

export function AdminPage() {
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const resetDemo = useWaterStore((state) => state.resetDemo)
  return (
    <div>
      <PageHeader title="Administration" description={`${db.organization.name}. Le changement de rôle dans la barre haute est un contrôle de démonstration, pas une authentification.`} actions={<Button variant="danger" onClick={() => void resetDemo()}>Réinitialiser les données</Button>} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Utilisateurs">
          <ul className="space-y-2 text-sm">{db.users.map((user) => <li key={user.id}>{user.name} — {roleLabels[user.role]} — {user.email}</li>)}</ul>
        </Panel>
        <Panel title="Équipes">
          <ul className="space-y-2 text-sm">{db.teams.map((team) => <li key={team.id}>{team.name} · {team.memberIds.length} membres</li>)}</ul>
        </Panel>
        <Panel title="Statuts de prélèvement">
          {db.sampleStatuses.map((status) => (
            <label key={status.id} className="mb-2 block text-sm">
              {status.id}
              <TextInput className="mt-1" value={status.label} onChange={(event) => commit('admin.write', 'Libellé de statut modifié', (draft) => {
                const target = draft.sampleStatuses.find((item) => item.id === status.id)
                if (target) target.label = event.target.value
              })} />
            </label>
          ))}
        </Panel>
        <Panel title="Notifications">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={db.notificationPrefs.inApp} onChange={(event) => commit('admin.write', 'Préférence de notification', (draft) => { draft.notificationPrefs.inApp = event.target.checked })} /> Dans l'application</label>
          <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={db.notificationPrefs.email} onChange={(event) => commit('admin.write', 'Préférence de notification', (draft) => { draft.notificationPrefs.email = event.target.checked })} /> E-mail (simulé, non envoyé)</label>
          <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={db.notificationPrefs.criticalOnly} onChange={(event) => commit('admin.write', 'Préférence de notification', (draft) => { draft.notificationPrefs.criticalOnly = event.target.checked })} /> Critiques seulement</label>
        </Panel>
      </div>
      <div className="mt-4">
        <Panel title="Modules réservés">
          <ul className="space-y-2 text-sm">{futureModules.map((module) => <li key={module.id} className="flex items-center justify-between gap-3"><span>{module.name} — {module.note}</span><FutureTag /></li>)}</ul>
        </Panel>
      </div>
      <div className="mt-4">
        <Panel title="Intégrations et API">
          <p className="text-sm">Mode de données : {apiConfig.mode}. Base API : {apiConfig.baseUrl || 'non configurée'}.</p>
          <ul className="mt-2 space-y-1 text-sm">{db.integrations.map((item) => <li key={item.id}>{item.name} — {item.status}. {item.note}</li>)}</ul>
          <p className="mt-2 text-xs text-muted">Contrats préparés : {Object.values(apiRoutes).join(', ')}.</p>
        </Panel>
      </div>
      <div className="mt-4">
        <Panel title="Journal d'audit">
          <ul className="space-y-1 text-sm">{db.audit.slice(0, 12).map((event) => <li key={event.id}>{formatDateTime(event.at)} — {event.action}</li>)}</ul>
        </Panel>
      </div>
    </div>
  )
}
