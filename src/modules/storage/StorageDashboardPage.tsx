import { Link } from 'react-router-dom'
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartFrame, axisTick, gridColor } from '../../components/charts.tsx'
import { FillGauge } from '../../components/gauge.tsx'
import { MapView } from '../../components/map-view.tsx'
import { KpiCard, PageHeader, Panel } from '../../components/page-header.tsx'
import { useDb, useWaterStore } from '../../store/useWaterStore.ts'
import { formatNumber, formatPercent, formatVolume } from '../../utils/format.ts'
import { supervision, visibleInfras, volumeSeries } from '../../utils/metrics.ts'
import { assessFill } from '../../utils/waterMath.ts'

export function StorageDashboardPage() {
  const db = useDb()
  const filters = useWaterStore((state) => state.filters)
  const stats = supervision(db, filters, 'aep')
  const infras = visibleInfras(db, filters)
  const series = volumeSeries(db, filters).map((point) => ({
    date: point.date,
    stock: point.stored / 1_000_000,
    apports: point.inflow / 1_000_000,
    sorties: point.outflow / 1_000_000,
    pertes: point.loss / 1_000_000,
  }))
  const gauges = [...infras].sort((a, b) => (assessFill(a.volumeStoredM3, a.capacityMaxM3).rate ?? 0) - (assessFill(b.volumeStoredM3, b.capacityMaxM3).rate ?? 0)).slice(0, 6)

  return (
    <div>
      <PageHeader title="Stockage et réserves" description="Les stocks sont ceux du 13 décembre 2026. Les flux du graphique suivent la période. Le taux de remplissage est le volume stocké divisé par la capacité maximale." />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Capacité" value={formatVolume(stats.capacityM3)} tone="storage" />
        <KpiCard label="Volume stocké" value={formatVolume(stats.storedM3)} />
        <KpiCard label="Volume mobilisable" value={formatVolume(stats.mobilizableM3)} hint="Stocké diminué du volume non mobilisable" />
        <KpiCard label="Taux de remplissage" value={formatPercent(stats.fill)} />
        <KpiCard label="Barrages" value={formatNumber(stats.dams)} />
        <KpiCard label="Autres ouvrages" value={formatNumber(stats.reservoirs)} />
        <KpiCard label="Ouvrages critiques" value={formatNumber(stats.criticalReserves)} tone="warn" />
        <KpiCard label="Autonomie la plus courte" value={stats.shortestAutonomy} hint="Extrapolation à partir des 7 derniers bilans" />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-5">
        <Panel title="Remplissage le plus bas" className="lg:col-span-2">
          <div className="space-y-3">
            {gauges.map((infra) => <FillGauge key={infra.id} label={infra.name} value={assessFill(infra.volumeStoredM3, infra.capacityMaxM3).rate} />)}
          </div>
        </Panel>
        <div className="lg:col-span-3">
          <MapView
            height={320}
            markers={infras.map((infra) => ({
              id: infra.id,
              lat: infra.location.lat,
              lng: infra.location.lng,
              label: infra.name,
              color: (assessFill(infra.volumeStoredM3, infra.capacityMaxM3).rate ?? 0) < 30 ? '#c72e3a' : '#0f766e',
              to: infra.kind === 'dam' ? `/storage/dams/${infra.id}` : `/storage/reservoirs/${infra.id}`,
              detail: formatPercent(assessFill(infra.volumeStoredM3, infra.capacityMaxM3).rate),
            }))}
          />
        </div>
      </div>
      <div className="mt-4">
        <ChartFrame title="Stocks, apports, sorties et pertes" subtitle="hm³ par jour sur la période. Les apports et les sorties sont des sommes de catégories exclusives.">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series}>
              <CartesianGrid stroke={gridColor} vertical={false} />
              <XAxis dataKey="date" tick={axisTick} tickFormatter={(value) => String(value).slice(5)} />
              <YAxis tick={axisTick} />
              <Tooltip />
              <Legend />
              <Line dataKey="stock" name="Stock" stroke="#0f766e" dot={false} strokeWidth={2} />
              <Line dataKey="apports" name="Apports" stroke="#2463c5" dot={false} />
              <Line dataKey="sorties" name="Sorties" stroke="#b85c12" dot={false} />
              <Line dataKey="pertes" name="Pertes" stroke="#c72e3a" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartFrame>
      </div>
      <div className="mt-4 flex flex-wrap gap-3 text-sm">
        <Link to="/storage/dams" className="text-brand">Barrages</Link>
        <Link to="/storage/balance" className="text-brand">Bilans</Link>
        <Link to="/storage/availability" className="text-brand">Disponibilité</Link>
        <Link to="/storage/simulation" className="text-brand">Simulateur</Link>
      </div>
    </div>
  )
}
