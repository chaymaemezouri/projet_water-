import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  Bell, Bot, Brain, ChartLine, Database, Droplets, FileText, FlaskConical,
  LayoutDashboard, Map, PanelLeft, Radio, Settings, Siren, Waves, Waypoints, X,
} from 'lucide-react'
import { navigation } from '../config/navigation.ts'
import { cn } from '../utils/cn.ts'

const icons = {
  dashboard: LayoutDashboard,
  quality: Droplets,
  storage: Waves,
  integrated: Waypoints,
  data: Database,
  map: Map,
  iot: Radio,
  analytics: ChartLine,
  ai: Brain,
  scenarios: FlaskConical,
  alerts: Bell,
  incidents: Siren,
  reports: FileText,
  assistant: Bot,
  admin: Settings,
}

export function Sidebar({ collapsed, mobileOpen, onClose, onToggle }: { collapsed: boolean; mobileOpen: boolean; onClose: () => void; onToggle: () => void }) {
  const { pathname } = useLocation()
  const [open, setOpen] = useState<string | null>(pathname.startsWith('/quality') ? 'quality' : pathname.startsWith('/storage') ? 'storage' : null)

  useEffect(() => {
    if (pathname.startsWith('/quality')) setOpen('quality')
    else if (pathname.startsWith('/storage')) setOpen('storage')
  }, [pathname])

  return (
    <>
      {mobileOpen ? <button type="button" aria-label="Fermer le menu" className="fixed inset-0 z-30 bg-[#0f172a]/45 backdrop-blur-[10px] lg:hidden" onClick={onClose} /> : null}
      <aside className={cn('fixed inset-y-0 left-0 z-40 flex flex-col border-r border-line bg-surface transition-transform lg:sticky lg:top-0 lg:z-20 lg:h-dvh lg:translate-x-0', collapsed ? 'w-[4.5rem]' : 'w-60', mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0')}>
        <div className="flex items-center gap-2 px-3 pt-5 pb-4">
          <img src="/favicon.svg" alt="" className="h-9 w-9" />
          {collapsed ? null : (
            <div className="min-w-0">
              <p className="font-serif text-base font-semibold leading-none text-ink">SAFWA</p>
              <p className="mt-1 text-xs text-muted">Gestion de l'eau</p>
            </div>
          )}
          <button type="button" className="ml-auto hidden rounded-lg p-1.5 text-muted hover:bg-canvas lg:inline-flex" aria-label={collapsed ? 'Déplier le menu' : 'Replier le menu'} onClick={onToggle}>
            <PanelLeft className="h-4 w-4" />
          </button>
          <button type="button" className="ml-auto rounded-lg p-1.5 text-muted lg:hidden" aria-label="Fermer" onClick={onClose}><X className="h-4 w-4" /></button>
        </div>
        <nav aria-label="Navigation principale" className="flex-1 overflow-y-auto px-2 pb-3">
          {navigation.map((section) => (
            <div key={section.title} className="mb-3">
              {collapsed ? null : <p className="px-2.5 pb-1 pt-2 text-xs font-medium text-muted">{section.title}</p>}
              <ul className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = icons[item.icon as keyof typeof icons] ?? LayoutDashboard
                  const active = item.to ? pathname === item.to : item.children?.some((child) => pathname === child.to || pathname.startsWith(`${child.to}/`))
                  if (!item.children) {
                    return (
                      <li key={item.id}>
                        <NavLink to={item.to ?? '/'} title={item.label} onClick={onClose} className={cn('flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors duration-150', active ? 'bg-ink/6 font-semibold text-ink' : 'text-ink/80 hover:bg-ink/4 hover:text-ink')}>
                          <Icon className="h-4 w-4 shrink-0" />
                          {collapsed ? null : item.label}
                        </NavLink>
                      </li>
                    )
                  }
                  const expanded = open === item.id
                  return (
                    <li key={item.id}>
                      <button type="button" title={item.label} className={cn('flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm font-medium transition-colors duration-150', active ? 'bg-ink/6 font-semibold text-ink' : 'text-ink/80 hover:bg-ink/4 hover:text-ink')} onClick={() => setOpen(expanded ? null : item.id)}>
                        <span className={cn('h-2 w-2 shrink-0 rounded-full', item.accent === 'quality' ? 'bg-quality' : 'bg-storage')} />
                        {collapsed ? null : <span className="flex-1">{item.label}</span>}
                      </button>
                      {!collapsed && expanded ? (
                        <ul className="mb-1 ml-4 border-l border-line pl-2">
                          {item.children.map((child) => (
                            <li key={child.to}>
                              <NavLink to={child.to} end={item.children?.some((other) => other.to !== child.to && other.to.startsWith(`${child.to}/`))} onClick={onClose} className={({ isActive }) => cn('block rounded-lg px-2 py-1.5 text-sm', isActive ? 'bg-ink/6 font-semibold text-ink' : 'text-muted hover:bg-ink/4 hover:text-ink')}>
                                {child.label}
                              </NavLink>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
    </>
  )
}
