import { Circle, CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet'
import { Link } from 'react-router-dom'

export interface MapMarker {
  id: string
  lat: number
  lng: number
  label: string
  color: string
  radius?: number
  to?: string
  detail?: string
}

export interface MapZone {
  id: string
  lat: number
  lng: number
  radiusM: number
  label: string
}

export function MapView({
  markers,
  zones = [],
  height = 420,
  center,
  zoom = 6,
}: {
  markers: MapMarker[]
  zones?: MapZone[]
  height?: number
  center?: [number, number]
  zoom?: number
}) {
  const focus = center ?? (markers[0] ? [markers[0].lat, markers[0].lng] as [number, number] : [31.8, -7.1])
  return (
    <div className="overflow-hidden rounded-lg border border-line" style={{ height }}>
      <MapContainer center={markers.length === 1 ? focus : [31.8, -7.2]} zoom={markers.length === 1 ? Math.max(zoom, 8) : zoom} style={{ height: '100%', width: '100%' }} scrollWheelZoom>
        <TileLayer
          attribution='&copy; OpenStreetMap &copy; CARTO'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />
        {zones.map((zone) => (
          <Circle key={zone.id} center={[zone.lat, zone.lng]} radius={zone.radiusM} pathOptions={{ color: '#c72e3a', weight: 1, fillOpacity: 0.15 }}>
            <Popup>{zone.label}</Popup>
          </Circle>
        ))}
        {markers.map((marker) => (
          <CircleMarker key={marker.id} center={[marker.lat, marker.lng]} radius={marker.radius ?? 7} pathOptions={{ color: marker.color, fillColor: marker.color, fillOpacity: 0.9, weight: 1 }}>
            <Popup>
              <strong>{marker.label}</strong>
              {marker.detail ? <p className="mt-1 text-xs">{marker.detail}</p> : null}
              {marker.to ? <p className="mt-2"><Link to={marker.to} className="text-brand underline">Ouvrir la fiche</Link></p> : null}
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  )
}
