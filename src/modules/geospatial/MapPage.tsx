import { useState } from 'react'
import { MapView, type MapMarker } from '../../components/map-view.tsx'
import { PageHeader, Panel } from '../../components/page-header.tsx'
import { useDb } from '../../store/useWaterStore.ts'
import { formatPercent, formatVolume } from '../../utils/format.ts'
import { assessFill } from '../../utils/waterMath.ts'

const layers = [
  ['dams', 'Barrages'],
  ['reservoirs', 'Réservoirs'],
  ['resources', 'Ressources'],
  ['stations', 'Stations'],
  ['points', 'Points de prélèvement'],
  ['sensors', 'Capteurs'],
  ['zones', 'Zones de contamination'],
  ['critical', 'Infrastructures critiques'],
  ['alerts', 'Alertes ouvertes'],
] as const

type LayerId = (typeof layers)[number][0]

export function MapPage() {
  const db = useDb()
  const [active, setActive] = useState<Record<LayerId, boolean>>({
    dams: true, reservoirs: true, resources: false, stations: true, points: false, sensors: false, zones: true, critical: true, alerts: false,
  })
  const markers: MapMarker[] = []
  if (active.dams) {
    for (const infra of db.infrastructures.filter((item) => item.kind === 'dam')) {
      const fill = assessFill(infra.volumeStoredM3, infra.capacityMaxM3).rate
      markers.push({ id: infra.id, lat: infra.location.lat, lng: infra.location.lng, label: infra.name, color: fill != null && fill < 40 ? '#c72e3a' : '#0f766e', to: `/storage/dams/${infra.id}`, detail: `Remplissage ${formatPercent(fill)} · ${formatVolume(infra.volumeStoredM3)}` })
    }
  }
  if (active.reservoirs) {
    for (const infra of db.infrastructures.filter((item) => item.kind !== 'dam')) {
      markers.push({ id: infra.id, lat: infra.location.lat, lng: infra.location.lng, label: infra.name, color: '#2463c5', to: `/storage/reservoirs/${infra.id}`, detail: formatVolume(infra.volumeStoredM3) })
    }
  }
  if (active.resources) {
    for (const resource of db.resources) markers.push({ id: resource.id, lat: resource.location.lat, lng: resource.location.lng, label: resource.name, color: '#6650b8', to: `/quality/resources/${resource.id}` })
  }
  if (active.stations) {
    for (const station of db.stations) markers.push({ id: station.id, lat: station.location.lat, lng: station.location.lng, label: station.name, color: station.status === 'active' ? '#167448' : '#b85c12', to: '/iot', detail: station.status })
  }
  if (active.points) {
    for (const point of db.samplingPoints) markers.push({ id: point.id, lat: point.location.lat, lng: point.location.lng, label: point.name, color: '#6650b8', to: `/quality/points/${point.id}` })
  }
  if (active.sensors) {
    for (const sensor of db.sensors) {
      const station = db.stations.find((item) => item.id === sensor.stationId)
      if (!station) continue
      markers.push({ id: sensor.id, lat: station.location.lat, lng: station.location.lng, label: sensor.name, color: sensor.connection === 'online' ? '#167448' : '#c72e3a', radius: 4, detail: sensor.connection })
    }
  }
  if (active.critical) {
    for (const infra of db.infrastructures.filter((item) => item.critical)) {
      if (markers.some((marker) => marker.id === infra.id)) continue
      markers.push({ id: `${infra.id}-critical`, lat: infra.location.lat, lng: infra.location.lng, label: `${infra.name} (critique)`, color: '#c72e3a', to: infra.kind === 'dam' ? `/storage/dams/${infra.id}` : `/storage/reservoirs/${infra.id}` })
    }
  }
  if (active.alerts) {
    for (const alert of db.alerts.filter((item) => item.status !== 'resolved' && item.infrastructureId)) {
      const infra = db.infrastructures.find((item) => item.id === alert.infrastructureId)
      if (!infra) continue
      markers.push({ id: alert.id, lat: infra.location.lat, lng: infra.location.lng, label: alert.title, color: '#b85c12', radius: 5, to: '/alerts' })
    }
  }
  const zones = active.zones ? db.contaminations.filter((item) => item.resolutionStatus !== 'resolved').map((item) => ({ id: item.id, lat: item.location.lat, lng: item.location.lng, radiusM: item.radiusKm * 1000, label: item.type })) : []
  return (
    <div>
      <PageHeader title="Cartographie" description="Couches activables sur le jeu marocain fictif. La couleur des barrages reprend le taux de remplissage." />
      <div className="mb-3 flex flex-wrap gap-3 text-sm">
        {layers.map(([id, label]) => (
          <label key={id} className="inline-flex items-center gap-2">
            <input type="checkbox" checked={active[id]} onChange={(event) => setActive({ ...active, [id]: event.target.checked })} />
            {label}
          </label>
        ))}
      </div>
      <MapView markers={markers} zones={zones} height={520} />
      <div className="mt-3">
        <Panel title="Légende">
          <p className="text-sm text-muted">Turquoise : barrage au-dessus de 40 %. Rouge : barrage sous 40 % ou contamination. Bleu : autre stockage. Violet : qualité. Vert : station active.</p>
        </Panel>
      </div>
    </div>
  )
}
