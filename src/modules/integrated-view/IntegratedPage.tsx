import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader, Panel } from '../../components/page-header.tsx'
import { Badge, SimTag } from '../../components/ui/badge.tsx'
import { Button } from '../../components/ui/button.tsx'
import { useDb, useWaterStore } from '../../store/useWaterStore.ts'
import { evaluatePoint } from '../../utils/compliance.ts'
import { periodStart } from '../../utils/dates.ts'
import { formatNumber, formatPercent, formatVolume } from '../../utils/format.ts'
import { uid } from '../../utils/ids.ts'
import { affectedVolume, defaultFilters, usageRows } from '../../utils/metrics.ts'
import { assessFill, simulateStorage, usableVolume } from '../../utils/waterMath.ts'
import { complianceLabel } from '../../config/labels.ts'

const scenarios = [
  ['s1', 'Contamination d\'un réservoir'],
  ['s2', 'Baisse des réserves'],
  ['s3', 'Hausse des apports'],
  ['s4', 'Évaporation'],
  ['s5', 'Réserve alternative'],
  ['s6', 'Traitement d\'une eau stockée'],
] as const

export function IntegratedPage() {
  const [id, setId] = useState<(typeof scenarios)[number][0]>('s1')
  return (
    <div>
      <PageHeader title="Vue intégrée" description="Six parcours relient la qualité et le stockage sur les mêmes identifiants. Les liens ne sont pas présentés comme des causalités scientifiques." actions={<SimTag />} />
      <div className="mb-4 flex flex-wrap gap-2">
        {scenarios.map(([key, label]) => (
          <Button key={key} size="sm" variant={id === key ? 'primary' : 'secondary'} onClick={() => setId(key)}>{label}</Button>
        ))}
      </div>
      {id === 's1' ? <ScenarioContamination /> : null}
      {id === 's2' ? <ScenarioDrawdown /> : null}
      {id === 's3' ? <ScenarioInflow /> : null}
      {id === 's4' ? <ScenarioEvaporation /> : null}
      {id === 's5' ? <ScenarioAlternative /> : null}
      {id === 's6' ? <ScenarioTreatment /> : null}
    </div>
  )
}

function ScenarioContamination() {
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const infra = db.infrastructures.find((item) => item.id === 'res-sidi')
  const event = db.contaminations.find((item) => item.infrastructureId === 'res-sidi')
  if (!infra || !event) return <p className="text-sm">Scénario indisponible dans le jeu chargé.</p>
  const usable = usableVolume({ storedM3: infra.volumeStoredM3, deadStorageM3: infra.deadStorageM3, reservedM3: infra.reservedM3, contaminatedM3: event.resolutionStatus === 'resolved' ? 0 : affectedVolume(db, infra), otherUnavailableM3: 0 })
  return (
    <Panel title="Sidi — anomalie, volume et alerte commune">
      <p className="text-sm">{event.type}. Volume stocké {formatVolume(infra.volumeStoredM3)}. Volume estimé affecté {formatVolume(event.affectedVolumeM3)}.</p>
      <p className="mt-2 text-sm">Volume utilisable après retrait sans double soustraction : {formatVolume(usable.usableM3)}. {usable.note}</p>
      <p className="mt-2 text-xs text-muted">{event.estimationMethod}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link className="text-sm text-brand" to={`/quality/resources/${infra.resourceId}`}>Fiche qualité</Link>
        <Link className="text-sm text-brand" to={`/storage/reservoirs/${infra.id}`}>Fiche stockage</Link>
        <Button size="sm" variant="secondary" onClick={() => commit('alert.manage', 'Intervention proposée', (draft) => {
          draft.interventions.unshift({ id: uid('iv'), incidentId: event.incidentId, infrastructureId: infra.id, stationId: null, title: 'Inspection du réservoir Sidi', type: 'inspection', status: 'planned', assigneeId: draft.currentUserId, scheduledAt: new Date().toISOString(), notes: 'Proposition issue du scénario de contamination. Aucune commande d\'équipement.' })
        })}>Proposer une intervention</Button>
        <Button size="sm" onClick={() => commit('quality.write', 'Contamination de Sidi clôturée', (draft) => {
          const target = draft.contaminations.find((item) => item.id === event.id)
          if (!target) return
          target.resolutionStatus = 'resolved'
          target.history.push({ at: new Date().toISOString(), note: 'Clôture simulée. Le volume n\'est plus retiré de la disponibilité.' })
        })}>Clôturer</Button>
      </div>
    </Panel>
  )
}

function ScenarioDrawdown() {
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const infra = db.infrastructures.find((item) => item.id === 'dam-rif')
  if (!infra) return null
  const fill = assessFill(infra.volumeStoredM3, infra.capacityMaxM3)
  const measures = db.measurements.filter((item) => item.resourceId === infra.resourceId && item.validationStatus === 'validated').slice(-6)
  return (
    <Panel title="Rif — baisse de volume et surveillance qualité">
      <p className="text-sm">Remplissage {formatPercent(fill.rate)} ({formatVolume(infra.volumeStoredM3)}). La baisse est un fait de stockage. Elle n'explique pas à elle seule une variation de qualité.</p>
      <ul className="mt-2 text-sm">{measures.map((item) => <li key={item.id}>{db.parameters.find((parameter) => parameter.id === item.parameterId)?.symbol} {formatNumber(item.value, 2)} {item.unit}</li>)}</ul>
      <div className="mt-3 flex gap-2">
        <Button size="sm" variant="secondary" onClick={() => commit('alert.manage', 'Alerte de stockage créée', (draft) => {
          draft.alerts.unshift({ id: uid('alt'), domain: 'storage', severity: 'warning', status: 'open', title: 'Remplissage bas — barrage du Rif', message: `Taux ${formatPercent(fill.rate)}. Surveillance qualité renforcée proposée, sans lien causal automatique.`, createdAt: new Date().toISOString(), resourceId: infra.resourceId, infrastructureId: infra.id, stationId: null, incidentId: null, assigneeId: null, acknowledgedAt: null, resolvedAt: null, simulated: true })
        })}>Créer l'alerte</Button>
        <Button size="sm" onClick={() => commit('simulate', 'Rapport croisé enregistré', (draft) => {
          draft.reports.unshift({ id: uid('rpt'), title: 'Rapport croisé Rif', kind: 'Croisé', domain: 'combined', createdAt: new Date().toISOString(), resourceId: infra.resourceId, infrastructureId: infra.id, periodLabel: '60 jours', summary: `Remplissage ${formatPercent(fill.rate)}. Dernières mesures listées dans la vue intégrée. Aucune causalité n'est affirmée.` })
        })}>Rapport croisé</Button>
      </div>
    </Panel>
  )
}

function ScenarioInflow() {
  const db = useDb()
  const days = db.storageDays.filter((day) => day.infrastructureId === 'dam-lumen')
  const last = days[days.length - 1]
  const mean = days.length ? days.reduce((sum, day) => sum + day.balance.totalIn, 0) / days.length : 0
  const turb = [...db.measurements].reverse().find((item) => item.resourceId === 'wr-lumen' && item.parameterId === 'par-turb' && item.validationStatus === 'validated')
  return (
    <Panel title="Oued Lumen — apports et turbidité">
      <p className="text-sm">Dernier apport {last ? formatVolume(last.balance.totalIn) : '—'} contre une moyenne de {formatVolume(mean)} sur l'historique. Turbidité récente {turb ? `${formatNumber(turb.value, 2)} ${turb.unit}` : 'absente'}.</p>
      <p className="mt-2 text-sm text-muted">Une hausse d'apports et une turbidité élevée peuvent justifier une surveillance du traitement. Le jeu ne démontre pas que l'un cause l'autre.</p>
      <Link className="mt-2 inline-block text-sm text-brand" to="/quality/treatment">Ouvrir le traitement</Link>
    </Panel>
  )
}

function ScenarioEvaporation() {
  const db = useDb()
  const infra = db.infrastructures.find((item) => item.id === 'dam-souss')
  const day = [...db.storageDays].reverse().find((item) => item.infrastructureId === 'dam-souss')
  const salinity = [...db.measurements].reverse().find((item) => item.resourceId === 'wr-souss' && item.parameterId === 'par-sal' && item.validationStatus === 'validated')
  const projected = infra && day ? simulateStorage({ capacityM3: infra.capacityMaxM3, initialM3: infra.volumeStoredM3, dailyInflowM3: day.balance.totalIn, dailyOutflowM3: day.balance.totalOut, dailyLossM3: day.losses.evaporation * 2 + (day.balance.totalLoss - day.losses.evaporation), days: 30, shortageFillPct: 25, surplusFillPct: 90 }) : null
  return (
    <Panel title="Souss — pertes et salinité">
      <p className="text-sm">Évaporation du dernier jour {day ? formatVolume(day.losses.evaporation) : '—'} ({day?.lossMethod.evaporation === 'measured' ? 'mesurée' : 'estimée'}). Salinité récente {salinity ? `${formatNumber(salinity.value, 2)} ${salinity.unit}` : 'absente'}.</p>
      {projected ? <p className="mt-2 text-sm">Si l'évaporation était doublée pendant 30 jours, le volume simulé finirait à {formatVolume(projected.finalVolumeM3)} ({formatPercent(projected.finalFill)}). Hypothèse constante, pas une prévision.</p> : null}
    </Panel>
  )
}

function ScenarioAlternative() {
  const db = useDb()
  const rows = usageRows(db, defaultFilters, 'aep')
  return (
    <Panel title="Alternatives pour l'alimentation fictive">
      <p className="mb-2 text-sm text-muted">Comparaison des volumes comptés utilisables et du statut de conformité fictif. Une eau conforme à ce référentiel n'est pas déclarée potable.</p>
      <ul className="space-y-2 text-sm">
        {rows.map((row) => (
          <li key={row.infraId} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line py-1">
            <span>{row.name}</span>
            <span>{formatVolume(row.usableM3)} · {row.status}</span>
            <Link className="text-brand" to={row.kind === 'dam' ? `/storage/dams/${row.infraId}` : `/storage/reservoirs/${row.infraId}`}>Fiche</Link>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function ScenarioTreatment() {
  const db = useDb()
  const commit = useWaterStore((state) => state.commit)
  const op = db.treatmentOps.find((item) => item.facilityId === 'tf-safwa')
  const infra = db.infrastructures.find((item) => item.id === 'dam-safwa')
  const resource = db.resources.find((item) => item.id === infra?.resourceId)
  const point = db.samplingPoints.find((item) => item.resourceId === resource?.id)
  const standard = db.standards.find((item) => item.id === 'std-aep')
  const report = resource && point && standard ? evaluatePoint({ standard, thresholds: db.thresholds, parameters: db.parameters, measurements: db.measurements, resourceType: resource.type, pointId: point.id, periodStart: periodStart(db.asOf, 30), periodEnd: db.asOf }) : null
  const cleared = infra?.clearances.some((item) => item.usage === 'aep')
  return (
    <Panel title="Aïn Safwa — avant / après traitement">
      {op ? (
        <ul className="text-sm">{op.before.map((before) => {
          const after = op.after.find((item) => item.parameterId === before.parameterId)
          return <li key={before.parameterId}>{db.parameters.find((item) => item.id === before.parameterId)?.name} : {before.value} {before.unit} → {after ? `${after.value} ${after.unit}` : '—'}</li>
        })}</ul>
      ) : <p className="text-sm">Opération absente.</p>}
      <p className="mt-2 text-sm">Point brut : {report ? complianceLabel[report.verdict] : 'non évalué'}. {report?.disclaimer}</p>
      <Badge tone={cleared ? 'ok' : 'warn'}>{cleared ? 'Disponibilité mise à jour après validation simulée' : 'Pas encore de validation simulée'}</Badge>
      <div className="mt-3">
        <Button size="sm" disabled={!infra || cleared} onClick={() => infra && commit('quality.write', 'Validation simulée après traitement', (draft) => {
          const target = draft.infrastructures.find((item) => item.id === infra.id)
          if (!target) return
          target.clearances.push({ usage: 'aep', at: new Date().toISOString(), by: draft.users.find((user) => user.id === draft.currentUserId)?.name ?? 'Opérateur', standardId: 'std-aep', note: 'Le volume redevient compté pour l\'usage. La conformité du point brut n\'est pas modifiée. L\'eau n\'est pas déclarée potable.' })
        })}>Valider la disponibilité</Button>
      </div>
    </Panel>
  )
}
