import type { DemoDatabase } from '../types/domain.ts'
import { formatNumber, formatVolume } from './format.ts'
import { affectedVolume, defaultFilters, usageRows, visibleInfras } from './metrics.ts'
import { assessFill } from './waterMath.ts'

export interface AssistantReply {
  title: string
  lines: string[]
  links: { label: string; to: string }[]
}

const LOW_FILL = 40

export function answerQuestion(db: DemoDatabase, question: string): AssistantReply {
  const text = question.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')
  if (text.includes('incident')) return activeIncidents(db)
  if (text.includes('anomal')) return qualityAnomalies(db)
  if (text.includes('remplissage') || text.includes('faible')) return lowFill(db)
  if (text.includes('param')) return parametersToWatch(db)
  if (text.includes('alternat')) return alternatives(db)
  if (text.includes('contamination') || text.includes('impact')) return contaminationImpact(db)
  if (text.includes('reserve') || text.includes('disponible') || text.includes('stock')) return availableReserves(db)
  return {
    title: 'Question hors du périmètre de l\'assistant de démonstration',
    lines: [
      'Je réponds uniquement à partir du jeu de données chargé. Je ne complète pas avec des chiffres absents.',
      'Exemples : réserves disponibles, anomalies de qualité, faible taux de remplissage, paramètres à surveiller, ressources alternatives, incidents actifs, impact d\'une contamination.',
    ],
    links: [{ label: 'Ouvrir les données', to: '/data-center' }],
  }
}

function availableReserves(db: DemoDatabase): AssistantReply {
  const rows = usageRows(db, defaultFilters, 'aep').filter((row) => row.status === 'usable' || row.status === 'cleared')
  const total = rows.reduce((sum, row) => sum + row.usableM3, 0)
  return {
    title: 'Réserves comptées comme utilisables pour l\'usage alimentation (référentiel fictif)',
    lines: [
      `${rows.length} infrastructure(s), soit ${formatVolume(total)}.`,
      'Ce total exclut les ouvrages non conformes, incomplets ou seulement « à vérifier ». Il ne signifie pas que l\'eau est potable.',
      ...rows.slice(0, 6).map((row) => `${row.name} : ${formatVolume(row.usableM3)}`),
    ],
    links: [{ label: 'Disponibilité', to: '/storage/availability' }],
  }
}

function qualityAnomalies(db: DemoDatabase): AssistantReply {
  const open = db.anomalies.filter((anomaly) => anomaly.status === 'open')
  const infras = new Set(open.map((anomaly) => anomaly.infrastructureId).filter(Boolean))
  return {
    title: 'Anomalies de qualité ouvertes',
    lines: [
      `${open.length} anomalie(s) ouverte(s), sur ${infras.size} infrastructure(s) identifiée(s).`,
      ...open.slice(0, 5).map((anomaly) => anomaly.summary),
    ],
    links: [{ label: 'Centre des anomalies', to: '/quality/anomalies' }],
  }
}

function lowFill(db: DemoDatabase): AssistantReply {
  const dams = db.infrastructures.filter((infra) => infra.kind === 'dam')
  const low = dams
    .map((dam) => ({ dam, rate: assessFill(dam.volumeStoredM3, dam.capacityMaxM3).rate ?? 0 }))
    .filter((item) => item.rate < LOW_FILL)
    .sort((a, b) => a.rate - b.rate)
  return {
    title: `Barrages sous ${LOW_FILL} % de remplissage`,
    lines: low.length
      ? low.map((item) => `${item.dam.name} : ${formatNumber(item.rate, 1)} % (${formatVolume(item.dam.volumeStoredM3)})`)
      : ['Aucun barrage du jeu n\'est sous ce seuil de démonstration.'],
    links: low.map((item) => ({ label: item.dam.name, to: `/storage/dams/${item.dam.id}` })),
  }
}

function parametersToWatch(db: DemoDatabase): AssistantReply {
  const counts = new Map<string, number>()
  for (const anomaly of db.anomalies.filter((item) => item.status === 'open' && item.parameterId)) {
    counts.set(anomaly.parameterId ?? '', (counts.get(anomaly.parameterId ?? '') ?? 0) + 1)
  }
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)
  return {
    title: 'Paramètres liés à des anomalies ouvertes',
    lines: ranked.length
      ? ranked.map(([id, count]) => `${db.parameters.find((parameter) => parameter.id === id)?.name ?? id} : ${count} anomalie(s)`)
      : ['Aucune anomalie ouverte rattachée à un paramètre.'],
    links: [{ label: 'Catalogue des paramètres', to: '/quality/parameters' }],
  }
}

function alternatives(db: DemoDatabase): AssistantReply {
  const rows = usageRows(db, defaultFilters, 'aep')
    .filter((row) => row.status === 'usable' || row.status === 'cleared')
    .sort((a, b) => b.usableM3 - a.usableM3)
  return {
    title: 'Infrastructures au profil conforme pour l\'usage alimentation fictif',
    lines: rows.slice(0, 6).map((row) => `${row.name} : ${formatVolume(row.usableM3)} utilisables`),
    links: [{ label: 'Comparer les alternatives', to: '/integrated' }],
  }
}

function activeIncidents(db: DemoDatabase): AssistantReply {
  const open = db.incidents.filter((incident) => incident.status !== 'resolved')
  return {
    title: 'Incidents non clos',
    lines: open.map((incident) => `${incident.code} — ${incident.title}`),
    links: [{ label: 'Incidents', to: '/incidents' }],
  }
}

function contaminationImpact(db: DemoDatabase): AssistantReply {
  const open = db.contaminations.filter((event) => event.resolutionStatus !== 'resolved')
  if (open.length === 0) {
    return { title: 'Aucun incident de contamination ouvert', lines: ['Le jeu ne contient pas de volume affecté actif.'], links: [] }
  }
  return {
    title: 'Impact estimé des contaminations ouvertes',
    lines: open.map((event) => {
      const infra = db.infrastructures.find((item) => item.id === event.infrastructureId)
      const affected = infra ? affectedVolume(db, infra) : event.affectedVolumeM3
      return `${event.type} — ${infra?.name ?? 'ressource'} : ${formatVolume(affected)} estimés affectés sur ${formatVolume(infra?.volumeStoredM3 ?? 0)} stockés. ${event.estimationMethod}`
    }),
    links: [{ label: 'Scénario contamination', to: '/integrated' }],
  }
}

export function searchEntities(db: DemoDatabase, query: string): { label: string; hint: string; to: string }[] {
  const q = query.trim().toLowerCase()
  if (q.length < 2) return []
  const results: { label: string; hint: string; to: string }[] = []
  for (const resource of db.resources) {
    if (resource.name.toLowerCase().includes(q) || resource.code.toLowerCase().includes(q)) {
      results.push({ label: resource.name, hint: 'Ressource', to: `/quality/resources/${resource.id}` })
    }
  }
  for (const infra of visibleInfras(db, defaultFilters)) {
    if (infra.name.toLowerCase().includes(q) || infra.code.toLowerCase().includes(q)) {
      const path = infra.kind === 'dam' ? 'dams' : 'reservoirs'
      results.push({ label: infra.name, hint: infra.kind === 'dam' ? 'Barrage' : 'Réserve', to: `/storage/${path}/${infra.id}` })
    }
  }
  for (const station of db.stations) {
    if (station.name.toLowerCase().includes(q) || station.code.toLowerCase().includes(q)) {
      results.push({ label: station.name, hint: 'Station', to: `/iot/stations/${station.id}` })
    }
  }
  for (const alert of db.alerts) {
    if (alert.title.toLowerCase().includes(q)) results.push({ label: alert.title, hint: 'Alerte', to: `/alerts/${alert.id}` })
  }
  return results.slice(0, 8)
}
