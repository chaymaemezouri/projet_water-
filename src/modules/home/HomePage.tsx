import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity, CloudRain, Compass, Droplets, FlaskConical, Gauge, Leaf, Map, Menu, Network, Waypoints, X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import './home.css'

const NAV = [
  { id: 'accueil', href: '#accueil', label: 'Accueil' },
  { id: 'ecosysteme', href: '#ecosysteme', label: 'Écosystème' },
  { id: 'modules', href: '#modules', label: 'Nos modules' },
  { id: 'fonctionnalites', href: '#fonctionnalites', label: 'Fonctionnalités' },
  { id: 'contact', href: '#contact', label: 'Contact' },
] as const

type Dimension = {
  id: string
  verb: string
  title: string
  text: string
  points: string[]
  icon: LucideIcon
  to?: string
}

const DIMENSIONS: Dimension[] = [
  {
    id: 'dim-01',
    verb: 'Prévoir',
    title: 'Prévision météorologique et hydrologique',
    text: 'Prévision des précipitations, analyse climatique, estimation du ruissellement, des infiltrations et des apports hydriques. Anticipation des épisodes de sécheresse et des inondations.',
    points: ['Prévision des précipitations et analyse climatique', 'Ruissellement, infiltrations et apports hydriques', 'Anticipation des sécheresses et des inondations'],
    icon: CloudRain,
  },
  {
    id: 'dim-02',
    verb: 'Observer',
    title: 'Surveillance et cartographie des ressources en eau',
    text: 'Suivi des eaux de surface (rivières, oueds, barrages, lacs et retenues) et des eaux souterraines (nappes phréatiques et aquifères), avec cartographie SIG et données satellitaires.',
    points: ['Eaux de surface : rivières, oueds, barrages, lacs et retenues', 'Eaux souterraines : nappes phréatiques et aquifères', 'Cartographie SIG et données satellitaires'],
    icon: Map,
  },
  {
    id: 'dim-03',
    verb: 'Évaluer',
    title: 'Évaluation et gestion des réserves hydriques',
    text: 'Évaluation des volumes disponibles, suivi des niveaux des barrages et des nappes, estimation de leur recharge, bilans hydriques et prévision de l’évolution des réserves.',
    points: ['Volumes disponibles et niveaux des barrages et des nappes', 'Recharge et bilans hydriques', 'Prévision de l’évolution des réserves'],
    icon: Gauge,
    to: '/storage',
  },
  {
    id: 'dim-04',
    verb: 'Mobiliser',
    title: 'Mobilisation et exploitation des ressources en eau',
    text: 'Gestion des captages, forages, pompages, prélèvements, transferts entre bassins et allocation des ressources selon les besoins et les disponibilités.',
    points: ['Captages, forages, pompages et prélèvements', 'Transferts entre bassins', 'Allocation selon les besoins et les disponibilités'],
    icon: Waypoints,
  },
  {
    id: 'dim-05',
    verb: 'Contrôler',
    title: 'Surveillance et contrôle de la qualité de l’eau',
    text: 'Surveillance physico-chimique, biologique et microbiologique, détection des polluants, identification des sources de contamination et génération d’alertes.',
    points: ['Surveillance physico-chimique, biologique et microbiologique', 'Détection des polluants et des sources de contamination', 'Génération d’alertes'],
    icon: Droplets,
    to: '/quality',
  },
  {
    id: 'dim-06',
    verb: 'Traiter',
    title: 'Traitement et potabilisation de l’eau',
    text: 'Suivi des stations de traitement et d’épuration, contrôle des processus de filtration et de désinfection, optimisation des performances, gestion des eaux usées et de leur réutilisation.',
    points: ['Stations de traitement et d’épuration', 'Filtration et désinfection', 'Eaux usées et réutilisation'],
    icon: FlaskConical,
  },
  {
    id: 'dim-07',
    verb: 'Distribuer',
    title: 'Gestion intelligente de la distribution',
    text: 'Surveillance des réseaux, gestion des réservoirs et de la pression, détection des fuites, identification des pertes, optimisation de la distribution et continuité du service.',
    points: ['Réseaux, réservoirs et pression', 'Détection des fuites et des pertes', 'Continuité du service'],
    icon: Network,
  },
  {
    id: 'dim-08',
    verb: 'Consommer',
    title: 'Suivi de la consommation et gestion de la demande',
    text: 'Suivi des consommations domestiques, agricoles, industrielles et touristiques, analyse des usages, détection des consommations anormales, prévision de la demande et sensibilisation aux économies d’eau.',
    points: ['Usages domestiques, agricoles, industriels et touristiques', 'Détection des consommations anormales', 'Prévision de la demande'],
    icon: Activity,
  },
  {
    id: 'dim-09',
    verb: 'Optimiser',
    title: 'Optimisation des usages et valorisation des ressources',
    text: 'Optimisation de l’irrigation, gestion de la demande agricole et industrielle, réutilisation des eaux usées traitées, valorisation des ressources alternatives et optimisation de l’efficience hydrique.',
    points: ['Irrigation et demande agricole et industrielle', 'Réutilisation des eaux usées traitées', 'Ressources alternatives et efficience hydrique'],
    icon: Leaf,
  },
  {
    id: 'dim-10',
    verb: 'Décider',
    title: 'Intelligence artificielle, jumeaux numériques et aide à la décision',
    text: 'Centralisation des données, modélisation et simulation des systèmes hydriques, prévisions, scénarios de gestion, tableaux de bord territoriaux, alertes et aide à la gouvernance de l’eau.',
    points: ['Modélisation et simulation des systèmes hydriques', 'Scénarios, tableaux de bord et alertes', 'Aide à la gouvernance de l’eau'],
    icon: Compass,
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

function nodePoint(index: number, radiusX: number, radiusY: number) {
  const angle = ((-90 + index * 36) * Math.PI) / 180
  return {
    x: 50 + radiusX * Math.cos(angle),
    y: 50 + radiusY * Math.sin(angle),
  }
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

function Ecosystem() {
  const [activeId, setActiveId] = useState(DIMENSIONS[0].id)
  const active = DIMENSIONS.find((item) => item.id === activeId) ?? DIMENSIONS[0]

  return (
    <div className="home-orbit-layout">
      <div className="home-orbit">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <ellipse cx="50" cy="50" rx="38" ry="34" fill="none" stroke="#0794B5" strokeWidth="0.35" />
          {DIMENSIONS.map((item, index) => {
            const point = nodePoint(index, 38, 34)
            return (
              <line
                key={item.id}
                x1="50"
                y1="50"
                x2={point.x}
                y2={point.y}
                stroke={item.id === activeId ? '#F47735' : '#007B9C'}
                strokeWidth={item.id === activeId ? 0.7 : 0.35}
              />
            )
          })}
        </svg>
        <div className="home-orbit-core">SAFWA</div>
        {DIMENSIONS.map((item, index) => {
          const point = nodePoint(index, 38, 34)
          return (
            <button
              key={item.id}
              type="button"
              className={`home-orbit-node${item.id === activeId ? ' is-active' : ''}`}
              style={{ left: `${point.x}%`, top: `${point.y}%` }}
              aria-pressed={item.id === activeId}
              aria-controls="dimension-panel"
              onClick={() => setActiveId(item.id)}
            >
              <span className="home-orbit-index">{String(index + 1).padStart(2, '0')}</span>
              {item.verb}
            </button>
          )
        })}
      </div>
      <article className="home-orbit-panel" id="dimension-panel" aria-live="polite">
        <p className="home-status">{active.to ? 'Disponible' : 'Prévue'}</p>
        <h3>{active.title}</h3>
        <p>{active.text}</p>
        <ul>
          {active.points.map((point) => <li key={point}>{point}</li>)}
        </ul>
        {active.to ? <Link className="home-btn home-btn-coral" to={active.to}>Ouvrir dans la démonstration</Link> : null}
      </article>
    </div>
  )
}

export function HomePage() {
  const [stuck, setStuck] = useState(false)
  const [open, setOpen] = useState(false)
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
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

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

  return (
    <div className="safwa-home">
      <a className="home-skip" href="#contenu">Aller au contenu</a>
      <header className={`home-nav${stuck ? ' is-stuck' : ''}${open ? ' is-open' : ''}`}>
        <div className="home-wrap home-nav-inner">
          <a className="home-brand" href="#accueil" onClick={() => setOpen(false)}>
            <Mark />
            <span className="home-brand-name">SAFWA</span>
          </a>
          <nav className="home-nav-links" aria-label="Sections">
            {NAV.map((item) => (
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
          <button className="home-nav-toggle" type="button" aria-expanded={open} aria-controls="menu-safwa" onClick={() => setOpen((value) => !value)}>
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            <span className="home-sr">{open ? 'Fermer le menu' : 'Ouvrir le menu'}</span>
          </button>
        </div>
        <div id="menu-safwa" className="home-drawer" hidden={!open}>
          <nav aria-label="Sections">
            {NAV.map((item) => (
              <a key={item.id} href={item.href} className={active === item.id ? 'is-active' : undefined} onClick={() => { setActive(item.id); setOpen(false) }}>
                {item.label}
              </a>
            ))}
          </nav>
          <LanguageSwitch />
          <Link className="home-nav-login" to="/app" onClick={() => setOpen(false)}>Connexion</Link>
          <Link className="home-btn home-btn-coral" to="/app" onClick={() => setOpen(false)}>Accéder à la plateforme</Link>
        </div>
      </header>

      <main id="contenu">
        <section className="home-hero" id="accueil">
          {/* Illustration remplaçable : public/home/hero-ecosystem.jpg */}
          <img
            className="home-hero-art"
            src="/home/hero-ecosystem.jpg"
            alt="Écosystème hydraulique illustré : barrage, station de traitement, réseaux, capteurs et supervision."
            width="1920"
            height="1080"
          />
          <div className="home-hero-shade" aria-hidden="true" />
          <svg className="home-blob" viewBox="0 0 600 600" aria-hidden="true">
            <path fill="currentColor" d="M140 70c90-50 210-20 270 70 70 100 40 230-50 300-110 80-250 40-310-60C0 250 40 130 140 70z" />
          </svg>
          <svg className="home-lines" viewBox="0 0 700 420" aria-hidden="true">
            <path d="M0 180C140 140 220 230 380 170S620 90 700 150" />
            <path d="M40 280C180 240 260 330 430 260" />
          </svg>
          <div className="home-sparks" aria-hidden="true">
            <i /><i /><i /><i /><i /><i />
          </div>
          <div className="home-wrap home-hero-grid">
            <div className="home-hero-copy">
              <p className="home-kicker">Smart water management ecosystem</p>
              <h1>De la pluie au consommateur.</h1>
              <p className="home-subtitle">L’intelligence au service d’une gestion durable de l’eau.</p>
              <p className="home-lead">
                SAFWA est un écosystème numérique intelligent qui centralise, analyse et orchestre les ressources hydriques, de leur observation jusqu’à leur utilisation finale.
              </p>
              <div className="home-hero-actions">
                <a className="home-btn home-btn-coral" href="#fonctionnalites">Explorer SAFWA</a>
                <a className="home-btn home-btn-line" href="#modules">Découvrir les modules</a>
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
            <p className="home-eyebrow">Fonctionnalités</p>
            <h2>Dix dimensions, un même réseau.</h2>
            <p className="home-intro">Choisissez une dimension pour lire son rôle, ses fonctions et sa disponibilité.</p>
            <Ecosystem />
          </div>
        </section>

        <section className="home-section" id="modules">
          <div className="home-wrap">
            <p className="home-eyebrow">Modules accessibles</p>
            <h2>Deux portes ouvertes dans la démonstration.</h2>
            <p className="home-intro">La qualité de l’eau et les réserves sont explorables. Les autres dimensions restent dans le périmètre prévu de la plateforme.</p>
            <article className="home-module">
              <img src="/home/module-quality.jpg" alt="Illustration d’une station de surveillance et de traitement, avec bassins, capteurs et supervision." width="1200" height="900" />
              <div>
                <p className="home-module-index">Module 01 · Disponible</p>
                <h3>Qualité de l’eau</h3>
                <ul>
                  <li>Surveillance des paramètres.</li>
                  <li>Analyse des mesures.</li>
                  <li>Détection des anomalies.</li>
                  <li>Alertes et visualisation.</li>
                </ul>
                <Link className="home-btn home-btn-coral" to="/quality">Accéder au module</Link>
              </div>
            </article>
            <article className="home-module home-module-flip">
              <img src="/home/module-storage.jpg" alt="Illustration d’un barrage, d’une retenue et de ses conduites de mobilisation." width="1200" height="900" />
              <div>
                <p className="home-module-index">Module 02 · Disponible</p>
                <h3>Stockage et réserves</h3>
                <ul>
                  <li>Suivi des réserves hydriques.</li>
                  <li>Surveillance des niveaux.</li>
                  <li>Analyse de l’évolution des stocks.</li>
                  <li>Prévision et optimisation.</li>
                </ul>
                <Link className="home-btn home-btn-coral" to="/storage">Accéder au module</Link>
              </div>
            </article>
          </div>
        </section>

        <section className="home-section home-section-mist" id="innovation" aria-labelledby="innovation-titre">
          <div className="home-wrap">
            <p className="home-eyebrow">Infrastructure</p>
            <h2 id="innovation-titre">Les technologies qui relient la chaîne.</h2>
            <p className="home-intro">Une base commune porte les dix dimensions, sans en faire dix produits séparés.</p>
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
