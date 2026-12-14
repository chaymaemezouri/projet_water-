import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartFrame, axisTick, gridColor } from '../../components/charts.tsx'
import { MapView } from '../../components/map-view.tsx'
import { KpiCard, PageHeader, Panel } from '../../components/page-header.tsx'
import { Badge } from '../../components/ui/badge.tsx'
import { SelectInput } from '../../components/ui/field.tsx'
import { usageLabel } from '../../config/labels.ts'
import { useDb, useWaterStore } from '../../store/useWaterStore.ts'
import { formatNumber, formatPercent, formatVolume } from '../../utils/format.ts'
import { qualitySeries, recommendations, supervision, usageRows, visibleInfras, volumeSeries } from '../../utils/metrics.ts'
import type { UsageCode } from '../../types/domain.ts'

export function DashboardPage() {
  const db = useDb()
  const filters = useWaterStore((state) => state.filters)
  const [usage, setUsage] = useState<UsageCode>('aep')
  const stats = supervision(db, filters, usage)
  const volumes = volumeSeries(db, filters).map((point) => ({ ...point, hm3: point.stored / 1_000_000 }))
  const quality = qualitySeries(db, filters)
  const rows = usageRows(db, filters, usage)
  const markers = visibleInfras(db, filters).map((infra) => ({
    id: infra.id,
    lat: infra.location.lat,
    lng: infra.location.lng,
    label: infra.name,
    color: infra.kind === 'dam' ? '#2463c5' : '#0f766e',
    to: infra.kind === 'dam' ? `/storage/dams/${infra.id}` : `/storage/reservoirs/${infra.id}`,
    detail: `Stock ${formatVolume(infra.volumeStoredM3)} · ${formatPercent(infra.volumeStoredM3 / infra.capacityMaxM3 * 100)}`,
  }))
  const advice = recommendations(db, filters)
  const incidents = db.incidents.filter((incident) => incident.status !== 'resolved').slice(0, 5)
  const activity = db.audit.slice(0, 6)

  return (
    <div>
      <PageHeader
        title="Supervision de l'écosystème"
        description="Stocks arrêtés au 13 décembre 2026. Les graphiques suivent la période choisie. Un volume stocké n'est utilisable pour un usage que si le référentiel fictif correspondant est respecté."
        actions={
          <SelectInput aria-label="Usage de comparaison" value={usage} onChange={(event) => setUsage(event.target.value as UsageCode)}>
            {Object.entries(usageLabel).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </SelectInput>
        }
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Ressources surveillées" value={formatNumber(stats.resources)} />
        <KpiCard label="Barrages" value={formatNumber(stats.dams)} tone="storage" />
        <KpiCard label="Réservoirs et bassins" value={formatNumber(stats.reservoirs)} tone="storage" />
        <KpiCard label="Capacité totale" value={formatVolume(stats.capacityM3)} />
        <KpiCard label="Volume stocké" value={formatVolume(stats.storedM3)} hint="Somme des volumes observés" />
        <KpiCard label="Taux de remplissage" value={formatPercent(stats.fill)} hint="Volume stocké / capacité maximale" />
        <KpiCard label="Volume utilisable" value={formatVolume(stats.usableM3)} hint={`Usage : ${usageLabel[usage]}. Hors « à vérifier ».`} tone="storage" />
        <KpiCard label="Sous réserve" value={formatVolume(stats.conditionalM3)} tone="warn" />
        <KpiCard label="Volume à la qualité évaluée" value={formatVolume(stats.evaluatedM3)} hint="Ouvrages avec mesures validées" tone="quality" />
        <KpiCard label="Volume potentiellement affecté" value={formatVolume(stats.affectedM3)} hint="Estimation de démonstration, plafonnée au stock" tone="danger" />
        <KpiCard label="Stations actives" value={formatNumber(stats.stations)} />
        <KpiCard label="Analyses sur la période" value={formatNumber(stats.analyses)} />
        <KpiCard label="Indice fictif moyen" value={stats.wqi == null ? '—' : formatNumber(stats.wqi, 0)} hint={`${stats.wqiCount} ressource(s) · IQE-DEMO`} tone="quality" />
        <KpiCard label="Anomalies ouvertes" value={formatNumber(stats.anomalies)} tone={stats.anomalies > 0 ? 'warn' : 'default'} />
        <KpiCard label="Alertes actives" value={formatNumber(stats.alerts)} tone={stats.alerts > 0 ? 'danger' : 'default'} />
        <KpiCard label="Réserves critiques" value={formatNumber(stats.criticalReserves)} hint={stats.shortestAutonomy} tone="warn" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-5">
        <div className="xl:col-span-3">
          <Panel title="Infrastructures">
            <MapView markers={markers} height={380} />
          </Panel>
        </div>
        <div className="xl:col-span-2">
          <Panel title="Alertes actives" action={<Link to="/alerts" className="text-sm text-brand">Tout voir</Link>}>
            <ul className="space-y-2">
              {db.alerts.filter((alert) => alert.status !== 'resolved').slice(0, 6).map((alert) => (
                <li key={alert.id}>
                  <Link to={`/alerts/${alert.id}`} className="block rounded-md border border-line px-3 py-2 hover:bg-canvas">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">{alert.title}</span>
                      <Badge tone={alert.severity === 'critical' ? 'danger' : alert.severity === 'warning' ? 'warn' : 'brand'}>{alert.severity}</Badge>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <ChartFrame title="Évolution des réserves" subtitle="Somme des volumes observés, en hm³">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={volumes}>
              <CartesianGrid stroke={gridColor} vertical={false} />
              <XAxis dataKey="date" tick={axisTick} tickFormatter={(value) => String(value).slice(5)} />
              <YAxis tick={axisTick} />
              <Tooltip />
              <Line type="monotone" dataKey="hm3" name="Stock (hm³)" stroke="#0f766e" dot={false} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </ChartFrame>
        <ChartFrame title="Évolution de la qualité" subtitle="Moyenne journalière des valeurs validées">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={quality}>
              <CartesianGrid stroke={gridColor} vertical={false} />
              <XAxis dataKey="date" tick={axisTick} tickFormatter={(value) => String(value).slice(5)} />
              <YAxis tick={axisTick} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="turbidity" name="Turbidité (NTU)" stroke="#6650b8" dot={false} strokeWidth={2} connectNulls />
              <Line type="monotone" dataKey="oxygen" name="Oxygène (mg/L)" stroke="#2463c5" dot={false} strokeWidth={2} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </ChartFrame>
      </div>

      <div className="mt-4">
        <ChartFrame title="Stocké et utilisable selon l'usage" subtitle="Le volume utilisable retire le mort, le réservé et, le cas échéant, la part contaminée. Un ouvrage non conforme est compté à zéro pour cet usage." height={420}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows.map((row) => ({ name: row.name.replace('Barrage ', '').replace('Réservoir ', ''), stock: row.storedM3 / 1_000_000, usable: row.usableM3 / 1_000_000 }))} layout="vertical" margin={{ left: 24 }}>
              <CartesianGrid stroke={gridColor} horizontal={false} />
              <XAxis type="number" tick={axisTick} />
              <YAxis type="category" dataKey="name" width={130} tick={axisTick} />
              <Tooltip />
              <Legend />
              <Bar dataKey="stock" name="Stocké (hm³)" fill="#d7e6fb" />
              <Bar dataKey="usable" name="Utilisable (hm³)" fill="#0f766e" />
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title="Incidents ouverts" action={<Link to="/incidents" className="text-sm text-brand">Suivre</Link>}>
          <ul className="space-y-2 text-sm">
            {incidents.map((incident) => <li key={incident.id}><Link to={`/incidents/${incident.id}`} className="hover:text-brand">{incident.title}</Link></li>)}
          </ul>
        </Panel>
        <Panel title="Activité récente">
          <ul className="space-y-2 text-sm text-muted">
            {activity.map((event) => <li key={event.id}>{event.action}</li>)}
          </ul>
        </Panel>
        <Panel title="Recommandations simulées">
          <ul className="space-y-3 text-sm">
            {advice.map((item) => (
              <li key={item.title}>
                <p className="font-medium">{item.title}</p>
                <p className="text-muted">{item.text}</p>
                <Link to={item.to} className="text-brand">Ouvrir</Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <Link to="/quality" className="rounded-xl border border-line bg-surface p-4 shadow-card transition-colors hover:border-quality">
          <p className="text-xs font-medium text-quality">Module</p>
          <p className="mt-1 text-lg font-semibold">Qualité de l'eau</p>
          <p className="mt-1 text-sm text-muted">Mesures, prélèvements, référentiels fictifs, contaminations et traitement.</p>
        </Link>
        <Link to="/storage" className="rounded-xl border border-line bg-surface p-4 shadow-card transition-colors hover:border-storage">
          <p className="text-xs font-medium text-storage">Module</p>
          <p className="mt-1 text-lg font-semibold">Stockage et réserves</p>
          <p className="mt-1 text-sm text-muted">Barrages, volumes, bilans, disponibilité et simulation.</p>
        </Link>
      </div>
    </div>
  )
}
