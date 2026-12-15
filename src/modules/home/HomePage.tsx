import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import './home.css'

const NAV = [
  { id: 'accueil', href: '#accueil', label: 'Accueil' },
  { id: 'ecosysteme', href: '#ecosysteme', label: 'Écosystème' },
  { id: 'modules', href: '#modules', label: 'Nos modules' },
  { id: 'fonctionnalites', href: '#fonctionnalites', label: 'Fonctionnalités' },
  { id: 'contact', href: '#contact', label: 'Contact' },
] as const

type HomeModule = {
  id: string
  number: string
  verb: string
  title: string
  summary: string
  points: string[]
  image: string
  imageAlt: string
  note: string
  to?: string
}

const MODULES: HomeModule[] = [
  {
    id: 'module-01',
    number: '01',
    verb: 'Prévoir',
    title: 'Prévision météorologique et hydrologique',
    summary: 'Prévision des précipitations, des apports et des épisodes de sécheresse ou d’inondation.',
    points: [
      'Prévision des précipitations et analyse climatique',
      'Ruissellement, infiltrations et apports hydriques',
      'Anticipation des sécheresses et des inondations',
    ],
    image: '/home/module-forecast.jpg',
    imageAlt: 'Illustration d’un bassin versant, d’un radar et d’une antenne pour la prévision hydrologique.',
    note: 'Fonctions envisagées. Aucune interface de gestion n’est ouverte.',
  },
  {
    id: 'module-02',
    number: '02',
    verb: 'Observer',
    title: 'Surveillance et cartographie des ressources en eau',
    summary: 'Suivi des eaux de surface et souterraines, avec cartographie et données satellitaires.',
    points: [
      'Eaux de surface : rivières, oueds, barrages, lacs et retenues',
      'Eaux souterraines : nappes phréatiques et aquifères',
      'Cartographie SIG et données satellitaires',
    ],
    image: '/home/module-observe.jpg',
    imageAlt: 'Illustration d’une rivière, d’une retenue, d’une nappe et d’une table cartographique.',
    note: 'Fonctions envisagées. Aucune interface de gestion n’est ouverte.',
  },
  {
    id: 'module-03',
    number: '03',
    verb: 'Évaluer',
    title: 'Évaluation et gestion des réserves hydriques',
    summary: 'Volumes, niveaux et évolution des réserves, dans le module Stockage et réserves.',
    points: [
      'Suivi des réserves hydriques',
      'Surveillance des niveaux',
      'Analyse de l’évolution des stocks',
      'Prévision et optimisation',
    ],
    image: '/home/module-storage.jpg',
    imageAlt: 'Illustration d’un barrage, d’une retenue et de ses conduites de mobilisation.',
    note: 'Module ouvert dans la démonstration, avec des données fictives.',
    to: '/storage',
  },
  {
    id: 'module-04',
    number: '04',
    verb: 'Mobiliser',
    title: 'Mobilisation et exploitation des ressources en eau',
    summary: 'Captages, transferts et allocation selon les besoins et les disponibilités.',
    points: [
      'Captages, forages, pompages et prélèvements',
      'Transferts entre bassins',
      'Allocation selon les besoins et les disponibilités',
    ],
    image: '/home/module-mobilize.jpg',
    imageAlt: 'Illustration de forages, de pompes et de conduites de transfert entre bassins.',
    note: 'Fonctions envisagées. Aucune interface de gestion n’est ouverte.',
  },
  {
    id: 'module-05',
    number: '05',
    verb: 'Contrôler',
    title: 'Surveillance et contrôle de la qualité de l’eau',
    summary: 'Paramètres, anomalies et alertes, dans le module Qualité de l’eau.',
    points: [
      'Surveillance des paramètres',
      'Analyse des mesures',
      'Détection des anomalies',
      'Alertes et visualisation',
    ],
    image: '/home/module-quality.jpg',
    imageAlt: 'Illustration d’une station de surveillance, avec bassins, capteurs et supervision.',
    note: 'Module ouvert dans la démonstration. L’évaluation fictive ne conclut pas à la potabilité.',
    to: '/quality',
  },
  {
    id: 'module-06',
    number: '06',
    verb: 'Traiter',
    title: 'Traitement et potabilisation de l’eau',
    summary: 'Stations de traitement, filtration, désinfection et devenir des eaux usées.',
    points: [
      'Stations de traitement et d’épuration',
      'Filtration et désinfection',
      'Eaux usées et réutilisation',
    ],
    image: '/home/module-treat.jpg',
    imageAlt: 'Illustration d’une station de traitement, avec décanteurs, filtres et désinfection.',
    note: 'Fonctions envisagées. Aucun procédé de traitement n’est simulé ici.',
  },
  {
    id: 'module-07',
    number: '07',
    verb: 'Distribuer',
    title: 'Gestion intelligente de la distribution',
    summary: 'Réseaux, pression, fuites et continuité du service jusqu’à l’usager.',
    points: [
      'Réseaux, réservoirs et pression',
      'Détection des fuites et des pertes',
      'Continuité du service',
    ],
    image: '/home/module-distribute.jpg',
    imageAlt: 'Illustration d’un réservoir surélevé et d’un réseau de distribution enterré.',
    note: 'Fonctions envisagées. Aucune interface de gestion n’est ouverte.',
  },
  {
    id: 'module-08',
    number: '08',
    verb: 'Consommer',
    title: 'Suivi de la consommation et gestion de la demande',
    summary: 'Usages domestiques, agricoles, industriels et touristiques, et prévision de la demande.',
    points: [
      'Usages domestiques, agricoles, industriels et touristiques',
      'Détection des consommations anormales',
      'Prévision de la demande',
    ],
    image: '/home/module-consume.jpg',
    imageAlt: 'Illustration d’une habitation, d’une parcelle irriguée, d’une usine et d’un établissement, reliés à un réseau.',
    note: 'Fonctions envisagées. Aucune interface de gestion n’est ouverte.',
  },
  {
    id: 'module-09',
    number: '09',
    verb: 'Optimiser',
    title: 'Optimisation des usages et valorisation des ressources',
    summary: 'Irrigation, réutilisation des eaux traitées et efficience des usages.',
    points: [
      'Irrigation et demande agricole et industrielle',
      'Réutilisation des eaux usées traitées',
      'Ressources alternatives et efficience hydrique',
    ],
    image: '/home/module-optimize.jpg',
    imageAlt: 'Illustration d’une boucle de réutilisation et d’une irrigation localisée.',
    note: 'Fonctions envisagées. Aucune interface de gestion n’est ouverte.',
  },
  {
    id: 'module-10',
    number: '10',
    verb: 'Décider',
    title: 'Intelligence artificielle, jumeaux numériques et aide à la décision',
    summary: 'Modélisation, scénarios et aide à la gouvernance, sans remplacer l’arbitrage.',
    points: [
      'Modélisation et simulation des systèmes hydriques',
      'Scénarios, tableaux de bord et alertes',
      'Aide à la gouvernance de l’eau',
    ],
    image: '/home/module-decide.jpg',
    imageAlt: 'Illustration d’une maquette de bassin versant reliée à un mur de supervision.',
    note: 'Fonctions envisagées. Aucune interface de gestion n’est ouverte.',
  },
]

const TECH = [
  { title: 'Intelligence artificielle', text: 'Prédiction, détection des anomalies et optimisation.' },
  { title: 'Science des données', text: 'Intégration et lecture des données hydriques dans un même cadre.' },
  { title: 'Internet des objets', text: 'Acquisition des mesures sur les ressources, les ouvrages et les réseaux.' },
  { title: 'Systèmes d’information géographique', text: 'Cartographie et analyse spatiale des ressources.' },
  { title: 'Analyse prédictive', text: 'Prévisions des apports, des réserves et de la demande.' },
  { title: 'Aide à la décision', text: 'Scénarios et gouvernance, sans remplacer l’arbitrage humain.' },
]

function Mark() {
  return (
    <svg className="home-mark" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 4.5c4.2 5.2 7.2 8.4 7.2 12.4a7.2 7.2 0 1 1-14.4 0C8.8 12.9 11.8 9.7 16 4.5z" fill="#fff" />
      <path d="M8 25.5c2.2 1.4 4.8 2.2 8 2.2s5.8-.8 8-2.2" stroke="#F47735" strokeWidth="1.7" strokeLinecap="round" fill="none" />
    </svg>
  )
}

function LanguageSwitch() {
  return (
    <div className="home-lang" role="group" aria-label="Langue de l'interface">
      <span className="is-current" aria-current="true">FR</span>
      <button type="button" disabled title="Non disponible. L'interface est en français.">AR</button>
      <button type="button" disabled title="Unavailable. The interface is in French.">EN</button>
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

function Cycle() {
  const [activeId, setActiveId] = useState(MODULES[0].id)
  const active = MODULES.find((item) => item.id === activeId) ?? MODULES[0]

  return (
    <div className="home-orbit-layout">
      <div className="home-orbit">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <radialGradient id="safwa-cycle-plate" cx="50%" cy="40%" r="62%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="58%" stopColor="#e8f6f9" />
              <stop offset="100%" stopColor="#c5e3eb" />
            </radialGradient>
            <linearGradient id="safwa-cycle-ring" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8fd4e2" />
              <stop offset="38%" stopColor="#0794B5" />
              <stop offset="100%" stopColor="#054a62" />
            </linearGradient>
          </defs>
          <ellipse cx="50" cy="56" rx="40" ry="35" fill="rgb(0 53 74 / 0.14)" />
          <ellipse cx="50" cy="50" rx="36.4" ry="32.4" fill="url(#safwa-cycle-plate)" />
          <ellipse cx="50" cy="50" rx="38" ry="34" fill="none" stroke="url(#safwa-cycle-ring)" strokeWidth="2.6" />
          <ellipse cx="50" cy="49.2" rx="36.5" ry="32.5" fill="none" stroke="#ffffff" strokeWidth="0.4" opacity="0.75" />
          {MODULES.map((item, index) => {
            const point = nodePoint(index, 38, 34)
            const active = item.id === activeId
            return (
              <line
                key={item.id}
                x1="50"
                y1="50"
                x2={point.x}
                y2={point.y}
                stroke={active ? '#F47735' : '#007B9C'}
                strokeWidth={active ? 0.9 : 0.45}
                strokeLinecap="round"
              />
            )
          })}
        </svg>
        <div className="home-orbit-core">SAFWA</div>
        {MODULES.map((item, index) => {
          const point = nodePoint(index, 38, 34)
          return (
            <button
              key={item.id}
              type="button"
              className={`home-orbit-node${item.id === activeId ? ' is-active' : ''}`}
              style={{ left: `${point.x}%`, top: `${point.y}%` }}
              aria-pressed={item.id === activeId}
              aria-controls="cycle-panel"
              onClick={() => setActiveId(item.id)}
            >
              <span className="home-orbit-index">{item.number}</span>
              {item.verb}
            </button>
          )
        })}
      </div>
      <article className="home-orbit-panel" id="cycle-panel" aria-live="polite">
        <p className="home-orbit-kicker">
          <span>{active.number} · {active.verb}</span>
          <span>{active.to ? 'Disponible' : 'À venir'}</span>
        </p>
        <h3>{active.title}</h3>
        <p>{active.summary}</p>
        <ul>
          {active.points.map((point) => <li key={point}>{point}</li>)}
        </ul>
        <p className="home-orbit-note">{active.note}</p>
        {active.to
          ? <Link className="home-orbit-link" to={active.to}>Accéder au module</Link>
          : <a className="home-orbit-link" href={`#${active.id}`}>Voir la fiche</a>}
      </article>
    </div>
  )
}

function ModuleMenu({ onPick }: { onPick?: () => void }) {
  return (
    <div className="home-nav-sub" role="group" aria-label="Les dix modules">
      {MODULES.map((module) => (
        <a key={module.id} href={`#${module.id}`} onClick={onPick}>
          <span>{module.number}</span>
          <span>
            <strong>{module.title}</strong>
            <small>{module.to ? 'Disponible' : 'À venir'}</small>
          </span>
        </a>
      ))}
    </div>
  )
}

function ModuleCatalog() {
  const [open, setOpen] = useState<Record<string, boolean>>({})

  useEffect(() => {
    const reveal = () => {
      const id = window.location.hash.replace('#', '')
      if (MODULES.some((item) => item.id === id)) {
        setOpen((current) => ({ ...current, [id]: true }))
      }
    }
    reveal()
    window.addEventListener('hashchange', reveal)
    return () => window.removeEventListener('hashchange', reveal)
  }, [])

  return (
    <div className="home-module-grid">
      {MODULES.map((module) => {
        const expanded = open[module.id] === true
        const detailId = `${module.id}-detail`
        return (
          <article key={module.id} id={module.id} className="home-module-card">
            <img src={module.image} alt={module.imageAlt} width="1200" height="900" />
            <div className="home-module-body">
              <div className="home-module-meta">
                <p className="home-module-index">{module.number} · {module.verb}</p>
                <p className={`home-status${module.to ? ' is-live' : ''}`}>{module.to ? 'Disponible' : 'À venir'}</p>
              </div>
              <h3>{module.title}</h3>
              <p className="home-module-summary">{module.summary}</p>
              <div className="home-module-actions">
                <button
                  type="button"
                  className="home-btn home-btn-ghost"
                  aria-expanded={expanded}
                  aria-controls={detailId}
                  onClick={() => setOpen((current) => ({ ...current, [module.id]: !current[module.id] }))}
                >
                  {expanded ? 'Réduire' : 'Consulter'}
                </button>
                {module.to ? <Link className="home-btn home-btn-coral" to={module.to}>Accéder au module</Link> : null}
              </div>
              <div id={detailId} className="home-module-detail" hidden={!expanded}>
                <ul>
                  {module.points.map((point) => <li key={point}>{point}</li>)}
                </ul>
                <p>{module.note}</p>
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}

export function HomePage() {
  const [stuck, setStuck] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [active, setActive] = useState<string>('accueil')

  useEffect(() => {
    const previous = document.title
    document.title = 'SAFWA — Gestion intelligente de l\'eau'
    return () => {
      document.title = previous
    }
  }, [])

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
    <div className="safwa-home">
      <a className="home-skip" href="#contenu">Aller au contenu</a>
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
                  {item.label}
                </a>
                <ModuleMenu />
              </div>
            ) : (
              <a key={item.id} href={item.href} className={active === item.id ? 'is-active' : undefined} onClick={() => setActive(item.id)}>
                {item.label}
              </a>
            ))}
          </nav>
          <div className="home-nav-actions">
            <LanguageSwitch />
            <Link className="home-nav-login" to="/app">Connexion</Link>
            <Link className="home-btn home-btn-coral" to="/app">Accéder à la plateforme</Link>
          </div>
          <button className="home-nav-toggle" type="button" aria-expanded={menuOpen} aria-controls="menu-safwa" onClick={() => setMenuOpen((value) => !value)}>
            {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            <span className="home-sr">{menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}</span>
          </button>
        </div>
        <div id="menu-safwa" className="home-drawer" hidden={!menuOpen}>
          <nav aria-label="Sections">
            {NAV.map((item) => item.id === 'modules' ? (
              <div key={item.id} className="home-drawer-group">
                <a href={item.href} className={active === item.id ? 'is-active' : undefined} onClick={() => { setActive(item.id); closeMenu() }}>
                  {item.label}
                </a>
                <div className="home-drawer-modules">
                  {MODULES.map((module) => (
                    <a key={module.id} href={`#${module.id}`} onClick={() => { setActive('modules'); closeMenu() }}>
                      {module.number} {module.verb}
                      <small>{module.to ? 'Disponible' : 'À venir'}</small>
                    </a>
                  ))}
                </div>
              </div>
            ) : (
              <a key={item.id} href={item.href} className={active === item.id ? 'is-active' : undefined} onClick={() => { setActive(item.id); closeMenu() }}>
                {item.label}
              </a>
            ))}
          </nav>
          <LanguageSwitch />
          <Link className="home-nav-login" to="/app" onClick={closeMenu}>Connexion</Link>
          <Link className="home-btn home-btn-coral" to="/app" onClick={closeMenu}>Accéder à la plateforme</Link>
        </div>
      </header>

      <main id="contenu">
        <section className="home-hero" id="accueil">
          <img
            className="home-hero-art"
            src="/home/hero-ecosystem.jpg"
            alt="Écosystème hydraulique illustré : barrage, station de traitement, réseaux, capteurs et supervision."
            width="1920"
            height="1080"
          />
          <div className="home-hero-shade" aria-hidden="true" />
          <div className="home-wrap home-hero-grid">
            <div className="home-hero-copy">
              <p className="home-kicker">SAFWA — Smart water management</p>
              <h1>Une vision intégrée des ressources en eau.</h1>
              <p className="home-lead">
                Une plateforme de gestion, de surveillance et d’analyse des ressources hydriques, de leur collecte à leur distribution et leur consommation.
              </p>
              <div className="home-hero-actions">
                <a className="home-btn home-btn-coral" href="#fonctionnalites">Découvrir SAFWA</a>
                <a className="home-btn home-btn-line" href="#modules">Nos modules</a>
              </div>
            </div>
          </div>
          <Wave className="home-wave" />
        </section>

        <section className="home-section" id="ecosysteme">
          <div className="home-wrap">
            <p className="home-eyebrow">Vision</p>
            <h2>Une gestion intelligente et intégrée de l’eau.</h2>
            <p className="home-intro">
              SAFWA relie l’observation des ressources, l’anticipation des disponibilités et l’orchestration du service, depuis la prévision des précipitations jusqu’à la consommation finale.
            </p>
            <ol className="home-pillars">
              <li>
                <h3>Observer et comprendre.</h3>
                <p>Eaux de surface, nappes, ouvrages et qualité lus dans le même cadre.</p>
              </li>
              <li>
                <h3>Anticiper et optimiser.</h3>
                <p>Apports, réserves, demande et usages préparés avant la décision.</p>
              </li>
              <li>
                <h3>Orchestrer et décider.</h3>
                <p>Mobilisation, traitement, distribution et gouvernance dans une seule chaîne.</p>
              </li>
            </ol>
          </div>
        </section>

        <section className="home-section home-section-mist" id="fonctionnalites">
          <div className="home-wrap">
            <p className="home-eyebrow">Cycle</p>
            <h2>Dix actions, un même cycle.</h2>
            <p className="home-intro">Choisissez une action pour lire son rôle. La fiche détaillée reste dans la grille des modules.</p>
            <Cycle />
          </div>
        </section>

        <section className="home-section" id="modules">
          <div className="home-wrap">
            <p className="home-eyebrow">Modules</p>
            <h2>Les modules de SAFWA</h2>
            <p className="home-intro">
              Un ensemble de modules complémentaires couvrant le cycle de gestion des ressources en eau, de l’observation à la prise de décision.
            </p>
            <ModuleCatalog />
          </div>
        </section>

        <section className="home-section home-section-mist" id="innovation" aria-labelledby="innovation-titre">
          <div className="home-wrap">
            <p className="home-eyebrow">Infrastructure</p>
            <h2 id="innovation-titre">Les technologies qui relient la chaîne.</h2>
            <p className="home-intro">Une base commune porte les dix modules, sans en faire dix produits séparés.</p>
            <ol className="home-tech">
              {TECH.map((item) => (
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
            <h2 id="acces-titre">Construisons ensemble l’avenir intelligent de l’eau.</h2>
            <Link className="home-btn home-btn-coral" to="/app">Accéder à SAFWA</Link>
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
            <p>De la pluie au consommateur.</p>
          </div>
          <nav aria-label="Pied de page">
            {NAV.map((item) => (
              <a key={item.id} href={item.href}>{item.label}</a>
            ))}
          </nav>
          <div className="home-footer-links">
            <Link to="/quality">Qualité de l’eau</Link>
            <Link to="/storage">Stockage et réserves</Link>
            <Link to="/app">Plateforme</Link>
          </div>
        </div>
        <div className="home-wrap home-legal">
          <p>Aucun téléphone ni réseau social n’est publié. L’accès se fait par la plateforme.</p>
          <p>© 2026 SAFWA</p>
        </div>
      </footer>
    </div>
  )
}
