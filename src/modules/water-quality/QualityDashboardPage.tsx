import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartFrame, axisTick, gridColor } from '../../components/charts.tsx'
import { KpiCard, PageHeader, Panel } from '../../components/page-header.tsx'
import { Badge, SimTag } from '../../components/ui/badge.tsx'
import { complianceLabel } from '../../config/labels.ts'
import { useDb, useWaterStore } from '../../store/useWaterStore.ts'
import { evaluatePoint } from '../../utils/compliance.ts'
import { formatNumber, formatPercent } from '../../utils/format.ts'
import { periodStart } from '../../utils/dates.ts'
import { qualitySeries, visibleMeasurements, visibleResources } from '../../utils/metrics.ts'
import { computeWqi } from '../../utils/wqi.ts'

export function QualityDashboardPage() {
  const db = useDb()
  const filters = useWaterStore((state) => state.filters)
  const resources = visibleResources(db, filters)
  const measurements = visibleMeasurements(db, filters)
  const samples = db.samples.filter((sample) => resources.some((resource) => resource.id === sample.resourceId))
  const standard = db.standards.find((item) => item.id === 'std-aep')
  const start = periodStart(db.asOf, filters.periodDays)
  const verdicts = resources.map((resource) => {
    const pointId = `sp-st-${resource.id}`
    const report = evaluatePoint({
      standard,
      thresholds: db.thresholds,
      parameters: db.parameters,
      measurements: db.measurements,
      resourceType: resource.type,
      pointId,
      periodStart: start,
      periodEnd: db.asOf,
    })
    return { resource, verdict: report.blockedReason ? 'not_evaluated' as const : report.verdict }
  })
  const method = db.wqiMethods[0]
  const scores = method ? resources.map((resource) => ({
    name: resource.name,
    score: computeWqi({ method, parameters: db.parameters, measurements: db.measurements, thresholds: db.thresholds, resourceId: resource.id, standardId: 'std-aep' }).score,
  })).filter((item) => item.score != null) : []
  const byRegion = db.regions.map((region) => ({
    name: region.code,
    ressources: resources.filter((resource) => resource.regionId === region.id).length,
  }))

  return (
    <div>
      <PageHeader title="Qualité de l'eau" description="Les comptes suivent la région, la ressource et la période. L'évaluation utilise le référentiel fictif WATER-DEMO-AEP et ne conclut pas à la potabilité." />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Ressources" value={formatNumber(resources.length)} tone="quality" />
        <KpiCard label="Points" value={formatNumber(db.samplingPoints.filter((point) => resources.some((resource) => resource.id === point.resourceId)).length)} />
        <KpiCard label="Mesures sur la période" value={formatNumber(measurements.length)} />
        <KpiCard label="Prélèvements" value={formatNumber(samples.length)} />
        <KpiCard label="Analyses liées" value={formatNumber(db.analyses.filter((analysis) => samples.some((sample) => sample.id === analysis.sampleId)).length)} />
        <KpiCard label="Conformes (fictif)" value={formatNumber(verdicts.filter((item) => item.verdict === 'compliant').length)} hint="Paramètres couverts seulement" />
        <KpiCard label="Non conformes" value={formatNumber(verdicts.filter((item) => item.verdict === 'non_compliant').length)} tone="danger" />
        <KpiCard label="Alertes qualité" value={formatNumber(db.alerts.filter((alert) => alert.status !== 'resolved' && (alert.domain === 'quality' || alert.domain === 'contamination')).length)} tone="warn" />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <ChartFrame title="Séries de la période" subtitle="Moyennes journalières validées">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={qualitySeries(db, filters)}>
              <CartesianGrid stroke={gridColor} vertical={false} />
              <XAxis dataKey="date" tick={axisTick} tickFormatter={(value) => String(value).slice(5)} />
              <YAxis tick={axisTick} />
              <Tooltip />
              <Line dataKey="turbidity" name="Turbidité" stroke="#6650b8" dot={false} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </ChartFrame>
        <ChartFrame title="Répartition par région" subtitle="Ressources visibles">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byRegion}>
              <CartesianGrid stroke={gridColor} vertical={false} />
              <XAxis dataKey="name" tick={axisTick} />
              <YAxis tick={axisTick} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="ressources" fill="#6650b8" />
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Évaluation du point principal" action={<Link to="/quality/compliance" className="text-sm text-brand">Détail</Link>}>
          <ul className="space-y-2 text-sm">
            {verdicts.slice(0, 8).map((item) => (
              <li key={item.resource.id} className="flex items-center justify-between gap-2">
                <Link to={`/quality/resources/${item.resource.id}`} className="hover:text-brand">{item.resource.name}</Link>
                <Badge tone={item.verdict === 'compliant' ? 'ok' : item.verdict === 'non_compliant' ? 'danger' : 'warn'}>{complianceLabel[item.verdict]}</Badge>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Scores fictifs IQE-DEMO" action={<SimTag />}>
          <ul className="space-y-2 text-sm">
            {scores.slice(0, 8).map((item) => (
              <li key={item.name} className="flex justify-between"><span>{item.name}</span><span className="tabular-nums">{formatNumber(item.score ?? 0, 0)} / 100</span></li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">Moyenne des ressources scorées : {scores.length ? formatPercent(scores.reduce((sum, item) => sum + (item.score ?? 0), 0) / scores.length, 0) : '—'}. Ce n'est pas un indice validé.</p>
        </Panel>
      </div>
    </div>
  )
}
