import { useMemo, useState } from 'react'
import readXlsxFile from 'read-excel-file/browser'
import { DataTable } from '../../components/data-table.tsx'
import { Notice, PageHeader, Panel } from '../../components/page-header.tsx'
import { Button } from '../../components/ui/button.tsx'
import { Field, SelectInput } from '../../components/ui/field.tsx'
import { useDb, useWaterStore } from '../../store/useWaterStore.ts'
import { downloadText, parseCsv, parseDecimal, toCsv } from '../../utils/csv.ts'
import { formatDateTime } from '../../utils/format.ts'
import { uid } from '../../utils/ids.ts'

type Domain = 'quality' | 'storage' | 'shared'
const fields = ['parameter', 'value', 'unit', 'timestamp', 'resource', 'station'] as const
type FieldKey = (typeof fields)[number]

const fieldLabel: Record<FieldKey, string> = {
  parameter: 'Paramètre (id ou symbole)',
  value: 'Valeur',
  unit: 'Unité',
  timestamp: 'Date et heure',
  resource: 'Ressource (id)',
  station: 'Station (id)',
}

export function DataCenterPage() {
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const [domain, setDomain] = useState<'all' | Domain>('all')
  const [rows, setRows] = useState<string[][]>([])
  const [filename, setFilename] = useState('')
  const [format, setFormat] = useState('')
  const [error, setError] = useState('')
  const [mapping, setMapping] = useState<Record<FieldKey, string>>({ parameter: '', value: '', unit: '', timestamp: '', resource: '', station: '' })
  const headers = rows[0] ?? []
  const body = rows.slice(1)
  const datasets = db.datasets.filter((item) => domain === 'all' || item.domain === domain)

  const report = useMemo(() => validate(body, headers, mapping, db), [body, headers, mapping, db])

  async function onFile(file: File) {
    setError('')
    setFilename(file.name)
    const lower = file.name.toLowerCase()
    try {
      if (lower.endsWith('.csv') || lower.endsWith('.txt')) {
        setFormat('csv')
        setRows(parseCsv(await file.text()))
      } else if (lower.endsWith('.json')) {
        setFormat('json')
        setRows(jsonToRows(JSON.parse(await file.text())))
      } else if (lower.endsWith('.xlsx')) {
        setFormat('xlsx')
        const sheets = await readXlsxFile(file)
        const data = sheets[0]?.data ?? []
        setRows(data.map((line) => line.map((cell) => (cell == null ? '' : cell instanceof Date ? cell.toISOString() : String(cell)))))
      } else {
        setError('Format accepté : CSV, JSON ou Excel (.xlsx).')
      }
    } catch {
      setError('Le fichier n\'a pas pu être lu.')
      setRows([])
    }
  }

  return (
    <div>
      <PageHeader title="Data Center" description="Catalogue, aperçu, correspondance des colonnes et import dans le jeu de démonstration. Les mesures importées restent identifiées comme saisies." />
      <SelectInput aria-label="Domaine" className="mb-3 max-w-xs" value={domain} onChange={(event) => setDomain(event.target.value as 'all' | Domain)}>
        <option value="all">Tous les domaines</option>
        <option value="quality">Qualité</option>
        <option value="storage">Stockage</option>
        <option value="shared">Communs</option>
      </SelectInput>
      <DataTable rows={datasets} rowKey={(row) => row.id} columns={[
        { key: 'n', header: 'Jeu', render: (row) => row.name },
        { key: 'd', header: 'Domaine', render: (row) => row.domain },
        { key: 'r', header: 'Enregistrements', sortValue: (row) => row.records, render: (row) => row.records },
        { key: 'p', header: 'Provenance', render: (row) => row.provenance },
        { key: 'e', header: '', render: (row) => <Button size="sm" variant="secondary" onClick={() => downloadText(`${row.id}.csv`, toCsv([['id', 'nom', 'domaine', 'enregistrements'], [row.id, row.name, row.domain, row.records]]))}>Exporter</Button> },
      ]} />

      <div className="mt-6">
        <Panel title="Importation">
          <input aria-label="Fichier de données" type="file" accept=".csv,.json,.xlsx,text/csv,application/json" onChange={(event) => { const file = event.target.files?.[0]; if (file) void onFile(file) }} />
          {error ? <p className="mt-2 text-sm text-danger">{error}</p> : null}
          {headers.length > 0 ? (
            <div className="mt-4 grid gap-2 md:grid-cols-3">
              {fields.map((field) => (
                <Field key={field} label={fieldLabel[field]}>
                  <SelectInput value={mapping[field]} onChange={(event) => setMapping({ ...mapping, [field]: event.target.value })}>
                    <option value="">Non mappé</option>
                    {headers.map((header) => <option key={header} value={header}>{header}</option>)}
                  </SelectInput>
                </Field>
              ))}
            </div>
          ) : null}
          {body.length > 0 ? (
            <>
              <p className="mt-3 text-sm">{body.length} ligne(s) lues dans {filename}. {report.missing} valeur(s) manquante(s), {report.duplicates} doublon(s), {report.rejected} ligne(s) rejetée(s).</p>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead><tr>{headers.map((header) => <th key={header} className="border-b border-line px-2 py-1">{header}</th>)}</tr></thead>
                  <tbody>{body.slice(0, 8).map((line, index) => <tr key={index}>{line.map((cell, cellIndex) => <td key={cellIndex} className="border-b border-line px-2 py-1">{cell}</td>)}</tr>)}</tbody>
                </table>
              </div>
              <Button className="mt-3" disabled={report.accepted.length === 0} onClick={() => {
                const accepted = report.accepted
                const ok = commit('import', 'Import de mesures enregistré', (draft) => {
                  for (const measurement of accepted) draft.measurements.push(measurement)
                  draft.imports.unshift({ id: uid('imp'), filename, format, domain: 'quality', importedAt: new Date().toISOString(), rows: body.length, rejected: report.rejected, status: 'committed', note: `${accepted.length} mesure(s) ajoutée(s). Unités non reconnues rejetées.` })
                })
                if (ok) { setRows([]); setFilename('') }
              }}>Importer les lignes valides</Button>
            </>
          ) : <p className="mt-3 text-sm text-muted">Déposez un fichier. Pour un CSV de mesures, les colonnes peuvent s'appeler parameter, value, unit, timestamp, resource, station.</p>}
        </Panel>
      </div>

      <div className="mt-4">
        <Panel title="Historique des imports">
          {db.imports.length === 0 ? <p className="text-sm text-muted">Aucun import.</p> : (
            <ul className="space-y-2 text-sm">{db.imports.map((job) => <li key={job.id}>{formatDateTime(job.importedAt)} — {job.filename} — {job.rows} lignes, {job.rejected} rejetées. {job.note}</li>)}</ul>
          )}
        </Panel>
      </div>
      <div className="mt-4"><Notice>Les sources du jeu sont simulées : {db.sources.map((source) => source.name).join(', ')}.</Notice></div>
    </div>
  )
}

function jsonToRows(value: unknown): string[][] {
  if (!Array.isArray(value) || value.length === 0 || typeof value[0] !== 'object' || value[0] == null) {
    throw new Error('JSON attendu : tableau d\'objets')
  }
  const keys = Object.keys(value[0] as Record<string, unknown>)
  const lines = value.map((item) => keys.map((key) => String((item as Record<string, unknown>)[key] ?? '')))
  return [keys, ...lines]
}

function validate(body: string[][], headers: string[], mapping: Record<FieldKey, string>, db: ReturnType<typeof useDb>) {
  const indexOf = (field: FieldKey) => headers.indexOf(mapping[field])
  const indexes = Object.fromEntries(fields.map((field) => [field, indexOf(field)])) as Record<FieldKey, number>
  if (fields.some((field) => indexes[field] < 0)) return { accepted: [], missing: 0, duplicates: 0, rejected: body.length }
  const seen = new Set<string>()
  let missing = 0
  let duplicates = 0
  let rejected = 0
  const accepted: ReturnType<typeof useDb>['measurements'] = []
  for (const line of body) {
    const raw = Object.fromEntries(fields.map((field) => [field, line[indexes[field]] ?? ''])) as Record<FieldKey, string>
    if (fields.some((field) => raw[field].trim() === '')) { missing += 1; rejected += 1; continue }
    const parameter = db.parameters.find((item) => item.id === raw.parameter || item.symbol.toLowerCase() === raw.parameter.toLowerCase())
    const resource = db.resources.find((item) => item.id === raw.resource)
    const station = db.stations.find((item) => item.id === raw.station && item.resourceId === resource?.id)
    const value = parseDecimal(raw.value)
    const stamp = new Date(raw.timestamp)
    if (!parameter || !resource || !station || value == null || Number.isNaN(stamp.getTime()) || raw.unit !== parameter.unit) {
      rejected += 1
      continue
    }
    const key = `${parameter.id}|${station.id}|${stamp.toISOString()}`
    if (seen.has(key)) { duplicates += 1; rejected += 1; continue }
    seen.add(key)
    accepted.push({
      id: uid('usr'),
      parameterId: parameter.id,
      value,
      unit: parameter.unit,
      timestamp: stamp.toISOString(),
      resourceId: resource.id,
      stationId: station.id,
      samplingPointId: null,
      infrastructureId: station.infrastructureId,
      location: station.location,
      source: 'import',
      validationStatus: 'pending',
      nature: 'simulated',
      suspect: false,
    })
  }
  return { accepted, missing, duplicates, rejected }
}
