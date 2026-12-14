import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity, Bell, Brain, ChartLine, Compass, Database, Droplets, Eye,
  FileText, Layers, Map, Menu, Radio, Waypoints, X,
} from 'lucide-react'
import './home.css'

const NAV = [
  { id: 'accueil', href: '#accueil', label: 'Accueil' },
  { id: 'a-propos', href: '#a-propos', label: 'À propos' },
  { id: 'modules', href: '#modules', label: 'Nos modules' },
  { id: 'fonctionnalites', href: '#fonctionnalites', label: 'Fonctionnalités' },
  { id: 'contact', href: '#contact', label: 'Contact' },
] as const

const VALUES = [
  {
    icon: Database,
    title: 'Centralisation des données',
    text: 'Ressources, mesures, ouvrages et documents de travail réunis dans le même environnement.',
  },
  {
    icon: Radio,
    title: 'Surveillance intelligente',
    text: 'Paramètres, niveaux et alertes suivis pour repérer plus tôt ce qui s’écarte du jeu observé.',
  },
  {
    icon: Compass,
    title: 'Aide à la décision',
    text: 'Tableaux, scénarios et lectures croisées pour éclairer un choix, sans le remplacer.',
  },
]

const QUALITY_CAPS = [
  'Surveillance des paramètres physiques, chimiques et microbiologiques.',
  'Gestion des prélèvements.',
  'Analyses de laboratoire.',
  'Évaluation de la conformité.',
  'Indices de qualité.',
  'Détection des anomalies.',
  'Suivi des contaminations.',
  'Prévisions et analyses intelligentes.',
]

const STORAGE_CAPS = [
  'Gestion des barrages et réservoirs.',
  'Surveillance des niveaux d’eau.',
  'Suivi des volumes et capacités.',
  'Gestion des apports et sorties.',
  'Analyse des pertes.',
  'Disponibilité des réserves.',
  'Prévisions de stockage.',
  'Simulation et optimisation.',
]

const FEATURES = [
  { icon: Map, title: 'Cartographie géographique', text: 'Carte des ressources, des ouvrages et des stations du territoire de démonstration.', to: '/map' },
  { icon: Database, title: 'Data Center', text: 'Import et export CSV, JSON et Excel, avec correspondance des colonnes.', to: '/data-center' },
  { icon: Radio, title: 'Stations et capteurs', text: 'Inventaire des stations. Une mesure simulée n’interroge aucun équipement.', to: '/iot' },
  { icon: ChartLine, title: 'Analyse et visualisation', text: 'Séries, statistiques et corrélations. Une corrélation n’établit pas une causalité.', to: '/analytics' },
  { icon: Brain, title: 'Intelligence artificielle', text: 'Catalogue de démonstration. Chaque résultat simulé reste soumis à une validation humaine.', to: '/ai' },
  { icon: Activity, title: 'Détection des anomalies', text: 'Repérage par règles sur les séries de mesures du jeu de démonstration.', to: '/quality/anomalies' },
  { icon: Bell, title: 'Alertes et risques', text: 'Suivi des alertes et des incidents, en qualité, en stockage et entre les deux.', to: '/alerts' },
  { icon: Waypoints, title: 'Simulation et aide à la décision', text: 'Scénarios et hypothèses. Aucune commande n’est envoyée à un ouvrage.', to: '/scenarios' },
  { icon: FileText, title: 'Rapports et tableaux de bord', text: 'Synthèses consultables et exportables, sans valeur de document réglementaire.', to: '/reports' },
]

const SCOPE = [
  { value: '20', label: 'Ressources', to: '/quality/resources' },
  { value: '8', label: 'Barrages', to: '/storage/dams' },
  { value: '12', label: 'Réservoirs', to: '/storage/reservoirs' },
  { value: '29', label: 'Stations', to: '/iot' },
]

const SITUATIONS = [
  {
    tone: 'quality',
    kicker: 'Qualité',
    title: 'Une ressource à surveiller',
    text: 'Certaines retenues du jeu sortent du référentiel fictif. L’indice signale un écart. Il ne conclut pas à un usage.',
    to: '/quality',
    label: 'Ouvrir la qualité',
  },
  {
    tone: 'storage',
    kicker: 'Stockage',
    title: 'Une réserve qui se lit de près',
    text: 'Le remplissage se suit ouvrage par ouvrage. Une réserve basse reste une alerte de démonstration, pas un ordre de manœuvre.',
    to: '/storage',
    label: 'Ouvrir le stockage',
  },
  {
    tone: 'water',
    kicker: 'Lecture croisée',
    title: 'Le volume seul ne suffit pas',
    text: 'La vue intégrée rapproche le stock et la qualité pour estimer une disponibilité, sans autoriser un usage.',
    to: '/integrated',
    label: 'Ouvrir la vue intégrée',
  },
]

const AUDIENCES = [
  { title: 'Analyse de la qualité', text: 'Mesures, conformité, indices et anomalies sur les ressources suivies.', to: '/quality' },
  { title: 'Exploitation des réserves', text: 'Niveaux, bilans, disponibilité et simulation des ouvrages.', to: '/storage' },
  { title: 'Laboratoire', text: 'Prélèvements, échantillons et résultats d’analyses de démonstration.', to: '/quality/samples' },
  { title: 'Pilotage', text: 'Tableau de bord, alertes et scénarios dans une même lecture.', to: '/app' },
]

const STEPS = [
  { icon: Droplets, title: 'Collecte des données', text: 'Mesures, prélèvements, niveaux et volumes entrent dans le même environnement.' },
  { icon: Layers, title: 'Centralisation', text: 'Les informations qualité et stockage sont rassemblées par ressource et par ouvrage.' },
  { icon: ChartLine, title: 'Analyse et traitement', text: 'Conformité, indices, bilans et statistiques rendent les séries lisibles.' },
  { icon: Eye, title: 'Surveillance et anticipation', text: 'Anomalies, alertes et prévisions de démonstration signalent ce qui mérite attention.' },
  { icon: Compass, title: 'Aide à la décision', text: 'La vue intégrée rapproche le volume disponible et les conditions de qualité.' },
]

const INNOVATION = [
  { title: 'Surveillance fondée sur les données', text: 'Les tableaux s’appuient sur le jeu de mesures et de volumes chargé.' },
  { title: 'Analyses prédictives', text: 'Les prévisions affichent leur méthode et restent des estimations de démonstration.' },
  { title: 'Détection des anomalies', text: 'Des règles signalent les écarts. Elles ne remplacent pas une expertise.' },
  { title: 'Visualisation géospatiale', text: 'La carte situe ressources, ouvrages et stations.' },
  { title: 'Aide à la décision', text: 'Les scénarios restent des hypothèses, soumises à une lecture humaine.' },
  { title: 'Surveillance intégrée', text: 'Qualité et stockage se lisent ensemble, sans conclure à un usage autorisé.' },
]

function Mark() {
  return (
    <svg className="home-mark" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#123B5D" />
      <path d="M16 5.5c3.8 4.8 6.6 7.8 6.6 11.4a6.6 6.6 0 1 1-13.2 0C9.4 13.3 12.2 10.3 16 5.5z" fill="#fff" />
      <path d="M9 23.5h14" stroke="#16A6A1" strokeWidth="1.6" strokeLinecap="round" />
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

function EntryLinks({ className = '' }: { className?: string }) {
  return (
    <div className={className}>
      <LanguageSwitch />
      <Link className="home-btn home-btn-ghost" to="/app">Connexion</Link>
      <Link className="home-btn home-btn-primary" to="/app">Accéder à la plateforme</Link>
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
            <span>
              <span className="home-brand-name">SAFWA</span>
              <span className="home-brand-sub">Intelligent Water Management</span>
            </span>
          </a>
          <nav className="home-nav-links" aria-label="Sections">
            {NAV.map((item) => (
              <a key={item.id} href={item.href} className={active === item.id ? 'is-active' : undefined} onClick={() => setActive(item.id)}>
                {item.label}
              </a>
            ))}
          </nav>
          <EntryLinks className="home-nav-actions" />
          <button
            type="button"
            className="home-nav-toggle"
            aria-expanded={open}
            aria-controls="menu-safwa"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            <span className="sr-only">{open ? 'Fermer le menu' : 'Ouvrir le menu'}</span>
          </button>
        </div>
        <div id="menu-safwa" className="home-drawer" hidden={!open}>
          <div className="home-wrap">
            <nav aria-label="Sections">
              {NAV.map((item) => (
                <a key={item.id} href={item.href} className={active === item.id ? 'is-active' : undefined} onClick={() => { setActive(item.id); setOpen(false) }}>
                  {item.label}
                </a>
              ))}
            </nav>
            <EntryLinks className="home-drawer-actions" />
          </div>
        </div>
      </header>

      <main id="contenu">
        <section className="home-hero" id="accueil">
          <div className="home-wrap home-hero-grid">
            <div>
              <p className="home-kicker">Écosystème intelligent de gestion de l'eau</p>
              <h1>Une gestion intelligente de l'eau, pour des ressources mieux maîtrisées.</h1>
              <p className="home-lead">
                SAFWA centralise la surveillance de la qualité de l'eau et la gestion des réserves dans un environnement numérique intelligent, permettant de mieux comprendre les ressources, anticiper les risques et accompagner la prise de décision.
              </p>
              <div className="home-hero-actions">
                <Link className="home-btn home-btn-primary" to="/app">Découvrir la plateforme</Link>
                <a className="home-btn home-btn-ghost" href="#modules">Explorer nos modules</a>
              </div>
              <p className="home-note">Environnement de démonstration. Les indicateurs posés sur le visuel sont illustratifs et ne décrivent pas un ouvrage réel.</p>
            </div>
            <figure className="home-hero-visual">
              <div className="home-hero-frame">
                <img src="/home/hero-reservoir.jpg" alt="Retenue et barrage, photographie illustrative d'un paysage d'eau." width="1280" height="880" fetchPriority="high" />
                <div className="home-console">
                  <p className="home-console-kicker">Lecture illustrative du jeu de démonstration</p>
                  <div className="home-console-grid">
                    <div>
                      <span>Remplissage</span>
                      <strong>55,6 %</strong>
                      <div className="home-fill" aria-hidden="true"><i style={{ width: '55.6%' }} /></div>
                    </div>
                    <div className="home-console-quality">
                      <span>Indice de qualité</span>
                      <strong>78</strong>
                      <svg viewBox="0 0 120 28" aria-hidden="true">
                        <polyline fill="none" stroke="currentColor" strokeWidth="2" points="0,20 16,18 32,19 48,14 64,15 80,10 96,12 120,6" />
                      </svg>
                    </div>
                  </div>
                  <ul>
                    <li><span>Stations</span><strong>29</strong></li>
                    <li><span>Disponible</span><strong>307,9 hm³</strong></li>
                    <li><span>Alertes</span><strong>8</strong></li>
                  </ul>
                </div>
              </div>
              <span className="home-photo-tag">Visuel illustratif</span>
            </figure>
          </div>
        </section>

        <section className="home-scope" aria-label="Périmètre de la démonstration">
          <div className="home-wrap">
            <p>Périmètre du jeu arrêté au 13 décembre 2026</p>
            <ul>
              {SCOPE.map((item) => (
                <li key={item.label}>
                  <Link to={item.to}>
                    <strong>{item.value}</strong>
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="home-section" id="a-propos">
          <div className="home-wrap">
            <p className="home-eyebrow">À propos</p>
            <h2>Une plateforme, une vision intégrée de l'eau.</h2>
            <p className="home-section-intro">
              SAFWA est un écosystème numérique conçu pour centraliser les informations relatives aux ressources en eau, faciliter leur surveillance et améliorer leur gestion à travers des outils d'analyse, de visualisation et d'aide à la décision.
            </p>
            <ul className="home-values">
              {VALUES.map((item) => (
                <li key={item.title}>
                  <item.icon aria-hidden="true" />
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="home-section home-section-paper" id="modules">
          <div className="home-wrap">
            <p className="home-eyebrow">Nos modules</p>
            <h2>Deux dimensions essentielles, un même écosystème.</h2>
            <div className="home-modules">
              <article className="home-module home-module-quality">
                <img src="/home/quality-lab.jpg" alt="Paillasse de laboratoire et capteur, visuel illustratif d'une analyse d'eau." width="1200" height="900" loading="lazy" />
                <div className="home-module-body">
                  <p className="home-module-index">Module 01</p>
                  <h3>Qualité de l'eau</h3>
                  <p>Surveiller, analyser et évaluer la qualité des ressources hydriques grâce à une centralisation des mesures, des analyses de laboratoire et des outils intelligents de détection des anomalies.</p>
                  <div className="home-preview" aria-hidden="true">
                    <p><span>pH</span><b>7,4</b></p>
                    <p><span>Oxygène</span><b>7,8</b></p>
                    <p><span>Indice</span><b>78</b></p>
                  </div>
                  <ul className="home-caps">
                    {QUALITY_CAPS.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                  <Link className="home-btn home-btn-line" to="/quality">Explorer le module</Link>
                </div>
              </article>
              <article className="home-module home-module-storage">
                <img src="/home/storage-dam.jpg" alt="Crête d'un barrage et retenue, visuel illustratif d'une infrastructure de stockage." width="1200" height="900" loading="lazy" />
                <div className="home-module-body">
                  <p className="home-module-index">Module 02</p>
                  <h3>Stockage et réserves</h3>
                  <p>Superviser les infrastructures de stockage, suivre les volumes disponibles, analyser les variations des réserves et anticiper les risques de pénurie.</p>
                  <div className="home-preview" aria-hidden="true">
                    <p><span>Stocké</span><b>631,40 hm³</b></p>
                    <p><span>Capacité</span><b>1 135,51</b></p>
                    <div className="home-fill"><i style={{ width: '55.6%' }} /></div>
                  </div>
                  <ul className="home-caps">
                    {STORAGE_CAPS.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                  <Link className="home-btn home-btn-line" to="/storage">Explorer le module</Link>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section className="home-section" id="fonctionnalites">
          <div className="home-wrap">
            <p className="home-eyebrow">Fonctionnalités</p>
            <h2>Des outils intelligents pour mieux gérer les ressources en eau.</h2>
            <div className="home-feature-grid">
              {FEATURES.map((item) => (
                <Link key={item.title} className="home-feature" to={item.to}>
                  <item.icon aria-hidden="true" />
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                  <span className="home-feature-go">Ouvrir</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="home-section home-section-paper" aria-labelledby="lectures-titre">
          <div className="home-wrap">
            <p className="home-eyebrow">Lectures</p>
            <h2 id="lectures-titre">Trois façons d’entrer dans la démonstration.</h2>
            <div className="home-situations">
              {SITUATIONS.map((item) => (
                <article key={item.title} className={`home-situation home-situation-${item.tone}`}>
                  <p>{item.kicker}</p>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                  <Link to={item.to}>{item.label}</Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="home-section" id="parcours" aria-labelledby="parcours-titre">
          <div className="home-wrap">
            <p className="home-eyebrow">Parcours</p>
            <h2 id="parcours-titre">De la donnée à la décision.</h2>
            <ol className="home-steps">
              {STEPS.map((item, index) => (
                <li key={item.title}>
                  <span className="home-step-index">{String(index + 1).padStart(2, '0')}</span>
                  <item.icon aria-hidden="true" />
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="home-section home-section-paper" aria-labelledby="publics-titre">
          <div className="home-wrap">
            <p className="home-eyebrow">Usages</p>
            <h2 id="publics-titre">Chaque métier ouvre sa propre lecture.</h2>
            <ul className="home-audiences">
              {AUDIENCES.map((item) => (
                <li key={item.title}>
                  <Link to={item.to}>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="home-section" id="integration" aria-labelledby="integration-titre">
          <div className="home-wrap">
            <p className="home-eyebrow">Gestion intégrée</p>
            <h2 id="integration-titre">La quantité ne suffit pas. La qualité compte aussi.</h2>
            <p className="home-section-intro">
              SAFWA rapproche les informations relatives aux volumes stockés et à la qualité des ressources pour offrir une vision plus complète de leur disponibilité et de leurs conditions d'utilisation.
            </p>
            <div className="home-diagram" role="img" aria-label="Ressources en eau, puis surveillance du stockage et surveillance de la qualité en parallèle, puis analyse croisée, évaluation de la disponibilité et aide à la décision.">
              <div className="home-node">Ressources en eau</div>
              <div className="home-stem" aria-hidden="true" />
              <div className="home-bracket" aria-hidden="true" />
              <div className="home-node-row">
                <div className="home-node home-node-storage">Surveillance du stockage<small>Volumes, niveaux, bilans</small></div>
                <div className="home-node home-node-quality">Surveillance de la qualité<small>Mesures, indices, écarts</small></div>
              </div>
              <div className="home-bracket is-join" aria-hidden="true" />
              <div className="home-stem" aria-hidden="true" />
              <div className="home-node">Analyse croisée</div>
              <div className="home-stem" aria-hidden="true" />
              <div className="home-node">Évaluation de la disponibilité</div>
              <div className="home-stem" aria-hidden="true" />
              <div className="home-node">Aide à la décision</div>
            </div>
          </div>
        </section>

        <section className="home-section home-section-paper" id="innovation" aria-labelledby="innovation-titre">
          <div className="home-wrap home-split">
            <div>
              <p className="home-eyebrow">Orientation</p>
              <h2 id="innovation-titre">Vers une gestion de l'eau plus intelligente.</h2>
              <p className="home-section-intro">
                Ces orientations sont présentes dans l'environnement de démonstration. Les prévisions, l'assistant et les mesures capteur sont simulés.
              </p>
              <ul className="home-points">
                {INNOVATION.map((item) => (
                  <li key={item.title}>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </li>
                ))}
              </ul>
            </div>
            <figure className="home-aside-photo">
              <img src="/home/innovation-aerial.jpg" alt="Vue aérienne d'une retenue et de son rivage, visuel illustratif." width="1280" height="880" loading="lazy" />
              <figcaption>Visuel illustratif. Aucun site réel n'est représenté.</figcaption>
            </figure>
          </div>
        </section>

        <section className="home-section home-section-aqua" aria-labelledby="acces-titre">
          <div className="home-wrap home-cta">
            <div>
              <h2 id="acces-titre">Découvrez une nouvelle approche de la gestion des ressources en eau.</h2>
              <p className="home-section-intro">Explorez SAFWA et découvrez un environnement numérique conçu pour mieux surveiller, comprendre et gérer les ressources hydriques.</p>
            </div>
            <Link className="home-btn home-btn-primary" to="/app">Accéder à SAFWA</Link>
          </div>
        </section>
      </main>

      <footer className="home-footer" id="contact">
        <div className="home-wrap home-footer-grid">
          <div className="home-footer-brand">
            <a className="home-brand" href="#accueil">
              <Mark />
              <span>
                <span className="home-brand-name">SAFWA</span>
                <span className="home-brand-sub">Intelligent Water Management</span>
              </span>
            </a>
            <p>Écosystème numérique de démonstration pour la qualité de l'eau et le stockage des réserves.</p>
          </div>
          <div>
            <h2>Navigation</h2>
            <ul>
              {NAV.map((item) => (
                <li key={item.id}><a href={item.href}>{item.label}</a></li>
              ))}
            </ul>
          </div>
          <div>
            <h2>Modules</h2>
            <ul>
              <li><Link to="/quality">Qualité de l'eau</Link></li>
              <li><Link to="/storage">Stockage et réserves</Link></li>
              <li><Link to="/app">Plateforme</Link></li>
            </ul>
          </div>
          <div>
            <h2>Contact</h2>
            <p>Aucun téléphone ni réseau social n'est publié pour cette démonstration. L'accès se fait par la plateforme.</p>
          </div>
        </div>
        <div className="home-wrap">
          <p className="home-legal">© 2026 SAFWA — Tous droits réservés.</p>
        </div>
      </footer>
    </div>
  )
}
