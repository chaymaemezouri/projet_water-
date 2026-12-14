import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartFrame, axisTick, gridColor } from '../../components/charts.tsx'
import { DataTable } from '../../components/data-table.tsx'
import { FillGauge } from '../../components/gauge.tsx'
import { MapView } from '../../components/map-view.tsx'
import { EmptyState, PageHeader, Panel } from '../../components/page-header.tsx'
import { Badge } from '../../components/ui/badge.tsx'
import { Button } from '../../components/ui/button.tsx'
import { Field, TextInput } from '../../components/ui/field.tsx'
import { infraKindLabel, operationalLabel, usageLabel } from '../../config/labels.ts'
import { useDb, useWaterStore } from '../../store/useWaterStore.ts'
import { formatDate, formatLevel, formatNumber, formatPercent, formatVolume } from '../../utils/format.ts'
import { affectedVolume } from '../../utils/metrics.ts'
import { assessFill, closeBalance, levelAtVolume, volumeAtLevel } from '../../utils/waterMath.ts'

const tabs = ['Vue générale', 'Volumes', 'Niveaux', 'Flux', 'Qualité', 'Capteurs', 'Prévisions', 'Maintenance', 'Alertes', 'Historique'] as const

export function DamsPage() {
  return <InfraList kind="dam" title="Barrages" description="Inventaire des barrages fictifs. Le taux de remplissage est le volume stocké divisé par la capacité maximale." />
}

export function ReservoirsPage() {
  return <InfraList kind="other" title="Réservoirs et autres stockages" description="Réservoirs, citernes et bassins. Le type reste configurable sur chaque fiche." />
}

function InfraList({ kind, title, description }: { kind: 'dam' | 'other'; title: string; description: string }) {
  const db = useDb()
  const rows = db.infrastructures.filter((item) => kind === 'dam' ? item.kind === 'dam' : item.kind !== 'dam')
  const base = kind === 'dam' ? '/storage/dams' : '/storage/reservoirs'
  return (
    <div>
      <PageHeader title={title} description={description} />
      <DataTable rows={rows} rowKey={(row) => row.id} columns={[
        { key: 'name', header: 'Nom', sortValue: (row) => row.name, render: (row) => <Link className="text-brand" to={`${base}/${row.id}`}>{row.name}</Link> },
        { key: 'kind', header: 'Type', render: (row) => infraKindLabel[row.kind] },
        { key: 'region', header: 'Région', render: (row) => db.regions.find((region) => region.id === row.regionId)?.name },
        { key: 'stored', header: 'Stocké', sortValue: (row) => row.volumeStoredM3, render: (row) => formatVolume(row.volumeStoredM3) },
        { key: 'fill', header: 'Remplissage', sortValue: (row) => assessFill(row.volumeStoredM3, row.capacityMaxM3).rate ?? -1, render: (row) => formatPercent(assessFill(row.volumeStoredM3, row.capacityMaxM3).rate) },
        { key: 'status', header: 'État', render: (row) => <Badge tone={row.operationalStatus === 'operational' ? 'ok' : row.critical ? 'danger' : 'warn'}>{operationalLabel[row.operationalStatus]}</Badge> },
      ]} />
    </div>
  )
}

export function InfrastructureDetailPage() {
  const { id = '' } = useParams()
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const [tab, setTab] = useState<(typeof tabs)[number]>('Vue générale')
  const [volume, setVolume] = useState('')
  const infra = db.infrastructures.find((item) => item.id === id)
  if (!infra) return <EmptyState title="Infrastructure introuvable" />
  const fill = assessFill(infra.volumeStoredM3, infra.capacityMaxM3)
  const days = db.storageDays.filter((day) => day.infrastructureId === infra.id)
  const last = days[days.length - 1]
  const stations = db.stations.filter((station) => station.infrastructureId === infra.id || station.resourceId === infra.resourceId)
  const sensors = db.sensors.filter((sensor) => stations.some((station) => station.id === sensor.stationId))
  const measures = db.measurements.filter((item) => item.resourceId === infra.resourceId && item.validationStatus === 'validated').slice(-12)
  const alerts = db.alerts.filter((item) => item.infrastructureId === infra.id || item.resourceId === infra.resourceId)
  const tasks = db.maintenance.filter((item) => item.infrastructureId === infra.id)
  const curveVolume = last ? volumeAtLevel(infra.curve, last.levelM) : null
  return (
    <div>
      <PageHeader title={infra.name} description={`${infra.code} · ${infra.basin} · ${db.regions.find((region) => region.id === infra.regionId)?.name}`} actions={<Link className="text-sm text-brand" to={`/quality/resources/${infra.resourceId}`}>Qualité de la ressource</Link>} />
      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map((item) => (
          <button key={item} type="button" className={`whitespace-nowrap px-3 py-2 text-sm ${tab === item ? 'border-b-2 border-brand font-medium text-brand' : 'text-muted'}`} onClick={() => setTab(item)}>{item}</button>
        ))}
      </div>
      {tab === 'Vue générale' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Situation">
            <FillGauge value={fill.rate} label="Taux de remplissage" />
            <p className="mt-3 text-sm">Capacité {formatVolume(infra.capacityMaxM3)} · stocké {formatVolume(infra.volumeStoredM3)} · niveau {formatLevel(infra.levelM)}</p>
            <p className="mt-1 text-sm">Volume mort {formatVolume(infra.deadStorageM3)} · réservé {formatVolume(infra.reservedM3)} · affecté {formatVolume(affectedVolume(db, infra))}</p>
            <p className="mt-1 text-sm">Usages : {infra.usages.map((usage) => usageLabel[usage]).join(', ')}</p>
            <p className="mt-1 text-sm text-muted">{infra.notes}</p>
            {!fill.valid ? <p className="mt-2 text-sm text-danger">{fill.reason}</p> : null}
          </Panel>
          <MapView height={280} markers={[{ id: infra.id, lat: infra.location.lat, lng: infra.location.lng, label: infra.name, color: infra.kind === 'dam' ? '#0f766e' : '#2463c5', detail: infra.location.label }]} />
        </div>
      ) : null}
      {tab === 'Volumes' ? (
        <Panel title="Volume stocké">
          <p className="mb-3 text-sm text-muted">La saisie met à jour le volume courant et le dernier jour d'historique. Le niveau est relu sur la courbe de capacité, sans relation linéaire.</p>
          <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
            event.preventDefault()
            const nextVolume = Number(volume)
            if (!Number.isFinite(nextVolume) || nextVolume < 0 || nextVolume > infra.capacityMaxM3) return
            commit('storage.write', 'Volume de démonstration mis à jour', (draft) => {
              const target = draft.infrastructures.find((item) => item.id === infra.id)
              const day = [...draft.storageDays].reverse().find((item) => item.infrastructureId === infra.id)
              if (!target || !day) return
              const level = levelAtVolume(target.curve, nextVolume)
              target.volumeStoredM3 = nextVolume
              target.levelM = level
              day.volumeM3 = nextVolume
              day.levelM = level
              day.volumeFromCurveM3 = volumeAtLevel(target.curve, level)
              day.edited = true
              const closed = closeBalance({
                volumeInitialM3: day.balance.volumeInitialM3,
                totalInM3: day.balance.totalIn,
                totalOutM3: day.balance.totalOut,
                totalLossM3: day.balance.totalLoss,
                volumeFinalObservedM3: nextVolume,
              })
              day.balance.volumeFinalObservedM3 = nextVolume
              day.balance.volumeFinalEstimatedM3 = closed.estimatedM3
              day.balance.gapM3 = closed.gapM3
            })
          }}>
            <Field label="Nouveau volume (m³)"><TextInput type="number" min={0} max={infra.capacityMaxM3} value={volume} onChange={(event) => setVolume(event.target.value)} required /></Field>
            <Button type="submit" variant="storage">Enregistrer</Button>
          </form>
          <p className="mt-3 text-sm">Volume mobilisable indicatif : {formatVolume(Math.max(0, infra.volumeStoredM3 - infra.deadStorageM3))}</p>
        </Panel>
      ) : null}
      {tab === 'Niveaux' ? (
        <Panel title="Niveau mesuré et volume de courbe">
          <p className="text-sm">Dernier niveau mesuré {last ? formatLevel(last.levelM) : '—'}.</p>
          <p className="mt-1 text-sm">Volume relu sur la courbe {curveVolume == null ? '—' : formatVolume(curveVolume)}. Écart avec le volume suivi : {last && curveVolume != null ? formatVolume(last.volumeM3 - curveVolume) : '—'}.</p>
          <p className="mt-2 text-xs text-muted">L'écart n'est pas une erreur automatique : le volume suivi et le volume déduit du niveau ne sont pas forcés à coïncider.</p>
        </Panel>
      ) : null}
      {tab === 'Flux' ? (
        <ChartFrame title="Entrées et sorties" height={300}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={days.slice(-30).map((day) => ({ date: day.date.slice(5), inflow: day.balance.totalIn, outflow: day.balance.totalOut, loss: day.balance.totalLoss }))}>
              <CartesianGrid stroke={gridColor} />
              <XAxis dataKey="date" tick={axisTick} interval={4} />
              <YAxis tick={axisTick} />
              <Tooltip />
              <Line dataKey="inflow" name="Entrées" stroke="#2463c5" dot={false} />
              <Line dataKey="outflow" name="Sorties" stroke="#b85c12" dot={false} />
              <Line dataKey="loss" name="Pertes" stroke="#c72e3a" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartFrame>
      ) : null}
      {tab === 'Qualité' ? (
        <DataTable rows={measures} rowKey={(row) => row.id} columns={[
          { key: 'p', header: 'Paramètre', render: (row) => db.parameters.find((item) => item.id === row.parameterId)?.symbol },
          { key: 'v', header: 'Valeur', render: (row) => `${formatNumber(row.value, 2)} ${row.unit}` },
          { key: 'd', header: 'Date', render: (row) => formatDate(row.timestamp) },
          { key: 'n', header: 'Nature', render: (row) => row.nature === 'simulated' ? 'Simulée' : 'Réelle (jeu)' },
        ]} />
      ) : null}
      {tab === 'Capteurs' ? (
        <DataTable rows={sensors} rowKey={(row) => row.id} columns={[
          { key: 'name', header: 'Capteur', render: (row) => row.name },
          { key: 'c', header: 'Connexion', render: (row) => row.connection },
          { key: 'b', header: 'Batterie', render: (row) => row.batteryPct == null ? '—' : `${row.batteryPct} %` },
        ]} />
      ) : null}
      {tab === 'Prévisions' ? <p className="text-sm text-muted">Les prévisions de volume sont dans <Link className="text-brand" to="/storage/forecasts">Prévisions de réserves</Link>. Elles restent une extrapolation simulée.</p> : null}
      {tab === 'Maintenance' ? (
        <DataTable rows={tasks} rowKey={(row) => row.id} empty="Aucune tâche sur cet ouvrage." columns={[
          { key: 't', header: 'Tâche', render: (row) => row.title },
          { key: 'k', header: 'Type', render: (row) => row.kind === 'preventive' ? 'Préventive' : 'Corrective' },
          { key: 's', header: 'Statut', render: (row) => row.status },
        ]} />
      ) : null}
      {tab === 'Alertes' ? (
        <DataTable rows={alerts} rowKey={(row) => row.id} empty="Aucune alerte rattachée." columns={[
          { key: 't', header: 'Alerte', render: (row) => <Link className="text-brand" to="/alerts">{row.title}</Link> },
          { key: 's', header: 'Statut', render: (row) => row.status },
        ]} />
      ) : null}
      {tab === 'Historique' ? (
        <div>
          <ul className="mb-3 text-sm">{infra.documents.map((doc) => <li key={doc.id}>{doc.name} · {doc.kind} · {formatDate(doc.updatedAt)}</li>)}</ul>
          <DataTable rows={days.slice(-15).reverse()} rowKey={(row) => row.date} columns={[
            { key: 'd', header: 'Date', render: (row) => row.date },
            { key: 'v', header: 'Volume', render: (row) => formatVolume(row.volumeM3) },
            { key: 'g', header: 'Écart de bilan', render: (row) => formatNumber(row.balance.gapM3, 0) },
          ]} />
        </div>
      ) : null}
    </div>
  )
}
