import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { DataTable } from '../../components/data-table.tsx'
import { Notice, PageHeader, Panel } from '../../components/page-header.tsx'
import { Badge, SimTag } from '../../components/ui/badge.tsx'
import { Button } from '../../components/ui/button.tsx'
import { Field, SelectInput } from '../../components/ui/field.tsx'
import { FICTITIOUS_STANDARD_NOTICE, anomalyRuleLabel, complianceLabel } from '../../config/labels.ts'
import { useDb, useWaterStore } from '../../store/useWaterStore.ts'
import { evaluatePoint } from '../../utils/compliance.ts'
import { periodStart } from '../../utils/dates.ts'
import { detectAnomalies } from '../../utils/anomalies.ts'
import { computeWqi } from '../../utils/wqi.ts'
import { uid } from '../../utils/ids.ts'
import { formatNumber } from '../../utils/format.ts'

export function StandardsPage() {
  const db = useDb()
  const [id, setId] = useState(db.standards[0]?.id ?? '')
  const standard = db.standards.find((item) => item.id === id)
  const rows = db.thresholds.filter((threshold) => threshold.standardId === id)
  return (
    <div>
      <PageHeader title="Normes et référentiels" description={FICTITIOUS_STANDARD_NOTICE} />
      <SelectInput aria-label="Référentiel" className="mb-3 max-w-md" value={id} onChange={(event) => setId(event.target.value)}>
        {db.standards.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </SelectInput>
      {standard ? (
        <Panel title={standard.name}>
          <p className="text-sm">{standard.issuer} · {standard.version} · application {standard.effectiveDate}</p>
          <p className="mt-1 text-sm">Document : {standard.document}</p>
          <p className="mt-1 text-sm">Types d'eau : {standard.waterTypes.join(', ') || 'aucun'}</p>
          <p className="mt-2 text-xs text-muted">{standard.disclaimer}</p>
        </Panel>
      ) : null}
      <div className="mt-4">
        <DataTable rows={rows} rowKey={(row) => row.id} columns={[
          { key: 'p', header: 'Paramètre', render: (row) => db.parameters.find((parameter) => parameter.id === row.parameterId)?.name },
          { key: 'min', header: 'Minimum', render: (row) => row.min ?? '—' },
          { key: 'max', header: 'Maximum', render: (row) => row.max ?? '—' },
          { key: 'unit', header: 'Unité', render: (row) => row.unit },
          { key: 'c', header: 'Condition', render: (row) => row.condition },
        ]} />
      </div>
      <p className="mt-3 text-sm text-muted">Lorsqu'un paramètre n'a pas de seuil dans le référentiel choisi, l'évaluation le laisse « non évalué ».</p>
    </div>
  )
}

export function CompliancePage() {
  const db = useDb()
  const filters = useWaterStore((state) => state.filters)
  const commit = useWaterStore((state) => state.commit)
  const [standardId, setStandardId] = useState('std-aep')
  const [resourceId, setResourceId] = useState(filters.resourceId === 'all' ? 'wr-meknes' : filters.resourceId)
  const resource = db.resources.find((item) => item.id === resourceId)
  const points = db.samplingPoints.filter((point) => point.resourceId === resourceId)
  const [pointId, setPointId] = useState(points[0]?.id ?? '')
  const standard = db.standards.find((item) => item.id === standardId)
  const activePoint = points.some((point) => point.id === pointId) ? pointId : points[0]?.id ?? ''
  const report = resource ? evaluatePoint({
    standard,
    thresholds: db.thresholds,
    parameters: db.parameters,
    measurements: db.measurements,
    resourceType: resource.type,
    pointId: activePoint,
    periodStart: periodStart(db.asOf, filters.periodDays),
    periodEnd: db.asOf,
  }) : null
  return (
    <div>
      <PageHeader title="Évaluation de la conformité" description="Comparaison avec un référentiel fictif. Une eau n'est jamais déclarée potable à partir de ce calcul." actions={<Button onClick={() => {
        if (!report || !resource || !standard) return
        commit('quality.write', 'Rapport de conformité de démonstration enregistré', (draft) => {
          draft.reports.unshift({ id: uid('rpt'), title: `Conformité ${resource.name}`, kind: 'Conformité', domain: 'quality', createdAt: new Date().toISOString(), resourceId: resource.id, infrastructureId: null, periodLabel: `${filters.periodDays} jours`, summary: `${complianceLabel[report.verdict]}. ${report.disclaimer}` })
          draft.assessments.unshift({ id: uid('ass'), resourceId: resource.id, samplingPointId: activePoint, standardId: standard.id, usage: standard.usage, assessedAt: new Date().toISOString(), verdict: report.verdict, rows: report.rows, note: report.blockedReason ?? report.disclaimer })
        })
      }}>Enregistrer l'évaluation</Button>} />
      <div className="mb-3 grid gap-2 md:grid-cols-3">
        <Field label="Référentiel"><SelectInput value={standardId} onChange={(event) => setStandardId(event.target.value)}>{db.standards.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</SelectInput></Field>
        <Field label="Ressource"><SelectInput value={resourceId} onChange={(event) => { setResourceId(event.target.value); setPointId('') }}>{db.resources.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</SelectInput></Field>
        <Field label="Point"><SelectInput value={activePoint} onChange={(event) => setPointId(event.target.value)}>{points.map((point) => <option key={point.id} value={point.id}>{point.name}</option>)}</SelectInput></Field>
      </div>
      {report?.blockedReason ? <Notice>{report.blockedReason}</Notice> : null}
      {report && !report.blockedReason ? (
        <>
          <div className="mb-3"><Badge tone={report.verdict === 'compliant' ? 'ok' : report.verdict === 'non_compliant' ? 'danger' : 'warn'}>{complianceLabel[report.verdict]}</Badge></div>
          <DataTable rows={report.rows} rowKey={(row) => row.parameterId} columns={[
            { key: 'p', header: 'Paramètre', render: (row) => db.parameters.find((parameter) => parameter.id === row.parameterId)?.name },
            { key: 'v', header: 'Valeur', render: (row) => row.value ?? '—' },
            { key: 't', header: 'Seuil fictif', render: (row) => row.thresholdLabel },
            { key: 'g', header: 'Écart', render: (row) => row.gap ?? '—' },
            { key: 's', header: 'Statut', render: (row) => complianceLabel[row.verdict] },
          ]} />
          <p className="mt-3 text-xs text-muted">{report.disclaimer}</p>
        </>
      ) : null}
    </div>
  )
}

export function IndicesPage() {
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const [methodId, setMethodId] = useState(db.wqiMethods[0]?.id ?? '')
  const [resourceId, setResourceId] = useState('wr-khenifra')
  const method = db.wqiMethods.find((item) => item.id === methodId)
  const [weights, setWeights] = useState<Record<string, number>>(method?.weights ?? {})
  const active = method ? { ...method, weights } : null
  const result = active ? computeWqi({ method: active, parameters: db.parameters, measurements: db.measurements, thresholds: db.thresholds, resourceId, standardId: 'std-aep' }) : null
  const comparison = db.wqiMethods[0] ? db.resources.slice(0, 12).map((resource) => ({ name: resource.name.replace('Retenue ', ''), score: computeWqi({ method: db.wqiMethods[0]!, parameters: db.parameters, measurements: db.measurements, thresholds: db.thresholds, resourceId: resource.id, standardId: 'std-aep' }).score ?? 0 })) : []
  return (
    <div>
      <PageHeader title="Indices de qualité" description="Scores fictifs. Ils expliquent un calcul de démonstration et ne remplacent pas une méthode validée." actions={<SimTag />} />
      <div className="mb-3 grid gap-2 md:grid-cols-2">
        <Field label="Méthode"><SelectInput value={methodId} onChange={(event) => { const next = db.wqiMethods.find((item) => item.id === event.target.value); setMethodId(event.target.value); setWeights(next?.weights ?? {}) }}>{db.wqiMethods.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</SelectInput></Field>
        <Field label="Ressource"><SelectInput value={resourceId} onChange={(event) => setResourceId(event.target.value)}>{db.resources.map((resource) => <option key={resource.id} value={resource.id}>{resource.name}</option>)}</SelectInput></Field>
      </div>
      {result ? (
        <Panel title={result.score == null ? 'Score non calculé' : `${formatNumber(result.score, 0)} / 100`}>
          <p className="text-sm text-muted">{result.explanation}</p>
          <ul className="mt-3 space-y-2 text-sm">
            {result.terms.map((term) => (
              <li key={term.parameterId} className="grid gap-2 md:grid-cols-[1fr_120px_80px]">
                <span>{term.name} — {term.explanation}</span>
                <input aria-label={`Poids ${term.name}`} type="number" min={0} step={0.05} className="h-8 rounded border border-line px-2" value={weights[term.parameterId] ?? 0} onChange={(event) => setWeights({ ...weights, [term.parameterId]: Number(event.target.value) })} />
                <span className="tabular-nums">{term.score == null ? 'manquant' : formatNumber(term.score, 0)}</span>
              </li>
            ))}
          </ul>
          <Button className="mt-3" variant="secondary" onClick={() => method && commit('quality.write', 'Pondérations de l\'indice fictif enregistrées', (draft) => {
            const target = draft.wqiMethods.find((item) => item.id === method.id)
            if (target) target.weights = weights
          })}>Enregistrer les pondérations</Button>
        </Panel>
      ) : null}
      <div className="mt-4 h-72 rounded-xl border border-line bg-surface p-3 shadow-card">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={comparison}>
            <XAxis dataKey="name" hide />
            <YAxis />
            <Tooltip />
            <Bar dataKey="score" fill="#6650b8" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export function AnomaliesPage() {
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const [rule, setRule] = useState('all')
  const rows = db.anomalies.filter((anomaly) => rule === 'all' || anomaly.rule === rule)
  return (
    <div>
      <PageHeader title="Détection des anomalies" description="Règles simples de démonstration : seuil fictif, variation brusque, plage vraisemblable, trou de série, incohérence salinité/conductivité." actions={<Button variant="secondary" onClick={() => commit('quality.write', 'Détection relancée', (draft) => { draft.anomalies = detectAnomalies(draft) })}>Relancer</Button>} />
      <SelectInput aria-label="Règle" className="mb-3 max-w-xs" value={rule} onChange={(event) => setRule(event.target.value)}>
        <option value="all">Toutes les règles</option>
        {Object.entries(anomalyRuleLabel).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </SelectInput>
      <DataTable rows={rows} rowKey={(row) => row.id} columns={[
        { key: 'rule', header: 'Règle', render: (row) => anomalyRuleLabel[row.rule] },
        { key: 'summary', header: 'Détail', render: (row) => row.summary },
        { key: 'status', header: 'Statut', render: (row) => row.status },
        { key: 'actions', header: '', render: (row) => (
          <span className="flex gap-1">
            <Button size="sm" variant="secondary" onClick={() => commit('quality.write', 'Anomalie confirmée', (draft) => { const target = draft.anomalies.find((item) => item.id === row.id); if (target) target.status = 'confirmed' })}>Confirmer</Button>
            <Button size="sm" variant="secondary" onClick={() => commit('quality.write', 'Anomalie rejetée', (draft) => { const target = draft.anomalies.find((item) => item.id === row.id); if (target) target.status = 'rejected' })}>Rejeter</Button>
            <Button size="sm" onClick={() => commit('alert.manage', 'Alerte créée depuis une anomalie', (draft) => {
              draft.alerts.unshift({ id: uid('alt'), domain: 'quality', severity: row.severity, status: 'open', title: `Anomalie ${row.rule}`, message: row.summary, createdAt: new Date().toISOString(), resourceId: row.resourceId, infrastructureId: row.infrastructureId, stationId: row.stationId, incidentId: null, assigneeId: null, acknowledgedAt: null, resolvedAt: null, simulated: true })
            })}>Alerte</Button>
          </span>
        ) },
      ]} />
      <p className="mt-3 text-sm"><Link className="text-brand" to="/incidents">Créer un incident depuis le centre des incidents</Link></p>
    </div>
  )
}
