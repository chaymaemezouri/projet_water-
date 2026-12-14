import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Sidebar } from './sidebar.tsx'
import { Topbar } from './topbar.tsx'
import { useWaterStore } from '../store/useWaterStore.ts'

export function AppShell() {
  const init = useWaterStore((state) => state.init)
  const ready = useWaterStore((state) => state.ready)
  const error = useWaterStore((state) => state.error)
  const toast = useWaterStore((state) => state.toast)
  const dismissToast = useWaterStore((state) => state.dismissToast)
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    void init()
  }, [init])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(dismissToast, 3200)
    return () => window.clearTimeout(timer)
  }, [toast, dismissToast])

  if (error) {
    return <div className="grid min-h-screen place-items-center p-6 text-center"><p className="text-danger">{error}</p></div>
  }
  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center">
        <div className="text-center">
          <img src="/favicon.svg" alt="" className="mx-auto h-12 w-12" />
          <p className="mt-3 text-sm text-muted">Chargement des données de démonstration</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-canvas">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:bg-white focus:px-3 focus:py-2">Aller au contenu</a>
      <div className="lg:flex">
        <Sidebar collapsed={collapsed} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} onToggle={() => setCollapsed((value) => !value)} />
        <div className="min-w-0 flex-1">
          <Topbar onMenu={() => setMobileOpen(true)} />
          <main id="contenu" className="w-full min-w-0 flex-1 px-4 py-3 md:px-6">
            <Outlet />
          </main>
          <footer className="px-6 pb-5 text-[11px] leading-5 text-muted">
            Jeu WATER-DEMO arrêté au 13 décembre 2026. 1 hm³ = 1 000 000 m³. Aucune commande n'est envoyée à un équipement. Les référentiels sont fictifs.
          </footer>
        </div>
      </div>
      {toast ? <div role="status" className="fixed bottom-4 right-4 z-50 max-w-sm rounded-xl border border-line bg-surface px-3 py-2 text-sm shadow-[0_18px_50px_rgb(20_20_30_/_0.14)]">{toast}</div> : null}
    </div>
  )
}
