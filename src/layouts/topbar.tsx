import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, Menu, Search } from 'lucide-react'
import { SelectInput } from '../components/ui/field.tsx'
import { useWaterStore } from '../store/useWaterStore.ts'
import { searchEntities } from '../utils/assistant.ts'
import { roleLabels } from '../utils/permissions.ts'

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const db = useWaterStore((state) => state.db)
  const filters = useWaterStore((state) => state.filters)
  const setFilters = useWaterStore((state) => state.setFilters)
  const setCurrentUser = useWaterStore((state) => state.setCurrentUser)
  const [query, setQuery] = useState('')
  const [openAlerts, setOpenAlerts] = useState(false)
  const [openUser, setOpenUser] = useState(false)
  const navigate = useNavigate()
  useEffect(() => {
    if (!openAlerts && !openUser) return
    const close = () => {
      setOpenAlerts(false)
      setOpenUser(false)
    }
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [openAlerts, openUser])
  if (!db) return null
  const user = db.users.find((item) => item.id === db.currentUserId)
  const results = searchEntities(db, query)
  const alerts = db.alerts.filter((alert) => alert.status !== 'resolved').slice(0, 6)
  const resources = db.resources.filter((resource) => filters.regionId === 'all' || resource.regionId === filters.regionId)

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface">
      <div className="flex h-14 items-center gap-2 px-4 md:gap-3 md:px-6">
        <button type="button" className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-canvas lg:hidden" aria-label="Ouvrir le menu" onClick={onMenu}>
          <Menu className="h-5 w-5" />
        </button>
        <div className="relative min-w-0 flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-2.5 top-3 h-4 w-4 text-muted" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher une ressource, un ouvrage, une station…"
            aria-label="Recherche globale"
            className="h-10 w-full rounded-lg border border-line bg-canvas pl-8 pr-3 text-sm outline-none transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-muted/70 hover:border-ink/20 focus:border-brand/60 focus:bg-surface focus:shadow-[0_0_0_3px_rgba(36,99,197,0.08)] focus-visible:outline-none"
          />
          {results.length > 0 ? (
            <ul className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-line bg-surface shadow-[0_18px_50px_rgb(20_20_30_/_0.14)]">
              {results.map((result) => (
                <li key={result.to}>
                  <button type="button" className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-canvas" onClick={() => { setQuery(''); navigate(result.to) }}>
                    <span>{result.label}</span>
                    <span className="text-xs text-muted">{result.hint}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <SelectInput aria-label="Région" className="hidden w-44 md:block" value={filters.regionId} onChange={(event) => setFilters({ regionId: event.target.value, resourceId: 'all' })}>
          <option value="all">Toutes les régions</option>
          {db.regions.map((region) => <option key={region.id} value={region.id}>{region.name}</option>)}
        </SelectInput>
        <SelectInput aria-label="Ressource" className="hidden w-48 lg:block" value={filters.resourceId} onChange={(event) => setFilters({ resourceId: event.target.value })}>
          <option value="all">Toutes les ressources</option>
          {resources.map((resource) => <option key={resource.id} value={resource.id}>{resource.name}</option>)}
        </SelectInput>
        <SelectInput aria-label="Période" className="hidden w-32 sm:block" value={filters.periodDays} onChange={(event) => setFilters({ periodDays: Number(event.target.value) as 7 | 30 | 60 })}>
          <option value={7}>7 jours</option>
          <option value={30}>30 jours</option>
          <option value={60}>60 jours</option>
        </SelectInput>
        <span className="hidden rounded-full border border-warn/20 bg-warn-soft px-2 py-0.5 text-xs font-medium text-warn xl:inline">Mode démonstration</span>
        <div className="relative" onClick={(event) => event.stopPropagation()}>
          <button type="button" className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-canvas" aria-label="Notifications" onClick={() => { setOpenAlerts((value) => !value); setOpenUser(false) }}>
            <Bell className="h-5 w-5" />
            <span className="absolute right-1 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] text-white">{alerts.length}</span>
          </button>
          {openAlerts ? (
            <div className="absolute right-0 mt-1 w-80 rounded-xl border border-line bg-surface p-2 shadow-[0_18px_50px_rgb(20_20_30_/_0.14)]">
              <p className="px-2 py-1 text-xs font-medium text-muted">Alertes actives</p>
              {alerts.map((alert) => (
                <Link key={alert.id} to={`/alerts/${alert.id}`} className="block rounded-md px-2 py-2 text-sm hover:bg-canvas" onClick={() => setOpenAlerts(false)}>
                  {alert.title}
                </Link>
              ))}
              <Link to="/alerts" className="block px-2 py-2 text-sm text-brand" onClick={() => setOpenAlerts(false)}>Centre d'alertes</Link>
            </div>
          ) : null}
        </div>
        <div className="relative" onClick={(event) => event.stopPropagation()}>
          <button type="button" className="flex items-center gap-2 rounded-full px-1 py-1 hover:bg-canvas" onClick={() => { setOpenUser((value) => !value); setOpenAlerts(false) }}>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand">{user?.name.slice(0, 1)}</span>
            <span className="hidden text-left md:block">
              <span className="block text-sm font-medium leading-4">{user?.name}</span>
              <span className="text-[11px] text-muted">{user ? roleLabels[user.role] : ''}</span>
            </span>
          </button>
          {openUser ? (
            <div className="absolute right-0 mt-1 w-72 rounded-xl border border-line bg-surface p-3 shadow-[0_18px_50px_rgb(20_20_30_/_0.14)]">
              <p className="text-sm font-medium">{user?.title}</p>
              <p className="text-xs text-muted">{db.organization.name}</p>
              <label className="mt-3 block text-xs font-medium">Agir en tant que (démonstration)
                <select className="mt-1 h-9 w-full rounded-md border border-line px-2 text-sm" value={db.currentUserId} onChange={(event) => setCurrentUser(event.target.value)}>
                  {db.users.map((item) => <option key={item.id} value={item.id}>{item.name} — {roleLabels[item.role]}</option>)}
                </select>
              </label>
              <Link to="/admin" className="mt-3 block text-sm text-brand" onClick={() => setOpenUser(false)}>Paramètres et administration</Link>
            </div>
          ) : null}
        </div>
      </div>
      <p className="border-t border-line px-4 py-1 text-[11px] text-muted xl:hidden">Mode démonstration — Données simulées · stocks au {db.asOf}</p>
    </header>
  )
}
