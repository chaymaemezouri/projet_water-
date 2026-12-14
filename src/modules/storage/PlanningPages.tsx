import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartFrame, axisTick, gridColor } from '../../components/charts.tsx'
import { DataTable } from '../../components/data-table.tsx'
import { PageHeader, Panel } from '../../components/page-header.tsx'
import { Badge, SimTag } from '../../components/ui/badge.tsx'
import { Button } from '../../components/ui/button.tsx'
import { Field, SelectInput, TextInput } from '../../components/ui/field.tsx'
import { usageLabel } from '../../config/labels.ts'
import { useDb, useWaterStore } from '../../store/useWaterStore.ts'
import type { UsageCode } from '../../types/domain.ts'
import { downloadText, toCsv } from '../../utils/csv.ts'
import { formatNumber, formatPercent, formatVolume } from '../../utils/format.ts'
import { uid } from '../../utils/ids.ts'
import { affectedVolume, usageRows, visibleInfras, visibleStorageDays } from '../../utils/metrics.ts'
import { demoLinearForecast } from '../../utils/stats.ts'
import { assessFill, autonomyDays, balanceNeedsReview, simulateStorage, usableVolume, volumeAtLevel } from '../../utils/waterMath.ts'

function useInfraId() {
  const db = useDb()
  const filters = useWaterStore((state) => state.filters)
  const initial = filters.resourceId === 'all' ? db.infrastructures[0]?.id ?? '' : db.infrastructures.find((item) => item.resourceId === filters.resourceId)?.id ?? db.infrastructures[0]?.id ?? ''
  const [id, setId] = useState(initial)
  return [id, setId] as const
}

function InfraField({ id, onChange, label = 'Infrastructure' }: { id: string; onChange: (value: string) => void; label?: string }) {
  const db = useDb()
  return (
    <Field label={label}>
      <SelectInput value={id} onChange={(event) => onChange(event.target.value)}>
        {db.infrastructures.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </SelectInput>
    </Field>
  )
}

export function LevelsPage() {
  const db = useDb()
  const filters = useWaterStore((state) => state.filters)
  const [id, setId] = useInfraId()
  const days = db.storageDays.filter((day) => day.infrastructureId === id).slice(-filters.periodDays)
  const rows = visibleInfras(db, filters).map((infra) => {
    const day = [...db.storageDays].reverse().find((item) => item.infrastructureId === infra.id)
    const fromCurve = day ? volumeAtLevel(infra.curve, day.levelM) : null
    return { infra, day, fromCurve }
  })
  return (
    <div>
      <PageHeader title="Niveaux d'eau" description="Le niveau mesuré et le volume suivi sont distincts. Le volume relu sur la courbe n'utilise pas une relation linéaire." />
      <div className="mb-3 max-w-md"><InfraField id={id} onChange={setId} /></div>
      <ChartFrame title="Niveau mesuré" height={280}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={days.map((day) => ({ date: day.date.slice(5), level: day.levelM }))}>
            <CartesianGrid stroke={gridColor} />
            <XAxis dataKey="date" tick={axisTick} interval={4} />
            <YAxis tick={axisTick} />
            <Tooltip />
            <Line dataKey="level" stroke="#0f766e" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </ChartFrame>
      <div className="mt-4">
        <DataTable rows={rows} rowKey={(row) => row.infra.id} columns={[
          { key: 'n', header: 'Ouvrage', render: (row) => <Link className="text-brand" to={row.infra.kind === 'dam' ? `/storage/dams/${row.infra.id}` : `/storage/reservoirs/${row.infra.id}`}>{row.infra.name}</Link> },
          { key: 'l', header: 'Niveau', render: (row) => row.day ? `${formatNumber(row.day.levelM, 2)} m` : '—' },
          { key: 'v', header: 'Volume suivi', render: (row) => formatVolume(row.infra.volumeStoredM3) },
          { key: 'c', header: 'Volume de courbe', render: (row) => row.fromCurve == null ? '—' : formatVolume(row.fromCurve) },
        ]} />
      </div>
    </div>
  )
}

export function VolumesPage() {
  const db = useDb()
  const filters = useWaterStore((state) => state.filters)
  const rows = visibleInfras(db, filters).map((infra) => {
    const fill = assessFill(infra.volumeStoredM3, infra.capacityMaxM3)
    return { infra, fill, affected: affectedVolume(db, infra) }
  })
  return (
    <div>
      <PageHeader title="Volumes et capacités" description="Taux de remplissage = volume stocké / capacité maximale × 100. Une capacité nulle ou un volume hors bornes invalide le taux." />
      <DataTable rows={rows} rowKey={(row) => row.infra.id} columns={[
        { key: 'n', header: 'Ouvrage', sortValue: (row) => row.infra.name, render: (row) => row.infra.name },
        { key: 'cap', header: 'Capacité', sortValue: (row) => row.infra.capacityMaxM3, render: (row) => formatVolume(row.infra.capacityMaxM3) },
        { key: 'st', header: 'Stocké', sortValue: (row) => row.infra.volumeStoredM3, render: (row) => formatVolume(row.infra.volumeStoredM3) },
        { key: 'left', header: 'Restant', render: (row) => formatVolume(Math.max(0, row.infra.capacityMaxM3 - row.infra.volumeStoredM3)) },
        { key: 'res', header: 'Réservé', render: (row) => formatVolume(row.infra.reservedM3) },
        { key: 'aff', header: 'Affecté', render: (row) => formatVolume(row.affected) },
        { key: 'fill', header: 'Taux', sortValue: (row) => row.fill.rate ?? -1, render: (row) => row.fill.valid ? formatPercent(row.fill.rate) : row.fill.reason ?? 'Invalide' },
      ]} />
    </div>
  )
}

export function InflowsPage() {
  return <FlowPage mode="in" />
}

export function OutflowsPage() {
  return <FlowPage mode="out" />
}

function FlowPage({ mode }: { mode: 'in' | 'out' }) {
  const db = useDb()
  const [id, setId] = useInfraId()
  const days = db.storageDays.filter((day) => day.infrastructureId === id)
  const last = days[days.length - 1]
  const title = mode === 'in' ? 'Apports' : 'Sorties'
  const note = mode === 'in'
    ? 'Naturel, précipitations, transferts entrants et autres sources forment une partition. Ils ne sont pas additionnés une seconde fois.'
    : 'Prélèvements, lâchers, transferts sortants et sorties techniques forment une partition. La répartition par usage détaille seulement le prélèvement.'
  return (
    <div>
      <PageHeader title={title} description={note} />
      <div className="mb-3 max-w-md"><InfraField id={id} onChange={setId} /></div>
      {last && mode === 'in' ? <Parts items={[['Naturel', last.inflows.natural], ['Précipitations', last.inflows.precipitation], ['Transferts entrants', last.inflows.transferIn], ['Autres', last.inflows.other]]} /> : null}
      {last && mode === 'out' ? (
        <>
          <Parts items={[['Prélèvements', last.outflows.withdrawal], ['Lâchers', last.outflows.release], ['Transferts sortants', last.outflows.transferOut], ['Techniques', last.outflows.technical]]} />
          <p className="mt-3 text-sm text-muted">Usage du prélèvement du dernier jour : AEP {formatVolume(last.usageOfWithdrawal.aep)}, irrigation {formatVolume(last.usageOfWithdrawal.irrigation)}, industrie {formatVolume(last.usageOfWithdrawal.industry)}, écologique {formatVolume(last.usageOfWithdrawal.ecological)}, réutilisation {formatVolume(last.usageOfWithdrawal.reuse)}. Cette répartition n'est pas une sortie supplémentaire.</p>
        </>
      ) : null}
      <div className="mt-4">
        <ChartFrame title="Historique journalier" height={280}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={days.slice(-30).map((day) => ({ date: day.date.slice(5), value: mode === 'in' ? day.balance.totalIn : day.balance.totalOut }))}>
              <CartesianGrid stroke={gridColor} />
              <XAxis dataKey="date" tick={axisTick} interval={4} />
              <YAxis tick={axisTick} />
              <Tooltip />
              <Line dataKey="value" stroke="#2463c5" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartFrame>
      </div>
    </div>
  )
}

function Parts({ items }: { items: [string, number][] }) {
  const total = items.reduce((sum, item) => sum + item[1], 0)
  return (
    <div className="grid gap-2 md:grid-cols-4">
      {items.map(([label, value]) => (
        <Panel key={label} title={label}>
          <p className="text-lg font-semibold tabular-nums">{formatVolume(value)}</p>
          <p className="text-xs text-muted">{total > 0 ? formatPercent((value / total) * 100) : '—'} du total du jour</p>
        </Panel>
      ))}
    </div>
  )
}

export function BalancePage() {
  const db = useDb()
  const filters = useWaterStore((state) => state.filters)
  const [id, setId] = useInfraId()
  const days = db.storageDays.filter((day) => day.infrastructureId === id).slice(-filters.periodDays)
  const first = days[0]
  const last = days[days.length - 1]
  const totalIn = days.reduce((sum, day) => sum + day.balance.totalIn, 0)
  const totalOut = days.reduce((sum, day) => sum + day.balance.totalOut, 0)
  const totalLoss = days.reduce((sum, day) => sum + day.balance.totalLoss, 0)
  const estimated = first && last ? first.balance.volumeInitialM3 + totalIn - totalOut - totalLoss : null
  const gap = estimated != null && last ? last.volumeM3 - estimated : null
  const infra = db.infrastructures.find((item) => item.id === id)
  const review = gap != null && infra ? balanceNeedsReview(gap, infra.capacityMaxM3) : false
  return (
    <div>
      <PageHeader title="Bilan de stockage" description={`Période de ${filters.periodDays} jours jusqu'au ${db.asOf}. Volume final = volume initial + entrées − sorties − pertes. Unités : m³.`} />
      <div className="mb-3 max-w-md"><InfraField id={id} onChange={setId} /></div>
      <div className="grid gap-3 md:grid-cols-3">
        <Panel title="Volume initial"><p className="text-lg font-semibold">{first ? formatVolume(first.balance.volumeInitialM3) : '—'}</p></Panel>
        <Panel title="Entrées"><p className="text-lg font-semibold">{formatVolume(totalIn)}</p></Panel>
        <Panel title="Sorties"><p className="text-lg font-semibold">{formatVolume(totalOut)}</p></Panel>
        <Panel title="Pertes"><p className="text-lg font-semibold">{formatVolume(totalLoss)}</p></Panel>
        <Panel title="Volume final estimé"><p className="text-lg font-semibold">{estimated == null ? '—' : formatVolume(estimated)}</p></Panel>
        <Panel title="Volume final observé"><p className="text-lg font-semibold">{last ? formatVolume(last.volumeM3) : '—'}</p></Panel>
      </div>
      <p className={`mt-3 text-sm ${review ? 'text-danger' : 'text-muted'}`}>Écart de bilan : {gap == null ? '—' : `${formatNumber(gap, 0)} m³`}. {review ? 'Cet écart dépasse le seuil de vérification de démonstration (0,2 % de la capacité, au moins 1 m³).' : 'Écart dans la tolérance de démonstration, ou données absentes.'}</p>
    </div>
  )
}

export function LossesPage() {
  const db = useDb()
  const [id, setId] = useInfraId()
  const days = db.storageDays.filter((day) => day.infrastructureId === id)
  const last = days[days.length - 1]
  return (
    <div>
      <PageHeader title="Pertes de stockage" description="Évaporation, infiltration et fuites peuvent être estimées ou mesurées. L'écart inexpliqué est toujours une estimation." />
      <div className="mb-3 max-w-md"><InfraField id={id} onChange={setId} /></div>
      {last ? (
        <DataTable rows={[
          { id: 'evaporation', label: 'Évaporation', value: last.losses.evaporation, method: last.lossMethod.evaporation },
          { id: 'infiltration', label: 'Infiltration', value: last.losses.infiltration, method: last.lossMethod.infiltration },
          { id: 'leak', label: 'Fuite potentielle', value: last.losses.leak, method: last.lossMethod.leak },
          { id: 'unexplained', label: 'Écart inexpliqué', value: last.losses.unexplained, method: last.lossMethod.unexplained },
        ]} rowKey={(row) => row.id} columns={[
          { key: 'l', header: 'Catégorie', render: (row) => row.label },
          { key: 'v', header: 'Dernier jour', render: (row) => formatVolume(row.value) },
          { key: 'm', header: 'Méthode', render: (row) => row.method === 'measured' ? 'Mesurée' : 'Estimée' },
        ]} />
      ) : null}
    </div>
  )
}

export function AvailabilityPage() {
  const db = useDb()
  const filters = useWaterStore((state) => state.filters)
  const [usage, setUsage] = useState<UsageCode>('aep')
  const rows = usageRows(db, filters, usage)
  const labels: Record<typeof rows[number]['status'], string> = { usable: 'Utilisable', conditional: 'Sous réserve', excluded: 'Écarté pour l\'usage', incomplete: 'Données insuffisantes', cleared: 'Validé après traitement simulé' }
  return (
    <div>
      <PageHeader title="Disponibilité des réserves" description="Un volume stocké n'est pas utilisable par défaut. Le volume réservé et le volume contaminé se chevauchent au maximum pour éviter une double soustraction." />
      <Field label="Usage"><SelectInput value={usage} onChange={(event) => setUsage(event.target.value as UsageCode)}>{(Object.keys(usageLabel) as UsageCode[]).map((item) => <option key={item} value={item}>{usageLabel[item]}</option>)}</SelectInput></Field>
      <div className="mt-3">
        <DataTable rows={rows} rowKey={(row) => row.infraId} columns={[
          { key: 'n', header: 'Ouvrage', render: (row) => <Link className="text-brand" to={row.kind === 'dam' ? `/storage/dams/${row.infraId}` : `/storage/reservoirs/${row.infraId}`}>{row.name}</Link> },
          { key: 's', header: 'Stocké', render: (row) => formatVolume(row.storedM3) },
          { key: 'm', header: 'Mobilisable', render: (row) => formatVolume(row.mobilizableM3) },
          { key: 'u', header: 'Utilisable', sortValue: (row) => row.usableM3, render: (row) => formatVolume(row.usableM3) },
          { key: 'st', header: 'Statut', render: (row) => labels[row.status] },
          { key: 'd', header: 'Lecture', render: (row) => row.detail },
        ]} />
      </div>
    </div>
  )
}

export function AutonomyPage() {
  const db = useDb()
  const [id, setId] = useInfraId()
  const infra = db.infrastructures.find((item) => item.id === id)
  const [demand, setDemand] = useState(20000)
  const [inflow, setInflow] = useState(15000)
  const [loss, setLoss] = useState(2000)
  const mobilizable = infra ? Math.max(0, infra.volumeStoredM3 - infra.deadStorageM3) : 0
  const result = autonomyDays({ mobilizableM3: mobilizable, dailyDemandM3: demand, dailyInflowM3: inflow, dailyLossM3: loss })
  return (
    <div>
      <PageHeader title="Autonomie hydrique" description="Durée avant épuisement du volume mobilisable. Un bilan journalier positif ou nul n'épuise pas la réserve. Ce n'est pas une prévision." actions={<SimTag />} />
      <div className="mb-3 max-w-md"><InfraField id={id} onChange={setId} /></div>
      <div className="grid gap-3 md:grid-cols-3">
        <Field label="Demande journalière (m³)"><TextInput type="number" value={demand} onChange={(event) => setDemand(Number(event.target.value))} /></Field>
        <Field label="Apports estimés (m³/j)"><TextInput type="number" value={inflow} onChange={(event) => setInflow(Number(event.target.value))} /></Field>
        <Field label="Pertes estimées (m³/j)"><TextInput type="number" value={loss} onChange={(event) => setLoss(Number(event.target.value))} /></Field>
      </div>
      <Panel title="Résultat">
        <p className="text-sm">Volume mobilisable : {formatVolume(mobilizable)}. Bilan net : {formatNumber(result.netDailyM3, 0)} m³/j.</p>
        <p className="mt-2 text-lg font-semibold">{result.unbounded ? 'Non épuisable sous ces hypothèses' : result.days == null ? result.label : `${formatNumber(result.days, 1)} jours`}</p>
        <p className="mt-1 text-sm text-muted">{result.label}. Demande nulle : {demand === 0 ? 'oui, cas explicite.' : 'non.'}</p>
      </Panel>
    </div>
  )
}

export function StorageForecastsPage() {
  const db = useDb()
  const [id, setId] = useInfraId()
  const [horizon, setHorizon] = useState(14)
  const days = db.storageDays.filter((day) => day.infrastructureId === id).slice(-30)
  const series = useMemo(() => demoLinearForecast(days.map((day) => day.volumeM3), days.map((day) => day.date.slice(5)), horizon), [days, horizon])
  const infra = db.infrastructures.find((item) => item.id === id)
  return (
    <div>
      <PageHeader title="Prévision des réserves" description="Extrapolation linéaire du volume observé. La bande est un écart simulé, pas une incertitude hydrologique." actions={<SimTag />} />
      <div className="mb-3 grid gap-2 md:grid-cols-2"><InfraField id={id} onChange={setId} /><Field label="Horizon (jours)"><TextInput type="number" min={3} max={30} value={horizon} onChange={(event) => setHorizon(Number(event.target.value) || 7)} /></Field></div>
      <ChartFrame title="Volume" simulated height={320}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={series}>
            <CartesianGrid stroke={gridColor} />
            <XAxis dataKey="label" tick={axisTick} interval="preserveStartEnd" />
            <YAxis tick={axisTick} />
            <Tooltip />
            <Line dataKey="value" stroke="#0f766e" dot={false} />
            <Line dataKey="low" stroke="#b85c12" dot={false} strokeDasharray="4 4" />
            <Line dataKey="high" stroke="#b85c12" dot={false} strokeDasharray="4 4" />
          </LineChart>
        </ResponsiveContainer>
      </ChartFrame>
      <p className="mt-3 text-sm text-muted">Capacité de référence {infra ? formatVolume(infra.capacityMaxM3) : '—'}. Un volume projeté sous 25 % du remplissage est un risque de pénurie de démonstration, à valider par un opérateur.</p>
    </div>
  )
}

export function ShortagesPage() {
  const db = useDb()
  const filters = useWaterStore((state) => state.filters)
  const rows = visibleInfras(db, filters).map((infra) => ({ infra, fill: assessFill(infra.volumeStoredM3, infra.capacityMaxM3) })).filter((row) => (row.fill.rate ?? 100) < 40 || row.infra.critical)
  const alternatives = usageRows(db, { ...filters, regionId: 'all', resourceId: 'all' }, 'aep').filter((row) => row.status === 'usable' || row.status === 'cleared')
  return (
    <div>
      <PageHeader title="Pénuries" description="Ouvrages sous 40 % de remplissage ou déjà marqués critiques dans le jeu. Les alternatives sont celles encore comptées utilisables pour l'alimentation fictive." />
      <DataTable rows={rows} rowKey={(row) => row.infra.id} columns={[
        { key: 'n', header: 'Ouvrage', render: (row) => row.infra.name },
        { key: 'f', header: 'Remplissage', render: (row) => formatPercent(row.fill.rate) },
        { key: 'c', header: 'Critique', render: (row) => row.infra.critical ? 'Oui' : 'Non' },
      ]} />
      <h2 className="mb-2 mt-6 text-sm font-semibold">Ressources encore comptées utilisables</h2>
      <ul className="space-y-1 text-sm">{alternatives.map((row) => <li key={row.infraId}>{row.name} — {formatVolume(row.usableM3)} — <Link className="text-brand" to={`/quality/resources/${db.infrastructures.find((item) => item.id === row.infraId)?.resourceId}`}>qualité</Link></li>)}</ul>
    </div>
  )
}

export function OptimizationPage() {
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const [from, setFrom] = useState('dam-khenifra')
  const [to, setTo] = useState('dam-rif')
  const [volume, setVolume] = useState(500000)
  const source = db.infrastructures.find((item) => item.id === from)
  const target = db.infrastructures.find((item) => item.id === to)
  const sourceUsable = source ? usableVolume({ storedM3: source.volumeStoredM3, deadStorageM3: source.deadStorageM3, reservedM3: source.reservedM3, contaminatedM3: affectedVolume(db, source), otherUnavailableM3: 0 }) : null
  const cost = source?.costPerM3 != null && target?.costPerM3 != null ? (target.costPerM3 - source.costPerM3) * volume : null
  return (
    <div>
      <PageHeader title="Optimisation du stockage" description="Transfert simulé, soumis à validation humaine. Aucun ouvrage n'est commandé." actions={<SimTag />} />
      <div className="grid gap-3 md:grid-cols-3">
        <InfraField id={from} onChange={setFrom} label="Source" />
        <InfraField id={to} onChange={setTo} label="Destination" />
        <Field label="Volume à transférer (m³)"><TextInput type="number" min={0} value={volume} onChange={(event) => setVolume(Number(event.target.value))} /></Field>
      </div>
      <Panel title="Comparaison">
        <p className="text-sm">Mobilisable à la source : {sourceUsable ? formatVolume(sourceUsable.usableM3) : '—'}.</p>
        <p className="mt-1 text-sm">Pertes du dernier jour — source {source ? lastLoss(db, source.id) : '—'}, destination {target ? lastLoss(db, target.id) : '—'}.</p>
        <p className="mt-1 text-sm">{cost == null ? 'Coût unitaire non renseigné sur au moins un ouvrage : aucun écart de coût n\'est calculé.' : `Écart de coût fictif : ${formatNumber(cost, 0)} unités de démonstration.`}</p>
        <p className="mt-2 text-sm text-muted">Recommandation : {sourceUsable && volume > sourceUsable.usableM3 ? 'le volume demandé dépasse le disponible compté. Ne pas retenir ce transfert.' : 'hypothèse à valider, en tenant compte de la qualité de la destination.'}</p>
        <Button className="mt-3" variant="secondary" onClick={() => commit('simulate', 'Transfert simulé enregistré', (draft) => {
          draft.scenarios.unshift({ id: uid('scn'), name: `Transfert ${source?.name ?? ''} → ${target?.name ?? ''}`, kind: 'transfer', createdAt: new Date().toISOString(), assumptions: { from, to, volume }, results: { accepted: sourceUsable && volume <= sourceUsable.usableM3 ? 'à valider' : 'refusé par la règle de démonstration' } })
        })}>Enregistrer la recommandation</Button>
      </Panel>
    </div>
  )
}

function lastLoss(db: ReturnType<typeof useDb>, id: string) {
  const day = [...db.storageDays].reverse().find((item) => item.infrastructureId === id)
  return day ? formatVolume(day.balance.totalLoss) : '—'
}

export function SimulationPage() {
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const [id, setId] = useInfraId()
  const infra = db.infrastructures.find((item) => item.id === id)
  const [form, setForm] = useState({ capacity: 10_000_000, initial: 6_000_000, inflow: 40000, outflow: 50000, loss: 3000, days: 30, demand: 50000 })
  const [saved, setSaved] = useState<{ name: string; final: number; fill: number | null }[]>([])
  const loaded = infra ? { capacity: infra.capacityMaxM3, initial: infra.volumeStoredM3 } : null
  const result = simulateStorage({
    capacityM3: form.capacity,
    initialM3: form.initial,
    dailyInflowM3: form.inflow,
    dailyOutflowM3: form.outflow,
    dailyLossM3: form.loss,
    days: form.days,
    shortageFillPct: 25,
    surplusFillPct: 90,
  })
  const demandAutonomy = autonomyDays({
    mobilizableM3: Math.max(0, form.initial),
    dailyDemandM3: form.demand,
    dailyInflowM3: form.inflow,
    dailyLossM3: form.loss,
  })
  const set = (key: keyof typeof form, value: number) => setForm((current) => ({ ...current, [key]: value }))
  return (
    <div>
      <PageHeader title="Simulation de stockage" description="Les débits sont constants. Le volume est borné par zéro et par la capacité. Les seuils 25 % et 90 % sont des seuils de démonstration." actions={<SimTag />} />
      <div className="mb-3 flex flex-wrap items-end gap-2">
        <div className="min-w-64 flex-1"><InfraField id={id} onChange={setId} /></div>
        <Button variant="secondary" onClick={() => loaded && setForm((current) => ({ ...current, capacity: loaded.capacity, initial: loaded.initial }))}>Charger l'ouvrage</Button>
        <Button variant="secondary" onClick={() => { setForm({ capacity: 10_000_000, initial: 6_000_000, inflow: 40000, outflow: 50000, loss: 3000, days: 30, demand: 50000 }); setSaved([]) }}>Réinitialiser</Button>
      </div>
      <div className="grid gap-3 md:grid-cols-4">
        {([
          ['capacity', 'Capacité max (m³)'],
          ['initial', 'Volume initial (m³)'],
          ['inflow', 'Apports (m³/j)'],
          ['outflow', 'Sorties (m³/j)'],
          ['loss', 'Pertes (m³/j)'],
          ['days', 'Durée (jours)'],
          ['demand', 'Demande (m³/j)'],
        ] as const).map(([key, label]) => (
          <Field key={key} label={label}><TextInput type="number" value={form[key]} onChange={(event) => set(key, Number(event.target.value))} /></Field>
        ))}
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-4">
        <Panel title="Volume final"><p className="text-lg font-semibold">{formatVolume(result.finalVolumeM3)}</p></Panel>
        <Panel title="Remplissage"><p className="text-lg font-semibold">{formatPercent(result.finalFill)}</p></Panel>
        <Panel title="Variation"><p className="text-lg font-semibold">{formatVolume(result.variationM3)}</p></Panel>
        <Panel title="Autonomie"><p className="text-lg font-semibold">{demandAutonomy.unbounded ? 'Non épuisable' : demandAutonomy.days == null ? demandAutonomy.label : `${formatNumber(demandAutonomy.days, 1)} j`}</p></Panel>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {result.shortage ? <Badge tone="danger">Risque de pénurie (seuil 25 %)</Badge> : <Badge tone="ok">Sous le seuil de pénurie</Badge>}
        {result.surplus ? <Badge tone="warn">Excédent potentiel (seuil 90 %)</Badge> : null}
      </div>
      <div className="mt-4">
        <ChartFrame title="Évolution simulée" simulated height={300}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={result.series}>
              <CartesianGrid stroke={gridColor} />
              <XAxis dataKey="day" tick={axisTick} />
              <YAxis tick={axisTick} />
              <Tooltip />
              <Line dataKey="volumeM3" stroke="#0f766e" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartFrame>
      </div>
      <ul className="mt-3 list-disc pl-5 text-sm text-muted">{result.assumptions.map((item) => <li key={item}>{item}</li>)}<li>La courbe suit les sorties journalières. L'autonomie affichée utilise la demande saisie ({formatNumber(form.demand, 0)} m³/j), les apports et les pertes. {demandAutonomy.label}</li></ul>
      <Button className="mt-3" variant="storage" onClick={() => {
        const snapshot = { name: `Scénario ${saved.length + 1}`, final: result.finalVolumeM3, fill: result.finalFill }
        setSaved((current) => [...current, snapshot])
        commit('simulate', 'Scénario de stockage enregistré', (draft) => {
          draft.scenarios.unshift({ id: uid('scn'), name: snapshot.name, kind: 'storage', createdAt: new Date().toISOString(), assumptions: { ...form }, results: { final: result.finalVolumeM3, fill: result.finalFill ?? 'invalide' } })
        })
      }}>Conserver ce scénario</Button>
      {saved.length > 0 ? (
        <ul className="mt-3 text-sm">{saved.map((item) => <li key={item.name}>{item.name} — {formatVolume(item.final)} — {formatPercent(item.fill)}</li>)}</ul>
      ) : null}
    </div>
  )
}

export function MaintenancePage() {
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const [title, setTitle] = useState('')
  const [infraId, setInfraId] = useState(db.infrastructures[0]?.id ?? '')
  return (
    <div>
      <PageHeader title="Maintenance et équipements" description="Inventaire et tâches. Aucune commande n'est envoyée aux équipements." />
      <form className="mb-4 grid gap-2 md:grid-cols-[1fr_1fr_auto] md:items-end" onSubmit={(event) => {
        event.preventDefault()
        if (title.trim().length < 4) return
        commit('storage.write', 'Tâche de maintenance créée', (draft) => {
          const equipment = draft.equipment.find((item) => item.infrastructureId === infraId) ?? draft.equipment[0]
          if (!equipment) return
          draft.maintenance.unshift({ id: uid('mnt'), equipmentId: equipment.id, infrastructureId: infraId, title: title.trim(), kind: 'corrective', status: 'planned', dueAt: new Date().toISOString(), assigneeId: draft.currentUserId })
          setTitle('')
        })
      }}>
        <Field label="Infrastructure"><SelectInput value={infraId} onChange={(event) => setInfraId(event.target.value)}>{db.infrastructures.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</SelectInput></Field>
        <Field label="Tâche"><TextInput value={title} onChange={(event) => setTitle(event.target.value)} required /></Field>
        <Button type="submit" variant="storage">Créer</Button>
      </form>
      <DataTable rows={db.maintenance} rowKey={(row) => row.id} columns={[
        { key: 't', header: 'Tâche', render: (row) => row.title },
        { key: 'i', header: 'Ouvrage', render: (row) => db.infrastructures.find((item) => item.id === row.infrastructureId)?.name ?? '—' },
        { key: 's', header: 'Statut', render: (row) => row.status },
        { key: 'a', header: '', render: (row) => row.status !== 'done' ? <Button size="sm" variant="secondary" onClick={() => commit('storage.write', 'Tâche avancée', (draft) => {
          const task = draft.maintenance.find((item) => item.id === row.id)
          if (!task) return
          task.status = task.status === 'planned' ? 'in_progress' : 'done'
        })}>Avancer</Button> : null },
      ]} />
      <h2 className="mb-2 mt-6 text-sm font-semibold">Équipements</h2>
      <DataTable rows={db.equipment} rowKey={(row) => row.id} columns={[
        { key: 'n', header: 'Équipement', render: (row) => row.name },
        { key: 'k', header: 'Type', render: (row) => row.kind },
        { key: 's', header: 'État', render: (row) => row.status },
      ]} />
    </div>
  )
}

export function StorageReportsPage() {
  const db = useDb()
  const filters = useWaterStore((state) => state.filters)
  const commit = useWaterStore((state) => state.commit)
  const days = visibleStorageDays(db, filters)
  const reports = db.reports.filter((item) => item.domain === 'storage' || item.domain === 'combined')
  return (
    <div>
      <PageHeader title="Rapports de stockage" description="Export du bilan agrégé de la période filtrée." actions={<Button variant="secondary" onClick={() => {
        const header = ['ouvrage', 'date', 'volume_m3', 'entrees', 'sorties', 'pertes', 'ecart']
        const body = days.slice(0, 400).map((day) => [day.infrastructureId, day.date, day.volumeM3, day.balance.totalIn, day.balance.totalOut, day.balance.totalLoss, day.balance.gapM3])
        downloadText('bilan-stockage-demo.csv', toCsv([header, ...body]))
        commit('storage.write', 'Rapport de bilan exporté', (draft) => {
          draft.reports.unshift({ id: uid('rpt'), title: 'Bilan de stockage exporté', kind: 'Bilan', domain: 'storage', createdAt: new Date().toISOString(), resourceId: null, infrastructureId: null, periodLabel: `${filters.periodDays} jours`, summary: `${body.length} lignes exportées.` })
        })
      }}>Exporter le bilan</Button>} />
      <DataTable rows={reports} rowKey={(row) => row.id} columns={[
        { key: 't', header: 'Rapport', render: (row) => row.title },
        { key: 'k', header: 'Type', render: (row) => row.kind },
        { key: 's', header: 'Synthèse', render: (row) => row.summary },
      ]} />
    </div>
  )
}
