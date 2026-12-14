import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartFrame, axisTick, gridColor } from '../../components/charts.tsx'
import { MapView } from '../../components/map-view.tsx'
import { DataTable } from '../../components/data-table.tsx'
import { PageHeader, Panel } from '../../components/page-header.tsx'
import { Badge, SimTag } from '../../components/ui/badge.tsx'
import { Button } from '../../components/ui/button.tsx'
import { Dialog } from '../../components/ui/dialog.tsx'
import { Field, SelectInput, TextArea, TextInput } from '../../components/ui/field.tsx'
import { complianceLabel } from '../../config/labels.ts'
import { useDb, useWaterStore } from '../../store/useWaterStore.ts'
import { downloadText, toCsv } from '../../utils/csv.ts'
import { evaluatePoint } from '../../utils/compliance.ts'
import { periodStart } from '../../utils/dates.ts'
import { formatDate, formatNumber, formatVolume } from '../../utils/format.ts'
import { uid } from '../../utils/ids.ts'
import { demoLinearForecast } from '../../utils/stats.ts'

export function ContaminationsPage() {
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState(db.contaminations[0]?.id ?? '')
  const event = db.contaminations.find((item) => item.id === selected) ?? db.contaminations[0]
  return (
    <div>
      <PageHeader title="Contaminations et pollution" description="Les volumes affectés sont des estimations de démonstration. Ils ne résultent pas d'un modèle de dispersion." actions={<Button onClick={() => setOpen(true)}>Déclarer un incident</Button>} />
      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <MapView
          markers={db.contaminations.map((item) => ({ id: item.id, lat: item.location.lat, lng: item.location.lng, label: item.type, color: item.resolutionStatus === 'resolved' ? '#167448' : '#c72e3a', to: `/quality/resources/${item.resourceId}`, detail: item.estimationMethod }))}
          zones={db.contaminations.filter((item) => item.resolutionStatus !== 'resolved').map((item) => ({ id: item.id, lat: item.location.lat, lng: item.location.lng, radiusM: item.radiusKm * 1000, label: `${item.type} — ${formatVolume(item.affectedVolumeM3)} estimés` }))}
          height={420}
        />
        <Panel title="Suivi">
          <SelectInput aria-label="Incident de contamination" value={event?.id ?? ''} onChange={(e) => setSelected(e.target.value)}>
            {db.contaminations.map((item) => <option key={item.id} value={item.id}>{item.type}</option>)}
          </SelectInput>
          {event ? (
            <div className="mt-3 space-y-2 text-sm">
              <p>Ressource : <Link className="text-brand" to={`/quality/resources/${event.resourceId}`}>{db.resources.find((item) => item.id === event.resourceId)?.name}</Link></p>
              <p>Infrastructure : {event.infrastructureId ? <Link className="text-brand" to={`/storage/reservoirs/${event.infrastructureId}`}>{db.infrastructures.find((item) => item.id === event.infrastructureId)?.name}</Link> : 'Non rattachée'}</p>
              <p>Volume potentiellement affecté : {formatVolume(event.affectedVolumeM3)}</p>
              <p className="text-muted">{event.estimationMethod}</p>
              <p>Actions : {event.correctiveActions}</p>
              <Badge tone={event.resolutionStatus === 'resolved' ? 'ok' : 'danger'}>{event.resolutionStatus}</Badge>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button size="sm" variant="secondary" onClick={() => commit('quality.write', 'Contamination prise en charge', (draft) => {
                  const target = draft.contaminations.find((item) => item.id === event.id)
                  if (!target) return
                  target.resolutionStatus = 'in_progress'
                  target.history.push({ at: new Date().toISOString(), note: 'Prise en charge enregistrée.' })
                })}>Prendre en charge</Button>
                <Button size="sm" onClick={() => commit('quality.write', 'Contamination clôturée', (draft) => {
                  const target = draft.contaminations.find((item) => item.id === event.id)
                  if (!target) return
                  target.resolutionStatus = 'resolved'
                  target.history.push({ at: new Date().toISOString(), note: 'Clôture de démonstration. Le volume affecté n\'est plus déduit.' })
                })}>Clôturer</Button>
              </div>
              <ol className="space-y-1 text-xs text-muted">{event.history.map((item) => <li key={item.at}>{formatDate(item.at)} — {item.note}</li>)}</ol>
            </div>
          ) : null}
        </Panel>
      </div>
      <ContaminationForm open={open} onClose={() => setOpen(false)} />
    </div>
  )
}

function ContaminationForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const [resourceId, setResourceId] = useState(db.resources[0]?.id ?? '')
  const [type, setType] = useState('Pollution accidentelle')
  const [actions, setActions] = useState('')
  const [fraction, setFraction] = useState(0.2)
  if (!open) return null
  const resource = db.resources.find((item) => item.id === resourceId)
  const infra = db.infrastructures.find((item) => item.resourceId === resourceId)
  return (
    <Dialog open={open} title="Déclaration de contamination" description="Le volume affecté est une fraction saisie du volume stocké. Ce n'est pas une dispersion." onClose={onClose} footer={<Button onClick={() => {
      if (actions.trim().length < 8) return
      const stored = infra?.volumeStoredM3 ?? 0
      const affected = Math.round(stored * Math.min(1, Math.max(0, fraction)))
      const ok = commit('quality.write', 'Contamination déclarée', (draft) => {
        const contaminationId = uid('cont')
        const incidentId = uid('inc')
        draft.incidents.unshift({ id: incidentId, code: `INC-U-${draft.incidents.length + 1}`, domain: 'cross', title: type, description: actions, severity: 'warning', status: 'open', resourceId, infrastructureId: infra?.id ?? null, detectedAt: new Date().toISOString(), ownerId: draft.currentUserId, contaminationId, history: [{ at: new Date().toISOString(), status: 'open', by: 'Saisie', note: 'Création depuis le module qualité.' }] })
        draft.contaminations.unshift({ id: contaminationId, incidentId, type, resourceId, infrastructureId: infra?.id ?? null, parameterIds: ['par-turb'], location: resource?.location ?? { lat: 31.8, lng: -7.2, label: '' }, severity: 'warning', detectedAt: new Date().toISOString(), radiusKm: 2, affectedVolumeM3: affected, estimationMethod: `Fraction de démonstration (${Math.round(fraction * 100)} % du volume stocké). Ce n'est pas un modèle de dispersion.`, responsibleId: draft.currentUserId, correctiveActions: actions, resolutionStatus: 'open', history: [{ at: new Date().toISOString(), note: 'Déclaration.' }] })
        draft.alerts.unshift({ id: uid('alt'), domain: 'cross', severity: 'warning', status: 'open', title: `Contamination — ${resource?.name ?? 'ressource'}`, message: `${formatVolume(affected)} potentiellement affectés. Alerte partagée qualité et stockage.`, createdAt: new Date().toISOString(), resourceId, infrastructureId: infra?.id ?? null, stationId: null, incidentId, assigneeId: null, acknowledgedAt: null, resolvedAt: null, simulated: true })
      })
      if (ok) onClose()
    }}>Enregistrer</Button>}>
      <div className="grid gap-3">
        <Field label="Ressource"><SelectInput value={resourceId} onChange={(event) => setResourceId(event.target.value)}>{db.resources.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</SelectInput></Field>
        <Field label="Type"><TextInput value={type} onChange={(event) => setType(event.target.value)} /></Field>
        <Field label="Fraction du volume stocké estimée affectée"><TextInput type="number" min={0} max={1} step={0.05} value={fraction} onChange={(event) => setFraction(Number(event.target.value))} /></Field>
        <Field label="Actions correctives"><TextArea value={actions} onChange={(event) => setActions(event.target.value)} /></Field>
      </div>
    </Dialog>
  )
}

export function TreatmentPage() {
  const db = useDb()
  const [facilityId, setFacilityId] = useState(db.facilities[0]?.id ?? '')
  const facility = db.facilities.find((item) => item.id === facilityId)
  const ops = db.treatmentOps.filter((item) => item.facilityId === facilityId)
  return (
    <div>
      <PageHeader title="Traitement de l'eau" description="Comparaison des mesures avant et après traitement. Aucune commande n'est envoyée aux installations." />
      <SelectInput aria-label="Installation" className="mb-3 max-w-md" value={facilityId} onChange={(event) => setFacilityId(event.target.value)}>
        {db.facilities.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </SelectInput>
      {facility ? (
        <Panel title={facility.name}>
          <p className="text-sm">Étapes : {facility.processSteps.join(' → ')}</p>
          <p className="mt-1 text-sm text-muted">Capacité nominale {formatNumber(facility.capacityM3PerDay, 0)} m³/j · {facility.status}</p>
          <Link className="mt-2 inline-block text-sm text-brand" to={`/quality/resources/${facility.resourceId}`}>Ressource associée</Link>
        </Panel>
      ) : null}
      <div className="mt-4 space-y-3">
        {ops.map((op) => (
          <Panel key={op.id} title={`Opération du ${formatDate(op.date)}`}>
            <DataTable pageSize={6} rows={op.before.map((before, index) => ({ id: `${op.id}-${before.parameterId}`, before, after: op.after[index] }))} rowKey={(row) => row.id} columns={[
              { key: 'p', header: 'Paramètre', render: (row) => db.parameters.find((parameter) => parameter.id === row.before.parameterId)?.name },
              { key: 'b', header: 'Avant', render: (row) => `${row.before.value} ${row.before.unit}` },
              { key: 'a', header: 'Après', render: (row) => row.after ? `${row.after.value} ${row.after.unit}` : '—' },
            ]} />
            <p className="mt-2 text-sm text-muted">{op.performanceNote}</p>
            {op.incident ? <p className="mt-1 text-sm text-warn">{op.incident}</p> : null}
          </Panel>
        ))}
      </div>
    </div>
  )
}

export function ReusePage() {
  const db = useDb()
  const filters = useWaterStore((state) => state.filters)
  const facilities = db.facilities.filter((item) => item.kind === 'wastewater')
  const resource = db.resources.find((item) => item.type === 'treated_effluent')
  const point = db.samplingPoints.find((item) => item.resourceId === resource?.id)
  const standard = db.standards.find((item) => item.usage === 'reuse')
  const aep = db.standards.find((item) => item.usage === 'aep')
  const reuse = resource && point && standard ? evaluatePoint({ standard, thresholds: db.thresholds, parameters: db.parameters, measurements: db.measurements, resourceType: resource.type, pointId: point.id, periodStart: periodStart(db.asOf, filters.periodDays), periodEnd: db.asOf }) : null
  const blocked = resource && point && aep ? evaluatePoint({ standard: aep, thresholds: db.thresholds, parameters: db.parameters, measurements: db.measurements, resourceType: resource.type, pointId: point.id, periodStart: periodStart(db.asOf, filters.periodDays), periodEnd: db.asOf }) : null
  return (
    <div>
      <PageHeader title="Eaux usées et réutilisation" description="L'effluent traité n'est évalué que sur le référentiel fictif de réutilisation. Le référentiel d'alimentation ne s'applique pas à ce type d'eau." />
      <div className="grid gap-3 md:grid-cols-2">
        {facilities.map((facility) => (
          <Panel key={facility.id} title={facility.name}>
            <p className="text-sm">{facility.processSteps.join(' → ')}</p>
            <p className="mt-2 text-sm text-muted">Débit nominal {formatNumber(facility.capacityM3PerDay, 0)} m³/j</p>
          </Panel>
        ))}
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <Panel title="Référentiel fictif de réutilisation">
          <Badge tone={reuse?.verdict === 'compliant' ? 'ok' : 'warn'}>{reuse ? complianceLabel[reuse.verdict] : 'Non évalué'}</Badge>
          <p className="mt-2 text-sm text-muted">{reuse?.disclaimer}</p>
        </Panel>
        <Panel title="Alimentation — non applicable">
          <p className="text-sm">{blocked?.blockedReason ?? 'Aucun blocage enregistré.'}</p>
        </Panel>
      </div>
    </div>
  )
}

export function QualityForecastsPage() {
  const db = useDb()
  const [resourceId, setResourceId] = useState('wr-lumen')
  const [parameterId, setParameterId] = useState('par-turb')
  const [horizon, setHorizon] = useState(14)
  const series = useMemo(() => {
    const rows = db.measurements.filter((item) => item.resourceId === resourceId && item.parameterId === parameterId && item.validationStatus === 'validated' && !item.suspect).slice(-30)
    return demoLinearForecast(rows.map((item) => item.value), rows.map((item) => item.timestamp.slice(5, 10)), horizon)
  }, [db.measurements, resourceId, parameterId, horizon])
  return (
    <div>
      <PageHeader title="Prévisions de qualité" description="Extrapolation linéaire de démonstration. Les bandes ne sont pas des intervalles de confiance et les valeurs ne sont pas des résultats scientifiques validés." actions={<SimTag />} />
      <div className="mb-3 grid gap-2 md:grid-cols-3">
        <Field label="Ressource"><SelectInput value={resourceId} onChange={(event) => setResourceId(event.target.value)}>{db.resources.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</SelectInput></Field>
        <Field label="Paramètre"><SelectInput value={parameterId} onChange={(event) => setParameterId(event.target.value)}>{db.parameters.filter((item) => item.status === 'active').map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</SelectInput></Field>
        <Field label="Horizon (jours)"><TextInput type="number" min={3} max={30} value={horizon} onChange={(event) => setHorizon(Number(event.target.value) || 7)} /></Field>
      </div>
      <ChartFrame title="Observations et extrapolation" simulated height={320}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={series}>
            <CartesianGrid stroke={gridColor} />
            <XAxis dataKey="label" tick={axisTick} interval="preserveStartEnd" />
            <YAxis tick={axisTick} />
            <Tooltip />
            <Area dataKey="high" stroke="none" fill="#6650b8" fillOpacity={0.08} />
            <Line dataKey="value" stroke="#6650b8" dot={false} strokeWidth={2} />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartFrame>
      <p className="mt-3 text-sm text-muted">Une hausse projetée de turbidité indique un besoin de surveillance, pas un besoin de traitement démontré.</p>
    </div>
  )
}

export function QualityReportsPage() {
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const reports = db.reports.filter((item) => item.domain === 'quality' || item.domain === 'combined')
  return (
    <div>
      <PageHeader title="Rapports qualité" description="Prévisualisation et export du texte de démonstration. Ce n'est pas un document réglementaire." actions={<Button variant="secondary" onClick={() => commit('quality.write', 'Bilan qualité enregistré', (draft) => {
        draft.reports.unshift({ id: uid('rpt'), title: 'Bilan périodique qualité', kind: 'Bilan', domain: 'quality', createdAt: new Date().toISOString(), resourceId: null, infrastructureId: null, periodLabel: '30 jours', summary: `${draft.anomalies.filter((item) => item.status === 'open').length} anomalies ouvertes, ${draft.contaminations.filter((item) => item.resolutionStatus !== 'resolved').length} contaminations non closes.` })
      })}>Générer un bilan</Button>} />
      <DataTable rows={reports} rowKey={(row) => row.id} columns={[
        { key: 'title', header: 'Rapport', render: (row) => row.title },
        { key: 'kind', header: 'Type', render: (row) => row.kind },
        { key: 'date', header: 'Date', render: (row) => formatDate(row.createdAt) },
        { key: 'summary', header: 'Synthèse', render: (row) => row.summary },
        { key: 'export', header: '', render: (row) => <Button size="sm" variant="secondary" onClick={() => downloadText(`${row.id}.csv`, toCsv([['titre', 'synthese'], [row.title, row.summary]]))}>Exporter</Button> },
      ]} />
    </div>
  )
}
