import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { z } from 'zod'
import { DataTable } from '../../components/data-table.tsx'
import { MapView } from '../../components/map-view.tsx'
import { EmptyState, PageHeader, Panel } from '../../components/page-header.tsx'
import { Badge } from '../../components/ui/badge.tsx'
import { Button } from '../../components/ui/button.tsx'
import { Dialog } from '../../components/ui/dialog.tsx'
import { Field, SelectInput, TextArea, TextInput } from '../../components/ui/field.tsx'
import { resourceTypeLabel, usageLabel } from '../../config/labels.ts'
import { useDb, useWaterStore } from '../../store/useWaterStore.ts'
import type { ResourceType, UsageCode, WaterResource } from '../../types/domain.ts'
import { uid } from '../../utils/ids.ts'
import { formatDate, formatNumber } from '../../utils/format.ts'
import { visibleResources } from '../../utils/metrics.ts'

const schema = z.object({
  name: z.string().min(3, 'Indiquez au moins 3 caractères'),
  type: z.enum(['reservoir', 'river', 'lake', 'groundwater', 'treated_effluent']),
  regionId: z.string().min(1, 'Choisissez une région'),
  description: z.string().min(10, 'Décrivez la ressource en quelques mots'),
  lat: z.number().min(27, 'Latitude hors du Maroc de démonstration').max(36),
  lng: z.number().min(-13, 'Longitude hors du Maroc de démonstration').max(-1),
  usages: z.array(z.enum(['aep', 'irrigation', 'industry', 'ecological', 'reuse'])).min(1, 'Choisissez un usage'),
})

export function ResourcesPage() {
  const db = useDb()
  const filters = useWaterStore((state) => state.filters)
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rows = visibleResources(db, filters).filter((resource) => resource.name.toLowerCase().includes(query.toLowerCase()) || resource.code.toLowerCase().includes(query.toLowerCase()))
  return (
    <div>
      <PageHeader title="Ressources surveillées" description="Chaque ressource partage son identifiant avec les ouvrages, les points et les mesures." actions={<Button onClick={() => setOpen(true)}>Ajouter une ressource</Button>} />
      <TextInput aria-label="Filtrer les ressources" placeholder="Filtrer par nom ou code" value={query} onChange={(event) => setQuery(event.target.value)} className="mb-3 max-w-sm" />
      <DataTable
        rows={rows}
        rowKey={(row) => row.id}
        onRow={(row) => navigate(`/quality/resources/${row.id}`)}
        columns={[
          { key: 'code', header: 'Code', sortValue: (row) => row.code, render: (row) => row.code },
          { key: 'name', header: 'Nom', sortValue: (row) => row.name, render: (row) => row.name },
          { key: 'type', header: 'Type', sortValue: (row) => row.type, render: (row) => resourceTypeLabel[row.type] },
          { key: 'region', header: 'Région', render: (row) => db.regions.find((region) => region.id === row.regionId)?.code },
          { key: 'usages', header: 'Usages', render: (row) => row.usages.map((usage) => usageLabel[usage]).join(', ') },
          { key: 'infra', header: 'Ouvrages', sortValue: (row) => row.infrastructureIds.length, render: (row) => row.infrastructureIds.length },
        ]}
      />
      <ResourceDialog open={open} onClose={() => setOpen(false)} />
    </div>
  )
}

export function ResourceDetailPage() {
  const { id = '' } = useParams()
  const db = useDb()
  const resource = db.resources.find((item) => item.id === id)
  const [editing, setEditing] = useState(false)
  if (!resource) return <EmptyState title="Ressource introuvable" />
  const points = db.samplingPoints.filter((point) => point.resourceId === resource.id)
  const infras = db.infrastructures.filter((infra) => infra.resourceId === resource.id)
  const series = db.measurements
    .filter((measurement) => measurement.resourceId === resource.id && measurement.parameterId === 'par-turb' && measurement.validationStatus === 'validated')
    .slice(-40)
  return (
    <div>
      <PageHeader title={resource.name} description={resource.description} actions={<Button variant="secondary" onClick={() => setEditing(true)}>Modifier</Button>} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Caractéristiques">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-muted">Code</dt><dd>{resource.code}</dd></div>
            <div><dt className="text-muted">Type</dt><dd>{resourceTypeLabel[resource.type]}</dd></div>
            <div><dt className="text-muted">Bassin</dt><dd>{resource.basin}</dd></div>
            <div><dt className="text-muted">Usages</dt><dd>{resource.usages.map((usage) => usageLabel[usage]).join(', ')}</dd></div>
          </dl>
        </Panel>
        <MapView height={260} zoom={8} markers={[{ id: resource.id, lat: resource.location.lat, lng: resource.location.lng, label: resource.name, color: '#6650b8' }]} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Points de surveillance">
          <ul className="space-y-2 text-sm">{points.map((point) => <li key={point.id}><Link className="text-brand" to={`/quality/points/${point.id}`}>{point.name}</Link></li>)}</ul>
        </Panel>
        <Panel title="Ouvrages liés">
          <ul className="space-y-2 text-sm">
            {infras.map((infra) => <li key={infra.id}><Link className="text-brand" to={infra.kind === 'dam' ? `/storage/dams/${infra.id}` : `/storage/reservoirs/${infra.id}`}>{infra.name}</Link> <Badge tone="storage">{formatNumber(infra.volumeStoredM3 / 1_000_000, 2)} hm³</Badge></li>)}
          </ul>
        </Panel>
      </div>
      <div className="mt-4">
        <Panel title="Historique de turbidité validée">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series.map((measurement) => ({ date: formatDate(measurement.timestamp), value: measurement.value }))}>
                <XAxis dataKey="date" hide />
                <YAxis />
                <Tooltip />
                <Line dataKey="value" stroke="#6650b8" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
      <ResourceDialog open={editing} onClose={() => setEditing(false)} initial={resource} />
    </div>
  )
}

function ResourceDialog({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: WaterResource }) {
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [usages, setUsages] = useState<UsageCode[]>(initial?.usages ?? ['aep'])
  if (!open) return null
  return (
    <Dialog open={open} title={initial ? 'Modifier la ressource' : 'Nouvelle ressource de démonstration'} onClose={onClose} footer={<Button form="resource-form" type="submit">Enregistrer</Button>}>
      <form
        id="resource-form"
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          const parsed = schema.safeParse({
            name: String(form.get('name') ?? ''),
            type: String(form.get('type') ?? ''),
            regionId: String(form.get('regionId') ?? ''),
            description: String(form.get('description') ?? ''),
            lat: Number(form.get('lat')),
            lng: Number(form.get('lng')),
            usages,
          })
          if (!parsed.success) {
            const next: Record<string, string> = {}
            for (const issue of parsed.error.issues) next[issue.path.join('.')] = issue.message
            setErrors(next)
            return
          }
          const ok = commit('quality.write', initial ? 'Ressource modifiée' : 'Ressource de démonstration ajoutée', (draft) => {
            if (initial) {
              const target = draft.resources.find((item) => item.id === initial.id)
              if (!target) return
              Object.assign(target, { ...parsed.data, location: { ...target.location, lat: parsed.data.lat, lng: parsed.data.lng } })
            } else {
              draft.resources.push({
                id: uid('wr'),
                code: `RES-${draft.resources.length + 1}`,
                name: parsed.data.name,
                type: parsed.data.type as ResourceType,
                regionId: parsed.data.regionId,
                location: { lat: parsed.data.lat, lng: parsed.data.lng, label: parsed.data.name },
                usages: parsed.data.usages,
                infrastructureIds: [],
                basin: 'Bassin non rattaché',
                description: parsed.data.description,
              })
            }
          })
          if (ok) onClose()
        }}
      >
        <Field label="Nom" error={errors.name}><TextInput name="name" defaultValue={initial?.name} /></Field>
        <Field label="Type" error={errors.type}>
          <SelectInput name="type" defaultValue={initial?.type ?? 'river'}>
            {Object.entries(resourceTypeLabel).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </SelectInput>
        </Field>
        <Field label="Région" error={errors.regionId}>
          <SelectInput name="regionId" defaultValue={initial?.regionId ?? db.regions[0]?.id}>
            {db.regions.map((region) => <option key={region.id} value={region.id}>{region.name}</option>)}
          </SelectInput>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Latitude" error={errors.lat}><TextInput name="lat" defaultValue={initial?.location.lat ?? 33.5} /></Field>
          <Field label="Longitude" error={errors.lng}><TextInput name="lng" defaultValue={initial?.location.lng ?? -6.5} /></Field>
        </div>
        <fieldset>
          <legend className="mb-1 text-sm font-medium">Usages</legend>
          <div className="flex flex-wrap gap-3 text-sm">
            {(Object.keys(usageLabel) as UsageCode[]).map((usage) => (
              <label key={usage} className="flex items-center gap-1">
                <input type="checkbox" checked={usages.includes(usage)} onChange={(event) => setUsages((current) => event.target.checked ? [...current, usage] : current.filter((item) => item !== usage))} />
                {usageLabel[usage]}
              </label>
            ))}
          </div>
          {errors.usages ? <p className="mt-1 text-xs text-danger">{errors.usages}</p> : null}
        </fieldset>
        <Field label="Description" error={errors.description}><TextArea name="description" defaultValue={initial?.description} /></Field>
      </form>
    </Dialog>
  )
}
