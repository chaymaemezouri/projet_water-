import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { DataTable } from '../../components/data-table.tsx'
import { EmptyState, PageHeader, Panel } from '../../components/page-header.tsx'
import { Badge } from '../../components/ui/badge.tsx'
import { Button } from '../../components/ui/button.tsx'
import { Dialog } from '../../components/ui/dialog.tsx'
import { Field, SelectInput, TextArea, TextInput } from '../../components/ui/field.tsx'
import { sampleStatusFallback } from '../../config/labels.ts'
import { useDb, useWaterStore } from '../../store/useWaterStore.ts'
import type { SampleStatus } from '../../types/domain.ts'
import { formatDateTime } from '../../utils/format.ts'
import { uid } from '../../utils/ids.ts'

const order: SampleStatus[] = ['created', 'identified', 'collected', 'sent', 'received', 'in_analysis', 'results_received', 'validated', 'archived']

export function SamplesPage() {
  const db = useDb()
  const [status, setStatus] = useState('all')
  const [open, setOpen] = useState(false)
  const rows = db.samples.filter((sample) => status === 'all' || sample.status === status)
  return (
    <div>
      <PageHeader title="Prélèvements" description="Le circuit va de la création à l'archivage. Les statuts sont configurables dans l'administration." actions={<Button onClick={() => setOpen(true)}>Nouveau prélèvement</Button>} />
      <SelectInput aria-label="Statut" className="mb-3 max-w-xs" value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="all">Tous les statuts</option>
        {db.sampleStatuses.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
      </SelectInput>
      <DataTable rows={rows} rowKey={(row) => row.id} columns={[
        { key: 'code', header: 'Échantillon', render: (row) => <Link className="text-brand" to={`/quality/samples/${row.id}`}>{row.code}</Link> },
        { key: 'resource', header: 'Ressource', render: (row) => db.resources.find((resource) => resource.id === row.resourceId)?.name },
        { key: 'date', header: 'Date', sortValue: (row) => row.collectedAt, render: (row) => formatDateTime(row.collectedAt) },
        { key: 'status', header: 'Statut', render: (row) => <Badge tone={row.status === 'rejected' ? 'danger' : 'brand'}>{db.sampleStatuses.find((item) => item.id === row.status)?.label ?? sampleStatusFallback[row.status]}</Badge> },
      ]} />
      <SampleWizard open={open} onClose={() => setOpen(false)} />
    </div>
  )
}

export function SampleDetailPage() {
  const { id = '' } = useParams()
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const sample = db.samples.find((item) => item.id === id)
  if (!sample) return <EmptyState title="Prélèvement introuvable" />
  const results = db.analyses.filter((analysis) => analysis.sampleId === sample.id)
  const index = order.indexOf(sample.status)
  return (
    <div>
      <PageHeader title={sample.code} description={sample.conditions} actions={
        <>
          <Button variant="secondary" disabled={sample.status === 'archived' || sample.status === 'rejected'} onClick={() => commit('lab.write', 'Prélèvement rejeté', (draft) => advance(draft, sample.id, 'rejected', 'Rejet de démonstration.'))}>Rejeter</Button>
          <Button disabled={index < 0 || index >= order.length - 1} onClick={() => commit('lab.write', 'Statut du prélèvement avancé', (draft) => advance(draft, sample.id, order[index + 1] ?? 'archived', 'Étape suivante du circuit.'))}>Étape suivante</Button>
        </>
      } />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Fiche">
          <p className="text-sm">Ressource : {db.resources.find((resource) => resource.id === sample.resourceId)?.name}</p>
          <p className="mt-1 text-sm">Point : {db.samplingPoints.find((point) => point.id === sample.samplingPointId)?.name}</p>
          <p className="mt-1 text-sm">Responsable : {db.users.find((user) => user.id === sample.responsibleId)?.name}</p>
          <p className="mt-1 text-sm">Laboratoire : {db.laboratories.find((lab) => lab.id === sample.laboratoryId)?.name ?? 'Non transmis'}</p>
          <p className="mt-1 text-sm">Analyses demandées : {sample.requestedParameterIds.map((parameterId) => db.parameters.find((parameter) => parameter.id === parameterId)?.symbol).join(', ')}</p>
        </Panel>
        <Panel title="Historique des statuts">
          <ol className="space-y-2 text-sm">
            {sample.history.map((entry) => <li key={`${entry.at}-${entry.status}`}>{formatDateTime(entry.at)} — {db.sampleStatuses.find((item) => item.id === entry.status)?.label ?? entry.status}. {entry.note}</li>)}
          </ol>
        </Panel>
      </div>
      <div className="mt-4">
        <Panel title="Résultats">
          {results.length === 0 ? <p className="text-sm text-muted">Pas encore de résultat. Les résultats apparaissent à partir du statut « résultats reçus ».</p> : (
            <ul className="space-y-2 text-sm">
              {results.map((result) => (
                <li key={result.id}>
                  {db.parameters.find((parameter) => parameter.id === result.parameterId)?.name} — brut {result.rawValue ?? '—'} {result.unit}
                  {result.validationStatus === 'validated' ? ` · validé ${result.validatedValue}` : ' · non validé'}
                  {result.lod != null ? ` · LD ${result.lod}` : ''}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  )
}

function advance(draft: ReturnType<typeof useDb>, sampleId: string, status: SampleStatus, note: string) {
  const sample = draft.samples.find((item) => item.id === sampleId)
  if (!sample) return
  sample.status = status
  sample.history.push({ at: new Date().toISOString(), status, by: draft.users.find((user) => user.id === draft.currentUserId)?.name ?? 'Opérateur', note })
  if (status === 'results_received' && !draft.analyses.some((analysis) => analysis.sampleId === sample.id)) {
    for (const parameterId of sample.requestedParameterIds.slice(0, 3)) {
      const parameter = draft.parameters.find((item) => item.id === parameterId)
      draft.analyses.push({
        id: uid('an'),
        sampleId: sample.id,
        laboratoryId: sample.laboratoryId ?? 'lab-atlas',
        parameterId,
        rawValue: null,
        unit: parameter?.unit ?? '',
        lod: 0.01,
        method: parameter?.method ?? 'Méthode de démonstration',
        validationStatus: 'raw',
        validatedValue: null,
        validatedBy: null,
        validatedAt: null,
        documentName: null,
      })
    }
  }
}

function SampleWizard({ open, onClose }: { open: boolean; onClose: () => void }) {
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const [draft, setDraft] = useState({ resourceId: db.resources[0]?.id ?? '', pointId: '', at: '2026-12-13T09:00', responsibleId: db.currentUserId, conditions: '', parameters: ['par-ph', 'par-turb'], lab: 'lab-atlas' })
  const points = db.samplingPoints.filter((point) => point.resourceId === draft.resourceId)
  if (!open) return null
  return (
    <Dialog open={open} title={`Prélèvement — étape ${step + 1} / 4`} onClose={onClose} footer={
      <>
        {step > 0 ? <Button variant="secondary" onClick={() => setStep((value) => value - 1)}>Retour</Button> : null}
        {step < 3 ? <Button onClick={() => {
          if (step === 0 && !draft.resourceId) return setError('Choisissez une ressource')
          if (step === 1 && !draft.pointId) return setError('Choisissez un point')
          if (step === 2 && draft.conditions.trim().length < 5) return setError('Décrivez les conditions')
          setError('')
          setStep((value) => value + 1)
        }}>Continuer</Button> : <Button onClick={() => {
          const point = db.samplingPoints.find((item) => item.id === draft.pointId)
          if (!point) return setError('Point invalide')
          const ok = commit('lab.write', 'Prélèvement créé', (database) => {
            database.samples.unshift({
              id: uid('smp'),
              code: `ECH-U-${database.samples.length + 1}`,
              resourceId: draft.resourceId,
              samplingPointId: point.id,
              infrastructureId: point.infrastructureId,
              collectedAt: new Date(draft.at).toISOString(),
              responsibleId: draft.responsibleId,
              conditions: draft.conditions,
              requestedParameterIds: draft.parameters,
              laboratoryId: draft.lab,
              status: 'created',
              history: [{ at: new Date().toISOString(), status: 'created', by: 'Saisie', note: 'Création du prélèvement de démonstration.' }],
            })
          })
          if (ok) onClose()
        }}>Créer</Button>}
      </>
    }>
      {error ? <p className="mb-2 text-sm text-danger">{error}</p> : null}
      {step === 0 ? <Field label="Ressource"><SelectInput value={draft.resourceId} onChange={(event) => setDraft({ ...draft, resourceId: event.target.value, pointId: '' })}>{db.resources.map((resource) => <option key={resource.id} value={resource.id}>{resource.name}</option>)}</SelectInput></Field> : null}
      {step === 1 ? (
        <div className="grid gap-3">
          <Field label="Point"><SelectInput value={draft.pointId} onChange={(event) => setDraft({ ...draft, pointId: event.target.value })}><option value="">Choisir</option>{points.map((point) => <option key={point.id} value={point.id}>{point.name}</option>)}</SelectInput></Field>
          <Field label="Date et heure"><TextInput type="datetime-local" value={draft.at} onChange={(event) => setDraft({ ...draft, at: event.target.value })} /></Field>
          <Field label="Responsable"><SelectInput value={draft.responsibleId} onChange={(event) => setDraft({ ...draft, responsibleId: event.target.value })}>{db.users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}</SelectInput></Field>
        </div>
      ) : null}
      {step === 2 ? <Field label="Conditions de prélèvement"><TextArea value={draft.conditions} onChange={(event) => setDraft({ ...draft, conditions: event.target.value })} /></Field> : null}
      {step === 3 ? (
        <div className="grid gap-3 text-sm">
          <Field label="Laboratoire"><SelectInput value={draft.lab} onChange={(event) => setDraft({ ...draft, lab: event.target.value })}>{db.laboratories.map((lab) => <option key={lab.id} value={lab.id}>{lab.name}</option>)}</SelectInput></Field>
          <p>Analyses demandées : pH et turbidité. Le prélèvement sera créé au statut « créé ».</p>
        </div>
      ) : null}
    </Dialog>
  )
}

export function LaboratoriesPage() {
  const db = useDb()
  return (
    <div>
      <PageHeader title="Laboratoires" description="Organismes fictifs. Aucune accréditation réelle n'est représentée." />
      <div className="grid gap-3 md:grid-cols-3">
        {db.laboratories.map((lab) => (
          <Panel key={lab.id} title={lab.name}>
            <p className="text-sm">{lab.city} · {db.regions.find((region) => region.id === lab.regionId)?.name}</p>
            <p className="mt-2 text-xs text-muted">{lab.accreditation}</p>
            <Badge tone={lab.status === 'active' ? 'ok' : 'warn'}>{lab.status === 'active' ? 'Actif' : 'Suspendu'}</Badge>
          </Panel>
        ))}
      </div>
    </div>
  )
}

export function AnalysesPage() {
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const [status, setStatus] = useState('all')
  const rows = db.analyses.filter((analysis) => status === 'all' || analysis.validationStatus === status)
  return (
    <div>
      <PageHeader title="Analyses de laboratoire" description="Les résultats bruts et les résultats validés sont séparés. La conformité est calculée ailleurs, elle n'est pas stockée comme une valeur d'analyse." />
      <SelectInput aria-label="Validation" className="mb-3 max-w-xs" value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="all">Tous</option>
        <option value="raw">Bruts</option>
        <option value="validated">Validés</option>
        <option value="rejected">Rejetés</option>
      </SelectInput>
      <DataTable rows={rows} rowKey={(row) => row.id} columns={[
        { key: 'sample', header: 'Échantillon', render: (row) => <Link className="text-brand" to={`/quality/samples/${row.sampleId}`}>{db.samples.find((sample) => sample.id === row.sampleId)?.code}</Link> },
        { key: 'parameter', header: 'Paramètre', render: (row) => db.parameters.find((parameter) => parameter.id === row.parameterId)?.name },
        { key: 'raw', header: 'Brut', render: (row) => row.rawValue ?? '—' },
        { key: 'valid', header: 'Validé', render: (row) => row.validatedValue ?? '—' },
        { key: 'state', header: 'Statut', render: (row) => row.validationStatus },
        { key: 'action', header: '', render: (row) => row.validationStatus === 'raw' ? <Button size="sm" variant="secondary" onClick={() => commit('lab.write', 'Résultat validé', (draft) => {
          const target = draft.analyses.find((item) => item.id === row.id)
          if (!target) return
          target.validationStatus = 'validated'
          target.validatedValue = target.rawValue
          target.validatedAt = new Date().toISOString()
          target.validatedBy = draft.users.find((user) => user.id === draft.currentUserId)?.name ?? 'Laboratoire'
        })}>Valider</Button> : null },
      ]} />
    </div>
  )
}
