import { createContext, useContext, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { HOME_COPY, readHomeLang, type HomeCopy, type HomeLang } from './copy'
import './home.css'

const HomeI18n = createContext<{ lang: HomeLang; setLang: (lang: HomeLang) => void; t: HomeCopy } | null>(null)

function useHomeI18n() {
  const value = useContext(HomeI18n)
  if (!value) throw new Error('Home language is missing')
  return value
}

const NAV = [
  { id: 'accueil', href: '#accueil' },
  { id: 'ecosysteme', href: '#ecosysteme' },
  { id: 'modules', href: '#modules' },
  { id: 'fonctionnalites', href: '#fonctionnalites' },
  { id: 'contact', href: '#contact' },
] as const

const MODULE_BASE: { id: keyof HomeCopy['modules']; number: string; image: string; to?: string }[] = [
  { id: 'module-01', number: '01', image: '/home/module-forecast.jpg' },
  { id: 'module-02', number: '02', image: '/home/module-observe.jpg' },
  { id: 'module-03', number: '03', image: '/home/module-storage.jpg', to: '/storage' },
  { id: 'module-04', number: '04', image: '/home/module-mobilize.jpg' },
  { id: 'module-05', number: '05', image: '/home/module-quality.jpg', to: '/quality' },
  { id: 'module-06', number: '06', image: '/home/module-treat.jpg' },
  { id: 'module-07', number: '07', image: '/home/module-distribute.jpg' },
  { id: 'module-08', number: '08', image: '/home/module-consume.jpg' },
  { id: 'module-09', number: '09', image: '/home/module-optimize.jpg' },
  { id: 'module-10', number: '10', image: '/home/module-decide.jpg' },
]

function useModules() {
  const { t } = useHomeI18n()
  return MODULE_BASE.map((item) => ({ ...item, ...t.modules[item.id] }))
}

function Mark() {
  return (
    <svg className="home-mark" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 4.5c4.2 5.2 7.2 8.4 7.2 12.4a7.2 7.2 0 1 1-14.4 0C8.8 12.9 11.8 9.7 16 4.5z" fill="#fff" />
      <path d="M8 25.5c2.2 1.4 4.8 2.2 8 2.2s5.8-.8 8-2.2" stroke="#F47735" strokeWidth="1.7" strokeLinecap="round" fill="none" />
    </svg>
  )
}

function LanguageSwitch() {
  const { lang, setLang, t } = useHomeI18n()
  const codes = ['en', 'fr', 'ar'] as const
  return (
    <div className="home-lang" role="group" aria-label={t.langLabel}>
      {codes.map((code) => (
        <button
          key={code}
          type="button"
          className={lang === code ? 'is-current' : undefined}
          aria-pressed={lang === code}
          onClick={() => setLang(code)}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  )
}

function Wave({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 1440 150" preserveAspectRatio="none" aria-hidden="true">
      <path fill="currentColor" d="M0 86C160 128 280 28 470 58C690 94 760 18 980 46C1160 68 1300 118 1440 78V150H0Z" />
    </svg>
  )
}

function nodePoint(index: number, radiusX: number, radiusY: number) {
  const angle = ((-90 + index * 36) * Math.PI) / 180
  return {
    x: 50 + radiusX * Math.cos(angle),
    y: 50 + radiusY * Math.sin(angle),
  }
}

function Cycle({ activeId, onSelect, panelId = 'cycle-panel' }: { activeId?: string; onSelect?: (id: string) => void; panelId?: string }) {
  const { t } = useHomeI18n()
  const modules = useModules()
  const [localId, setLocalId] = useState<string>(modules[0].id)
  const currentId = activeId ?? localId
  const select = (id: string) => {
    onSelect?.(id)
    if (activeId == null) setLocalId(id)
  }
  const active = modules.find((item) => item.id === currentId) ?? modules[0]

  return (
    <div className="home-orbit-layout">
      <div className="home-orbit">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <radialGradient id={`${panelId}-plate`} cx="50%" cy="40%" r="62%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="58%" stopColor="#e8f6f9" />
              <stop offset="100%" stopColor="#c5e3eb" />
            </radialGradient>
            <linearGradient id={`${panelId}-ring`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8fd4e2" />
              <stop offset="38%" stopColor="#0794B5" />
              <stop offset="100%" stopColor="#054a62" />
            </linearGradient>
          </defs>
          <ellipse cx="50" cy="56" rx="40" ry="35" fill="rgb(0 53 74 / 0.14)" />
          <ellipse cx="50" cy="50" rx="36.4" ry="32.4" fill={`url(#${panelId}-plate)`} />
          <ellipse cx="50" cy="50" rx="38" ry="34" fill="none" stroke={`url(#${panelId}-ring)`} strokeWidth="2.6" />
          <ellipse cx="50" cy="49.2" rx="36.5" ry="32.5" fill="none" stroke="#ffffff" strokeWidth="0.4" opacity="0.75" />
          {modules.map((item, index) => {
            const point = nodePoint(index, 38, 34)
            const selected = item.id === currentId
            return (
              <line
                key={item.id}
                x1="50"
                y1="50"
                x2={point.x}
                y2={point.y}
                stroke={selected ? '#F47735' : '#007B9C'}
                strokeWidth={selected ? 0.9 : 0.45}
                strokeLinecap="round"
              />
            )
          })}
        </svg>
        <div className="home-orbit-core">SAFWA</div>
        {modules.map((item, index) => {
          const point = nodePoint(index, 38, 34)
          return (
            <button
              key={item.id}
              type="button"
              className={`home-orbit-node${item.id === currentId ? ' is-active' : ''}`}
              style={{ left: `${point.x}%`, top: `${point.y}%` }}
              aria-pressed={item.id === currentId}
              aria-controls={panelId}
              onClick={() => select(item.id)}
            >
              <span className="home-orbit-index">{item.number}</span>
              {item.verb}
            </button>
          )
        })}
      </div>
      <article className="home-orbit-panel" id={panelId} aria-live="polite">
        <p className="home-orbit-kicker">
          <span>{active.number} · {active.verb}</span>
          <span>{active.to ? t.available : t.upcoming}</span>
        </p>
        <h3>{active.title}</h3>
        <p>{active.summary}</p>
        <ul>
          {active.points.map((point) => <li key={point}>{point}</li>)}
        </ul>
        <p className="home-orbit-note">{active.note}</p>
        {active.to
          ? <Link className="home-orbit-link" to={active.to}>{t.openModule}</Link>
          : <a className="home-orbit-link" href={`#${active.id}`}>{t.seeSheet}</a>}
      </article>
    </div>
  )
}

function ModuleMenu({ onPick }: { onPick?: () => void }) {
  const { t } = useHomeI18n()
  const modules = useModules()
  return (
    <div className="home-nav-sub" role="group" aria-label={t.modulesMenu}>
      {modules.map((module) => (
        <a key={module.id} href={`#${module.id}`} onClick={onPick}>
          <span>{module.number}</span>
          <span>
            <strong>{module.title}</strong>
            <small>{module.to ? t.available : t.upcoming}</small>
          </span>
        </a>
      ))}
    </div>
  )
}

function ModuleCatalog() {
  const { t } = useHomeI18n()
  const modules = useModules()
  const [selectedId, setSelectedId] = useState<string | null>(null)

  useEffect(() => {
    const reveal = () => {
      const id = window.location.hash.replace('#', '')
      if (MODULE_BASE.some((item) => item.id === id)) setSelectedId(id)
    }
    reveal()
    window.addEventListener('hashchange', reveal)
    return () => window.removeEventListener('hashchange', reveal)
  }, [])

  return (
    <div className={`home-modules-stage${selectedId ? ' has-cycle' : ''}`}>
      <div className="home-module-grid">
        {modules.map((module) => {
          const selected = selectedId === module.id
          return (
            <article key={module.id} id={module.id} className={`home-module-card${selected ? ' is-selected' : ''}`}>
              <img src={module.image} alt={module.imageAlt} width="1200" height="900" />
              <div className="home-module-body">
                <div className="home-module-meta">
                  <p className="home-module-index">{module.number} · {module.verb}</p>
                  <p className={`home-status${module.to ? ' is-live' : ''}`}>{module.to ? t.available : t.upcoming}</p>
                </div>
                <h3>{module.title}</h3>
                <p className="home-module-summary">{module.summary}</p>
                <div className="home-module-actions">
                  <button
                    type="button"
                    className="home-btn home-btn-ghost"
                    aria-expanded={selected}
                    aria-controls="module-cycle"
                    onClick={() => setSelectedId(selected ? null : module.id)}
                  >
                    {selected ? t.collapse : t.consult}
                  </button>
                  {module.to ? <Link className="home-btn home-btn-coral" to={module.to}>{t.openModule}</Link> : null}
                </div>
              </div>
            </article>
          )
        })}
      </div>
      {selectedId ? (
        <div className="home-modules-cycle" id="module-cycle">
          <Cycle activeId={selectedId} onSelect={setSelectedId} panelId="module-cycle-panel" />
        </div>
      ) : null}
    </div>
  )
}

export function HomePage() {
  const [lang, setLang] = useState<HomeLang>(readHomeLang)
  const [stuck, setStuck] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [active, setActive] = useState<string>('accueil')
  const t = HOME_COPY[lang]
  const modules = MODULE_BASE.map((item) => ({ ...item, ...t.modules[item.id] }))

  useEffect(() => {
    const previousTitle = document.title
    const root = document.documentElement
    const previousLang = root.lang
    const previousDir = root.dir
    const meta = document.querySelector('meta[name="description"]')
    const previousDesc = meta?.getAttribute('content') ?? ''
    document.title = t.pageTitle
    root.lang = lang
    root.dir = lang === 'ar' ? 'rtl' : 'ltr'
    meta?.setAttribute('content', t.metaDescription)
    localStorage.setItem('safwa-lang', lang)
    return () => {
      document.title = previousTitle
      root.lang = previousLang
      root.dir = previousDir
      if (meta) meta.setAttribute('content', previousDesc)
    }
  }, [lang, t])

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  useEffect(() => {
    const nodes = NAV.map((item) => document.getElementById(item.id)).filter((node): node is HTMLElement => node != null)
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible?.target.id) setActive(visible.target.id)
      },
      { rootMargin: '-30% 0px -55% 0px', threshold: [0.1, 0.25, 0.5] },
    )
    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [])

  const closeMenu = () => setMenuOpen(false)

  return (
    <HomeI18n.Provider value={{ lang, setLang, t }}>
    <div className={`safwa-home${lang === 'ar' ? ' is-ar' : ''}`}>
      <a className="home-skip" href="#contenu">{t.skip}</a>
      <header className={`home-nav${stuck ? ' is-stuck' : ''}${menuOpen ? ' is-open' : ''}`}>
        <div className="home-wrap home-nav-inner">
          <a className="home-brand" href="#accueil" onClick={closeMenu}>
            <Mark />
            <span className="home-brand-name">SAFWA</span>
          </a>
          <nav className="home-nav-links" aria-label="Sections">
            {NAV.map((item) => item.id === 'modules' ? (
              <div key={item.id} className="home-nav-item">
                <a href={item.href} className={active === item.id ? 'is-active' : undefined} aria-haspopup="true" onClick={() => setActive(item.id)}>
                  {t.nav[item.id]}
                </a>
                <ModuleMenu />
              </div>
            ) : (
              <a key={item.id} href={item.href} className={active === item.id ? 'is-active' : undefined} onClick={() => setActive(item.id)}>
                {t.nav[item.id]}
              </a>
            ))}
          </nav>
          <div className="home-nav-actions">
            <LanguageSwitch />
            <Link className="home-nav-login" to="/app">{t.login}</Link>
            <Link className="home-btn home-btn-coral" to="/app">{t.enter}</Link>
          </div>
          <button className="home-nav-toggle" type="button" aria-expanded={menuOpen} aria-controls="menu-safwa" onClick={() => setMenuOpen((value) => !value)}>
            {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            <span className="home-sr">{menuOpen ? t.closeMenu : t.openMenu}</span>
          </button>
        </div>
        <div id="menu-safwa" className="home-drawer" hidden={!menuOpen}>
          <nav aria-label="Sections">
            {NAV.map((item) => item.id === 'modules' ? (
              <div key={item.id} className="home-drawer-group">
                <a href={item.href} className={active === item.id ? 'is-active' : undefined} onClick={() => { setActive(item.id); closeMenu() }}>
                  {t.nav[item.id]}
                </a>
                <div className="home-drawer-modules">
                  {modules.map((module) => (
                    <a key={module.id} href={`#${module.id}`} onClick={() => { setActive('modules'); closeMenu() }}>
                      {module.number} {module.verb}
                      <small>{module.to ? t.available : t.upcoming}</small>
                    </a>
                  ))}
                </div>
              </div>
            ) : (
              <a key={item.id} href={item.href} className={active === item.id ? 'is-active' : undefined} onClick={() => { setActive(item.id); closeMenu() }}>
                {t.nav[item.id]}
              </a>
            ))}
          </nav>
          <LanguageSwitch />
          <Link className="home-nav-login" to="/app" onClick={closeMenu}>{t.login}</Link>
          <Link className="home-btn home-btn-coral" to="/app" onClick={closeMenu}>{t.enter}</Link>
        </div>
      </header>

      <main id="contenu">
        <section className="home-hero" id="accueil">
          <img
            className="home-hero-art"
            src="/home/hero-ecosystem.jpg"
            alt={t.heroAlt}
            width="1920"
            height="1080"
          />
          <div className="home-hero-shade" aria-hidden="true" />
          <div className="home-wrap home-hero-grid">
            <div className="home-hero-copy">
              <p className="home-kicker">{t.kicker}</p>
              <h1>{t.heroTitle}</h1>
              <p className="home-lead">{t.heroLead}</p>
              <div className="home-hero-actions">
                <a className="home-btn home-btn-coral" href="#fonctionnalites">{t.discover}</a>
                <a className="home-btn home-btn-line" href="#modules">{t.ourModules}</a>
              </div>
            </div>
          </div>
          <Wave className="home-wave" />
        </section>

        <section className="home-section" id="ecosysteme">
          <div className="home-wrap">
            <p className="home-eyebrow">{t.visionEyebrow}</p>
            <h2>{t.visionTitle}</h2>
            <p className="home-intro">{t.visionIntro}</p>
            <ol className="home-pillars">
              {t.pillars.map((pillar) => (
                <li key={pillar.title}>
                  <h3>{pillar.title}</h3>
                  <p>{pillar.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="home-section home-section-mist" id="fonctionnalites">
          <div className="home-wrap">
            <p className="home-eyebrow">{t.cycleEyebrow}</p>
            <h2>{t.cycleTitle}</h2>
            <p className="home-intro">{t.cycleIntro}</p>
            <Cycle />
          </div>
        </section>

        <section className="home-section" id="modules">
          <div className="home-wrap">
            <p className="home-eyebrow">{t.modulesEyebrow}</p>
            <h2>{t.modulesTitle}</h2>
            <p className="home-intro">{t.modulesIntro}</p>
            <ModuleCatalog />
          </div>
        </section>

        <section className="home-section home-section-mist" id="innovation" aria-labelledby="innovation-titre">
          <div className="home-wrap">
            <p className="home-eyebrow">{t.techEyebrow}</p>
            <h2 id="innovation-titre">{t.techTitle}</h2>
            <p className="home-intro">{t.techIntro}</p>
            <ol className="home-tech">
              {t.tech.map((item) => (
                <li key={item.title}>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="home-cta" aria-labelledby="acces-titre">
          <Wave className="home-wave home-wave-top" />
          <div className="home-wrap">
            <h2 id="acces-titre">{t.ctaTitle}</h2>
            <Link className="home-btn home-btn-coral" to="/app">{t.ctaButton}</Link>
          </div>
        </section>
      </main>

      <footer className="home-footer" id="contact">
        <div className="home-wrap home-footer-grid">
          <div>
            <a className="home-brand" href="#accueil">
              <Mark />
              <span className="home-brand-name">SAFWA</span>
            </a>
            <p>{t.footerTag}</p>
          </div>
          <nav aria-label={t.footerNav}>
            {NAV.map((item) => (
              <a key={item.id} href={item.href}>{t.nav[item.id]}</a>
            ))}
          </nav>
          <div className="home-footer-links">
            <Link to="/quality">{t.qualityLink}</Link>
            <Link to="/storage">{t.storageLink}</Link>
            <Link to="/app">{t.platformLink}</Link>
          </div>
        </div>
        <div className="home-wrap home-legal">
          <p>{t.legal}</p>
          <p>{t.copyright}</p>
        </div>
      </footer>
    </div>
    </HomeI18n.Provider>
  )
}
