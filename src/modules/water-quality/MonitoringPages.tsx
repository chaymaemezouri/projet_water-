import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { z } from 'zod'
import { DataTable } from '../../components/data-table.tsx'
import { ChartFrame, axisTick, gridColor } from '../../components/charts.tsx'
import { EmptyState, Notice, PageHeader, Panel } from '../../components/page-header.tsx'
import { Badge } from '../../components/ui/badge.tsx'
import { Button } from '../../components/ui/button.tsx'
import { Dialog } from '../../components/ui/dialog.tsx'
import { Field, SelectInput, TextArea, TextInput } from '../../components/ui/field.tsx'
import { categoryLabel, validationLabel } from '../../config/labels.ts'
import { useDb, useWaterStore } from '../../store/useWaterStore.ts'
import type { MeasureNature, MeasureSource } from '../../types/domain.ts'
import { downloadText, toCsv } from '../../utils/csv.ts'
import { descriptive } from '../../utils/stats.ts'
import { formatDateTime, formatNumber } from '../../utils/format.ts'
import { uid } from '../../utils/ids.ts'
import { visibleMeasurements } from '../../utils/metrics.ts'

export function PointsPage() {
  const db = useDb()
  const navigate = useNavigate()
  const filters = useWaterStore((state) => state.filters)
  const [status, setStatus] = useState('all')
  const rows = db.samplingPoints.filter((point) => {
    if (filters.resourceId !== 'all' && point.resourceId !== filters.resourceId) return false
    if (status !== 'all' && point.status !== status) return false
    return true
  })
  return (
    <div>
      <PageHeader title="Points de surveillance" description="Localisation, station, paramètres et dernière observation sont lus dans le même jeu de données." actions={<PointForm />} />
      <SelectInput aria-label="État" className="mb-3 max-w-xs" value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="all">Tous les états</option>
        <option value="active">Actif</option>
        <option value="anomaly">Anomalie</option>
        <option value="inactive">Inactif</option>
      </SelectInput>
      <DataTable
        rows={rows}
        rowKey={(row) => row.id}
        onRow={(row) => navigate(`/quality/points/${row.id}`)}
        columns={[
          { key: 'name', header: 'Point', sortValue: (row) => row.name, render: (row) => row.name },
          { key: 'resource', header: 'Ressource', render: (row) => db.resources.find((resource) => resource.id === row.resourceId)?.name },
          { key: 'station', header: 'Station', render: (row) => db.stations.find((station) => station.id === row.stationId)?.code },
          { key: 'freq', header: 'Fréquence', render: (row) => row.frequency },
          { key: 'status', header: 'État', render: (row) => <Badge tone={row.status === 'anomaly' ? 'danger' : 'ok'}>{row.status}</Badge> },
        ]}
      />
    </div>
  )
}

export function PointDetailPage() {
  const { id = '' } = useParams()
  const db = useDb()
  const point = db.samplingPoints.find((item) => item.id === id)
  if (!point) return <EmptyState title="Point introuvable" />
  const latest = [...db.measurements].reverse().find((measurement) => measurement.samplingPointId === point.id)
  return (
    <div>
      <PageHeader title={point.name} description={`${point.location.label} · ${point.location.lat.toFixed(2)}, ${point.location.lng.toFixed(2)}`} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Suivi">
          <p className="text-sm">Paramètres : {point.parameterIds.map((parameterId) => db.parameters.find((parameter) => parameter.id === parameterId)?.symbol).filter(Boolean).join(', ')}</p>
          <p className="mt-2 text-sm">Équipements : {point.equipment.join(', ')}</p>
          <p className="mt-2 text-sm">Dernière observation : {latest ? `${formatDateTime(latest.timestamp)} · ${latest.value} ${latest.unit}` : 'Aucune'}</p>
        </Panel>
        <Panel title="Historique récent">
          <ul className="max-h-64 space-y-1 overflow-auto text-sm">
            {db.measurements.filter((measurement) => measurement.samplingPointId === point.id).slice(-12).reverse().map((measurement) => (
              <li key={measurement.id}>{db.parameters.find((parameter) => parameter.id === measurement.parameterId)?.symbol} · {measurement.value} {measurement.unit}</li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  )
}

function PointForm() {
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Nouveau point</Button>
      <Dialog open={open} title="Créer un point de démonstration" onClose={() => setOpen(false)} footer={<Button form="point-form" type="submit">Créer</Button>}>
        <form id="point-form" className="grid gap-3" onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          const name = String(form.get('name') ?? '')
          const stationId = String(form.get('stationId') ?? '')
          const station = db.stations.find((item) => item.id === stationId)
          if (name.trim().length < 3 || !station) return
          const ok = commit('quality.write', 'Point de surveillance ajouté', (draft) => {
            draft.samplingPoints.push({
              id: uid('sp'),
              code: `SP-U-${draft.samplingPoints.length + 1}`,
              name,
              resourceId: station.resourceId,
              stationId: station.id,
              infrastructureId: station.infrastructureId,
              location: station.location,
              parameterIds: ['par-ph', 'par-turb'],
              frequency: String(form.get('frequency') ?? 'Hebdomadaire'),
              status: 'active',
              equipment: ['Saisie manuelle'],
            })
          })
          if (ok) setOpen(false)
        }}>
          <Field label="Nom"><TextInput name="name" required minLength={3} /></Field>
          <Field label="Station">
            <SelectInput name="stationId">{db.stations.map((station) => <option key={station.id} value={station.id}>{station.name}</option>)}</SelectInput>
          </Field>
          <Field label="Fréquence"><TextInput name="frequency" defaultValue="Hebdomadaire" /></Field>
        </form>
      </Dialog>
    </>
  )
}

export function ParametersPage() {
  const db = useDb()
  const navigate = useNavigate()
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const rows = db.parameters.filter((parameter) => (category === 'all' || parameter.category === category) && parameter.name.toLowerCase().includes(query.toLowerCase()))
  return (
    <div>
      <PageHeader title="Catalogue des paramètres" description="Le catalogue est une donnée, pas une liste figée dans les écrans. Un paramètre peut être ajouté ou retiré du suivi." actions={<ParameterForm />} />
      <div className="mb-3 flex flex-wrap gap-2">
        <TextInput aria-label="Recherche" className="max-w-xs" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nom" />
        <SelectInput aria-label="Catégorie" className="max-w-xs" value={category} onChange={(event) => setCategory(event.target.value)}>
          <option value="all">Toutes les catégories</option>
          {Object.entries(categoryLabel).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </SelectInput>
      </div>
      <DataTable rows={rows} rowKey={(row) => row.id} onRow={(row) => navigate(`/quality/parameters/${row.id}`)} columns={[
        { key: 'code', header: 'Code', sortValue: (row) => row.code, render: (row) => row.code },
        { key: 'name', header: 'Nom', sortValue: (row) => row.name, render: (row) => row.name },
        { key: 'symbol', header: 'Symbole', render: (row) => row.symbol },
        { key: 'category', header: 'Catégorie', render: (row) => categoryLabel[row.category] },
        { key: 'unit', header: 'Unité', render: (row) => row.unit },
        { key: 'status', header: 'Statut', render: (row) => <Badge>{row.status}</Badge> },
      ]} />
    </div>
  )
}

export function ParameterDetailPage() {
  const { id = '' } = useParams()
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const parameter = db.parameters.find((item) => item.id === id)
  if (!parameter) return <EmptyState title="Paramètre introuvable" />
  const linked = db.standards.filter((standard) => db.thresholds.some((threshold) => threshold.standardId === standard.id && threshold.parameterId === parameter.id))
  return (
    <div>
      <PageHeader title={parameter.name} description={parameter.description} actions={<Button variant="secondary" onClick={() => commit('quality.write', 'Statut du paramètre modifié', (draft) => {
        const target = draft.parameters.find((item) => item.id === parameter.id)
        if (!target) return
        target.status = target.status === 'active' ? 'retired' : 'active'
        target.history = [...target.history, { at: new Date().toISOString(), note: `Statut passé à ${target.status}.` }]
      })}>{parameter.status === 'active' ? 'Retirer du suivi' : 'Réactiver'}</Button>} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Référentiel de démonstration">
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <div><dt className="text-muted">Symbole</dt><dd>{parameter.symbol}</dd></div>
            <div><dt className="text-muted">Unité</dt><dd>{parameter.unit}</dd></div>
            <div><dt className="text-muted">Méthode</dt><dd>{parameter.method}</dd></div>
            <div><dt className="text-muted">Plage vraisemblable</dt><dd>{parameter.plausibleMin} – {parameter.plausibleMax}</dd></div>
          </dl>
          <p className="mt-3 text-sm">Référentiels fictifs associés : {linked.length ? linked.map((standard) => standard.name).join(', ') : 'aucun seuil fictif'}</p>
        </Panel>
        <Panel title="Historique">
          <ul className="space-y-2 text-sm">{[...parameter.history].reverse().map((entry) => <li key={entry.at}>{formatDateTime(entry.at)} — {entry.note}</li>)}</ul>
        </Panel>
      </div>
    </div>
  )
}

function ParameterForm() {
  const commit = useWaterStore((state) => state.commit)
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Ajouter un paramètre</Button>
      <Dialog open={open} title="Paramètre configurable" onClose={() => setOpen(false)} footer={<Button form="parameter-form" type="submit">Ajouter</Button>}>
        <form id="parameter-form" className="grid gap-3" onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          const name = String(form.get('name') ?? '').trim()
          const unit = String(form.get('unit') ?? '').trim()
          if (name.length < 2 || !unit) return
          const ok = commit('quality.write', 'Paramètre ajouté au catalogue', (draft) => {
            const id = uid('par')
            draft.parameters.push({
              id,
              code: id.toUpperCase(),
              name,
              symbol: name.slice(0, 4),
              category: 'microbiological',
              description: String(form.get('description') ?? 'Paramètre ajouté dans la maquette.'),
              unit,
              method: 'Méthode à préciser',
              status: 'draft',
              plausibleMin: 0,
              plausibleMax: 1000,
              direction: 'higher_worse',
              rangeIdeal: null,
              history: [{ at: new Date().toISOString(), note: 'Création depuis le catalogue.' }],
            })
            const units = draft.units
            if (!units.some((item) => item.symbol === unit)) units.push({ symbol: unit, name: unit, dimension: 'configurable' })
          })
          if (ok) setOpen(false)
        }}>
          <Field label="Nom"><TextInput name="name" required /></Field>
          <Field label="Unité"><TextInput name="unit" required placeholder="mg/L" /></Field>
          <Field label="Description"><TextArea name="description" /></Field>
        </form>
      </Dialog>
    </>
  )
}

const measureSchema = z.object({
  parameterId: z.string().min(1),
  stationId: z.string().min(1),
  value: z.number().finite('Valeur numérique requise'),
  timestamp: z.string().min(8, 'Date requise'),
  nature: z.enum(['measured', 'simulated']),
})

export function MeasurementsPage() {
  const db = useDb()
  const filters = useWaterStore((state) => state.filters)
  const commit = useWaterStore((state) => state.commit)
  const [parameterId, setParameterId] = useState('par-turb')
  const [stationId, setStationId] = useState('all')
  const [flag, setFlag] = useState('all')
  const [open, setOpen] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const base = visibleMeasurements(db, filters).filter((measurement) => measurement.parameterId === parameterId)
  const rows = base.filter((measurement) => {
    if (stationId !== 'all' && measurement.stationId !== stationId) return false
    if (flag === 'suspect' && !measurement.suspect) return false
    if (flag === 'simulated' && measurement.nature !== 'simulated') return false
    if (flag === 'missing') return false
    return true
  })
  const stats = descriptive(rows.map((measurement) => measurement.value))
  const chart = useMemo(() => {
    const stations = stationId === 'all' ? [...new Set(rows.map((measurement) => measurement.stationId))].slice(0, 3) : [stationId]
    const byDate = new Map<string, Record<string, number | string>>()
    for (const measurement of rows) {
      if (!stations.includes(measurement.stationId)) continue
      const date = measurement.timestamp.slice(0, 10)
      const entry = byDate.get(date) ?? { date }
      entry[measurement.stationId] = measurement.value
      byDate.set(date, entry)
    }
    return { stations, data: [...byDate.values()].sort((a, b) => String(a.date).localeCompare(String(b.date))) }
  }, [rows, stationId])
  const expected = filters.periodDays
  const presentDays = new Set(rows.map((measurement) => measurement.timestamp.slice(0, 10))).size
  const parameter = db.parameters.find((item) => item.id === parameterId)

  function exportRows() {
    const header = ['parameterCode', 'value', 'unit', 'timestamp', 'stationCode', 'source', 'nature', 'validation']
    const body = rows.map((measurement) => [
      db.parameters.find((item) => item.id === measurement.parameterId)?.code ?? '',
      measurement.value,
      measurement.unit,
      measurement.timestamp,
      db.stations.find((item) => item.id === measurement.stationId)?.code ?? '',
      measurement.source,
      measurement.nature,
      measurement.validationStatus,
    ])
    downloadText('mesures-water-demo.csv', toCsv([header, ...body]))
  }

  return (
    <div>
      <PageHeader
        title="Mesures"
        description="Les moyennes sont arithmétiques sur les valeurs disponibles. Les jours sans mesure sont signalés à part. Les valeurs simulées restent identifiées."
        actions={<><Button variant="secondary" onClick={exportRows}>Exporter CSV</Button><Button onClick={() => setOpen(true)}>Saisir une mesure</Button></>}
      />
      <div className="mb-3 flex flex-wrap gap-2">
        <SelectInput aria-label="Paramètre" className="max-w-xs" value={parameterId} onChange={(event) => setParameterId(event.target.value)}>
          {db.parameters.filter((item) => item.status !== 'retired').map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </SelectInput>
        <SelectInput aria-label="Station" className="max-w-xs" value={stationId} onChange={(event) => setStationId(event.target.value)}>
          <option value="all">Toutes les stations visibles</option>
          {db.stations.map((station) => <option key={station.id} value={station.id}>{station.name}</option>)}
        </SelectInput>
        <SelectInput aria-label="Nature" className="max-w-xs" value={flag} onChange={(event) => setFlag(event.target.value)}>
          <option value="all">Toutes</option>
          <option value="suspect">Suspectes</option>
          <option value="simulated">Simulées</option>
        </SelectInput>
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-4">
        <Panel title="Minimum"><p className="text-xl tabular-nums">{stats.min == null ? '—' : formatNumber(stats.min, 2)}</p></Panel>
        <Panel title="Maximum"><p className="text-xl tabular-nums">{stats.max == null ? '—' : formatNumber(stats.max, 2)}</p></Panel>
        <Panel title="Moyenne disponible"><p className="text-xl tabular-nums">{stats.mean == null ? '—' : formatNumber(stats.mean, 2)}</p></Panel>
        <Panel title="Jours couverts"><p className="text-xl tabular-nums">{presentDays} / {expected}</p></Panel>
      </div>
      {presentDays < expected ? <div className="mb-3"><Notice>Des jours de la période n'ont pas de mesure validée pour ce filtre. Ce ne sont pas des zéros.</Notice></div> : null}
      <ChartFrame title={parameter?.name ?? 'Série'} subtitle={parameter?.unit}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chart.data}>
            <CartesianGrid stroke={gridColor} vertical={false} />
            <XAxis dataKey="date" tick={axisTick} tickFormatter={(value) => String(value).slice(5)} />
            <YAxis tick={axisTick} />
            <Tooltip />
            {chart.stations.map((id, index) => (
              <Line key={id} dataKey={id} name={db.stations.find((station) => station.id === id)?.code ?? id} stroke={['#6650b8', '#2463c5', '#0f766e'][index] ?? '#6650b8'} dot={false} connectNulls />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </ChartFrame>
      <div className="mt-4">
        <DataTable rows={rows} rowKey={(row) => row.id} columns={[
          { key: 'time', header: 'Date', sortValue: (row) => row.timestamp, render: (row) => formatDateTime(row.timestamp) },
          { key: 'station', header: 'Station', render: (row) => db.stations.find((station) => station.id === row.stationId)?.code },
          { key: 'value', header: 'Valeur', sortValue: (row) => row.value, className: 'tabular-nums', render: (row) => `${row.value} ${row.unit}` },
          { key: 'source', header: 'Provenance', render: (row) => row.source },
          { key: 'nature', header: 'Nature', render: (row) => row.nature === 'simulated' ? 'Simulée' : 'Mesurée' },
          { key: 'status', header: 'Validation', render: (row) => <Badge tone={row.suspect ? 'warn' : 'neutral'}>{validationLabel[row.validationStatus]}</Badge> },
        ]} />
      </div>
      <Dialog open={open} title="Saisie manuelle" description="La mesure est marquée comme saisie et reste dans le jeu de démonstration de ce navigateur." onClose={() => setOpen(false)} footer={<Button form="measure-form" type="submit">Enregistrer</Button>}>
        <form id="measure-form" className="grid gap-3" onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          const parsed = measureSchema.safeParse({
            parameterId: String(form.get('parameterId') ?? ''),
            stationId: String(form.get('stationId') ?? ''),
            value: Number(String(form.get('value') ?? '').replace(',', '.')),
            timestamp: String(form.get('timestamp') ?? ''),
            nature: String(form.get('nature') ?? 'measured'),
          })
          if (!parsed.success) {
            const next: Record<string, string> = {}
            for (const issue of parsed.error.issues) next[issue.path.join('.')] = issue.message
            setErrors(next)
            return
          }
          const station = db.stations.find((item) => item.id === parsed.data.stationId)
          const chosen = db.parameters.find((item) => item.id === parsed.data.parameterId)
          if (!station || !chosen) return
          const ok = commit('quality.write', 'Mesure manuelle ajoutée', (draft) => {
            draft.measurements.push({
              id: uid('usr'),
              parameterId: chosen.id,
              value: parsed.data.value,
              unit: chosen.unit,
              timestamp: new Date(parsed.data.timestamp).toISOString(),
              resourceId: station.resourceId,
              stationId: station.id,
              samplingPointId: draft.samplingPoints.find((point) => point.stationId === station.id)?.id ?? null,
              infrastructureId: station.infrastructureId,
              location: station.location,
              source: 'manual' satisfies MeasureSource,
              validationStatus: 'pending',
              nature: parsed.data.nature as MeasureNature,
              suspect: parsed.data.value < chosen.plausibleMin || parsed.data.value > chosen.plausibleMax,
            })
          })
          if (ok) setOpen(false)
        }}>
          <Field label="Paramètre" error={errors.parameterId}>
            <SelectInput name="parameterId" defaultValue={parameterId}>{db.parameters.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</SelectInput>
          </Field>
          <Field label="Station" error={errors.stationId}>
            <SelectInput name="stationId">{db.stations.map((station) => <option key={station.id} value={station.id}>{station.name}</option>)}</SelectInput>
          </Field>
          <Field label="Valeur" error={errors.value}><TextInput name="value" required /></Field>
          <Field label="Date et heure" error={errors.timestamp}><TextInput name="timestamp" type="datetime-local" required /></Field>
          <Field label="Nature">
            <SelectInput name="nature"><option value="measured">Mesurée</option><option value="simulated">Simulée</option></SelectInput>
          </Field>
        </form>
      </Dialog>
    </div>
  )
}
