export type HomeLang = 'en' | 'fr' | 'ar'

export type ModuleCopy = {
  verb: string
  title: string
  summary: string
  points: string[]
  imageAlt: string
  note: string
}

export type HomeCopy = {
  pageTitle: string
  metaDescription: string
  langLabel: string
  skip: string
  openMenu: string
  closeMenu: string
  login: string
  enter: string
  kicker: string
  heroTitle: string
  heroLead: string
  discover: string
  ourModules: string
  heroAlt: string
  visionEyebrow: string
  visionTitle: string
  visionIntro: string
  pillars: { title: string; text: string }[]
  cycleEyebrow: string
  cycleTitle: string
  cycleIntro: string
  modulesEyebrow: string
  modulesTitle: string
  modulesIntro: string
  modulesMenu: string
  available: string
  upcoming: string
  consult: string
  collapse: string
  openModule: string
  seeSheet: string
  techEyebrow: string
  techTitle: string
  techIntro: string
  tech: { title: string; text: string }[]
  ctaTitle: string
  ctaButton: string
  footerTag: string
  footerNav: string
  qualityLink: string
  storageLink: string
  platformLink: string
  legal: string
  copyright: string
  nav: {
    accueil: string
    ecosysteme: string
    modules: string
    fonctionnalites: string
    contact: string
  }
  modules: Record<`module-${'01' | '02' | '03' | '04' | '05' | '06' | '07' | '08' | '09' | '10'}`, ModuleCopy>
}

const plannedEn = 'Envisaged functions. No management interface is open.'
const plannedFr = 'Fonctions envisagées. Aucune interface de gestion n’est ouverte.'
const plannedAr = 'وظائف متوخاة. لا توجد واجهة تسيير مفتوحة.'

const en: HomeCopy = {
  pageTitle: 'SAFWA — Intelligent water management',
  metaDescription: 'SAFWA, a platform for managing, monitoring and analysing water resources, from collection to consumption.',
  langLabel: 'Interface language',
  skip: 'Skip to content',
  openMenu: 'Open the menu',
  closeMenu: 'Close the menu',
  login: 'Sign in',
  enter: 'Enter the platform',
  kicker: 'SAFWA — Smart water management',
  heroTitle: 'An integrated view of water resources.',
  heroLead: 'A platform for managing, monitoring and analysing water resources, from collection through distribution and consumption.',
  discover: 'Safwa project',
  ourModules: 'the modules',
  heroAlt: 'Photograph of a concrete dam, a reservoir and a treatment plant beside open water.',
  visionEyebrow: 'Vision',
  visionTitle: 'Intelligent, integrated water management.',
  visionIntro: 'SAFWA connects observation of resources, anticipation of availability and orchestration of service, from rainfall forecasting to final consumption.',
  pillars: [
    { title: 'Observe and understand.', text: 'Surface water, groundwater, structures and quality read in the same frame.' },
    { title: 'Anticipate and optimise.', text: 'Inflows, reserves, demand and uses prepared before the decision.' },
    { title: 'Orchestrate and decide.', text: 'Mobilisation, treatment, distribution and governance in a single chain.' },
  ],
  cycleEyebrow: 'Cycle',
  cycleTitle: 'Ten actions, one cycle.',
  cycleIntro: 'Choose an action to read its role. The detailed profile stays in the module grid.',
  modulesEyebrow: 'Modules',
  modulesTitle: 'The SAFWA modules',
  modulesIntro: 'A set of complementary modules covering the water-resource cycle, from observation to decision-making.',
  modulesMenu: 'The ten modules',
  available: 'Available',
  upcoming: 'Forthcoming',
  consult: 'View',
  collapse: 'Hide',
  openModule: 'Open the module',
  seeSheet: 'View the profile',
  techEyebrow: 'Infrastructure',
  techTitle: 'The technologies that connect the chain.',
  techIntro: 'A shared base carries the ten modules, without turning them into ten separate products.',
  tech: [
    { title: 'Artificial intelligence', text: 'Prediction, anomaly detection and optimisation.' },
    { title: 'Data science', text: 'Integration and reading of water data in one frame.' },
    { title: 'Internet of things', text: 'Acquisition of measurements on resources, structures and networks.' },
    { title: 'Geographic information systems', text: 'Mapping and spatial analysis of resources.' },
    { title: 'Predictive analysis', text: 'Forecasts of inflows, reserves and demand.' },
    { title: 'Decision support', text: 'Scenarios and governance, without replacing human judgment.' },
  ],
  ctaTitle: 'Let us build the intelligent future of water together.',
  ctaButton: 'Enter SAFWA',
  footerTag: 'From rainfall to the consumer.',
  footerNav: 'Footer',
  qualityLink: 'Water quality',
  storageLink: 'Storage and reserves',
  platformLink: 'Platform',
  legal: 'No telephone number or social network is published. Access is through the platform.',
  copyright: '© 2026 SAFWA',
  nav: {
    accueil: 'Home',
    ecosysteme: 'Ecosystem',
    modules: 'Our modules',
    fonctionnalites: 'Functions',
    contact: 'Contact',
  },
  modules: {
    'module-01': {
      verb: 'Forecast',
      title: 'Meteorological and hydrological forecasting',
      summary: 'Forecasting of rainfall, inflows and episodes of drought or flood.',
      points: ['Rainfall forecasting and climate analysis', 'Runoff, infiltration and water inflows', 'Anticipation of droughts and floods'],
      imageAlt: 'Illustration of a watershed, a radar and an antenna for hydrological forecasting.',
      note: plannedEn,
    },
    'module-02': {
      verb: 'Observe',
      title: 'Monitoring and mapping of water resources',
      summary: 'Monitoring of surface water and groundwater, with mapping and satellite data.',
      points: ['Surface water: rivers, wadis, dams, lakes and reservoirs', 'Groundwater: water tables and aquifers', 'GIS mapping and satellite data'],
      imageAlt: 'Illustration of a river, a reservoir, an aquifer and a mapping table.',
      note: plannedEn,
    },
    'module-03': {
      verb: 'Assess',
      title: 'Assessment and management of water reserves',
      summary: 'Volumes, levels and change in reserves, in the Storage and reserves module.',
      points: ['Monitoring of water reserves', 'Level surveillance', 'Analysis of stock trends', 'Forecasting and optimisation'],
      imageAlt: 'Illustration of a dam, a reservoir and its conveyance pipes.',
      note: 'Module open in the demonstration, with fictional data.',
    },
    'module-04': {
      verb: 'Mobilise',
      title: 'Mobilisation and use of water resources',
      summary: 'Abstractions, transfers and allocation according to needs and availability.',
      points: ['Intakes, boreholes, pumping and abstractions', 'Transfers between basins', 'Allocation according to needs and availability'],
      imageAlt: 'Illustration of boreholes, pumps and transfer pipes between basins.',
      note: plannedEn,
    },
    'module-05': {
      verb: 'Control',
      title: 'Monitoring and control of water quality',
      summary: 'Parameters, anomalies and alerts, in the Water quality module.',
      points: ['Parameter monitoring', 'Analysis of measurements', 'Anomaly detection', 'Alerts and visualisation'],
      imageAlt: 'Illustration of a monitoring station, with basins, sensors and supervision.',
      note: 'Module open in the demonstration. The fictional assessment does not conclude that water is potable.',
    },
    'module-06': {
      verb: 'Treat',
      title: 'Water treatment and potabilisation',
      summary: 'Treatment plants, filtration, disinfection and the fate of wastewater.',
      points: ['Treatment and purification plants', 'Filtration and disinfection', 'Wastewater and reuse'],
      imageAlt: 'Illustration of a treatment plant, with clarifiers, filters and disinfection.',
      note: 'Envisaged functions. No treatment process is simulated here.',
    },
    'module-07': {
      verb: 'Distribute',
      title: 'Intelligent distribution management',
      summary: 'Networks, pressure, leaks and continuity of service to the user.',
      points: ['Networks, reservoirs and pressure', 'Detection of leaks and losses', 'Continuity of service'],
      imageAlt: 'Illustration of an elevated tank and an underground distribution network.',
      note: plannedEn,
    },
    'module-08': {
      verb: 'Consume',
      title: 'Consumption monitoring and demand management',
      summary: 'Domestic, agricultural, industrial and tourism uses, and demand forecasting.',
      points: ['Domestic, agricultural, industrial and tourism uses', 'Detection of abnormal consumption', 'Demand forecasting'],
      imageAlt: 'Illustration of a home, an irrigated plot, a factory and a building connected to a network.',
      note: plannedEn,
    },
    'module-09': {
      verb: 'Optimise',
      title: 'Optimisation of uses and resource recovery',
      summary: 'Irrigation, reuse of treated water and efficiency of uses.',
      points: ['Irrigation and agricultural and industrial demand', 'Reuse of treated wastewater', 'Alternative resources and water efficiency'],
      imageAlt: 'Illustration of a reuse loop and localised irrigation.',
      note: plannedEn,
    },
    'module-10': {
      verb: 'Decide',
      title: 'Artificial intelligence, digital twins and decision support',
      summary: 'Modelling, scenarios and support for governance, without replacing judgment.',
      points: ['Modelling and simulation of water systems', 'Scenarios, dashboards and alerts', 'Support for water governance'],
      imageAlt: 'Illustration of a watershed model linked to a supervision wall.',
      note: plannedEn,
    },
  },
}

const fr: HomeCopy = {
  pageTitle: 'SAFWA — Gestion intelligente de l’eau',
  metaDescription: 'SAFWA, plateforme de gestion, de surveillance et d’analyse des ressources hydriques, de la collecte à la consommation.',
  langLabel: 'Langue de l’interface',
  skip: 'Aller au contenu',
  openMenu: 'Ouvrir le menu',
  closeMenu: 'Fermer le menu',
  login: 'Connexion',
  enter: 'Accéder à la plateforme',
  kicker: 'SAFWA — Smart water management',
  heroTitle: 'Une vision intégrée des ressources en eau.',
  heroLead: 'Une plateforme de gestion, de surveillance et d’analyse des ressources hydriques, de leur collecte à leur distribution et leur consommation.',
  discover: 'Projet SAFWA',
  ourModules: 'Les modules',
  heroAlt: 'Photographie d’un barrage, d’une retenue et d’une station de traitement au bord de l’eau.',
  visionEyebrow: 'Vision',
  visionTitle: 'Une gestion intelligente et intégrée de l’eau.',
  visionIntro: 'SAFWA relie l’observation des ressources, l’anticipation des disponibilités et l’orchestration du service, depuis la prévision des précipitations jusqu’à la consommation finale.',
  pillars: [
    { title: 'Observer et comprendre.', text: 'Eaux de surface, nappes, ouvrages et qualité lus dans le même cadre.' },
    { title: 'Anticiper et optimiser.', text: 'Apports, réserves, demande et usages préparés avant la décision.' },
    { title: 'Orchestrer et décider.', text: 'Mobilisation, traitement, distribution et gouvernance dans une seule chaîne.' },
  ],
  cycleEyebrow: 'Cycle',
  cycleTitle: 'Dix actions, un même cycle.',
  cycleIntro: 'Choisissez une action pour lire son rôle. La fiche détaillée reste dans la grille des modules.',
  modulesEyebrow: 'Modules',
  modulesTitle: 'Les modules de SAFWA',
  modulesIntro: 'Un ensemble de modules complémentaires couvrant le cycle de gestion des ressources en eau, de l’observation à la prise de décision.',
  modulesMenu: 'Les dix modules',
  available: 'Disponible',
  upcoming: 'À venir',
  consult: 'Consulter',
  collapse: 'Réduire',
  openModule: 'Accéder au module',
  seeSheet: 'Voir la fiche',
  techEyebrow: 'Infrastructure',
  techTitle: 'Les technologies qui relient la chaîne.',
  techIntro: 'Une base commune porte les dix modules, sans en faire dix produits séparés.',
  tech: [
    { title: 'Intelligence artificielle', text: 'Prédiction, détection des anomalies et optimisation.' },
    { title: 'Science des données', text: 'Intégration et lecture des données hydriques dans un même cadre.' },
    { title: 'Internet des objets', text: 'Acquisition des mesures sur les ressources, les ouvrages et les réseaux.' },
    { title: 'Systèmes d’information géographique', text: 'Cartographie et analyse spatiale des ressources.' },
    { title: 'Analyse prédictive', text: 'Prévisions des apports, des réserves et de la demande.' },
    { title: 'Aide à la décision', text: 'Scénarios et gouvernance, sans remplacer l’arbitrage humain.' },
  ],
  ctaTitle: 'Construisons ensemble l’avenir intelligent de l’eau.',
  ctaButton: 'Accéder à SAFWA',
  footerTag: 'De la pluie au consommateur.',
  footerNav: 'Pied de page',
  qualityLink: 'Qualité de l’eau',
  storageLink: 'Stockage et réserves',
  platformLink: 'Plateforme',
  legal: 'Aucun téléphone ni réseau social n’est publié. L’accès se fait par la plateforme.',
  copyright: '© 2026 SAFWA',
  nav: {
    accueil: 'Accueil',
    ecosysteme: 'Écosystème',
    modules: 'Nos modules',
    fonctionnalites: 'Fonctionnalités',
    contact: 'Contact',
  },
  modules: {
    'module-01': {
      verb: 'Prévoir',
      title: 'Prévision météorologique et hydrologique',
      summary: 'Prévision des précipitations, des apports et des épisodes de sécheresse ou d’inondation.',
      points: ['Prévision des précipitations et analyse climatique', 'Ruissellement, infiltrations et apports hydriques', 'Anticipation des sécheresses et des inondations'],
      imageAlt: 'Illustration d’un bassin versant, d’un radar et d’une antenne pour la prévision hydrologique.',
      note: plannedFr,
    },
    'module-02': {
      verb: 'Observer',
      title: 'Surveillance et cartographie des ressources en eau',
      summary: 'Suivi des eaux de surface et souterraines, avec cartographie et données satellitaires.',
      points: ['Eaux de surface : rivières, oueds, barrages, lacs et retenues', 'Eaux souterraines : nappes phréatiques et aquifères', 'Cartographie SIG et données satellitaires'],
      imageAlt: 'Illustration d’une rivière, d’une retenue, d’une nappe et d’une table cartographique.',
      note: plannedFr,
    },
    'module-03': {
      verb: 'Évaluer',
      title: 'Évaluation et gestion des réserves hydriques',
      summary: 'Volumes, niveaux et évolution des réserves, dans le module Stockage et réserves.',
      points: ['Suivi des réserves hydriques', 'Surveillance des niveaux', 'Analyse de l’évolution des stocks', 'Prévision et optimisation'],
      imageAlt: 'Illustration d’un barrage, d’une retenue et de ses conduites de mobilisation.',
      note: 'Module ouvert dans la démonstration, avec des données fictives.',
    },
    'module-04': {
      verb: 'Mobiliser',
      title: 'Mobilisation et exploitation des ressources en eau',
      summary: 'Captages, transferts et allocation selon les besoins et les disponibilités.',
      points: ['Captages, forages, pompages et prélèvements', 'Transferts entre bassins', 'Allocation selon les besoins et les disponibilités'],
      imageAlt: 'Illustration de forages, de pompes et de conduites de transfert entre bassins.',
      note: plannedFr,
    },
    'module-05': {
      verb: 'Contrôler',
      title: 'Surveillance et contrôle de la qualité de l’eau',
      summary: 'Paramètres, anomalies et alertes, dans le module Qualité de l’eau.',
      points: ['Surveillance des paramètres', 'Analyse des mesures', 'Détection des anomalies', 'Alertes et visualisation'],
      imageAlt: 'Illustration d’une station de surveillance, avec bassins, capteurs et supervision.',
      note: 'Module ouvert dans la démonstration. L’évaluation fictive ne conclut pas à la potabilité.',
    },
    'module-06': {
      verb: 'Traiter',
      title: 'Traitement et potabilisation de l’eau',
      summary: 'Stations de traitement, filtration, désinfection et devenir des eaux usées.',
      points: ['Stations de traitement et d’épuration', 'Filtration et désinfection', 'Eaux usées et réutilisation'],
      imageAlt: 'Illustration d’une station de traitement, avec décanteurs, filtres et désinfection.',
      note: 'Fonctions envisagées. Aucun procédé de traitement n’est simulé ici.',
    },
    'module-07': {
      verb: 'Distribuer',
      title: 'Gestion intelligente de la distribution',
      summary: 'Réseaux, pression, fuites et continuité du service jusqu’à l’usager.',
      points: ['Réseaux, réservoirs et pression', 'Détection des fuites et des pertes', 'Continuité du service'],
      imageAlt: 'Illustration d’un réservoir surélevé et d’un réseau de distribution enterré.',
      note: plannedFr,
    },
    'module-08': {
      verb: 'Consommer',
      title: 'Suivi de la consommation et gestion de la demande',
      summary: 'Usages domestiques, agricoles, industriels et touristiques, et prévision de la demande.',
      points: ['Usages domestiques, agricoles, industriels et touristiques', 'Détection des consommations anormales', 'Prévision de la demande'],
      imageAlt: 'Illustration d’une habitation, d’une parcelle irriguée, d’une usine et d’un établissement, reliés à un réseau.',
      note: plannedFr,
    },
    'module-09': {
      verb: 'Optimiser',
      title: 'Optimisation des usages et valorisation des ressources',
      summary: 'Irrigation, réutilisation des eaux traitées et efficience des usages.',
      points: ['Irrigation et demande agricole et industrielle', 'Réutilisation des eaux usées traitées', 'Ressources alternatives et efficience hydrique'],
      imageAlt: 'Illustration d’une boucle de réutilisation et d’une irrigation localisée.',
      note: plannedFr,
    },
    'module-10': {
      verb: 'Décider',
      title: 'Intelligence artificielle, jumeaux numériques et aide à la décision',
      summary: 'Modélisation, scénarios et aide à la gouvernance, sans remplacer l’arbitrage.',
      points: ['Modélisation et simulation des systèmes hydriques', 'Scénarios, tableaux de bord et alertes', 'Aide à la gouvernance de l’eau'],
      imageAlt: 'Illustration d’une maquette de bassin versant reliée à un mur de supervision.',
      note: plannedFr,
    },
  },
}

const ar: HomeCopy = {
  pageTitle: 'SAFWA — التدبير الذكي للمياه',
  metaDescription: 'SAFWA، منصة لتدبير موارد المياه ومراقبتها وتحليلها، من التجميع إلى الاستهلاك.',
  langLabel: 'لغة الواجهة',
  skip: 'الانتقال إلى المحتوى',
  openMenu: 'فتح القائمة',
  closeMenu: 'إغلاق القائمة',
  login: 'دخول',
  enter: 'الدخول إلى المنصة',
  kicker: 'SAFWA — Smart water management',
  heroTitle: 'رؤية متكاملة لموارد المياه.',
  heroLead: 'منصة لتدبير موارد المياه ومراقبتها وتحليلها، من التجميع إلى التوزيع والاستهلاك.',
  discover: 'مشروع SAFWA',
  ourModules: 'الوحدات',
  heroAlt: 'صورة لسد وحقينة ومحطة معالجة على ضفة المياه.',
  visionEyebrow: 'الرؤية',
  visionTitle: 'تدبير ذكي ومتكامل للمياه.',
  visionIntro: 'تربط SAFWA بين ملاحظة الموارد، واستباق التوفر، وتنسيق الخدمة، من توقع التساقطات إلى الاستهلاك النهائي.',
  pillars: [
    { title: 'لاحظ وافهم.', text: 'المياه السطحية، والفرشات، والمنشآت، والجودة في إطار واحد.' },
    { title: 'استبق وحسّن.', text: 'الواردات، والمخزون، والطلب، والاستعمالات تُهيأ قبل القرار.' },
    { title: 'نسّق وقرّر.', text: 'التعبئة، والمعالجة، والتوزيع، والحكامة في سلسلة واحدة.' },
  ],
  cycleEyebrow: 'الدورة',
  cycleTitle: 'عشر عمليات، دورة واحدة.',
  cycleIntro: 'اختر عملية لقراءة دورها. البطاقة المفصلة تبقى في شبكة الوحدات.',
  modulesEyebrow: 'الوحدات',
  modulesTitle: 'وحدات SAFWA',
  modulesIntro: 'مجموعة من الوحدات المتكاملة تغطي دورة تدبير موارد المياه، من الملاحظة إلى اتخاذ القرار.',
  modulesMenu: 'الوحدات العشر',
  available: 'متاح',
  upcoming: 'قادم',
  consult: 'عرض',
  collapse: 'إخفاء',
  openModule: 'الدخول إلى الوحدة',
  seeSheet: 'عرض البطاقة',
  techEyebrow: 'البنية',
  techTitle: 'التقنيات التي تربط السلسلة.',
  techIntro: 'قاعدة مشتركة تحمل الوحدات العشر، دون أن تجعل منها عشرة منتجات منفصلة.',
  tech: [
    { title: 'الذكاء الاصطناعي', text: 'التوقع، وكشف الاختلالات، والتحسين.' },
    { title: 'علم البيانات', text: 'دمج بيانات المياه وقراءتها في إطار واحد.' },
    { title: 'إنترنت الأشياء', text: 'التقاط القياسات على الموارد والمنشآت والشبكات.' },
    { title: 'نظم المعلومات الجغرافية', text: 'الخرائط والتحليل المجالي للموارد.' },
    { title: 'التحليل التوقعي', text: 'توقعات الواردات والمخزون والطلب.' },
    { title: 'دعم القرار', text: 'سيناريوهات وحكامة، دون أن تحل محل التقدير البشري.' },
  ],
  ctaTitle: 'لنبنِ معاً المستقبل الذكي للمياه.',
  ctaButton: 'الدخول إلى SAFWA',
  footerTag: 'من المطر إلى المستهلك.',
  footerNav: 'تذييل الصفحة',
  qualityLink: 'جودة المياه',
  storageLink: 'التخزين والمخزون',
  platformLink: 'المنصة',
  legal: 'لا يُنشر رقم هاتف ولا شبكة اجتماعية. الدخول يتم عبر المنصة.',
  copyright: '© 2026 SAFWA',
  nav: {
    accueil: 'الرئيسية',
    ecosysteme: 'المنظومة',
    modules: 'وحداتنا',
    fonctionnalites: 'الوظائف',
    contact: 'اتصال',
  },
  modules: {
    'module-01': {
      verb: 'توقّع',
      title: 'التنبؤ الجوي والهيدرولوجي',
      summary: 'توقع التساقطات والواردات وحالات الجفاف أو الفيضان.',
      points: ['توقع التساقطات والتحليل المناخي', 'الجريان والتسرب والواردات المائية', 'استباق الجفاف والفيضانات'],
      imageAlt: 'رسم لحوض مائي ورادار وهوائي للتنبؤ الهيدرولوجي.',
      note: plannedAr,
    },
    'module-02': {
      verb: 'راقب',
      title: 'مراقبة موارد المياه ورسم خرائطها',
      summary: 'تتبع المياه السطحية والجوفية، مع الخرائط والبيانات الفضائية.',
      points: ['المياه السطحية: الأنهار والأودية والسدود والبحيرات والحقينات', 'المياه الجوفية: الفرشات والطبقات المائية', 'خرائط نظم المعلومات الجغرافية والبيانات الفضائية'],
      imageAlt: 'رسم لنهر وحقينة وفرشة مائية وطاولة خرائط.',
      note: plannedAr,
    },
    'module-03': {
      verb: 'قيّم',
      title: 'تقييم المخزون المائي وتدبيره',
      summary: 'الأحجام والمستويات وتطور المخزون، في وحدة التخزين والمخزون.',
      points: ['تتبع المخزون المائي', 'مراقبة المستويات', 'تحليل تطور المخزون', 'التوقع والتحسين'],
      imageAlt: 'رسم لسد وحقينة وقنوات التعبئة.',
      note: 'الوحدة مفتوحة في العرض التجريبي، ببيانات وهمية.',
    },
    'module-04': {
      verb: 'عبّئ',
      title: 'تعبئة موارد المياه واستغلالها',
      summary: 'الجلب والتحويلات والتخصيص حسب الحاجيات والتوفر.',
      points: ['المآخذ والأثقاب والضخ والجلب', 'التحويلات بين الأحواض', 'التخصيص حسب الحاجيات والتوفر'],
      imageAlt: 'رسم لأثقاب ومضخات وقنوات تحويل بين الأحواض.',
      note: plannedAr,
    },
    'module-05': {
      verb: 'افحص',
      title: 'مراقبة جودة المياه وضبطها',
      summary: 'المعايير والاختلالات والإنذارات، في وحدة جودة المياه.',
      points: ['مراقبة المعايير', 'تحليل القياسات', 'كشف الاختلالات', 'الإنذارات والعرض'],
      imageAlt: 'رسم لمحطة مراقبة، بأحواض وحساسات وإشراف.',
      note: 'الوحدة مفتوحة في العرض التجريبي. التقييم الوهمي لا يخلص إلى صلاحية الماء للشرب.',
    },
    'module-06': {
      verb: 'عالج',
      title: 'معالجة المياه وجعلها صالحة للشرب',
      summary: 'محطات المعالجة، والترشيح، والتطهير، ومصير المياه العادمة.',
      points: ['محطات المعالجة والتطهير', 'الترشيح والتطهير', 'المياه العادمة وإعادة الاستعمال'],
      imageAlt: 'رسم لمحطة معالجة، بأحواض ترسيب ومرشحات وتطهير.',
      note: 'وظائف متوخاة. لا يُحاكى هنا أي مسار معالجة.',
    },
    'module-07': {
      verb: 'وزّع',
      title: 'التدبير الذكي للتوزيع',
      summary: 'الشبكات، والضغط، والتسربات، واستمرارية الخدمة حتى المستعمل.',
      points: ['الشبكات والخزانات والضغط', 'كشف التسربات والضياع', 'استمرارية الخدمة'],
      imageAlt: 'رسم لخزان مرتفع وشبكة توزيع مطمورة.',
      note: plannedAr,
    },
    'module-08': {
      verb: 'استهلك',
      title: 'تتبع الاستهلاك وتدبير الطلب',
      summary: 'الاستعمالات المنزلية والفلاحية والصناعية والسياحية، وتوقع الطلب.',
      points: ['الاستعمالات المنزلية والفلاحية والصناعية والسياحية', 'كشف الاستهلاك غير العادي', 'توقع الطلب'],
      imageAlt: 'رسم لمسكن وقطعة مسقية ومصنع ومؤسسة موصولة بشبكة.',
      note: plannedAr,
    },
    'module-09': {
      verb: 'حسّن',
      title: 'تحسين الاستعمالات وتثمين الموارد',
      summary: 'السقي، وإعادة استعمال المياه المعالجة، ونجاعة الاستعمالات.',
      points: ['السقي والطلب الفلاحي والصناعي', 'إعادة استعمال المياه العادمة المعالجة', 'موارد بديلة والنجاعة المائية'],
      imageAlt: 'رسم لحلقة إعادة استعمال وسقي موضعي.',
      note: plannedAr,
    },
    'module-10': {
      verb: 'قرّر',
      title: 'الذكاء الاصطناعي والتوائم الرقمية ودعم القرار',
      summary: 'النمذجة والسيناريوهات ودعم الحكامة، دون أن تحل محل التقدير.',
      points: ['نمذجة الأنظمة المائية ومحاكاتها', 'سيناريوهات ولوحات وإنذارات', 'دعم حكامة المياه'],
      imageAlt: 'رسم لنموذج حوض مائي موصول بجدار إشراف.',
      note: plannedAr,
    },
  },
}

export const HOME_COPY: Record<HomeLang, HomeCopy> = { en, fr, ar }

export function readHomeLang(): HomeLang {
  if (typeof localStorage === 'undefined') return 'en'
  const saved = localStorage.getItem('safwa-lang')
  if (saved === 'en' || saved === 'fr' || saved === 'ar') return saved
  return 'en'
}
