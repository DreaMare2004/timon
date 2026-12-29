// src/catalog/21st.json
var st_default = {
  slug: "21st",
  name: "21st",
  publisher: "21st",
  category: "design",
  tagline: {
    en: "UI components, themes and design drafts",
    fr: "Composants d’interface, thèmes et maquettes"
  },
  description: {
    en: "Lets your agents search 21st for components, themes, templates and icons, show you options to pick from, create canvases or drafts shared by link, check interface files against design rules, and publish on your account. Some code and creations use paid credits.",
    fr: "Vos agents cherchent sur 21st composants, thèmes, modèles et icônes, vous proposent des options, créent des toiles ou maquettes partagées par lien, vérifient des fichiers d’interface selon des règles de design et publient sur votre compte. Certains usages consomment des crédits payants."
  },
  examples: {
    en: [
      "Find a pricing table component for a dark interface",
      "Show me three hero sections to choose from",
      "Check this page against the design rules"
    ],
    fr: [
      "Trouve un tableau de tarifs pour une interface sombre",
      "Propose-moi trois bandeaux d’accueil au choix",
      "Vérifie cette page selon les règles de design"
    ]
  },
  mcp: {
    url: "https://21st.dev/api/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://21st.dev",
    privacy: "https://21st.dev/privacy",
    terms: "https://21st.dev/terms"
  },
  registry: {
    name: "dev.21st/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "21",
    color: "#0033FF",
    logo: {
      viewBox: "0 0 400 400",
      paths: [
        { d: "M358.333 0C381.345 0 400 18.6548 400 41.6667V295.833C400 298.135 398.134 300 395.833 300H270.833C268.532 300 266.667 301.865 266.667 304.167V395.833C266.667 398.134 264.801 400 262.5 400H41.6667C18.6548 400 0 381.345 0 358.333V304.72C0 301.793 1.54269 299.081 4.05273 297.575L153.76 207.747C157.159 205.708 156.02 200.679 152.376 200.065L151.628 200H4.16667C1.86548 200 6.71103e-08 198.135 0 195.833V104.167C1.07376e-06 101.865 1.86548 100 4.16667 100H162.5C164.801 100 166.667 98.1345 166.667 95.8333V4.16667C166.667 1.86548 168.532 1.00666e-07 170.833 0H358.333ZM170.833 100C168.532 100 166.667 101.865 166.667 104.167V295.833C166.667 298.135 168.532 300 170.833 300H262.5C264.801 300 266.667 298.135 266.667 295.833V104.167C266.667 101.865 264.801 100 262.5 100H170.833Z" }
      ],
      source: "https://21st.dev/logo-icon.svg"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/2chat.json
var chat_default = {
  slug: "2chat",
  name: "2Chat",
  publisher: "2Chat",
  category: "marketing",
  tagline: {
    en: "WhatsApp, SMS, contacts and call history",
    fr: "WhatsApp, SMS, contacts et historique d’appels"
  },
  description: {
    en: "Lets your agents send WhatsApp messages and SMS from your 2Chat numbers, read conversations and groups, post WhatsApp statuses and look up calls. They can also create and delete contacts and message templates. Sending and other actions can use your 2Chat credits.",
    fr: "Vos agents envoient des messages WhatsApp et des SMS depuis vos numéros 2Chat, lisent les conversations et les groupes, publient des statuts WhatsApp et consultent les appels. Ils peuvent aussi créer et supprimer des contacts et des modèles de message. Les envois et d’autres actions peuvent consommer vos crédits 2Chat."
  },
  examples: {
    en: [
      "What did this customer write to us on WhatsApp this week?",
      "Send a WhatsApp message saying the order is ready for pickup",
      "List the calls I missed yesterday"
    ],
    fr: [
      "Qu’est-ce que ce client nous a écrit sur WhatsApp cette semaine ?",
      "Envoie un message WhatsApp pour dire que la commande est prête",
      "Liste les appels que j’ai manqués hier"
    ]
  },
  mcp: {
    url: "https://mcp.2chat.io/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://2chat.co",
    privacy: "https://2chat.co/legal/privacy-policy",
    terms: "https://2chat.co/legal/terms-of-service"
  },
  registry: {
    name: "io.2chat/whatsapp",
    proof: "domain"
  },
  icon: {
    monogram: "2C",
    color: "#2244FF",
    logo: {
      viewBox: "-8.17 0 160 160",
      paths: [
        {
          d: "M135.383 104.616V160H0L0 111.802C0 78.568 43.077 64.616 43.077 64.616V104.616H135.383Z"
        },
        {
          d: "M0 55.384V0H89.23C129.229 0 143.654 29.312 132.107 55.06C120.56 80.808 92.307 95.384 92.307 95.384V55.384H0Z"
        }
      ],
      source: "https://app.2chat.io/static/logo.svg"
    }
  },
  palette: [
    "#2244FF",
    "#5E00FF",
    "#8FA6FF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; a real dynamic client registration with a local redirect was accepted (201)"
  }
};

// src/catalog/adobe-analytics.json
var adobe_analytics_default = {
  slug: "adobe-analytics",
  name: "Adobe Analytics",
  publisher: "Adobe",
  category: "data",
  tagline: {
    en: "Reports, segments and metrics of your site",
    fr: "Rapports, segments et métriques de vos sites"
  },
  description: {
    en: "Lets your agents run Adobe Analytics reports and explore dimensions, metrics and segments. With full MCP access, they can also create and update segments, calculated metrics, date ranges and projects. An admin must grant access.",
    fr: "Vos agents lancent des rapports Adobe Analytics et explorent dimensions, métriques et segments. Avec l’accès MCP complet, ils peuvent aussi créer et modifier segments, métriques calculées, périodes et projets. Un administrateur doit accorder l’accès."
  },
  examples: {
    en: [
      "Which pages brought the most visits last month?",
      "Compare mobile and desktop conversion this quarter",
      "Create a segment for visitors who reached checkout"
    ],
    fr: [
      "Quelles pages ont amené le plus de visites le mois dernier ?",
      "Compare la conversion mobile et ordinateur sur ce trimestre",
      "Crée un segment des visiteurs arrivés jusqu’au paiement"
    ]
  },
  mcp: {
    url: "https://aa-mcp.adobe.io/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.adobe.com/analytics.html",
    privacy: "https://www.adobe.com/privacy/policy.html",
    terms: "https://www.adobe.com/legal/terms.html"
  },
  registry: {
    proof: "publisher",
    evidence: "https://developer.adobe.com/analytics-mcp/docs/aa/"
  },
  icon: {
    monogram: "AA",
    color: "#FA0F00",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M13.966 22.624l-1.69-4.281H8.122l3.892-9.144 5.662 13.425zM8.884 1.376H0v21.248zm15.116 0h-8.884L24 22.624Z"
        }
      ],
      source: "https://simpleicons.org/?q=adobe"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic client registration accepted (201) for the local redirect address"
  }
};

// src/catalog/agentmail.json
var agentmail_default = {
  slug: "agentmail",
  name: "AgentMail",
  publisher: "AgentMail",
  category: "automation",
  tagline: {
    en: "Email inboxes for your agents",
    fr: "Des boîtes e-mail pour vos agents"
  },
  description: {
    en: "Gives your agents their own AgentMail inboxes: create them, read and search threads, draft, schedule, send and reply to emails, and handle calendar invitations. The agent can send emails and delete inboxes and threads.",
    fr: "Vos agents disposent de leurs propres boîtes AgentMail : les créer, lire et chercher les fils, préparer, programmer, envoyer et répondre aux e-mails, et traiter les invitations d’agenda. L’agent peut envoyer des e-mails et supprimer boîtes et fils."
  },
  examples: {
    en: [
      "Create an inbox for the support requests of this project",
      "Summarise the unread threads of my agent inbox",
      "Draft a reply to the last message and show it to me first"
    ],
    fr: [
      "Crée une boîte pour les demandes d’assistance de ce projet",
      "Résume les fils non lus de la boîte de mon agent",
      "Prépare une réponse au dernier message et montre-la-moi d’abord"
    ]
  },
  mcp: {
    url: "https://mcp.agentmail.to/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.agentmail.to",
    privacy: "https://www.agentmail.to/legal/privacy",
    terms: "https://www.agentmail.to/legal/terms"
  },
  registry: {
    name: "to.agentmail/agentmail",
    proof: "domain"
  },
  icon: {
    monogram: "Am",
    color: "#18181B",
    logo: {
      viewBox: "-0.01 -6.01 350.39 350.39",
      paths: [
        {
          d: "M318.029 88.3407C196.474 115.33 153.48 115.321 33.9244 88.3271C30.6216 87.5814 27.1432 88.9727 25.3284 91.8313L1.24109 129.774C-1.76483 134.509 0.965276 140.798 6.46483 141.898C152.613 171.13 197.678 171.182 343.903 141.835C349.304 140.751 352.064 134.641 349.247 129.907L326.719 92.0479C324.95 89.0744 321.407 87.5907 318.029 88.3407Z"
        },
        {
          d: "M75.9931 246.6L149.939 311.655C151.973 313.444 151.633 316.969 149.281 318.48L119.141 337.84C117.283 339.034 114.951 338.412 113.933 336.452L70.1276 252.036C68.0779 248.086 72.7553 243.751 75.9931 246.6Z"
        },
        {
          d: "M274.025 246.6L200.08 311.655C198.046 313.444 198.385 316.969 200.737 318.48L230.877 337.84C232.736 339.034 235.068 338.412 236.085 336.452L279.891 252.036C281.941 248.086 277.263 243.751 274.025 246.6Z"
        },
        {
          d: "M138.75 198.472L152.436 192.983C155.238 191.918 157.77 191.918 158.574 191.918C164.115 192.126 169.564 192.232 175.009 192.235C180.454 192.232 185.904 192.126 191.444 191.918C192.248 191.918 194.78 191.918 197.583 192.983L211.269 198.472C212.645 199.025 214.082 199.382 215.544 199.448C218.585 199.587 221.733 199.464 224.63 198.811C225.706 198.568 226.728 198.103 227.704 197.545L243.046 188.784C244.81 187.777 246.726 187.138 248.697 186.9L258.276 185.5H259.242H263.556L262.713 190.965L256.679 234.22C255.957 238.31 254.25 242.328 250.443 245.834L187.376 299.258C184.555 301.648 181.107 302.942 177.562 302.942H175.009H172.457C168.911 302.942 165.464 301.648 162.643 299.258L99.5761 245.834C95.7684 242.328 94.0614 238.31 93.3393 234.22L87.3059 190.965L86.4624 185.5H90.7771H91.7429L101.322 186.9C103.293 187.138 105.208 187.777 106.972 188.784L122.314 197.545C123.291 198.103 124.313 198.568 125.389 198.811C128.286 199.464 131.434 199.587 134.474 199.448C135.936 199.382 137.373 199.025 138.75 198.472Z"
        },
        {
          d: "M102.47 0.847827C205.434 44.796 156.456 42.1015 248.434 1.63153C252.885 -1.09955 258.353 1.88915 259.419 7.69219L269.235 61.1686L270.819 69.7893L263.592 71.8231L263.582 71.8259C190.588 92.3069 165.244 92.0078 86.7576 71.7428L79.1971 69.7905L80.9925 60.8681L91.8401 6.91975C92.9559 1.3706 98.105 -1.55777 102.47 0.847827Z"
        }
      ],
      source: "https://www.agentmail.to"
    }
  },
  palette: [
    "#18181B",
    "#383DD9",
    "#FAFAFA"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted on 2026-12-26"
  }
};

// src/catalog/ahrefs.json
var ahrefs_default = {
  slug: "ahrefs",
  name: "Ahrefs",
  publisher: "Ahrefs",
  category: "research",
  tagline: {
    en: "SEO data: backlinks, keywords and competitors",
    fr: "Données SEO : liens entrants, mots-clés et concurrents"
  },
  description: {
    en: "Lets your agents query Ahrefs: backlinks, organic keywords and competitors, keyword research, search results, rank tracking, site audit, web analytics and Search Console data. Needs a paid plan, and queries use its API units.",
    fr: "Vos agents interrogent Ahrefs : liens entrants, mots-clés et concurrents, recherche de mots-clés, résultats de recherche, suivi de positions, audit de site, statistiques web et Search Console. Offre payante requise ; les requêtes consomment ses unités API."
  },
  examples: {
    en: [
      "Which pages bring the most organic traffic to my site?",
      "Find keyword gaps between my site and this competitor",
      "What errors did the last site audit find?"
    ],
    fr: [
      "Quelles pages apportent le plus de trafic naturel à mon site ?",
      "Quels mots-clés ce concurrent a-t-il que je n’ai pas ?",
      "Quelles erreurs le dernier audit du site a-t-il relevées ?"
    ]
  },
  mcp: {
    url: "https://api.ahrefs.com/mcp/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://ahrefs.com",
    privacy: "https://ahrefs.com/legal/privacy-policy",
    terms: "https://ahrefs.com/legal/terms"
  },
  registry: {
    name: "com.ahrefs/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Ah",
    color: "#3A57FC",
    logo: {
      viewBox: "24.75 31 130 130",
      paths: [
        {
          d: "M103 31H127V56.25H103ZM127 56.25H149.5V160H127Z",
          fill: "#FF8D00"
        },
        {
          d: "M41 31H103V56.25H127V160H103V147C95 155 85 161 70 161H62C43 161 30 145 30 122C30 98 45 81.25 68 81.25H103V56.25H41ZM103 105H75C65 105 60 112 60 122C60 132.5 66 138.75 77.5 138.75C92.5 138.75 103 124 103 107.5Z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://static.ahrefs.com/apple-touch-icon-192x192.png"
    }
  },
  palette: [
    "#3A57FC",
    "#FF8D00"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic registration of client TIMON accepted (200)"
  }
};

// src/catalog/airtable.json
var airtable_default = {
  slug: "airtable",
  name: "Airtable",
  publisher: "Airtable",
  category: "productivity",
  tagline: {
    en: "Bases, tables and records",
    fr: "Bases, tables et enregistrements"
  },
  description: {
    en: "Lets your agents read the bases of your Airtable account and create, update or search their records.",
    fr: "Vos agents lisent les bases de votre compte Airtable et créent, modifient ou cherchent leurs enregistrements."
  },
  examples: {
    en: [
      "Add these three leads to the CRM base",
      "Which records of the content calendar are due this week?",
      "Describe the tables of this base"
    ],
    fr: [
      "Ajoute ces trois prospects à la base CRM",
      "Quels enregistrements du calendrier éditorial tombent cette semaine ?",
      "Décris les tables de cette base"
    ]
  },
  mcp: {
    url: "https://mcp.airtable.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.airtable.com",
    privacy: "https://www.airtable.com/company/privacy",
    terms: "https://www.airtable.com/company/tos"
  },
  registry: {
    name: "com.airtable/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Ai",
    color: "#18BFFF",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M11.992 1.966c-.434 0-.87.086-1.28.257L1.779 5.917c-.503.208-.49.908.012 1.116l8.982 3.558a3.266 3.266 0 0 0 2.454 0l8.982-3.558c.503-.196.503-.908.012-1.116l-8.957-3.694a3.255 3.255 0 0 0-1.272-.257zM23.4 8.056a.589.589 0 0 0-.222.045l-10.012 3.877a.612.612 0 0 0-.38.564v8.896a.6.6 0 0 0 .821.552L23.62 18.1a.583.583 0 0 0 .38-.551V8.653a.6.6 0 0 0-.6-.596zM.676 8.095a.644.644 0 0 0-.48.19C.086 8.396 0 8.53 0 8.69v8.355c0 .442.515.737.908.54l6.27-3.006.307-.147 2.969-1.436c.466-.22.43-.908-.061-1.092L.883 8.138a.57.57 0 0 0-.207-.044z"
        }
      ],
      source: "https://simpleicons.org/?q=airtable"
    }
  },
  reviewed: {
    on: "2026-11-04",
    probe: "oauth: 401 then metadata and dynamic client registration accepted"
  }
};

// src/catalog/airwallex.json
var airwallex_default = {
  slug: "airwallex",
  name: "Airwallex",
  publisher: "Airwallex",
  category: "business",
  tagline: {
    en: "Balances, payments and cards of your business account",
    fr: "Soldes, paiements et cartes de votre compte pro"
  },
  description: {
    en: "Lets your agents work on your live Airwallex account: read balances, add beneficiaries, issue cards, build cash-flow reports and search the product documentation. By default the server does not send money out; US companies enrolled in the early-access agent card issuing can let agents pay by card.",
    fr: "Vos agents travaillent sur votre compte Airwallex réel : ils lisent les soldes, ajoutent des bénéficiaires, émettent des cartes, préparent des états de trésorerie et cherchent dans la documentation. Par défaut le serveur ne fait sortir aucun argent ; les sociétés américaines inscrites à l’accès anticipé aux cartes pour agents peuvent les laisser payer par carte."
  },
  examples: {
    en: [
      "What are my balances in each currency?",
      "Build a cash-flow report for last month",
      "Add this supplier as a beneficiary"
    ],
    fr: [
      "Quels sont mes soldes dans chaque devise ?",
      "Prépare un état de trésorerie du mois dernier",
      "Ajoute ce fournisseur comme bénéficiaire"
    ]
  },
  mcp: {
    url: "https://mcp.airwallex.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.airwallex.com",
    privacy: "https://www.airwallex.com/global/terms/privacy-policy",
    terms: "https://www.airwallex.com/global/terms/sign-up-terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://www.airwallex.com/docs/developer-tools/ai/agentos.md"
  },
  icon: {
    monogram: "Aw",
    color: "#FF4F42",
    logo: {
      viewBox: "0 0 800 800",
      paths: [
        {
          d: "M227.8 126.5c-0.2 0.2 -3.9 0.5 -8.2 0.9c-4.4 0.4 -8.2 0.9 -8.6 1.1c-0.4 0.2 -2.2 0.7 -4.1 1c-5.6 1 -17.9 5.5 -25.9 9.5c-15.6 7.8 -32.4 22.8 -42.3 37.7c-6 9.1 -10 17.8 -17.2 37.3c-3.1 8.5 -6 16.4 -6.5 17.5c-0.5 1.1 -5.7 15 -11.6 31c-11 30.2 -15.1 41 -35.4 96c-6.8 18.1 -13.5 36.4 -15 40.5c-1.5 4.1 -6 16.3 -10 27c-6.9 18.5 -10.8 29.1 -12.4 33.5c-0.4 1.1 -1.4 3.6 -2.1 5.5c-0.8 1.9 -4.8 12.9 -9 24.5c-4.2 11.5 -8.8 23.9 -10.2 27.5c-7.6 19.8 -9.4 29.1 -8.9 46.4c0.4 14.2 0.6 15.7 3.7 26.1c10.6 35.6 39.7 61.5 76.9 68.4c9.1 1.7 31.2 0.7 40.8 -1.9c6.8 -1.8 31.4 -11.1 39.7 -15c1.1 -0.5 6.7 -2.8 12.5 -5c5.8 -2.3 11.9 -4.7 13.5 -5.4c1.7 -0.8 23.7 -9.8 49 -20.1c25.3 -10.4 51 -20.8 57 -23.3c6.1 -2.5 12.8 -5.6 15 -7c12.5 -7.8 21.9 -20.6 25.6 -35.1c8.5 -33.3 -15.4 -66.4 -49.8 -68.8c-10.8 -0.8 -20.6 1.6 -37.8 9.2c-1.6 0.7 -6.4 2.7 -10.5 4.3c-4.1 1.6 -16.3 6.6 -27 10.9c-10.7 4.4 -28 11.5 -38.5 15.7c-10.4 4.2 -19.9 8.1 -21 8.6c-9.6 4.5 -17 6.7 -19.5 5.8c-2.8 -0.9 -4.9 -4.2 -4.4 -6.8c0.1 -0.8 3 -8.9 6.4 -18c3.4 -9.1 7.2 -19.4 8.4 -23c1.3 -3.6 4.9 -13.3 8.1 -21.5c3.1 -8.3 5.8 -15.7 6 -16.5c0.2 -0.8 4.2 -11.6 8.8 -24c4.7 -12.4 13.5 -36.2 19.7 -53c6.1 -16.8 11.5 -31.4 12 -32.5c2.8 -7.1 4.8 -12.6 13 -34.5c5 -13.5 9.3 -25.2 9.5 -26c0.3 -1.2 8.6 -23.3 11 -29.1c1.2 -3 4.9 -3.9 8.4 -2.1c1.7 1 22 24.5 47.2 54.7c24.2 29.1 45.1 54.1 46.2 55.5c2.9 3.4 11.8 14 13.7 16.3c0.8 1 2.3 2.8 3.3 4c1.1 1.2 3.5 4.2 5.5 6.6c2.1 2.4 11.1 13.2 20.1 24c9 10.8 18 21.6 20 24c2 2.4 4.1 4.9 4.6 5.5c1.1 1.2 34.9 41.7 37.5 45c0.8 1 2 2.3 2.5 3c0.6 0.6 6.6 7.8 13.5 16.1c6.9 8.2 12.7 15.2 13 15.5c0.5 0.5 17.7 21.1 51.4 61.5c8.7 10.4 16.8 20.1 18 21.5c1.1 1.4 5.2 6.3 9.1 11c13.8 16.7 19.3 22.4 29.3 30c10.5 8 29 16.7 39.6 18.6c1.6 0.3 3.3 0.7 3.7 0.9c0.4 0.3 4 0.8 8.1 1.2c44.7 4.4 83.8 -14.8 107.6 -52.7c5.8 -9.3 9.2 -17.1 17.5 -40c1.9 -5.2 6 -16.3 9.1 -24.6c3.1 -8.4 5.6 -15.5 5.6 -15.9c0 -0.4 0.6 -2.1 1.4 -3.8c0.8 -1.8 2.6 -6.6 4.1 -10.7c1.4 -4.1 3.3 -9.1 4.1 -11c4.7 -11.9 21.1 -57.1 23.6 -65.5c2.7 -8.9 3.1 -11.7 3.4 -25c0.2 -10.7 -0.1 -17 -1.2 -22c-10.9 -51.1 -57.2 -85 -107.9 -79.2c-12.1 1.4 -15.6 2.5 -39.5 12.2c-11.3 4.6 -26.8 10.8 -34.5 13.9c-7.7 3.1 -14.9 6.1 -16 6.5c-1.1 0.5 -3.1 1.3 -4.5 1.9c-1.4 0.5 -4.1 1.7 -6 2.5c-1.9 0.8 -12.9 5.4 -24.5 10c-11.5 4.7 -30.4 12.5 -42 17.2c-11.5 4.8 -21.7 8.9 -22.7 9.2c-1.2 0.3 -6.4 -5.2 -18.9 -20.4c-9.6 -11.4 -17.6 -21 -17.9 -21.3c-0.3 -0.3 -16.5 -19.6 -36 -43c-46.5 -55.7 -61.3 -73.5 -65.9 -79c-3.8 -4.5 -18.4 -21.9 -36 -43c-11.5 -13.7 -18 -20.3 -26.8 -27c-12.1 -9.3 -34.2 -18.3 -50.6 -20.5c-4.3 -0.6 -20.5 -1.3 -20.9 -1zm445 310.5c1.2 1.2 2.2 2.9 2.2 4c0 1.7 -3.7 12.5 -13.7 39.5c-1.4 3.8 -2.9 7.9 -3.4 9c-0.5 1.1 -2.7 7.2 -5 13.5c-2.2 6.3 -5.1 14.2 -6.4 17.5c-1.2 3.3 -3.1 8.2 -4 11c-1 2.7 -2.6 5.8 -3.6 6.9c-2.6 2.8 -6.7 2.3 -9.8 -1c-2.1 -2.3 -33.8 -40 -45.6 -54.3c-1.1 -1.4 -3.5 -4.2 -5.4 -6.3c-1.9 -2.1 -3.2 -4 -3 -4.2c0.2 -0.2 6.7 -2.9 14.4 -6.1c7.7 -3.1 14.9 -6 16 -6.5c1.1 -0.5 6.1 -2.6 11 -4.5c5 -2 10.1 -4.1 11.5 -4.7c23.7 -10 38 -15.6 40.1 -15.7c1.4 0 3.5 0.8 4.7 1.9z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://www.airwallex.com/static/favicons/safari-pinned-tab.svg"
    }
  },
  palette: ["#FF4F42", "#FF8E3C"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic registration 201 with the localhost callback"
  }
};

// src/catalog/akiflow.json
var akiflow_default = {
  slug: "akiflow",
  name: "Akiflow",
  publisher: "Akiflow",
  category: "productivity",
  tagline: {
    en: "Tasks, calendar and meetings",
    fr: "Tâches, agenda et réunions"
  },
  description: {
    en: "Lets your agents read your Akiflow tasks, calendar and meeting notes, create and update tasks, plan them into time slots, and create or delete calendar events on your behalf.",
    fr: "Vos agents lisent vos tâches, votre agenda et vos notes de réunion Akiflow, créent et mettent à jour des tâches, les placent dans des créneaux, et créent ou suppriment des événements d’agenda en votre nom."
  },
  examples: {
    en: [
      "What needs my attention today?",
      "Turn the action items of my last meeting into tasks",
      "Find two hours this week to work on the proposal"
    ],
    fr: [
      "Qu’est-ce qui demande mon attention aujourd’hui ?",
      "Transforme les actions de ma dernière réunion en tâches",
      "Trouve deux heures cette semaine pour avancer la proposition"
    ]
  },
  mcp: {
    url: "https://mcp.akiflow.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://akiflow.com",
    privacy: "https://akiflow.com/privacy-policy",
    terms: "https://akiflow.com/terms-of-service"
  },
  registry: {
    name: "com.akiflow/akiflow",
    proof: "domain"
  },
  icon: {
    monogram: "Ak",
    color: "#FFFFFF",
    logo: {
      viewBox: "-0.49 -2.03 36.05 36.05",
      paths: [
        {
          d: "M22.73 0A2.84 2.84 0 0 1 25.39 1.87L34.89 28.22C35.55 30.06 34.19 32 32.23 32L21.77 32C20.58 32 19.51 31.24 19.11 30.11L17.53 25.6L15.95 30.11C15.56 31.24 14.49 32 13.29 32L2.83 32C0.87 32 -0.49 30.06 0.17 28.22L9.68 1.87C10.08 0.75 11.14 0 12.33 0L12.5 0ZM16.2 21.81L10.75 6.28L2.53 29.07C2.46 29.27 2.61 29.49 2.83 29.49L13.29 29.49C13.42 29.49 13.54 29.41 13.59 29.28L16.21 21.81ZM12.53 2.51C12.31 2.51 12.16 2.72 12.23 2.93L21.48 29.28C21.52 29.41 21.64 29.49 21.78 29.49L32.24 29.49C32.46 29.49 32.61 29.27 32.54 29.07L23.03 2.72A0.32 0.32 0 0 0 22.73 2.51Z",
          fill: "#9000FF"
        },
        {
          d: "M9.87 3.76C9.22 1.92 10.58 0 12.53 0L22.73 0C23.92 0 24.98 0.75 25.39 1.87L34.9 28.22C35.56 30.06 34.2 32 32.24 32L21.78 32C20.58 32 19.51 31.24 19.12 30.11ZM12.53 2.51C12.31 2.51 12.16 2.72 12.23 2.93L21.48 29.28C21.52 29.41 21.64 29.49 21.78 29.49L32.24 29.49C32.46 29.49 32.61 29.27 32.54 29.07L23.03 2.72A0.32 0.32 0 0 0 22.73 2.51Z",
          fill: "#9000FF"
        }
      ],
      source: "https://akiflow.com/favicon-light.svg"
    }
  },
  palette: [
    "#4B0A8F",
    "#9000FF",
    "#C58CFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; a real dynamic client registration with a local redirect was accepted (201)"
  }
};

// src/catalog/aleph.json
var aleph_default = {
  slug: "aleph",
  name: "Aleph",
  publisher: "Aleph",
  category: "business",
  tagline: {
    en: "Budgets, forecasts and actuals from your FP&A",
    fr: "Budgets, prévisions et réalisé de votre FP&A"
  },
  description: {
    en: "Lets your agents query your company’s financial data in Aleph, compare actuals with budget and build reports. They can also change models, tables, mappings and access rights; Aleph has sensitive actions previewed and confirmed.",
    fr: "Vos agents interrogent les données financières de votre entreprise dans Aleph, comparent le réalisé au budget et construisent des rapports. Ils peuvent aussi modifier modèles, tables, correspondances et droits d’accès ; Aleph fait confirmer les actions sensibles."
  },
  examples: {
    en: [
      "How much of the engineering budget is left for Q2?",
      "List last week’s largest budget variances",
      "Draft the month-end commentary for each department"
    ],
    fr: [
      "Combien reste-t-il sur le budget ingénierie du deuxième trimestre ?",
      "Liste les plus gros écarts budgétaires de la semaine dernière",
      "Rédige le commentaire de clôture mensuelle de chaque service"
    ]
  },
  mcp: {
    url: "https://mcp.getaleph.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.getaleph.com",
    privacy: "https://www.getaleph.com/privacy-policy",
    terms: "https://www.getaleph.com/terms-of-service"
  },
  registry: {
    proof: "publisher",
    evidence: "https://www.getaleph.com/answers/fpa-platforms-claude"
  },
  icon: {
    monogram: "Al",
    color: "#F8F8F8",
    logo: {
      viewBox: "34.1 33.3 111.7 111.7",
      paths: [
        {
          d: "M88.8 37.2L91.5 37.3 94.7 39.4 98 42.1 102.9 46.8 106.8 51.6 109.9 56.3 112 60.2 114.9 67.4 117 76.9 117.4 85.3 117 93.6 114.9 102 113.9 104.7 112 108.7 110.5 110 108.2 110.3 106.1 110 102.3 107.8 98.5 104.8 94.3 99.7 93.9 97.8 94.1 96.1 95 93.6 95.9 88.7 95.9 81 95 75.8 93.9 73 92.3 71.5 91 71.1 85.7 71.2 77.4 72.2 73 73.2 71.7 73.9 66.9 75.3 64.8 76.2 63.5 76.3 62.9 75.7 63.3 72.2 65.3 65.5 68.2 58.8 70.3 55.3 75.3 48.4 78.2 45.3 85 39.4ZM83.5 78.1L85.3 78.1 86.4 78.4 87.9 79.4 88.9 80.5 89.1 81.3 89.3 84.8 88.9 91 88 94.2 86.7 97 85.7 98.5 83.8 99.9 77.8 101.3 73.4 103.3 70.2 105.3 66.4 108.3 63.4 111.4 62.9 113.3 63.3 115.2 65.3 118.7 70.4 125.6 75.4 130.9 81.1 135.4 81.7 136.5 80.9 137.7 73.6 139.9 68.6 140.8 63.7 141.1 55.3 140.9 49.3 139.9 47.9 139.3 42.5 138 41.4 137.3 37.5 135.9 36.1 134.9 34.4 132.8 34.1 131.4 34.2 125.9 35.2 120.1 35.9 118.8 37.3 113.6 40.2 107.5 43.3 102.3 47.2 97.2 54.2 90.4 61.6 85.3 67.6 82.3 71.8 81 73 80.2ZM124.4 91L125.9 91 127.7 92.4 130.9 95.5 135.8 101.5 139.9 108.4 142.9 115.2 144.2 121.1 145 123 145.8 131 144.8 133.7 141.8 135.8 133.6 138.8 130.7 139.3 128.8 139.9 122.4 140.9 114.2 140.7 108.2 140 103.1 138.8 100.1 137.9 98.9 137.2 95.2 135.9 89.4 132.9 86.4 131 82.3 127.9 78.1 124 75.2 120.8 72.3 116.8 72 115 72.2 112.9 73.2 111.3 74.6 110.3 78.1 108.3 83.8 106.3 88.9 105.9 90.8 106.3 96.4 111.7 101 114.9 104.9 116.8 108 117.9 111.6 118.9 113.1 118.8 114.9 117.6 116.8 114.5 119 110 121.8 102.2 123.4 94.3Z",
          fill: "#333333"
        }
      ],
      source: "https://cdn.prod.website-files.com/6778d1207e03199a243dafef/6ababa65cb4c65e204c52e53_aleph-icon-512.png"
    }
  },
  palette: [
    "#1E52BA",
    "#A6C4FF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic client registration accepted (201) for the local redirect address"
  }
};

// src/catalog/algolia.json
var algolia_default = {
  slug: "algolia",
  name: "Algolia",
  publisher: "Algolia",
  category: "data",
  tagline: {
    en: "Indices, records and search analytics, read-only",
    fr: "Index, enregistrements et statistiques de recherche, en lecture"
  },
  description: {
    en: "Lets your agents search your Algolia indices, read records, settings, rules and synonyms, and pull search analytics such as top searches, searches without results and click-through rates. Read-only: they cannot create, change or delete anything.",
    fr: "Vos agents interrogent vos index Algolia, lisent les enregistrements, réglages, règles et synonymes, et consultent les statistiques : recherches fréquentes, recherches sans résultat, taux de clic. En lecture seule : ils ne peuvent rien créer, modifier ni supprimer."
  },
  examples: {
    en: [
      "Which searches returned no result this week?",
      "Show the ranking settings of the products index",
      "How has the click-through rate moved this month?"
    ],
    fr: [
      "Quelles recherches n’ont rien donné cette semaine ?",
      "Montre les réglages de classement de l’index des produits",
      "Comment le taux de clic a-t-il évolué ce mois-ci ?"
    ]
  },
  mcp: {
    url: "https://mcp.algolia.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.algolia.com",
    privacy: "https://www.algolia.com/policies/privacy",
    terms: "https://www.algolia.com/policies/terms"
  },
  registry: {
    name: "io.github.algolia/algolia-productivity",
    proof: "documented",
    evidence: "https://www.algolia.com/doc/guides/model-context-protocol/productivity-mcp"
  },
  icon: {
    monogram: "Al",
    color: "#003DFF",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        { d: "M12 0C5.445 0 .103 5.285.01 11.817c-.097 6.634 5.285 12.131 11.92 12.17a11.91 11.91 0 0 0 5.775-1.443.281.281 0 0 0 .052-.457l-1.122-.994a.79.79 0 0 0-.833-.14 9.693 9.693 0 0 1-3.923.77c-5.36-.067-9.692-4.527-9.607-9.888.084-5.293 4.417-9.573 9.73-9.573h9.73v17.296l-5.522-4.907a.407.407 0 0 0-.596.063 4.52 4.52 0 0 1-3.934 1.793 4.538 4.538 0 0 1-4.192-4.168 4.53 4.53 0 0 1 4.512-4.872 4.532 4.532 0 0 1 4.509 4.126c.018.205.11.397.265.533l1.438 1.275a.28.28 0 0 0 .462-.158 6.82 6.82 0 0 0 .099-1.725c-.232-3.376-2.966-6.092-6.345-6.3-3.873-.24-7.11 2.79-7.214 6.588-.1 3.7 2.933 6.892 6.634 6.974a6.75 6.75 0 0 0 4.136-1.294l7.212 6.394a.48.48 0 0 0 .797-.36V.456A.456.456 0 0 0 23.54 0Z" }
      ],
      source: "https://simpleicons.org/?q=algolia"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/alphavantage.json
var alphavantage_default = {
  slug: "alphavantage",
  name: "Alpha Vantage",
  publisher: "Alpha Vantage",
  category: "business",
  tagline: {
    en: "Stock, forex and crypto market data",
    fr: "Données boursières, devises et cryptos"
  },
  description: {
    en: "Lets your agents read market data from Alpha Vantage: stock, forex and crypto price series, company overviews and technical indicators. The limits of your Alpha Vantage plan apply.",
    fr: "Vos agents lisent les données de marché d’Alpha Vantage : cours d’actions, de devises et de cryptos, fiches d’entreprises et indicateurs techniques. Les limites de votre offre Alpha Vantage s’appliquent."
  },
  examples: {
    en: [
      "Show the daily closing prices of IBM over the last three months",
      "Compute the 14-day RSI for Apple and explain it",
      "Summarise the company overview of Microsoft"
    ],
    fr: [
      "Montre les cours de clôture quotidiens d’IBM sur les trois derniers mois",
      "Calcule le RSI à 14 jours d’Apple et explique-le",
      "Résume la fiche d’entreprise de Microsoft"
    ]
  },
  mcp: {
    url: "https://mcp.alphavantage.co/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.alphavantage.co",
    privacy: "https://www.alphavantage.co/privacy/",
    terms: "https://www.alphavantage.co/terms_of_service/"
  },
  registry: {
    name: "io.github.alphavantage/alpha_vantage_mcp",
    proof: "documented",
    evidence: "https://mcp.alphavantage.co/"
  },
  icon: {
    monogram: "Av",
    color: "#FFFFFF",
    logo: {
      viewBox: "15.25 13.75 70.5 70.5",
      paths: [
        {
          d: "M85.65 38.17C85.14 39.11 84.74 40.13 84.11 40.99C79.27 47.65 74.33 54.24 69.26 60.71C68.58 61.58 67.74 62.33 66.87 63.01L65.18 63.86L62.4 64.26C61.51 64.27 60.58 64.25 59.74 63.95C58.6 63.53 57.35 63.07 56.56 62.14C51.11 55.68 46.49 48.55 41.18 41.97C40.48 41.1 39.44 40.57 38.57 39.87C37.99 40.14 37.34 40.29 36.83 40.68C36.24 41.13 35.79 41.74 35.34 42.32C30.27 48.92 25.45 55.71 20.28 62.23C19.97 62.62 19.46 62.84 18.98 62.97L17.61 62.99L15.54 61.27L15.24 59.86C15.26 59.32 15.38 58.75 15.65 58.28C16.34 57.09 17.27 56.05 18.09 54.95C22.8 48.7 27.16 42.16 32.25 36.21C33.25 35.04 34.72 34.26 36.19 33.8C37.52 33.39 39 33.43 40.36 33.71C41.58 33.95 42.91 34.39 43.72 35.33C49.38 41.88 54.08 49.21 59.56 55.92C60.23 56.75 61.26 57.23 62.11 57.88C62.91 57.47 63.94 57.34 64.51 56.65C70.2 49.78 75.09 42.28 80.74 35.38C81.07 34.98 81.73 34.98 82.25 34.96C82.86 34.93 83.5 34.99 84.05 35.24C84.47 35.43 84.82 35.8 85.04 36.2C85.37 36.8 85.45 37.51 85.65 38.17Z",
          fill: "#606060"
        },
        {
          d: "M39.35 60.01C38.76 60.26 38.05 60.12 37.42 59.98C36.93 59.87 36.44 59.64 36.08 59.28C35.43 58.64 34.78 57.92 34.49 57.06C34.25 56.35 34.38 55.55 34.57 54.83C34.71 54.28 35.04 53.77 35.44 53.36C35.85 52.92 36.35 52.46 36.94 52.33C37.99 52.11 39.08 52.36 40.15 52.38C40.81 53.05 41.63 53.6 42.13 54.4C42.43 54.91 42.47 55.56 42.45 56.15C42.42 56.8 42.14 57.41 41.98 58.04C41.1 58.7 40.36 59.58 39.35 60.01Z",
          fill: "#31BC80"
        }
      ],
      source: "https://cdn.alphavantage.co/logo.png"
    }
  },
  palette: [
    "#31BC80",
    "#606060",
    "#FFFFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/amplemarket.json
var amplemarket_default = {
  slug: "amplemarket",
  name: "Amplemarket",
  publisher: "Amplemarket",
  category: "marketing",
  tagline: {
    en: "Sales prospecting: leads, sequences and results",
    fr: "Prospection commerciale : contacts, séquences et résultats"
  },
  description: {
    en: "Lets your agents search prospects, research accounts, enrich contacts, manage lead lists and tasks, create sequences and read analytics. They can enrol leads in sequences, which contact real people on your behalf.",
    fr: "Vos agents cherchent des prospects, étudient des comptes, enrichissent des contacts, gèrent listes et tâches, créent des séquences et lisent les statistiques. Ils peuvent inscrire des contacts à des séquences, qui écrivent en votre nom à de vraies personnes."
  },
  examples: {
    en: [
      "Find heads of sales at software companies in Europe",
      "What do we know about this account?",
      "What tasks do I have due today?"
    ],
    fr: [
      "Trouve des directeurs commerciaux d’éditeurs de logiciels en Europe",
      "Que savons-nous de ce compte ?",
      "Quelles tâches dois-je faire aujourd’hui ?"
    ]
  },
  mcp: {
    url: "https://mcp.amplemarket.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.amplemarket.com",
    privacy: "https://www.amplemarket.com/legal/privacy",
    terms: "https://www.amplemarket.com/legal/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://knowledge.amplemarket.com/articles/8022685319-connecting-to-the-amplemarket-mcp-server"
  },
  icon: {
    monogram: "Am",
    color: "#111111",
    logo: {
      viewBox: "0 -7 70 70",
      paths: [
        {
          d: "M41.0885 35.1494V44.1492C41.0885 50.6944 46.394 56 52.9392 56H67.4857C68.7838 56 69.834 54.95 69.834 53.6519V28.5596C69.834 27.2615 68.7838 26.2113 67.4857 26.2113H53.2009C51.0387 26.2113 49.2896 24.4589 49.2896 22.3003V2.34811C49.2861 1.05355 48.2361 0 46.9381 0H31.3379C30.6252 0 29.9504 0.323641 29.5028 0.881403L0.513004 37.1634C0.179035 37.5802 0 38.0966 0 38.6302V53.6519C0 54.95 1.05011 56 2.34811 56H17.9482C18.6609 56 19.3358 55.6765 19.7833 55.1187L36.9086 33.686C38.2928 31.9508 41.0885 32.9322 41.0885 35.1527V35.1494Z"
        }
      ],
      source: "https://storage.googleapis.com/assets.amplemarket.com/webflow/brand/amplemarket-official-logomark.svg"
    }
  },
  palette: [
    "#111111",
    "#7A20A6",
    "#2D72F0"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic registration of client TIMON accepted (201)"
  }
};

// src/catalog/amplitude.json
var amplitude_default = {
  slug: "amplitude",
  name: "Amplitude",
  publisher: "Amplitude",
  category: "data",
  tagline: {
    en: "Product analytics, charts and experiments",
    fr: "Analytics produit, graphiques et expériences"
  },
  description: {
    en: "Lets your agents query your Amplitude analytics, search charts, dashboards and experiments, and create or edit them and your event taxonomy, deletions included, within your role. This address serves US data: EU organisations use another one.",
    fr: "Vos agents interrogent vos analytics Amplitude, cherchent graphiques, tableaux de bord et expériences, et les créent ou modifient, ainsi que la taxonomie des événements, suppressions comprises, selon votre rôle. Cette adresse sert les données US : les organisations UE en ont une autre."
  },
  examples: {
    en: [
      "What is the weekly retention of new users over the last two months?",
      "Build a funnel chart from sign-up to first purchase",
      "Summarise the results of the running experiments"
    ],
    fr: [
      "Quelle est la rétention hebdomadaire des nouveaux utilisateurs sur deux mois ?",
      "Crée un graphique d’entonnoir de l’inscription au premier achat",
      "Résume les résultats des expériences en cours"
    ]
  },
  mcp: {
    url: "https://mcp.amplitude.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://amplitude.com",
    privacy: "https://amplitude.com/privacy",
    terms: "https://amplitude.com/terms"
  },
  registry: {
    name: "com.amplitude/mcp-server",
    proof: "domain"
  },
  icon: {
    monogram: "Am",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 0 32 32",
      paths: [
        {
          d: "M16.043 -0.0427246C24.9029 -0.0425226 32.085 7.14029 32.085 16.0002C32.0848 24.86 24.9028 32.042 16.043 32.0422C7.18301 32.0422 0.000202047 24.8602 0 16.0002C0 7.14016 7.18289 -0.0427246 16.043 -0.0427246ZM13.917 4.85864C11.9326 4.8649 10.1482 8.04782 8.6084 14.3098C7.51328 14.2969 6.52019 14.2778 5.58594 14.2649H5.27051C5.21261 14.2673 5.15457 14.2712 5.09668 14.2776C4.63301 14.3615 4.27234 14.7354 4.20117 15.2053C4.11099 15.8109 4.53021 16.3778 5.13574 16.468L5.14844 16.4807H8.1123C7.84175 17.7304 7.59637 18.9743 7.39648 20.1663L7.30664 20.6946V20.72C7.30664 20.9714 7.43567 21.204 7.64844 21.3391C7.98989 21.5577 8.447 21.4547 8.66602 21.1135L8.68555 21.1321L10.1348 16.4875H17.1182C17.653 18.5105 18.2071 20.5915 18.9414 22.55C19.3345 23.6003 20.2494 26.0474 21.7822 26.0608H21.8018C24.1726 26.0608 25.1007 22.2282 25.7129 19.6897C25.8484 19.142 25.9577 18.6713 26.0674 18.3235L26.1123 18.1819C26.1186 18.1499 26.125 18.117 26.125 18.0784C26.1248 17.9302 26.0285 17.7949 25.8936 17.7434C25.7067 17.6662 25.4945 17.7628 25.417 17.9495L25.3652 18.092C25.1654 18.6526 24.979 19.181 24.8115 19.6448L24.7979 19.676C23.7672 22.5818 23.2966 23.9094 22.3818 23.9094H22.3184C21.1393 23.9094 20.0367 19.1288 19.6182 17.3313C19.5471 17.0221 19.4771 16.7318 19.4189 16.4807H27.0215C27.1631 16.4807 27.2988 16.4484 27.4209 16.384L27.4521 16.3645L27.5107 16.3264C27.5299 16.3135 27.5492 16.3002 27.5684 16.2874C27.723 16.1585 27.833 15.9843 27.8779 15.804C27.9745 15.347 27.672 14.8963 27.2148 14.8059H27.208L27.1953 14.7991H27.1826C27.1378 14.7928 27.0986 14.7864 27.0537 14.7864L26.9375 14.7737C24.2511 14.5804 21.4806 14.503 18.8906 14.4514L18.8838 14.4319C17.6212 9.69674 16.0431 4.85866 13.917 4.85864ZM13.833 6.99731C13.949 6.99731 14.0456 7.06203 14.1357 7.17798C14.3544 7.51925 14.7414 8.29872 15.3145 10.0315C15.7076 11.2234 16.1331 12.6926 16.584 14.4065C14.8769 14.3807 13.1439 14.3615 11.4688 14.342L10.6182 14.3352C11.5782 10.5858 12.7446 7.7444 13.6016 7.07446C13.6725 7.0297 13.7496 7.00393 13.833 6.99731Z",
          fill: "#1E61F0"
        }
      ],
      source: "https://amplitude.com/"
    }
  },
  palette: [
    "#1E61F0",
    "#FFFFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/ando.json
var ando_default = {
  slug: "ando",
  name: "Ando",
  publisher: "Ando",
  category: "productivity",
  tagline: {
    en: "Team channels, messages and threads",
    fr: "Canaux, messages et fils d’équipe"
  },
  description: {
    en: "Lets your agents read and search your Ando channels and threads, create channels and tasks, and publish pages. They can send and delete messages on your behalf.",
    fr: "Vos agents lisent et parcourent vos canaux et fils Ando, créent des canaux et des tâches, et publient des pages. Ils peuvent envoyer et supprimer des messages en votre nom."
  },
  examples: {
    en: [
      "Summarise what happened in the releases channel today",
      "Find the message where we chose the launch date",
      "Reply in that thread that the review is ready"
    ],
    fr: [
      "Résume ce qui s’est passé aujourd’hui dans le canal des livraisons",
      "Retrouve le message où nous avons choisi la date du lancement",
      "Réponds dans ce fil que la relecture est prête"
    ]
  },
  mcp: {
    url: "https://mcp.ando.so/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.ando.so",
    privacy: "https://www.ando.so/security/privacy-policy",
    terms: "https://www.ando.so/security/terms-of-service"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.ando.so/docs/ando-mcp.md"
  },
  icon: {
    monogram: "An",
    color: "#F0F0F0",
    logo: {
      viewBox: "-3.17 0 129.33 129.33",
      paths: [
        {
          d: "M109.528 0C116.968 0 123 6.031 123 13.471V80.828C123 88.268 116.968 94.3 109.528 94.3H87.371C86.745 94.3 86.145 94.551 85.705 94.996L52.503 128.586C51.767 129.33 50.498 128.809 50.498 127.763V77.285C50.498 76.078 51.031 74.932 51.952 74.153L82.641 48.213L86.16 45.097C87.724 43.712 86.824 41.165 84.806 41.008L84.607 41H37.506C35.889 41 34.577 42.311 34.577 43.929V91.957C34.577 93.251 33.528 94.3 32.234 94.3H13.472C6.032 94.3 0 88.268 0 80.828V13.471C0 6.031 6.032 0 13.472 0H109.528Z"
        }
      ],
      source: "https://www.ando.so/brand"
    }
  },
  palette: [
    "#161514",
    "#5C5A58",
    "#F0F0F0"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; a real dynamic client registration with a local redirect was accepted (201)"
  }
};

// src/catalog/apify.json
var apify_default = {
  slug: "apify",
  name: "Apify",
  publisher: "Apify",
  category: "research",
  tagline: {
    en: "Collect web data with ready-made scrapers",
    fr: "Collecter des données web avec des extracteurs prêts à l’emploi"
  },
  description: {
    en: "Lets your agents search the web, read pages, find scrapers in the Apify Store, run them and read their results. Runs can be charged to your Apify account.",
    fr: "Vos agents cherchent sur le web, lisent des pages, trouvent des extracteurs dans l’Apify Store, les exécutent et lisent leurs résultats. Les exécutions peuvent être facturées sur votre compte Apify."
  },
  examples: {
    en: [
      "Find a scraper for product reviews and run it on this page",
      "Search the web for recent articles on this topic",
      "Show the results of my last run"
    ],
    fr: [
      "Trouve un extracteur d’avis produits et lance-le sur cette page",
      "Cherche des articles récents sur ce sujet",
      "Montre les résultats de ma dernière exécution"
    ]
  },
  mcp: {
    url: "https://mcp.apify.com/",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://apify.com",
    privacy: "https://docs.apify.com/legal/privacy-policy",
    terms: "https://docs.apify.com/legal/general-terms-and-conditions"
  },
  registry: {
    name: "com.apify/apify-mcp-server",
    proof: "domain"
  },
  icon: {
    monogram: "Ap",
    color: "#FFFFFF",
    logo: {
      viewBox: "78 78 924 924",
      paths: [
        {
          d: "M607.859 78.2218H987.785C995.513 78.2218 1001.78 84.4868 1001.78 92.2151V672.834C1001.78 686.742 983.69 692.134 976.075 680.496L596.15 99.877C590.06 90.5703 596.737 78.2218 607.859 78.2218Z",
          fill: "#246DFF"
        },
        {
          d: "M472.141 78.2218H92.215C84.4867 78.2218 78.2217 84.4868 78.2217 92.2151V672.834C78.2217 686.742 96.3094 692.134 103.924 680.496L483.85 99.877C489.94 90.5703 483.263 78.2218 472.141 78.2218Z",
          fill: "#20A34E"
        },
        {
          d: "M533.491 543.086L101.895 977.927C93.1302 986.758 99.3849 1001.78 111.826 1001.78H968.529C980.919 1001.78 987.197 986.863 978.535 978.003L553.429 543.161C547.969 537.576 538.993 537.542 533.491 543.086Z",
          fill: "#F86606"
        }
      ],
      source: "https://apify.com/icon0.svg"
    }
  },
  palette: [
    "#246DFF",
    "#20A34E",
    "#F86606"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic registration of client TIMON accepted (201)"
  }
};

// src/catalog/apollo.json
var apollo_default = {
  slug: "apollo",
  name: "Apollo",
  publisher: "Apollo",
  category: "marketing",
  tagline: {
    en: "Find prospects, enrich them and run outreach",
    fr: "Trouver des prospects, les enrichir et les contacter"
  },
  description: {
    en: "Lets your agents find people and companies, enrich and validate contact details, manage contacts, lists, sequences and tasks, and read analytics. They can send emails from your account. Enrichment spends Apollo credits.",
    fr: "Vos agents trouvent personnes et entreprises, enrichissent et valident les coordonnées, gèrent contacts, listes, séquences et tâches, et lisent les statistiques. Ils peuvent envoyer des e-mails depuis votre compte. L’enrichissement consomme des crédits Apollo."
  },
  examples: {
    en: [
      "Find marketing leads at companies hiring in France",
      "Enrich these contacts with a work email",
      "How did my sequences perform this month?"
    ],
    fr: [
      "Trouve des responsables marketing d’entreprises qui recrutent en France",
      "Ajoute l’e-mail professionnel à ces contacts",
      "Quels résultats pour mes séquences ce mois-ci ?"
    ]
  },
  mcp: {
    url: "https://mcp.apollo.io/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.apollo.io",
    privacy: "https://www.apollo.io/privacy-policy",
    terms: "https://www.apollo.io/terms"
  },
  registry: {
    name: "io.github.apolloio/apollo-mcp",
    proof: "documented",
    evidence: "https://docs.apollo.io/docs/apollo-mcp"
  },
  icon: {
    monogram: "Ap",
    color: "#EBF212",
    logo: {
      viewBox: "0 0 303 303",
      paths: [
        {
          d: "M166.362 110.96L166.312 0.721829C161.444 0.251801 156.492 0 151.507 0C139.371 0 127.571 1.44366 116.257 4.12954L149.862 109.987C151.759 115.946 144.507 120.545 139.925 116.298L53.2608 36.1922C40.9738 46.6671 30.3821 59.0725 21.939 72.9551L132.438 131.407C147.831 139.548 166.362 128.385 166.362 110.96Z"
        },
        {
          d: "M136.272 192.56L136.322 302.245C141.324 302.748 146.393 303 151.513 303C163.464 303 175.097 301.607 186.259 298.988L152.772 193.534C150.875 187.575 158.126 182.975 162.709 187.222L249.272 267.228C261.609 256.803 272.251 244.431 280.745 230.599L170.195 172.131C154.803 163.989 136.272 175.153 136.272 192.577V192.56Z"
        },
        {
          d: "M186.777 140.371L267.045 53.5167C256.571 41.1785 244.167 30.5357 230.285 22.0752L171.67 132.901C163.529 148.295 174.691 166.827 192.115 166.81L302.245 166.76C302.748 161.741 303 156.654 303 151.501C303 139.515 301.607 127.865 298.972 116.685L193.088 150.309C187.129 152.206 182.53 144.954 186.777 140.371Z"
        },
        {
          d: "M110.516 136.711L0.721779 136.761C0.251783 141.612 0 146.531 0 151.5C0 163.62 1.42677 175.387 4.11246 186.685L109.526 153.212C115.485 151.315 120.084 158.567 115.837 163.15L36.005 249.534C46.4457 261.822 58.7998 272.431 72.6311 280.875L130.944 170.62C139.085 155.226 127.923 136.694 110.499 136.694L110.516 136.711Z"
        }
      ],
      source: "https://www.apollo.io"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic registration of client TIMON accepted (201)"
  }
};

// src/catalog/appsignal.json
var appsignal_default = {
  slug: "appsignal",
  name: "AppSignal",
  publisher: "AppSignal",
  category: "code",
  tagline: {
    en: "Errors, performance, uptime and logs",
    fr: "Erreurs, performances, disponibilité et journaux"
  },
  description: {
    en: "Lets your agents investigate the errors, performance, metrics and logs of your apps, update error incidents, and create or change alerts, check-ins, uptime monitors, dashboards and log rules. They can also delete monitors.",
    fr: "Vos agents analysent les erreurs, performances, métriques et journaux de vos applications, mettent à jour les incidents, et créent ou modifient alertes, contrôles planifiés, sondes de disponibilité, tableaux de bord et règles de journaux. Ils peuvent aussi supprimer des sondes."
  },
  examples: {
    en: [
      "What are the most frequent errors in production today?",
      "Why did the response time of this endpoint go up?",
      "Add an uptime monitor for our status page"
    ],
    fr: [
      "Quelles sont les erreurs les plus fréquentes en production aujourd’hui ?",
      "Pourquoi le temps de réponse de ce point d’accès a-t-il augmenté ?",
      "Ajoute une sonde de disponibilité pour notre page d’état"
    ]
  },
  mcp: {
    url: "https://appsignal.com/api/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.appsignal.com",
    privacy: "https://www.appsignal.com/privacy-policy",
    terms: "https://www.appsignal.com/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.appsignal.com/mcp/setup.md"
  },
  icon: {
    monogram: "As",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        { d: "M21.003 7.328c-1.781 0-3.055 1.57-4.368 3.318-.815-3.714-1.72-7.424-4.601-7.424-2.881 0-3.789 3.71-4.617 7.427-1.31-1.752-2.584-3.32-4.365-3.32C1.918 7.329 0 8.098 0 10.986v5.24c0 2.832 1.512 3.527 2.42 3.766 1.565.406 5.334.786 9.578.786s8.013-.38 9.579-.786c.907-.24 2.423-.934 2.423-3.766v-5.24c0-2.888-1.92-3.658-3.052-3.658m-8.914-2.469c1.726 0 2.384 3.406 3.3 7.493-1.004 1.238-2.072 2.236-3.3 2.236-1.228 0-2.292-.998-3.3-2.236.857-3.822 1.519-7.493 3.3-7.493M1.664 16.242v-5.24c0-1.823.981-2.02 1.414-2.02 1.257 0 2.62 2.096 3.893 3.78-.91 3.818-1.873 6.143-4.145 5.664-.593-.16-1.15-.537-1.15-2.167m4.46 2.655c1.006-1.093 1.638-2.8 2.139-4.607 1.05 1.103 2.266 1.935 3.772 1.935 1.506 0 2.718-.832 3.773-1.935.488 1.807 1.13 3.514 2.135 4.607a67.507 67.507 0 0 1-11.806 0m16.282-2.655c0 1.637-.556 2.007-1.15 2.167-2.275.482-3.235-1.846-4.145-5.665 1.287-1.683 2.62-3.779 3.894-3.779.425 0 1.414.197 1.414 2.02z" }
      ],
      source: "https://simpleicons.org/?q=appsignal"
    }
  },
  palette: ["#21375A", "#FFCA46"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/artie.json
var artie_default = {
  slug: "artie",
  name: "Artie",
  publisher: "Artie",
  category: "data",
  tagline: {
    en: "Database replication pipelines",
    fr: "Pipelines de réplication de bases de données"
  },
  description: {
    en: "Lets your agents follow your Artie pipelines (lag, errors, usage) and create, pause, backfill, change or delete pipelines, connectors and Kafka topics. You choose the environment and scopes on approval. Workspaces that require SSO are not supported.",
    fr: "Vos agents suivent vos pipelines Artie (retard, erreurs, volumes) et créent, suspendent, rechargent, modifient ou suppriment pipelines, connecteurs et topics Kafka. Vous choisissez l’environnement et les droits à l’approbation. Les espaces imposant le SSO sont exclus."
  },
  examples: {
    en: [
      "List my pipelines and flag those that are lagging",
      "Show the recent error logs of the orders pipeline",
      "Which columns in the data catalog may hold personal data?"
    ],
    fr: [
      "Liste mes pipelines et signale ceux qui prennent du retard",
      "Montre les dernières erreurs du pipeline des commandes",
      "Quelles colonnes du catalogue peuvent contenir des données personnelles ?"
    ]
  },
  mcp: {
    url: "https://mcp.artie.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.artie.com",
    privacy: "https://www.artie.com/privacy",
    terms: "https://www.artie.com/docs/legal/terms-of-service"
  },
  registry: {
    proof: "publisher",
    evidence: "https://www.artie.com/docs/api/mcp.md"
  },
  icon: {
    monogram: "Ar",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 0 594 594",
      paths: [
        {
          d: "M594 594.001H502.615L456.923 411.231H411.23V594.001H228.462V502.616H182.77V594.001H0V0H594V594.001ZM342.688 0.00195312C255.375 0.00212001 184.594 71.6028 184.594 159.926C184.594 248.249 255.375 319.848 342.688 319.849V0.00195312ZM479.788 251.255C467.171 251.255 456.942 261.483 456.941 274.101C456.941 286.718 467.171 296.947 479.788 296.947C492.405 296.947 502.634 286.718 502.634 274.101C502.634 261.483 492.405 251.255 479.788 251.255Z",
          fill: "#047454"
        }
      ],
      source: "https://www.artie.com/home-v2/artie-mark-green.svg"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/atlan.json
var atlan_default = {
  slug: "atlan",
  name: "Atlan",
  publisher: "Atlan",
  category: "data",
  tagline: {
    en: "Data catalog, lineage and glossary",
    fr: "Catalogue de données, lignage et glossaire"
  },
  description: {
    en: "Lets your agents search your Atlan data catalog, trace lineage, read glossaries and governed definitions, run SQL and update metadata, with your Atlan permissions.",
    fr: "Vos agents cherchent dans votre catalogue de données Atlan, remontent le lignage, lisent glossaires et définitions, exécutent du SQL et mettent à jour les métadonnées, avec vos droits Atlan."
  },
  examples: {
    en: [
      "Find the certified tables about customer orders",
      "What depends on this table downstream?",
      "Add a description to the columns that have none"
    ],
    fr: [
      "Trouve les tables certifiées sur les commandes clients",
      "Qu’est-ce qui dépend de cette table en aval ?",
      "Ajoute une description aux colonnes qui n’en ont pas"
    ]
  },
  mcp: {
    url: "https://mcp.atlan.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://atlan.com",
    privacy: "https://atlan.com/privacy-policy/",
    terms: "https://atlan.com/docs/atlan-saas-agreement.pdf"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.atlan.com/product/capabilities/atlan-ai/how-tos/remote-mcp-overview"
  },
  icon: {
    monogram: "At",
    color: "#2026D2",
    logo: {
      viewBox: "0 20.75 52.5 52.5",
      paths: [
        {
          d: "m52.52 22.45v48.82h-14.64v-4.59c-3.22 3.71-8 5.95-14.55 5.95-12.79 0-23.33-11.22-23.33-25.77s10.54-25.77 23.33-25.77c6.54 0 11.33 2.24 14.55 5.95v-4.59zm-14.64 24.41c0-7.32-4.88-11.86-11.62-11.86s-11.62 4.54-11.62 11.86 4.89 11.91 11.62 11.91 11.62-4.59 11.62-11.91z",
          fill: "#FFFFFF"
        },
        {
          d: "M20.26 46.86a6 6 0 1 0 12 0a6 6 0 1 0-12 0z",
          fill: "#62E1FC"
        }
      ],
      source: "https://docs.atlan.com/img/atlan-logo.svg"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/atlassian.json
var atlassian_default = {
  slug: "atlassian",
  name: "Atlassian",
  publisher: "Atlassian",
  category: "productivity",
  tagline: {
    en: "Jira issues and Confluence pages",
    fr: "Tickets Jira et pages Confluence"
  },
  description: {
    en: "Lets your agents search and update Jira issues and read or write Confluence pages, with the permissions of your Atlassian account.",
    fr: "Vos agents cherchent et mettent à jour les tickets Jira, et lisent ou écrivent des pages Confluence, avec les droits de votre compte Atlassian."
  },
  examples: {
    en: [
      "Which Jira tickets of the sprint are still unassigned?",
      "Create a Confluence page with these release notes",
      "Summarise the comments on this ticket"
    ],
    fr: [
      "Quels tickets Jira du sprint ne sont toujours pas assignés ?",
      "Crée une page Confluence avec ces notes de version",
      "Résume les commentaires de ce ticket"
    ]
  },
  mcp: {
    url: "https://mcp.atlassian.com/v2/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.atlassian.com",
    privacy: "https://www.atlassian.com/legal/privacy-policy",
    terms: "https://www.atlassian.com/legal/cloud-terms-of-service"
  },
  registry: {
    name: "com.atlassian/atlassian-mcp-server",
    proof: "domain"
  },
  icon: {
    monogram: "At",
    color: "#0052CC",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M7.12 11.084a.683.683 0 00-1.16.126L.075 22.974a.703.703 0 00.63 1.018h8.19a.678.678 0 00.63-.39c1.767-3.65.696-9.203-2.406-12.52zM11.434.386a15.515 15.515 0 00-.906 15.317l3.95 7.9a.703.703 0 00.628.388h8.19a.703.703 0 00.63-1.017L12.63.38a.664.664 0 00-1.196.006z"
        }
      ],
      source: "https://simpleicons.org/?q=atlassian"
    }
  },
  reviewed: {
    on: "2026-11-04",
    probe: "oauth: 401 then metadata with a registration endpoint"
  }
};

// src/catalog/attio.json
var attio_default = {
  slug: "attio",
  name: "Attio",
  publisher: "Attio",
  category: "marketing",
  tagline: {
    en: "CRM records, notes, tasks and meetings",
    fr: "Fiches CRM, notes, tâches et réunions"
  },
  description: {
    en: "Lets your agents search, create and update people, companies and deals in your Attio workspace, read emails and call recordings, and manage notes and tasks. They can also merge records, change the data model and delete tasks, comments and views.",
    fr: "Vos agents cherchent, créent et mettent à jour les personnes, entreprises et affaires de votre espace Attio, lisent les e-mails et les enregistrements d’appels, et gèrent notes et tâches. Ils peuvent aussi fusionner des fiches, modifier le modèle de données et supprimer des tâches, commentaires et vues."
  },
  examples: {
    en: [
      "Who do we know at this company, and when did we last talk?",
      "Add a note with the outcome of today’s call",
      "Which deals have not moved for two weeks?"
    ],
    fr: [
      "Qui connaissons-nous dans cette entreprise, et de quand date le dernier échange ?",
      "Ajoute une note avec le résultat de l’appel du jour",
      "Quelles affaires n’ont pas bougé depuis deux semaines ?"
    ]
  },
  mcp: {
    url: "https://mcp.attio.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://attio.com",
    privacy: "https://attio.com/legal/privacy",
    terms: "https://attio.com/legal/services-agreement"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.attio.com/mcp/overview"
  },
  icon: {
    monogram: "At",
    color: "#FFFFFF",
    logo: {
      viewBox: "-5.49 -90.99 1034.98 1034.98",
      paths: [
        {
          d: "M758.968 184.073C780.932 216.709 780.932 269.622 758.968 302.258L714.824 367.851H850.036C870.919 367.851 890.947 380.177 905.713 402.119L1007.53 553.401C1029.49 586.037 1029.49 638.95 1007.53 671.586L908.497 818.732C893.731 840.673 873.703 853 852.82 853H668.298C647.415 853 627.387 840.673 612.621 818.732L512 669.222L411.379 818.732C396.613 840.673 376.585 853 355.702 853H171.18C150.297 853 130.269 840.673 115.503 818.732L16.473 671.586C-5.491 638.95 -5.491 586.037 16.473 553.401L365.851 34.268C380.618 12.327 400.646 0 421.528 0H602.472C623.354 0 643.382 12.327 658.149 34.268L758.968 184.073ZM630.911 83.616C620.807 68.603 604.426 68.603 594.323 83.616L256.68 585.311C246.577 600.324 246.577 624.664 256.68 639.676L345.764 772.043C355.867 787.056 372.248 787.056 382.352 772.043L719.994 270.348C730.097 255.336 730.097 230.996 719.994 215.983L630.911 83.616ZM879.469 452.944C869.366 437.931 852.985 437.931 842.882 452.944L753.798 585.311C743.695 600.324 743.695 624.664 753.798 639.676L842.882 772.043C852.985 787.056 869.366 787.056 879.469 772.043L968.553 639.676C978.656 624.664 978.656 600.324 968.553 585.311L879.469 452.944Z"
        }
      ],
      source: "https://attio.com/brand"
    }
  },
  palette: [
    "#1C1D1F",
    "#6F7178",
    "#E6E7E9"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; a real dynamic client registration with a local redirect was accepted (201)"
  }
};

// src/catalog/aws-knowledge.json
var aws_knowledge_default = {
  slug: "aws-knowledge",
  name: "AWS Knowledge",
  publisher: "Amazon Web Services",
  category: "code",
  tagline: {
    en: "AWS documentation and regional availability",
    fr: "Documentation AWS et disponibilité par région"
  },
  description: {
    en: "Gives your agents current AWS documentation: they search it, read pages, and check in which regions a service or resource is available. Works without an account and changes nothing in AWS. Requests are rate-limited.",
    fr: "Vos agents disposent de la documentation AWS à jour : ils la parcourent, lisent ses pages et vérifient dans quelles régions un service ou une ressource est disponible. Fonctionne sans compte et ne modifie rien dans AWS. Le nombre de requêtes est limité."
  },
  examples: {
    en: [
      "How do I set a lifecycle rule on an S3 bucket?",
      "Is this service available in the Paris region?",
      "Find the advice on reducing Lambda cold starts"
    ],
    fr: [
      "Comment poser une règle de cycle de vie sur un bucket S3 ?",
      "Ce service est-il disponible dans la région de Paris ?",
      "Trouve les conseils pour réduire les démarrages à froid de Lambda"
    ]
  },
  mcp: {
    url: "https://knowledge-mcp.global.api.aws",
    transport: "streamable-http"
  },
  auth: {
    type: "none"
  },
  links: {
    website: "https://aws.amazon.com",
    privacy: "https://aws.amazon.com/privacy/",
    terms: "https://aws.amazon.com/agreement/"
  },
  registry: {
    proof: "publisher",
    evidence: "https://aws.amazon.com/blogs/machine-learning/connect-amazon-quick-suite-to-enterprise-apps-and-agents-with-mcp/"
  },
  icon: {
    monogram: "Aw",
    color: "#232F3E",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        { d: "M6.763 10.036c0 .296.032.535.088.71.064.176.144.368.256.576.04.063.056.127.056.183 0 .08-.048.16-.152.24l-.503.335a.383.383 0 0 1-.208.072c-.08 0-.16-.04-.239-.112a2.47 2.47 0 0 1-.287-.375 6.18 6.18 0 0 1-.248-.471c-.622.734-1.405 1.101-2.347 1.101-.67 0-1.205-.191-1.596-.574-.391-.384-.59-.894-.59-1.533 0-.678.239-1.23.726-1.644.487-.415 1.133-.623 1.955-.623.272 0 .551.024.846.064.296.04.6.104.918.176v-.583c0-.607-.127-1.03-.375-1.277-.255-.248-.686-.367-1.3-.367-.28 0-.568.031-.863.103-.295.072-.583.16-.862.272a2.287 2.287 0 0 1-.28.104.488.488 0 0 1-.127.023c-.112 0-.168-.08-.168-.247v-.391c0-.128.016-.224.056-.28a.597.597 0 0 1 .224-.167c.279-.144.614-.264 1.005-.36a4.84 4.84 0 0 1 1.246-.151c.95 0 1.644.216 2.091.647.439.43.662 1.085.662 1.963v2.586zm-3.24 1.214c.263 0 .534-.048.822-.144.287-.096.543-.271.758-.51.128-.152.224-.32.272-.512.047-.191.08-.423.08-.694v-.335a6.66 6.66 0 0 0-.735-.136 6.02 6.02 0 0 0-.75-.048c-.535 0-.926.104-1.19.32-.263.215-.39.518-.39.917 0 .375.095.655.295.846.191.2.47.296.838.296zm6.41.862c-.144 0-.24-.024-.304-.08-.064-.048-.12-.16-.168-.311L7.586 5.55a1.398 1.398 0 0 1-.072-.32c0-.128.064-.2.191-.2h.783c.151 0 .255.025.31.08.065.048.113.16.16.312l1.342 5.284 1.245-5.284c.04-.16.088-.264.151-.312a.549.549 0 0 1 .32-.08h.638c.152 0 .256.025.32.08.063.048.12.16.151.312l1.261 5.348 1.381-5.348c.048-.16.104-.264.16-.312a.52.52 0 0 1 .311-.08h.743c.127 0 .2.065.2.2 0 .04-.009.08-.017.128a1.137 1.137 0 0 1-.056.2l-1.923 6.17c-.048.16-.104.263-.168.311a.51.51 0 0 1-.303.08h-.687c-.151 0-.255-.024-.32-.08-.063-.056-.119-.16-.15-.32l-1.238-5.148-1.23 5.14c-.04.16-.087.264-.15.32-.065.056-.177.08-.32.08zm10.256.215c-.415 0-.83-.048-1.229-.143-.399-.096-.71-.2-.918-.32-.128-.071-.215-.151-.247-.223a.563.563 0 0 1-.048-.224v-.407c0-.167.064-.247.183-.247.048 0 .096.008.144.024.048.016.12.048.2.08.271.12.566.215.878.279.319.064.63.096.95.096.502 0 .894-.088 1.165-.264a.86.86 0 0 0 .415-.758.777.777 0 0 0-.215-.559c-.144-.151-.416-.287-.807-.415l-1.157-.36c-.583-.183-1.014-.454-1.277-.813a1.902 1.902 0 0 1-.4-1.158c0-.335.073-.63.216-.886.144-.255.335-.479.575-.654.24-.184.51-.32.83-.415.32-.096.655-.136 1.006-.136.175 0 .359.008.535.032.183.024.35.056.518.088.16.04.312.08.455.127.144.048.256.096.336.144a.69.69 0 0 1 .24.2.43.43 0 0 1 .071.263v.375c0 .168-.064.256-.184.256a.83.83 0 0 1-.303-.096 3.652 3.652 0 0 0-1.532-.311c-.455 0-.815.071-1.062.223-.248.152-.375.383-.375.71 0 .224.08.416.24.567.159.152.454.304.877.44l1.134.358c.574.184.99.44 1.237.767.247.327.367.702.367 1.117 0 .343-.072.655-.207.926-.144.272-.336.511-.583.703-.248.2-.543.343-.886.447-.36.111-.734.167-1.142.167zM21.698 16.207c-2.626 1.94-6.442 2.969-9.722 2.969-4.598 0-8.74-1.7-11.87-4.526-.247-.223-.024-.527.272-.351 3.384 1.963 7.559 3.153 11.877 3.153 2.914 0 6.114-.607 9.06-1.852.439-.2.814.287.383.607zM22.792 14.961c-.336-.43-2.22-.207-3.074-.103-.255.032-.295-.192-.063-.36 1.5-1.053 3.967-.75 4.254-.399.287.36-.08 2.826-1.485 4.007-.215.184-.423.088-.327-.151.32-.79 1.03-2.57.695-2.994z" }
      ],
      source: "https://simpleicons.org/?q=amazon%20web%20services"
    }
  },
  palette: ["#232F3E", "#FF9900"],
  reviewed: {
    on: "2026-12-26",
    probe: "none: anonymous initialize answers 200"
  }
};

// src/catalog/base44.json
var base44_default = {
  slug: "base44",
  name: "Base44",
  publisher: "Base44",
  category: "code",
  tagline: {
    en: "Build and edit Base44 apps and their data",
    fr: "Créer et modifier des applications Base44 et leurs données"
  },
  description: {
    en: "Lets your agents create a Base44 app from a description, edit it, run commands in its sandbox, and read or write its data and data models, on your real projects. Base44 requires a Builder plan or higher to connect an agent.",
    fr: "Vos agents créent une application Base44 à partir d’une description, la modifient, lancent des commandes dans son bac à sable, et lisent ou écrivent ses données et leurs modèles, sur vos projets réels. Base44 exige l’offre Builder ou supérieure pour connecter un agent."
  },
  examples: {
    en: [
      "Build a small app to track our equipment loans",
      "Add a status field to the requests of my app",
      "How many records were created in my app this week?"
    ],
    fr: [
      "Crée une petite application pour suivre les prêts de matériel",
      "Ajoute un champ d’état aux demandes de mon application",
      "Combien d’enregistrements ont été créés cette semaine ?"
    ]
  },
  mcp: {
    url: "https://app.base44.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://base44.com",
    privacy: "https://base44.com/about-us/legal/privacy-policy",
    terms: "https://base44.com/about-us/legal/terms-of-service"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.base44.com/developers/backend/overview/mcp-server.md"
  },
  icon: {
    monogram: "B4",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 0 26 26",
      paths: [
        { d: "M22.2991 19.5C22.4428 19.5 22.5806 19.5571 22.6821 19.6587L23.3198 20.2963C23.4696 20.4461 23.4897 20.6829 23.3616 20.8518C20.9876 23.9798 17.2298 26 13 26C8.76501 26 5.00305 23.9749 2.62952 20.8403C2.50167 20.6714 2.52186 20.4349 2.67163 20.2851L3.29818 19.6586C3.39976 19.5571 3.53753 19.5 3.68118 19.5H22.2991Z", fill: "#FF6A00" },
        { d: "M13 0C20.1797 0 26 5.8203 26 13C26 13.4711 25.9747 13.9363 25.9258 14.3944C25.9105 14.5384 25.8447 14.6719 25.7423 14.7743L24.4571 16.0596C24.3352 16.1815 24.1698 16.25 23.9974 16.25H2.00257C1.83018 16.25 1.66485 16.1815 1.54295 16.0596L0.257606 14.7743C0.155245 14.6719 0.0894221 14.5384 0.0740615 14.3944C0.025174 13.9363 0 13.4711 0 13C0 5.8203 5.8203 0 13 0Z", fill: "#FF6A00" }
      ],
      source: "https://base44.com/"
    }
  },
  palette: ["#1E1E24", "#FF6A00", "#FFAE81"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/basecamp.json
var basecamp_default = {
  slug: "basecamp",
  name: "Basecamp",
  publisher: "37signals",
  category: "productivity",
  tagline: {
    en: "Projects, to-dos, cards and messages",
    fr: "Projets, tâches, cartes et messages"
  },
  description: {
    en: "Lets your agents read your Basecamp projects, to-dos, card tables, messages, documents and schedules, add and assign to-dos, move cards and draft updates, with the rights of your account. When you connect, you choose whether they may only read or also make changes.",
    fr: "Vos agents lisent vos projets Basecamp, leurs tâches, cartes, messages, documents et plannings, ajoutent et attribuent des tâches, déplacent des cartes et rédigent des points d’avancement, avec les droits de votre compte. À la connexion, vous choisissez s’ils peuvent seulement lire ou aussi modifier."
  },
  examples: {
    en: [
      "What is overdue on my plate?",
      "Turn these meeting notes into to-dos in the launch project",
      "Draft a Friday update from what we finished this week"
    ],
    fr: [
      "Qu’est-ce que j’ai en retard ?",
      "Transforme ces notes de réunion en tâches dans le projet de lancement",
      "Rédige le point du vendredi à partir de ce qui a été fini cette semaine"
    ]
  },
  mcp: {
    url: "https://mcp.basecamp.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://basecamp.com",
    privacy: "https://37signals.com/policies/privacy",
    terms: "https://37signals.com/policies/terms"
  },
  registry: {
    name: "com.basecamp/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Bc",
    color: "#FFFFFF",
    logo: {
      viewBox: "-0.03 -0.03 32.06 32.06",
      paths: [
        {
          d: "M16.001 2.563C24.13 2.563 30.609 12.263 31.919 21.16C31.991 21.651 32.028 21.896 31.975 22.366C31.943 22.653 31.754 23.306 31.628 23.565C31.421 23.991 31.307 24.122 31.081 24.385C27.946 28.029 22.077 29.438 16.001 29.438C9.924 29.438 4.055 28.029 0.919 24.385C0.693 24.122 0.58 23.991 0.372 23.565C0.246 23.306 0.057 22.653 0.025 22.366C-0.028 21.896 0.009 21.651 0.081 21.16C1.391 12.263 7.871 2.563 16.001 2.563ZM20.145 8.949C18.739 8.949 14.807 15.914 13.004 15.914C11.2 15.914 10.263 12.744 8.045 12.757C5.849 12.769 3.586 17.655 2.513 20.323C2.213 21.072 2.062 21.446 2.21 22.143S2.564 23.042 2.976 23.443C4.567 24.99 8.217 27.239 16 27.239C23.795 27.239 27.445 24.983 29.031 23.436C29.44 23.038 29.644 22.838 29.787 22.129C29.929 21.42 29.777 21.059 29.472 20.338C28.783 18.711 27.564 16.176 25.88 14.002C23.977 11.547 21.552 8.949 20.145 8.949Z"
        }
      ],
      source: "https://basecamp.com/assets/images/general/favicon.svg"
    }
  },
  palette: [
    "#1F8A36",
    "#4FB85C",
    "#A5D2F5"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; a real dynamic client registration with a local redirect was accepted (201)"
  }
};

// src/catalog/beehiiv.json
var beehiiv_default = {
  slug: "beehiiv",
  name: "beehiiv",
  publisher: "beehiiv",
  category: "marketing",
  tagline: {
    en: "Newsletters, subscribers and statistics",
    fr: "Newsletters, abonnés et statistiques"
  },
  description: {
    en: "Lets your agents read the figures of your beehiiv publication and, on paid plans, create and edit posts, segments, forms and automations. On the plans that allow it, they can schedule and send posts to your subscribers.",
    fr: "Vos agents lisent les chiffres de votre publication beehiiv et, avec une offre payante, créent et modifient des articles, segments, formulaires et automatisations. Avec les offres qui le permettent, ils peuvent programmer et envoyer des articles à vos abonnés."
  },
  examples: {
    en: [
      "Which posts had the best open rate this month?",
      "Write a draft post from these notes",
      "Build a segment of free subscribers who open every issue"
    ],
    fr: [
      "Quels articles ont eu le meilleur taux d’ouverture ce mois-ci ?",
      "Écris un brouillon d’article à partir de ces notes",
      "Crée un segment des abonnés gratuits qui ouvrent chaque numéro"
    ]
  },
  mcp: {
    url: "https://mcp.beehiiv.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.beehiiv.com",
    privacy: "https://www.beehiiv.com/privacy",
    terms: "https://www.beehiiv.com/tou"
  },
  registry: {
    name: "com.beehiiv/beehiiv",
    proof: "domain"
  },
  icon: {
    monogram: "Be",
    color: "#5B48CC",
    logo: {
      viewBox: "0 -8.37 325.52 325.52",
      paths: [
        {
          d: "M283.19 145.14H42.6C36.47 145.14 31.46 140.1 31.46 133.93V116.84C31.46 97.51 47.05 81.82 66.27 81.82H259.24C278.45 81.82 294.05 97.51 294.05 116.84V133.93C294.33 140.09 289.32 145.14 283.19 145.14ZM232.51 63.32H93.28C87.15 63.32 81.86 58.28 81.86 51.83C81.87 23.26 104.98 0 133.38 0H192.41C220.81 0 243.92 23.26 243.92 51.84C243.92 58.28 238.91 63.33 232.5 63.33ZM294.33 163.63H31.47C14.21 163.63 0 177.92 0 195.29S14.2 226.95 31.47 226.95H124.75C128.09 209.02 143.68 195.29 162.62 195.29S197.43 209.02 200.77 226.95H294.05C311.31 226.95 325.52 212.66 325.52 195.29S311.6 163.63 294.33 163.63ZM282.91 245.45H201.32V308.77H262.58C279.84 308.77 294.05 294.48 294.05 277.11V256.94C294.33 250.78 289.32 245.45 282.91 245.45ZM42.6 245.45C36.47 245.45 31.18 250.49 31.18 256.94V277.11C31.18 294.48 45.38 308.77 62.65 308.77H123.91V245.45H42.6Z"
        }
      ],
      source: "https://www.beehiiv.com"
    }
  },
  palette: [
    "#5B48CC",
    "#A654C5",
    "#FF5C9E"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; a real dynamic client registration with a local redirect was accepted (201)"
  }
};

// src/catalog/betterstack.json
var betterstack_default = {
  slug: "betterstack",
  name: "Better Stack",
  publisher: "Better Stack",
  category: "code",
  tagline: {
    en: "Uptime, incidents, logs and on-call",
    fr: "Disponibilité, incidents, journaux et astreinte"
  },
  description: {
    en: "Lets your agents check monitors and who is on call, query logs, manage dashboards, create and acknowledge incidents, and post status page updates, which your visitors see. They can also remove dashboards and charts.",
    fr: "Vos agents consultent les sondes et l’astreinte en cours, interrogent les journaux, gèrent les tableaux de bord, créent et acquittent des incidents, et publient sur la page d’état, visible de vos visiteurs. Ils peuvent aussi supprimer des tableaux de bord et des graphiques."
  },
  examples: {
    en: [
      "Which monitors are down right now?",
      "Find the HTTP 500 errors of the last hour in the logs",
      "Acknowledge this incident and add a comment about the fix"
    ],
    fr: [
      "Quelles sondes sont en échec en ce moment ?",
      "Trouve dans les journaux les erreurs HTTP 500 de la dernière heure",
      "Acquitte cet incident et commente le correctif"
    ]
  },
  mcp: {
    url: "https://mcp.betterstack.com",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://betterstack.com",
    privacy: "https://betterstack.com/privacy",
    terms: "https://betterstack.com/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://betterstack.com/docs/mcp.md"
  },
  icon: {
    monogram: "Bs",
    color: "#121826",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        { d: "m.7792 10.7479-.7654 6.6384a2.0957 2.0957 0 0 0 .696 1.8122l1.8965 1.672c.6494.5725 1.658.0145 1.5185-.84L2.6039 10.705c-.1723-1.056-1.7022-1.02-1.8247.0429Zm12.3733 8.714L8.63 6.431c-.5023-1.4472-2.6082-1.3845-3.0203.0898l-1.376 4.9234c-.156.559-.216.8822.0005 1.4212h.5225l1.8993 6.0694c.294.7324.9017 1.3009 1.6611 1.5538l2.8315.9435c1.2417.4137 2.4268-.7513 2.004-1.97zm10.6297-1.0332L15.7907 3.4433c-.6971-1.3072-2.5779-1.2727-3.227.0589l-1.9652 3.9555c-.2375.487-.1274.6608.07.9435.1585.2268.526.2447.6758.012.147-.2287.488-.2076.6058.0375l5.1379 10.687a2.735 2.735 0 0 0 2.1416 1.6016l2.7183.3476c1.4628.1924 2.5299-1.3539 1.8343-2.6582z" }
      ],
      source: "https://simpleicons.org/?q=better%20stack"
    }
  },
  palette: ["#5B63D3", "#7C87F7", "#0B0C14"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/bird.json
var bird_default = {
  slug: "bird",
  name: "Bird",
  publisher: "Bird",
  category: "marketing",
  tagline: {
    en: "Email, SMS, WhatsApp and voice messaging",
    fr: "E-mails, SMS, WhatsApp et voix"
  },
  description: {
    en: "Lets your agents work in your Bird workspace: send messages by email, SMS, WhatsApp and voice, check their delivery, and manage domains, numbers and templates. The agent can send messages, change records and delete them, within the access you grant.",
    fr: "Vos agents travaillent dans votre espace Bird : envoyer des messages par e-mail, SMS, WhatsApp et voix, suivre leur remise et gérer domaines, numéros et modèles. L’agent peut envoyer des messages, modifier des données et en supprimer, dans la limite des accès accordés."
  },
  examples: {
    en: [
      "Did yesterday’s order confirmation emails reach their recipients?",
      "Check the DNS records of my sending domain",
      "Send this appointment reminder by SMS to the number I give you"
    ],
    fr: [
      "Les e-mails de confirmation de commande d’hier sont-ils bien arrivés ?",
      "Vérifie les enregistrements DNS de mon domaine d’envoi",
      "Envoie ce rappel de rendez-vous par SMS au numéro que je te donne"
    ]
  },
  mcp: {
    url: "https://mcp.bird.com",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://bird.com",
    privacy: "https://bird.com/legal/privacy",
    terms: "https://bird.com/legal/website-terms-of-use"
  },
  registry: {
    name: "com.bird/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Bi",
    color: "#000000",
    logo: {
      viewBox: "6.85 6.95 18.29 18.29",
      paths: [
        {
          d: "M6.85625 10.3738H16.9455C16.9455 11.0035 16.4691 11.5165 15.8842 11.5165H6.85625C6.85625 12.3286 7.014 13.101 7.29983 13.8014H14.8222C14.8222 14.4311 14.3457 14.9436 13.7608 14.9436H7.91753C8.88677 16.3312 10.429 17.2292 12.1668 17.2292H15.3516C15.6456 17.2292 15.8842 17.4853 15.8842 17.8014C15.8842 18.1175 15.6456 18.3738 15.3516 18.3738H12.1668L8.61927 24.0889H15.6191C18.5577 24.0889 21.0529 22.0312 21.9243 19.184L23.1207 15.2813C23.5081 14.0142 24.2168 12.9035 25.1438 12.0611C24.7702 11.391 24.0918 10.9436 23.3156 10.9436C22.6026 10.9436 21.9703 11.3216 21.5847 11.904L18.9693 15.8491C18.874 15.9936 18.7155 16.0889 18.537 16.0889C18.2429 16.0889 18.005 15.8326 18.005 15.5165C18.005 15.3985 18.0373 15.2888 18.0934 15.1986L20.3026 11.6415C20.7374 10.9404 20.7783 10.0387 20.4085 9.29601C20.0394 8.55269 19.3201 8.0889 18.537 8.08889H6.85625V10.3738ZM23.3156 11.6611C23.5365 11.6611 23.7125 11.8535 23.7125 12.0889C23.715 12.3236 23.5365 12.5161 23.3156 12.5161C23.096 12.5161 22.9181 12.3249 22.9181 12.0889C22.9181 11.8529 23.096 11.6611 23.3156 11.6611Z"
        }
      ],
      source: "https://bird.com/favicon.svg"
    }
  },
  palette: [
    "#100F0C",
    "#FAFAF9",
    "#FF6700"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted on 2026-12-26"
  }
};

// src/catalog/blotato.json
var blotato_default = {
  slug: "blotato",
  name: "Blotato",
  publisher: "Blotato",
  category: "marketing",
  tagline: {
    en: "Publish and schedule posts on your social accounts",
    fr: "Publier et programmer des posts sur vos réseaux"
  },
  description: {
    en: "Lets your agents publish and schedule posts on the social accounts connected to Blotato, follow their results and set up automatic direct messages. They act on your own accounts. MCP access needs a paid Blotato plan.",
    fr: "Vos agents publient et programment des posts sur les réseaux reliés à Blotato, suivent leurs résultats et mettent en place des messages privés automatiques. Ils agissent sur vos propres comptes. L’accès MCP demande un abonnement Blotato payant."
  },
  examples: {
    en: [
      "Turn my notes into five LinkedIn posts, one each weekday at 8",
      "Rank my Instagram posts of the last 30 days by likes",
      "Which social accounts are connected?"
    ],
    fr: [
      "Tire de mes notes cinq posts LinkedIn, un par jour de semaine à 8 h",
      "Classe mes posts Instagram des 30 derniers jours par mentions J’aime",
      "Quels comptes sociaux sont reliés ?"
    ]
  },
  mcp: {
    url: "https://mcp.blotato.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.blotato.com",
    privacy: "https://www.blotato.com/privacy-policy",
    terms: "https://www.blotato.com/terms-of-service"
  },
  registry: {
    name: "com.blotato/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Bl",
    color: "#FFFFFF",
    image: {
      type: "webp",
      data: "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",
      source: "https://www.blotato.com/favicon.webp"
    }
  },
  palette: [
    "#3FC1C9",
    "#B48AD9",
    "#FFFFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: discovery passed; dynamic registration accepted in the first review of the day"
  }
};

// src/catalog/brex.json
var brex_default = {
  slug: "brex",
  name: "Brex",
  publisher: "Brex",
  category: "business",
  tagline: {
    en: "Expenses, cards, bills and banking transactions",
    fr: "Dépenses, cartes, factures et opérations bancaires"
  },
  description: {
    en: "Lets your agents review expenses, cards, bills and banking transactions in Brex. Within your role they can also approve or reject expenses and reimbursements, attach receipts, and create or cancel cards and spend limits. An admin first has to turn on the AI assistants beta in Brex.",
    fr: "Vos agents consultent dépenses, cartes, factures et opérations bancaires dans Brex. Selon votre rôle, ils peuvent aussi approuver ou refuser dépenses et remboursements, joindre des reçus, créer ou annuler cartes et plafonds. Un administrateur doit d’abord activer dans Brex la bêta des assistants IA."
  },
  examples: {
    en: [
      "Which of my card expenses still miss a receipt?",
      "How much did each department spend this quarter?",
      "Draft a reimbursement for this taxi receipt"
    ],
    fr: [
      "À quelles dépenses par carte manque-t-il un reçu ?",
      "Combien chaque service a-t-il dépensé ce trimestre ?",
      "Prépare un remboursement pour ce reçu de taxi"
    ]
  },
  mcp: {
    url: "https://api.brex.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.brex.com",
    privacy: "https://www.brex.com/legal/privacy",
    terms: "https://www.brex.com/legal/platform-agreement"
  },
  registry: {
    proof: "publisher",
    evidence: "https://developer.brex.com/docs/mcp"
  },
  icon: {
    monogram: "Bx",
    color: "#212121",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M18.69 2.319a3.868 3.868 0 0 0-3.108 1.547l-.759 1.007a1.658 1.658 0 0 1-1.313.656H0V21.68h5.296a3.87 3.87 0 0 0 3.108-1.547l.759-1.006a1.656 1.656 0 0 1 1.313-.657H24V2.319h-5.31Zm1.108 11.949h-5.66a3.87 3.87 0 0 0-3.108 1.547l-.759 1.007a1.658 1.658 0 0 1-1.313.656H4.202V9.731h5.661a3.868 3.868 0 0 0 3.107-1.547l.759-1.006a1.658 1.658 0 0 1 1.313-.657h4.771l-.015 7.747Z"
        }
      ],
      source: "https://simpleicons.org/?q=brex"
    }
  },
  palette: ["#FF3D00", "#212121"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic registration 201 with the localhost callback"
  }
};

// src/catalog/brightdata.json
var brightdata_default = {
  slug: "brightdata",
  name: "Bright Data",
  publisher: "Bright Data",
  category: "research",
  tagline: {
    en: "Search the web and read pages at scale",
    fr: "Chercher sur le web et lire des pages en nombre"
  },
  description: {
    en: "Lets your agents search Google or Bing, fetch pages as Markdown, run ready-made scrapers on known sites and query datasets. Usage is billed to your Bright Data account beyond the free allowance.",
    fr: "Vos agents cherchent sur Google ou Bing, récupèrent des pages en Markdown, lancent des extracteurs prêts à l’emploi sur des sites connus et interrogent des jeux de données. Au-delà du quota gratuit, l’usage est facturé sur votre compte Bright Data."
  },
  examples: {
    en: [
      "Search for reviews of this product and summarise them",
      "Read these five pages and compare their prices",
      "Is there a ready scraper for this site?"
    ],
    fr: [
      "Cherche des avis sur ce produit et résume-les",
      "Lis ces cinq pages et compare leurs prix",
      "Existe-t-il un extracteur prêt pour ce site ?"
    ]
  },
  mcp: {
    url: "https://mcp.brightdata.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://brightdata.com",
    privacy: "https://brightdata.com/privacy",
    terms: "https://brightdata.com/license"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.brightdata.com/products/mcp-server/remote/quickstart"
  },
  icon: {
    monogram: "BD",
    color: "#3D7FFC",
    logo: {
      viewBox: "87 0 97.6 97.6",
      paths: [
        {
          d: "M134.073 0C132.042 3.92378 139.136 9.62486 140.797 11.2772C141.946 9.39975 142.997 8.22548 143.95 7.75403C142.371 10.858 144.094 13.6804 144.52 16.4965C145.379 22.4167 142.082 27.7739 136.36 29.0444C132.211 29.8892 128.206 29.4699 125.342 26.0842C122.478 22.8425 122.052 19.0375 123.625 15.0887C124.628 12.6918 125.342 10.4386 123.913 7.76008L123.907 7.75403C125.768 8.4612 126.627 9.58761 127.486 11.1396C128.914 10.2948 129.629 9.02444 129.917 7.61643C130.205 6.20208 130.494 4.79368 130.92 3.38558C131.497 1.97131 132.355 0.844826 134.073 0Z"
        },
        {
          d: "M143.93 89.5469L151.444 90.623V97.5484H120.111V90.623L127.72 89.6477V49.4839L120.705 47.7984V40.0927L143.93 37.1613V89.5469Z"
        }
      ],
      source: "https://brightdata.com"
    }
  },
  palette: [
    "#3D7FFC",
    "#76A5FF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic registration of client TIMON accepted (201)"
  }
};

// src/catalog/browserless.json
var browserless_default = {
  slug: "browserless",
  name: "Browserless",
  publisher: "Browserless",
  category: "automation",
  tagline: {
    en: "A cloud browser for reading and driving web pages",
    fr: "Un navigateur dans le cloud pour lire et piloter des pages web"
  },
  description: {
    en: "Lets your agents scrape, search and crawl the web, take screenshots and PDFs, and drive a cloud browser that clicks, types and submits forms. They can also read your Browserless usage. With the Stripe Link option, they can pay at a checkout.",
    fr: "Vos agents extraient, cherchent et parcourent le web, font des captures et des PDF, et pilotent un navigateur dans le cloud qui clique, saisit et envoie des formulaires. Ils lisent aussi votre consommation. Avec l’option Stripe Link, ils peuvent payer en ligne."
  },
  examples: {
    en: [
      "Get the content of this page as Markdown",
      "Save this web page as a PDF",
      "Open this site, fill the search form and list the results"
    ],
    fr: [
      "Donne-moi le contenu de cette page en Markdown",
      "Enregistre cette page web en PDF",
      "Ouvre ce site, remplis la recherche et liste les résultats"
    ]
  },
  mcp: {
    url: "https://mcp.browserless.io/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.browserless.io",
    privacy: "https://www.browserless.io/privacy-policy",
    terms: "https://www.browserless.io/terms-of-service"
  },
  registry: {
    name: "io.browserless/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Br",
    color: "#000000",
    logo: {
      viewBox: "0 0 1024 1024",
      paths: [
        {
          d: "m243.9 0c0.3 0.1 26.4 15 115.1 66.5v411.8c0 391.6 0.1 411.7 1.8 411.2 0.9-0.3 69.7-34 304.1-149l0.1-61.8c0-48.9-0.3-61.6-1.3-61.3-0.6 0.2-43.6 20-95.5 44-51.8 24-94.4 43.5-94.7 43.3-0.2-0.1-0.3-128.3 0-569.6l115.5 68 1.1 256.4 191.4 111.4 0.5 243.6-213.1 104.5c-117.2 57.5-213.9 104.6-214.8 104.8-0.9 0.2-26.5-16.3-112.2-73.3l0.1-296.5c0-163.1 0.3-376.9 0.7-475.2 0.3-98.4 0.9-178.8 1.2-178.8z"
        }
      ],
      source: "https://www.browserless.io/favicon.svg"
    }
  },
  palette: [
    "#000000",
    "#3E98C7"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic registration of client TIMON accepted (201)"
  }
};

// src/catalog/buffer.json
var buffer_default = {
  slug: "buffer",
  name: "Buffer",
  publisher: "Buffer",
  category: "marketing",
  tagline: {
    en: "Schedule social posts and follow their results",
    fr: "Programmer des posts et suivre leurs résultats"
  },
  description: {
    en: "Lets your agents read your channels, queue and drafts, capture ideas, upload media and pull post analytics. They can publish, schedule, edit and delete posts on your social accounts.",
    fr: "Vos agents lisent vos canaux, votre file d’attente et vos brouillons, notent des idées, envoient des médias et relèvent les statistiques. Ils peuvent publier, programmer, modifier et supprimer des posts sur vos réseaux."
  },
  examples: {
    en: [
      "What is waiting in my queue this week?",
      "Schedule this text on LinkedIn for Tuesday at 9",
      "Which of last month’s posts got the most engagement?"
    ],
    fr: [
      "Qu’y a-t-il dans ma file d’attente cette semaine ?",
      "Programme ce texte sur LinkedIn mardi à 9 h",
      "Quels posts du mois dernier ont le plus fait réagir ?"
    ]
  },
  mcp: {
    url: "https://mcp.buffer.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://buffer.com",
    privacy: "https://buffer.com/privacy",
    terms: "https://buffer.com/terms"
  },
  registry: {
    name: "com.buffer/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Bu",
    color: "#231F20",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M1.371 5.476L11.943 0l10.686 5.476-10.686 5.495zm3.36 4.81l7.212 3.547 7.288-3.547 3.398 1.655-10.686 5.202L1.371 11.94zm0 6.171l7.212 3.911 7.288-3.91 3.398 1.815L11.943 24 1.371 18.273z"
        }
      ],
      source: "https://simpleicons.org/?q=buffer"
    }
  },
  palette: [
    "#231F20",
    "#B0EC9C",
    "#9FEAE2"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic registration of client TIMON accepted (201)"
  }
};

// src/catalog/buildkite.json
var buildkite_default = {
  slug: "buildkite",
  name: "Buildkite",
  publisher: "Buildkite",
  category: "code",
  tagline: {
    en: "Pipelines, builds and job logs",
    fr: "Pipelines, builds et journaux de jobs"
  },
  description: {
    en: "Lets your agents follow your Buildkite pipelines, read job logs and investigate failed builds. They can also create and update resources, and start, retry or cancel builds, which runs your pipeline commands, deployments included.",
    fr: "Vos agents suivent vos pipelines Buildkite, lisent les journaux des jobs et cherchent pourquoi un build échoue. Ils peuvent aussi créer et modifier des ressources, et lancer, relancer ou annuler des builds, ce qui exécute les commandes du pipeline, déploiements compris."
  },
  examples: {
    en: [
      "Why did the last build on main fail?",
      "Which jobs take the longest in this pipeline?",
      "Retry the failed job of this build"
    ],
    fr: [
      "Pourquoi le dernier build sur main a-t-il échoué ?",
      "Quels jobs sont les plus longs dans ce pipeline ?",
      "Relance le job en échec de ce build"
    ]
  },
  mcp: {
    url: "https://mcp.buildkite.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://buildkite.com",
    privacy: "https://buildkite.com/about/legal/privacy-policy/",
    terms: "https://buildkite.com/about/legal/terms-of-service/"
  },
  registry: {
    name: "io.github.buildkite/buildkite-mcp-server",
    proof: "documented",
    evidence: "https://buildkite.com/docs/apis/mcp-server"
  },
  icon: {
    monogram: "Bk",
    color: "#030718",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        { d: "M23.613 8.143l-7.668-3.856v7.712l7.668-3.855zM8.166 15.857V8.143L.387 4.287V12l7.78 3.857zM.183 3.958a.382.382 0 01.377-.017l7.606 3.771 7.607-3.771a.386.386 0 01.346 0l7.668 3.857a.386.386 0 01.213.345v7.71a.388.388 0 01-.213.346l-7.668 3.86a.389.389 0 01-.562-.345v-7.09l-7.219 3.58a.392.392 0 01-.344 0L.215 12.346A.387.387 0 010 12V4.287a.385.385 0 01.183-.329z", fill: "#14CC80" }
      ],
      source: "https://simpleicons.org/?q=buildkite"
    }
  },
  palette: ["#030718", "#14CC80", "#30F2A2"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/bulkpublish.json
var bulkpublish_default = {
  slug: "bulkpublish",
  name: "BulkPublish",
  publisher: "BulkPublish",
  category: "marketing",
  tagline: {
    en: "Publish to many social networks and answer the replies",
    fr: "Publier sur plusieurs réseaux et répondre aux réactions"
  },
  description: {
    en: "Lets your agents manage channels, media, schedules and analytics, and handle comments and messages. They can publish, schedule and delete posts on up to 15 networks, and reply on your behalf.",
    fr: "Vos agents gèrent canaux, médias, programmations et statistiques, et suivent commentaires et messages. Ils peuvent publier, programmer et supprimer des posts sur 15 réseaux au plus, et répondre en votre nom."
  },
  examples: {
    en: [
      "Schedule this announcement on all my channels for Monday",
      "Which conversations are still unanswered?",
      "What are my best times to post?"
    ],
    fr: [
      "Programme cette annonce sur tous mes canaux lundi",
      "Quelles conversations attendent encore une réponse ?",
      "Quels sont mes meilleurs créneaux de publication ?"
    ]
  },
  mcp: {
    url: "https://mcp.bulkpublish.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.bulkpublish.com",
    privacy: "https://www.bulkpublish.com/privacy/",
    terms: "https://www.bulkpublish.com/terms/"
  },
  registry: {
    name: "io.github.azeemkafridi/bulkpublish",
    proof: "documented",
    evidence: "https://www.bulkpublish.com/integrations/mcp-server/"
  },
  icon: {
    monogram: "Bu",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 -146 766 766",
      paths: [
        {
          d: "M69.009 125.779V0H0V258.784C0.116251 304.915 19.0112 348.279 54.3126 379.37C89.3259 410.208 136.018 425.268 186.756 425.268C250.52 425.268 305.156 385.755 335.582 359.846C340.104 355.995 344.417 352.158 348.495 348.4V473.568H417.504V348.4C421.583 352.158 425.896 355.995 430.418 359.846C460.844 385.755 515.48 425.268 579.244 425.268C629.982 425.268 676.674 410.208 711.687 379.37C747.098 348.182 766 304.644 766 258.352C766 212.061 747.098 168.523 711.687 137.335C676.674 106.497 629.982 91.4369 579.244 91.4369C515.48 91.4369 460.844 130.95 430.418 156.859C413.37 171.376 399.302 185.695 389.523 196.318C387.106 198.945 384.926 201.373 383 203.556C381.074 201.373 378.894 198.945 376.477 196.318C366.698 185.695 352.63 171.376 335.582 156.859C305.156 130.95 250.52 91.4369 186.756 91.4369C142.821 91.4369 101.921 102.729 69.009 125.779ZM69.009 258.784V258.352C69.009 204.28 112.199 160.446 186.756 160.446C260.159 160.446 336.599 255.344 338.949 258.283L338.896 258.352L338.949 258.421C336.608 261.35 260.164 356.259 186.756 356.259C121.519 356.259 80.2971 322.699 71.0105 278.084C69.7116 271.846 69.0377 265.392 69.009 258.784ZM427.049 258.283C429.392 255.352 505.838 160.446 579.244 160.446C653.801 160.446 696.991 204.28 696.991 258.352C696.991 312.425 653.801 356.259 579.244 356.259C505.833 356.259 429.384 261.341 427.049 258.421L427.104 258.352L427.049 258.283Z",
          fill: "#FF5601"
        }
      ],
      source: "https://www.bulkpublish.com/assets/logo.svg"
    }
  },
  palette: [
    "#FF5601",
    "#FF7834"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic registration of client TIMON accepted (201)"
  }
};

// src/catalog/calendly.json
var calendly_default = {
  slug: "calendly",
  name: "Calendly",
  publisher: "Calendly",
  category: "productivity",
  tagline: {
    en: "Event types, availability and bookings",
    fr: "Types de rendez-vous, disponibilités et réservations"
  },
  description: {
    en: "Lets your agents read your Calendly event types and free slots, change your availability, create scheduling links, and book or cancel meetings on your behalf.",
    fr: "Vos agents lisent vos types de rendez-vous et créneaux libres Calendly, modifient vos disponibilités, créent des liens de réservation, et réservent ou annulent des rendez-vous en votre nom."
  },
  examples: {
    en: [
      "Which 30-minute slots are open next week?",
      "Create a single-use booking link for this candidate",
      "Cancel my 2 pm meeting tomorrow"
    ],
    fr: [
      "Quels créneaux de 30 minutes sont libres la semaine prochaine ?",
      "Crée un lien de réservation à usage unique pour cette candidature",
      "Annule mon rendez-vous de 14 h demain"
    ]
  },
  mcp: {
    url: "https://mcp.calendly.com",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://calendly.com",
    privacy: "https://calendly.com/legal/privacy-notice",
    terms: "https://calendly.com/legal/customer-terms-conditions"
  },
  registry: {
    proof: "publisher",
    evidence: "https://developer.calendly.com/docs/mcp/calendly-mcp-server"
  },
  icon: {
    monogram: "Ca",
    color: "#4793EB",
    logo: {
      viewBox: "0 0 32 32",
      paths: [
        {
          d: "M16 28.578C7.697 28.578 3.422 25.488 3.422 16C3.422 6.513 7.696 3.422 16 3.422C24.304 3.422 28.578 6.512 28.578 16C28.578 25.489 24.304 28.578 16 28.578ZM22.851 9.186C18.464 4.799 11.841 4.31 8.057 8.094C4.274 11.877 4.763 18.501 9.15 22.887C13.536 27.274 20.159 27.762 23.943 23.979C27.726 20.195 27.237 13.572 22.851 9.186L22.851 9.186ZM16 20.338C17.769 20.338 19.272 19.125 19.817 17.437C19.865 17.286 20.004 17.184 20.162 17.184H22.049C22.211 17.184 22.335 17.325 22.317 17.486C21.901 21.185 19.765 22.436 16 22.436C11.78 22.436 9.608 20.864 9.608 16.036C9.608 11.208 11.779 9.636 16 9.636C19.766 9.636 21.901 10.888 22.317 14.587C22.335 14.748 22.211 14.889 22.049 14.889H20.162C20.004 14.889 19.865 14.787 19.817 14.636C19.272 12.948 17.769 11.735 16 11.735C13.772 11.735 11.965 13.66 11.965 16.036C11.965 18.412 13.772 20.338 16 20.338V20.338Z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://calendly.com/media/favicon/icon.svg"
    }
  },
  palette: [
    "#006BFF",
    "#529EF5",
    "#0B3558"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; a real dynamic client registration with a local redirect was accepted (201)"
  }
};

// src/catalog/canva.json
var canva_default = {
  slug: "canva",
  name: "Canva",
  publisher: "Canva",
  category: "design",
  tagline: {
    en: "Designs, presentations and brand assets",
    fr: "Designs, présentations et éléments de marque"
  },
  description: {
    en: "Lets your agents search, create and edit your Canva designs, fill templates, and export a design as an image or a PDF.",
    fr: "Vos agents cherchent, créent et modifient vos designs Canva, remplissent des modèles et exportent un design en image ou en PDF."
  },
  examples: {
    en: [
      "Create a social post from my brand template",
      "Find the presentation I made for the quarterly review",
      "Export this design as a PDF"
    ],
    fr: [
      "Crée un post pour les réseaux depuis mon modèle de marque",
      "Retrouve la présentation faite pour la revue trimestrielle",
      "Exporte ce design en PDF"
    ]
  },
  mcp: {
    url: "https://mcp.canva.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.canva.com",
    privacy: "https://www.canva.com/policies/privacy-policy/",
    terms: "https://www.canva.com/policies/terms-of-use/"
  },
  registry: {
    name: "com.canva.mcp/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Ca",
    color: "#00C4CC",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zM6.962 7.68c.754 0 1.337.549 1.405 1.2.069.583-.171 1.097-.822 1.406-.343.171-.48.172-.549.069-.034-.069 0-.137.069-.206.617-.514.617-.926.548-1.508-.034-.378-.308-.618-.583-.618-1.2 0-2.914 2.674-2.674 4.629.103.754.549 1.646 1.509 1.646.308 0 .65-.103.96-.24.5-.264.799-.47 1.097-.8-.073-.885.704-2.046 1.851-2.046.515 0 .926.205.96.583.068.514-.377.582-.514.582s-.378-.034-.378-.17c-.034-.138.309-.07.275-.378-.035-.206-.24-.274-.446-.274-.72 0-1.131.994-1.029 1.611.035.275.172.549.447.549.205 0 .514-.31.617-.755.068-.308.343-.514.583-.514.102 0 .17.034.205.171v.138c-.034.137-.137.548-.102.651 0 .069.034.171.17.171.092 0 .436-.18.777-.459.117-.59.253-1.298.253-1.357.034-.24.137-.48.617-.48.103 0 .171.034.205.171v.138l-.136.617c.445-.583 1.097-.994 1.508-.994.172 0 .309.102.309.274 0 .103 0 .274-.069.446-.137.377-.309.96-.412 1.474 0 .137.035.274.207.274.171 0 .685-.206 1.096-.754l.007-.004c-.002-.068-.007-.134-.007-.202 0-.411.035-.754.104-.994.068-.274.411-.514.617-.514.103 0 .205.069.205.171 0 .035 0 .103-.034.137-.137.446-.24.857-.24 1.269 0 .24.034.582.102.788 0 .034.035.069.07.069.068 0 .548-.445.89-1.028-.308-.206-.48-.549-.48-.96 0-.72.446-1.097.858-1.097.343 0 .617.24.617.72 0 .308-.103.65-.274.96h.102a.77.77 0 0 0 .584-.24.293.293 0 0 1 .134-.117c.335-.425.83-.74 1.41-.74.48 0 .924.205.959.582.068.515-.378.618-.515.618l-.002-.002c-.138 0-.377-.035-.377-.172 0-.137.309-.068.274-.376-.034-.206-.24-.275-.446-.275-.686 0-1.13.891-1.028 1.611.034.275.171.583.445.583.206 0 .515-.308.652-.754.068-.274.343-.514.583-.514.103 0 .17.034.205.171 0 .069 0 .206-.137.652-.17.308-.171.48-.137.617.034.274.171.48.309.583.034.034.068.102.068.102 0 .069-.034.138-.137.138-.034 0-.068 0-.103-.035-.514-.205-.72-.548-.789-.891-.205.24-.445.377-.72.377-.445 0-.89-.411-.96-.926a1.609 1.609 0 0 1 .075-.649c-.203.13-.422.203-.623.203h-.17c-.447.652-.927 1.098-1.27 1.303a.896.896 0 0 1-.377.104c-.068 0-.171-.035-.205-.104-.095-.152-.156-.392-.193-.667-.481.527-1.145.805-1.453.805-.343 0-.548-.206-.582-.55v-.376c.102-.754.377-1.2.377-1.337a.074.074 0 0 0-.069-.07c-.24 0-1.028.824-1.166 1.373l-.103.445c-.068.309-.377.515-.582.515-.103 0-.172-.035-.206-.172v-.137l.046-.233c-.435.31-.87.508-1.075.508-.308 0-.48-.172-.514-.412-.206.274-.445.412-.754.412-.352 0-.696-.24-.862-.593-.244.275-.523.553-.852.764-.48.309-1.028.549-1.68.549-.582 0-1.097-.309-1.371-.583-.412-.377-.651-.96-.686-1.509-.205-1.68.823-3.84 2.4-4.8.378-.205.755-.343 1.132-.343zm9.77 3.291c-.104 0-.172.172-.172.343 0 .274.137.583.309.755a1.74 1.74 0 0 0 .102-.583c0-.343-.137-.515-.24-.515z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://simpleicons.org/?q=canva"
    }
  },
  reviewed: {
    on: "2026-11-04",
    probe: "oauth: 401 then metadata and dynamic client registration accepted"
  }
};

// src/catalog/cartesia.json
var cartesia_default = {
  slug: "cartesia",
  name: "Cartesia",
  publisher: "Cartesia",
  category: "automation",
  tagline: {
    en: "Speech, voices and voice agents",
    fr: "Synthèse vocale, voix et agents vocaux"
  },
  description: {
    en: "Lets your agents turn text into speech, transcribe audio, pick or clone voices, and build and test Cartesia voice agents. The agent can place calls, provision phone numbers, and delete voices, agents and documents. Usage is billed to your Cartesia account.",
    fr: "Vos agents transforment un texte en voix, transcrivent de l’audio, choisissent ou clonent des voix, et créent et testent des agents vocaux Cartesia. L’agent peut passer des appels, activer des numéros et supprimer voix, agents et documents. L’usage est facturé sur votre compte."
  },
  examples: {
    en: [
      "Read this text aloud in a warm English voice",
      "Transcribe this audio recording",
      "Build a voice agent that books appointments, and give me the link to try it"
    ],
    fr: [
      "Lis ce texte à voix haute avec une voix française chaleureuse",
      "Transcris cet enregistrement audio",
      "Crée un agent vocal qui prend des rendez-vous et donne-moi le lien pour l’essayer"
    ]
  },
  mcp: {
    url: "https://mcp.cartesia.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.cartesia.ai",
    privacy: "https://www.cartesia.ai/legal/privacy",
    terms: "https://www.cartesia.ai/legal/terms"
  },
  registry: {
    name: "ai.cartesia/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Ca",
    color: "#309D4B",
    logo: {
      viewBox: "0 -3.54 89.13 89.13",
      paths: [
        {
          d: "M89.1256 28.6346V51.252H77.9183L76.4474 49.2161L72.9215 44.3358L70.5208 41.0131L66.4165 35.3331L67.6578 41.0131L69.4514 49.2161L69.8956 51.252L71.245 57.4192L72.9215 65.092L73.0376 65.6225L74.8301 73.8241L76.6237 82.0274H51.3153L49.5216 73.8241L48.6137 69.6692L47.7291 65.6225L45.9355 57.4192L44.5874 51.252L43.2394 57.4192L41.4457 65.6225L40.5122 69.8934L39.6532 73.8241L37.8595 82.0274H12.5021L14.2958 73.8241L16.0393 65.8445V65.8435L16.2042 65.7215L16.339 65.6225L24.3069 59.7214L27.4162 57.4192L32.4095 53.7207L35.7439 51.252H0V28.6346H24.1731L24.3069 28.0255L25.0544 24.6081L26.8469 16.405L28.6406 8.2019L30.4331 0H58.6925L60.485 8.2019L60.8605 9.9186L56.7162 12.9875L52.1007 16.405L48.6137 18.9878L41.0246 24.6081L40.5122 24.987L35.5868 28.6346H89.1256Z",
          fill: "#F4F4F1"
        }
      ],
      source: "https://www.cartesia.ai/favicon.svg"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted on 2026-12-26"
  }
};

// src/catalog/circleback.json
var circleback_default = {
  slug: "circleback",
  name: "Circleback",
  publisher: "Circleback",
  category: "productivity",
  tagline: {
    en: "Meeting notes, transcripts and action items",
    fr: "Comptes rendus, transcriptions et actions"
  },
  description: {
    en: "Lets your agents search your Circleback meetings, transcripts, calendar and connected email, and create or update notes, action items, tags and folders. They can share meetings and folders, including by public link, and delete action items, tags and folders.",
    fr: "Vos agents cherchent dans vos réunions, transcriptions, agenda et e-mails reliés à Circleback, et créent ou modifient notes, actions, étiquettes et dossiers. Ils peuvent partager réunions et dossiers, y compris par lien public, et supprimer des actions, étiquettes et dossiers."
  },
  examples: {
    en: [
      "What did we decide with this client last week?",
      "List my pending action items",
      "Create an action item to send the quote"
    ],
    fr: [
      "Qu’avons-nous décidé avec ce client la semaine dernière ?",
      "Liste mes actions en attente",
      "Crée une action pour envoyer le devis"
    ]
  },
  mcp: {
    url: "https://circleback.ai/api/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://circleback.ai",
    privacy: "https://circleback.ai/privacy",
    terms: "https://circleback.ai/terms"
  },
  registry: {
    name: "ai.circleback/circleback",
    proof: "domain"
  },
  icon: {
    monogram: "Cb",
    color: "#FFFFFF",
    image: {
      type: "webp",
      data: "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",
      source: "https://circleback.ai/apple-touch-icon.png"
    }
  },
  palette: [
    "#F24E1D",
    "#4262FF",
    "#FFB59E"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; a real dynamic client registration with a local redirect was accepted (201)"
  }
};

// src/catalog/clarify.json
var clarify_default = {
  slug: "clarify",
  name: "Clarify",
  publisher: "Clarify",
  category: "marketing",
  tagline: {
    en: "CRM records, meetings and campaigns",
    fr: "Fiches CRM, réunions et campagnes"
  },
  description: {
    en: "Lets your agents search and update your Clarify CRM: people, companies, deals, tasks, lists and meeting notes. They can also delete records, manage access, prepare email drafts and campaigns, and change calendar events.",
    fr: "Vos agents consultent et mettent à jour votre CRM Clarify : contacts, entreprises, affaires, tâches, listes et comptes rendus. Ils peuvent aussi supprimer des fiches, gérer les accès, préparer brouillons et campagnes d’e-mails et modifier le calendrier."
  },
  examples: {
    en: [
      "Which deals have had no activity for two weeks?",
      "Create follow-up tasks for today’s meetings",
      "Draft a follow-up email to the contact of this deal"
    ],
    fr: [
      "Quelles affaires n’ont eu aucune activité depuis deux semaines ?",
      "Crée les tâches de suivi des réunions du jour",
      "Rédige un brouillon de relance pour le contact de cette affaire"
    ]
  },
  mcp: {
    url: "https://api.clarify.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.clarify.ai",
    privacy: "https://www.clarify.ai/privacy",
    terms: "https://www.clarify.ai/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.clarify.ai/en/articles/13367278-clarify-mcp"
  },
  icon: {
    monogram: "Cl",
    color: "#121F31",
    logo: {
      viewBox: "0 2.5 23.25 23.25",
      paths: [
        {
          d: "M0.000245571 12.2556C0.183873 11.0494 0.554774 9.91167 1.08453 8.85829C1.14001 8.74797 1.26794 8.69583 1.38561 8.73338L5.89886 10.1735C6.13426 10.2486 6.32797 9.97825 6.18106 9.77965L3.4005 6.02068C3.32542 5.91919 3.33588 5.77782 3.42701 5.69044C4.24125 4.90974 5.16983 4.24464 6.18561 3.72208C6.29509 3.66576 6.42878 3.69849 6.50196 3.79746L9.29535 7.57523C9.44134 7.77267 9.75479 7.66945 9.75479 7.42393V2.77854C9.75479 2.6531 9.84617 2.54606 9.9705 2.52901C10.5025 2.45606 11.0458 2.41821 11.5981 2.41821C17.3629 2.41821 22.1382 6.41142 23.1236 11.819C23.1516 11.9727 23.0321 12.1126 22.8759 12.1126H16.8706C16.7658 12.1126 16.6722 12.048 16.6307 11.9518C15.8172 10.0612 13.913 8.73361 11.6918 8.73358C8.73172 8.73358 6.33123 11.0913 6.3312 13.9987C6.3312 16.9062 8.73171 19.2639 11.6918 19.2639C13.9749 19.2638 15.9231 17.8613 16.6963 15.8863C16.6965 15.8857 16.6973 15.8855 16.6978 15.8859C16.698 15.8861 16.6982 15.8862 16.6985 15.8862H22.873C23.0303 15.8862 23.1501 16.0278 23.1203 16.1821C22.0866 21.5354 17.321 25.5819 11.5981 25.5819C10.4171 25.5819 9.98998 25.5154 9.83788 25.4734C9.78213 25.4579 9.75598 25.4081 9.75598 25.3503V20.5759C9.75598 20.3304 9.44259 20.2271 9.29657 20.4245L6.50197 24.2024C6.42878 24.3013 6.29508 24.3342 6.18635 24.2765C5.28181 23.7965 4.19103 22.9845 3.43733 22.309C3.34097 22.2226 3.32791 22.0774 3.40485 21.9734L6.18105 18.2204C6.32797 18.0218 6.13426 17.7515 5.89886 17.8266L1.35649 19.2759C1.25233 19.3091 1.13964 19.2718 1.08369 19.1779C0.86642 18.8134 0.341064 17.7867 0.0343988 15.9578C0.0136996 15.8344 0.0877871 15.715 0.207069 15.6769L4.70367 14.2413C4.93992 14.1659 4.93989 13.8317 4.70362 13.7563L0.000245571 12.2556C0.000670637 12.2528 -0.000181509 12.2584 0.000245571 12.2556Z",
          fill: "#11D79F"
        }
      ],
      source: "https://www.clarify.ai/"
    }
  },
  palette: [
    "#121F31",
    "#11D79F",
    "#1C8869"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/clerk.json
var clerk_default = {
  slug: "clerk",
  name: "Clerk",
  publisher: "Clerk",
  category: "code",
  tagline: {
    en: "Applications, users and sign-in settings",
    fr: "Applications, utilisateurs et réglages de connexion"
  },
  description: {
    en: "Lets your agents manage your Clerk applications: settings, users, organisations, domains and logs, plus SDK code snippets. Configuration changes apply to the live instance at once, sessions can be revoked, and support tickets can be sent in your name.",
    fr: "Vos agents gèrent vos applications Clerk : réglages, utilisateurs, organisations, domaines et journaux, avec des exemples de code du SDK. Les réglages changent aussitôt sur l’instance en service, des sessions peuvent être révoquées et des tickets d’assistance envoyés en votre nom."
  },
  examples: {
    en: [
      "How many users signed up this week?",
      "Show how to protect a route with Clerk in Next.js",
      "Rename the staging application"
    ],
    fr: [
      "Combien d’utilisateurs se sont inscrits cette semaine ?",
      "Montre comment protéger une route avec Clerk dans Next.js",
      "Renomme l’application de préproduction"
    ]
  },
  mcp: {
    url: "https://mcp.clerk.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://clerk.com",
    privacy: "https://clerk.com/legal/privacy",
    terms: "https://clerk.com/legal/standard-terms"
  },
  registry: {
    name: "com.clerk/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Cl",
    color: "#6C47FF",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        { d: "m21.47 20.829-2.881-2.881a.572.572 0 0 0-.7-.084 6.854 6.854 0 0 1-7.081 0 .576.576 0 0 0-.7.084l-2.881 2.881a.576.576 0 0 0-.103.69.57.57 0 0 0 .166.186 12 12 0 0 0 14.113 0 .58.58 0 0 0 .239-.423.576.576 0 0 0-.172-.453Zm.002-17.668-2.88 2.88a.569.569 0 0 1-.701.084A6.857 6.857 0 0 0 8.724 8.08a6.862 6.862 0 0 0-1.222 3.692 6.86 6.86 0 0 0 .978 3.764.573.573 0 0 1-.083.699l-2.881 2.88a.567.567 0 0 1-.864-.063A11.993 11.993 0 0 1 6.771 2.7a11.99 11.99 0 0 1 14.637-.405.566.566 0 0 1 .232.418.57.57 0 0 1-.168.448Zm-7.118 12.261a3.427 3.427 0 1 0 0-6.854 3.427 3.427 0 0 0 0 6.854Z" }
      ],
      source: "https://simpleicons.org/?q=clerk"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: metadata (anonymous initialize 200); dynamic client registration accepted (201)"
  }
};

// src/catalog/clickhouse.json
var clickhouse_default = {
  slug: "clickhouse",
  name: "ClickHouse Cloud",
  publisher: "ClickHouse",
  category: "data",
  tagline: {
    en: "Read-only SQL on your ClickHouse Cloud",
    fr: "SQL en lecture seule sur ClickHouse Cloud"
  },
  description: {
    en: "Lets your agents explore databases and tables, run read-only queries and check services, backups, ClickPipes and billing on ClickHouse Cloud. Every tool is read-only. Turn the remote MCP server on for each service in the console first.",
    fr: "Vos agents explorent bases et tables, lancent des requêtes en lecture seule et consultent services, sauvegardes, ClickPipes et facturation sur ClickHouse Cloud. Aucun outil n’écrit. Activez d’abord le serveur MCP distant de chaque service dans la console."
  },
  examples: {
    en: [
      "List the tables of the analytics database with their columns",
      "Which event types grew the most this week?",
      "Show the slowest Postgres query patterns of the day"
    ],
    fr: [
      "Liste les tables de la base analytics avec leurs colonnes",
      "Quels types d’événements ont le plus progressé cette semaine ?",
      "Montre les requêtes Postgres les plus lentes du jour"
    ]
  },
  mcp: {
    url: "https://mcp.clickhouse.cloud/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://clickhouse.com",
    privacy: "https://clickhouse.com/legal/privacy-policy",
    terms: "https://clickhouse.com/legal/clickhouse-general-terms-and-conditions"
  },
  registry: {
    proof: "publisher",
    evidence: "https://clickhouse.com/docs/products/cloud/features/ai-ml/remote-mcp"
  },
  icon: {
    monogram: "CH",
    color: "#161616",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M21.333 10H24v4h-2.667ZM16 1.335h2.667v21.33H16Zm-5.333 0h2.666v21.33h-2.666ZM0 22.665V1.335h2.667v21.33zm5.333-21.33H8v21.33H5.333Z",
          fill: "#FCFF74"
        }
      ],
      source: "https://simpleicons.org/?q=clickhouse"
    }
  },
  palette: [
    "#161616",
    "#FCFF74"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/clickup.json
var clickup_default = {
  slug: "clickup",
  name: "ClickUp",
  publisher: "ClickUp",
  category: "productivity",
  tagline: {
    en: "Tasks, docs, comments and time tracking",
    fr: "Tâches, documents, commentaires et suivi du temps"
  },
  description: {
    en: "Lets your agents search your ClickUp workspace, create, update, merge and delete tasks, track time, work on Docs, and post comments and chat messages on your behalf.",
    fr: "Vos agents cherchent dans votre espace ClickUp, créent, modifient, fusionnent et suppriment des tâches, suivent le temps, travaillent sur les Docs, et publient des commentaires et des messages en votre nom."
  },
  examples: {
    en: [
      "What is due for my team this week?",
      "Create a task for this bug and set it to high priority",
      "Write a status update from the tasks closed since Monday"
    ],
    fr: [
      "Qu’est-ce que mon équipe doit rendre cette semaine ?",
      "Crée une tâche en priorité haute pour ce bug",
      "Rédige un point d’avancement à partir des tâches closes depuis lundi"
    ]
  },
  mcp: {
    url: "https://mcp.clickup.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://clickup.com",
    privacy: "https://clickup.com/terms/privacy",
    terms: "https://clickup.com/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://developer.clickup.com/docs/connect-an-ai-assistant-to-clickups-mcp-server"
  },
  icon: {
    monogram: "CU",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M2 18.439L5.69 15.611C7.651 18.171 9.734 19.35 12.053 19.35C14.36 19.35 16.383 18.184 18.256 15.646L22 18.405C19.298 22.065 15.941 24 12.053 24C8.178 24 4.788 22.078 2 18.439Z",
          fill: "#7B68EE"
        },
        {
          d: "M12.04 6.15L5.472 11.81L2.436 8.29L12.055 0L21.598 8.296L18.548 11.805Z",
          fill: "#FF4F81"
        }
      ],
      source: "https://simpleicons.org/?q=clickup"
    }
  },
  palette: [
    "#7B68EE",
    "#FF4F81",
    "#49CCF9"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; a real dynamic client registration with a local redirect was accepted (200)"
  }
};

// src/catalog/close.json
var close_default = {
  slug: "close",
  name: "Close",
  publisher: "Close",
  category: "marketing",
  tagline: {
    en: "Sales CRM: leads, deals, calls and email",
    fr: "CRM commercial : pistes, affaires, appels et e-mails"
  },
  description: {
    en: "Lets your agents search and update your Close leads, contacts, opportunities and tasks. Depending on the access you grant, they can also send emails and SMS, schedule calls by a voice agent, rent phone numbers and delete records.",
    fr: "Vos agents cherchent et mettent à jour les pistes, contacts, opportunités et tâches de Close. Selon l’accès accordé, ils peuvent aussi envoyer des e-mails et des SMS, programmer des appels par un agent vocal, louer des numéros de téléphone et supprimer des données."
  },
  examples: {
    en: [
      "Which opportunities are due to close this month?",
      "Log a note on this lead with the outcome of the call",
      "Draft a follow-up email for the leads with no reply"
    ],
    fr: [
      "Quelles opportunités doivent aboutir ce mois-ci ?",
      "Ajoute à cette piste une note sur le résultat de l’appel",
      "Prépare un e-mail de relance pour les pistes sans réponse"
    ]
  },
  mcp: {
    url: "https://mcp.close.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://close.com",
    privacy: "https://close.com/privacy",
    terms: "https://close.com/tos"
  },
  registry: {
    name: "com.close/close-mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Cs",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 -3.7 64 64",
      paths: [
        {
          d: "M32 47C14.06 47 0 39.53 0 30C0 20.47 14.06 13 32 13C49.94 13 64 20.47 64 30C64 39.53 49.94 47 32 47ZM32 18C19.23 18 5 22.93 5 30C5 37.07 19.23 42 32 42C44.77 42 59 37.07 59 30C59 22.93 44.77 18 32 18Z",
          fill: "#4EC375"
        },
        {
          d: "M42.83 59.04C34.81 59.04 24.55 51.11 17.27 38.5C13.14 31.35 10.63 23.8 10.19 17.23C9.71 10.03 11.77 4.73 15.99 2.29C20.21 -0.15 25.84 0.72 31.83 4.73C37.3 8.4 42.58 14.35 46.71 21.5C55.68 37.04 56.24 52.95 47.99 57.71C46.43 58.61 44.69 59.04 42.82 59.04H42.83ZM21.25 5.94C20.21 5.94 19.28 6.16 18.5 6.62C16.05 8.03 14.84 11.78 15.18 16.9C15.57 22.72 17.85 29.51 21.6 36.01C27.98 47.07 39.37 56.93 45.49 53.39C51.61 49.85 48.77 35.07 42.38 24.01C38.63 17.51 33.89 12.14 29.05 8.9C26.15 6.96 23.45 5.96 21.24 5.96L21.25 5.94Z",
          fill: "#1463FF"
        },
        {
          d: "M21.24 59.07C19.33 59.07 17.57 58.62 16 57.71C11.78 55.27 9.71 49.97 10.2 42.77C10.64 36.2 13.15 28.65 17.28 21.5C26.25 5.96 39.75 -2.48 48 2.29C56.25 7.06 55.69 22.96 46.72 38.5C42.59 45.65 37.31 51.6 31.84 55.27C28.08 57.79 24.46 59.07 21.24 59.07ZM42.62 5.89C36.26 5.89 27.09 14.5 21.6 24C17.85 30.5 15.57 37.28 15.18 43.11C14.84 48.23 16.05 51.97 18.5 53.39C20.95 54.8 24.79 53.98 29.06 51.12C33.91 47.87 38.64 42.5 42.39 36.01C48.77 24.95 51.62 10.16 45.5 6.63C44.64 6.13 43.67 5.9 42.62 5.9V5.89Z",
          fill: "#FFBC00"
        },
        {
          d: "M32 42C19.23 42 5 37.07 5 30H0C0 39.53 14.06 47 32 47V42Z",
          fill: "#4EC375"
        },
        {
          d: "M33.15 12.15C31.81 10.91 30.44 9.81 29.06 8.88C27.7 7.97 26.38 7.26 25.14 6.77L26.8 2.05C28.44 2.68 30.13 3.57 31.85 4.73C33.66 5.95 35.46 7.41 37.2 9.09L33.16 12.15H33.15Z",
          fill: "#1463FF"
        },
        {
          d: "M37.16 52.48C35 51.32 32.75 49.59 30.57 47.5L26.74 50.83C28.98 53 31.28 54.78 33.56 56.12L37.17 52.48H37.16Z",
          fill: "#1463FF"
        },
        {
          d: "M55.04 23.89C49.92 20.25 40.63 18 32 18V13C42.05 13 50.88 15.34 56.71 19.08L55.04 23.89Z",
          fill: "#4EC375"
        }
      ],
      source: "https://close.com/assets/images/close-mark.svg"
    }
  },
  palette: [
    "#1463FF",
    "#4EC375",
    "#FFBC00"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; a real dynamic client registration with a local redirect was accepted (201)"
  }
};

// src/catalog/cloud66.json
var cloud66_default = {
  slug: "cloud66",
  name: "Cloud 66",
  publisher: "Cloud 66",
  category: "code",
  tagline: {
    en: "Applications, deployments and servers",
    fr: "Applications, déploiements et serveurs"
  },
  description: {
    en: "Lets your agents inspect your Cloud 66 applications, servers and deployment logs and, within the permissions you grant, deploy applications and create clusters or deployment profiles. Deleting an application or a profile asks for your approval in the browser.",
    fr: "Vos agents consultent vos applications, serveurs et journaux de déploiement Cloud 66 et, dans les droits que vous accordez, déploient des applications et créent des clusters ou profils de déploiement. Supprimer une application ou un profil demande votre accord dans le navigateur."
  },
  examples: {
    en: [
      "Did the last deployment of this application succeed?",
      "List the servers of my production application",
      "Deploy the latest version of the web application"
    ],
    fr: [
      "Le dernier déploiement de cette application a-t-il réussi ?",
      "Liste les serveurs de mon application de production",
      "Déploie la dernière version de l’application web"
    ]
  },
  mcp: {
    url: "https://app.cloud66.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.cloud66.com",
    privacy: "https://www.cloud66.com/privacy/",
    terms: "https://www.cloud66.com/terms/"
  },
  registry: {
    proof: "publisher",
    evidence: "https://help.cloud66.com/node/mcp/connecting-your-ai-agent"
  },
  icon: {
    monogram: "C6",
    color: "#FFFFFF",
    logo: {
      viewBox: "-3 -5 209 209",
      paths: [
        { d: "M177.4,1.353 C177.4,1.353 142.891,21.404 101.84,0.416 L101.592,0.364 C60.547,21.354 26.033,1.301 26.033,1.301 C10.442,28.101 2.985,51.625 1.176,72.211 L202.255,72.211 C200.439,51.637 192.979,28.131 177.4,1.353 Z", fill: "#3C72B9" },
        { d: "M202.677,79.197 L0.756,79.197 C-1.607,167.197 101.592,198.133 101.592,198.133 L101.84,198.184 C101.841,198.184 205.085,167.235 202.677,79.197 Z", fill: "#57BD5C" }
      ],
      source: "https://www.cloud66.com/logo.svg"
    }
  },
  palette: ["#3C72B9", "#57BD5C"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/cloudflare.json
var cloudflare_default = {
  slug: "cloudflare",
  name: "Cloudflare Workers",
  publisher: "Cloudflare",
  category: "code",
  tagline: {
    en: "Workers, KV, R2 and D1",
    fr: "Workers, KV, R2 et D1"
  },
  description: {
    en: "Lets your agents manage the resources of your Cloudflare account that Workers build on: Workers, KV namespaces, R2 buckets, D1 databases and Hyperdrive.",
    fr: "Vos agents gèrent les ressources de votre compte Cloudflare sur lesquelles reposent les Workers : Workers, espaces KV, buckets R2, bases D1 et Hyperdrive."
  },
  examples: {
    en: [
      "List the Workers of my account",
      "Create a KV namespace for the session cache",
      "Run this query on my D1 database"
    ],
    fr: [
      "Liste les Workers de mon compte",
      "Crée un espace KV pour le cache des sessions",
      "Lance cette requête sur ma base D1"
    ]
  },
  mcp: {
    url: "https://bindings.mcp.cloudflare.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.cloudflare.com",
    privacy: "https://www.cloudflare.com/privacypolicy/",
    terms: "https://www.cloudflare.com/website-terms/"
  },
  registry: {
    name: "com.cloudflare.mcp/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "CF",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M16.5088 16.8447c.1475-.5068.0908-.9707-.1553-1.3154-.2246-.3164-.6045-.499-1.0615-.5205l-8.6592-.1123a.1559.1559 0 0 1-.1333-.0713c-.0283-.042-.0351-.0986-.021-.1553.0278-.084.1123-.1484.2036-.1562l8.7359-.1123c1.0351-.0489 2.1601-.8868 2.5537-1.9136l.499-1.3013c.0215-.0561.0293-.1128.0147-.168-.5625-2.5463-2.835-4.4453-5.5499-4.4453-2.5039 0-4.6284 1.6177-5.3876 3.8614-.4927-.3658-1.1187-.5625-1.794-.499-1.2026.119-2.1665 1.083-2.2861 2.2856-.0283.31-.0069.6128.0635.894C1.5683 13.171 0 14.7754 0 16.752c0 .1748.0142.3515.0352.5273.0141.083.0844.1475.1689.1475h15.9814c.0909 0 .1758-.0645.2032-.1553l.12-.4268zm2.7568-5.5634c-.0771 0-.1611 0-.2383.0112-.0566 0-.1054.0415-.127.0976l-.3378 1.1744c-.1475.5068-.0918.9707.1543 1.3164.2256.3164.6055.498 1.0625.5195l1.8437.1133c.0557 0 .1055.0263.1329.0703.0283.043.0351.1074.0214.1562-.0283.084-.1132.1485-.204.1553l-1.921.1123c-1.041.0488-2.1582.8867-2.5527 1.914l-.1406.3585c-.0283.0713.0215.1416.0986.1416h6.5977c.0771 0 .1474-.0489.169-.126.1122-.4082.1757-.837.1757-1.2803 0-2.6025-2.125-4.727-4.7344-4.727",
          fill: "#F38020"
        }
      ],
      source: "https://simpleicons.org/?q=cloudflare"
    }
  },
  palette: ["#5B2A9D", "#F38020", "#8B46D6"],
  reviewed: {
    on: "2026-11-04",
    probe: "oauth: 401 then metadata and dynamic client registration accepted"
  }
};

// src/catalog/cloudinary.json
var cloudinary_default = {
  slug: "cloudinary",
  name: "Cloudinary",
  publisher: "Cloudinary",
  category: "design",
  tagline: {
    en: "Images and videos of your media library",
    fr: "Images et vidéos de votre médiathèque"
  },
  description: {
    en: "Lets your agents upload, search, tag and organise the files of your Cloudinary account, create transformed versions of them, and generate or edit images. The agent can rename and delete assets and folders, and share a collection on a public page.",
    fr: "Vos agents envoient, cherchent, étiquettent et classent les fichiers de votre compte Cloudinary, en créent des versions transformées, et génèrent ou retouchent des images. L’agent peut renommer et supprimer fichiers et dossiers, et partager une collection sur une page publique."
  },
  examples: {
    en: [
      "Find the product photos uploaded in the last 7 days",
      "Upload this image and give me a square version for social media",
      "Tag every image of this folder"
    ],
    fr: [
      "Retrouve les photos de produits envoyées ces 7 derniers jours",
      "Envoie cette image et donne-moi une version carrée pour les réseaux",
      "Étiquette toutes les images de ce dossier"
    ]
  },
  mcp: {
    url: "https://asset-management.mcp.cloudinary.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://cloudinary.com",
    privacy: "https://cloudinary.com/privacy",
    terms: "https://cloudinary.com/tou"
  },
  registry: {
    name: "com.cloudinary/asset-management-mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Cl",
    color: "#3448C5",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M24 14.8598c0 2.1729-1.3757 3.974-3.5903 4.6996l-.0995.0318V17.989c1.3777-.5805 2.1869-1.7275 2.1869-3.1291-.0072-2-1.6087-3.6288-3.6082-3.6699h-.5964l-.1432-.5686c-.7025-2.8996-3.2886-4.9489-6.2721-4.97a6.3915 6.3915 0 0 0-5.811 3.664l-.1828.3757-.4175.0437a4.4311 4.4311 0 0 0-3.3052 2.088c-1.2803 2.0856-.6274 4.8143 1.4583 6.0947v1.6897h-.01l-.149-.0675a5.9402 5.9402 0 0 1-3.3658-4.3494c-.5787-3.2291 1.57-6.3161 4.7991-6.8948a7.8766 7.8766 0 0 1 6.9839-4.149c3.4724.025 6.535 2.28 7.5901 5.5883 2.5789.3366 4.5138 2.5245 4.5327 5.1251zm-15.3176-1.322h.5647a.0656.0656 0 0 0 .0457-.1113L7.084 11.2158l-.0007-.0007a.0656.0656 0 0 0-.0927.0007L4.78 13.4265a.0656.0656 0 0 0 .0477.1113h.5566a.0656.0656 0 0 1 .0657.0656v5.0574c0 .6588.534 1.1928 1.1928 1.1928H9.247a.0656.0656 0 0 0 .0457-.1113l-.33-.33a1.1928 1.1928 0 0 1-.348-.839v-4.97a.0676.0676 0 0 1 .0676-.0655zm9.769 2.5466h.5667a.0655.0655 0 0 0 .0457-.1133l-2.2107-2.2087-.0015-.0015a.0636.0636 0 0 0-.0899.0015L14.551 15.971a.0657.0657 0 0 0 .0457.1133h.5567a.0656.0656 0 0 1 .0656.0656v2.5108c0 .6588.534 1.1928 1.1928 1.1928h2.6063a.0655.0655 0 0 0 .0457-.1113l-.33-.33a1.1928 1.1928 0 0 1-.348-.839V16.15a.0656.0656 0 0 1 .0657-.0656zm-4.8844-1.2743h.5646a.0656.0656 0 0 0 .0477-.1114l-2.2107-2.2027-.0006-.0006a.0656.0656 0 0 0-.0928.0006l-2.2087 2.2068a.0656.0656 0 0 0 .0457.1113h.5626a.0676.0676 0 0 1 .0657.0676v3.7791c0 .6588.534 1.1928 1.1928 1.1928h2.5983a.0656.0656 0 0 0 .0477-.1113l-.332-.33a1.193 1.193 0 0 1-.346-.839v-3.6956c0-.0366.0291-.0665.0657-.0676z"
        }
      ],
      source: "https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/cloudinary.svg"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted on 2026-12-26"
  }
};

// src/catalog/cobrain.json
var cobrain_default = {
  slug: "cobrain",
  name: "Cobrain",
  publisher: "OverPress Media",
  category: "research",
  tagline: {
    en: "A shared Markdown memory for your AI tools",
    fr: "Une mémoire Markdown partagée entre vos outils d’IA"
  },
  description: {
    en: "Lets your agents search, read, write and reorganise the Markdown notes of your Cobrain, and delete them: deleted notes go to the trash. They have your permissions, on your own notes and on the folders others shared with you.",
    fr: "Vos agents cherchent, lisent, écrivent et réorganisent les notes Markdown de votre Cobrain, et peuvent les supprimer : elles vont à la corbeille. Ils ont exactement vos droits, sur vos notes comme sur les dossiers partagés avec vous."
  },
  examples: {
    en: [
      "What did we decide about pricing for this client?",
      "Save this decision in the project folder",
      "Read the project rules before you start"
    ],
    fr: [
      "Qu’avons-nous décidé sur les tarifs de ce client ?",
      "Enregistre cette décision dans le dossier du projet",
      "Lis les règles du projet avant de commencer"
    ]
  },
  mcp: {
    url: "https://cobrain.space/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://cobrain.space",
    privacy: "https://cobrain.space/privacy",
    terms: "https://cobrain.space/terms"
  },
  registry: {
    name: "space.cobrain/cobrain",
    proof: "domain"
  },
  icon: {
    monogram: "Co",
    color: "#1D211F",
    logo: {
      viewBox: "7 8 48 48",
      paths: [
        {
          d: "M18 20.8L18 14L18.1 13.02L18.38 12.09L18.84 11.22L19.46 10.46L19.83 10.13L20.36 9.76L21.09 9.38L21.55 9.22L22.51 9.02L46 9L46.65 9.05L47.45 9.22L48.36 9.59L48.78 9.84L49.41 10.35L50.16 11.22L50.62 12.09L50.9 13.02L50.98 13.51L51 18.2L51 25L50.9 25.98L50.62 26.91L50.06 27.91L49.54 28.54L49.17 28.87L48.36 29.41L48.25 29.4L48.25 27L48.13 25.78L47.83 24.75L47.51 24.05L46.83 23.04L45.96 22.17L44.95 21.49L43.81 21.02L42.61 20.78L42 20.75L19 20.75Z",
          fill: "#DFE5DF"
        },
        {
          d: "M15.25 34.6L15.25 27L15.41 25.91L15.88 24.92L16.62 24.1L17.56 23.54L18.63 23.27L42 23.25L43.09 23.41L43.93 23.79L44.65 24.35L45.12 24.92L45.59 25.91L45.75 27L45.75 31.6L45.75 38L45.68 38.73L45.46 39.44L45.12 40.08L44.65 40.65L44.08 41.12L43.97 41.02L43.74 38.43L43.52 37.22L43.13 36.23L42.75 35.56L41.99 34.6L41.05 33.81L39.97 33.23L38.8 32.86L37.89 32.74L36.97 32.75L15.26 34.65Z",
          fill: "#A1ADA4"
        },
        {
          d: "M37.19 35.24L37.93 35.25L38.47 35.35L38.99 35.52L39.64 35.88L40.2 36.35L40.66 36.92L41 37.58L41.2 38.28L42.23 49.97L42.15 50.7L41.93 51.4L41.57 52.05L41.1 52.61L40.53 53.07L40.04 53.33L39.53 53.53L38.8 53.67L15.89 55.67L14.79 55.61L14.09 55.38L13.45 55.03L12.88 54.56L12.42 53.99L12.08 53.33L11.88 52.63L10.86 40.94L10.94 40.21L11.16 39.5L11.51 38.86L11.98 38.3L12.56 37.84L13.04 37.57L13.56 37.38L14.28 37.24Z",
          fill: "#EE5B3D"
        }
      ],
      source: "https://cobrain.space/icon.svg"
    }
  },
  palette: [
    "#262C29",
    "#EE5B3D",
    "#A1ADA4"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; a real dynamic client registration with a local redirect was accepted (201)"
  }
};

// src/catalog/coda.json
var coda_default = {
  slug: "coda",
  name: "Superhuman Docs",
  publisher: "Superhuman",
  category: "productivity",
  tagline: {
    en: "Docs, tables and comments, formerly Coda",
    fr: "Documents, tableaux et commentaires, ex-Coda"
  },
  description: {
    en: "Lets your agents search and read your docs, tables and comment threads, and create or edit docs, pages, tables and formulas. They can also delete docs, pages and table content, with the rights of your account. Superhuman Docs is the new name of Coda.",
    fr: "Vos agents cherchent et lisent vos documents, tableaux et fils de commentaires, et créent ou modifient documents, pages, tableaux et formules. Ils peuvent aussi supprimer documents, pages et contenu de tableaux, avec les droits de votre compte. Superhuman Docs est le nouveau nom de Coda."
  },
  examples: {
    en: [
      "Find the doc where we keep the product roadmap",
      "Add these action items to the meeting notes table",
      "Summarise the open comments on the launch plan"
    ],
    fr: [
      "Retrouve le document où l’on tient la feuille de route produit",
      "Ajoute ces actions au tableau du compte rendu de réunion",
      "Résume les commentaires ouverts sur le plan de lancement"
    ]
  },
  mcp: {
    url: "https://docs.superhuman.com/apis/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://superhuman.com/docs",
    privacy: "https://superhuman.com/legal/privacy-policy",
    terms: "https://superhuman.com/legal/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://help.superhuman.com/api/v2/help_center/en-us/articles/46210076980365.json"
  },
  icon: {
    monogram: "SD",
    color: "#F0D8CB",
    logo: {
      viewBox: "21 21 32 32",
      paths: [
        { d: "M49.6084 41.6377C49.9816 41.0475 51 41.3017 51 42C51 45.7494 50.9996 47.6242 50.0449 48.9385C49.7366 49.3628 49.3637 49.7366 48.9395 50.0449C47.6251 50.9998 45.7497 51 42 51C41.3017 51 41.0475 49.9817 41.6377 49.6084C44.8495 47.5771 47.577 44.8495 49.6084 41.6377ZM42 23C45.7497 23 47.6251 23.0002 48.9395 23.9551C49.3636 24.2633 49.7367 24.6364 50.0449 25.0605C50.7799 26.0721 50.9483 27.4164 50.9873 29.6914C50.1609 41.0759 41.0676 50.1663 29.6816 50.9873C27.413 50.948 26.0716 50.7787 25.0615 50.0449C24.6371 49.7365 24.2635 49.3629 23.9551 48.9385C23.0004 47.6242 23 45.7494 23 42V32C23 28.2504 23.0002 26.3749 23.9551 25.0605C24.2634 24.6363 24.6372 24.2634 25.0615 23.9551C26.3758 23.0004 28.2505 23 32 23H42ZM29.5 34C28.6716 34 28.0001 34.6716 28 35.5C28 36.3284 28.6716 37 29.5 37H39.5C40.3284 37 41 36.3284 41 35.5C40.9999 34.6716 40.3284 34 39.5 34H29.5ZM29.5 28C28.6716 28 28.0001 28.6716 28 29.5C28 30.3284 28.6716 31 29.5 31H44.5C45.3284 31 46 30.3284 46 29.5C45.9999 28.6716 45.3284 28 44.5 28H29.5Z", fill: "#421D24" }
      ],
      source: "https://superhumanstatic.com/vwfkeyj6n9ac/2npriMGpgvr0TAeCgMUAvG/39a3039c4d6c19205e3899f6acb07a39/docs_-_icon.svg"
    }
  },
  palette: ["#421D24", "#ECCCDE", "#F0D8CB"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/coingecko.json
var coingecko_default = {
  slug: "coingecko",
  name: "CoinGecko",
  publisher: "CoinGecko",
  category: "business",
  tagline: {
    en: "Crypto prices and market data, no account",
    fr: "Cours et données crypto, sans compte"
  },
  description: {
    en: "Lets your agents read crypto prices, market capitalisations, exchanges and on-chain data from CoinGecko, by writing short queries against its API. The public server needs no account and shares its rate limits between all users.",
    fr: "Vos agents lisent cours, capitalisations, plateformes d’échange et données on-chain de CoinGecko, en écrivant de courtes requêtes sur son API. Le serveur public ne demande aucun compte et partage ses limites d’appels entre tous les utilisateurs."
  },
  examples: {
    en: [
      "What are the price and 24-hour change of bitcoin and ether?",
      "List the ten largest coins by market capitalisation",
      "Which coins are trending today?"
    ],
    fr: [
      "Quels sont le cours et la variation sur 24 heures du bitcoin et de l’ether ?",
      "Liste les dix plus grosses cryptos par capitalisation",
      "Quelles cryptos sont en tendance aujourd’hui ?"
    ]
  },
  mcp: {
    url: "https://mcp.api.coingecko.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "none"
  },
  links: {
    website: "https://www.coingecko.com",
    privacy: "https://www.coingecko.com/en/privacy",
    terms: "https://www.coingecko.com/en/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.coingecko.com/ai-integration/mcp-server"
  },
  icon: {
    monogram: "CG",
    color: "#0D1217",
    logo: {
      viewBox: "0.25 -0.25 99.75 99.75",
      paths: [
        {
          d: "M55.52 99.31C51.79 99.69 48.02 99.45 44.27 99.32C43.08 99.28 41.9 99.05 40.73 98.8C38.7 98.36 36.64 97.95 34.69 97.24C31.81 96.21 29 94.94 26.26 93.59C24.76 92.85 23.37 91.92 22 90.97C20.6 89.99 19.25 88.94 17.96 87.82C16.45 86.49 14.99 85.1 13.6 83.64C12.5 82.48 11.4 81.29 10.5 79.97C8.79 77.46 7.24 74.84 5.79 72.17C4.96 70.64 4.31 69.02 3.69 67.4C3.1 65.82 2.58 64.22 2.15 62.59C1.72 60.95 1.37 59.28 1.09 57.6C0.86 56.15 0.69 54.68 0.62 53.21C0.51 51.2 0.48 49.19 0.56 47.19C0.62 45.53 0.76 43.87 1.04 42.24C1.47 39.81 1.9 37.36 2.68 35.02C3.67 32.01 4.82 29.05 6.31 26.26C7.79 23.47 9.66 20.9 11.53 18.35C12.49 17.05 13.64 15.88 14.78 14.73C16.08 13.42 17.39 12.11 18.86 11C21.34 9.12 23.86 7.28 26.59 5.81C29.36 4.31 32.29 3.06 35.31 2.12C38.57 1.11 41.93 0.37 45.32 0C48.39 -0.34 51.51 -0.34 54.58 -0.01C57.94 0.36 61.28 1.1 64.51 2.1C67.52 3.03 70.46 4.27 73.24 5.77C75.99 7.25 78.52 9.13 81.03 11C82.32 11.95 83.47 13.07 84.59 14.21C85.91 15.53 87.24 16.86 88.36 18.36C90.24 20.9 92.01 23.53 93.58 26.27C94.63 28.11 95.43 30.1 96.21 32.08C96.82 33.65 97.31 35.26 97.74 36.89C98.18 38.53 98.52 40.2 98.8 41.88L99.28 46.28C99.38 48.18 99.42 50.08 99.35 51.98C99.28 53.71 99.15 55.44 98.85 57.14C98.44 59.57 98 62.02 97.23 64.37C96.25 67.37 95.09 70.34 93.61 73.13C92.13 75.93 90.26 78.5 88.39 81.05C87.43 82.36 86.3 83.54 85.16 84.69C83.87 85.98 82.57 87.26 81.12 88.36C78.65 90.23 76.13 92.08 73.41 93.57C70.7 95.05 67.83 96.28 64.88 97.22C61.84 98.2 58.7 98.99 55.52 99.31ZM47.4 45.17C47.99 45.07 48.6 44.9 49.11 44.58C49.79 44.14 50.4 43.57 50.89 42.92C51.36 42.3 51.74 41.59 51.95 40.84C52.29 39.62 52.51 38.35 52.52 37.08C52.52 36.02 52.28 34.95 51.96 33.93C51.72 33.17 51.33 32.45 50.85 31.81C50.39 31.2 49.85 30.61 49.18 30.24C48.48 29.87 47.66 29.77 46.88 29.66C46.51 29.62 46.12 29.65 45.78 29.79C45.13 30.06 44.5 30.43 43.96 30.88C43.49 31.28 43.11 31.8 42.79 32.33L42.19 33.78L42.32 34.19L46.69 37.01L46.74 37.62L42.16 40.94C42.37 41.45 42.49 42 42.79 42.47C43.17 43.04 43.61 43.6 44.15 44.03C44.74 44.49 45.42 44.83 46.13 45.08C46.53 45.22 46.98 45.25 47.4 45.17Z",
          fill: "#FFE866"
        },
        {
          d: "M58.53 98.87C57.14 99.04 55.77 99.35 54.37 99.39C50.91 99.48 47.43 99.53 43.97 99.28C42.01 99.14 40.07 98.73 38.17 98.22C35.57 97.53 33.01 96.7 30.52 95.67C28.45 94.82 26.46 93.75 24.54 92.59C22.71 91.48 20.94 90.25 19.28 88.9C17.28 87.26 15.36 85.52 13.6 83.64C12.05 81.98 10.78 80.08 9.37 78.3C10.55 74.54 12 70.85 12.91 67.03C13.68 63.8 14.04 60.48 14.42 57.19C14.96 52.55 15.07 47.86 15.65 43.22C15.84 41.67 16.28 40.15 16.73 38.65C16.99 37.76 17.32 36.87 17.78 36.06C18.57 34.63 19.38 33.19 20.45 31.96C21.68 30.55 23.1 29.31 24.61 28.21C26.06 27.16 27.64 26.29 29.26 25.56C31.56 24.53 33.92 23.6 36.34 22.95C38.07 22.48 39.88 22.33 41.67 22.23C43.19 22.14 44.72 22.25 46.23 22.39C47.36 22.49 48.45 22.95 49.58 22.95C51.71 22.94 53.81 22.28 55.94 22.37C57.62 22.45 59.31 22.83 60.87 23.46C62.41 24.08 63.85 25 65.14 26.06C66.35 27.06 66.89 28.86 68.3 29.57C71.82 31.35 75.84 31.9 79.52 33.35C81.32 34.05 83.07 34.92 84.67 36.01C85.88 36.84 86.97 37.89 87.87 39.06C88.56 39.96 89.14 41.01 89.37 42.13C89.66 43.5 89.58 44.94 89.39 46.32C89.25 47.29 88.81 48.19 88.4 49.07C87.95 50.04 87.42 50.98 86.8 51.85C86.02 52.96 85.15 54.01 84.21 54.99C80.2 59.17 75.93 63.1 71.98 67.34C70.28 69.16 68.73 71.13 67.27 73.15C65.75 75.25 64.37 77.45 63.07 79.69C62.27 81.06 61.59 82.5 60.99 83.96C60.37 85.45 59.8 86.97 59.41 88.54C59 90.18 58.7 91.85 58.59 93.54C58.49 95.21 58.72 96.87 58.78 98.54L58.53 98.87ZM43.15 47.18C44.5 47.09 45.83 46.69 47.11 46.23C47.75 46 48.26 45.5 48.83 45.14L48.65 44.84L47.73 45.11L49.11 44.58C49.56 44.31 49.99 44 50.31 43.59C50.94 42.77 51.58 41.91 51.92 40.93C52.33 39.74 52.52 38.45 52.52 37.19C52.52 36.06 52.31 34.92 51.93 33.86C51.58 32.9 50.97 32.07 50.36 31.26C50.06 30.86 49.68 30.52 49.25 30.28C48.71 29.98 48.08 29.88 47.5 29.68L48.21 29.33C47.85 29.11 47.52 28.79 47.11 28.67C45.74 28.25 44.35 27.74 42.92 27.74C41.51 27.73 40.09 28.1 38.81 28.65C37.74 29.12 36.77 29.87 35.99 30.73C35.09 31.71 34.33 32.86 33.85 34.11C33.41 35.24 33.39 36.5 33.28 37.71C33.24 38.19 33.29 38.69 33.41 39.16C33.65 40.11 33.89 41.09 34.36 41.94C34.91 42.94 35.59 43.9 36.45 44.64C37.5 45.53 38.7 46.25 39.98 46.74C40.98 47.12 42.09 47.26 43.15 47.18ZM45.3 46.69C43.8 46.96 42.24 46.95 40.73 46.73C39.78 46.59 38.88 46.14 38.07 45.63C37.14 45.03 36.26 44.31 35.57 43.44C34.85 42.54 34.27 41.5 33.92 40.41C33.56 39.28 33.4 38.06 33.49 36.88C33.6 35.58 34.05 34.32 34.51 33.11C34.75 32.5 35.15 31.96 35.57 31.46C36.06 30.87 36.57 30.28 37.21 29.86C38.25 29.19 39.34 28.48 40.55 28.22C42.04 27.9 43.6 27.95 45.1 28.17C46.07 28.32 46.91 28.93 47.82 29.31L45.87 29.58L46.46 29.68L45.2 30.12L45.53 29.66L44.45 30.23L44.15 30.65L44.89 30.21L42.87 32.19L43.04 31.79L42.79 31.9L42.18 33.65L42.53 32.64L42.06 33.34L42.33 34.39C42.74 34.57 43.19 34.68 43.56 34.94C43.9 35.18 44.08 35.59 44.4 35.86L44.79 35.94L44.18 35.41L45.12 35.98L46.43 37.16L46.08 37.96L46.69 37.22L45.72 36.47L46.79 37.2C46.72 37.42 46.74 37.7 46.56 37.86C46.07 38.32 45.43 38.6 44.87 38.96L45.41 38.43L44.97 38.56L41.98 40.85C42.23 41.48 42.32 42.2 42.73 42.74C43.33 43.55 44.2 44.11 44.94 44.8L45.64 44.83L46.11 45.13L45.33 44.94L46.03 45.29L47.92 45.44C47.05 45.86 46.25 46.52 45.3 46.69ZM43.64 43.76L43.13 43.11L43.64 43.76ZM44.28 44.27L43.73 43.88L44.28 44.27Z",
          fill: "#4BCC00"
        },
        {
          d: "M67.42 29.04C64.49 28.17 61.53 27.41 58.63 26.43C55.78 25.47 53 24.3 50.18 23.24C51.72 23.05 53.24 22.71 54.79 22.68C56.15 22.65 57.51 22.85 58.85 23.06C59.42 23.16 59.98 23.35 60.5 23.6C61.82 24.24 63.19 24.82 64.33 25.72C65.52 26.65 66.39 27.93 67.42 29.04ZM45.12 30.1L46.46 29.68L45.12 30.1ZM47.92 45.13C48.54 44.79 49.2 44.52 49.77 44.1C50.21 43.78 50.59 43.37 50.89 42.92C51.31 42.3 51.71 41.65 51.93 40.93C52.26 39.82 52.42 38.66 52.53 37.5C52.58 36.89 52.54 36.26 52.4 35.67C52.15 34.63 51.91 33.56 51.37 32.64C50.86 31.74 50.13 30.95 49.31 30.32C48.8 29.94 48.1 29.9 47.5 29.69C47.71 29.67 47.93 29.56 48.12 29.63C48.84 29.88 49.56 30.16 50.16 30.62C50.72 31.06 51.18 31.65 51.53 32.27C52 33.08 52.39 33.95 52.59 34.86C52.8 35.79 52.75 36.76 52.74 37.71C52.74 38.42 52.76 39.14 52.59 39.83C52.36 40.74 52.03 41.64 51.55 42.45C51.16 43.13 50.65 43.76 50.01 44.23C49.4 44.68 48.62 44.83 47.92 45.13ZM42.83 32.2L43.85 30.88L44.89 30.21L42.83 32.2ZM42.18 33.65L42.71 32.39L42.18 33.65ZM43.96 35.31L42.61 34.39L43.96 35.31ZM45.52 36.35L44.17 35.43L45.52 36.35ZM44.82 38.96L46.68 37.46L45.73 36.47L46.73 37.07L46.61 37.81L44.82 38.96ZM43.23 39.99L44.59 39.06L43.23 39.99ZM42.2 40.73L43.03 40.11L42.2 40.73ZM42.71 42.39L42.19 41.17L42.71 42.39ZM45.11 44.69C44.73 44.46 44.3 44.29 43.98 43.99C43.54 43.58 43.22 43.06 42.83 42.59L45.11 44.69ZM13.03 82.89L9.5 78.43L13.03 82.89ZM17.42 87.27L13.35 83.23L17.42 87.27ZM26.27 93.52C24.83 92.65 23.33 91.88 21.95 90.91C20.43 89.83 19.06 88.57 17.61 87.4C19.09 88.57 20.52 89.82 22.06 90.91C23.41 91.86 24.86 92.65 26.27 93.52ZM31.86 96.14L26.47 93.62L31.86 96.14ZM33.22 96.66L32.08 96.23L33.22 96.66ZM34.68 97.18L33.44 96.75L34.23 96.77L34.68 97.18ZM36.46 97.7L34.91 97.27C35.22 97.27 35.53 97.18 35.82 97.26C36.07 97.33 36.25 97.55 36.46 97.7ZM38.42 98.23L36.77 97.79L38.42 98.23ZM43.65 99.15L38.67 98.33L43.65 99.15ZM58.54 98.84L56.34 99.04L58.54 98.84ZM54.58 99.36L45.02 99.37L54.58 99.36Z",
          fill: "#35AF00"
        },
        {
          d: "M45.3 46.69C43.8 46.96 42.24 46.95 40.73 46.73C39.78 46.59 38.88 46.14 38.07 45.63C37.14 45.03 36.26 44.31 35.57 43.44C34.85 42.54 34.27 41.5 33.92 40.41C33.56 39.28 33.4 38.06 33.49 36.88C33.6 35.58 34.05 34.32 34.51 33.11C34.75 32.5 35.15 31.96 35.57 31.46C36.06 30.87 36.57 30.28 37.21 29.86C38.25 29.19 39.34 28.48 40.55 28.22C42.04 27.9 43.6 27.95 45.1 28.17C46.07 28.32 46.91 28.93 47.82 29.31C47.09 29.42 46.33 29.43 45.62 29.63C45.2 29.74 44.79 29.96 44.45 30.23C43.84 30.72 43.27 31.28 42.79 31.9C42.46 32.33 42.21 32.82 42.06 33.34C41.98 33.64 42.11 33.97 42.13 34.28L46.46 37.22C46.4 37.41 46.42 37.65 46.26 37.77C44.9 38.88 43.41 39.83 41.98 40.85C42.06 41.2 42.03 41.6 42.21 41.91C42.69 42.72 43.23 43.51 43.92 44.15C44.44 44.64 45.09 45 45.76 45.22C46.45 45.44 47.2 45.37 47.92 45.44C47.05 45.86 46.25 46.52 45.3 46.69Z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://docs.coingecko.com/ai-integration/mcp-server"
    }
  },
  palette: [
    "#0D1217",
    "#4BCC00",
    "#FFE866"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "none: anonymous initialize answered (200), tools search_docs and execute listed"
  }
};

// src/catalog/coinmarketcap.json
var coinmarketcap_default = {
  slug: "coinmarketcap",
  name: "CoinMarketCap",
  publisher: "CoinMarketCap",
  category: "business",
  tagline: {
    en: "Crypto quotes, market trends and metrics",
    fr: "Cotations, tendances et indicateurs crypto"
  },
  description: {
    en: "Lets your agents read crypto quotes, market metrics, technical indicators, news and trending narratives from CoinMarketCap. Connects with an API key; calls count against your plan’s credits.",
    fr: "Vos agents lisent cotations, indicateurs de marché, analyse technique, actualités et tendances crypto de CoinMarketCap. La connexion se fait avec une clé d’API ; les appels consomment les crédits de votre offre."
  },
  examples: {
    en: [
      "Give me the current quote and market cap of solana",
      "What is the overall market sentiment today?",
      "Run a technical analysis of bitcoin"
    ],
    fr: [
      "Donne la cotation et la capitalisation actuelles de solana",
      "Quel est le sentiment général du marché aujourd’hui ?",
      "Fais une analyse technique du bitcoin"
    ]
  },
  mcp: {
    url: "https://mcp.coinmarketcap.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "key",
    header: "X-CMC-MCP-API-KEY",
    help_url: "https://coinmarketcap.com/api/dashboard/api-keys/",
    label: {
      en: "CoinMarketCap API key",
      fr: "Clé d’API CoinMarketCap"
    }
  },
  links: {
    website: "https://coinmarketcap.com",
    privacy: "https://coinmarketcap.com/legal/privacy/",
    terms: "https://coinmarketcap.com/legal/terms/"
  },
  registry: {
    name: "com.coinmarketcap/coinmarketcap",
    proof: "domain"
  },
  icon: {
    monogram: "Cm",
    color: "#3861FB",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M20.738 14.341c-.419.265-.912.298-1.286.087-.476-.27-.738-.898-.738-1.774v-2.618c0-1.264-.5-2.164-1.336-2.407-1.416-.413-2.482 1.32-2.882 1.972l-2.498 4.05v-4.95c-.028-1.14-.398-1.821-1.1-2.027-.466-.135-1.161-.081-1.837.953l-5.597 8.987A9.875 9.875 0 0 1 2.326 12c0-5.414 4.339-9.818 9.672-9.818 5.332 0 9.67 4.404 9.67 9.818.004.018.002.034.003.053.05 1.049-.29 1.883-.933 2.29zm3.08-2.34-.001-.055C23.787 5.353 18.497 0 11.997 0 5.48 0 .177 5.383.177 12c0 6.616 5.303 12 11.82 12 2.991 0 5.846-1.137 8.037-3.2.435-.41.46-1.1.057-1.541a1.064 1.064 0 0 0-1.519-.059 9.56 9.56 0 0 1-6.574 2.618c-2.856 0-5.425-1.263-7.197-3.268l5.048-8.105v3.737c0 1.794.696 2.374 1.28 2.544.584.17 1.476.054 2.413-1.468.998-1.614 2.025-3.297 3.023-4.88v2.276c0 1.678.672 3.02 1.843 3.68 1.056.597 2.384.543 3.465-.14 1.312-.828 2.018-2.354 1.944-4.193z"
        }
      ],
      source: "https://simpleicons.org/?q=coinmarketcap"
    }
  },
  palette: [
    "#3861FB",
    "#FFFFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "key: anonymous initialize refused (401), a key is expected"
  }
};

// src/catalog/composio.json
var composio_default = {
  slug: "composio",
  name: "Composio",
  publisher: "Composio",
  category: "automation",
  tagline: {
    en: "One connection to more than a thousand apps",
    fr: "Une seule connexion vers plus de mille applications"
  },
  description: {
    en: "Lets your agents find tools across more than a thousand apps, connect the ones you approve and run them, with a remote sandbox for bulk work. In a connected app they can send, publish, change and delete.",
    fr: "Vos agents trouvent des outils parmi plus de mille applications, connectent celles que vous autorisez et les exécutent, avec un bac à sable distant pour les gros volumes. Dans une application connectée, ils peuvent envoyer, publier, modifier et supprimer."
  },
  examples: {
    en: [
      "Find my unread emails from this week and summarise them",
      "Create a task in my project tool from this message",
      "Which apps have I already connected?"
    ],
    fr: [
      "Retrouve mes e-mails non lus de la semaine et résume-les",
      "Crée une tâche dans mon outil de projet depuis ce message",
      "Quelles applications ai-je déjà connectées ?"
    ]
  },
  mcp: {
    url: "https://connect.composio.dev/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://composio.dev",
    privacy: "https://composio.dev/privacy",
    terms: "https://composio.dev/terms"
  },
  registry: {
    name: "io.github.ComposioHQ/composio",
    proof: "documented",
    evidence: "https://docs.composio.dev/docs/composio-connect"
  },
  icon: {
    monogram: "Co",
    color: "#000000",
    logo: {
      viewBox: "0 0 64 64",
      paths: [
        {
          d: "M30.6983 4.73539C30.6984 1.34782 34.161 -0.917709 37.2617 0.379183L37.4093 0.443562L37.4126 0.445442L56.7025 9.35428C58.3954 10.1174 59.4565 11.8082 59.4569 13.6442V21.1912C59.4569 23.9444 57.112 26.1189 54.3726 25.9069L32.5258 24.2763V39.6193L54.3692 37.9887L54.6252 37.9755C57.2487 37.9116 59.456 40.0302 59.4406 42.6889V50.2358C59.4406 52.086 58.3516 53.7519 56.6895 54.5248L56.6867 54.5257L37.413 63.4183L37.4135 63.4188C34.2705 64.8735 30.6983 62.5825 30.6983 59.1294V51.9373C30.5567 51.9931 30.405 52.0302 30.2458 52.0417L19.585 52.8093C18.6942 52.8733 17.9362 52.1673 17.9361 51.2742V43.3595C17.9361 43.0526 18.0277 42.7648 18.1851 42.5225L9.41491 43.1776H9.41164C6.67967 43.3713 4.33082 41.2037 4.33081 38.4614V25.4342C4.33101 22.6801 6.67776 20.5047 9.41823 20.7185H9.41775L17.9939 21.3585C17.9567 21.2261 17.9361 21.0869 17.9361 20.9431V12.6057C17.9361 11.3884 19.025 10.4599 20.227 10.6522L30.3783 12.2763C30.4899 12.2941 30.5967 12.3247 30.6983 12.3646V4.73539ZM54.5116 39.8111H54.5083L32.5258 41.452V50.9913L57.6135 45.7476V42.6823L57.6106 42.5272C57.5355 40.9328 56.1381 39.6842 54.5116 39.8111ZM17.5836 23.1607C17.7369 23.4005 17.8261 23.6847 17.8261 23.9882V40.1889C17.8261 40.3767 17.7909 40.5566 17.7289 40.7236L30.6983 39.7556V24.1395L17.5836 23.1607ZM32.5258 22.4436L54.5083 24.0845L54.5116 24.085L54.6675 24.093C56.2752 24.1322 57.6293 22.8309 57.6293 21.1912V18.0187L32.5258 12.7711V22.4436Z",
          fill: "#31AAFF"
        }
      ],
      source: "https://composio.dev/favicon.svg"
    }
  },
  palette: [
    "#000000",
    "#31AAFF",
    "#0007CD"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic registration of client TIMON accepted (201)"
  }
};

// src/catalog/context7.json
var context7_default = {
  slug: "context7",
  name: "Context7",
  publisher: "Upstash",
  category: "code",
  tagline: {
    en: "Up-to-date library documentation",
    fr: "Documentation à jour des bibliothèques"
  },
  description: {
    en: "Gives your agents the current documentation and code examples of thousands of libraries and frameworks, so that they write code against the version you use. Works without an account.",
    fr: "Vos agents disposent de la documentation et des exemples à jour de milliers de bibliothèques et frameworks, pour écrire du code sur la version que vous utilisez. Fonctionne sans compte."
  },
  examples: {
    en: [
      "How do I declare a route in the latest version of this framework?",
      "Show an example of a streaming response with this SDK",
      "What changed in the configuration format of version 5?"
    ],
    fr: [
      "Comment déclarer une route dans la dernière version de ce framework ?",
      "Montre un exemple de réponse en streaming avec ce SDK",
      "Qu’est-ce qui a changé dans le format de configuration de la version 5 ?"
    ]
  },
  mcp: {
    url: "https://mcp.context7.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "none"
  },
  links: {
    website: "https://context7.com",
    privacy: "https://upstash.com/trust/privacy.pdf",
    terms: "https://upstash.com/trust/terms.pdf"
  },
  registry: {
    name: "io.github.upstash/context7",
    proof: "documented",
    evidence: "https://github.com/upstash/context7"
  },
  icon: {
    monogram: "C7",
    color: "#000000",
    logo: {
      viewBox: "5 5 18 18",
      paths: [
        {
          d: "M10.5724 15.2565C10.5724 17.5025 9.6613 19.3778 8.17805 21.1047H11.6319L11.6319 22.7786H6.33459V21.1895C7.95557 19.3566 8.58065 17.8628 8.58065 15.2565L10.5724 15.2565Z"
        },
        {
          d: "M17.4276 15.2565C17.4276 17.5025 18.3387 19.3778 19.822 21.1047H16.3681V22.7786H21.6654V21.1895C20.0444 19.3566 19.4194 17.8628 19.4194 15.2565H17.4276Z"
        },
        {
          d: "M10.5724 12.7435C10.5724 10.4975 9.66131 8.62224 8.17807 6.89532L11.6319 6.89532V5.22137L6.33461 5.22137V6.81056C7.95558 8.64343 8.58066 10.1373 8.58066 12.7435L10.5724 12.7435Z"
        },
        {
          d: "M17.4276 12.7435C17.4276 10.4975 18.3387 8.62224 19.822 6.89532L16.3681 6.89532L16.3681 5.22138L21.6654 5.22138V6.81056C20.0445 8.64343 19.4194 10.1373 19.4194 12.7435H17.4276Z"
        }
      ],
      source: "https://context7.com"
    }
  },
  reviewed: {
    on: "2026-11-04",
    probe: "none: anonymous initialize answered 200"
  }
};

// src/catalog/craft.json
var craft_default = {
  slug: "craft",
  name: "Craft",
  publisher: "Craft",
  category: "productivity",
  tagline: {
    en: "Documents, daily notes and tasks",
    fr: "Documents, notes du jour et tâches"
  },
  description: {
    en: "Lets your agents search and read your Craft documents, daily notes and tasks, and add to them. You choose what they reach when you connect: daily notes and tasks, some documents, or a whole space. With write access to a whole space they can also create and delete documents.",
    fr: "Vos agents cherchent et lisent vos documents, notes du jour et tâches Craft, et les complètent. À la connexion, vous choisissez leur portée : notes et tâches, certains documents ou un espace entier. Avec l’écriture sur un espace entier, ils peuvent aussi créer et supprimer des documents."
  },
  examples: {
    en: [
      "What is on my task list for today?",
      "Add a summary of this meeting to today’s daily note",
      "Find the document about the onboarding process"
    ],
    fr: [
      "Qu’y a-t-il dans mes tâches du jour ?",
      "Ajoute le résumé de cette réunion à la note du jour",
      "Retrouve le document sur le parcours d’arrivée"
    ]
  },
  mcp: {
    url: "https://mcp.craft.do/my/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.craft.do",
    privacy: "https://www.craft.do/privacy",
    terms: "https://www.craft.do/terms"
  },
  registry: {
    name: "do.craft.mcp/server",
    proof: "domain"
  },
  icon: {
    monogram: "Cr",
    color: "#FFFFFF",
    logo: {
      viewBox: "-0.5 0 300 300",
      paths: [
        { d: "M137.879 300L137.875 300.001C62.3239 300.001 0.966154 239.232 0.0117188 163.908L2.56478e-10 162.126H137.879V300Z", fill: "#06367A" },
        { d: "M137.879 0.000976562L137.875 0C61.729 6.6569e-06 0.000194275 61.729 0 137.875L2.56478e-10 137.878L137.879 137.878L137.879 0.000976562Z", fill: "#FF51FF" },
        { d: "M160.558 137.882L160.561 137.883C236.707 137.882 298.436 76.1537 298.436 0.00758561V0.00563248L160.558 0.00562043L160.558 137.882Z", fill: "#007EFF" },
        { d: "M160.558 162.124L160.561 162.123C236.112 162.123 297.471 222.891 298.426 298.216L298.436 299.998H160.558V162.124Z", fill: "#0B387C" }
      ],
      source: "https://www.craft.do/images/craft-logo-pack/SVG/craft_logo_black.svg"
    }
  },
  palette: ["#06367A", "#007EFF", "#FF51FF"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/crustdata.json
var crustdata_default = {
  slug: "crustdata",
  name: "Crustdata",
  publisher: "Crustdata",
  category: "research",
  tagline: {
    en: "Data on companies, people and job openings",
    fr: "Données sur les entreprises, les personnes et les offres d’emploi"
  },
  description: {
    en: "Lets your agents find and enrich companies and people, search job listings and recent social posts, and read web pages. They can retrieve emails and phone numbers. Requests spend Crustdata credits.",
    fr: "Vos agents trouvent et enrichissent entreprises et personnes, cherchent offres d’emploi et publications récentes, et lisent des pages web. Ils peuvent obtenir des e-mails et des numéros de téléphone. Les requêtes consomment des crédits Crustdata."
  },
  examples: {
    en: [
      "Show me AI startups with 100 to 500 employees",
      "Which jobs is this company hiring for right now?",
      "Who leads engineering at this company?"
    ],
    fr: [
      "Montre des start-up d’IA de 100 à 500 salariés",
      "Quels postes cette entreprise recrute-t-elle en ce moment ?",
      "Qui dirige l’ingénierie dans cette entreprise ?"
    ]
  },
  mcp: {
    url: "https://mcp.crustdata.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://crustdata.com",
    privacy: "https://crustdata.com/privacy",
    terms: "https://crustdata.com/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.crustdata.com/for-agents/mcp"
  },
  icon: {
    monogram: "Cr",
    color: "#FFFFFF",
    logo: {
      viewBox: "3.4 -9.6 184 184",
      paths: [
        {
          d: "M60 0H131C139 0 146 4 150 11L184.6 70.5C186.6 74 187.2 78 187.2 82C187.2 86 186.6 90 184.6 94L150 153.5C146 160.5 139 164.7 131 164.7H60C52 164.7 45 160.5 41 153.5L6 94C4 90 3.6 86 3.6 82C3.6 78 4 74 6 70.5L41 11C45 4 52 0 60 0ZM116.5 12H67C58 12 51.5 16.2 47.8 23.2L23 67.5ZM121 24.2L32.8 76.2H92L93.3 73.5ZM138.2 18.5L137 20L107.5 72.5L106.3 76.2H172L170.7 72.5L141.7 22.5C140.5 20.5 139.3 19 138.2 18.5ZM34.2 88.7L121.7 140.5L93.5 93.3L92 88.7ZM106.3 88.7L108 93.5L137.3 142.5L139.2 145.2L141 143L170.7 92.5L172 88.7ZM22.7 96.7L47.8 141.5C51.5 148.6 58 152.7 67 152.7H117.8Z",
          fill: "#5644ED"
        }
      ],
      source: "https://mintcdn.com/crustdata/D_7b8rIJs3leJu3M/logo/crustdata-logo-full-black.png"
    }
  },
  palette: [
    "#5644ED",
    "#17142F"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic registration of client TIMON accepted (201)"
  }
};

// src/catalog/customerio.json
var customerio_default = {
  slug: "customerio",
  name: "Customer.io",
  publisher: "Customer.io",
  category: "marketing",
  tagline: {
    en: "Customer messaging: segments, automations and sends",
    fr: "Messages clients : segments, automatisations et envois"
  },
  description: {
    en: "Lets your agents read your Customer.io workspace, work with segments, and create or change automations and one-time sends. They can send messages to your customers and delete resources. Reading, writing and deleting are separate tools.",
    fr: "Vos agents lisent votre espace Customer.io, travaillent sur les segments, créent ou modifient automatisations et envois ponctuels. Ils peuvent envoyer des messages à vos clients et supprimer des éléments. Lire, écrire et supprimer sont des outils distincts."
  },
  examples: {
    en: [
      "How did last week’s campaigns perform?",
      "Create a segment of users inactive for 30 days",
      "Draft an onboarding automation for new sign-ups"
    ],
    fr: [
      "Quels résultats pour les campagnes de la semaine dernière ?",
      "Crée un segment des utilisateurs inactifs depuis 30 jours",
      "Prépare une automatisation d’accueil pour les inscrits"
    ]
  },
  mcp: {
    url: "https://mcp.customer.io/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://customer.io",
    privacy: "https://customer.io/legal/privacy-policy",
    terms: "https://customer.io/legal/terms-of-service"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.customer.io/ai/mcp-server/"
  },
  icon: {
    monogram: "Ci",
    color: "#00262B",
    logo: {
      viewBox: "201.3 201.3 597.4 597.4",
      paths: [
        {
          d: "M350.664 500L500 649.338L350.664 798.673H201.327V649.338L350.664 500Z",
          fill: "#BDFFBD"
        },
        {
          d: "M350.664 500L500 350.664L350.664 201.327H201.327V350.664L350.664 500Z",
          fill: "#BDFFBD"
        },
        {
          d: "M798.673 350.664L649.338 201.327H500V350.664L649.338 500L500 649.338V798.673H649.338L798.673 649.338V350.664Z",
          fill: "#BDFFBD"
        }
      ],
      source: "https://customer.io/favicon.svg"
    }
  },
  palette: [
    "#00262B",
    "#BDFFBD"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic registration of client TIMON accepted (201)"
  }
};

// src/catalog/customerio-eu.json
var customerio_eu_default = {
  slug: "customerio-eu",
  name: "Customer.io EU",
  publisher: "Customer.io",
  category: "marketing",
  tagline: {
    en: "Customer.io for accounts hosted in the European Union",
    fr: "Customer.io pour les comptes hébergés dans l’Union européenne"
  },
  description: {
    en: "The European address of Customer.io, for EU accounts that the main one does not connect. Your agents read the workspace and create or change segments, automations and sends. They can send messages to your customers and delete resources.",
    fr: "L’adresse européenne de Customer.io, pour les comptes UE que l’adresse principale ne connecte pas. Vos agents lisent l’espace et créent ou modifient segments, automatisations et envois. Ils peuvent écrire à vos clients et supprimer des éléments."
  },
  examples: {
    en: [
      "List the automations that are running",
      "How many people are in this segment?",
      "Prepare a one-time send to trial users"
    ],
    fr: [
      "Liste les automatisations en cours",
      "Combien de personnes contient ce segment ?",
      "Prépare un envoi ponctuel aux utilisateurs en essai"
    ]
  },
  mcp: {
    url: "https://mcp-eu.customer.io/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://customer.io",
    privacy: "https://customer.io/legal/privacy-policy",
    terms: "https://customer.io/legal/terms-of-service"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.customer.io/ai/mcp-server/"
  },
  icon: {
    monogram: "Ci",
    color: "#00262B",
    logo: {
      viewBox: "201.3 201.3 597.4 597.4",
      paths: [
        {
          d: "M350.664 500L500 649.338L350.664 798.673H201.327V649.338L350.664 500Z",
          fill: "#BDFFBD"
        },
        {
          d: "M350.664 500L500 350.664L350.664 201.327H201.327V350.664L350.664 500Z",
          fill: "#BDFFBD"
        },
        {
          d: "M798.673 350.664L649.338 201.327H500V350.664L649.338 500L500 649.338V798.673H649.338L798.673 649.338V350.664Z",
          fill: "#BDFFBD"
        }
      ],
      source: "https://customer.io/favicon.svg"
    }
  },
  palette: [
    "#00262B",
    "#BDFFBD"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic registration of client TIMON accepted (201)"
  }
};

// src/catalog/dart.json
var dart_default = {
  slug: "dart",
  name: "Dart",
  publisher: "Dart",
  category: "productivity",
  tagline: {
    en: "Tasks and documents for project teams",
    fr: "Tâches et documents pour les équipes projet"
  },
  description: {
    en: "Lets your agents list, create, update and comment tasks and documents in your Dart workspace on your behalf. They can also delete them: deleted items go to the trash.",
    fr: "Vos agents listent, créent, modifient et commentent les tâches et les documents de votre espace Dart en votre nom. Ils peuvent aussi les supprimer : les éléments supprimés vont à la corbeille."
  },
  examples: {
    en: [
      "Show my tasks in a table",
      "Record an action item to review the new designs",
      "Mark my top priority task as in progress"
    ],
    fr: [
      "Affiche mes tâches dans un tableau",
      "Note une action : relire les nouvelles maquettes",
      "Passe ma tâche la plus prioritaire en cours"
    ]
  },
  mcp: {
    url: "https://mcp.dartai.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.dartai.com",
    privacy: "https://app.dartai.com/legal/privacy-policy",
    terms: "https://app.dartai.com/legal/terms-of-use"
  },
  registry: {
    name: "com.dartai/dart",
    proof: "domain"
  },
  icon: {
    monogram: "Da",
    color: "#5420DD",
    logo: {
      viewBox: "153.7 153.67 477.4 477.4",
      paths: [
        {
          d: "M337.145 540.64L337.1 540.617C311.535 529.178 289.58 510.974 273.606 487.968C257.632 464.963 248.245 438.031 246.46 410.081C246.325 407.386 245.159 404.846 243.204 402.986C241.249 401.126 238.654 400.088 235.955 400.088L226.208 399.984C214.319 399.853 202.954 395.074 194.544 386.67L187.518 379.644C186.079 378.207 184.256 377.217 182.267 376.795C180.278 376.373 178.209 376.536 176.311 377.265C174.412 377.993 172.766 379.256 171.57 380.901C170.374 382.545 169.68 384.501 169.573 386.531V386.55C169.316 391.024 169.188 395.534 169.188 400.08C169.188 491.623 222.457 570.736 299.682 608.072C301.75 609.074 303.835 610.045 305.936 610.985L306.654 611.308C308.529 612.065 310.582 612.266 312.569 611.887C314.555 611.508 316.39 610.565 317.855 609.171C317.978 609.052 318.093 608.937 318.212 608.814L340.728 586.294C342.25 584.771 343.106 582.706 343.107 580.552V550.095C343.102 548.118 342.54 546.183 341.485 544.511C340.431 542.839 338.927 541.497 337.145 540.64Z"
        },
        {
          d: "M438.606 400.26C438.661 390.314 434.85 380.737 427.978 373.547C427.952 373.517 427.924 373.489 427.894 373.462L426.74 372.309C426.714 372.279 426.686 372.251 426.656 372.225L397.514 343.083L343.088 288.657V247.32C343.088 234.704 338.076 222.605 329.155 213.684L274.315 158.844C272.007 156.535 269.065 154.962 265.863 154.325C262.661 153.687 259.342 154.014 256.325 155.264C253.309 156.513 250.731 158.63 248.918 161.345C247.104 164.06 246.137 167.252 246.138 170.517V246.14H170.519C167.301 246.139 164.154 247.079 161.463 248.844C158.773 250.608 156.657 253.121 155.376 256.072C154.095 259.024 153.704 262.285 154.253 265.456C154.801 268.626 156.264 271.567 158.461 273.917L213.709 329.165C222.63 338.086 234.729 343.098 247.344 343.098H288.69L343.104 397.508L372.2 426.604L372.254 426.662L373.56 427.969L373.618 428.022C380.802 434.863 390.358 438.653 400.277 438.596C421.298 438.508 438.521 421.3 438.606 400.26Z"
        },
        {
          d: "M629.635 374.407C627.306 353.317 622.064 332.652 614.057 313.002C579.676 228.635 496.827 169.171 400.115 169.171C395.656 169.171 391.23 169.299 386.835 169.555H386.755C384.757 169.675 382.835 170.361 381.214 171.534C379.593 172.707 378.34 174.318 377.602 176.178C376.863 178.037 376.671 180.069 377.046 182.034C377.422 184 378.349 185.817 379.721 187.274L386.797 194.35C395.324 202.877 400.115 214.443 400.115 226.502V236.226C400.182 238.855 401.232 241.362 403.057 243.255C404.882 245.148 407.35 246.288 409.974 246.45C410.024 246.454 410.074 246.454 410.124 246.45C422.071 247.213 433.889 249.371 445.335 252.881C467.344 259.667 487.555 271.293 504.487 286.906C521.419 302.518 534.643 321.722 543.189 343.109C544.726 346.953 546.108 350.876 547.332 354.878C549.36 361.47 550.935 368.193 552.048 374.999C553.408 383.298 554.089 391.693 554.085 400.102C554.093 411.743 552.783 423.348 550.181 434.694C546.651 450.046 540.774 464.762 532.758 478.323C519.493 500.764 500.773 519.491 478.336 532.763C464.775 540.777 450.059 546.652 434.707 550.183C426.617 552.037 418.391 553.237 410.108 553.769C407.419 553.913 404.887 555.083 403.035 557.038C401.182 558.993 400.15 561.584 400.149 564.277V599.957C400.148 602.501 399.138 604.941 397.34 606.741L391.267 612.818C391.235 612.844 391.205 612.874 391.179 612.906L390.821 613.264C390.79 613.291 390.76 613.321 390.733 613.352L390.652 613.44L385.721 618.372L385.636 618.453L385.313 618.775L385.233 618.86C384.322 619.863 383.715 621.103 383.48 622.438C383.246 623.772 383.394 625.145 383.907 626.399C384.421 627.652 385.279 628.735 386.382 629.521C387.485 630.307 388.789 630.764 390.141 630.84H390.237C393.525 630.981 396.829 631.052 400.149 631.052C412.199 631.056 424.232 630.124 436.137 628.265C471.4 622.736 504.891 609.071 533.957 588.353C567.313 564.618 593.781 532.467 610.667 495.173C619.217 476.291 625.165 456.337 628.348 435.855C630.183 424.028 631.101 412.078 631.096 400.11C631.082 391.522 630.594 382.941 629.635 374.407ZM583.946 343.113L583.977 343.082V343.113H583.946Z"
        }
      ],
      source: "https://www.dartai.com/brand"
    }
  },
  palette: [
    "#5420DD",
    "#7B4DFF",
    "#B7A0FF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; a real dynamic client registration with a local redirect was accepted (201)"
  }
};

// src/catalog/datadog.json
var datadog_default = {
  slug: "datadog",
  name: "Datadog",
  publisher: "Datadog",
  category: "code",
  tagline: {
    en: "Logs, metrics, traces and monitors, US1 site",
    fr: "Journaux, métriques, traces et moniteurs, site US1"
  },
  description: {
    en: "Lets your agents search logs, metrics, traces, events and incidents, and create or change notebooks and dashboards. Its write tools can also create, change or delete other supported resources. For accounts on the US1 site, datadoghq.com.",
    fr: "Vos agents parcourent journaux, métriques, traces, événements et incidents, et créent ou modifient notebooks et tableaux de bord. Ses outils d’écriture peuvent aussi créer, modifier ou supprimer d’autres ressources prises en charge. Pour les comptes du site US1, datadoghq.com."
  },
  examples: {
    en: [
      "Which services had the most errors in the last hour?",
      "Show the slowest traces of the checkout service",
      "Create a notebook that sums up this incident"
    ],
    fr: [
      "Quels services ont eu le plus d’erreurs depuis une heure ?",
      "Montre les traces les plus lentes du service de paiement",
      "Crée un notebook qui résume cet incident"
    ]
  },
  mcp: {
    url: "https://mcp.datadoghq.com/v1/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.datadoghq.com",
    privacy: "https://www.datadoghq.com/legal/privacy/",
    terms: "https://www.datadoghq.com/legal/terms/"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.datadoghq.com/mcp_server/setup.md"
  },
  icon: {
    monogram: "Dd",
    color: "#632CA6",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        { d: "M19.57 17.04l-1.997-1.316-1.665 2.782-1.937-.567-1.706 2.604.087.82 9.274-1.71-.538-5.794zm-8.649-2.498l1.488-.204c.241.108.409.15.697.223.45.117.97.23 1.741-.16.18-.088.553-.43.704-.625l6.096-1.106.622 7.527-10.444 1.882zm11.325-2.712l-.602.115L20.488 0 .789 2.285l2.427 19.693 2.306-.334c-.184-.263-.471-.581-.96-.989-.68-.564-.44-1.522-.039-2.127.53-1.022 3.26-2.322 3.106-3.956-.056-.594-.15-1.368-.702-1.898-.02.22.017.432.017.432s-.227-.289-.34-.683c-.112-.15-.2-.199-.319-.4-.085.233-.073.503-.073.503s-.186-.437-.216-.807c-.11.166-.137.48-.137.48s-.241-.69-.186-1.062c-.11-.323-.436-.965-.343-2.424.6.421 1.924.321 2.44-.439.171-.251.288-.939-.086-2.293-.24-.868-.835-2.16-1.066-2.651l-.028.02c.122.395.374 1.223.47 1.625.293 1.218.372 1.642.234 2.204-.116.488-.397.808-1.107 1.165-.71.358-1.653-.514-1.713-.562-.69-.55-1.224-1.447-1.284-1.883-.062-.477.275-.763.445-1.153-.243.07-.514.192-.514.192s.323-.334.722-.624c.165-.109.262-.178.436-.323a9.762 9.762 0 0 0-.456.003s.42-.227.855-.392c-.318-.014-.623-.003-.623-.003s.937-.419 1.678-.727c.509-.208 1.006-.147 1.286.257.367.53.752.817 1.569.996.501-.223.653-.337 1.284-.509.554-.61.99-.688.99-.688s-.216.198-.274.51c.314-.249.66-.455.66-.455s-.134.164-.259.426l.03.043c.366-.22.797-.394.797-.394s-.123.156-.268.358c.277-.002.838.012 1.056.037 1.285.028 1.552-1.374 2.045-1.55.618-.22.894-.353 1.947.68.903.888 1.609 2.477 1.259 2.833-.294.295-.874-.115-1.516-.916a3.466 3.466 0 0 1-.716-1.562 1.533 1.533 0 0 0-.497-.85s.23.51.23.96c0 .246.03 1.165.424 1.68-.039.076-.057.374-.1.43-.458-.554-1.443-.95-1.604-1.067.544.445 1.793 1.468 2.273 2.449.453.927.186 1.777.416 1.997.065.063.976 1.197 1.15 1.767.306.994.019 2.038-.381 2.685l-1.117.174c-.163-.045-.273-.068-.42-.153.08-.143.241-.5.243-.572l-.063-.111c-.348.492-.93.97-1.414 1.245-.633.359-1.363.304-1.838.156-1.348-.415-2.623-1.327-2.93-1.566 0 0-.01.191.048.234.34.383 1.119 1.077 1.872 1.56l-1.605.177.759 5.908c-.337.048-.39.071-.757.124-.325-1.147-.946-1.895-1.624-2.332-.599-.384-1.424-.47-2.214-.314l-.05.059a2.851 2.851 0 0 1 1.863.444c.654.413 1.181 1.481 1.375 2.124.248.822.42 1.7-.248 2.632-.476.662-1.864 1.028-2.986.237.3.481.705.876 1.25.95.809.11 1.577-.03 2.106-.574.452-.464.69-1.434.628-2.456l.714-.104.258 1.834 11.827-1.424zM15.05 6.848c-.034.075-.085.125-.007.37l.004.014.013.032.032.073c.14.287.295.558.552.696.067-.011.136-.019.207-.023.242-.01.395.028.492.08.009-.048.01-.119.005-.222-.018-.364.072-.982-.626-1.308-.264-.122-.634-.084-.757.068a.302.302 0 0 1 .058.013c.186.066.06.13.027.207m1.958 3.392c-.092-.05-.52-.03-.821.005-.574.068-1.193.267-1.328.372-.247.191-.135.523.047.66.511.382.96.638 1.432.575.29-.038.546-.497.728-.914.124-.288.124-.598-.058-.698m-5.077-2.942c.162-.154-.805-.355-1.556.156-.554.378-.571 1.187-.041 1.646.053.046.096.078.137.104a4.77 4.77 0 0 1 1.396-.412c.113-.125.243-.345.21-.745-.044-.542-.455-.456-.146-.749" }
      ],
      source: "https://simpleicons.org/?q=datadog"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/datadog-eu.json
var datadog_eu_default = {
  slug: "datadog-eu",
  name: "Datadog EU",
  publisher: "Datadog",
  category: "code",
  tagline: {
    en: "Logs, metrics, traces and monitors, EU1 site",
    fr: "Journaux, métriques, traces et moniteurs, site EU1"
  },
  description: {
    en: "Lets your agents search logs, metrics, traces, events and incidents, and create or change notebooks and dashboards. Its write tools can also create, change or delete other supported resources. For accounts on the EU1 site, datadoghq.eu.",
    fr: "Vos agents parcourent journaux, métriques, traces, événements et incidents, et créent ou modifient notebooks et tableaux de bord. Ses outils d’écriture peuvent aussi créer, modifier ou supprimer d’autres ressources prises en charge. Pour les comptes du site EU1, datadoghq.eu."
  },
  examples: {
    en: [
      "Which services had the most errors in the last hour?",
      "Show the slowest traces of the checkout service",
      "Create a notebook that sums up this incident"
    ],
    fr: [
      "Quels services ont eu le plus d’erreurs depuis une heure ?",
      "Montre les traces les plus lentes du service de paiement",
      "Crée un notebook qui résume cet incident"
    ]
  },
  mcp: {
    url: "https://mcp.datadoghq.eu/v1/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.datadoghq.com",
    privacy: "https://www.datadoghq.com/legal/privacy/",
    terms: "https://www.datadoghq.com/legal/terms/"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.datadoghq.com/mcp_server/setup.md"
  },
  icon: {
    monogram: "De",
    color: "#632CA6",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        { d: "M19.57 17.04l-1.997-1.316-1.665 2.782-1.937-.567-1.706 2.604.087.82 9.274-1.71-.538-5.794zm-8.649-2.498l1.488-.204c.241.108.409.15.697.223.45.117.97.23 1.741-.16.18-.088.553-.43.704-.625l6.096-1.106.622 7.527-10.444 1.882zm11.325-2.712l-.602.115L20.488 0 .789 2.285l2.427 19.693 2.306-.334c-.184-.263-.471-.581-.96-.989-.68-.564-.44-1.522-.039-2.127.53-1.022 3.26-2.322 3.106-3.956-.056-.594-.15-1.368-.702-1.898-.02.22.017.432.017.432s-.227-.289-.34-.683c-.112-.15-.2-.199-.319-.4-.085.233-.073.503-.073.503s-.186-.437-.216-.807c-.11.166-.137.48-.137.48s-.241-.69-.186-1.062c-.11-.323-.436-.965-.343-2.424.6.421 1.924.321 2.44-.439.171-.251.288-.939-.086-2.293-.24-.868-.835-2.16-1.066-2.651l-.028.02c.122.395.374 1.223.47 1.625.293 1.218.372 1.642.234 2.204-.116.488-.397.808-1.107 1.165-.71.358-1.653-.514-1.713-.562-.69-.55-1.224-1.447-1.284-1.883-.062-.477.275-.763.445-1.153-.243.07-.514.192-.514.192s.323-.334.722-.624c.165-.109.262-.178.436-.323a9.762 9.762 0 0 0-.456.003s.42-.227.855-.392c-.318-.014-.623-.003-.623-.003s.937-.419 1.678-.727c.509-.208 1.006-.147 1.286.257.367.53.752.817 1.569.996.501-.223.653-.337 1.284-.509.554-.61.99-.688.99-.688s-.216.198-.274.51c.314-.249.66-.455.66-.455s-.134.164-.259.426l.03.043c.366-.22.797-.394.797-.394s-.123.156-.268.358c.277-.002.838.012 1.056.037 1.285.028 1.552-1.374 2.045-1.55.618-.22.894-.353 1.947.68.903.888 1.609 2.477 1.259 2.833-.294.295-.874-.115-1.516-.916a3.466 3.466 0 0 1-.716-1.562 1.533 1.533 0 0 0-.497-.85s.23.51.23.96c0 .246.03 1.165.424 1.68-.039.076-.057.374-.1.43-.458-.554-1.443-.95-1.604-1.067.544.445 1.793 1.468 2.273 2.449.453.927.186 1.777.416 1.997.065.063.976 1.197 1.15 1.767.306.994.019 2.038-.381 2.685l-1.117.174c-.163-.045-.273-.068-.42-.153.08-.143.241-.5.243-.572l-.063-.111c-.348.492-.93.97-1.414 1.245-.633.359-1.363.304-1.838.156-1.348-.415-2.623-1.327-2.93-1.566 0 0-.01.191.048.234.34.383 1.119 1.077 1.872 1.56l-1.605.177.759 5.908c-.337.048-.39.071-.757.124-.325-1.147-.946-1.895-1.624-2.332-.599-.384-1.424-.47-2.214-.314l-.05.059a2.851 2.851 0 0 1 1.863.444c.654.413 1.181 1.481 1.375 2.124.248.822.42 1.7-.248 2.632-.476.662-1.864 1.028-2.986.237.3.481.705.876 1.25.95.809.11 1.577-.03 2.106-.574.452-.464.69-1.434.628-2.456l.714-.104.258 1.834 11.827-1.424zM15.05 6.848c-.034.075-.085.125-.007.37l.004.014.013.032.032.073c.14.287.295.558.552.696.067-.011.136-.019.207-.023.242-.01.395.028.492.08.009-.048.01-.119.005-.222-.018-.364.072-.982-.626-1.308-.264-.122-.634-.084-.757.068a.302.302 0 0 1 .058.013c.186.066.06.13.027.207m1.958 3.392c-.092-.05-.52-.03-.821.005-.574.068-1.193.267-1.328.372-.247.191-.135.523.047.66.511.382.96.638 1.432.575.29-.038.546-.497.728-.914.124-.288.124-.598-.058-.698m-5.077-2.942c.162-.154-.805-.355-1.556.156-.554.378-.571 1.187-.041 1.646.053.046.096.078.137.104a4.77 4.77 0 0 1 1.396-.412c.113-.125.243-.345.21-.745-.044-.542-.455-.456-.146-.749" }
      ],
      source: "https://simpleicons.org/?q=datadog"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/dataforseo.json
var dataforseo_default = {
  slug: "dataforseo",
  name: "DataForSEO",
  publisher: "DataForSEO",
  category: "research",
  tagline: {
    en: "SERPs, keywords, backlinks and site audits",
    fr: "SERP, mots-clés, backlinks et audits de site"
  },
  description: {
    en: "Lets your agents query DataForSEO’s live SEO data: search results, keyword volumes, backlinks, on-page audits, business listings and domain data. Calls to the data APIs are billed to your DataForSEO balance.",
    fr: "Vos agents interrogent les données SEO en direct de DataForSEO : résultats de recherche, volumes de mots-clés, backlinks, audits de pages, fiches d’établissements et données de domaines. Les appels aux API de données sont débités de votre solde DataForSEO."
  },
  examples: {
    en: [
      "What are the top ten results for “standing desk” in France?",
      "Search volume and difficulty for these five keywords",
      "Which domains link to our competitor but not to us?"
    ],
    fr: [
      "Quels sont les dix premiers résultats pour « bureau assis-debout » en France ?",
      "Volume de recherche et difficulté de ces cinq mots-clés",
      "Quels domaines pointent vers notre concurrent mais pas vers nous ?"
    ]
  },
  mcp: {
    url: "https://mcp.dataforseo.com/v3/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://dataforseo.com",
    privacy: "https://dataforseo.com/privacy-policy",
    terms: "https://dataforseo.com/terms-of-service"
  },
  registry: {
    proof: "publisher",
    evidence: "https://dataforseo.com/help-center/connecting-the-remote-dataforseo-mcp-server-using-oauth"
  },
  icon: {
    monogram: "DS",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 0.05 512 512",
      paths: [
        {
          d: "M229.7 0.3L282.8 0.2 284.3 1.1 315.8 6.3 337.3 12.4 360.3 21.4 382.3 32.6 405.8 47.7 427.8 65.5 447.8 85.8 466 108.8 479.8 130.8 491.2 153.8 501.1 180.3 506.9 203.3 511 229.8 512 256.3 419.3 256.3 418 237.8 415.1 221.3 412 209.8 406.1 193.8 399.1 179.3 391.1 166.3 382.1 154.3 369.2 140.3 359.3 131.4 347.3 122.4 334.3 114.5 319.8 107.4 303.8 101.5 287.8 97.5 273.8 95.4 256.8 94.4 239.3 95.3 225.8 97.3 208.8 101.4 192.3 107.3 177.8 114.4 164.3 122.7 154.8 129.5 141.5 141.3 130.5 153.3 120.4 166.8 113.5 177.8 106.5 191.8 100.7 207.3 96.4 222.8 93.5 240.8 92.7 256.3 0.3 256.5 0.2 230.8 1 229.8 4.3 205.8 10.4 181.3 16.5 163.8 24.7 144.8 38.5 119.8 55.5 95.8 68.5 80.8 80.8 68.5 97.3 54.3 117.8 39.7 137.3 28.3 153.8 20.5 180.8 10.5 199.3 5.5ZM254.7 153.3L263.8 153.5 277.3 155.4 291.3 159.4 300.8 163.5 311.3 169.4 325.8 180.5 340 196.8 350.1 214.3 356 231.3 358.2 243.8 359 256.3 153 256.3 153.3 245.8 155.5 232.8 161.5 214.8 169.7 199.8 182.7 183.8 190.8 176.5 201.8 168.5 217.8 160.5 225.8 157.7 239.8 154.5Z",
          fill: "#202D9E"
        },
        {
          d: "M0 256.8L92.6 256.8 93.4 273.3 97.4 297.3 103.6 316.8 112.4 335.8 122.4 351.8 135.3 367.8 148.8 380.9 161.8 391.1 179.8 402.2 197.3 410.1 219.8 417.1 238.8 420.2 259.3 421.1 281.8 419.1 303.3 414.1 328.8 404.5 391 469.8 392.9 471.8 392.6 472.8 365.3 488 334.8 500 307.8 507.1 290.3 510.1 269.8 511.9 230.8 511.1 198.8 506 180.3 501 165.3 495.9 134.8 482 107.3 464.8 96.8 457 80.3 442.8 66.5 428.8 56.6 417.3 46.4 403.8 35.4 386.8 20.5 357.8 9.6 327.8 4.5 306.8 0.2 280.8ZM153.1 256.8L357.8 256.5 358.9 256.8 358.9 261.3 355.9 281.8 350.1 298.3 340.9 314.8 333.9 323.8 325.8 332.1 311.8 343 299.3 350 291.8 353 272.3 358.1 253.8 359.3 244.8 358.9 232.8 356.9 212.8 350 194.7 339.3 179.6 325.8 168.7 311.3 159.6 293.3 154.5 275.3ZM419.1 256.8L512 256.8 511.1 280.8 508 303.3 504 320.8 497.1 343.3 487 367.3 475.9 387.8 464 405.8 450.8 422.2 387.2 355.8 387.4 354.3 401.2 332.3 411.1 308.3 417 284.3 418.9 266.8Z",
          fill: "#FBD000"
        }
      ],
      source: "https://dataforseo.com/wp-content/uploads/2022/04/cropped-favicon_512-1.png"
    }
  },
  palette: [
    "#202D9E",
    "#FBD000"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic client registration accepted (201) for the local redirect address"
  }
};

// src/catalog/dealroom.json
var dealroom_default = {
  slug: "dealroom",
  name: "Dealroom",
  publisher: "Dealroom",
  category: "research",
  tagline: {
    en: "Startups, investors and funding rounds",
    fr: "Startups, investisseurs et levées de fonds"
  },
  description: {
    en: "Lets your agents search Dealroom for companies, investors, founders, universities, funding rounds and exits, and compare them. Every tool only reads; nothing is written to your account. Requires a Dealroom Premium+ seat.",
    fr: "Vos agents cherchent dans Dealroom les entreprises, investisseurs, fondateurs, universités, levées de fonds et sorties, et les comparent. Tous les outils sont en lecture seule, rien n’est écrit dans votre compte. Un siège Dealroom Premium+ est nécessaire."
  },
  examples: {
    en: [
      "Which climate tech startups in Germany raised a Series A this year?",
      "Profile this investor: focus, portfolio and frequent co-investors",
      "Compare these three companies on funding and team growth"
    ],
    fr: [
      "Quelles startups climat allemandes ont levé une série A cette année ?",
      "Dresse le profil de cet investisseur : thèse, portefeuille et co-investisseurs",
      "Compare ces trois entreprises sur les levées et la croissance de l’équipe"
    ]
  },
  mcp: {
    url: "https://mcp.dealroom.co/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://dealroom.co",
    privacy: "https://dealroom.co/privacy-policy",
    terms: "https://dealroom.co/terms-and-conditions"
  },
  registry: {
    proof: "publisher",
    evidence: "https://dealroom.co/mcp/dealroom-mcp-reference.md"
  },
  icon: {
    monogram: "Dr",
    color: "#001234",
    logo: {
      viewBox: "6 6 41.3 41.3",
      paths: [
        {
          d: "M17,38.2v-17h6.21v17Zm14,0H24.82V15.07h7.87q5.56,0,8.6,2.85t3,8.23c0,3.85-1.06,6.83-3.19,8.91s-5.11,3.13-9,3.14ZM31,33.07h1.3a5.05,5.05,0,0,0,4.17-1.65,8,8,0,0,0,1.33-5.05,7.34,7.34,0,0,0-1.26-4.72,4.66,4.66,0,0,0-3.82-1.53H31ZM9.15,38.2V27.55h6.21V38.2Z"
        }
      ],
      source: "https://dealroom.co/dealroom-logo-darkblue.svg"
    }
  },
  palette: [
    "#001234",
    "#3E64E0"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic client registration accepted (201) for the local redirect address"
  }
};

// src/catalog/deepledger.json
var deepledger_default = {
  slug: "deepledger",
  name: "DeepLedger",
  publisher: "DeepLedger",
  category: "business",
  tagline: {
    en: "QuickBooks and Xero bookkeeping through one connection",
    fr: "La comptabilité QuickBooks et Xero par une seule connexion"
  },
  description: {
    en: "Lets your agents read and record your books through DeepLedger, which links QuickBooks and Xero: bills, invoices, payments, journal entries and reports, for daily bookkeeping and the month-end close. In QuickBooks Online, voiding, deleting and emailing a customer wait for your confirmation. Needs a DeepLedger account with your accounting software connected.",
    fr: "Vos agents lisent et saisissent votre comptabilité via DeepLedger, relié à QuickBooks et Xero : factures, paiements, écritures et rapports, au quotidien et à la clôture du mois. Dans QuickBooks Online, annuler, supprimer ou écrire à un client attend votre confirmation. Il faut un compte DeepLedger avec votre logiciel comptable connecté."
  },
  examples: {
    en: [
      "Compare this month’s profit and loss with last month’s",
      "Which bills look like duplicates?",
      "Record these expenses to the right accounts"
    ],
    fr: [
      "Compare le compte de résultat de ce mois au précédent",
      "Quelles factures fournisseurs semblent en double ?",
      "Saisis ces dépenses dans les bons comptes"
    ]
  },
  mcp: {
    url: "https://mcp.deepledger.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://deepledger.ai",
    privacy: "https://deepledger.ai/privacy",
    terms: "https://deepledger.ai/terms"
  },
  registry: {
    name: "ai.deepledger/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "DL",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 0 200 200",
      paths: [
        {
          d: "M103.62 21.13L103.61 21.14L103.52 21.19L103.33 21.28L103.06 21.43L102.7 21.63L102.26 21.88L101.75 22.18L101.16 22.53L100.51 22.94L99.79 23.39L99.01 23.9L98.17 24.45L97.29 25.06L96.36 25.72L95.38 26.43L94.37 27.2L93.33 28.01L92.25 28.88L91.15 29.79L90.03 30.76L88.9 31.77L87.75 32.84L86.59 33.96L85.43 35.13L84.27 36.35L83.12 37.61L81.97 38.93L80.84 40.3L79.72 41.71L78.62 43.18L77.55 44.69L76.5 46.26L75.49 47.87L74.51 49.53L73.58 51.24L72.68 53L71.83 54.8L71.03 56.66L70.28 58.57L69.59 60.52L69 62.42L68.53 64.21L68.17 65.92L67.92 67.53L67.75 69.05L67.68 70.49L67.69 71.84L67.77 73.12L67.92 74.31L68.14 75.44L68.42 76.51L68.76 77.52L69.15 78.48L69.6 79.39L70.11 80.27L70.67 81.11L71.29 81.93L71.97 82.72L72.7 83.48L73.51 84.22L74.37 84.93L75.3 85.62L76.28 86.27L77.33 86.9L78.44 87.5L79.61 88.07L80.82 88.6L82.09 89.09L83.41 89.55L84.77 89.98L86.17 90.36L87.61 90.7L89.08 91.01L90.59 91.27L92.11 91.49L93.66 91.68L95.23 91.82L96.81 91.92L98.4 91.98L100.1 92L100.1 92L102.17 92.3L104.09 93.12L105.73 94.41L106.98 96.09L107.75 98.03L108 100.1L107.7 102.17L106.88 104.09L105.59 105.73L103.91 106.98L101.97 107.75L99.9 108L99.9 108L98 107.97L96 107.9L94 107.77L92.01 107.59L90.02 107.36L88.04 107.07L86.08 106.72L84.13 106.32L82.2 105.86L80.29 105.34L78.4 104.75L76.54 104.1L74.71 103.38L72.91 102.6L71.14 101.74L69.42 100.81L67.74 99.8L66.1 98.71L64.52 97.54L62.99 96.28L61.54 94.94L60.15 93.51L58.84 91.98L57.62 90.37L56.49 88.68L55.47 86.89L54.56 85.03L53.76 83.09L53.09 81.07L52.54 79L52.13 76.86L51.85 74.66L51.7 72.41L51.68 70.12L51.8 67.78L52.06 65.4L52.45 62.98L52.97 60.52L53.62 58.02L54.41 55.48L55.28 52.99L56.23 50.58L57.24 48.23L58.31 45.96L59.43 43.76L60.61 41.62L61.82 39.55L63.08 37.55L64.37 35.62L65.69 33.76L67.03 31.96L68.4 30.23L69.78 28.57L71.17 26.97L72.56 25.44L73.96 23.98L75.35 22.57L76.74 21.23L78.11 19.96L79.47 18.74L80.8 17.59L82.11 16.5L83.39 15.47L84.64 14.5L85.84 13.59L87.01 12.74L88.13 11.95L89.19 11.21L90.2 10.54L91.15 9.92L92.04 9.36L92.85 8.86L93.6 8.41L94.27 8.02L94.85 7.69L95.35 7.41L95.76 7.19L96.08 7.02L96.28 6.91L96.38 6.87L96.38 6.87L98.35 6.17L100.43 6.01L102.48 6.4L104.37 7.3L105.95 8.66L107.13 10.38L107.83 12.35L107.99 14.43L107.6 16.48L106.7 18.37L105.34 19.95L103.62 21.13Z",
          fill: "#4285F4"
        },
        {
          d: "M15.36 153.54L15.41 153.47L15.52 153.3L15.69 153.05L15.93 152.71L16.22 152.3L16.57 151.81L16.98 151.25L17.44 150.63L17.96 149.94L18.54 149.18L19.16 148.37L19.85 147.51L20.58 146.59L21.37 145.63L22.21 144.62L23.1 143.58L24.04 142.49L25.03 141.37L26.06 140.22L27.15 139.04L28.29 137.84L29.47 136.61L30.7 135.37L31.98 134.11L33.3 132.85L34.67 131.57L36.09 130.29L37.55 129.01L39.05 127.73L40.6 126.46L42.19 125.2L43.83 123.95L45.5 122.72L47.22 121.5L48.99 120.31L50.79 119.15L52.64 118.02L54.52 116.92L56.45 115.86L58.37 114.87L60.05 114.03L61.63 113.24L63.17 112.47L64.66 111.72L66.11 110.99L67.52 110.29L68.88 109.6L70.21 108.93L71.49 108.28L72.73 107.64L73.94 107.03L75.1 106.43L76.23 105.84L77.31 105.27L78.36 104.72L79.38 104.18L80.36 103.65L81.3 103.14L82.2 102.64L83.08 102.15L83.92 101.68L84.72 101.21L85.5 100.76L86.24 100.32L86.95 99.89L87.62 99.46L88.27 99.05L88.89 98.65L89.48 98.25L90.04 97.86L90.58 97.48L91.09 97.11L91.57 96.75L92.03 96.39L92.47 96.04L92.88 95.69L93.27 95.35L93.65 95.01L94 94.68L94.4 94.28L94.4 94.28L96.07 93.03L98.01 92.25L100.08 92L102.15 92.29L104.07 93.11L105.72 94.4L106.97 96.07L107.75 98.01L108 100.08L107.71 102.15L106.89 104.07L105.6 105.72L105.6 105.72L105.08 106.22L104.49 106.78L103.89 107.32L103.26 107.86L102.63 108.4L101.98 108.92L101.31 109.44L100.62 109.96L99.92 110.47L99.21 110.98L98.47 111.49L97.72 111.99L96.94 112.5L96.15 113L95.34 113.51L94.5 114.02L93.64 114.53L92.76 115.05L91.85 115.57L90.92 116.1L89.96 116.63L88.98 117.17L87.97 117.73L86.93 118.29L85.86 118.86L84.75 119.44L83.62 120.03L82.45 120.64L81.25 121.26L80.02 121.89L78.75 122.54L77.44 123.2L76.1 123.88L74.72 124.58L73.3 125.29L71.83 126.02L70.33 126.78L68.79 127.55L67.21 128.34L65.63 129.13L63.98 129.98L62.4 130.85L60.84 131.76L59.31 132.7L57.8 133.67L56.31 134.67L54.85 135.7L53.42 136.75L52.02 137.82L50.65 138.91L49.31 140.01L48 141.12L46.73 142.24L45.49 143.36L44.29 144.48L43.12 145.6L41.99 146.71L40.91 147.81L39.86 148.89L38.85 149.96L37.88 151.01L36.96 152.03L36.08 153.03L35.24 153.99L34.45 154.92L33.71 155.82L33.01 156.67L32.36 157.47L31.76 158.23L31.21 158.94L30.72 159.59L30.27 160.19L29.88 160.72L29.53 161.19L29.25 161.59L29.02 161.92L28.84 162.17L28.72 162.35L28.65 162.45L28.64 162.46L28.64 162.46L27.26 164.03L25.52 165.18L23.54 165.85L21.45 165.98L19.41 165.57L17.54 164.64L15.97 163.26L14.82 161.52L14.15 159.54L14.02 157.45L14.43 155.41L15.36 153.54Z",
          fill: "#34A853"
        },
        {
          d: "M171.36 162.46L171.35 162.45L171.28 162.35L171.16 162.17L170.98 161.92L170.75 161.59L170.47 161.19L170.12 160.72L169.73 160.19L169.28 159.59L168.79 158.94L168.24 158.23L167.64 157.47L166.99 156.67L166.29 155.82L165.55 154.92L164.76 153.99L163.92 153.03L163.04 152.03L162.12 151.01L161.15 149.96L160.14 148.89L159.09 147.81L158.01 146.71L156.88 145.6L155.71 144.48L154.51 143.36L153.27 142.24L152 141.12L150.69 140.01L149.35 138.91L147.98 137.82L146.58 136.75L145.15 135.7L143.69 134.67L142.2 133.67L140.69 132.7L139.16 131.76L137.6 130.85L136.02 129.98L134.37 129.13L132.79 128.34L131.21 127.55L129.67 126.78L128.17 126.02L126.7 125.29L125.28 124.58L123.9 123.88L122.56 123.2L121.25 122.54L119.98 121.89L118.75 121.26L117.55 120.64L116.38 120.03L115.25 119.44L114.14 118.86L113.07 118.29L112.03 117.73L111.02 117.17L110.04 116.63L109.08 116.1L108.15 115.57L107.24 115.05L106.36 114.53L105.5 114.02L104.66 113.51L103.85 113L103.06 112.5L102.28 111.99L101.53 111.49L100.79 110.98L100.08 110.47L99.38 109.96L98.69 109.44L98.02 108.92L97.37 108.4L96.74 107.86L96.11 107.32L95.51 106.78L94.92 106.22L94.4 105.72L94.4 105.72L93.11 104.07L92.29 102.15L92 100.08L92.25 98.01L93.03 96.07L94.28 94.4L95.93 93.11L97.85 92.29L99.92 92L101.99 92.25L103.93 93.03L105.6 94.28L105.6 94.28L106 94.68L106.35 95.01L106.73 95.35L107.12 95.69L107.53 96.04L107.97 96.39L108.43 96.75L108.91 97.11L109.42 97.48L109.96 97.86L110.52 98.25L111.11 98.65L111.73 99.05L112.38 99.46L113.05 99.89L113.76 100.32L114.5 100.76L115.28 101.21L116.08 101.68L116.92 102.15L117.8 102.64L118.7 103.14L119.64 103.65L120.62 104.18L121.64 104.72L122.69 105.27L123.77 105.84L124.9 106.43L126.06 107.03L127.27 107.64L128.51 108.28L129.79 108.93L131.12 109.6L132.48 110.29L133.89 110.99L135.34 111.72L136.83 112.47L138.37 113.24L139.95 114.03L141.63 114.87L143.55 115.86L145.48 116.92L147.36 118.02L149.21 119.15L151.01 120.31L152.78 121.5L154.5 122.72L156.17 123.95L157.81 125.2L159.4 126.46L160.95 127.73L162.45 129.01L163.91 130.29L165.33 131.57L166.7 132.85L168.02 134.11L169.3 135.37L170.53 136.61L171.71 137.84L172.85 139.04L173.94 140.22L174.97 141.37L175.96 142.49L176.9 143.58L177.79 144.62L178.63 145.63L179.42 146.59L180.15 147.51L180.84 148.37L181.46 149.18L182.04 149.94L182.56 150.63L183.02 151.25L183.43 151.81L183.78 152.3L184.07 152.71L184.31 153.05L184.48 153.3L184.59 153.47L184.64 153.54L184.64 153.54L185.57 155.41L185.98 157.45L185.85 159.54L185.18 161.52L184.03 163.26L182.46 164.64L180.59 165.57L178.55 165.98L176.46 165.85L174.48 165.18L172.74 164.03L171.36 162.46Z",
          fill: "#FBBC05"
        },
        {
          d: "M100 83a17 17 0 1 1 0 34a17 17 0 1 1 0 -34ZM100 94a6 6 0 1 0 0 12a6 6 0 1 0 0-12Z",
          fill: "#4285F4"
        },
        {
          d: "M100 89a11 11 0 1 1 0 22a11 11 0 1 1 0 -22ZM100 94a6 6 0 1 0 0 12a6 6 0 1 0 0-12Z",
          fill: "#A8C8FF"
        }
      ],
      source: "https://deepledger.ai/favicon.svg"
    }
  },
  palette: ["#4285F4", "#34A853", "#FBBC05"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic registration 201 with the localhost callback"
  }
};

// src/catalog/deepwiki.json
var deepwiki_default = {
  slug: "deepwiki",
  name: "DeepWiki",
  publisher: "Cognition",
  category: "code",
  tagline: {
    en: "Understand public GitHub repositories",
    fr: "Comprendre les dépôts GitHub publics"
  },
  description: {
    en: "Gives your agents the DeepWiki of a public GitHub repository: its list of topics, its documentation pages, and answers to questions about its code. Works without an account and changes nothing. Private repositories are not covered.",
    fr: "Vos agents consultent le DeepWiki d’un dépôt GitHub public : la liste de ses sujets, ses pages de documentation et des réponses aux questions sur son code. Fonctionne sans compte et ne modifie rien. Les dépôts privés ne sont pas couverts."
  },
  examples: {
    en: [
      "How does routing work in expressjs/express?",
      "List the documentation topics of facebook/react",
      "Where is authentication handled in this repository?"
    ],
    fr: [
      "Comment fonctionne le routage dans expressjs/express ?",
      "Liste les sujets de documentation de facebook/react",
      "Où l’authentification est-elle gérée dans ce dépôt ?"
    ]
  },
  mcp: {
    url: "https://mcp.deepwiki.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "none"
  },
  links: {
    website: "https://devin.ai",
    privacy: "https://cognition.com/legal/privacy-policy",
    terms: "https://cognition.com/legal/platform-terms-of-service"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.devin.ai/work-with-devin/deepwiki-mcp.md"
  },
  icon: {
    monogram: "Dw",
    color: "#0F1015",
    logo: {
      viewBox: "43 43 340 340",
      paths: [
        { d: "M70 159.333V91.3471C70 88.3592 71.594 85.5983 74.1816 84.1044L133.043 50.1205C135.631 48.6265 138.819 48.6265 141.407 50.1205L200.269 84.1044C202.856 85.5983 204.45 88.3592 204.45 91.3471V126.068C204.708 137.606 210.806 148.734 221.531 154.926C232.256 161.117 244.942 160.834 255.063 155.289L285.132 137.929C287.719 136.435 290.907 136.435 293.495 137.929L352.357 171.913C354.944 173.406 356.538 176.167 356.538 179.155V247.123C356.538 250.111 354.944 252.872 352.357 254.366L293.495 288.35C290.907 289.844 287.719 289.844 285.132 288.35L255.306 271.13C245.146 265.456 232.344 265.117 221.534 271.358C210.809 277.55 204.711 288.678 204.453 300.215V334.926C204.453 337.914 202.859 340.675 200.271 342.169L141.41 376.153C138.822 377.647 135.634 377.647 133.046 376.153L74.1845 342.169C71.5969 340.675 70.0028 337.914 70.0028 334.926V266.959C70.0029 263.971 71.5969 261.21 74.1845 259.716L133.046 225.732C135.634 224.238 138.822 224.238 141.41 225.732L171.547 243.132C181.656 248.638 194.306 248.906 205.005 242.729C215.815 236.488 221.922 225.231 222.088 213.595C221.83 202.057 215.732 189.737 205.008 183.545C194.283 177.353 181.597 177.636 171.476 183.181L141.269 200.72C138.67 202.229 135.461 202.228 132.864 200.716L74.1576 166.562C71.5835 165.065 70 162.311 70 159.333Z" }
      ],
      source: "https://devin.ai/favicon.svg"
    }
  },
  palette: ["#2B7FFF", "#0F1015"],
  reviewed: {
    on: "2026-12-26",
    probe: "none: anonymous initialize answers 200"
  }
};

// src/catalog/digitalocean.json
var digitalocean_default = {
  slug: "digitalocean",
  name: "DigitalOcean",
  publisher: "DigitalOcean",
  category: "code",
  tagline: {
    en: "Droplets, apps, databases and clusters",
    fr: "Droplets, applications, bases de données et clusters"
  },
  description: {
    en: "Lets your agents inspect and manage your DigitalOcean resources: Droplets, App Platform, databases, Kubernetes and more. They can create and delete resources, which can add to your bill.",
    fr: "Vos agents consultent et gèrent vos ressources DigitalOcean : Droplets, App Platform, bases de données, Kubernetes et plus. Ils peuvent créer et supprimer des ressources, ce qui peut alourdir la facture."
  },
  examples: {
    en: [
      "List my Droplets and their regions",
      "Why did the last deployment of my app fail?",
      "Show the status of my database clusters"
    ],
    fr: [
      "Liste mes Droplets et leurs régions",
      "Pourquoi le dernier déploiement de mon application a-t-il échoué ?",
      "Montre l’état de mes clusters de bases de données"
    ]
  },
  mcp: {
    url: "https://mcp.digitalocean.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.digitalocean.com",
    privacy: "https://www.digitalocean.com/legal/privacy-policy",
    terms: "https://www.digitalocean.com/legal/terms-of-service-agreement"
  },
  registry: {
    name: "com.digitalocean/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Do",
    color: "#0080FF",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M12.04 0C5.408-.02.005 5.37.005 11.992h4.638c0-4.923 4.882-8.731 10.064-6.855a6.95 6.95 0 014.147 4.148c1.889 5.177-1.924 10.055-6.84 10.064v-4.61H7.391v4.623h4.61V24c7.86 0 13.967-7.588 11.397-15.83-1.115-3.59-3.985-6.446-7.575-7.575A12.8 12.8 0 0012.039 0zM7.39 19.362H3.828v3.564H7.39zm-3.563 0v-2.978H.85v2.978z"
        }
      ],
      source: "https://simpleicons.org/?q=digitalocean"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; one dynamic client registration as TIMON accepted (201)"
  }
};

// src/catalog/eden.json
var eden_default = {
  slug: "eden",
  name: "Eden",
  publisher: "Eden",
  category: "marketing",
  tagline: {
    en: "Content, newsletter and store for creators",
    fr: "Contenus, newsletter et boutique pour créateurs"
  },
  description: {
    en: "Lets your agents research social content, read and edit your Eden boards and notes, and run your store. They can schedule or publish posts, send emails to your list and delete items. You choose read only or read and write when you connect.",
    fr: "Vos agents étudient les contenus des réseaux, lisent et modifient vos tableaux et notes Eden, et gèrent votre boutique. Ils peuvent programmer ou publier des posts, envoyer des e-mails à votre liste et supprimer des éléments. À la connexion, vous choisissez lecture seule ou lecture et écriture."
  },
  examples: {
    en: [
      "Which posts did best in my niche this week?",
      "Write an email sequence for the new course and save it as a draft",
      "How much did I sell last week, and from which post?"
    ],
    fr: [
      "Quels posts ont le mieux marché dans mon domaine cette semaine ?",
      "Écris une séquence d’e-mails pour la nouvelle formation, en brouillon",
      "Combien ai-je vendu la semaine dernière, et grâce à quel post ?"
    ]
  },
  mcp: {
    url: "https://mcp.eden.so/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://eden.so",
    privacy: "https://eden.so/privacy/",
    terms: "https://eden.so/terms/"
  },
  registry: {
    name: "so.eden/eden",
    proof: "domain"
  },
  icon: {
    monogram: "Ed",
    color: "#1C1D22",
    logo: {
      viewBox: "9.64 9.07 31.6 31.6",
      paths: [
        {
          d: "M10.282 23.007C21.019 22.966 27.532 21.806 31.537 10.848C31.68 10.458 31.406 10.04 30.992 10.01C24.887 9.566 20.084 9.105 16.293 10.778C12.432 12.482 9.823 16.279 9.655 22.375C9.645 22.724 9.932 23.008 10.282 23.007Z"
        },
        {
          d: "M10.282 26.73C21.019 26.77 27.532 27.93 31.537 38.888C31.68 39.278 31.406 39.697 30.992 39.727C24.887 40.17 20.084 40.632 16.293 38.959C12.432 37.254 9.823 33.458 9.655 27.362C9.645 27.012 9.932 26.729 10.282 26.73Z"
        },
        {
          d: "M33.151 17.785C33.384 17.313 34.056 17.309 34.294 17.779L35.868 20.888C36.307 21.753 37.014 22.453 37.884 22.881L40.764 24.299C41.247 24.536 41.238 25.229 40.748 25.453L37.994 26.716C37.056 27.146 36.295 27.887 35.841 28.813L34.298 31.961C34.063 32.441 33.378 32.437 33.147 31.955L31.665 28.854C31.21 27.903 30.434 27.142 29.473 26.708L26.704 25.454C26.211 25.231 26.201 24.534 26.689 24.297L29.583 22.891C30.476 22.457 31.2 21.738 31.639 20.847L33.151 17.785Z"
        }
      ],
      source: "https://eden.so/eden-logo-dark-transparent.svg"
    }
  },
  palette: [
    "#0A2417",
    "#2F6B4A",
    "#D7E5DC"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; a real dynamic client registration with a local redirect was accepted (200)"
  }
};

// src/catalog/era.json
var era_default = {
  slug: "era",
  name: "Era",
  publisher: "Era",
  category: "business",
  tagline: {
    en: "Your accounts, transactions and budgets",
    fr: "Vos comptes, transactions et budgets"
  },
  description: {
    en: "Lets your agents read the balances, transactions and holdings of the accounts linked to Era, and organise them with tags, categories and rules. With extra consent they can change your Era plan. Money transfers between your own accounts are in private beta and need your approval.",
    fr: "Vos agents lisent les soldes, transactions et placements des comptes reliés à Era, et les classent avec des étiquettes, catégories et règles. Avec un accord séparé, ils peuvent changer votre offre Era. Les virements entre vos comptes sont en bêta privée et demandent votre validation."
  },
  examples: {
    en: [
      "What did I spend on subscriptions this month?",
      "Tag this year’s coffee purchases and make a rule for the next ones",
      "Can I afford this trip without touching my savings?"
    ],
    fr: [
      "Combien ai-je dépensé en abonnements ce mois-ci ?",
      "Étiquette les cafés de l’année et crée une règle pour les suivants",
      "Puis-je me payer ce voyage sans toucher à mon épargne ?"
    ]
  },
  mcp: {
    url: "https://context.era.app/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://era.app",
    privacy: "https://era.app/privacy/",
    terms: "https://era.app/terms/"
  },
  registry: {
    name: "app.era/context",
    proof: "domain"
  },
  icon: {
    monogram: "Er",
    color: "#F3F3F0",
    logo: {
      viewBox: "0 -9.08 29 29",
      paths: [
        {
          d: "M0 5.412C0 2.676 1.682 0 5.128 0C8.574 0 10.236 2.595 10.236 5.128C10.236 5.554 10.196 6.061 10.196 6.061H2.513C2.736 7.743 3.79 8.696 5.331 8.696C6.507 8.696 7.398 8.169 7.642 7.236H10.175C9.831 9.527 7.865 10.844 5.27 10.844C1.804 10.844 0 8.169 0 5.412ZM2.595 4.135H7.479C7.378 2.878 6.567 1.946 5.128 1.946C3.811 1.946 2.919 2.736 2.595 4.135Z"
        },
        {
          d: "M18.355 2.493C18.132 2.453 17.767 2.372 17.342 2.372C15.862 2.372 14.484 3.649 14.484 6.811V10.682H11.93V0.162H14.484V2.088C14.95 0.892 16.369 0 17.646 0C18.011 0 18.234 0.041 18.355 0.061V2.493Z"
        },
        {
          d: "M22.493 10.844C20.365 10.844 18.824 9.567 18.824 7.804C18.824 5.959 20.162 4.824 22.493 4.52L24.601 4.236C25.169 4.155 25.452 3.872 25.452 3.405C25.452 2.635 24.702 1.986 23.466 1.986C22.311 1.986 21.439 2.595 21.358 3.669H18.885C19.128 1.419 20.831 0 23.466 0C26.243 0 28.006 1.581 28.006 4.074V7.784C28.006 8.371 28.229 8.635 28.655 8.635C28.797 8.635 29 8.594 29 8.594V10.682C29 10.682 28.392 10.804 27.783 10.804C26.709 10.804 25.919 10.297 25.797 9.304C25.331 10.236 24.054 10.844 22.493 10.844ZM22.919 8.898C24.561 8.898 25.513 7.723 25.513 6.142V5.838L22.919 6.263C21.885 6.425 21.378 6.912 21.378 7.682C21.378 8.392 21.986 8.898 22.919 8.898Z"
        }
      ],
      source: "https://era.app"
    }
  },
  palette: [
    "#111827",
    "#4B5563",
    "#F3F3F0"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; a real dynamic client registration with a local redirect was accepted (201)"
  }
};

// src/catalog/evernote.json
var evernote_default = {
  slug: "evernote",
  name: "Evernote",
  publisher: "Evernote",
  category: "productivity",
  tagline: {
    en: "Notes, notebooks, tags and tasks",
    fr: "Notes, carnets, étiquettes et tâches"
  },
  description: {
    en: "Lets your agents find notes by keyword or by meaning, create and edit them, sort them into notebooks and tags, and manage tasks and attachments. They can move a note to the trash and delete a task. Evernote presents this server as a beta.",
    fr: "Vos agents retrouvent les notes par mot-clé ou par le sens, les créent et les modifient, les rangent dans des carnets et des étiquettes, et gèrent tâches et pièces jointes. Ils peuvent mettre une note à la corbeille et supprimer une tâche. Evernote présente ce serveur comme une bêta."
  },
  examples: {
    en: [
      "Find my notes about the flat renovation",
      "Create a note with this recipe in my Cooking notebook",
      "Which of my tasks are due this week?"
    ],
    fr: [
      "Retrouve mes notes sur la rénovation de l’appartement",
      "Crée une note avec cette recette dans mon carnet Cuisine",
      "Quelles tâches arrivent à échéance cette semaine ?"
    ]
  },
  mcp: {
    url: "https://mcp.evernote.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://evernote.com",
    privacy: "https://evernote.com/privacy",
    terms: "https://evernote.com/legal/terms-of-service"
  },
  registry: {
    name: "com.evernote/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Ev",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        { d: "M8.222 5.393c0 .239-.02.637-.256.895-.257.24-.652.259-.888.259H4.552c-.73 0-1.165 0-1.46.04-.159.02-.356.1-.455.14-.04.019-.04 0-.02-.02L8.38.796c.02-.02.04-.02.02.02-.04.099-.118.298-.138.457-.04.298-.04.736-.04 1.472v2.647zm5.348 17.869c-.67-.438-1.026-1.015-1.164-1.373a2.924 2.924 0 01-.217-1.095 3.007 3.007 0 013-3.004c.493 0 .888.398.888.895a.88.88 0 01-.454.776c-.099.06-.237.1-.336.12-.098.02-.473.06-.65.218-.198.16-.356.418-.356.697 0 .298.118.577.316.776.355.358.829.557 1.342.557a2.436 2.436 0 002.427-2.447c0-1.214-.809-2.29-1.875-2.766-.158-.08-.414-.14-.651-.2a8.04 8.04 0 00-.592-.1c-.829-.1-2.901-.755-3.04-2.605 0 0-.611 2.785-1.835 3.54-.118.06-.276.12-.454.16-.177.04-.374.06-.434.06-1.993.12-4.105-.517-5.565-2.03 0 0-.987-.815-1.5-3.103-.118-.558-.355-1.553-.493-2.488-.06-.338-.08-.597-.099-.836 0-.975.592-1.631 1.342-1.73h4.026c.69 0 1.086-.18 1.342-.42.336-.317.415-.775.415-1.312V1.354C9.05.617 9.703 0 10.669 0h.474c.197 0 .434.02.651.04.158.02.296.06.533.12 1.204.298 1.46 1.532 1.46 1.532s2.27.398 3.415.597c1.085.199 3.77.378 4.282 3.104 1.204 6.487.474 12.775.415 12.775-.849 6.129-5.901 5.83-5.901 5.83a4.1 4.1 0 01-2.428-.736zm4.54-13.034c-.652-.06-1.204.2-1.402.697-.04.1-.079.219-.059.278.02.06.06.08.099.1.237.12.631.179 1.204.239.572.06.967.1 1.223.06.04 0 .08-.02.119-.08.04-.06.02-.18.02-.28-.06-.536-.553-.934-1.204-1.014z", fill: "#00A82D" }
      ],
      source: "https://simpleicons.org/?q=evernote"
    }
  },
  palette: ["#00A82D", "#006B1D", "#5FD37E"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/exa.json
var exa_default = {
  slug: "exa",
  name: "Exa",
  publisher: "Exa",
  category: "research",
  tagline: {
    en: "Web search and page reading for agents",
    fr: "Recherche web et lecture de pages pour les agents"
  },
  description: {
    en: "Lets your agents search the web and read the clean content of pages through Exa. No account is needed: the free access is rate limited, and Exa’s research agent, which requires signing in, is not part of it.",
    fr: "Vos agents cherchent sur le web et lisent le contenu des pages, débarrassé du superflu, avec Exa. Aucun compte n’est requis : l’accès gratuit a un débit limité et n’inclut pas l’agent de recherche d’Exa, qui demande une connexion."
  },
  examples: {
    en: [
      "Find recent articles about passkey adoption and summarise them",
      "Read this page and list the breaking changes it mentions"
    ],
    fr: [
      "Trouve des articles récents sur l’adoption des passkeys et résume-les",
      "Lis cette page et liste les changements incompatibles qu’elle signale"
    ]
  },
  mcp: {
    url: "https://mcp.exa.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "none"
  },
  links: {
    website: "https://exa.ai",
    privacy: "https://exa.ai/privacy-policy",
    terms: "https://exa.ai/assets/Exa_Labs_Terms_of_Service.pdf"
  },
  registry: {
    name: "ai.exa/exa",
    proof: "domain"
  },
  icon: {
    monogram: "Ex",
    color: "#1018EB",
    logo: {
      viewBox: "0 -5 214 214",
      paths: [
        {
          d: "M124.124 4.57324L124.173 4.54004L207.284 136.354L207.247 136.403L214 147.114L214.008 147.118L205.52 171.335L192.63 175.842V175.866L113.78 203.442L113.772 203.418L112.128 203.992H101.88L100.282 203.435V203.442L21.4316 175.866V175.858L8.48828 171.33L0 147.114L6.77441 136.366L6.76562 136.354L84.1826 13.5752H84.1875L89.8809 4.54395L89.8926 4.55273L92.7627 0H121.241L124.124 4.57324ZM108.377 134.385C107.615 134.393 106.53 134.426 105.408 134.472L40.8887 157.045V162.105L105.192 184.597H108.812L173.165 162.089V157.045L108.377 134.385ZM116.732 37.5156V116.735L180.291 138.971L183.417 135.065L121.117 36.2568L116.732 37.5156ZM30.6035 135.033L33.7539 138.967L97.2715 116.752V37.5156L92.8867 36.2568L30.6035 135.033Z"
        }
      ],
      source: "https://exa.ai/icon.svg"
    }
  },
  palette: [
    "#1018EB",
    "#6467F2"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "none: anonymous initialize answered 200"
  }
};

// src/catalog/fal.json
var fal_default = {
  slug: "fal",
  name: "fal",
  publisher: "fal",
  category: "design",
  tagline: {
    en: "Image, video, audio and 3D generation models",
    fr: "Modèles de génération d’images, vidéos, audio et 3D"
  },
  description: {
    en: "Lets your agents search the fal model catalogue, check prices, upload inputs and run generations of images, videos, audio and 3D. Each generation spends the credits of your fal account: ask the agent to show the estimated price first.",
    fr: "Vos agents parcourent le catalogue de modèles fal, consultent les prix, envoient des fichiers et lancent des générations d’images, de vidéos, d’audio et de 3D. Chaque génération consomme les crédits de votre compte fal : demandez à l’agent d’afficher d’abord le prix estimé."
  },
  examples: {
    en: [
      "Which models can remove the background of a video, and at what price?",
      "Generate a warm, minimal hero image for a coffee website",
      "Turn this photo into a short video"
    ],
    fr: [
      "Quels modèles détourent le fond d’une vidéo, et à quel prix ?",
      "Génère une image d’accueil chaleureuse et sobre pour un site de café",
      "Fais de cette photo une courte vidéo"
    ]
  },
  mcp: {
    url: "https://mcp.fal.ai/mcp-relay",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://fal.ai",
    privacy: "https://fal.ai/legal/privacy-policy",
    terms: "https://fal.ai/legal/terms-of-service"
  },
  registry: {
    name: "io.github.fal-ai-community/mcp",
    proof: "documented",
    evidence: "https://fal.ai/docs/documentation/setting-up/mcp.md"
  },
  icon: {
    monogram: "fa",
    color: "#F57EC3",
    logo: {
      viewBox: "-0.02 0.72 46.79 46.79",
      paths: [
        {
          d: "M30.1572 0.740234C30.9673 0.740234 31.6167 1.39887 31.6943 2.20508C32.3852 9.39826 38.1101 15.1235 45.3037 15.8145C46.1101 15.8919 46.7693 16.5406 46.7695 17.3506V30.8955C46.7695 31.7057 46.1102 32.3552 45.3037 32.4326C38.1102 33.1235 32.3853 38.848 31.6943 46.041C31.6169 46.8474 30.9674 47.5068 30.1572 47.5068H16.6123C15.8021 47.5068 15.1526 46.8474 15.0752 46.041C14.3842 38.8479 8.6585 33.1234 1.46484 32.4326C0.658559 32.355 0 31.7055 0 30.8955V17.3506C0.000233303 16.5408 0.658715 15.8921 1.46484 15.8145C8.65857 15.1236 14.3843 9.39832 15.0752 2.20508C15.1529 1.39888 15.8023 0.740234 16.6123 0.740234H30.1572ZM23.4648 9.99512C15.6919 9.99512 9.39062 16.3029 9.39062 24.084C9.39072 31.865 15.692 38.1729 23.4648 38.1729C31.2375 38.1726 37.538 31.8649 37.5381 24.084C37.5381 16.303 31.2375 9.99535 23.4648 9.99512Z",
          fill: "#000000"
        }
      ],
      source: "https://fal.ai"
    }
  },
  palette: [
    "#5718C0",
    "#F57EC3",
    "#ADFF00"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted on 2026-12-26"
  }
};

// src/catalog/fanvue.json
var fanvue_default = {
  slug: "fanvue",
  name: "Fanvue",
  publisher: "Fanvue",
  category: "marketing",
  tagline: {
    en: "Chats, posts and earnings of your creator account",
    fr: "Messages, publications et revenus de votre compte créateur"
  },
  description: {
    en: "Lets your agents work on your Fanvue creator or agency account: read and answer chats, send mass messages, create, schedule and publish posts, paid ones included, manage the media vault, and read earnings and subscriber trends. Messages and posts go out under your name.",
    fr: "Vos agents travaillent sur votre compte Fanvue de créateur ou d’agence : ils lisent les messages et y répondent, envoient des messages groupés, créent, programment et publient des posts, payants compris, gèrent le coffre de médias et lisent revenus et abonnés. Tout part en votre nom."
  },
  examples: {
    en: [
      "Summarise the unread chats and draft the replies",
      "Schedule this picture for Friday evening",
      "Who were my top spenders last month?"
    ],
    fr: [
      "Résume les messages non lus et prépare les réponses",
      "Programme cette photo pour vendredi soir",
      "Qui a le plus dépensé le mois dernier ?"
    ]
  },
  mcp: {
    url: "https://mcp.fanvue.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.fanvue.com",
    privacy: "https://legal.fanvue.com/privacy-policy",
    terms: "https://legal.fanvue.com/terms-conditions"
  },
  registry: {
    proof: "publisher",
    evidence: "https://api.fanvue.com/docs/mcp-server"
  },
  icon: {
    monogram: "Fv",
    color: "#49F264",
    logo: {
      viewBox: "0 0 21 21",
      paths: [
        {
          d: "M6.6106 16.4693C6.16082 16.4693 5.94205 16.0834 6.03384 15.6792C6.15317 15.1279 6.77582 13.4926 6.30769 12.7576C5.61925 11.6827 3.90657 11.8389 3.52105 11.2876C3.24318 10.8831 3.49081 10.4895 3.87521 10.2586C4.73805 9.7074 6.40866 9.86358 8.03337 8.77947C8.93293 8.19148 9.75905 6.99713 10.2272 6.28051C10.8881 5.2699 11.1726 5.05859 12.5587 5.05859H17.4133C18.1779 5.05859 18.4173 6.35677 17.1697 6.49948C16.8484 6.53623 15.9917 6.66485 14.7709 6.81185C13.6051 6.95885 11.0166 7.3095 12.0355 8.97241C12.7974 9.84521 14.4037 9.73496 14.7709 10.2586C15.0365 10.6211 14.8015 11.0067 14.5123 11.1919C13.6403 11.7432 11.7785 11.6827 10.1538 12.7576C9.05226 13.4926 8.15652 15.1279 7.78936 15.6792C7.52316 16.0834 7.06956 16.4693 6.61978 16.4693H6.6106Z",
          fill: "#151515"
        }
      ],
      source: "https://www.fanvue.com/media/home/wf/nav/logo-mark.svg"
    }
  },
  palette: ["#49F264", "#151515"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic registration 201 with the localhost callback"
  }
};

// src/catalog/fastmail.json
var fastmail_default = {
  slug: "fastmail",
  name: "Fastmail",
  publisher: "Fastmail",
  category: "productivity",
  tagline: {
    en: "Email, calendar and contacts",
    fr: "E-mails, agenda et contacts"
  },
  description: {
    en: "Lets your agents work with your Fastmail mail, calendar and contacts. At sign-in you choose the level: read only, write (update emails, save drafts, edit contacts and events) or send emails from your address.",
    fr: "Vos agents travaillent avec vos e-mails, votre agenda et vos contacts Fastmail. À la connexion, vous choisissez le niveau : lecture seule, écriture (modifier des e-mails, enregistrer des brouillons, modifier contacts et événements) ou envoi d’e-mails depuis votre adresse."
  },
  examples: {
    en: [
      "What is on my calendar tomorrow?",
      "Draft a reply to Sarah’s email about the budget",
      "Find my dentist’s address in my contacts"
    ],
    fr: [
      "Qu’ai-je à l’agenda demain ?",
      "Prépare une réponse à l’e-mail de Sarah sur le budget",
      "Retrouve l’adresse de mon dentiste dans mes contacts"
    ]
  },
  mcp: {
    url: "https://api.fastmail.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.fastmail.com",
    privacy: "https://www.fastmail.com/policies/privacy/",
    terms: "https://www.fastmail.com/policies/terms-of-service/"
  },
  registry: {
    proof: "publisher",
    evidence: "https://www.fastmail.com/blog/an-mcp-server-for-fastmail/"
  },
  icon: {
    monogram: "Fm",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 0 40 40",
      paths: [
        {
          d: "M20 20L11.667 14.27V25.728L16.875 24.165L20 20Z",
          fill: "#FFC107"
        },
        {
          d: "M11.667 25.73H27.292C27.867 25.73 28.333 25.263 28.333 24.688V14.272L11.667 25.73Z",
          fill: "#1B1E20"
        },
        {
          d: "M32.871 11.151C34.603 13.667 35.623 16.713 35.623 20C35.623 28.629 28.627 35.626 19.998 35.626C14.656 35.626 9.943 32.94 7.127 28.849L4.374 28.749L3.523 31.327C7.131 36.564 13.162 40 20 40C31.045 40 40 31.046 40 20C40 15.793 38.694 11.895 36.476 8.673L33.751 8.749L32.871 11.151Z",
          fill: "#69B3E7"
        },
        {
          d: "M4.375 20C4.375 11.371 11.371 4.375 20 4.375C25.342 4.375 30.055 7.06 32.871 11.151L36.475 8.673C32.869 3.436 26.838 0 20 0C8.955 0 0 8.955 0 20C0 24.207 1.305 28.106 3.524 31.327L7.127 28.849C5.395 26.333 4.375 23.287 4.375 20Z",
          fill: "#0067B9"
        }
      ],
      source: "https://www.fastmail.com/favicon.svg"
    }
  },
  palette: [
    "#0067B9",
    "#69B3E7",
    "#FFC107"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; a real dynamic client registration with a local redirect was accepted (201)"
  }
};

// src/catalog/fathom.json
var fathom_default = {
  slug: "fathom",
  name: "Fathom",
  publisher: "Fathom",
  category: "productivity",
  tagline: {
    en: "Recorded meetings, summaries and transcripts",
    fr: "Réunions enregistrées, résumés et transcriptions"
  },
  description: {
    en: "Lets your agents list your Fathom recordings, read their summaries, transcripts and action items, and find who said what. Some searches need a team plan.",
    fr: "Vos agents listent vos enregistrements Fathom, lisent leurs résumés, transcriptions et actions, et retrouvent qui a dit quoi. Certaines recherches demandent une offre d’équipe."
  },
  examples: {
    en: [
      "Summarise my meetings of this week",
      "What did the customer say about pricing?",
      "Prepare me for tomorrow’s call with this company"
    ],
    fr: [
      "Résume mes réunions de la semaine",
      "Qu’a dit le client au sujet du prix ?",
      "Prépare-moi à l’appel de demain avec cette entreprise"
    ]
  },
  mcp: {
    url: "https://api.fathom.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.fathom.ai",
    privacy: "https://www.fathom.ai/privacy",
    terms: "https://www.fathom.ai/terms"
  },
  registry: {
    name: "ai.fathom.api/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Fa",
    color: "#000000",
    logo: {
      viewBox: "-3.54 -2.78 158.94 158.94",
      paths: [
        {
          d: "M0.921 102.282V133.75C0.921 142.004 6.058 149.478 13.778 151.959C26.896 156.161 38.944 146.302 38.944 133.578V121.731L0.921 102.282Z",
          fill: "#007299"
        },
        {
          d: "M131.888 95.77C129.031 95.77 126.132 95.118 123.402 93.728L11.824 36.963C2.581 32.258 -1.715 20.935 2.591 11.376C7.087 1.368 18.788 -2.781 28.377 2.095L139.934 58.85C149.292 63.608 153.578 75.53 148.893 85.057C145.564 91.846 138.852 95.77 131.867 95.77H131.888Z",
          fill: "#00BEFF"
        },
        {
          d: "M75.884 124.447C73.027 124.447 70.128 123.795 67.397 122.405L11.824 94.134C2.581 89.43 -1.715 78.107 2.591 68.548C7.087 58.54 18.788 54.391 28.388 59.267L83.94 87.527C93.299 92.285 97.584 104.207 92.9 113.733C89.57 120.523 82.858 124.447 75.874 124.447H75.884Z",
          fill: "#00BEFF"
        }
      ],
      source: "https://fathom.ai"
    }
  },
  palette: [
    "#007299",
    "#00BEFF",
    "#00222E"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; a real dynamic client registration with a local redirect was accepted (201)"
  }
};

// src/catalog/fellow.json
var fellow_default = {
  slug: "fellow",
  name: "Fellow",
  publisher: "Fellow",
  category: "productivity",
  tagline: {
    en: "Meeting notes, agendas and action items",
    fr: "Notes de réunion, ordres du jour et actions"
  },
  description: {
    en: "Lets your agents read your Fellow meetings, notes and transcripts, edit agendas, and complete or archive action items. They see only what you can see. A workspace admin must enable the server first and decides which tools may write or delete.",
    fr: "Vos agents lisent vos réunions, notes et transcriptions Fellow, modifient les ordres du jour, et terminent ou archivent des actions. Ils ne voient que ce que vous voyez. Un administrateur doit d’abord activer le serveur et choisit les outils qui écrivent ou suppriment."
  },
  examples: {
    en: [
      "What were my action items this week?",
      "What did we decide in last month’s standup?",
      "Add this topic to the agenda of the next one-on-one"
    ],
    fr: [
      "Quelles étaient mes actions cette semaine ?",
      "Qu’avons-nous décidé au point du mois dernier ?",
      "Ajoute ce sujet à l’ordre du jour du prochain tête-à-tête"
    ]
  },
  mcp: {
    url: "https://fellow.app/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://fellow.ai",
    privacy: "https://fellow.ai/privacy-policy",
    terms: "https://fellow.ai/terms-of-use"
  },
  registry: {
    proof: "publisher",
    evidence: "https://help.fellow.ai/en/articles/12622641-fellow-s-mcp-server"
  },
  icon: {
    monogram: "Fe",
    color: "#12161F",
    logo: {
      viewBox: "64.14 -1.09 34.18 34.18",
      paths: [
        {
          d: "M82.222 13.823A0.76 0.76 0 0 0 83.223 14.033C85.597 12.62 93.784 7.985 96.243 3.365C98.322 -0.535 93.97 -0.204 91.471 0.27A6.95 6.95 0 0 0 88.466 1.657C86.158 3.493 82.532 6.894 82.076 13.257C82.058 13.457 82.11 13.657 82.222 13.823M91.862 10.825A55 55 0 0 1 87.205 13.431A6.79 6.79 0 0 1 86.687 19.584C86.121 20.491 85.347 21.246 84.433 21.784S82.491 22.628 81.436 22.674A16 16 0 0 1 79.568 27.962Q80.338 28.064 81.115 28.064A11.6 11.6 0 0 0 85.668 27.168C87.112 26.565 88.425 25.678 89.529 24.555S91.509 22.098 92.104 20.628S93.001 17.584 92.994 15.995C92.994 14.208 92.607 12.443 91.862 10.825M75.051 18.544A6.7 6.7 0 0 1 74.551 15.994A6.82 6.82 0 0 1 76.453 11.269A6.58 6.58 0 0 1 81.06 9.249A16.8 16.8 0 0 1 83.063 4.038A11.65 11.65 0 0 0 76.562 4.791A11.8 11.8 0 0 0 72.712 7.422A12.1 12.1 0 0 0 70.15 11.358A12.2 12.2 0 0 0 69.272 15.994A12.4 12.4 0 0 0 70.319 21.001C71.849 20.091 73.429 19.271 75.051 18.544M80.054 18.121A0.76 0.76 0 0 0 79.052 17.917C76.679 19.324 68.682 24.036 66.222 28.624C64.144 32.524 68.501 32.194 71 31.719A6.9 6.9 0 0 0 74.004 30.337A15.6 15.6 0 0 0 78.379 25.212A15.9 15.9 0 0 0 80.209 18.682A0.85 0.85 0 0 0 80.054 18.121M81.14 17.504C81.97 17.504 82.642 16.819 82.642 15.974S81.97 14.444 81.14 14.444S79.638 15.13 79.638 15.974S80.31 17.504 81.14 17.504"
        }
      ],
      source: "https://fellow.ai"
    }
  },
  palette: [
    "#12161F",
    "#7C5CFF",
    "#6AD1E3"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; a real dynamic client registration with a local redirect was accepted (201)"
  }
};

// src/catalog/fireflies.json
var fireflies_default = {
  slug: "fireflies",
  name: "Fireflies.ai",
  publisher: "Fireflies.ai",
  category: "productivity",
  tagline: {
    en: "Meeting transcripts and summaries",
    fr: "Transcriptions et résumés de réunions"
  },
  description: {
    en: "Lets your agents search your Fireflies transcripts and summaries, rename meetings, create clips and import recordings. They can also share meetings and change who has access to them.",
    fr: "Vos agents cherchent dans vos transcriptions et résumés Fireflies, renomment des réunions, créent des extraits et importent des enregistrements. Ils peuvent aussi partager des réunions et changer qui y a accès."
  },
  examples: {
    en: [
      "What was said about the deadline in yesterday’s meeting?",
      "List the action items from my calls this week",
      "Share the recording of the kickoff with this colleague"
    ],
    fr: [
      "Qu’a-t-on dit sur l’échéance à la réunion d’hier ?",
      "Liste les actions issues de mes appels de la semaine",
      "Partage l’enregistrement du lancement avec ce collègue"
    ]
  },
  mcp: {
    url: "https://api.fireflies.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://fireflies.ai",
    privacy: "https://fireflies.ai/privacy-policy",
    terms: "https://fireflies.ai/terms-of-service"
  },
  registry: {
    name: "ai.fireflies/fireflies",
    proof: "domain"
  },
  icon: {
    monogram: "Ff",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 0 48 48",
      paths: [
        {
          d: "M15.78 0H0V15.664H15.78V0Z",
          fill: "#A53D92"
        },
        {
          d: "M34.472 18.91H18.692V34.574H34.472V18.91Z",
          fill: "#D03183"
        },
        {
          d: "M34.472 0H18.692V15.664H48V13.426C48 9.865 46.574 6.45 44.038 3.932C41.501 1.414 38.061 0 34.474 0H34.472Z",
          fill: "#C8327C"
        },
        {
          d: "M0 18.91V34.574C0 38.135 1.426 41.55 3.962 44.068C6.499 46.586 9.939 48 13.527 48H15.78V18.91H0Z",
          fill: "#EE3D89"
        },
        {
          d: "M0 0L15.78 15.664H0V0Z",
          fill: "#93367F"
        },
        {
          d: "M18.692 18.91L34.472 34.574H18.692V18.91Z",
          fill: "#B92B75"
        },
        {
          d: "M0 34.574C0 38.135 1.426 41.55 3.962 44.068C6.499 46.586 9.939 48 13.527 48H15.78V18.91L0 34.574Z",
          fill: "#B22C6F"
        },
        {
          d: "M34.474 0C38.061 0 41.501 1.414 44.038 3.932C46.574 6.45 48 9.865 48 13.426V15.664H18.692L34.474 0Z",
          fill: "#D33779"
        }
      ],
      source: "https://fireflies.ai/images/logo-full-color.svg"
    }
  },
  palette: [
    "#3D1152",
    "#E82A73",
    "#3B73FF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; a real dynamic client registration with a local redirect was accepted (201)"
  }
};

// src/catalog/floot.json
var floot_default = {
  slug: "floot",
  name: "Floot",
  publisher: "Floot",
  category: "code",
  tagline: {
    en: "Build and publish web apps from a description",
    fr: "Créer et publier des applications web à partir d’une description"
  },
  description: {
    en: "Lets your agents create, edit, run and publish Floot projects: code, database, files and logs. They can publish an app to the web, and the app they run can send emails or write real data.",
    fr: "Vos agents créent, modifient, exécutent et publient des projets Floot : code, base de données, fichiers et journaux. Ils peuvent publier une application sur le web, qui peut envoyer des e-mails et écrire des données réelles."
  },
  examples: {
    en: [
      "Create a sign-up form for my workshop",
      "Find why this page of my app stays blank",
      "Publish the latest version of my project"
    ],
    fr: [
      "Crée un formulaire d’inscription pour mon atelier",
      "Trouve pourquoi cette page de mon application reste blanche",
      "Publie la dernière version de mon projet"
    ]
  },
  mcp: {
    url: "https://mcp.floot.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://floot.com",
    privacy: "https://floot.com/privacy",
    terms: "https://floot.com/terms"
  },
  registry: {
    name: "com.floot/floot",
    proof: "domain"
  },
  icon: {
    monogram: "Fl",
    color: "#FEEBD4",
    logo: {
      viewBox: "0 0 32 32",
      paths: [
        {
          d: "M29.685 3.099C30.683 2.174 31.355 1.152 32 0.017C31.533 0.016 17.468 -0.007 17.001 0.002C13.077 0.107 9.166 1.354 6.418 3.918L6.199 4.126C3.806 6.395 2.314 9.128 1.979 12.240L1.952 12.507C1.845 13.532 1.757 14.557 1.670 15.583L1.647 15.849C1.577 16.679 1.506 17.510 1.437 18.34C1.151 21.810 0.552 27.902 0 32C0.028 31.610 6.621 29.439 8.159 20.572L8.179 20.341C8.295 18.984 8.568 18.392 9.341 17.606C10.142 16.955 11.092 16.646 12.171 16.646L12.448 16.649C13.201 16.654 13.946 16.686 14.696 16.746C16.715 16.908 18.826 16.983 20.612 16.001C22.194 15.047 23.851 12.393 24.239 10.775C24.073 10.775 24.073 10.775 23.884 10.908C22.797 11.686 21.396 11.937 20.039 11.911C19.904 11.909 19.768 11.907 19.633 11.905C18.756 11.898 17.883 11.864 17.008 11.802C14.631 11.631 12.208 11.549 9.931 12.240L9.684 12.315C11.586 6.903 14.146 5.699 18.207 5.366C20.142 5.207 21.589 5.167 23.468 5.180L23.658 5.181C25.640 5.200 27.650 4.824 29.14 3.581L29.271 3.466L29.473 3.296L29.685 3.099Z"
        }
      ],
      source: "https://floot.com"
    }
  },
  palette: [
    "#FF5A00",
    "#FFD6BD"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; one dynamic client registration as TIMON accepted (201)"
  }
};

// src/catalog/folk.json
var folk_default = {
  slug: "folk",
  name: "folk",
  publisher: "folk",
  category: "marketing",
  tagline: {
    en: "CRM contacts, companies and pipelines",
    fr: "Contacts, entreprises et pipelines du CRM"
  },
  description: {
    en: "Lets your agents search, create and update people, companies, deals, notes and tasks in your folk workspace, manage groups and views, and enrich contacts. Enrichment and research can use your folk credits.",
    fr: "Vos agents cherchent, créent et mettent à jour les personnes, entreprises, affaires, notes et tâches de votre espace folk, gèrent groupes et vues, et enrichissent des contacts. L’enrichissement et la recherche peuvent consommer vos crédits folk."
  },
  examples: {
    en: [
      "Who have I not contacted in three months?",
      "Add the people of this list to the prospects group",
      "Log a note on this deal after our call"
    ],
    fr: [
      "Qui n’ai-je pas contacté depuis trois mois ?",
      "Ajoute les personnes de cette liste au groupe des prospects",
      "Ajoute à cette affaire une note sur notre appel"
    ]
  },
  mcp: {
    url: "https://mcp.folk.app/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.folk.app",
    privacy: "https://www.folk.app/privacy-policy",
    terms: "https://www.folk.app/terms-of-use"
  },
  registry: {
    proof: "publisher",
    evidence: "https://developer.folk.app/mcp/connect.md"
  },
  icon: {
    monogram: "Fo",
    color: "#FFFFFF",
    logo: {
      viewBox: "2.93 2.44 27 27",
      paths: [
        {
          d: "M3 15.944A13.434 13.5 0 1 1 29.867 15.944A13.434 13.5 0 1 1 3 15.944ZM4.6 15.944A11.834 11.9 0 1 0 28.267 15.944A11.834 11.9 0 1 0 4.6 15.944Z"
        },
        {
          d: "M16.266 24.222H16.711C21.029 24.222 24.56 20.87 24.67 16.446C24.676 16.202 24.484 16 24.246 16H8.731C8.492 16 8.301 16.202 8.307 16.446C8.417 20.87 11.948 24.222 16.266 24.222Z"
        }
      ],
      source: "https://www.folk.app"
    }
  },
  palette: [
    "#111111",
    "#5F5F5F",
    "#E4E4E4"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; a real dynamic client registration with a local redirect was accepted (201)"
  }
};

// src/catalog/freee.json
var freee_default = {
  slug: "freee",
  name: "freee",
  publisher: "freee",
  category: "business",
  tagline: {
    en: "Accounting, HR and invoicing in freee",
    fr: "Comptabilité, RH et facturation dans freee"
  },
  description: {
    en: "Lets your agents work with freee, the Japanese back-office suite: read and record accounting transactions, check employee and attendance data, create and send invoices, log work hours and prepare quotes. They act within the rights of the account you sign in with.",
    fr: "Vos agents travaillent avec freee, la suite de gestion japonaise : ils lisent et saisissent les opérations comptables, consultent les données des salariés et les présences, créent et envoient des factures, notent les heures et préparent des devis, dans la limite des droits de votre compte."
  },
  examples: {
    en: [
      "List last month’s expenses by account",
      "Create the invoice for this client and send it",
      "Who logged the most overtime this month?"
    ],
    fr: [
      "Liste les dépenses du mois dernier par compte",
      "Crée la facture de ce client et envoie-la",
      "Qui a fait le plus d’heures supplémentaires ce mois-ci ?"
    ]
  },
  mcp: {
    url: "https://mcp.freee.co.jp/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.freee.co.jp",
    privacy: "https://www.freee.co.jp/privacy_policy/",
    terms: "https://www.freee.co.jp/terms/"
  },
  registry: {
    proof: "publisher",
    evidence: "https://www.freee.co.jp/kb/kb-ai/freee-mcp/"
  },
  icon: {
    monogram: "fr",
    color: "#2864F0",
    logo: {
      viewBox: "-5.5 -1.5 48 48",
      paths: [
        {
          d: "M28.017 21.276a54.792 54.792 0 0 1-10.978-1.1A29.832 29.832 0 0 0 33.15 0L10.665 17.3c-1.257.968-1.587.637-2.782.637a7.2 7.2 0 0 0-4.983 2 2.114 2.114 0 0 1-1.329.8L0 21.129l2.991.656c2.385.524 2.928.913 4.241 2.617l16.9 21.946a24.837 24.837 0 0 0-5.927-18.021 16.135 16.135 0 0 0 5.23-.91 7.83 7.83 0 0 1 3.451-.576h8.96c.121-.6-.106-.779-.99-.9l-6.931-.964c.307-.219.729-.6 1.047-.859a3.531 3.531 0 0 1 1.9-.979 50.594 50.594 0 0 0 5.41-1.616c.755-.264.636-.542.793-1.008a51.529 51.529 0 0 1-9.058.761ZM7.183 21.708a1.114 1.114 0 1 1 1.115-1.115 1.115 1.115 0 0 1-1.115 1.115ZM18.052 26.965A14.81 14.81 0 0 1 7.893 22.95c2.385-.731 5.45-.826 9.473-.4a97.142 97.142 0 0 0 10.16 1 14.8 14.8 0 0 1-9.474 3.415Z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://www.freee.co.jp"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic registration 201 with the localhost callback"
  }
};

// src/catalog/gitbook.json
var gitbook_default = {
  slug: "gitbook",
  name: "GitBook",
  publisher: "GitBook",
  category: "productivity",
  tagline: {
    en: "Documentation sites, pages and change requests",
    fr: "Sites de documentation, pages et demandes de modification"
  },
  description: {
    en: "Lets your agents read your GitBook organisations and sites, write and reorganise pages, open change requests for you to review, and create sites. They can also publish a site, which makes its content visible to your readers.",
    fr: "Vos agents lisent vos organisations et sites GitBook, rédigent et réorganisent des pages, ouvrent des demandes de modification à relire, et créent des sites. Ils peuvent aussi publier un site, dont le contenu devient alors visible de vos lecteurs."
  },
  examples: {
    en: [
      "Open a change request that updates the installation page",
      "Which pages of our docs still mention the old pricing?",
      "Reorganise the pages of the API section"
    ],
    fr: [
      "Ouvre une demande de modification qui met à jour la page d’installation",
      "Quelles pages de la doc mentionnent encore les anciens tarifs ?",
      "Réorganise les pages de la section API"
    ]
  },
  mcp: {
    url: "https://mcp.gitbook.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.gitbook.com",
    privacy: "https://gitbook.com/docs/policies/privacy-and-security/statement",
    terms: "https://gitbook.com/docs/policies/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://gitbook.com/docs/docs-as-code/gitbook-mcp"
  },
  icon: {
    monogram: "Gb",
    color: "#181C1F",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        { d: "M12.513 1.097c-.645 0-1.233.34-2.407 1.017L3.675 5.82A7.233 7.233 0 0 0 0 12.063v.236a7.233 7.233 0 0 0 3.667 6.238L7.69 20.86c2.354 1.36 3.531 2.042 4.824 2.042 1.292.001 2.47-.678 4.825-2.038l4.251-2.453c1.177-.68 1.764-1.02 2.087-1.579.323-.56.324-1.24.323-2.6v-2.63a1.04 1.04 0 0 0-1.558-.903l-8.728 5.024c-.587.337-.88.507-1.201.507-.323 0-.616-.168-1.204-.506l-5.904-3.393c-.297-.171-.446-.256-.565-.271a.603.603 0 0 0-.634.368c-.045.111-.045.282-.043.625.002.252 0 .378.025.494.053.259.189.493.387.667.089.077.198.14.416.266l6.315 3.65c.589.34.884.51 1.207.51.324 0 .617-.17 1.206-.509l7.74-4.469c.202-.116.302-.172.377-.13.075.044.075.16.075.392v1.193c0 .34.001.51-.08.649-.08.14-.227.224-.522.394l-6.382 3.685c-1.178.68-1.767 1.02-2.413 1.02-.646 0-1.236-.34-2.412-1.022l-5.97-3.452-.043-.025a4.106 4.106 0 0 1-2.031-3.52V11.7c0-.801.427-1.541 1.12-1.944a1.979 1.979 0 0 1 1.982-.001l4.946 2.858c1.174.679 1.762 1.019 2.407 1.02.645 0 1.233-.34 2.41-1.017l7.482-4.306a1.091 1.091 0 0 0 0-1.891L14.92 2.11c-1.175-.675-1.762-1.013-2.406-1.013Z" }
      ],
      source: "https://simpleicons.org/?q=gitbook"
    }
  },
  palette: ["#1C1917", "#F25B3A", "#FFB25E"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/github.json
var github_default = {
  slug: "github",
  name: "GitHub",
  publisher: "GitHub",
  category: "code",
  tagline: {
    en: "Repositories, issues and pull requests",
    fr: "Dépôts, issues et pull requests"
  },
  description: {
    en: "Lets your agents read code, open and review pull requests, triage issues and follow workflow runs on GitHub. Connects with a fine-grained personal access token: the token sets which repositories and actions the agent may reach.",
    fr: "Vos agents lisent le code, ouvrent et relisent des pull requests, trient les issues et suivent les workflows sur GitHub. La connexion se fait avec un jeton d’accès personnel à granularité fine : c’est lui qui fixe les dépôts et les actions permis à l’agent."
  },
  examples: {
    en: [
      "List the open pull requests waiting for my review",
      "Summarise the last ten issues labelled bug in this repository",
      "Why did the latest workflow run on main fail?"
    ],
    fr: [
      "Liste les pull requests ouvertes qui attendent ma relecture",
      "Résume les dix dernières issues marquées bug dans ce dépôt",
      "Pourquoi le dernier workflow sur main a-t-il échoué ?"
    ]
  },
  mcp: {
    url: "https://api.githubcopilot.com/mcp/",
    transport: "streamable-http"
  },
  auth: {
    type: "key",
    header: "Authorization",
    prefix: "Bearer ",
    help_url: "https://github.com/settings/personal-access-tokens",
    label: {
      en: "Personal access token",
      fr: "Jeton d’accès personnel"
    }
  },
  links: {
    website: "https://github.com",
    privacy: "https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement",
    terms: "https://docs.github.com/site-policy/github-terms/github-terms-of-service"
  },
  registry: {
    name: "io.github.github/github-mcp-server",
    proof: "documented",
    evidence: "https://github.com/github/github-mcp-server"
  },
  icon: {
    monogram: "GH",
    color: "#24292F",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"
        }
      ],
      source: "https://simpleicons.org/?q=github"
    }
  },
  reviewed: {
    on: "2026-11-04",
    probe: "key: anonymous initialize refused (401); OAuth metadata has no dynamic client registration"
  }
};

// src/catalog/gitlab.json
var gitlab_default = {
  slug: "gitlab",
  name: "GitLab",
  publisher: "GitLab",
  category: "code",
  tagline: {
    en: "Projects, merge requests and pipelines",
    fr: "Projets, merge requests et pipelines"
  },
  description: {
    en: "Gives your agents access to your GitLab projects: issues, merge requests, pipelines and their jobs, with the rights of the account you sign in with.",
    fr: "Vos agents accèdent à vos projets GitLab : issues, merge requests, pipelines et leurs jobs, avec les droits du compte avec lequel vous vous connectez."
  },
  examples: {
    en: [
      "Which merge requests are assigned to me?",
      "Show the failed jobs of the last pipeline",
      "Open an issue for the bug we just found"
    ],
    fr: [
      "Quelles merge requests me sont assignées ?",
      "Montre les jobs en échec du dernier pipeline",
      "Ouvre une issue pour le bug qu’on vient de trouver"
    ]
  },
  mcp: {
    url: "https://gitlab.com/api/v4/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://about.gitlab.com",
    privacy: "https://about.gitlab.com/privacy/",
    terms: "https://handbook.gitlab.com/handbook/legal/subscription-agreement/"
  },
  registry: {
    name: "com.gitlab/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "GL",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "m23.6004 9.5927-.0337-.0862L20.3.9814a.851.851 0 0 0-.3362-.405.8748.8748 0 0 0-.9997.0539.8748.8748 0 0 0-.29.4399l-2.2055 6.748H7.5375l-2.2057-6.748a.8573.8573 0 0 0-.29-.4412.8748.8748 0 0 0-.9997-.0537.8585.8585 0 0 0-.3362.4049L.4332 9.5015l-.0325.0862a6.0657 6.0657 0 0 0 2.0119 7.0105l.0113.0087.03.0213 4.976 3.7264 2.462 1.8633 1.4995 1.1321a1.0085 1.0085 0 0 0 1.2197 0l1.4995-1.1321 2.4619-1.8633 5.006-3.7489.0125-.01a6.0682 6.0682 0 0 0 2.0094-7.003z",
          fill: "#FC6D26"
        }
      ],
      source: "https://simpleicons.org/?q=gitlab"
    }
  },
  palette: ["#E24329", "#FC6D26", "#FCA326"],
  reviewed: {
    on: "2026-11-04",
    probe: "oauth: 401 then metadata and dynamic client registration accepted"
  }
};

// src/catalog/godaddy.json
var godaddy_default = {
  slug: "godaddy",
  name: "GoDaddy",
  publisher: "GoDaddy",
  category: "code",
  tagline: {
    en: "Domain names and product catalogue, without an account",
    fr: "Noms de domaine et catalogue de produits, sans compte"
  },
  description: {
    en: "Lets your agents check whether a domain name is free, suggest names, browse the GoDaddy product catalogue and fill a guest cart that you pay for in your browser. Connects without an account: the tools for your own GoDaddy domains, mailboxes and stores ask for a sign-in and do not work here.",
    fr: "Vos agents vérifient si un nom de domaine est libre, en proposent, parcourent le catalogue GoDaddy et remplissent un panier invité que vous payez dans votre navigateur. La connexion se fait sans compte : les outils liés à vos domaines, boîtes mail et boutiques GoDaddy demandent une connexion et ne fonctionnent pas ici."
  },
  examples: {
    en: [
      "Is brightleaf.com available?",
      "Suggest five domain names for a bakery in Lyon",
      "What does GoDaddy offer for business email?"
    ],
    fr: [
      "Le domaine brightleaf.com est-il libre ?",
      "Propose cinq noms de domaine pour une boulangerie à Lyon",
      "Quelles offres d’e-mail professionnel propose GoDaddy ?"
    ]
  },
  mcp: {
    url: "https://mcp.godaddy.com",
    transport: "streamable-http"
  },
  auth: {
    type: "none"
  },
  links: {
    website: "https://www.godaddy.com",
    privacy: "https://www.godaddy.com/legal/agreements/privacy-policy",
    terms: "https://www.godaddy.com/legal/agreements/universal-terms-of-service-agreement"
  },
  registry: {
    proof: "publisher",
    evidence: "https://developer.godaddy.com/docs/api-users/mcp"
  },
  icon: {
    monogram: "GD",
    color: "#1BDBDB",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M20.702 2.29c-2.494-1.554-5.778-1.187-8.706.654C9.076 1.104 5.79.736 3.3 2.29c-3.941 2.463-4.42 8.806-1.07 14.167 2.47 3.954 6.333 6.269 9.77 6.226 3.439.043 7.301-2.273 9.771-6.226 3.347-5.361 2.872-11.704-1.069-14.167zM4.042 15.328a12.838 12.838 0 01-1.546-3.541 10.12 10.12 0 01-.336-3.338c.15-1.98.956-3.524 2.27-4.345 1.315-.822 3.052-.87 4.903-.137.281.113.556.24.825.382A15.11 15.11 0 007.5 7.54c-2.035 3.255-2.655 6.878-1.945 9.765a13.247 13.247 0 01-1.514-1.98zm17.465-3.541a12.866 12.866 0 01-1.547 3.54 13.25 13.25 0 01-1.513 1.984c.635-2.589.203-5.76-1.353-8.734a.39.39 0 00-.563-.153l-4.852 3.032a.397.397 0 00-.126.546l.712 1.139a.395.395 0 00.547.126l3.145-1.965c.101.306.203.606.28.916.296 1.086.41 2.214.335 3.337-.15 1.982-.956 3.525-2.27 4.347a4.437 4.437 0 01-2.25.65h-.101a4.432 4.432 0 01-2.25-.65c-1.314-.822-2.121-2.365-2.27-4.347-.074-1.123.039-2.251.335-3.337a13.212 13.212 0 014.05-6.482 10.148 10.148 0 012.849-1.765c1.845-.733 3.586-.685 4.9.137 1.316.822 2.122 2.365 2.271 4.345a10.146 10.146 0 01-.33 3.334z"
        }
      ],
      source: "https://simpleicons.org/?q=godaddy"
    }
  },
  palette: ["#111111", "#1BDBDB"],
  reviewed: {
    on: "2026-12-26",
    probe: "none: anonymous initialize and tool call answer; registration refused (401), so public tools only"
  }
};

// src/catalog/gojiberry.json
var gojiberry_default = {
  slug: "gojiberry",
  name: "Gojiberry",
  publisher: "Gojiberry",
  category: "marketing",
  tagline: {
    en: "B2B leads and LinkedIn outreach",
    fr: "Prospects B2B et prospection sur LinkedIn"
  },
  description: {
    en: "Lets your agents find B2B prospects, run LinkedIn and email campaigns and answer replies in Gojiberry. They can send real LinkedIn messages, start outreach, spend team credits and permanently delete contacts, campaigns or sources.",
    fr: "Vos agents trouvent des prospects B2B, mènent des campagnes LinkedIn et e-mail et répondent depuis Gojiberry. Ils peuvent envoyer de vrais messages LinkedIn, lancer la prospection, dépenser des crédits et supprimer définitivement contacts, campagnes ou sources."
  },
  examples: {
    en: [
      "Who should I contact today, and why?",
      "Summarise the unread replies in my LinkedIn inbox",
      "Pause the campaign aimed at agencies"
    ],
    fr: [
      "Qui dois-je contacter aujourd’hui, et pourquoi ?",
      "Résume les réponses non lues de ma messagerie LinkedIn",
      "Mets en pause la campagne destinée aux agences"
    ]
  },
  mcp: {
    url: "https://mcp.gojiberry.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://gojiberry.ai",
    privacy: "https://gojiberry.ai/privacy-policy",
    terms: "https://gojiberry.ai/general-terms"
  },
  registry: {
    name: "ai.gojiberry/gojiberry",
    proof: "domain"
  },
  icon: {
    monogram: "Gb",
    color: "#FFFFFF",
    logo: {
      viewBox: "-35.15 0 739.8 739.8",
      paths: [
        {
          d: "M668 97.5L669 97.5 669 377.5 662.5 383.1 645.5 394 639.5 399.1 622.5 410 616.5 415.1 599.5 426 586.5 436 576.5 442 563.5 452 553.5 458 540.5 468 530.5 474 517.5 484 507.5 490 334.5 611 334 457.5 335 456.5 335 329.5 351.5 317 361.5 311 374.5 301 397.5 286 403.5 280.9 420.5 270 426.5 264.9 443.5 254 449.5 248.9 466.5 238 472.5 232.9 489.5 222 495.5 216.9 499.5 215 502.5 212 512.5 206 525.5 196 535.5 190 548.5 180Z",
          fill: "#FA5C5C"
        },
        {
          d: "M669.2 96.5L669.5 377.8ZM0.2 231.5L1.5 232 2.5 231 3.5 232 4.5 231 5.5 232 6.5 231 7.5 232 8.5 231 12.5 233.2 334 457.5 334 610.5 335.8 610.5 335.5 739.8 0.2 506.5ZM334.2 329.5L334.5 456.8Z",
          fill: "#FD8A6B"
        },
        {
          d: "M0.5 0.5L332.5 0 334 2.5 333 3.5 334 6.5 333 7.5 334 10.5 333 11.5 334 14.5 333 15.5 334 18.5 333 19.5 334 22.5 333 23.5 334 26.5 333 27.5 334 30.5 333 31.5 334 34.5 333 35.5 334 38.5 333 39.5 334 42.5 333 43.5 334 46.5 333 47.5 334 50.5 333 51.5 334 54.5 333 55.5 334 58.5 333 59.5 334 62.5 333 63.5 334 66.5 333 67.5 334 70.5 333 71.5 334 74.5 333 75.5 334 78.5 333 79.5 334 82.5 333 83.5 334 86.5 333 87.5 334 90.5 333 91.5 334 94.5 333 95.5 334 98.5 333 99.5 334 102.5 333 103.5 334 106.5 333 107.5 334 110.5 333 111.5 334 114.5 333 115.5 334 118.5 333 119.5 334 122.5 333 123.5 334 126.5 333 127.5 334 130.5 333 131.5 334 134.5 333 135.5 334 138.5 333 139.5 334 142.5 333 143.5 334 146.5 333 147.5 334 150.5 333 151.5 334 154.5 333 155.5 334 158.5 333 159.5 334 162.5 333 163.5 334 166.5 333 167.5 334 170.5 333 171.5 334 174.5 333 175.5 334 178.5 333 179.5 334 182.5 333 183.5 334 186.5 333 187.5 334 190.5 333 191.5 334 194.5 333 195.5 334 198.5 333 199.5 334 202.5 333 203.5 334 206.5 333 207.5 334 210.5 333 211.5 334 214.5 333 215.5 334 218.5 333 219.5 334 222.5 333 225.5 334 226.5 332.5 231.5 9.5 232 8.5 231 7.5 232 6.5 231 5.5 232 4.5 231 3.5 232 2.5 231 1.5 232 0 230.5 1 229.5 0 228.5 1 227.5 0 226.5 1 225.5Z",
          fill: "#FEC288"
        }
      ],
      source: "https://framerusercontent.com/images/0PsnqRXKIijGaB8ooIkfAThxHs.png"
    }
  },
  palette: [
    "#FA5C5C",
    "#FD8A6B",
    "#FEC288"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic client registration accepted (201) for the local redirect address"
  }
};

// src/catalog/grafana.json
var grafana_default = {
  slug: "grafana",
  name: "Grafana Cloud",
  publisher: "Grafana Labs",
  category: "code",
  tagline: {
    en: "Metrics, logs, dashboards and alerts",
    fr: "Métriques, journaux, tableaux de bord et alertes"
  },
  description: {
    en: "Lets your agents query the metrics, logs and traces of your Grafana Cloud stack, and work with dashboards, alerts and incidents. With write access they can change or delete them. Needs Grafana Assistant, whose usage is billed.",
    fr: "Vos agents interrogent les métriques, journaux et traces de votre stack Grafana Cloud et travaillent sur les tableaux de bord, alertes et incidents. Avec l’écriture, ils les modifient ou les suppriment. Demande Grafana Assistant, dont l’usage est facturé."
  },
  examples: {
    en: [
      "Which services logged the most errors today?",
      "Find the dashboard about API latency",
      "List the alerts that are firing now"
    ],
    fr: [
      "Quels services ont remonté le plus d’erreurs aujourd’hui ?",
      "Trouve le tableau de bord sur la latence de l’API",
      "Liste les alertes en cours"
    ]
  },
  mcp: {
    url: "https://mcp.grafana.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://grafana.com",
    privacy: "https://grafana.com/legal/privacy-policy/",
    terms: "https://grafana.com/legal/terms/"
  },
  registry: {
    name: "io.github.grafana/mcp-grafana",
    proof: "documented",
    evidence: "https://grafana.com/docs/grafana-cloud/ai-tools/mcp-servers/cloud-mcp/"
  },
  icon: {
    monogram: "Gr",
    color: "#F46800",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M23.02 10.59a8.578 8.578 0 0 0-.862-3.034 8.911 8.911 0 0 0-1.789-2.445c.337-1.342-.413-2.505-.413-2.505-1.292-.08-2.113.4-2.416.62-.052-.02-.102-.044-.154-.064-.22-.089-.446-.172-.677-.247-.231-.073-.47-.14-.711-.197a9.867 9.867 0 0 0-.875-.161C14.557.753 12.94 0 12.94 0c-1.804 1.145-2.147 2.744-2.147 2.744l-.018.093c-.098.029-.2.057-.298.088-.138.042-.275.094-.413.143-.138.055-.275.107-.41.166a8.869 8.869 0 0 0-1.557.87l-.063-.029c-2.497-.955-4.716.195-4.716.195-.203 2.658.996 4.33 1.235 4.636a11.608 11.608 0 0 0-.607 2.635C1.636 12.677.953 15.014.953 15.014c1.926 2.214 4.171 2.351 4.171 2.351.003-.002.006-.002.006-.005.285.509.615.994.986 1.446.156.19.32.371.488.548-.704 2.009.099 3.68.099 3.68 2.144.08 3.553-.937 3.849-1.173a9.784 9.784 0 0 0 3.164.501h.08l.055-.003.107-.002.103-.005.003.002c1.01 1.44 2.788 1.646 2.788 1.646 1.264-1.332 1.337-2.653 1.337-2.94v-.058c0-.02-.003-.039-.003-.06.265-.187.52-.387.758-.6a7.875 7.875 0 0 0 1.415-1.7c1.43.083 2.437-.885 2.437-.885-.236-1.49-1.085-2.216-1.264-2.354l-.018-.013-.016-.013a.217.217 0 0 1-.031-.02c.008-.092.016-.18.02-.27.011-.162.016-.323.016-.48v-.253l-.005-.098-.008-.135a1.891 1.891 0 0 0-.01-.13c-.003-.042-.008-.083-.013-.125l-.016-.124-.018-.122a6.215 6.215 0 0 0-2.032-3.73 6.015 6.015 0 0 0-3.222-1.46 6.292 6.292 0 0 0-.85-.048l-.107.002h-.063l-.044.003-.104.008a4.777 4.777 0 0 0-3.335 1.695c-.332.4-.592.84-.768 1.297a4.594 4.594 0 0 0-.312 1.817l.003.091c.005.055.007.11.013.164a3.615 3.615 0 0 0 .698 1.82 3.53 3.53 0 0 0 1.827 1.282c.33.098.66.14.971.137.039 0 .078 0 .114-.002l.063-.003c.02 0 .041-.003.062-.003.034-.002.065-.007.099-.01.007 0 .018-.003.028-.003l.031-.005.06-.008a1.18 1.18 0 0 0 .112-.02c.036-.008.072-.013.109-.024a2.634 2.634 0 0 0 .914-.415c.028-.02.056-.041.085-.065a.248.248 0 0 0 .039-.35.244.244 0 0 0-.309-.06l-.078.042c-.09.044-.184.083-.283.116a2.476 2.476 0 0 1-.475.096c-.028.003-.054.006-.083.006l-.083.002c-.026 0-.054 0-.08-.002l-.102-.006h-.012l-.024.006c-.016-.003-.031-.003-.044-.006-.031-.002-.06-.007-.091-.01a2.59 2.59 0 0 1-.724-.213 2.557 2.557 0 0 1-.667-.438 2.52 2.52 0 0 1-.805-1.475 2.306 2.306 0 0 1-.029-.444l.006-.122v-.023l.002-.031c.003-.021.003-.04.005-.06a3.163 3.163 0 0 1 1.352-2.29 3.12 3.12 0 0 1 .937-.43 2.946 2.946 0 0 1 .776-.101h.06l.07.002.045.003h.026l.07.005a4.041 4.041 0 0 1 1.635.49 3.94 3.94 0 0 1 1.602 1.662 3.77 3.77 0 0 1 .397 1.414l.005.076.003.075c.002.026.002.05.002.075 0 .024.003.052 0 .07v.065l-.002.073-.008.174a6.195 6.195 0 0 1-.08.639 5.1 5.1 0 0 1-.267.927 5.31 5.31 0 0 1-.624 1.13 5.052 5.052 0 0 1-3.237 2.014 4.82 4.82 0 0 1-.649.066l-.039.003h-.287a6.607 6.607 0 0 1-1.716-.265 6.776 6.776 0 0 1-3.4-2.274 6.75 6.75 0 0 1-.746-1.15 6.616 6.616 0 0 1-.714-2.596l-.005-.083-.002-.02v-.056l-.003-.073v-.096l-.003-.104v-.07l.003-.163c.008-.22.026-.45.054-.678a8.707 8.707 0 0 1 .28-1.355c.128-.444.286-.872.473-1.277a7.04 7.04 0 0 1 1.456-2.1 5.925 5.925 0 0 1 .953-.763c.169-.111.343-.213.524-.306.089-.05.182-.091.273-.135.047-.02.093-.042.138-.062a7.177 7.177 0 0 1 .714-.267l.145-.045c.049-.015.098-.026.148-.041.098-.029.197-.052.296-.076.049-.013.1-.02.15-.033l.15-.032.151-.028.076-.013.075-.01.153-.024c.057-.01.114-.013.171-.023l.169-.021c.036-.003.073-.008.106-.01l.073-.008.036-.003.042-.002c.057-.003.114-.008.171-.01l.086-.006h.023l.037-.003.145-.007a7.999 7.999 0 0 1 1.708.125 7.917 7.917 0 0 1 2.048.68 8.253 8.253 0 0 1 1.672 1.09l.09.077.089.078c.06.052.114.107.171.159.057.052.112.106.166.16.052.055.107.107.159.164a8.671 8.671 0 0 1 1.41 1.978c.012.026.028.052.04.078l.04.078.075.156c.023.051.05.1.07.153l.065.15a8.848 8.848 0 0 1 .45 1.34.19.19 0 0 0 .201.142.186.186 0 0 0 .172-.184c.01-.246.002-.532-.024-.856z"
        }
      ],
      source: "https://simpleicons.org/?q=grafana"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; one dynamic client registration as TIMON accepted (201)"
  }
};

// src/catalog/granola.json
var granola_default = {
  slug: "granola",
  name: "Granola",
  publisher: "Granola",
  category: "productivity",
  tagline: {
    en: "Your meeting notes and transcripts",
    fr: "Vos notes et transcriptions de réunions"
  },
  description: {
    en: "Lets your agents search your Granola meeting notes and pull out decisions and action items. On paid plans they can also read transcripts, rename meetings, edit notes and summaries, and organise folders. The free plan reads the last 30 days only.",
    fr: "Vos agents cherchent dans vos notes de réunion Granola et en tirent décisions et actions. Avec une offre payante, ils lisent aussi les transcriptions, renomment des réunions, modifient notes et résumés et rangent les dossiers. L’offre gratuite ne lit que les 30 derniers jours."
  },
  examples: {
    en: [
      "What did we agree on in this morning’s meeting?",
      "List the action items from my meetings of last week",
      "Find the call where this customer mentioned the integration"
    ],
    fr: [
      "Sur quoi s’est-on mis d’accord à la réunion de ce matin ?",
      "Liste les actions issues de mes réunions de la semaine dernière",
      "Retrouve l’appel où ce client a parlé de l’intégration"
    ]
  },
  mcp: {
    url: "https://mcp.granola.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.granola.ai",
    privacy: "https://docs.granola.ai/help-center/policies/privacy-policy",
    terms: "https://docs.granola.ai/help-center/policies/terms-of-service/user-terms-of-service"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.granola.ai/help-center/sharing/integrations/mcp"
  },
  icon: {
    monogram: "Gr",
    color: "#B2C248",
    logo: {
      viewBox: "163.95 174.51 1001.89 1001.89",
      paths: [
        {
          d: "M1033.77 1021.552C1012.17 1045.791 993.663 1060.469 983.463 1067.486C978.667 1070.674 975.666 1075.136 971.469 1078.961C949.269 1098.097 925.207 1103.791 908.408 1117.187C885.609 1135.046 800.431 1156.282 776.229 1163.729C735.272 1173.037 689.194 1176.397 638.795 1174.483C627.889 1174.483 617.803 1174.479 608.536 1173.758C604.771 1173.465 600.998 1174.433 597.222 1174.481C597.072 1174.483 596.931 1174.483 596.799 1174.483C596.398 1174.483 595.73 1174.197 594.794 1173.627C593.73 1172.98 592.53 1172.567 591.285 1172.567C590.959 1172.567 590.632 1172.537 590.31 1172.494C585.23 1171.798 582.529 1173.58 580.575 1174.571C579.096 1175.321 577.485 1174.693 576.084 1173.804C571.653 1170.991 561.767 1164.667 558.403 1163.643C555.086 1162.635 554.76 1164.011 552.998 1164.322C551.816 1164.53 550.588 1164.115 549.7 1163.309C548.706 1162.408 547.643 1161.108 545.201 1159.81C540.712 1157.424 538.322 1162.845 531.652 1156.778C530.683 1155.896 530.114 1154.164 528.807 1154.082C528.479 1154.061 528.242 1154.042 527.92 1153.979C521.204 1152.676 509.002 1150.179 500.803 1147.689C491.203 1145.137 494.194 1143.229 489.994 1141.316C433.595 1120.266 353.201 1078.801 323.801 1049.46C313.002 1038.616 300.403 1013.739 292.602 1007.358C286.602 1002.254 274.6 992.05 271.599 986.948C269.2 982.483 271.595 974.194 267.397 968.453C261.997 961.436 251.195 957.606 240.995 941.659C229.595 923.8 222.996 900.199 211.597 875.961C201.997 854.911 175 786.02 175 660.361C175 576.162 214 459.427 230.8 443.481C241.596 433.274 240.396 410.952 248.193 400.109C337.205 276.363 492.997 185.323 678.398 175.754C685.93 175.368 693.47 175.127 701.013 175.039C746.754 174.505 792.596 179.508 837.05 190.35C881.464 201.182 923.923 218.085 965.31 237.3C965.31 237.3 970.225 237.69 971.52 238.326C973.68 239.387 974.591 241.321 976.75 242.384C978.909 243.445 982.03 242.545 984.388 243.028C992.163 244.619 993.558 249.236 994.991 251.075C996.73 253.309 998.821 254.162 1002.775 255.297C1013.087 258.257 1014.443 261.665 1015.846 263.234C1016.966 264.489 1017.453 266.115 1018.013 267.573C1018.581 269.055 1019.708 270.408 1021.29 270.779C1024.706 271.58 1029.354 275.762 1030.315 281.468C1030.941 285.188 1034.964 286.791 1033.865 293.769C1033.509 296.029 1035.915 299.37 1023.268 311.839S984.084 332.167 967.927 325.974C912.077 304.565 903.795 300.445 881.359 294.326C840.403 283.156 805.507 275.566 763.002 276.366C695.201 277.642 641.795 284.021 577.596 306.347C549.454 316.319 496.325 343.455 469.666 364.585C443.007 385.716 404.41 414.902 388.481 441.918C382.903 451.379 376.625 460.415 363.426 475.085C344.226 496.134 322.003 557.02 314.802 586.363C313.002 592.742 317.794 599.76 315.395 606.139C312.995 613.155 301.594 616.352 300.394 622.092C295.595 642.503 296.795 668.653 296.795 690.977C296.795 703.095 300.398 719.677 304.597 729.246C307.597 735.625 317.201 740.092 318.401 746.47C319.001 750.933 313.008 756.035 313.003 759.861C313.003 763.051 318.397 806.436 321.397 812.814C325.599 820.467 338.801 830.033 342.401 838.962C344.799 845.341 338.193 851.723 342.993 858.102C345.993 861.93 355.601 861.924 359.201 867.027C364 873.404 374.196 891.897 378.997 897.642C382.598 902.107 389.198 904.028 392.198 905.941C401.195 912.32 393.402 918.055 401.8 927.622C428.2 957.602 469.001 994.605 508.002 1011.19C514.018 1013.747 575.756 1037.322 579.395 1037.338C666.39 1050.167 764.233 1048.965 848.834 1001.763C868.638 990.916 980.804 912.955 999.404 820.467C1003.604 801.969 1009.004 757.312 1006.604 739.451C997.002 673.113 956.126 577.694 881.198 542.357C841.284 523.532 810.999 523.857 803.199 525.133C780.401 529.597 772.6 516.201 751.601 518.113C687.402 523.217 624.403 541.08 575.203 592.747C530.203 640.586 521.194 701.822 543.995 740.733C546.395 745.835 545.195 752.216 540.395 755.405C538.296 756.681 536.347 758.275 535.447 759.95C533.658 763.279 538.833 765.058 542.4 766.307C567.358 775.039 576.358 817.149 609.397 815.365H616.595C616.595 815.365 630.399 815.361 635.798 808.982C640.236 803.74 640.217 797.636 637.071 794.919C635.668 793.708 633.895 792.985 633.483 791.178C633.03 789.186 632.803 786.563 632.802 785.385C632.802 784.109 634.603 783.464 634.603 782.188C634.599 778.363 630.403 775.173 631.003 771.348C631.387 769.311 634.216 766.494 636.21 764.391C637.726 762.793 637.747 760.757 636.756 758.79C636.72 758.72 636.684 758.648 636.649 758.576C635.688 756.602 635.509 754.258 636.162 752.163C636.539 750.958 636.994 749.672 636.995 748.386C637.595 742.646 635.203 740.093 634.603 735.63C634.603 734.054 643.147 730.311 646.162 727.97C647.051 727.281 647.146 726.126 646.852 725.04C646.229 722.725 645.401 722.007 645.401 717.771C645.401 716.752 646.261 715.326 647.296 713.982C649.379 711.272 651.296 708.384 652.237 705.097L653.895 699.31C654.588 696.89 656.427 694.965 658.813 694.164C662.948 692.773 661.03 686.033 664.969 684.156C666.114 683.609 668.992 684.303 673.602 683.323C683.196 681.41 676.6 678.22 678.398 673.118C679.237 669.994 681.838 670.304 684.353 670.553C686.369 670.754 688.333 670.093 689.783 668.678C691.211 667.287 692.651 665.657 694.594 664.829C697.027 663.794 703.407 663.595 707.973 663.557C709.852 663.541 711.717 663.272 713.583 663.052C718.679 662.452 725.909 662.808 729.402 662.278C733.6 661.638 735.999 657.812 739.597 657.811C742.597 657.811 746.802 662.913 749.802 662.913C752.801 662.911 755.801 660.361 758.8 660.361C760.6 660.362 761.2 663.547 764.199 663.548H765.395C765.395 663.548 792.999 664.184 821.799 682.042C841.599 694.161 856.003 723.508 856.003 723.508C869.802 747.109 854.493 771.372 854.493 793.059C854.493 801.989 857.489 809.644 855.69 817.937C854.489 824.314 849.688 829.422 847.887 834.526C846.09 838.99 846.092 844.732 840.096 853.019C835.296 860.035 832.89 860.033 831.69 861.309C829.89 863.222 814.354 886.716 804.154 895.647C777.154 919.886 752.197 926.985 715.597 927.622C699.398 928.26 697.598 931.454 695.198 931.454C686.797 932.091 648.406 930.181 636.402 928.268C636.402 928.268 583.005 918.063 562.002 907.858C550.602 902.754 475.597 847.256 458.796 816C406.596 717.768 418.6 613.157 472.6 542.992C511.601 491.962 575.798 425.624 728.195 412.865C805.596 406.486 874.603 416.696 928.604 442.211C1004.802 477.932 1060.601 541.079 1095.401 615.709C1154.801 743.282 1151.37 887.599 1033.77 1021.552Z"
        }
      ],
      source: "https://www.granola.ai"
    }
  },
  palette: [
    "#B2C248",
    "#1E1E1E",
    "#DCE59A"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; a real dynamic client registration with a local redirect was accepted (201)"
  }
};

// src/catalog/greenhouse.json
var greenhouse_default = {
  slug: "greenhouse",
  name: "Greenhouse",
  publisher: "Greenhouse",
  category: "productivity",
  tagline: {
    en: "Recruiting: candidates, jobs, interviews",
    fr: "Recrutement : candidats, offres, entretiens"
  },
  description: {
    en: "Lets your agents review candidates, applications, jobs and interviews, add candidate notes, draft scorecards and move candidates between stages, within the access a site admin grants. A site admin must first allow the connection in Greenhouse.",
    fr: "Vos agents consultent candidats, candidatures, offres et entretiens, ajoutent des notes, préparent des évaluations et font avancer les candidats d’une étape à l’autre, dans la limite des accès accordés. Un administrateur du site doit d’abord autoriser la connexion."
  },
  examples: {
    en: [
      "Which scorecards are still missing from last week’s interviews?",
      "Summarise where each candidate stands on the designer role",
      "Add a note to this candidate after our call"
    ],
    fr: [
      "Quelles évaluations manquent encore pour les entretiens de la semaine dernière ?",
      "Résume où en est chaque candidat pour le poste de designer",
      "Ajoute une note à ce candidat après notre appel"
    ]
  },
  mcp: {
    url: "https://mcp.greenhouse.io/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.greenhouse.com",
    privacy: "https://www.greenhouse.com/privacy-policy",
    terms: "https://www.greenhouse.com/legal"
  },
  registry: {
    proof: "publisher",
    evidence: "https://support.greenhouse.io/hc/en-us/articles/52096319906971-Set-up-Greenhouse-MCP-with-supported-AI-tools"
  },
  icon: {
    monogram: "Gr",
    color: "#24A47F",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M16.279 7.13C16.279 8.29 15.789 9.315 14.986 10.117C14.095 11.008 12.802 11.231 12.802 11.989C12.802 13.014 14.452 12.702 16.033 14.284C17.081 15.331 17.727 16.714 17.727 18.318C17.727 21.482 15.187 24 12 24C8.813 24 6.273 21.482 6.273 18.32C6.273 16.713 6.919 15.331 7.967 14.284C9.549 12.702 11.197 13.014 11.197 11.989C11.197 11.231 9.905 11.009 9.014 10.117C8.212 9.315 7.721 8.29 7.721 7.087C7.721 4.769 9.616 2.897 11.933 2.897C12.379 2.897 12.78 2.964 13.114 2.964C13.716 2.964 14.028 2.696 14.028 2.273C14.028 2.028 13.916 1.716 13.916 1.382C13.916 0.624 14.563 0 15.343 0S16.747 0.646 16.747 1.426C16.747 2.251 16.1 2.63 15.61 2.808C15.209 2.942 14.897 3.12 14.897 3.521C14.897 4.279 16.279 5.014 16.279 7.131ZM15.833 18.32C15.833 16.114 14.206 14.33 12 14.33C9.794 14.33 8.167 16.114 8.167 18.32C8.167 20.504 9.794 22.309 12 22.309C14.206 22.309 15.833 20.501 15.833 18.319ZM14.518 7.086C14.518 5.682 13.382 4.524 12 4.524S9.482 5.682 9.482 7.086S10.618 9.65 12 9.65S14.518 8.491 14.518 7.087Z"
        }
      ],
      source: "https://simpleicons.org/?q=greenhouse"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/guru.json
var guru_default = {
  slug: "guru",
  name: "Guru",
  publisher: "Guru",
  category: "research",
  tagline: {
    en: "Your company’s knowledge base",
    fr: "La base de connaissances de votre entreprise"
  },
  description: {
    en: "Lets your agents search your company’s Guru knowledge base and its connected sources, ask questions answered with citations, and create or update cards that your colleagues will read. They stay within the permissions of your Guru account.",
    fr: "Vos agents cherchent dans la base de connaissances Guru de votre entreprise et ses sources connectées, posent des questions aux réponses sourcées, et créent ou modifient des cartes que vos collègues liront. Ils restent dans les droits de votre compte Guru."
  },
  examples: {
    en: [
      "What is our policy on remote work?",
      "Turn these notes into a new card",
      "Update the card about the release process with this change"
    ],
    fr: [
      "Quelle est notre règle sur le télétravail ?",
      "Transforme ces notes en nouvelle carte",
      "Mets à jour la carte sur le processus de livraison avec ce changement"
    ]
  },
  mcp: {
    url: "https://mcp.api.getguru.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.getguru.com",
    privacy: "https://www.getguru.com/privacy",
    terms: "https://www.getguru.com/terms-of-service"
  },
  registry: {
    name: "com.getguru/mcp-server",
    proof: "domain"
  },
  icon: {
    monogram: "Gu",
    color: "#000000",
    logo: {
      viewBox: "11 9.8 30 30",
      paths: [
        { d: "M28.4458 34.4217C26.586 35.1225 24.557 35.2387 22.6295 34.755C18.0978 33.5208 14.8077 29.3617 14.8077 24.8324C14.784 23.4734 15.0361 22.1238 15.5487 20.8652C16.0613 19.6067 16.8237 18.4655 17.7898 17.5109C19.6498 15.6624 22.1506 14.6046 24.7706 14.5582H24.8661C29.6473 14.6106 32.6786 18.2267 32.7033 18.2606C32.9022 18.5061 33.1904 18.6624 33.5044 18.6951C33.8184 18.7278 34.1325 18.6342 34.3776 18.4349C34.6228 18.2357 34.7788 17.9471 34.8114 17.6326C34.8441 17.3181 34.7506 17.0035 34.5517 16.758C34.4007 16.5729 30.8148 12.2411 24.8938 12.1763C23.2442 12.1811 21.612 12.5128 20.091 13.1522C18.5701 13.7917 17.1905 14.7263 16.0319 15.9022C14.8732 17.0781 13.9584 18.4721 13.3401 20.0037C12.7218 21.5353 12.4123 23.1743 12.4294 24.8263C12.4294 30.4139 16.4589 35.5572 22.0134 37.0505C22.9682 37.3041 23.9522 37.4307 24.94 37.4269C26.4117 37.4224 27.8713 37.1603 29.2529 36.6525C32.9128 35.3134 36.4833 31.7899 36.3539 27.7049C35.5196 28.3067 34.6481 28.8549 33.7446 29.3463C33.0391 31.6048 30.8056 33.5609 28.4458 34.4217Z" },
        { d: "M37.4281 22.0118C36.6391 22.8293 35.7781 23.5738 34.8556 24.2364C33.2659 22.6937 30.7334 21.947 28.9003 21.947C27.4031 21.947 26.2539 22.3419 25.4899 23.1164C25.1921 23.4208 24.9592 23.7826 24.8051 24.1798C24.651 24.577 24.5789 25.0014 24.5934 25.4273C24.618 27.0471 25.7795 28.7996 28.9558 28.8706C30.7273 28.9138 32.4587 28.3399 33.9745 27.5624C34.7256 27.1786 35.4465 26.7382 36.131 26.2449C37.2264 25.4741 38.2448 24.5989 39.1718 23.6316C39.3863 23.3996 39.5 23.0918 39.4878 22.7759C39.4757 22.46 39.3387 22.1618 39.1071 21.947C38.8755 21.7322 38.5681 21.6184 38.2526 21.6305C37.9372 21.6427 37.6395 21.7798 37.425 22.0118H37.4281ZM29.0082 26.4887C28.0839 26.4671 26.9872 26.2604 26.9718 25.3903C26.961 25.2782 26.9745 25.1651 27.0111 25.0586C27.0478 24.9522 27.1069 24.8548 27.1843 24.7732C27.3538 24.6004 27.8005 24.3135 28.9003 24.3135C30.2583 24.3528 31.5766 24.7811 32.699 25.5476C31.5619 26.1534 30.296 26.4761 29.0082 26.4887Z" }
      ],
      source: "https://www.getguru.com/images/home/guru-glow.svg"
    }
  },
  palette: ["#178A49", "#56D886", "#000000"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (200)"
  }
};

// src/catalog/harmonic.json
var harmonic_default = {
  slug: "harmonic",
  name: "Harmonic",
  publisher: "Harmonic",
  category: "research",
  tagline: {
    en: "Data on startups, founders and investors",
    fr: "Données sur les startups, fondateurs et investisseurs"
  },
  description: {
    en: "Lets your agents search and enrich companies, people and investors in Harmonic, run your saved searches and see how your team is connected to them. They can also create and edit lists and custom fields; no tool deletes anything.",
    fr: "Vos agents cherchent et enrichissent entreprises, personnes et investisseurs dans Harmonic, lancent vos recherches enregistrées et voient les liens de votre équipe avec eux. Ils peuvent créer et modifier des listes et des champs ; aucun outil ne supprime."
  },
  examples: {
    en: [
      "Find seed-stage developer tool companies founded in Paris since 2024",
      "Who on my team knows someone at this company?",
      "Add these five companies to my watch list"
    ],
    fr: [
      "Trouve les entreprises d’outils pour développeurs en amorçage, créées à Paris depuis 2024",
      "Qui dans mon équipe connaît quelqu’un dans cette entreprise ?",
      "Ajoute ces cinq entreprises à ma liste de suivi"
    ]
  },
  mcp: {
    url: "https://mcp.api.harmonic.ai",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://harmonic.ai",
    privacy: "https://harmonic.ai/legal/privacy-policy",
    terms: "https://harmonic.ai/legal/terms-of-service"
  },
  registry: {
    proof: "publisher",
    evidence: "https://support.harmonic.ai/en/articles/12785899-harmonic-mcp-server-getting-started-guide"
  },
  icon: {
    monogram: "Ha",
    color: "#FFFFFF",
    logo: {
      viewBox: "-2 1.08 30.02 30.02",
      paths: [
        {
          d: "M6.49743 1.08252L12.9949 4.83381V12.3364L6.49743 16.0877L0 12.3364V4.83381L6.49743 1.08252Z",
          fill: "#FE5D45"
        },
        {
          d: "M6.49743 16.0874L12.9949 19.8387V27.3413L6.49743 31.0926L0 27.3413V19.8387L6.49743 16.0874Z",
          fill: "#FE5D45"
        },
        {
          d: "M19.5026 8.58496L26 12.3363V19.8388L19.5026 23.5901L13.0051 19.8388V12.3363L19.5026 8.58496Z",
          fill: "#FE5D45"
        }
      ],
      source: "https://cdn.prod.website-files.com/6107b1101d4d3e748743f234/65733288a23f07234a785058_Logo.svg"
    }
  },
  palette: [
    "#040508",
    "#FE5D45"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic client registration accepted (201) for the local redirect address"
  }
};

// src/catalog/helpscout.json
var helpscout_default = {
  slug: "helpscout",
  name: "Help Scout",
  publisher: "Help Scout",
  category: "marketing",
  tagline: {
    en: "Customer conversations and support reports",
    fr: "Conversations clients et rapports d’assistance"
  },
  description: {
    en: "Lets your agents search your Help Scout conversations and customers and pull reports. The server is read-only: it cannot create, send, edit or delete anything. Searching the Docs knowledge base also needs a Docs API key.",
    fr: "Vos agents cherchent dans les conversations et les clients Help Scout et tirent des rapports. Le serveur est en lecture seule : il ne crée, n’envoie, ne modifie ni ne supprime rien. La recherche dans la base Docs demande en plus une clé API Docs."
  },
  examples: {
    en: [
      "What are customers complaining about most this week?",
      "Find the last conversation with this customer and summarise it",
      "How long did we take to reply last month?"
    ],
    fr: [
      "De quoi les clients se plaignent-ils le plus cette semaine ?",
      "Retrouve la dernière conversation avec ce client et résume-la",
      "En combien de temps avons-nous répondu le mois dernier ?"
    ]
  },
  mcp: {
    url: "https://mcp.helpscout.net/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.helpscout.com",
    privacy: "https://www.helpscout.com/company/legal/privacy/",
    terms: "https://www.helpscout.com/company/legal/terms-of-service/"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.helpscout.com/article/1779-connect-your-ai-agent-with-help-scout-to-search-conversations-and-pull-reports"
  },
  icon: {
    monogram: "HS",
    color: "#304DDB",
    logo: {
      viewBox: "0 0 96 96",
      paths: [
        {
          d: "M45.73 25.659C52.747 18.573 52.747 7.085 45.73 0L13.262 32.786C6.246 39.872 6.246 51.359 13.262 58.445L45.73 25.659ZM13.334 95.743C6.317 88.658 6.317 77.17 13.334 70.084L82.737 0C89.754 7.085 89.754 18.573 82.737 25.659L13.334 95.743ZM50.266 96C43.25 88.915 43.25 77.427 50.266 70.341L82.734 37.555C89.751 44.641 89.751 56.128 82.734 63.214L50.266 96Z"
        }
      ],
      source: "https://www.helpscout.com/images/favicon/favicon.svg"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/hex.json
var hex_default = {
  slug: "hex",
  name: "Hex",
  publisher: "Hex Technologies",
  category: "data",
  tagline: {
    en: "Data notebooks, analyses and questions",
    fr: "Notebooks, analyses et questions de données"
  },
  description: {
    en: "Lets your agents search your Hex workspace, ask data questions in Threads and, with the Editor role, create projects and add, run, change or delete notebook cells. This address serves app.hex.tech: EU and single-tenant workspaces use their own.",
    fr: "Vos agents cherchent dans votre espace Hex, posent des questions de données dans des Threads et, avec le rôle Editor, créent des projets et ajoutent, lancent, modifient ou suppriment des cellules. Cette adresse sert app.hex.tech : les espaces UE ou dédiés ont la leur."
  },
  examples: {
    en: [
      "Ask Hex why signups dropped last week",
      "Find the projects about monthly revenue",
      "Add a SQL cell that counts orders by country"
    ],
    fr: [
      "Demande à Hex pourquoi les inscriptions ont baissé la semaine dernière",
      "Trouve les projets sur le revenu mensuel",
      "Ajoute une cellule SQL qui compte les commandes par pays"
    ]
  },
  mcp: {
    url: "https://app.hex.tech/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://hex.tech",
    privacy: "https://learn.hex.tech/docs/legal/privacy",
    terms: "https://learn.hex.tech/docs/legal/terms-and-conditions"
  },
  registry: {
    proof: "publisher",
    evidence: "https://learn.hex.tech/docs/api-integrations/mcp-server"
  },
  icon: {
    monogram: "Hx",
    color: "#01011B",
    logo: {
      viewBox: "20 12.25 240 240",
      paths: [
        {
          d: "M61.5382 86V118.184H52.3075V86H20V112.092V112.184V142.892V178.307H52.3075V132.154H61.5382V178.307H93.8456V86H61.5382ZM103.075 178.307H176.921V141.384H144.613V164.461H135.383V132.154H176.921V86H103.075V178.307ZM135.383 118.307V99.8461H144.613V118.307H135.383ZM227.693 118.307V86H260V109.077L246.154 125.23L260 141.384V178.307H227.693V132.03H218.462V178.307H186.154V141.384L200 125.23L186.154 109.077V86H218.462V118.307H227.693Z",
          fill: "#F5C0C0"
        }
      ],
      source: "https://hex.tech/favicon.svg"
    }
  },
  palette: [
    "#01011B",
    "#F5C0C0"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/higgsfield.json
var higgsfield_default = {
  slug: "higgsfield",
  name: "Higgsfield",
  publisher: "Higgsfield",
  category: "design",
  tagline: {
    en: "AI images, videos and ad creatives",
    fr: "Images, vidéos et créations publicitaires par IA"
  },
  description: {
    en: "Lets your agents create and edit images and videos with the models and ready-made workflows of Higgsfield: product shots, short scenes, ad variations, resized and translated versions. Generations spend the credits of your Higgsfield account.",
    fr: "Vos agents créent et retouchent des images et des vidéos avec les modèles et les scénarios prêts à l’emploi de Higgsfield : photos de produit, courtes scènes, variantes de publicités, versions recadrées ou traduites. Les générations consomment les crédits de votre compte."
  },
  examples: {
    en: [
      "Create a fashion editorial photo from this description",
      "Adapt this static ad to the 1:1, 4:5 and 9:16 formats",
      "Turn this take into a 15-second edit"
    ],
    fr: [
      "Crée une photo de mode à partir de cette description",
      "Adapte cette publicité aux formats 1:1, 4:5 et 9:16",
      "Fais de cette prise un montage de 15 secondes"
    ]
  },
  mcp: {
    url: "https://mcp.higgsfield.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://higgsfield.ai",
    privacy: "https://higgsfield.ai/privacy-policy",
    terms: "https://higgsfield.ai/terms-of-use-agreement"
  },
  registry: {
    proof: "publisher",
    evidence: "https://higgsfield.ai/mcp"
  },
  icon: {
    monogram: "Hf",
    color: "#D1FE17",
    logo: {
      viewBox: "0 0 20 20",
      paths: [
        {
          d: "M18.3498 9.83713L18.3339 9.65759C18.1831 7.93447 17.0963 4.69261 14.0816 4.69261C11.8445 4.69261 10.1545 6.97097 8.66311 8.97967C7.47302 10.5883 6.4419 11.9683 5.3073 11.9683C5.00574 11.9357 4.61708 11.7805 4.3792 11.4294C4.16497 11.1108 4.10948 10.7026 4.22046 10.2126C4.39489 9.43684 5.39463 8.7182 6.44963 7.95063C7.02864 7.54238 7.6238 7.10955 8.03634 6.69311C9.22643 5.5091 9.82932 4.65164 9.82932 3.2717C9.82932 1.89176 9.09157 1.20565 8.47276 0.911636C7.23514 0.323844 5.41851 0.666781 4.26026 1.69583C4.08583 1.85922 3.91117 2.01418 3.75243 2.16119C2.58622 3.23097 1.80094 3.95781 0 3.40232V5.63972C2.38791 6.72588 4.39512 4.65164 5.15675 3.69633C5.74372 3.06758 6.36253 2.70006 6.82283 2.70006H6.84671C7.05298 2.70825 7.22741 2.78995 7.35454 2.93696C7.56081 3.18204 7.64018 3.46786 7.60038 3.78622C7.51305 4.45594 6.83875 5.23967 5.60113 6.09713C4.14928 7.10159 1.7218 8.78374 1.53122 10.8987C1.3884 12.4177 2.15003 13.9365 3.34012 14.5243C6.11669 15.8798 7.80665 13.5444 9.5994 11.0783C10.9719 9.1756 12.273 7.37103 14.0818 7.37103C15.7081 7.37103 16.311 8.75916 16.311 9.63301V9.80459L16.1523 9.83713C12.2095 10.5558 10.0595 14.3611 10.0595 16.1167C10.0595 17.8724 11.5034 19.375 13.2804 19.375C15.359 19.375 17.9293 17.5458 18.3419 12.4013L18.3578 12.2136H20V9.83737H18.3498V9.83713ZM16.1998 12.4746C15.8826 15.5531 14.3513 16.9904 13.4232 16.9904C13.0027 16.9904 12.4158 16.631 12.4158 15.9615C12.4158 15.2104 13.5026 12.932 15.946 12.2543L16.2316 12.1808L16.1998 12.4748V12.4746Z"
        }
      ],
      source: "https://higgsfield.ai"
    }
  },
  palette: [
    "#131313",
    "#D1FE17"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted on 2026-12-26"
  }
};

// src/catalog/hindsight.json
var hindsight_default = {
  slug: "hindsight",
  name: "Hindsight",
  publisher: "Hindsight",
  category: "research",
  tagline: {
    en: "Long-term memory your agents can search",
    fr: "Une mémoire durable que vos agents interrogent"
  },
  description: {
    en: "Lets your agents store information in Hindsight memory banks, search it and get answers drawn from it. They can also update or delete memories, documents and models kept in your banks.",
    fr: "Vos agents rangent des informations dans les banques de mémoire Hindsight, les recherchent et en tirent des réponses. Ils peuvent aussi modifier ou supprimer les souvenirs, documents et modèles de vos banques."
  },
  examples: {
    en: [
      "Remember that this client prefers invoices on the first of the month",
      "What do you remember about our pricing discussions?"
    ],
    fr: [
      "Retiens que ce client préfère être facturé le premier du mois",
      "Que sais-tu de nos discussions sur les tarifs ?"
    ]
  },
  mcp: {
    url: "https://api.hindsight.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://hindsight.ai",
    privacy: "https://hindsight.ai/privacy",
    terms: "https://hindsight.ai/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.hindsight.ai/cloud/mcp/"
  },
  icon: {
    monogram: "Hi",
    color: "#FFFFFF",
    logo: {
      viewBox: "-0.36 -35.07 293.31 293.31",
      paths: [
        {
          d: "M19.97 81.13C17.57 82.15 16.14 84.61 16.44 87.12C16.71 89.44 18.43 91.39 20.75 92.01C25.28 92.11 28.49 89.12 28.55 86.65C28.6 84.01 25 80.56 19.97 81.13ZM21.46 83.84C20.9 83.84 20.44 83.39 20.44 82.84S20.9 81.82 21.46 81.82S22.48 82.28 22.48 82.84S22.02 83.84 21.46 83.84ZM57.61 17.85C55.02 18.2 53.06 20.28 52.92 22.65C52.75 25.4 55.03 28.01 58.1 28.16C62.61 28.46 65.79 25.24 65.71 22.74C65.64 20.22 62.17 17.16 57.61 17.85ZM55.67 21.65C55.11 21.65 54.67 21.2 54.67 20.63S55.12 19.63 55.67 19.63S56.69 20.07 56.69 20.63S56.25 21.65 55.67 21.65ZM27.83 183.94C25.34 184.93 23.87 187.45 24.25 189.95C24.58 192.14 26.28 193.94 28.52 194.46C32.22 194.59 35 191.97 35.13 189.47C35.29 186.67 32.09 183.41 27.83 183.94L27.83 183.94ZM29.66 186.68C29.1 186.68 28.66 186.23 28.66 185.66S29.11 184.66 29.66 184.66S30.68 185.11 30.68 185.66C30.68 186.24 30.23 186.68 29.66 186.68Z",
          fill: "#0075D6"
        },
        {
          d: "M261.99 114.68C263.18 112.5 267.28 111.1 270.19 110.77C284.08 109.18 292.95 97.44 290.67 83.01C288.54 69.47 275.91 61.38 262.34 64.85C249.98 68.01 244.29 76.58 244.8 91.25C245.15 100.99 238.55 111.62 229.73 114.01C226.74 114.8 221.64 114.31 220 112.34C214.84 106.14 210.86 98.94 206.29 91.92C217.6 81.57 226.23 69.64 230.19 54.92C231.52 49.95 233.18 47.13 238.87 45.58C251.47 42.13 257.78 28.04 253.47 15.55C249.48 4 235.23 -2.87 223.61 1.17C211.28 5.44 204.56 18.35 209.77 30.58C212.73 37.51 212.65 44.04 209.17 49.33C203.5 57.96 196.11 65.49 189.32 73.37C186.55 76.6 183.65 76.42 179.58 74.66C158.54 65.54 136.77 63.77 115.65 73.26C107.39 76.96 102.44 75.02 97.06 69.89C93.82 66.79 90.34 63.71 87.95 59.99C82.09 50.88 77.05 42.11 81.9 29.89S78.53 4.29 66.6 0.89C54.52 -2.56 40.98 4.75 37.5 16.59C33.7 29.43 40.49 41.78 53.85 45.42C58.09 46.56 59.6 48.65 60.51 52.75C63.32 65.45 69.57 76.35 79.06 85.36C81.28 87.49 83.3 89.84 85.34 92.02C81.11 98.33 76.49 103.65 73.68 109.8C70.12 117.59 65.08 116.57 59.6 113.5C49.75 107.94 45.28 99.6 46.08 87.87C46.97 74.46 37.05 64.38 23.93 63.99C11.15 63.61 0.36 73.75 0.01 86.49C-0.36 99.49 9.18 109.96 22.46 110.14C27.12 110.19 28.78 112.14 30.55 115.73C35.94 126.68 44.36 134.29 56.18 137.95C59.06 138.84 61.85 140.03 66.05 141.59C61.03 149.25 56.77 156.18 52.07 162.79C48.69 167.57 44.2 168.59 38.21 166.97C24.73 163.36 12.64 170.43 9.08 183.21C5.89 194.75 12.7 207.56 23.99 211.18C36.81 215.3 48.45 209.24 53.75 195.77C54.59 193.64 55.51 191.27 57.12 189.75C63.21 184 69.58 178.56 75.79 173.05C111.94 226.05 183.04 220.5 215.35 172.27C219.93 176.64 224.84 180.66 228.94 185.41C232.93 190.05 236.3 195.26 239.54 200.49C246.12 211.11 258.56 215.27 269.89 210.33C280.2 205.83 285.73 193.34 282.27 182.38C278.81 171.35 266 162.85 254.68 166.33C245.45 169.17 240.55 165.5 236.1 159.08C232.22 153.49 228.92 147.51 225.12 141.31C227.33 140.52 228.52 139.99 229.78 139.67C244.15 136.01 254.81 127.82 261.99 114.68L261.99 114.68ZM267.84 74.33C275.4 74.3 280.71 79.13 280.86 86.2C281.03 93.72 276.33 99.04 269.24 99.37C261.61 99.72 256.02 94.6 255.84 87.13C255.7 80.21 261.18 74.35 267.84 74.33ZM231.27 10.7C238.47 10.51 244.3 15.77 244.49 22.6C244.68 29.8 238.91 36.17 232.02 36.38C225.27 36.59 218.91 30.31 218.73 23.25C218.58 16.33 224.01 10.88 231.27 10.7ZM59.38 35.48C52.4 35.4 46.75 29.81 46.71 22.96C46.66 16.14 52.4 10.58 59.49 10.55C66.83 10.53 72.11 15.81 71.92 22.98C71.71 30.33 66.46 35.56 59.38 35.48ZM22.84 99.11C15.24 99.27 9.97 94.45 9.89 87.26C9.81 80.3 16.02 74.02 22.98 74.04C29.4 74.06 34.96 79.71 35.04 86.28C35.11 93.4 29.83 98.96 22.84 99.11ZM31.58 201.51C24.13 201.84 18.9 197 18.72 189.59C18.55 182.22 23.63 176.86 30.8 176.88C37.43 176.91 42.88 182.27 43.04 188.88C43.2 195.81 38.3 201.21 31.58 201.51ZM194.6 144.46C182.84 161.42 165.76 168.33 146.93 169.31C125.91 168.36 109.44 161.01 97.08 145.03C93.55 140.49 93.58 137.13 97.16 132.65C122.81 100.42 172.15 101.76 195.11 135.72C196.44 137.69 196.06 142.35 194.6 144.46L194.6 144.46ZM260.05 176.77C267.09 176.72 272.73 182.25 272.73 189.23S267.1 201.88 260.06 201.72C253.02 201.56 247.73 195.94 247.87 188.78C248.02 181.95 253.2 176.83 260.05 176.77L260.05 176.77ZM159.11 156.48C151.4 162.69 139.77 162.61 132.02 156.29C123.79 149.57 121.82 137.84 127.36 128.43C132.72 119.34 142.7 115.35 153.23 118.94C147.22 124.03 145.16 129.36 150.85 134.85C155.9 139.73 160.43 136.92 164.31 132.5C168.52 140.36 166.17 150.8 159.11 156.48L159.11 156.48Z",
          fill: "#0081BE"
        },
        {
          d: "M232.43 17.63C228.36 17.38 225.37 20.76 225.68 23.81C225.97 26.65 229.18 29.28 232.91 28.66C235.47 28.14 237.36 26.04 237.55 23.65C237.77 20.81 235.58 18.06 232.43 17.63ZM234.31 21.51C233.75 21.51 233.31 21.05 233.31 20.49S233.75 19.47 234.31 19.47S235.33 19.93 235.33 20.49S234.88 21.51 234.31 21.51ZM270.49 81.71C265.98 81.15 262.66 84.36 262.7 86.94C262.73 89.42 265.89 92.39 270.18 92.03C272.33 91.33 273.84 89.39 273.98 87.17C274.13 84.81 272.72 82.6 270.49 81.71ZM272.35 87.38C271.79 87.38 271.33 86.93 271.33 86.36S271.79 85.36 272.35 85.36S273.37 85.81 273.37 86.36S272.91 87.38 272.35 87.38ZM261.13 184.29C257.89 183.78 255.17 186.21 255.08 188.74C254.98 191.31 257.65 193.97 260.99 193.57C263.45 193.51 265.46 191.5 265.52 189.06C265.6 186.57 263.64 184.44 261.13 184.29L261.13 184.29ZM263.42 188.39C262.85 188.39 262.4 187.94 262.4 187.39S262.84 186.37 263.42 186.37S264.42 186.82 264.42 187.39S263.98 188.39 263.42 188.39Z",
          fill: "#008F9C"
        }
      ],
      source: "https://hindsight.ai/hindsight-logo-horizontal.svg"
    }
  },
  palette: [
    "#0074D9",
    "#009296",
    "#FFFFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/honcho.json
var honcho_default = {
  slug: "honcho",
  name: "Honcho",
  publisher: "Plastic Labs",
  category: "research",
  tagline: {
    en: "Memory about people, kept across conversations",
    fr: "Une mémoire des personnes, d’une conversation à l’autre"
  },
  description: {
    en: "Lets your agents ask what Honcho knows about you or your users, search past messages and record conversations so that they are remembered. Recording writes to your Honcho workspace.",
    fr: "Vos agents demandent à Honcho ce qu’il sait de vous ou de vos utilisateurs, cherchent dans les messages passés et enregistrent des conversations pour qu’elles soient retenues. L’enregistrement écrit dans votre espace Honcho."
  },
  examples: {
    en: [
      "What does Honcho know about how I like to work?",
      "Search past conversations for the release plan",
      "Remember this conversation for next time"
    ],
    fr: [
      "Que sait Honcho de ma façon de travailler ?",
      "Cherche le plan de livraison dans les conversations passées",
      "Retiens cette conversation pour la prochaine fois"
    ]
  },
  mcp: {
    url: "https://mcp.honcho.dev",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://honcho.dev",
    privacy: "https://app.honcho.dev/privacy",
    terms: "https://app.honcho.dev/tos"
  },
  registry: {
    name: "io.github.plastic-labs/honcho",
    proof: "documented",
    evidence: "https://honcho.dev/docs/v3/guides/integrations/mcp.md"
  },
  icon: {
    monogram: "Ho",
    color: "#B7D7F1",
    logo: {
      viewBox: "23 24.77 95.92 95.92",
      paths: [
        {
          d: "M66.57 34.41L83.09 34.41L83.09 41.3L66.57 41.3ZM83.09 41.3L93.75 41.3L93.75 48.1L83.09 48.1ZM93.75 48.1L100.46 48.1L100.46 54.81L93.75 54.81ZM100.46 54.81L107.34 54.81L107.34 64.58L100.46 64.58ZM107.34 64.57L114.13 64.57L114.13 80.95L107.34 80.95ZM100.47 80.96L107.34 80.96L107.34 90.73L100.47 90.73ZM93.75 90.72L100.47 90.72L100.47 97.52L93.75 97.52ZM83.09 97.52L93.75 97.52L93.75 104.37L83.09 104.37ZM63.64 104.37L83.09 104.37L83.09 111.06L63.64 111.06ZM52.98 97.52L63.64 97.52L63.64 104.37L52.98 104.37ZM46.19 90.72L52.98 90.72L52.98 97.52L46.19 97.52ZM39.32 80.96L46.19 80.96L46.19 90.73L39.32 90.73ZM39.32 61.58L46.11 61.58L46.11 68.37L39.32 68.37ZM46.19 41.3L66.57 41.3L66.57 48.1L46.19 48.1ZM66.59 48.1L73.3 48.1L73.3 54.81L66.59 54.81ZM59.78 64.57L66.59 64.57L66.59 71.28L59.78 71.28ZM80.08 64.57L86.89 64.57L86.89 71.28L80.08 71.28ZM59.78 84.88L86.96 84.88L86.96 90.72L59.78 90.72ZM32.67 68.38L32.67 54.81L27.8 54.81L27.8 75.21L32.67 75.21L32.67 80.96L39.32 80.96L39.32 68.38L32.67 68.38ZM46.12 61.58L66.59 61.58L66.59 54.81L46.19 54.81L46.19 48.1L32.67 48.1L32.67 54.81L46.12 54.81L46.12 61.58Z",
          fill: "#000000"
        }
      ],
      source: "https://honcho.dev/Honcho_Pixel-05.svg"
    }
  },
  palette: [
    "#B7D7F1",
    "#FFFFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/hospitable.json
var hospitable_default = {
  slug: "hospitable",
  name: "Hospitable",
  publisher: "Hospitable",
  category: "productivity",
  tagline: {
    en: "Short-term rentals: bookings, guests, payouts",
    fr: "Locations courte durée : réservations, voyageurs, revenus"
  },
  description: {
    en: "Lets your agents read your Hospitable properties, reservations, calendars, transactions, owner statements and tasks, and send messages to guests from your account. Not included in the Essentials plan.",
    fr: "Vos agents lisent les logements, réservations, calendriers, transactions, relevés propriétaires et tâches Hospitable, et envoient des messages aux voyageurs depuis votre compte. Non inclus dans l’offre Essentials."
  },
  examples: {
    en: [
      "Which guests arrive this week?",
      "Send the check-in instructions to tomorrow’s guest",
      "What did the beach flat earn last month?"
    ],
    fr: [
      "Quels voyageurs arrivent cette semaine ?",
      "Envoie les consignes d’arrivée au voyageur de demain",
      "Combien a rapporté l’appartement de la plage le mois dernier ?"
    ]
  },
  mcp: {
    url: "https://mcp.hospitable.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://hospitable.com",
    privacy: "https://hospitable.com/legal/privacy-policy",
    terms: "https://hospitable.com/legal/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://help.hospitable.com/en/articles/14424057-connect-an-ai-agent-to-hospitable-using-mcp"
  },
  icon: {
    monogram: "Ho",
    color: "#E1295A",
    image: {
      type: "webp",
      data: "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",
      source: "https://framerusercontent.com/images/JXdZWJdlR7H6AvJLRxqTcU8Qqo.png"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (200)"
  }
};

// src/catalog/hostinger.json
var hostinger_default = {
  slug: "hostinger",
  name: "Hostinger",
  publisher: "Hostinger",
  category: "code",
  tagline: {
    en: "Websites, VPS, domains and DNS",
    fr: "Sites web, VPS, domaines et DNS"
  },
  description: {
    en: "Lets your agents manage your Hostinger account: websites, VPS, domains and DNS, email marketing and subscriptions. They can change or delete sites and records, send campaigns and prepare orders that you then pay.",
    fr: "Vos agents gèrent votre compte Hostinger : sites web, VPS, domaines et DNS, e-mail marketing et abonnements. Ils peuvent modifier ou supprimer sites et enregistrements, envoyer des campagnes et préparer des commandes que vous réglez."
  },
  examples: {
    en: [
      "What is the status of my VPS?",
      "Show the DNS records of my domain",
      "Is this domain name available?"
    ],
    fr: [
      "Quel est l’état de mon VPS ?",
      "Montre les enregistrements DNS de mon domaine",
      "Ce nom de domaine est-il disponible ?"
    ]
  },
  mcp: {
    url: "https://mcp.hostinger.com",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.hostinger.com",
    privacy: "https://www.hostinger.com/legal/privacy-policy",
    terms: "https://www.hostinger.com/legal/universal-terms-of-service-agreement"
  },
  registry: {
    name: "io.github.hostinger/hostinger-api-mcp",
    proof: "documented",
    evidence: "https://www.hostinger.com/support/11079316-hostinger-api-mcp-server/"
  },
  icon: {
    monogram: "Ho",
    color: "#673DE6",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M16.415 0v7.16l5.785 3.384V2.949L16.415 0ZM1.8 0v11.237h18.815L14.89 8.09l-7.457-.003V3.024L1.8 0Zm14.615 20.894v-5.019l-7.514-.005c.007.033-5.82-3.197-5.82-3.197l19.119.091V24l-5.785-3.106ZM1.8 13.551v7.343l5.633 2.949v-6.988L1.8 13.551Z"
        }
      ],
      source: "https://simpleicons.org/?q=hostinger"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; one dynamic client registration as TIMON accepted (200)"
  }
};

// src/catalog/huggingface.json
var huggingface_default = {
  slug: "huggingface",
  name: "Hugging Face",
  publisher: "Hugging Face",
  category: "data",
  tagline: {
    en: "Models, datasets and Spaces",
    fr: "Modèles, datasets et Spaces"
  },
  description: {
    en: "Lets your agents search the models, datasets, papers and Spaces of the Hugging Face Hub, and use the Spaces your account enables as tools.",
    fr: "Vos agents cherchent les modèles, datasets, articles et Spaces du Hub Hugging Face, et utilisent comme outils les Spaces activés sur votre compte."
  },
  examples: {
    en: [
      "Find a small open model for French text classification",
      "Which datasets exist for invoice extraction?",
      "Summarise the paper behind this model"
    ],
    fr: [
      "Trouve un petit modèle ouvert pour classer du texte en français",
      "Quels datasets existent pour l’extraction de factures ?",
      "Résume l’article derrière ce modèle"
    ]
  },
  mcp: {
    url: "https://huggingface.co/mcp?login",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://huggingface.co",
    privacy: "https://huggingface.co/privacy",
    terms: "https://huggingface.co/terms-of-service"
  },
  registry: {
    name: "co.huggingface/hf-mcp-server",
    proof: "domain"
  },
  icon: {
    monogram: "HF",
    color: "#FFD21E",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M12.025 1.13c-5.77 0-10.449 4.647-10.449 10.378 0 1.112.178 2.181.503 3.185.064-.222.203-.444.416-.577a.96.96 0 0 1 .524-.15c.293 0 .584.124.84.284.278.173.48.408.71.694.226.282.458.611.684.951v-.014c.017-.324.106-.622.264-.874s.403-.487.762-.543c.3-.047.596.06.787.203s.31.313.4.467c.15.257.212.468.233.542.01.026.653 1.552 1.657 2.54.616.605 1.01 1.223 1.082 1.912.055.537-.096 1.059-.38 1.572.637.121 1.294.187 1.967.187.657 0 1.298-.063 1.921-.178-.287-.517-.44-1.041-.384-1.581.07-.69.465-1.307 1.081-1.913 1.004-.987 1.647-2.513 1.657-2.539.021-.074.083-.285.233-.542.09-.154.208-.323.4-.467a1.08 1.08 0 0 1 .787-.203c.359.056.604.29.762.543s.247.55.265.874v.015c.225-.34.457-.67.683-.952.23-.286.432-.52.71-.694.257-.16.547-.284.84-.285a.97.97 0 0 1 .524.151c.228.143.373.388.43.625l.006.04a10.3 10.3 0 0 0 .534-3.273c0-5.731-4.678-10.378-10.449-10.378M8.327 6.583a1.5 1.5 0 0 1 .713.174 1.487 1.487 0 0 1 .617 2.013c-.183.343-.762-.214-1.102-.094-.38.134-.532.914-.917.71a1.487 1.487 0 0 1 .69-2.803m7.486 0a1.487 1.487 0 0 1 .689 2.803c-.385.204-.536-.576-.916-.71-.34-.12-.92.437-1.103.094a1.487 1.487 0 0 1 .617-2.013 1.5 1.5 0 0 1 .713-.174m-10.68 1.55a.96.96 0 1 1 0 1.921.96.96 0 0 1 0-1.92m13.838 0a.96.96 0 1 1 0 1.92.96.96 0 0 1 0-1.92M8.489 11.458c.588.01 1.965 1.157 3.572 1.164 1.607-.007 2.984-1.155 3.572-1.164.196-.003.305.12.305.454 0 .886-.424 2.328-1.563 3.202-.22-.756-1.396-1.366-1.63-1.32q-.011.001-.02.006l-.044.026-.01.008-.03.024q-.018.017-.035.036l-.032.04a1 1 0 0 0-.058.09l-.014.025q-.049.088-.11.19a1 1 0 0 1-.083.116 1.2 1.2 0 0 1-.173.18q-.035.029-.075.058a1.3 1.3 0 0 1-.251-.243 1 1 0 0 1-.076-.107c-.124-.193-.177-.363-.337-.444-.034-.016-.104-.008-.2.022q-.094.03-.216.087-.06.028-.125.063l-.13.074q-.067.04-.136.086a3 3 0 0 0-.135.096 3 3 0 0 0-.26.219 2 2 0 0 0-.12.121 2 2 0 0 0-.106.128l-.002.002a2 2 0 0 0-.09.132l-.001.001a1.2 1.2 0 0 0-.105.212q-.013.036-.024.073c-1.139-.875-1.563-2.317-1.563-3.203 0-.334.109-.457.305-.454m.836 10.354c.824-1.19.766-2.082-.365-3.194-1.13-1.112-1.789-2.738-1.789-2.738s-.246-.945-.806-.858-.97 1.499.202 2.362c1.173.864-.233 1.45-.685.64-.45-.812-1.683-2.896-2.322-3.295s-1.089-.175-.938.647 2.822 2.813 2.562 3.244-1.176-.506-1.176-.506-2.866-2.567-3.49-1.898.473 1.23 2.037 2.16c1.564.932 1.686 1.178 1.464 1.53s-3.675-2.511-4-1.297c-.323 1.214 3.524 1.567 3.287 2.405-.238.839-2.71-1.587-3.216-.642-.506.946 3.49 2.056 3.522 2.064 1.29.33 4.568 1.028 5.713-.624m5.349 0c-.824-1.19-.766-2.082.365-3.194 1.13-1.112 1.789-2.738 1.789-2.738s.246-.945.806-.858.97 1.499-.202 2.362c-1.173.864.233 1.45.685.64.451-.812 1.683-2.896 2.322-3.295s1.089-.175.938.647-2.822 2.813-2.562 3.244 1.176-.506 1.176-.506 2.866-2.567 3.49-1.898-.473 1.23-2.037 2.16c-1.564.932-1.686 1.178-1.464 1.53s3.675-2.511 4-1.297c.323 1.214-3.524 1.567-3.287 2.405.238.839 2.71-1.587 3.216-.642.506.946-3.49 2.056-3.522 2.064-1.29.33-4.568 1.028-5.713-.624"
        }
      ],
      source: "https://simpleicons.org/?q=huggingface"
    }
  },
  reviewed: {
    on: "2026-11-04",
    probe: "oauth: 401 then metadata and dynamic client registration accepted"
  }
};

// src/catalog/incidentio.json
var incidentio_default = {
  slug: "incidentio",
  name: "incident.io",
  publisher: "incident.io",
  category: "code",
  tagline: {
    en: "Incidents, alerts and on-call",
    fr: "Incidents, alertes et astreintes"
  },
  description: {
    en: "Lets your agents search incidents and alerts, see who is on call and analyse workload. They can also create and update incidents, and page people, so check what you ask before approving.",
    fr: "Vos agents cherchent incidents et alertes, voient qui est d’astreinte et analysent la charge. Ils peuvent aussi créer et mettre à jour des incidents et appeler des personnes : vérifiez la demande avant d’approuver."
  },
  examples: {
    en: [
      "Who is on call for the platform team?",
      "Which alerts caused the most noise this month?",
      "Summarise the incidents of last week"
    ],
    fr: [
      "Qui est d’astreinte pour l’équipe plateforme ?",
      "Quelles alertes ont fait le plus de bruit ce mois-ci ?",
      "Résume les incidents de la semaine dernière"
    ]
  },
  mcp: {
    url: "https://mcp.incident.io/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://incident.io",
    privacy: "https://incident.io/legal/privacy",
    terms: "https://incident.io/legal/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.incident.io/ai/remote-mcp"
  },
  icon: {
    monogram: "In",
    color: "#F25533",
    logo: {
      viewBox: "-17.5 0 163 163",
      paths: [
        {
          d: "M48.734 139.642V163C20.759 156.323 0 131.711 0 102.372C0 85.456 7.158 72.035 18.105 58.870C27.183 47.953 49.599 19.043 56.654 3.090C58.367 -0.783 62.735 -0.634 64.618 1.447C70.643 8.104 78.069 22.643 80.498 39.135C80.993 42.495 81.197 45.239 81.359 47.418C81.706 52.095 81.860 54.175 84.285 54.175C88.096 54.175 90.588 48.398 91.136 42.434C91.487 38.614 95.277 37.335 97.891 38.614C110.463 44.764 123.292 74.043 126.393 88.410C127.366 92.916 128 97.572 128 102.372C128 131.646 107.335 156.214 79.454 162.955V139.642H48.734ZM64.000 130.333C73.832 130.333 81.802 122.789 81.802 113.483C81.802 98.641 70.858 88.034 65.405 84.811C65.036 84.593 64.852 84.484 64.351 84.497C63.984 84.507 63.443 84.737 63.181 84.993C62.823 85.344 62.728 85.743 62.539 86.541C61.572 90.606 58.529 93.505 55.327 96.556C50.914 100.76 46.199 105.252 46.199 113.483C46.199 122.789 54.169 130.333 64.000 130.333Z"
        }
      ],
      source: "https://incident.io/brand/resources/incidentio-brand-svgs.zip"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; one dynamic client registration as TIMON accepted (201)"
  }
};

// src/catalog/instantly.json
var instantly_default = {
  slug: "instantly",
  name: "Instantly",
  publisher: "Instantly",
  category: "marketing",
  tagline: {
    en: "Cold email campaigns, leads and inboxes",
    fr: "Campagnes de prospection, prospects et boîtes d’envoi"
  },
  description: {
    en: "Lets your agents manage Instantly email accounts, campaigns, leads and analytics. They can start campaigns, send, reply to and forward emails from your accounts, and delete data.",
    fr: "Vos agents gèrent les comptes d’envoi, campagnes, prospects et statistiques Instantly. Ils peuvent lancer des campagnes, envoyer, répondre et transférer des e-mails depuis vos comptes, et supprimer des données."
  },
  examples: {
    en: [
      "How did my campaigns perform this week?",
      "Add these leads to the autumn campaign",
      "Draft a reply to the interested leads in my inbox"
    ],
    fr: [
      "Quels résultats ont donnés mes campagnes cette semaine ?",
      "Ajoute ces prospects à la campagne d’automne",
      "Prépare une réponse aux prospects intéressés de ma boîte"
    ]
  },
  mcp: {
    url: "https://mcp.instantly.ai",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://instantly.ai",
    privacy: "https://instantly.ai/privacy",
    terms: "https://instantly.ai/terms"
  },
  registry: {
    name: "ai.instantly/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "In",
    color: "#0081FF",
    image: {
      type: "webp",
      data: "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",
      source: "https://cdn.prod.website-files.com/63860c8c65e7bef4a1eeebeb/63f62e4d1df86f1bf7f133d5_cleaned_rounded.png"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/intercom.json
var intercom_default = {
  slug: "intercom",
  name: "Intercom",
  publisher: "Intercom",
  category: "marketing",
  tagline: {
    en: "Support conversations, contacts and help articles",
    fr: "Conversations, contacts et articles d’aide"
  },
  description: {
    en: "Lets your agents search conversations, contacts and companies, create and update Help Center articles, add internal notes and update conversations. This connector serves US-hosted workspaces only.",
    fr: "Vos agents cherchent les conversations, contacts et entreprises, créent et modifient des articles du centre d’aide, ajoutent des notes internes et mettent à jour les conversations. Ce connecteur ne sert que les espaces hébergés aux États-Unis."
  },
  examples: {
    en: [
      "Which open conversations mention billing?",
      "Write a help article from this support answer",
      "Add an internal note on the conversation with this contact"
    ],
    fr: [
      "Quelles conversations ouvertes parlent de facturation ?",
      "Rédige un article d’aide à partir de cette réponse",
      "Ajoute une note interne sur la conversation avec ce contact"
    ]
  },
  mcp: {
    url: "https://mcp.intercom.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.intercom.com",
    privacy: "https://www.intercom.com/legal/privacy",
    terms: "https://www.intercom.com/legal/terms-and-policies"
  },
  registry: {
    proof: "publisher",
    evidence: "https://developers.intercom.com/docs/guides/mcp.md"
  },
  icon: {
    monogram: "In",
    color: "#000000",
    logo: {
      viewBox: "0.88 0.88 22.24 22.24",
      paths: [
        {
          d: "M15.199 4.399C15.199 3.959 15.559 3.599 16.001 3.599C16.441 3.599 16.801 3.959 16.801 4.399L16.801 15.087C16.801 15.529 16.441 15.888 16.001 15.888C15.558 15.888 15.199 15.529 15.199 15.087L15.199 4.399ZM11.2 3.994C11.2 3.554 11.557 3.195 12 3.195S12.8 3.554 12.8 3.994L12.8 15.596C12.8 16.036 12.443 16.396 12 16.396S11.2 16.036 11.2 15.596L11.2 3.994ZM7.2 4.399C7.2 3.959 7.559 3.599 7.999 3.599C8.442 3.599 8.801 3.959 8.801 4.399L8.801 15.087C8.801 15.529 8.441 15.888 7.999 15.888C7.559 15.888 7.2 15.529 7.2 15.087L7.2 4.399ZM3.199 6C3.199 5.558 3.559 5.2 4.001 5.2C4.441 5.2 4.8 5.558 4.8 6L4.8 13.195C4.8 13.636 4.441 13.995 4.001 13.995C3.558 13.995 3.199 13.635 3.199 13.195L3.199 6ZM20.52 18.202C20.397 18.307 17.434 20.795 12 20.795C6.567 20.795 3.603 18.309 3.479 18.202C3.144 17.914 3.104 17.41 3.393 17.074C3.678 16.74 4.183 16.699 4.518 16.984C4.565 17.025 7.211 19.195 11.999 19.195C16.847 19.195 19.455 17.009 19.478 16.988C19.812 16.699 20.317 16.738 20.606 17.074C20.895 17.41 20.856 17.914 20.52 18.202ZM20.801 13.195C20.801 13.636 20.441 13.995 20 13.995C19.559 13.995 19.199 13.635 19.199 13.195L19.199 6C19.199 5.558 19.56 5.2 20 5.2C20.441 5.2 20.801 5.557 20.801 6L20.801 13.195Z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://simpleicons.org/?q=intercom"
    }
  },
  palette: [
    "#000000",
    "#6AFDEF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/invideo.json
var invideo_default = {
  slug: "invideo",
  name: "invideo",
  publisher: "invideo",
  category: "design",
  tagline: {
    en: "Video editing on a real timeline",
    fr: "Montage vidéo sur une vraie timeline"
  },
  description: {
    en: "Lets your agents edit a video in the invideo editor while you watch: cuts, titles, captions, colour, audio, and generated images, clips and sound. They export a video or a project for other editing software. Generations may spend your invideo credits.",
    fr: "Vos agents montent une vidéo dans l’éditeur invideo sous vos yeux : coupes, titres, sous-titres, couleur, son, et images, plans et audio générés. Ils exportent une vidéo ou un projet pour un autre logiciel de montage. Les générations peuvent consommer vos crédits invideo."
  },
  examples: {
    en: [
      "Cut a 30-second teaser from the footage I give you",
      "Add word-by-word captions to this talking-head video",
      "Rebuild this cut as a 9:16 vertical and export it"
    ],
    fr: [
      "Monte un teaser de 30 secondes avec les images que je te donne",
      "Ajoute des sous-titres mot à mot à cette vidéo face caméra",
      "Refais ce montage en vertical 9:16 et exporte-le"
    ]
  },
  mcp: {
    url: "https://mcp.invideo.io/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://invideo.io",
    privacy: "https://invideo.io/privacy-policy/",
    terms: "https://invideo.io/terms-of-service/"
  },
  registry: {
    name: "io.invideo.mcp/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "iv",
    color: "#FEE32D",
    logo: {
      viewBox: "0 0 100.01 100.01",
      paths: [
        {
          d: "M21.5229 57.5355C19.2724 59.1291 16.5088 60.0802 13.5239 60.0802C5.9757 60.0802 0 53.998 0 46.8242C0 39.4944 5.9757 33.5682 13.5239 33.5682C14.4522 33.5682 15.3591 33.6578 16.2358 33.8286C18.3579 34.2422 20.8252 32.9394 21.2179 30.8304C24.4871 13.2711 40.0236 0 59.0816 0C80.5688 0 98.0272 16.8699 98.0272 37.7352C98.0272 54.7314 85.9342 69.575 69.4902 74.0762C68.0469 74.4713 67.0686 75.8252 67.0686 77.31C67.0686 89.5893 56.5709 100 43.6508 100C30.7306 100 20.5021 89.5893 20.5021 77.31C20.5021 71.419 22.7572 66.0577 26.4871 62.0274C27.4439 60.9935 27.6136 59.4277 26.8344 58.2564C25.7279 56.5929 23.1583 56.3775 21.5229 57.5355ZM75.6902 88.1536C75.6902 81.6039 81.03 76.3084 87.7749 76.3084C94.5198 76.3084 100 81.6039 100 88.1536C100 94.5639 94.5198 99.9988 87.7749 99.9988C81.03 99.9988 75.6902 94.5639 75.6902 88.1536ZM51.5 31.25a8.75 8.75 0 1 0 17.5 0a8.75 8.75 0 1 0 -17.5 0ZM74 31.25a8.75 8.75 0 1 0 17.5 0a8.75 8.75 0 1 0 -17.5 0Z"
        }
      ],
      source: "https://invideo.io/mcp/"
    }
  },
  palette: [
    "#141414",
    "#FEE32D"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted on 2026-12-26"
  }
};

// src/catalog/kajabi.json
var kajabi_default = {
  slug: "kajabi",
  name: "Kajabi",
  publisher: "Kajabi",
  category: "marketing",
  tagline: {
    en: "Courses, offers, contacts and email drafts",
    fr: "Formations, offres, contacts et brouillons d’e-mails"
  },
  description: {
    en: "Lets your agents read your Kajabi site, courses, offers, products and contacts, and draft pages, posts, courses and emails. Some content is published at once, and a direct message can be sent to a community member.",
    fr: "Vos agents lisent le site, les formations, offres, produits et contacts Kajabi, et préparent pages, articles, cours et e-mails. Certains contenus sont publiés aussitôt, et un message direct peut être envoyé à un membre de la communauté."
  },
  examples: {
    en: [
      "Which offers do I currently sell?",
      "Draft an email announcing my new course",
      "Outline a new course from these notes"
    ],
    fr: [
      "Quelles offres sont en vente en ce moment ?",
      "Rédige un brouillon d’e-mail pour annoncer ma nouvelle formation",
      "Construis le plan d’une formation à partir de ces notes"
    ]
  },
  mcp: {
    url: "https://mcp.kajabi.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.kajabi.com",
    privacy: "https://www.kajabi.com/policies/privacy",
    terms: "https://www.kajabi.com/policies/terms"
  },
  registry: {
    name: "com.kajabi/kajabi",
    proof: "domain"
  },
  icon: {
    monogram: "Ka",
    color: "#0A0A0A",
    logo: {
      viewBox: "7.2 7.2 33.6 33.6",
      paths: [
        {
          d: "M23.999 24.001L37.44 37.44L10.56 37.44L23.999 24.001Z",
          fill: "#747474"
        },
        {
          d: "M10.56 10.565L37.44 10.56L23.999 24.002L10.56 10.565Z",
          fill: "#F3F3F3"
        },
        {
          d: "M24.001 23.999L10.56 37.44L10.56 10.56L24.001 23.999Z",
          fill: "#D1D1D1"
        }
      ],
      source: "https://www.kajabi.com"
    }
  },
  palette: [
    "#0A0A0A",
    "#747474",
    "#F3F3F3"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/kit.json
var kit_default = {
  slug: "kit",
  name: "Kit",
  publisher: "Kit",
  category: "marketing",
  tagline: {
    en: "Creator newsletters: subscribers and drafts",
    fr: "Newsletters de créateurs : abonnés et brouillons"
  },
  description: {
    en: "Lets your agents read your Kit subscribers, sequences, broadcasts and tags, add, update and tag subscribers, and draft broadcasts. Sending and scheduling stay in your hands: the server cannot do either.",
    fr: "Vos agents lisent les abonnés, séquences, envois et étiquettes Kit, ajoutent, modifient et étiquettent des abonnés et préparent des brouillons. L’envoi et la programmation restent entre vos mains : le serveur ne les fait pas."
  },
  examples: {
    en: [
      "How many subscribers joined this month?",
      "Draft this week’s newsletter for my engaged readers",
      "Tag everyone who signed up through the webinar"
    ],
    fr: [
      "Combien d’abonnés sont arrivés ce mois-ci ?",
      "Prépare la newsletter de la semaine pour mes lecteurs actifs",
      "Étiquette toutes les personnes inscrites via le webinaire"
    ]
  },
  mcp: {
    url: "https://app.kit.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://kit.com",
    privacy: "https://kit.com/privacy",
    terms: "https://kit.com/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://developers.kit.com/mcp/kit-mcp"
  },
  icon: {
    monogram: "Ki",
    color: "#44B1FF",
    logo: {
      viewBox: "-19.15 -14.91 212.76 212.76",
      paths: [
        {
          d: "M109.562 75.142C158.772 84.677 174.05 130.239 174.465 176.072C174.465 177.102 173.634 177.95 172.605 177.95L110.646 177.95C109.616 177.95 108.786 177.12 108.786 176.108C108.605 140.551 102.844 109.183 67.612 107.828C66.564 107.792 65.679 108.623 65.679 109.688L65.679 176.108C65.679 177.138 64.849 177.968 63.819 177.968L1.86 177.968A1.857 1.857 0 0 1 0 176.108L0 6.826C0 5.797 0.831 4.966 1.86 4.966L63.837 4.966C64.867 4.966 65.698 5.797 65.698 6.826L65.698 70.23C65.698 71.169 66.456 71.928 67.395 71.928C68.135 71.928 68.804 71.44 69.02 70.736C84.966 18.438 114.781 5.291 163.196 4.984C164.226 4.984 165.056 5.815 165.056 6.844L165.056 70.086C165.056 71.115 164.226 71.946 163.196 71.946L109.869 71.946C108.966 71.946 108.244 72.668 108.244 73.571C108.244 74.33 108.804 74.998 109.562 75.142Z",
          fill: "#1E1E1E"
        }
      ],
      source: "https://kit.com"
    }
  },
  palette: [
    "#44B1FF",
    "#FFFFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/klaviyo.json
var klaviyo_default = {
  slug: "klaviyo",
  name: "Klaviyo",
  publisher: "Klaviyo",
  category: "marketing",
  tagline: {
    en: "Email and SMS marketing, profiles and reports",
    fr: "Marketing e-mail et SMS, profils et rapports"
  },
  description: {
    en: "Lets your agents read reports and manage campaigns, flows, lists, profiles and templates in Klaviyo. They can send or schedule campaigns, change subscriptions and delete data. Needs an Owner, Admin or Manager role.",
    fr: "Vos agents lisent les rapports et gèrent campagnes, flux, listes, profils et modèles Klaviyo. Ils peuvent envoyer ou programmer des campagnes, modifier des abonnements et supprimer des données. Rôle Owner, Admin ou Manager requis."
  },
  examples: {
    en: [
      "How did my email campaigns perform in the last 30 days?",
      "Which flows convert best?",
      "Draft a campaign for the summer sale"
    ],
    fr: [
      "Quels résultats pour mes campagnes e-mail des 30 derniers jours ?",
      "Quels flux convertissent le mieux ?",
      "Prépare une campagne pour les soldes d’été"
    ]
  },
  mcp: {
    url: "https://mcp.klaviyo.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.klaviyo.com",
    privacy: "https://www.klaviyo.com/legal/privacy/privacy-notice",
    terms: "https://www.klaviyo.com/legal/terms-of-service"
  },
  registry: {
    proof: "publisher",
    evidence: "https://developers.klaviyo.com/en/docs/connect_to_the_klaviyo_mcp_server.md"
  },
  icon: {
    monogram: "Kl",
    color: "#FFFFFF",
    logo: {
      viewBox: "-14.78 -58.78 295.56 295.56",
      paths: [
        {
          d: "M266 178L0 178L0 0L266 0L210.165 89Z",
          fill: "#232326"
        }
      ],
      source: "https://www.klaviyo.com"
    }
  },
  palette: [
    "#232326",
    "#FFFFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/krisp.json
var krisp_default = {
  slug: "krisp",
  name: "Krisp",
  publisher: "Krisp",
  category: "productivity",
  tagline: {
    en: "Meeting transcripts, summaries and action items",
    fr: "Transcriptions, résumés et actions de réunion"
  },
  description: {
    en: "Lets your agents search your Krisp meetings, read transcripts and summaries, and follow action items. They can also create and complete action items, edit notes, organise meetings into folders and import recordings.",
    fr: "Vos agents cherchent dans vos réunions Krisp, lisent transcriptions et résumés et suivent les actions. Ils peuvent aussi créer et clore des actions, modifier des notes, ranger les réunions dans des dossiers et importer des enregistrements."
  },
  examples: {
    en: [
      "What did we decide in yesterday’s product meeting?",
      "List my open action items",
      "File this week’s client calls in one folder"
    ],
    fr: [
      "Qu’avons-nous décidé hier en réunion produit ?",
      "Liste mes actions encore ouvertes",
      "Range les appels clients de la semaine dans un dossier"
    ]
  },
  mcp: {
    url: "https://mcp.krisp.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://krisp.ai",
    privacy: "https://krisp.ai/privacy-policy/",
    terms: "https://krisp.ai/terms-of-use/"
  },
  registry: {
    proof: "publisher",
    evidence: "https://krisp.ai/blog/connect-meeting-notes-to-ai-assistants/"
  },
  icon: {
    monogram: "Kr",
    color: "#FFFFFF",
    image: {
      type: "webp",
      data: "UklGRnAMAABXRUJQVlA4TGMMAAAvf8AfAA04jiQ3bmoBW1hIq/wDFkDq/Ef0fwLwnREnWOcAEF55py6L37oelE1mztAAZJ5gFWb+I2aFDNBAjnAkuxzBTgLI3CF390OOIUKS3C8AALkrm5xp92xSOkeNlPVU+lGaMlXb1kTfWCMegGXhaSwA8pxtNzM7xHoWuyBP2YIVrsNpwSZoZpcgeBZZgTwnwpqF2aiSCqrCbtVghUGfeucBJLeRHEn6/3vXJALC2IzpMbt3J5Iky0rGxP+AbMkO8t3/ZCNZRiho24Yxf8T76/8EwP84zBgjoc1nGu0BMXInhsgixtcWRaRIRgCgZb5AHZqIwP0ytBMnGrQ5A5AAVQSqWLZTnAAITR7ybJGEAIhs4vLIYLEJgNhsAtJA4GGRlGCxAEgTgYPCGxgDgKUZLkf2IFANeY5sYljgoGwhYxFx+9kcEMcmxubmtGFzoBeQOHkShA1A5EnECdlA5DkAEjZ4njR5EsiJNjxLNoAQngMulgI+PUlYhiJPApEWho1m20JYPCkgBWSjyR3I0EL522HZtm3VjaR9Lj0W2LKDOYtaCT9Zn1OfQa1qcgWjQfSkh/eeggj5HflVM8eAGLZtIAf05H/du5HDtm0DifJN/j94ExPAgJ8zZcF9BUU6FuYoiOP6v97RUKei3qtoXQ8PUOXGsmRfQAEUQh6vDZ//XwnDI6aiZ+KVOhIL1Wd94K3e6S0X2bkWEHPCCbPt6fwwj2KkJdTIrLV+p9+2Hj9iZrnz5PmgI2DY9ZSsZzn/aC/r/bytd3NRu64ViDhlPvP1hO95QVXekZSCYwSuUHWXFX/aejxibpetyakKsKQYEMao0dv6G3/W26umolLrPCygsLJYpRR6PEu6VpApDMMMxZD+wtrimkuJAdKMq9kOEwkQUh6wbjt69tT5iy5FBVC0wP8yAAQtXE0Polgm4BmqUe3+2FesRhoGSBOGzBYEUoC0Esuw1b/yMksHynTDBQ6lsSEt3Uv+hVIqSGmgXX2Ux6YTkFfWK3CHuYBcq8a8mMtWVgMJ3LShrMvGkCkxRgOVvGthDH2xxLwsEUEZExRiTn1dtJpTAS0woC5wWlttm1OqgbbrJQgKiJOqgAUpuqyAtCeuWCttlMs7MKh3ub60q4oqsSDFAI0q9tUsExYhFkmtkDnF6LJSkmqUMmNdFxUJDBxxycWNzFcjcHOjjjr5ZasFDkh7uSpwbcFJKQHxtcJM8doYMRS5TeuVQ6p1I5bHEGprJLO8WGKtuCZEK7EcI7m3LAGJwPBQXoWQym6k5GVk5mLW4KIFpBXVqnRaM48FjvCv4jC2BIBDi1RzI6MgkKiujRhELAHZrchNIMmxQKfCtCw0w5GUGtFUAOYwJpK2ulkpdcIAaa+0FcViHARLDA50yuNRQg0HQK1UbcANPdHEVdFD9MUlpWGKmSm5kawUhBgAHZn2xQBBqNX85ucmtaJfuS3r+nARQBjSQk10d+/emAWO0uuMpqEkQNfuEnSTFV65+rVVEJBm5bqv+4pr+jFfx3H8m1y7vgzBAfEdmt/wcEjgSBW23JAk1HKBNId5AltK9gOCxCKUqprrHK1j0a14MmkkLMUQVof1atixr6srFEmKOedMqjhW0LG4WbDAIcC4ygeyAOiQiks6iFIMECap+sUzJ5GSRXEcJJDw5UKFajUcsMqEWABxQIzSCrREAJLSW6OdZsxFgh/8jgOAWGUxZe0lkK6zhpU0cKAnJa+SCh0gHTorXfuYqyglcLQJAHzWsoihCG9TnvtoTTikUa5z7eu6gkhSVUJO97ktLC1wvDEuZm0bZDWUY+qSvuhpKplDllYnh1NaMCBs0RtnrhySFul4OgqZG1YjZ72G6RVpOt3ycgUOvS7wdO7BDgh72RQVccqJFOCYHU6JfOkK0hpCK0jVvFmwszqgUcVWU5eQDUZI4VFMcMTkMhwVSDiXFhNQBG4WUASYuywggQN3+pRGZ4ujA4Q1vcLunBkMOHKrScWTtPs8YGoRN3FM7QH3SdrUTZvSISXv1NeJdQLCYQwRQZmmkI7NA9bt7pzLKbBuO0gAkL7ChQFBEx7vzu2M/exFeL7FkDZ6KWgGkK6La6G0GRwEc2QMCDP75GWJZF2sOFYdLR1BgNCKVlKJUuIVFa22ajAK5luNKnZVE/0/i5SmV1PTrohxFgU4doYd+UduwaP6JY+ck2FHmY06gCWyCWdzqoWsK9eFSnqxAwcu+ViembKQhFgZpJopJ1IAgjg2AJScCp3o3E3lNIEPHhIDIALioiGavl1hAUAc8qbeK6x7u7yAMHNHhUM55TKA2+rZtw3V6ujUJixAMc4RkyghXh3ghlstWTkECJO2avVk37kgcGsVQLaebe2sW1tjSEKJqO0q50Sa2/NVDuYrEELrRuv2Kn4UbcMA2V7xWoQqxAmMs1dgq88LRfLFJUO0CiwmQ2GkNE6eSHnt274oQFjHaubumXeVwEiX6l1E13YFCBlvcR4SrxLAjNWSK1XOVycgS+ya5ic4VwKkcfJ4XVJWqTC9WCLkEqeoqpjGWsBI92op276uKhQJCDLAa8bzMRWaDWCNVMWVWtSUYgFBS77lma0U3fZLYVEQI7XRSxGJgeFZcEymu+7B9hzDp/lSxoFxZgKBrT5dtGkGI5Q58pmSKXJGXO3TXliGkQINmZ1vFdflGIgB3hI356yet5y6LrWa5njALWaEVq4lM64dYFilmIyZyywaA9G13QZG/V/d67ZGCwwcu6nuzrOZeVzr9YVy63S7tvaBjXyFEeBS7g1leYZirCIvbVPcUu9wwO1mgQ/1e3tT9eovAQBoKUhgWAIAQMMFuAgAGNItggPbedVWfXoPkmDO5sd1h4iBSB3tVtZmddEtBpAgpVsEgK/aqRU1OxKBOT+EM4EZBIBmrfIpL7VTshakSrFo3aowfQMWIEhikvZiGR6uGZZhfDWz0+rsXnWFp+mr2KkViyAUt0acFc00mWLa5eQ1CACAMMomZ6VLtxU0t+nOflmNFTDEk9fpFgjVQhoIAAasqlNC1k4qCv8o1RorEGr2PAtpn72UDQYAtSiRddeybSBlNDKMFUhZrEilyJyY4QDwqrMCLNx9eVCdxkrLaUKoorQ6SQBAOBXzvfPl00trnDAkp9ScchoqFCIABF6Iay+OY5wAYCacUOSqNj5CiDnVhi9KVi5mpECkidS6LsYRJAPi3VplxfFVFzFSJCUlaz2FA8KKtgyJrLRiRkpFYSytvqZSkGRAJxJVpKTlMKRRogHOFnidjJEUAHuzNaUQSWuUALAUUN8LHpKMEMlXFYsSNzKnkQIGR1z3sWqaDABBSC24R8w1UgpF5CYzm0ptKQmxAhWGhzVNrXEigOOkZbWhjxshIlBHtQkxLQaGGSEALDlKNVGlxcgAViuSqUiGiCBAjBEBeukK47UXSQaQgrayTCgIIY0SACCpum3UyCAEvHY4xWlUozVSpGTq3y3FMuIlxLB0beqN+ooA46xlvxpV5QTaEgJwrNUslS5bncYJgK6imlulsgghYFi3WoWR+miNFFQoXcs0pSQFKrxUbVobTWCciALNarCLR4yEXOhVYRIxpFFSxLB68sphpEBgqa2cerUojRIBSAXcGm2aQorlMem5ch5nowSAUqGWLaEiICHgCyq5upQp6zROJEvVujZVRC8pwvMlFyLzrWaclLT6ZjXb9WpECAGvjdqYNOwZJwAoZ2uRdW0vkhQgLKwoqXKNlHYzZ7UEEyFGg3REJItVM06MVqu2y1MMI4UEalO05/q0MholQivIqNimUiKEAKstSlXLRpuRhzVGJLK5Cl23zSEgIQAy70oXK95FBCmI8QGMYoJqq0ZEsMQUa6uaVlVtM4AxJmn1qHU6hlZiwIvnSm+BS9wYkZS0QMas11BLI8bluWatdKdpNUIAAJVp/Py1fWlaYsCg9aKSWz+dtEbJkKptH7VVKkYMeLtfzOrj/2bxNUYA9OUE5joCzoSP7nWMpRYYJ6pULXddhkEMaF3VjozAnnEiJVRagWXMF40UEfDs5NzGk1IxwvSwBAgjpAcziJJTS6usImjrL0YIMH3Vu4gdUnoiOJV6CRgSaGsAg5JAYHJ7aBavhs6kIE+pSBWAJUGAifdkJjBwAhBpw2sHSEMAgJrY+TrdfgkG7lvEQDMyOaUVAwgJAEq9b9vxCUtARU+REjAw0VHWpXbTh+dbyEBASTOZEjDSCjCejBAxGACABXcUpCP42U0A",
      source: "https://krisp.ai/wp-content/uploads/2023/12/cropped-favicon-1-270x270.png"
    }
  },
  palette: [
    "#131032",
    "#FFFFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (200)"
  }
};

// src/catalog/launchdarkly.json
var launchdarkly_default = {
  slug: "launchdarkly",
  name: "LaunchDarkly",
  publisher: "LaunchDarkly",
  category: "code",
  tagline: {
    en: "Feature flags and AI configs",
    fr: "Feature flags et configurations IA"
  },
  description: {
    en: "Lets your agents read and manage LaunchDarkly feature flags, AI configs and observability data with your permissions. They can change what your users get, including in production.",
    fr: "Vos agents lisent et gèrent les feature flags, les configurations IA et les données d’observabilité de LaunchDarkly avec vos droits. Ils peuvent changer ce que reçoivent vos utilisateurs, y compris en production."
  },
  examples: {
    en: [
      "Which flags are on in production?",
      "Create a flag for the new checkout, off by default",
      "Find flags that have not changed for months"
    ],
    fr: [
      "Quels flags sont actifs en production ?",
      "Crée un flag pour le nouveau paiement, désactivé par défaut",
      "Trouve les flags qui n’ont pas bougé depuis des mois"
    ]
  },
  mcp: {
    url: "https://mcp.launchdarkly.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://launchdarkly.com",
    privacy: "https://launchdarkly.com/policies/privacy/",
    terms: "https://launchdarkly.com/policies/subscription-terms/"
  },
  registry: {
    proof: "publisher",
    evidence: "https://launchdarkly.com/docs/home/getting-started/mcp-hosted"
  },
  icon: {
    monogram: "La",
    color: "#000000",
    logo: {
      viewBox: "131.786 -0.081 24.188 24.188",
      paths: [
        {
          d: "M144.092 24a.56.56 0 0 1-.478-.291c-.08-.185-.08-.371.053-.53l5.662-7.762-9.915 4.027c-.08.027-.133.053-.212.053a.52.52 0 0 1-.505-.371c-.08-.212.026-.45.212-.583l8.719-5.113-15.337-.874a.525.525 0 0 1-.505-.53.52.52 0 0 1 .505-.53l15.337-.874-8.719-5.113c-.186-.132-.292-.371-.212-.583s.265-.371.505-.371c.079 0 .132.026.212.053l9.915 4.026-5.662-7.788c-.106-.159-.133-.371-.053-.53a.5.5 0 0 1 .478-.291c.133 0 .266.053.372.159l11.271 11.205c.159.159.239.397.239.609s-.08.424-.239.609l-11.271 11.232a.53.53 0 0 1-.372.159z"
        }
      ],
      source: "https://launchdarkly.com"
    }
  },
  palette: [
    "#405BFF",
    "#3DD6F5",
    "#A34FDE"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; one dynamic client registration as TIMON accepted (201)"
  }
};

// src/catalog/lemlist.json
var lemlist_default = {
  slug: "lemlist",
  name: "lemlist",
  publisher: "lemlist",
  category: "marketing",
  tagline: {
    en: "Outreach campaigns, leads and replies",
    fr: "Campagnes de prospection, prospects et réponses"
  },
  description: {
    en: "Lets your agents build lemlist campaigns, find and add leads, follow replies and read reports. They can launch campaigns that message your leads, and delete campaigns.",
    fr: "Vos agents construisent des campagnes lemlist, trouvent et ajoutent des prospects, suivent les réponses et lisent les rapports. Ils peuvent lancer des campagnes qui écrivent à vos prospects, et supprimer des campagnes."
  },
  examples: {
    en: [
      "Which campaign gets the most replies?",
      "Draft a three-step sequence for marketing directors",
      "Add these contacts to the trade show campaign"
    ],
    fr: [
      "Quelle campagne obtient le plus de réponses ?",
      "Rédige une séquence en trois étapes pour des directeurs marketing",
      "Ajoute ces contacts à la campagne du salon"
    ]
  },
  mcp: {
    url: "https://app.lemlist.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.lemlist.com",
    privacy: "https://www.lemlist.com/legal/privacy-policy",
    terms: "https://www.lemlist.com/legal/terms"
  },
  registry: {
    name: "io.github.l3mpire/lemlist",
    proof: "documented",
    evidence: "https://developer.lemlist.com/mcp/setup.md"
  },
  icon: {
    monogram: "le",
    color: "#316BFF",
    logo: {
      viewBox: "51.13 51.13 97.74 97.74",
      paths: [
        {
          d: "M94.537 53.572L141.179 53.572C144.079 53.572 146.429 55.922 146.429 58.822L146.429 66.179C146.429 69.079 144.079 71.429 141.179 71.429L94.537 71.429C91.638 71.429 89.287 69.079 89.287 66.179L89.287 58.822C89.287 55.922 91.638 53.572 94.537 53.572Z",
          fill: "#FFFFFF"
        },
        {
          d: "M94.537 91.075L132.847 91.075C135.746 91.075 138.097 93.426 138.097 96.325L138.097 103.683C138.097 106.582 135.746 108.933 132.847 108.933L94.537 108.933C91.638 108.933 89.287 106.582 89.287 103.683L89.287 96.325C89.287 93.426 91.638 91.075 94.537 91.075Z",
          fill: "#FFFFFF"
        },
        {
          d: "M146.429 133.82L146.429 141.178C146.429 144.076 144.077 146.428 141.179 146.428L107.657 146.428L74.135 146.428C63.098 145.722 54.278 136.903 53.573 125.866L53.573 58.822C53.573 55.924 55.924 53.572 58.822 53.572L66.18 53.572C69.078 53.572 71.43 55.924 71.43 58.822L71.43 114.922C71.43 122.464 77.536 128.571 85.079 128.571L141.179 128.571C144.077 128.571 146.429 130.923 146.429 133.82Z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://web-assets.lemlist.com/lemlist/brand/lemlist-logo.svg"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/linear.json
var linear_default = {
  slug: "linear",
  name: "Linear",
  publisher: "Linear",
  category: "productivity",
  tagline: {
    en: "Issues, projects and cycles",
    fr: "Issues, projets et cycles"
  },
  description: {
    en: "Lets your agents find, create and update Linear issues, follow projects and cycles, and comment on behalf of your account.",
    fr: "Vos agents trouvent, créent et mettent à jour les issues Linear, suivent les projets et les cycles, et commentent au nom de votre compte."
  },
  examples: {
    en: [
      "What is left in the current cycle of my team?",
      "Create an issue for this bug and assign it to me",
      "Summarise the progress of the onboarding project"
    ],
    fr: [
      "Que reste-t-il dans le cycle en cours de mon équipe ?",
      "Crée une issue pour ce bug et assigne-la-moi",
      "Résume l’avancement du projet d’onboarding"
    ]
  },
  mcp: {
    url: "https://mcp.linear.app/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://linear.app",
    privacy: "https://linear.app/privacy",
    terms: "https://linear.app/terms"
  },
  registry: {
    name: "app.linear/linear",
    proof: "domain"
  },
  icon: {
    monogram: "Li",
    color: "#5E6AD2",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M2.886 4.18A11.982 11.982 0 0 1 11.99 0C18.624 0 24 5.376 24 12.009c0 3.64-1.62 6.903-4.18 9.105L2.887 4.18ZM1.817 5.626l16.556 16.556c-.524.33-1.075.62-1.65.866L.951 7.277c.247-.575.537-1.126.866-1.65ZM.322 9.163l14.515 14.515c-.71.172-1.443.282-2.195.322L0 11.358a12 12 0 0 1 .322-2.195Zm-.17 4.862 9.823 9.824a12.02 12.02 0 0 1-9.824-9.824Z"
        }
      ],
      source: "https://simpleicons.org/?q=linear"
    }
  },
  reviewed: {
    on: "2026-11-04",
    probe: "oauth: 401 then metadata and dynamic client registration accepted"
  }
};

// src/catalog/littlebird.json
var littlebird_default = {
  slug: "littlebird",
  name: "Littlebird",
  publisher: "Littlebird",
  category: "productivity",
  tagline: {
    en: "Your work context, meetings and past chats",
    fr: "Votre contexte de travail, réunions et échanges"
  },
  description: {
    en: "Lets your agents search what Littlebird has kept of your work, read meeting summaries and past chats, add new notes and create or update routines. Needs a paid Littlebird plan.",
    fr: "Vos agents cherchent dans ce que Littlebird a gardé de votre travail, lisent résumés de réunion et conversations passées, ajoutent des notes et créent ou modifient des routines. Demande un abonnement Littlebird payant."
  },
  examples: {
    en: [
      "What did I work on last Tuesday?",
      "Summarise my meeting with the design team",
      "Save this decision to my context"
    ],
    fr: [
      "Sur quoi ai-je travaillé mardi dernier ?",
      "Résume ma réunion avec l’équipe design",
      "Enregistre cette décision dans mon contexte"
    ]
  },
  mcp: {
    url: "https://mcp.littlebird.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://littlebird.ai",
    privacy: "https://littlebird.ai/privacy-policy",
    terms: "https://littlebird.ai/terms-of-use"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.littlebird.ai/docs/mcp/"
  },
  icon: {
    monogram: "Li",
    color: "#F4ECD4",
    logo: {
      viewBox: "0.43 -1.79 25.64 25.64",
      paths: [
        {
          d: "M25.962 5.953C25.629 5.823 24.272 5.993 23.84 6.041C22.958 6.141 20.894 6.62 20.157 6.322C19.802 6.178 19.462 5.89 19.094 5.736C18.024 5.294 16.759 5.463 15.874 6.223C14.889 7.067 14.749 8.467 13.788 9.326L14.401 7.843C14.409 7.693 13.758 6.818 13.622 6.641C12.597 5.304 11.199 3.943 9.877 2.913C9.74 2.807 9.137 2.317 9.021 2.327C8.965 2.334 8.923 2.363 8.898 2.413C8.787 2.629 8.821 3.648 8.94 3.866C9.918 4.843 10.828 5.884 11.659 6.993L11.515 6.91C9.014 4.387 5.898 2.227 2.553 1.036C2.146 0.892 1.014 0.474 0.638 0.587C0.429 0.65 0.513 1.248 0.538 1.422C0.835 3.442 2.828 4.065 4.333 4.973L1.673 4.202C1.572 6.339 3.764 7.233 5.438 7.743C5.434 7.793 5.472 7.832 5.385 7.817C4.751 7.709 4.117 7.604 3.473 7.576C3.456 7.99 3.698 8.424 3.931 8.755C4.654 9.79 5.918 10.055 7.074 10.284L5.517 10.428C5.463 10.465 5.501 10.489 5.504 10.524C5.541 10.865 6.072 11.432 6.341 11.633C7.486 12.491 8.895 12.311 10.225 12.158C10.213 12.239 10.136 12.224 10.086 12.246C9.478 12.502 8.777 12.588 8.138 12.743C8.021 12.908 8.901 13.388 9.024 13.444C9.524 13.674 9.961 13.761 10.492 13.868C10.542 13.878 10.564 13.838 10.554 13.929C9.609 15.399 8.635 16.849 7.83 18.406C7.522 19.002 7.106 19.767 6.931 20.406C6.864 20.65 6.713 21.165 6.867 21.377C7.158 21.596 7.512 21.197 7.709 20.989C8.486 20.176 9.109 19.105 9.838 18.24L8.467 20.636C8.429 20.767 8.796 20.675 8.858 20.657C9.925 20.351 10.809 18.443 11.454 17.593C13.938 17.488 16.275 16.723 17.749 14.587C19.199 12.487 19.006 9.416 21.052 7.744C21.765 7.161 23.898 6.609 24.837 6.388C25.067 6.335 25.872 6.241 25.996 6.163C26.033 6.14 26.043 6.087 26.059 6.048C26.073 5.973 26.012 5.97 25.962 5.951L25.962 5.953ZM18.544 7.901C17.842 8.025 17.684 7.001 18.319 6.878C18.997 6.745 19.192 7.787 18.544 7.901Z",
          fill: "#000000"
        }
      ],
      source: "https://littlebird.ai"
    }
  },
  palette: [
    "#000000",
    "#F4ECD4"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201) from a Node client; curl gets 403"
  }
};

// src/catalog/lovable.json
var lovable_default = {
  slug: "lovable",
  name: "Lovable",
  publisher: "Lovable",
  category: "code",
  tagline: {
    en: "Build and publish apps with Lovable",
    fr: "Créer et publier des applications avec Lovable"
  },
  description: {
    en: "Lets your agents create projects, send messages to Lovable, read code and publish apps. They act across all your workspaces: they can use your credits, publish apps and change the data of published ones.",
    fr: "Vos agents créent des projets, écrivent à Lovable, lisent le code et publient des applications. Ils agissent dans tous vos espaces : ils peuvent consommer vos crédits, publier et changer les données des applications publiées."
  },
  examples: {
    en: [
      "Create a small app to track my invoices",
      "Ask Lovable to add a dark theme to this project",
      "How many credits did my workspace use this week?"
    ],
    fr: [
      "Crée une petite application pour suivre mes factures",
      "Demande à Lovable d’ajouter un thème sombre à ce projet",
      "Combien de crédits mon espace a-t-il consommés cette semaine ?"
    ]
  },
  mcp: {
    url: "https://mcp.lovable.dev",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://lovable.dev",
    privacy: "https://lovable.dev/privacy",
    terms: "https://lovable.dev/terms"
  },
  registry: {
    name: "dev.lovable/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Lo",
    color: "#FE512A",
    logo: {
      viewBox: "-0.877 0 121.964 121.964",
      paths: [
        {
          d: "M36.069 0C55.989 0 72.137 16.155 72.137 36.084V49.797H84.141C104.061 49.797 120.21 65.953 120.21 85.881C120.21 105.809 104.061 121.964 84.141 121.964H0V36.084C0 16.155 16.148 0 36.069 0Z"
        }
      ],
      source: "https://lovable.dev/img/logo/lovable-logo-icon.svg"
    }
  },
  palette: [
    "#FE512A",
    "#DF5FCE",
    "#926EF8"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; one dynamic client registration as TIMON accepted (201)"
  }
};

// src/catalog/lusha.json
var lusha_default = {
  slug: "lusha",
  name: "Lusha",
  publisher: "Lusha",
  category: "marketing",
  tagline: {
    en: "B2B contacts, companies and buying signals",
    fr: "Contacts B2B, entreprises et signaux d’achat"
  },
  description: {
    en: "Lets your agents find and enrich contacts and companies, follow buying signals, manage tables and push records to your CRM with Lusha. Revealing emails and phone numbers spends credits; agents can also delete tables and target profiles.",
    fr: "Vos agents trouvent et enrichissent contacts et entreprises, suivent les signaux d’achat, gèrent des tableaux et poussent des fiches vers votre CRM avec Lusha. Révéler e-mails et téléphones consomme des crédits ; ils peuvent aussi supprimer tableaux et profils cibles."
  },
  examples: {
    en: [
      "Find engineering leaders at Series B companies in Berlin",
      "Which of my target accounts are hiring this month?",
      "Get the verified work email of this person"
    ],
    fr: [
      "Trouve les responsables techniques d’entreprises en série B à Berlin",
      "Lesquels de mes comptes cibles recrutent ce mois-ci ?",
      "Trouve l’e-mail professionnel vérifié de cette personne"
    ]
  },
  mcp: {
    url: "https://mcp.lusha.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.lusha.com",
    privacy: "https://www.lusha.com/legal/privacy-notice/",
    terms: "https://www.lusha.com/legal/terms_and_conditions-2/"
  },
  registry: {
    name: "com.lusha.mcp/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Lu",
    color: "#FFFFFF",
    logo: {
      viewBox: "-0.5 0 27 27",
      paths: [
        {
          d: "M20.6336 6.31097C20.6336 6.80679 20.5685 7.25856 20.448 7.6688C25.5512 10.6678 22.9243 20.425 22.1553 22.9104C22.1341 22.979 22.0162 22.9526 22.0184 22.8809C22.0434 22.0557 21.915 20.8983 21.3489 19.7842C21.3659 19.9307 21.3746 20.0797 21.3746 20.2308C21.3746 22.352 19.6557 24.0715 17.5353 24.0715C15.4149 24.0715 13.696 22.352 13.696 20.2308C13.696 19.8372 13.7551 19.4575 13.8651 19.1C13.8344 19.0919 13.8021 19.0837 13.7685 19.0754C13.5461 19.0208 13.3125 18.9778 13.1568 18.9778C13.0018 18.9778 12.7775 19.0198 12.566 19.0731C12.5271 19.0829 12.49 19.0927 12.4555 19.1022C12.5651 19.4592 12.624 19.8383 12.624 20.2312C12.624 22.3523 10.9051 24.0719 8.78472 24.0719C6.82415 24.0719 5.20681 22.6018 4.97413 20.7034C4.57854 22.2802 4.56924 23.9897 4.63748 25.9407C4.63962 26.0017 4.56111 26.0284 4.53063 25.9755C2.82232 23.0091 1.24842 16.8656 2.38651 12.3358C3.40492 8.28227 6.25787 6.32881 8.04941 5.65901C8.37557 2.47988 11.0607 0 14.3249 0C17.8091 0 20.6336 2.82552 20.6336 6.31097ZM7.14073 16.7594C7.63907 16.5228 8.19644 16.3904 8.78472 16.3904C10.1608 16.3904 11.3678 17.1147 12.0456 18.2029C12.1184 18.181 12.2173 18.1527 12.3299 18.1243C12.555 18.0676 12.8761 17.9997 13.1568 17.9997C13.4368 17.9997 13.7667 18.0682 13.9988 18.1252C14.1066 18.1517 14.2026 18.178 14.2764 18.1993C14.9546 17.1129 16.1606 16.3901 17.5353 16.3901C17.6851 16.3901 17.8329 16.3987 17.9782 16.4154C16.6567 14.8504 16.1414 12.6657 15.955 11.2919C11.5409 13.2028 8.812 14.9517 7.14073 16.7594ZM20.1899 20.2308C20.1899 21.698 19.001 22.8867 17.5353 22.8867C16.0696 22.8867 14.8807 21.698 14.8807 20.2308C14.8807 18.7636 16.0696 17.5748 17.5353 17.5748C19.001 17.5748 20.1899 18.7636 20.1899 20.2308ZM11.4393 20.2312C11.4393 21.6984 10.2504 22.8871 8.78472 22.8871C7.31904 22.8871 6.13014 21.6984 6.13014 20.2312C6.13014 18.7639 7.31904 17.5752 8.78472 17.5752C10.2504 17.5752 11.4393 18.7639 11.4393 20.2312Z",
          fill: "#600DFF"
        }
      ],
      source: "https://www.lusha.com/wp-content/uploads/2021/02/lusha-face-logo-purple.svg"
    }
  },
  palette: [
    "#600DFF",
    "#FF8A64"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic client registration accepted (201) for the local redirect address"
  }
};

// src/catalog/magicpatterns.json
var magicpatterns_default = {
  slug: "magicpatterns",
  name: "Magic Patterns",
  publisher: "Magic Patterns",
  category: "design",
  tagline: {
    en: "Interface designs and prototypes",
    fr: "Maquettes et prototypes d’interface"
  },
  description: {
    en: "Lets your agents read your Magic Patterns designs, build them into your code, and bring components, screens and specifications from your project back to the canvas. The agent can create and change designs, and publish them.",
    fr: "Vos agents lisent vos designs Magic Patterns, les intègrent à votre code, et rapportent sur le canevas les composants, écrans et spécifications de votre projet. L’agent peut créer et modifier des designs, et les publier."
  },
  examples: {
    en: [
      "Build this design into my codebase: <link>",
      "Add the screens of my app to this Magic Patterns file: <link>",
      "Put the spec of this feature on the canvas of my design"
    ],
    fr: [
      "Intègre ce design à mon code : <lien>",
      "Ajoute les écrans de mon application à ce fichier Magic Patterns : <lien>",
      "Pose la spécification de cette fonction sur le canevas de mon design"
    ]
  },
  mcp: {
    url: "https://mcp.magicpatterns.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.magicpatterns.com",
    privacy: "https://www.magicpatterns.com/docs/documentation/legal/privacy",
    terms: "https://www.magicpatterns.com/docs/documentation/legal/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://www.magicpatterns.com/docs/documentation/features/mcp-server/overview.md"
  },
  icon: {
    monogram: "MP",
    color: "#001617",
    logo: {
      viewBox: "-0.01 -25.92 192.84 192.84",
      paths: [
        {
          d: "M190.138 68.3793C190.034 68.3793 189.827 68.3793 189.724 68.3793L176.586 70.4483C176.483 70.4483 176.379 70.4483 176.276 70.4483C174.827 70.4483 173.69 69.3104 173.69 67.8621C173.69 67.7586 173.69 67.5517 173.69 67.4483L183.517 20.069C183.621 19.7586 183.621 19.3448 183.621 19.0345C183.621 16.2414 181.345 14.069 178.655 14.069C178.345 14.069 178.034 14.069 177.827 14.1724L133.552 21.3104C133.241 21.3104 133.034 21.4138 132.724 21.4138C129.931 21.4138 127.759 19.1379 127.759 16.4483C127.759 16.138 127.759 15.8276 127.862 15.5172L129.828 6.00005C129.828 6.00005 129.931 5.27591 129.931 4.96557C129.931 2.17246 127.655 0 124.965 0C124.655 0 124.345 3.78823e-05 124.138 0.103486L32.1724 14.7931C27.8276 15.5173 24.3103 18.8276 23.3793 23.069L0.103423 135C0.103423 135 0 135.724 0 136.034C0 138.828 2.27585 141 4.9655 141C5.79309 141 6.51724 140.793 7.24138 140.483L63.4138 111.828C64.0344 111.517 64.7586 111.31 65.5861 111.31C68.3792 111.31 70.5517 113.586 70.5517 116.276C70.5517 116.586 70.5517 116.897 70.4482 117.207L66.8275 134.793C66.7241 135.207 66.7241 135.621 66.7241 136.034C66.7241 138.828 69 141 71.6896 141C72.5172 141 73.2413 140.793 73.9655 140.483L137.69 107.897C138 107.69 138.414 107.586 138.828 107.586C140.276 107.586 141.414 108.724 141.414 110.172C141.414 110.379 141.414 110.483 141.414 110.69L138.724 123.828C138.724 124.034 138.621 124.241 138.621 124.345C138.621 125.793 139.759 126.931 141.207 126.931C141.621 126.931 142.034 126.828 142.448 126.621L182.483 106.241C184.655 105.103 186.31 103.034 186.724 100.655L192.724 71.4828C192.724 71.2759 192.827 71.0689 192.827 70.862C192.724 69.5172 191.586 68.3793 190.138 68.3793Z",
          fill: "#7CD27F"
        }
      ],
      source: "https://www.magicpatterns.com/magicpatterns_logo_light.svg"
    }
  },
  palette: [
    "#001617",
    "#7CD27F",
    "#ABCBE0",
    "#CBABCE"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted on 2026-12-26"
  }
};

// src/catalog/magnific.json
var magnific_default = {
  slug: "magnific",
  name: "Magnific",
  publisher: "Magnific",
  category: "design",
  tagline: {
    en: "Image, video and audio creation",
    fr: "Création d’images, de vidéos et de sons"
  },
  description: {
    en: "Lets your agents create with the models of Magnific, formerly Freepik: generate and upscale images, animate a still, produce video, voice-over, music and sound effects, and cut out backgrounds. Generations spend the credits of your Magnific account.",
    fr: "Vos agents créent avec les modèles de Magnific, ex-Freepik : générer et agrandir des images, animer une photo, produire vidéos, voix off, musique et bruitages, et détourer. Les générations consomment les crédits de votre compte Magnific."
  },
  examples: {
    en: [
      "Make four campaign shots from this product photo",
      "Animate this frame into a 5-second shot",
      "Cut out every person of this picture on a transparent background"
    ],
    fr: [
      "Fais quatre visuels de campagne à partir de cette photo de produit",
      "Anime cette image en un plan de 5 secondes",
      "Détoure chaque personne de cette photo sur fond transparent"
    ]
  },
  mcp: {
    url: "https://mcp.magnific.com",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.magnific.com",
    privacy: "https://www.magnific.com/legal/privacy",
    terms: "https://www.magnific.com/legal/terms-of-use"
  },
  registry: {
    proof: "publisher",
    evidence: "https://www.magnific.com/mcp"
  },
  icon: {
    monogram: "Mg",
    color: "#000000",
    logo: {
      viewBox: "6 6 36 36",
      paths: [
        {
          d: "M27.6002 11L24 19.9654L20.4016 11H13.2012L6.00076 37C5.90425 37 15.0004 37 15.0004 37L24 25.3443L32.9996 37C32.9996 37 42.0958 37 41.9992 37L34.8006 11H27.6002Z"
        }
      ],
      source: "https://media.magnific.com/magnific-favicons/favicon.svg"
    }
  },
  palette: [
    "#000000",
    "#4F69F2",
    "#FFFFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted on 2026-12-26"
  }
};

// src/catalog/mailerlite.json
var mailerlite_default = {
  slug: "mailerlite",
  name: "MailerLite",
  publisher: "MailerLite",
  category: "marketing",
  tagline: {
    en: "Email subscribers, groups and campaigns",
    fr: "Abonnés, groupes et campagnes e-mail"
  },
  description: {
    en: "Lets your agents manage MailerLite subscribers, groups, segments, forms, automations and campaigns. They can schedule campaigns for sending, and delete subscribers, groups, campaigns and other items.",
    fr: "Vos agents gèrent abonnés, groupes, segments, formulaires, automatisations et campagnes MailerLite. Ils peuvent programmer l’envoi de campagnes, et supprimer abonnés, groupes, campagnes et autres éléments."
  },
  examples: {
    en: [
      "How many active subscribers do I have?",
      "Create a campaign for the newsletter group",
      "Add this person to the customers group"
    ],
    fr: [
      "Combien ai-je d’abonnés actifs ?",
      "Crée une campagne pour le groupe newsletter",
      "Ajoute cette personne au groupe clients"
    ]
  },
  mcp: {
    url: "https://mcp.mailerlite.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.mailerlite.com",
    privacy: "https://www.mailerlite.com/legal/privacy-policy",
    terms: "https://www.mailerlite.com/legal/terms-of-service"
  },
  registry: {
    proof: "publisher",
    evidence: "https://developers.mailerlite.com/mcp"
  },
  icon: {
    monogram: "Ml",
    color: "#FFFFFF",
    logo: {
      viewBox: "3.57 1.67 510.87 510.87",
      paths: [
        {
          d: "M67 67.7C56.8 69.3 44.7 76.2 37.2 84.6C31 91.6 27.7 98 25.1 108.5C24.4 111.1 24 170 24 279.9L24 447.2L59.1 412.4C78.4 393.2 94.4 377.3 94.6 377C94.9 376.7 174.7 376.5 271.8 376.4C435.3 376.4 449 376.2 455 374.6C471.6 370.2 485 358 491.3 341.5L493.5 335.5L493.7 223.5C494 116.7 493.9 111.2 492.1 105.4C486.5 86.8 472.6 73.3 454.3 68.6C448.9 67.2 428 67 258.9 67.1C154.7 67.2 68.4 67.5 67 67.7ZM127.6 140.6C128.8 141.5 130.7 143.3 131.7 144.8C133.4 147.3 133.5 151.9 133.7 224.1C133.8 294.1 133.7 301.1 132.2 304.1C129.8 308.7 125.8 311.3 120.6 311.6C115.3 311.9 109.9 308.7 108 304C107 301.5 106.7 285 106.7 224.6C106.7 151.9 106.8 148.2 108.6 145.2C112.4 138.7 121.4 136.6 127.6 140.6ZM191.6 143.6C201.6 148.4 202 164.6 192.2 170.3C185.4 174.3 174.9 171.9 171 165.5C168.7 161.8 168.2 155.1 169.8 150.8C171 147.8 174.5 144.2 177.5 143C180.8 141.6 188 141.9 191.6 143.6ZM264.9 169.1C266.7 170.8 267 172.2 267 180L267 189L279.5 189C293.2 189 296.4 189.9 299.4 194.5C303.6 200.8 300 211.1 293 212.9C291.1 213.4 284.9 213.8 279.3 213.8C273.8 213.8 268.8 214 268.2 214.4C267.7 214.7 267.3 228.9 267.4 249.5C267.5 283 267.6 284 269.6 286C272.1 288.6 279.2 289.2 286.6 287.4C293 285.9 296 286.5 299.9 289.8C302.3 291.8 303.2 293.5 303.5 296.6C304.4 306.9 293.3 313.3 275.3 313.1C259.1 312.9 247.9 306.9 242.9 295.8C240.5 290.6 240.5 290.1 240.2 252.5C240 231.6 239.7 214.4 239.5 214.2C239.3 213.9 235.8 213.8 231.9 213.7C225.5 213.7 224.3 213.4 222.2 211.3C220.2 209.3 219.9 208.2 220.3 205.2C220.8 202.2 223.6 199 237.7 185.1C246.9 176 255.5 168.1 256.8 167.4C259.6 166 262.1 166.5 264.9 169.1ZM388.9 188.4C398.5 190.7 408.2 196.3 415.3 203.6C429.4 218.2 436.4 249.3 427.3 257.1C423.7 260.3 419.3 260.6 382.7 260.6L345.9 260.5L346.5 264C348.1 272.6 356.1 281.4 365.6 285C376.5 289.1 394.1 288 407 282.3C413.6 279.4 415.7 279 419.1 280.2C426.5 282.7 429.9 291.9 425.7 298.1C421.8 304 405.8 311.2 393.5 312.7C373.8 315.1 356.4 312.2 343.5 304.5C331.3 297.1 321.9 283.1 318.6 267C316.7 257.7 317.1 238.2 319.4 229.5C323.3 214.8 333.5 200.8 345.1 194.5C354.8 189.2 364.1 187.1 376 187.4C381.8 187.6 387.6 188 388.9 188.4ZM191.1 190.3C198.1 195 198 193.7 198 249.7C198 307.3 198.1 306.3 190.4 310C185.4 312.5 180.9 312.3 176.6 309.5C170.6 305.6 170.7 306.4 170.7 249.9C170.7 200.6 170.8 198 172.6 194.8C176.4 188.3 185 186.2 191.1 190.3ZM365.3 213C356.4 215.9 350.5 221.6 347.5 230.1C344.6 238.1 342.5 237.6 375.1 237.5L404.2 237.5L403.7 234.3C401 217.8 382.3 207.5 365.3 213Z",
          fill: "#08C269"
        }
      ],
      source: "https://www.mailerlite.com/site/themes/new/img/favicons/safari-pinned-tab.svg"
    }
  },
  palette: [
    "#08C269",
    "#FFFFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/make.json
var make_default = {
  slug: "make",
  name: "Make",
  publisher: "Make",
  category: "automation",
  tagline: {
    en: "Run and edit your automation scenarios",
    fr: "Lancer et modifier vos scénarios d’automatisation"
  },
  description: {
    en: "Lets your agents run your active and on-demand scenarios and, on paid plans, view and change scenarios, connections, webhooks, data stores and teams. A scenario does whatever it was built for, sending or paying included.",
    fr: "Vos agents lancent vos scénarios actifs ou à la demande et, avec une offre payante, consultent et modifient scénarios, connexions, webhooks, magasins de données et équipes. Un scénario fait ce pour quoi il est conçu, envoi ou paiement compris."
  },
  examples: {
    en: [
      "Which scenarios are active in my organisation?",
      "Run the weekly report scenario",
      "Why did yesterday’s run fail?"
    ],
    fr: [
      "Quels scénarios sont actifs dans mon organisation ?",
      "Lance le scénario du rapport hebdomadaire",
      "Pourquoi l’exécution d’hier a-t-elle échoué ?"
    ]
  },
  mcp: {
    url: "https://mcp.make.com/v2",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.make.com",
    privacy: "https://www.make.com/privacy-notice",
    terms: "https://www.make.com/terms-and-conditions"
  },
  registry: {
    name: "com.make/mcp-server",
    proof: "domain"
  },
  icon: {
    monogram: "Ma",
    color: "#6D00CC",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M13.38 3.498c-.27 0-.511.19-.566.465L9.85 18.986a.578.578 0 0 0 .453.678l4.095.826a.58.58 0 0 0 .682-.455l2.963-15.021a.578.578 0 0 0-.453-.678l-4.096-.826a.589.589 0 0 0-.113-.012zm-5.876.098a.576.576 0 0 0-.516.318L.062 17.697a.575.575 0 0 0 .256.774l3.733 1.877a.578.578 0 0 0 .775-.258l6.926-13.781a.577.577 0 0 0-.256-.776L7.762 3.658a.571.571 0 0 0-.258-.062zm11.74.115a.576.576 0 0 0-.576.576v15.426c0 .318.258.578.576.578h4.178a.58.58 0 0 0 .578-.578V4.287a.578.578 0 0 0-.578-.576Z"
        }
      ],
      source: "https://simpleicons.org/?q=make"
    }
  },
  palette: [
    "#6D00CC",
    "#8F4BD2"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic registration of client TIMON accepted (201)"
  }
};

// src/catalog/mem.json
var mem_default = {
  slug: "mem",
  name: "Mem",
  publisher: "Mem",
  category: "productivity",
  tagline: {
    en: "Notes, collections and recordings",
    fr: "Notes, collections et enregistrements"
  },
  description: {
    en: "Lets your agents search and read your Mem notes, attachments and recordings, and create and edit notes and collections. They can move notes to the trash and delete collections for good.",
    fr: "Vos agents cherchent et lisent vos notes, pièces jointes et enregistrements Mem, créent et modifient notes et collections. Ils peuvent mettre des notes à la corbeille et supprimer définitivement des collections."
  },
  examples: {
    en: [
      "What did I write about the Lisbon trip?",
      "Save the summary of this discussion as a note",
      "Gather my interview notes into one collection"
    ],
    fr: [
      "Qu’ai-je noté sur le voyage à Lisbonne ?",
      "Enregistre le résumé de cet échange dans une note",
      "Rassemble mes notes d’entretien dans une collection"
    ]
  },
  mcp: {
    url: "https://mcp.mem.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://get.mem.ai",
    privacy: "https://get.mem.ai/pages/privacy",
    terms: "https://get.mem.ai/pages/terms-of-service"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.mem.ai/mcp/setup.md"
  },
  icon: {
    monogram: "Me",
    color: "#FF5C45",
    logo: {
      viewBox: "-83.48 -506.43 2086.96 2086.96",
      paths: [
        {
          d: "M1458.8 0L1037 0L1037 217.7L1458.8 217.7C1488.2 217.7 1516.3 222.9 1542.5 232.5L1037 759.5L1037 461.1C1037 206.9 830.1 0 575.8 0L154 0L154 217.7L575.8 217.7C605.2 217.7 633.3 222.9 659.5 232.5L0 920.2L154 1074.1L809 391.1C815.7 413.3 819.3 436.8 819.3 461.1L819.3 1074.1L1037 1074.1L1692 391.1C1698.7 413.3 1702.3 436.8 1702.3 461.1L1702.3 1074.1L1920 1074.1L1920 461.1C1920 206.9 1713.1 0 1458.8 0L1458.8 0Z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://get.mem.ai"
    }
  },
  palette: [
    "#FF5C45",
    "#FFFFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/mem0.json
var mem0_default = {
  slug: "mem0",
  name: "Mem0",
  publisher: "Mem0",
  category: "research",
  tagline: {
    en: "A memory store for your agents",
    fr: "Un espace mémoire pour vos agents"
  },
  description: {
    en: "Lets your agents save memories in Mem0, search and update them across sessions. They can delete one memory, all memories of a scope, or a whole user, agent or app with what it holds.",
    fr: "Vos agents enregistrent des souvenirs dans Mem0, les recherchent et les mettent à jour d’une session à l’autre. Ils peuvent supprimer un souvenir, tous ceux d’un périmètre, ou un utilisateur, agent ou application avec son contenu."
  },
  examples: {
    en: [
      "Remember that we deploy on Thursdays",
      "What do you know about this project?",
      "Update the memory about our database choice"
    ],
    fr: [
      "Retiens que nous déployons le jeudi",
      "Que sais-tu de ce projet ?",
      "Mets à jour le souvenir sur notre choix de base de données"
    ]
  },
  mcp: {
    url: "https://mcp.mem0.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://mem0.ai",
    privacy: "https://mem0.ai/privacy-policy",
    terms: "https://mem0.ai/terms"
  },
  registry: {
    name: "io.github.mem0ai/mem0",
    proof: "documented",
    evidence: "https://docs.mem0.ai/platform/mem0-mcp.md"
  },
  icon: {
    monogram: "M0",
    color: "#CBB2FF",
    logo: {
      viewBox: "18.43 18.42 63.15 63.15",
      paths: [
        {
          d: "M50.004 41.547A8.446 8.446 0 0 0 41.554 49.996A8.446 8.446 0 0 0 50.004 58.445A8.447 8.447 0 0 0 58.453 49.995A8.446 8.446 0 0 0 50.003 41.547M50.045 25.016A2.513 2.513 0 0 0 52.508 22.463A2.486 2.486 0 0 0 49.955 20A2.486 2.486 0 0 0 47.493 22.553A2.486 2.486 0 0 0 50.045 25.016M49.956 74.979A2.486 2.486 0 0 0 47.493 77.531A2.486 2.486 0 0 0 50.045 79.994A2.513 2.513 0 0 0 52.508 77.442A2.486 2.486 0 0 0 49.955 74.979M32.372 32.3A2.513 2.513 0 0 0 32.307 28.753A2.487 2.487 0 0 0 28.759 28.818A2.487 2.487 0 0 0 28.824 32.366A2.487 2.487 0 0 0 32.372 32.301M67.634 67.695A2.487 2.487 0 0 0 67.699 71.243A2.487 2.487 0 0 0 71.247 71.178A2.513 2.513 0 0 0 71.182 67.63A2.487 2.487 0 0 0 67.634 67.695M67.699 32.366C68.679 33.31 70.271 33.312 71.247 32.301A2.487 2.487 0 0 0 71.182 28.753A2.487 2.487 0 0 0 67.634 28.818A2.487 2.487 0 0 0 67.699 32.366M32.307 67.63A2.487 2.487 0 0 0 28.759 67.695A2.487 2.487 0 0 0 28.824 71.243C29.804 72.187 31.396 72.189 32.372 71.178A2.487 2.487 0 0 0 32.307 67.63M77.353 47.494A2.487 2.487 0 0 0 74.989 50.141A2.514 2.514 0 0 0 77.635 52.505A2.487 2.487 0 0 0 79.999 49.859A2.484 2.484 0 0 0 77.353 47.497ZM22.65 52.501A2.487 2.487 0 0 0 25.015 49.855A2.485 2.485 0 0 0 22.369 47.493A2.487 2.487 0 0 0 20.004 50.139A2.515 2.515 0 0 0 22.65 52.503ZM46.113 35.586A4.37 4.37 0 0 0 52.166 36.738C53.291 35.973 53.985 34.733 54.07 33.335C54.132 32.427 54.331 31.139 55.338 30.445C56.368 29.79 57.631 30.11 58.492 30.405C59.812 30.872 61.224 30.718 62.367 29.98A4.32 4.32 0 0 0 64.261 27.237A4.32 4.32 0 0 0 63.664 23.957L63.49 23.697A4.37 4.37 0 0 0 57.437 22.545C56.311 23.309 55.617 24.548 55.533 25.947C55.47 26.855 55.271 28.143 54.264 28.837C53.235 29.492 51.971 29.172 51.11 28.877C49.793 28.41 48.379 28.564 47.236 29.302A4.36 4.36 0 0 0 45.936 35.324L46.111 35.586ZM36.511 76.295A4.37 4.37 0 0 0 42.564 77.447C43.69 76.682 44.384 75.442 44.468 74.044C44.531 73.136 44.73 71.847 45.737 71.154C46.766 70.499 48.029 70.819 48.891 71.114C50.211 71.581 51.622 71.427 52.765 70.689A4.32 4.32 0 0 0 54.66 67.946A4.32 4.32 0 0 0 54.063 64.666L53.888 64.406A4.37 4.37 0 0 0 47.835 63.254C46.71 64.018 46.016 65.257 45.931 66.655C45.869 67.564 45.67 68.852 44.663 69.545C43.633 70.201 42.37 69.881 41.509 69.586C40.191 69.118 38.777 69.273 37.634 70.011A4.36 4.36 0 0 0 36.334 76.033L36.509 76.295ZM57.42 37.048Q57.34 37.482 57.344 37.92A4.37 4.37 0 0 0 60.892 42.137C62.23 42.389 63.597 42 64.642 41.07C65.328 40.47 66.377 39.698 67.581 39.92C68.771 40.181 69.441 41.3 69.842 42.119C70.446 43.38 71.556 44.269 72.887 44.553A4.33 4.33 0 0 0 76.167 43.949A4.32 4.32 0 0 0 78.059 41.204L78.121 40.895Q78.203 40.46 78.197 40.023A4.37 4.37 0 0 0 74.649 35.806C73.312 35.553 71.947 35.943 70.9 36.873C70.213 37.473 69.162 38.244 67.96 38.023C66.77 37.761 66.1 36.643 65.7 35.823C65.095 34.563 63.986 33.674 62.657 33.39A4.36 4.36 0 0 0 57.485 36.739L57.423 37.048ZM21.881 59.098Q21.801 59.533 21.805 59.971A4.37 4.37 0 0 0 25.353 64.187C26.691 64.44 28.057 64.051 29.103 63.12C29.789 62.52 30.838 61.75 32.041 61.97C33.231 62.232 33.903 63.35 34.303 64.17C34.907 65.431 36.017 66.32 37.348 66.603A4.33 4.33 0 0 0 40.627 66A4.32 4.32 0 0 0 42.519 63.256L42.582 62.946Q42.663 62.513 42.658 62.075A4.37 4.37 0 0 0 39.11 57.858C37.773 57.605 36.408 57.994 35.361 58.925C34.675 59.525 33.623 60.296 32.421 60.075C31.231 59.813 30.561 58.695 30.161 57.875C29.556 56.614 28.447 55.726 27.118 55.442A4.36 4.36 0 0 0 21.946 58.791L21.884 59.099ZM64.406 46.088A4.5 4.5 0 0 0 63.735 46.651A4.37 4.37 0 0 0 63.263 52.141C64.03 53.266 65.272 53.957 66.667 54.038C67.576 54.098 68.864 54.298 69.56 55.302C70.217 56.329 69.9 57.592 69.605 58.456C69.139 59.776 69.295 61.187 70.036 62.33A4.33 4.33 0 0 0 72.781 64.22A4.33 4.33 0 0 0 76.061 63.619L76.322 63.444Q76.687 63.194 76.993 62.881A4.37 4.37 0 0 0 77.465 57.391C76.698 56.268 75.459 55.575 74.061 55.494C73.152 55.434 71.861 55.234 71.168 54.23C70.511 53.204 70.828 51.94 71.124 51.076C71.589 49.756 71.432 48.345 70.692 47.204A4.36 4.36 0 0 0 64.668 45.916L64.406 46.09ZM23.687 36.55A4.5 4.5 0 0 0 23.016 37.114A4.37 4.37 0 0 0 22.544 42.604C23.311 43.729 24.553 44.42 25.949 44.501C26.857 44.561 28.145 44.761 28.841 45.765C29.499 46.791 29.181 48.055 28.886 48.919C28.421 50.239 28.577 51.65 29.318 52.793A4.32 4.32 0 0 0 32.062 54.683A4.33 4.33 0 0 0 35.342 54.082L35.603 53.907Q35.968 53.657 36.275 53.344A4.37 4.37 0 0 0 36.747 47.854C35.979 46.731 34.74 46.038 33.342 45.957C32.434 45.897 31.142 45.697 30.45 44.693C29.792 43.666 30.11 42.403 30.405 41.539C30.87 40.219 30.713 38.808 29.973 37.667A4.36 4.36 0 0 0 23.949 36.378L23.687 36.553ZM62.955 57.418A4.4 4.4 0 0 0 62.082 57.342A4.37 4.37 0 0 0 57.865 60.89C57.613 62.228 58.002 63.595 58.932 64.64C59.532 65.326 60.304 66.375 60.082 67.579C59.821 68.769 58.702 69.439 57.883 69.84C56.622 70.444 55.733 71.554 55.45 72.885A4.33 4.33 0 0 0 56.053 76.165A4.32 4.32 0 0 0 58.798 78.057L59.107 78.119Q59.542 78.201 59.979 78.195A4.37 4.37 0 0 0 64.196 74.648C64.449 73.31 64.06 71.945 63.129 70.898C62.529 70.212 61.758 69.16 61.979 67.958C62.241 66.768 63.359 66.098 64.179 65.698C65.439 65.093 66.328 63.984 66.612 62.655A4.36 4.36 0 0 0 63.263 57.483L62.955 57.421ZM40.9 21.88A4.4 4.4 0 0 0 40.028 21.803A4.37 4.37 0 0 0 35.811 25.351C35.558 26.689 35.947 28.055 36.878 29.101C37.478 29.787 38.249 30.836 38.028 32.04C37.766 33.23 36.648 33.9 35.828 34.301C34.568 34.905 33.679 36.015 33.395 37.346A4.33 4.33 0 0 0 33.999 40.626A4.32 4.32 0 0 0 36.744 42.518L37.052 42.58Q37.487 42.661 37.925 42.656A4.37 4.37 0 0 0 42.141 39.108C42.394 37.771 42.005 36.406 41.074 35.359C40.474 34.672 39.704 33.621 39.924 32.419C40.186 31.229 41.304 30.559 42.124 30.159C43.385 29.554 44.274 28.445 44.557 27.116A4.36 4.36 0 0 0 41.209 21.944L40.899 21.882Z",
          fill: "#09090B"
        }
      ],
      source: "https://mem0.ai"
    }
  },
  palette: [
    "#CBB2FF",
    "#FFFFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/mercury.json
var mercury_default = {
  slug: "mercury",
  name: "Mercury",
  publisher: "Mercury",
  category: "business",
  tagline: {
    en: "Balances, transactions and payment requests",
    fr: "Soldes, transactions et demandes de paiement"
  },
  description: {
    en: "Lets your agents read your Mercury accounts, transactions, cards and cash flow. With the write permissions you grant at sign-in they also categorise transactions, manage budgets, receipts and spend requests, and request payments or transfers. Payments still need your approval in Mercury; other changes apply at once.",
    fr: "Vos agents lisent vos comptes, transactions, cartes et flux Mercury. Avec les droits d’écriture accordés à la connexion, ils classent les transactions, gèrent budgets, reçus et demandes de dépense, et demandent paiements ou virements. Un paiement attend toujours votre accord dans Mercury ; le reste s’applique aussitôt."
  },
  examples: {
    en: [
      "How much did we spend on software last month?",
      "Which transactions are missing a receipt?",
      "Request a payment to this vendor for the open invoice"
    ],
    fr: [
      "Combien avons-nous dépensé en logiciels le mois dernier ?",
      "À quelles transactions manque-t-il un reçu ?",
      "Demande le paiement de la facture ouverte de ce fournisseur"
    ]
  },
  mcp: {
    url: "https://mcp.mercury.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://mercury.com",
    privacy: "https://mercury.com/legal/privacy",
    terms: "https://mercury.com/legal/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.mercury.com/docs/connecting-mercury-mcp"
  },
  icon: {
    monogram: "Me",
    color: "#272735",
    logo: {
      viewBox: "0 0 500 500",
      paths: [
        {
          d: "M252.78 0.02L253.7 0.05C389.22 2.12 498.62 111.87 499.98 247.44C500 248.29 500 249.15 500 250L500 250.01C500 250.87 500 251.72 499.98 252.58C498.76 295.55 468.96 332.4 427.19 342.58C421.38 343.97 415.44 344.83 409.46 345.12C407.87 345.19 406.27 345.24 404.67 345.24C384.04 345.28 363.96 338.59 347.47 326.18C341.32 334.09 334.21 341.21 326.31 347.38L326.47 347.59C338.89 364.06 345.59 384.13 345.56 404.75C345.56 406.26 345.52 407.77 345.45 409.28C371.73 393.46 393.72 371.43 409.49 345.12C415.46 344.83 421.4 343.97 427.22 342.58C408.21 378.75 378.65 408.29 342.45 427.27C336.7 430.28 330.81 433.01 324.79 435.43C300.97 445.09 275.5 450.04 249.79 450C244.62 450 239.48 449.12 234.61 447.38C201.81 435.69 193.96 392.88 220.48 370.31C230.07 372.64 239.92 373.82 249.79 373.81C238.67 373.78 228.39 379.72 222.86 389.36C211 410.03 225.97 435.78 249.79 435.72C251.6 435.72 253.39 435.69 255.18 435.64C253.54 435.68 251.89 435.7 250.23 435.7C261.29 435.7 271.51 429.8 277.04 420.23C288.95 399.59 274.06 373.8 250.23 373.8C227.5 373.81 205.19 367.57 185.77 355.75C181.68 353.27 177.75 350.54 174 347.59C165.98 341.36 158.78 334.17 152.55 326.16C156.38 323.28 159.99 320.11 163.34 316.68C172.17 328.12 183.15 337.73 195.66 344.97C212.26 354.51 231.08 359.53 250.23 359.51C252.14 359.51 254.05 359.64 255.94 359.88C290.49 364.27 307.32 404.42 286.24 432.14C301.3 429.16 315.93 424.3 329.79 417.69C329.95 417.62 330.11 417.54 330.27 417.47C330.93 413.26 331.26 409.01 331.26 404.75C331.28 387.04 325.46 369.82 314.7 355.75C311.72 351.88 308.41 348.27 304.81 344.97C289.9 331.33 270.43 323.78 250.23 323.8C238.5 323.82 226.94 321.04 216.51 315.68L216.49 315.68C202.76 308.61 191.57 297.43 184.48 283.71L184.48 283.68C188.58 272.93 190.67 261.51 190.65 250C190.65 282.83 217.37 309.52 250.23 309.52L250.89 309.52C283.25 308.93 309.37 282.47 309.37 250.01C309.35 238.49 311.44 227.08 315.54 216.32L315.54 216.29C320.21 203.95 327.41 192.71 336.68 183.32C340.03 179.88 343.64 176.72 347.48 173.84C363.97 161.43 384.06 154.74 404.7 154.77C406.29 154.77 407.87 154.82 409.46 154.89C393.7 128.58 371.71 106.55 345.43 90.73C345.49 92.23 345.54 93.73 345.54 95.24C345.57 115.86 338.86 135.93 326.45 152.4C322.69 149.45 318.76 146.72 314.67 144.24C325.44 130.17 331.26 112.95 331.24 95.24C331.23 90.91 330.89 86.58 330.21 82.31C329.23 76.22 327.55 70.27 325.21 64.57C313.34 35.71 285.27 15.17 252.35 14.31C251.64 14.29 250.92 14.29 250.21 14.29C249.49 14.29 248.78 14.29 248.06 14.31C228.06 14.46 208.16 17.18 188.84 22.38C107.98 44.14 44.16 107.9 22.38 188.69C8.45 205.15 0.56 225.87 0 247.42C1.36 111.4 111.49 1.38 247.63 0.02C248.49 0 249.35 0 250.21 0C251.07 0 251.93 0 252.78 0.02ZM336.68 316.7C339.67 312.82 342.4 308.76 344.86 304.53C354.41 287.95 359.43 269.14 359.42 250C359.42 248.08 359.55 246.16 359.79 244.26C364.26 209.69 404.47 192.93 432.17 214.08C429.19 198.86 424.3 184.07 417.62 170.08L417.61 170.08C413.34 169.4 409.02 169.06 404.7 169.06C386.98 169.03 369.74 174.85 355.65 185.6C351.77 188.57 348.16 191.88 344.86 195.48C331.21 210.36 323.65 229.82 323.67 250C323.69 261.72 320.9 273.27 315.54 283.7L315.54 283.72C308.49 297.38 297.37 308.52 283.73 315.6L283.95 315.68L283.98 315.68C296.25 320.31 307.43 327.44 316.8 336.62C324.25 330.85 330.93 324.16 336.68 316.7ZM404.7 219.05C387.59 219.05 373.72 232.9 373.72 250.01C373.72 250.37 373.71 250.74 373.71 251.1C374.1 261.75 379.93 271.46 389.16 276.8C409.8 288.74 435.63 273.86 435.66 250.01C435.66 249.56 435.65 249.11 435.65 248.67C434.92 232.1 421.28 219.05 404.7 219.05ZM355.65 314.41L355.64 314.42C369.73 325.17 386.96 330.98 404.67 330.96C409.01 330.95 413.33 330.61 417.61 329.93C423.7 328.95 429.66 327.27 435.37 324.93C464.25 313.07 484.82 285.03 485.68 252.15C485.7 251.43 485.7 250.72 485.7 250.01C485.7 249.29 485.7 248.58 485.68 247.86C485.52 227.88 482.81 207.99 477.6 188.7C455.88 108.14 392.35 44.51 311.8 22.57C327.21 35.58 338.09 53.15 342.87 72.74L342.93 73.02C378.9 92 408.28 121.43 427.19 157.44C430.22 163.17 432.94 169.06 435.37 175.08C445.03 198.88 449.99 224.32 449.95 250.01C449.95 255.15 449.06 260.25 447.34 265.09C435.67 297.94 392.82 305.84 370.21 279.31C367.21 291.7 362.3 303.54 355.65 314.41ZM315.52 216.32C311.42 227.07 309.33 238.49 309.35 250C309.35 217.17 282.63 190.48 249.77 190.48L249.11 190.48C216.75 191.07 190.63 217.53 190.63 249.99C190.65 261.51 188.56 272.92 184.46 283.68L184.46 283.71C179.79 296.05 172.59 307.29 163.32 316.68C159.97 320.12 156.36 323.28 152.52 326.16C136.03 338.57 115.94 345.26 95.3 345.23C93.72 345.23 92.13 345.18 90.54 345.11C106.31 371.42 128.29 393.45 154.57 409.27C154.51 407.77 154.47 406.26 154.47 404.76C154.43 384.14 161.14 364.07 173.55 347.6C177.31 350.56 181.24 353.28 185.33 355.77C174.56 369.83 168.74 387.05 168.77 404.76C168.77 409.09 169.11 413.42 169.79 417.69C170.77 423.78 172.45 429.73 174.79 435.43C186.66 464.29 214.74 484.83 247.65 485.69C248.36 485.71 249.08 485.71 249.79 485.71C250.51 485.71 251.22 485.71 251.94 485.69C271.94 485.54 291.84 482.82 311.16 477.62C392.02 455.86 455.84 392.1 477.62 311.31C491.55 294.85 499.45 274.13 500 252.58C498.64 388.6 388.52 498.62 252.37 499.98C251.51 500 250.65 500 249.79 500C248.93 500 248.08 500 247.22 499.98L246.31 499.95C110.78 497.88 1.38 388.14 0.03 252.57C0 251.71 0 250.85 0 249.99C0 249.14 0 248.28 0.03 247.42C1.24 204.45 31.04 167.61 72.81 157.42C78.62 156.03 84.56 155.17 90.54 154.88C92.13 154.81 93.73 154.76 95.33 154.76C115.96 154.73 136.04 161.42 152.53 173.82C158.69 165.91 165.79 158.79 173.69 152.62L173.53 152.41C161.11 135.94 154.41 115.87 154.44 95.25C154.44 93.74 154.48 92.23 154.55 90.72C128.27 106.54 106.28 128.57 90.51 154.88C84.54 155.17 78.6 156.03 72.78 157.42C91.79 121.25 121.36 91.71 157.55 72.74C163.29 69.72 169.19 66.99 175.21 64.57C199.03 54.91 224.5 49.96 250.21 50C255.38 50 260.52 50.89 265.4 52.62C298.2 64.31 306.05 107.12 279.52 129.69C269.92 127.36 260.08 126.18 250.21 126.19C261.33 126.22 271.61 120.28 277.14 110.64C289 89.97 274.03 64.22 250.21 64.28C248.39 64.28 246.59 64.31 244.78 64.36C246.44 64.32 248.1 64.3 249.77 64.3C238.65 64.26 228.37 70.2 222.83 79.85C210.98 100.52 225.94 126.27 249.77 126.2C272.5 126.19 294.81 132.43 314.23 144.25C318.32 146.73 322.25 149.46 326 152.41C334.02 158.63 341.22 165.83 347.45 173.84C343.62 176.72 340.01 179.88 336.66 183.32C327.83 171.88 316.85 162.27 304.34 155.03C287.74 145.48 268.92 140.47 249.77 140.49C247.86 140.49 245.95 140.36 244.06 140.12C209.51 135.73 192.68 95.58 213.76 67.86C198.7 70.84 184.07 75.7 170.21 82.31L169.73 82.53C169.07 86.74 168.74 90.99 168.74 95.25C168.72 112.96 174.54 130.18 185.3 144.25C188.28 148.12 191.59 151.73 195.19 155.03C210.1 168.67 229.57 176.22 249.77 176.2C261.5 176.18 273.06 178.96 283.49 184.32L283.51 184.32C297.25 191.39 308.43 202.57 315.52 216.29L315.52 216.32ZM157.07 426.99C121.1 408 91.72 378.57 72.81 342.56C69.78 336.83 67.06 330.94 64.63 324.92C54.97 301.12 50.02 275.68 50.05 249.99C50.07 215.14 87.82 193.39 117.98 210.84C122.45 213.43 126.45 216.76 129.79 220.69C132.79 208.3 137.7 196.46 144.35 185.59L144.36 185.58C130.27 174.83 113.04 169.02 95.33 169.04C90.99 169.05 86.67 169.39 82.39 170.07C76.3 171.05 70.34 172.72 64.63 175.07C35.75 186.93 15.18 214.97 14.32 247.85C14.3 248.57 14.3 249.28 14.3 249.99C14.3 250.71 14.3 251.42 14.32 252.14C14.48 272.12 17.19 292.01 22.4 311.3C44.13 391.86 107.65 455.49 188.2 477.43C172.79 464.42 161.91 446.85 157.14 427.26L157.07 426.99ZM82.39 329.92C86.66 330.6 90.98 330.94 95.3 330.94C113.03 330.97 130.26 325.15 144.35 314.4C148.23 311.43 151.84 308.12 155.14 304.52C168.79 289.64 176.35 270.18 176.33 249.99C176.31 238.28 179.1 226.72 184.46 216.3L184.46 216.28C191.51 202.62 202.63 191.48 216.27 184.4L216.05 184.32L216.02 184.32C203.75 179.69 192.58 172.56 183.2 163.38C171.87 172.17 162.34 183.07 155.15 195.47C145.59 212.05 140.57 230.86 140.59 249.99C140.57 284.83 102.85 306.59 72.69 289.16C71 288.18 69.38 287.1 67.83 285.92C70.81 301.14 75.7 315.92 82.39 329.92L82.39 329.92ZM64.35 251.33C65.41 275.16 91.86 288.91 111.97 276.08C120.88 270.39 126.27 260.56 126.28 249.99C126.28 249.63 126.29 249.26 126.29 248.9C125.43 225.06 99.08 211.1 78.87 223.77C69.84 229.43 64.36 239.33 64.35 249.99C64.35 250.44 64.35 250.89 64.35 251.33Z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://mercury.com/icon.svg"
    }
  },
  palette: ["#272735", "#5266EB", "#CDDDFF"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic registration 201 with the localhost callback"
  }
};

// src/catalog/metricool.json
var metricool_default = {
  slug: "metricool",
  name: "Metricool",
  publisher: "Metricool",
  category: "marketing",
  tagline: {
    en: "Social media scheduling and analytics",
    fr: "Planification et statistiques des réseaux"
  },
  description: {
    en: "Lets your agents read the statistics of your social networks and ad campaigns in Metricool, find the best times to post, and schedule, edit or publish posts on your behalf.",
    fr: "Vos agents lisent les statistiques de vos réseaux sociaux et campagnes publicitaires dans Metricool, trouvent les meilleurs horaires et programment, modifient ou publient des posts à votre place."
  },
  examples: {
    en: [
      "How did my Reels perform over the last month?",
      "Schedule this post on LinkedIn tomorrow at the best time",
      "List the posts already scheduled for this week"
    ],
    fr: [
      "Quels résultats ont eus mes Reels le mois dernier ?",
      "Programme ce post sur LinkedIn demain à la meilleure heure",
      "Liste les posts déjà programmés cette semaine"
    ]
  },
  mcp: {
    url: "https://ai.metricool.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://metricool.com",
    privacy: "https://metricool.com/privacy-policy/",
    terms: "https://metricool.com/legal-terms/"
  },
  registry: {
    proof: "publisher",
    evidence: "https://metricool.com/metricool-mcp-claude/"
  },
  icon: {
    monogram: "Mc",
    color: "#E7FF56",
    logo: {
      viewBox: "8.5 8.5 33 33",
      paths: [
        {
          d: "M23.598 23.7816C23.4663 22.8266 23.1427 21.9089 22.647 21.0846C21.9873 19.9538 21.0427 19.0192 19.9091 18.3758C18.7334 17.708 17.4035 17.3657 16.0544 17.3835C14.6189 17.3835 13.3252 17.7143 12.1733 18.3758C11.0358 19.0233 10.0835 19.9564 9.40875 21.0846C8.73528 22.229 8.39851 23.5342 8.39844 25.0004C8.39844 26.4665 8.73521 27.7718 9.40875 28.9161C10.0835 30.0443 11.0358 30.9774 12.1733 31.6249C13.3594 32.2907 14.6971 32.6327 16.0544 32.6172C17.3915 32.6332 18.7101 32.3006 19.8825 31.6517C20.2762 31.426 20.6495 31.166 20.9983 30.8746L26.4015 26.2316C26.5299 27.1795 26.8443 28.0921 27.3264 28.9161C28.0011 30.0443 28.9534 30.9774 30.0909 31.6249C31.2737 32.2716 32.5969 32.6125 33.9421 32.6172C35.2874 32.6219 36.6129 32.2902 37.8001 31.6517C38.9376 31.0042 39.8899 30.0711 40.5646 28.9429C41.2558 27.7807 41.6014 26.4665 41.6016 25.0004C41.6016 23.5342 41.2559 22.2289 40.5646 21.0846C39.9049 19.9538 38.9603 19.0192 37.8267 18.3758C36.651 17.708 35.3211 17.3657 33.972 17.3835C32.5365 17.3835 31.2428 17.7143 30.0909 18.3758C29.7087 18.5925 29.3464 18.8432 29.0085 19.1251C27.6443 20.2754 23.598 23.7816 23.598 23.7816ZM13.9544 28.8356C13.3472 28.4552 12.8517 27.9182 12.5189 27.28C12.1754 26.5707 12.0024 25.7897 12.0138 25.0004C12.0004 24.2194 12.1736 23.4466 12.5189 22.7475C12.8517 22.1093 13.3472 21.5723 13.9544 21.1919C14.5837 20.7959 15.3128 20.5911 16.0544 20.6019C16.7801 20.5861 17.4935 20.7917 18.1014 21.1919C18.705 21.5685 19.1929 22.1071 19.5103 22.7475C19.8726 23.4413 20.0554 24.2162 20.042 25.0004C20.0533 25.7928 19.8707 26.5758 19.5103 27.28C19.5035 27.2934 19.4958 27.3057 19.4889 27.319C19.1718 27.9425 18.6921 28.4669 18.1014 28.8356C17.8472 28.9977 17.573 29.1254 17.2859 29.2155C16.8871 29.34 16.4718 29.4018 16.0544 29.3988C15.3163 29.4101 14.5895 29.2152 13.9544 28.8356ZM37.4279 27.28C37.1105 27.9204 36.6226 28.459 36.019 28.8356C35.4051 29.2193 34.694 29.415 33.972 29.3988C33.2447 29.4174 32.527 29.2284 31.9016 28.8535C31.2761 28.4787 30.7682 27.9333 30.4365 27.28C30.0931 26.5707 29.92 25.7897 29.9314 25.0004C29.9186 24.2294 30.0875 23.4664 30.424 22.774C30.4284 22.7653 30.432 22.7562 30.4365 22.7475C30.7693 22.1093 31.2648 21.5723 31.872 21.1919C32.1401 21.0224 32.4285 20.8879 32.7303 20.7917C33.1319 20.6639 33.5508 20.5999 33.972 20.6019C34.6977 20.5861 35.4111 20.7917 36.019 21.1919C36.6226 21.5685 37.1105 22.1071 37.4279 22.7475C37.7902 23.4413 37.973 24.2162 37.9596 25.0004C37.9709 25.7928 37.7883 26.5758 37.4279 27.28Z",
          fill: "#2D1A29"
        }
      ],
      source: "https://metricool.com/"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/miro.json
var miro_default = {
  slug: "miro",
  name: "Miro",
  publisher: "Miro",
  category: "design",
  tagline: {
    en: "Boards, diagrams and sticky notes",
    fr: "Tableaux, diagrammes et post-it"
  },
  description: {
    en: "Lets your agents read your Miro boards and add to them: sticky notes, diagrams, frames and documents generated from a conversation.",
    fr: "Vos agents lisent vos tableaux Miro et y ajoutent des éléments : post-it, diagrammes, cadres et documents tirés d’une conversation."
  },
  examples: {
    en: [
      "Summarise the sticky notes of the retrospective board",
      "Draw the architecture we just discussed as a diagram",
      "Group the ideas of this board by theme"
    ],
    fr: [
      "Résume les post-it du tableau de la rétrospective",
      "Dessine en diagramme l’architecture dont on vient de parler",
      "Regroupe les idées de ce tableau par thème"
    ]
  },
  mcp: {
    url: "https://mcp.miro.com/",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://miro.com",
    privacy: "https://miro.com/legal/privacy-policy/",
    terms: "https://miro.com/legal/terms-of-service/"
  },
  registry: {
    name: "io.github.miroapp/mcp-server",
    proof: "documented",
    evidence: "https://github.com/miroapp/miro-ai"
  },
  icon: {
    monogram: "Mi",
    color: "#FFD02F",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M17.392 0H13.9L17 4.808 10.444 0H6.949l3.102 6.3L3.494 0H0l3.05 8.131L0 24h3.494L10.05 6.985 6.949 24h3.494L17 5.494 13.899 24h3.493L24 3.672 17.392 0z",
          fill: "#050038"
        }
      ],
      source: "https://simpleicons.org/?q=miro"
    }
  },
  palette: ["#FFD02F", "#FFE57F", "#050038"],
  reviewed: {
    on: "2026-11-04",
    probe: "oauth: 401 then metadata and dynamic client registration accepted"
  }
};

// src/catalog/mixpanel.json
var mixpanel_default = {
  slug: "mixpanel",
  name: "Mixpanel",
  publisher: "Mixpanel",
  category: "data",
  tagline: {
    en: "Events, funnels, retention and dashboards",
    fr: "Événements, entonnoirs, rétention et tableaux"
  },
  description: {
    en: "Lets your agents run Mixpanel queries (insights, funnels, flows, retention), and create, edit or delete dashboards, cohorts, metrics and event definitions, within your permissions. This address serves US data: EU and India projects use another one.",
    fr: "Vos agents lancent des requêtes Mixpanel (insights, entonnoirs, parcours, rétention) et créent, modifient ou suppriment tableaux de bord, cohortes, métriques et définitions d’événements, selon vos droits. Cette adresse sert les données US : UE et Inde en ont une autre."
  },
  examples: {
    en: [
      "Where do users drop out of the checkout funnel?",
      "Compare weekly active users by platform",
      "Build a dashboard for the onboarding metrics"
    ],
    fr: [
      "Où les utilisateurs abandonnent-ils l’entonnoir de paiement ?",
      "Compare les utilisateurs actifs par semaine selon la plateforme",
      "Crée un tableau de bord des indicateurs d’onboarding"
    ]
  },
  mcp: {
    url: "https://mcp.mixpanel.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://mixpanel.com",
    privacy: "https://mixpanel.com/legal/privacy-policy/",
    terms: "https://mixpanel.com/legal/terms-of-use/"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.mixpanel.com/docs/mcp"
  },
  icon: {
    monogram: "Mx",
    color: "#1B0B3B",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M6.967 9.996h3.053c-.763-.477-1.048-1.145-1.431-2.384L7.443 3.366C6.919 1.458 6.49.551 4.39.551H.004v1.145h.621c1.286 0 1.431.477 1.814 1.908L3.44 7.326c.524 1.814 1.337 2.67 3.53 2.67h-.003Zm7.06 0h3.053c2.194 0 2.956-.86 3.484-2.67l1.001-3.722c.382-1.431.57-1.908 1.814-1.908H24V.551h-4.34c-2.146 0-2.576.86-3.053 2.815l-1.145 4.246c-.384 1.286-.673 1.907-1.435 2.384Zm-4.007 4.008h4.007V9.996H10.02v4.008ZM0 23.449h4.39c2.1 0 2.529-.907 3.053-2.815l1.146-4.246c.383-1.239.668-1.907 1.431-2.384H6.967c-2.194 0-3.007.86-3.531 2.67l-1.001 3.722c-.383 1.431-.524 1.907-1.814 1.907H0v1.146Zm19.65 0h4.343v-1.146h-.622c-1.239 0-1.431-.476-1.814-1.907l-1.001-3.722c-.524-1.814-1.286-2.67-3.483-2.67h-3.046c.762.477 1.041 1.098 1.424 2.384l1.145 4.246c.477 1.955.907 2.815 3.054 2.815Z"
        }
      ],
      source: "https://simpleicons.org/?q=mixpanel"
    }
  },
  palette: [
    "#1B0B3B",
    "#7856FF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/mobbin.json
var mobbin_default = {
  slug: "mobbin",
  name: "Mobbin",
  publisher: "Mobbin",
  category: "design",
  tagline: {
    en: "Screens and flows from real apps",
    fr: "Écrans et parcours d’applications réelles"
  },
  description: {
    en: "Lets your agents search Mobbin’s library of real mobile and web screens and user flows, to design from what shipped products do: paywalls, checkouts, sign-up, settings. Mobbin reserves this access to its Pro and Team plans.",
    fr: "Vos agents cherchent dans la bibliothèque Mobbin d’écrans et de parcours mobiles et web réels, pour concevoir d’après ce que font les produits en ligne : paywalls, paiements, inscriptions, réglages. Mobbin réserve cet accès aux offres Pro et Team."
  },
  examples: {
    en: [
      "Show me how shipped apps design their paywall",
      "Compare the checkout flows of Airbnb and Booking.com",
      "How do other apps shorten their sign-up flow?"
    ],
    fr: [
      "Montre-moi comment des applications en ligne conçoivent leur paywall",
      "Compare les parcours de paiement d’Airbnb et de Booking.com",
      "Comment d’autres applications raccourcissent-elles leur inscription ?"
    ]
  },
  mcp: {
    url: "https://api.mobbin.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://mobbin.com",
    privacy: "https://mobbin.com/privacy",
    terms: "https://mobbin.com/terms"
  },
  registry: {
    name: "com.mobbin/mobbin",
    proof: "domain"
  },
  icon: {
    monogram: "Mo",
    color: "#000000",
    logo: {
      viewBox: "-0.01 -37.51 139.01 139.01",
      paths: [
        {
          d: "M28.31 0 67.4439 0 67.4439 15.9214 48.1695 47.315 32.569 63.9989 0 63.9841 0 29.9515Z M48.1695 64 48.1695 47.315 67.4439 15.9214 67.4439 15.9214 82.6881 0 116.593 0 116.593 26.1874 99.1163 48.208 84.3504 64Z M99.1163 64 99.1163 46.2875 116.593 26.1874 139 26.1874 139 64Z"
        }
      ],
      source: "https://mobbin.com"
    }
  },
  palette: [
    "#000000",
    "#FFFFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted on 2026-12-26"
  }
};

// src/catalog/monday.json
var monday_default = {
  slug: "monday",
  name: "monday.com",
  publisher: "monday.com",
  category: "productivity",
  tagline: {
    en: "Boards, items and updates",
    fr: "Tableaux, éléments et mises à jour"
  },
  description: {
    en: "Lets your agents read your monday.com boards, create and update items, and post updates for your team.",
    fr: "Vos agents lisent vos tableaux monday.com, créent et mettent à jour des éléments, et publient des mises à jour pour votre équipe."
  },
  examples: {
    en: [
      "What items of the launch board are late?",
      "Create an item for each task of this list",
      "Post an update on the status of this item"
    ],
    fr: [
      "Quels éléments du tableau de lancement sont en retard ?",
      "Crée un élément pour chaque tâche de cette liste",
      "Publie une mise à jour sur l’état de cet élément"
    ]
  },
  mcp: {
    url: "https://mcp.monday.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://monday.com",
    privacy: "https://monday.com/l/privacy/privacy-policy/",
    terms: "https://monday.com/l/legal/tos/"
  },
  registry: {
    name: "com.monday/monday.com",
    proof: "domain"
  },
  icon: {
    monogram: "Mo",
    color: "#FFFFFF",
    logo: {
      viewBox: "14 15 94 94",
      paths: [
        {
          d: "M26.1249 89.4621C21.8937 89.4583 17.9979 87.255 15.9501 83.7076C13.9023 80.1603 14.0251 75.8276 16.2707 72.3919L37.2233 40.3436C39.3754 36.854 43.3343 34.7579 47.5633 34.869C51.7924 34.9801 55.6255 37.2808 57.5748 40.8782C59.5241 44.4755 59.2826 48.803 56.9441 52.1807L36.0039 84.229C33.8741 87.4897 30.1398 89.4678 26.1249 89.4621Z",
          fill: "#FB275D"
        },
        {
          d: "M61.8246 89.462C57.6004 89.4582 53.711 87.2602 51.6665 83.7213C49.6221 80.1823 49.7446 75.86 51.9865 72.4324L72.8986 40.4602C75.017 36.9197 78.9898 34.7734 83.2506 34.8677C87.5114 34.962 91.3764 37.2816 93.3217 40.912C95.2669 44.5424 94.9803 48.901 92.5748 52.2692L71.6627 84.2414C69.541 87.4872 65.8241 89.4596 61.8246 89.462V89.462Z",
          fill: "#FFCC00"
        },
        {
          d: "M96.6298 89.5272C103.029 89.5272 108.217 84.3486 108.217 77.9605C108.217 71.5723 103.029 66.3937 96.6298 66.3937C90.2306 66.3937 85.043 71.5723 85.043 77.9605C85.043 84.3486 90.2306 89.5272 96.6298 89.5272Z",
          fill: "#00CA72"
        }
      ],
      source: "https://monday.com"
    }
  },
  reviewed: {
    on: "2026-11-04",
    probe: "oauth: 401 then metadata and dynamic client registration accepted"
  }
};

// src/catalog/monid.json
var monid_default = {
  slug: "monid",
  name: "Monid",
  publisher: "Monid",
  category: "automation",
  tagline: {
    en: "Paid data tools behind a single balance",
    fr: "Des outils de données payants sur un seul solde"
  },
  description: {
    en: "Lets your agents discover, inspect and run thousands of third-party data and AI endpoints through Monid: web scraping, search, company and people data, social and market data. Each run is paid from your prepaid Monid balance.",
    fr: "Vos agents découvrent, examinent et appellent avec Monid des milliers de services tiers de données et d’IA : extraction web, recherche, données sur les entreprises et les personnes, réseaux sociaux, marchés. Chaque appel est payé sur votre solde Monid prépayé."
  },
  examples: {
    en: [
      "Which tool can verify an email address, and what does a call cost?",
      "Get the latest public posts of this account",
      "Find the company data behind this domain"
    ],
    fr: [
      "Quel outil peut vérifier une adresse e-mail, et combien coûte un appel ?",
      "Récupère les dernières publications publiques de ce compte",
      "Trouve les données d’entreprise derrière ce domaine"
    ]
  },
  mcp: {
    url: "https://mcp.monid.ai/v1",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://monid.ai",
    privacy: "https://monid.ai/legal/privacy",
    terms: "https://monid.ai/legal/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://monid.ai/index.md"
  },
  icon: {
    monogram: "Mo",
    color: "#0016D7",
    logo: {
      viewBox: "0 0 120 120",
      paths: [
        {
          d: "M68 44.6777L70 0.824707C66.7578 0.282227 63.4268 0 60.0303 0C56.6123 0 53.2617 0.285645 50 0.834473L52 44.6816L10.0078 20.8594C5.7666 25.9844 2.36133 31.8257 0 38.1753L45.001 60L0 83C2.36133 89.3496 5.7666 95.1909 10.0078 100.316L52 75.3184L50 119.166C53.2617 119.714 56.6123 120 60.0303 120C63.4268 120 66.7578 119.718 70 119.175L68 75.3228L109.982 100.509C111.691 98.4463 113.265 96.2671 114.689 93.9854L116.758 90.4019C117.22 89.5332 117.661 88.6514 118.082 87.7578C118.781 86.2705 119.422 84.75 120 83.1992L75 60L120 37.3101C119.104 34.9062 118.06 32.5757 116.876 30.3291L114.556 26.3101C113.167 24.106 111.638 21.9985 109.982 20L68 44.6777Z"
        }
      ],
      source: "https://monid.ai/favicon.svg"
    }
  },
  palette: [
    "#0016D7",
    "#5A66F5"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic client registration accepted (201) for the local redirect address"
  }
};

// src/catalog/mural.json
var mural_default = {
  slug: "mural",
  name: "Mural",
  publisher: "Mural",
  category: "design",
  tagline: {
    en: "Shared whiteboards for teams",
    fr: "Tableaux blancs partagés en équipe"
  },
  description: {
    en: "Lets your agents read your Mural boards and write on them: add and organise content, turn research or meeting notes into themes, and prepare workshop boards. What the agent writes is visible to everyone who shares the board.",
    fr: "Vos agents lisent vos tableaux Mural et y écrivent : ajouter et organiser du contenu, classer par thèmes des notes de recherche ou de réunion, préparer un tableau d’atelier. Ce que l’agent écrit est visible de tous ceux qui partagent le tableau."
  },
  examples: {
    en: [
      "Group the feedback of this board by theme",
      "Prepare a workshop board from this problem statement",
      "Summarise the decisions noted on our planning board"
    ],
    fr: [
      "Regroupe par thème les retours de ce tableau",
      "Prépare un tableau d’atelier à partir de ce problème",
      "Résume les décisions notées sur notre tableau de planification"
    ]
  },
  mcp: {
    url: "https://mcp-canvas.mural.co/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.mural.co",
    privacy: "https://www.mural.co/terms/privacy-statement",
    terms: "https://www.mural.co/terms/terms-of-service"
  },
  registry: {
    name: "co.mural/mural",
    proof: "domain"
  },
  icon: {
    monogram: "Mu",
    color: "#FF4B4B",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M20.53 8.118H24v13.258h-3.47V8.118zM5.497 6.094A2.03 2.03 0 0 1 7.524 8.12h3.47a5.503 5.503 0 0 0-5.497-5.497A5.503 5.503 0 0 0 0 8.121h3.47a2.03 2.03 0 0 1 2.027-2.027zm2.027 15.285 3.47-.002V8.12h-3.47v13.258zm8.952-.005v-3.468h-3.47l-2.013.001v3.47l5.483-.003zm0-13.256a2.03 2.03 0 0 1 2.027-2.027V2.62a5.503 5.503 0 0 0-5.497 5.497v9.788h3.47V8.118zm4.055 0H24a5.503 5.503 0 0 0-5.497-5.497v3.47a2.03 2.03 0 0 1 2.027 2.027zM0 21.378h3.47V8.122H0V21.38z"
        }
      ],
      source: "https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/mural.svg"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted on 2026-12-26"
  }
};

// src/catalog/navan.json
var navan_default = {
  slug: "navan",
  name: "Navan",
  publisher: "Navan",
  category: "business",
  tagline: {
    en: "Business travel and expenses",
    fr: "Déplacements professionnels et notes de frais"
  },
  description: {
    en: "Lets your agents read your Navan transactions, receipts and trips, and create, edit and submit expenses, within your Navan role. Your company admin must first enable MCP in Navan.",
    fr: "Vos agents lisent vos transactions, justificatifs et voyages Navan, et créent, modifient et soumettent des notes de frais, selon votre rôle Navan. Un administrateur de votre entreprise doit d’abord activer MCP dans Navan."
  },
  examples: {
    en: [
      "Which of my expenses are still missing a receipt?",
      "Create a draft expense from this receipt",
      "Submit the draft expenses of my last trip"
    ],
    fr: [
      "Quelles dépenses n’ont pas encore de justificatif ?",
      "Crée une note de frais en brouillon à partir de ce reçu",
      "Soumets les brouillons de frais de mon dernier voyage"
    ]
  },
  mcp: {
    url: "https://mcp.navan.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://navan.com",
    privacy: "https://navan.com/privacy",
    terms: "https://navan.com/terms-of-use"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.navan.com/mcp/"
  },
  icon: {
    monogram: "Nv",
    color: "#5901DE",
    logo: {
      viewBox: "-0.5 0.5 14 14",
      paths: [
        {
          d: "M12.1818 14.3658H9.4395C9.28923 5.34118 8.91357 3.13344 7.71145 3.13344C6.07732 3.13344 4.63103 8.22674 3.05325 14.3658H0.61145V0.808896H3.29743V7.00607C4.4432 3.3265 5.79558 0.615234 8.1059 0.615234C11.4493 0.615234 12.0128 4.83706 12.1818 14.3658Z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://navan.com/"
    }
  },
  palette: [
    "#5901DE",
    "#DF81FE"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/neon.json
var neon_default = {
  slug: "neon",
  name: "Neon",
  publisher: "Neon",
  category: "data",
  tagline: {
    en: "Serverless Postgres and branches",
    fr: "Postgres serverless et branches"
  },
  description: {
    en: "Lets your agents manage your Neon projects: create database branches, run SQL, compare schemas and prepare migrations on a branch before they reach production.",
    fr: "Vos agents gèrent vos projets Neon : créer des branches de base, lancer du SQL, comparer des schémas et préparer des migrations sur une branche avant la production."
  },
  examples: {
    en: [
      "Create a branch of the main database to test a migration",
      "Describe the schema of the orders table",
      "Which queries are the slowest on this branch?"
    ],
    fr: [
      "Crée une branche de la base principale pour tester une migration",
      "Décris le schéma de la table orders",
      "Quelles requêtes sont les plus lentes sur cette branche ?"
    ]
  },
  mcp: {
    url: "https://mcp.neon.tech/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://neon.com",
    privacy: "https://neon.com/privacy-policy",
    terms: "https://neon.com/terms-of-service"
  },
  registry: {
    name: "com.neon/mcp",
    proof: "documented",
    evidence: "https://neon.com/docs/ai/neon-mcp-server"
  },
  icon: {
    monogram: "Ne",
    color: "#0C0D0D",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M24 0V24l-9.365-8.045V24H0V0ZM2.942 21.087h8.751V9.563l9.365 8.204V2.919L2.942 2.914Z",
          fill: "#34D59A"
        }
      ],
      source: "https://simpleicons.org/?q=neon"
    }
  },
  palette: ["#0C0D0D", "#34D59A", "#00E599"],
  reviewed: {
    on: "2026-11-04",
    probe: "oauth: 401 then metadata and dynamic client registration accepted"
  }
};

// src/catalog/northbeam.json
var northbeam_default = {
  slug: "northbeam",
  name: "Northbeam",
  publisher: "Northbeam",
  category: "marketing",
  tagline: {
    en: "Marketing attribution and ad performance",
    fr: "Attribution marketing et performance des pubs"
  },
  description: {
    en: "Lets your agents query your Northbeam data: ad spend, attributed revenue and campaign performance across channels. The connection is read-only: nothing changes in Northbeam.",
    fr: "Vos agents interrogent vos données Northbeam : dépenses publicitaires, revenu attribué et performance des campagnes par canal. La connexion est en lecture seule : rien ne change dans Northbeam."
  },
  examples: {
    en: [
      "Which channels brought the most revenue last week?",
      "Compare the return on ad spend of my campaigns",
      "Summarise this month’s performance against last month"
    ],
    fr: [
      "Quels canaux ont rapporté le plus la semaine dernière ?",
      "Compare le retour sur dépense publicitaire de mes campagnes",
      "Résume la performance du mois face au mois précédent"
    ]
  },
  mcp: {
    url: "https://mcp.northbeam.io",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.northbeam.io",
    privacy: "https://www.northbeam.io/privacy",
    terms: "https://www.northbeam.io/terms-conditions"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.northbeam.io/docs/connect-northbeam-to-ai-agent"
  },
  icon: {
    monogram: "Nb",
    color: "#161616",
    logo: {
      viewBox: "0 -11.25 60.25 60.25",
      paths: [
        {
          d: "M60.1613 0.712891H56.017L45.3846 22.0078L41.5457 18.1309L50.2285 0.737789L50.1752 0.712891H46.0309L38.7438 15.3067L35.5832 12.1162L41.2652 0.737789L41.2084 0.712891H37.0641L29.4361 15.9932L24.404 10.914H22.0815L19.8442 15.3601L15.4371 10.914H13.1146L0 37H4.21885L14.9115 15.7407L18.058 18.917L8.96328 37H13.1821L20.8564 21.7411L24.681 25.6039L18.9493 37H23.1682L30.4979 22.424L35.0718 27.0372H37.0996L39.7666 21.6984L45.0614 27.0408H47.0892L60.2181 0.741346L60.1613 0.712891ZM25.7555 22.0067L22.6445 18.8661L24.2213 15.7324L27.3251 18.8625L25.7555 22.0067ZM32.2852 18.8661L35.396 22.0067L36.9657 18.8625L33.8619 15.7324L32.2852 18.8661Z"
        }
      ],
      source: "https://www.northbeam.io/"
    }
  },
  palette: [
    "#161616",
    "#FFFFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/notion.json
var notion_default = {
  slug: "notion",
  name: "Notion",
  publisher: "Notion",
  category: "productivity",
  tagline: {
    en: "Pages, databases and notes",
    fr: "Pages, bases de données et notes"
  },
  description: {
    en: "Lets your agents search your Notion workspace, read and write pages, and add or update entries of your databases.",
    fr: "Vos agents cherchent dans votre espace Notion, lisent et écrivent des pages, et ajoutent ou modifient des entrées de vos bases de données."
  },
  examples: {
    en: [
      "Find our notes about the pricing decision",
      "Add this meeting summary to the team wiki",
      "List the tasks of the roadmap database due this month"
    ],
    fr: [
      "Retrouve nos notes sur la décision de prix",
      "Ajoute ce compte rendu de réunion au wiki de l’équipe",
      "Liste les tâches de la base roadmap prévues ce mois-ci"
    ]
  },
  mcp: {
    url: "https://mcp.notion.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.notion.com",
    privacy: "https://www.notion.com/trust/privacy-policy",
    terms: "https://www.notion.so/notion/Terms-and-Privacy-28ffdd083dc3473e9c2da6ec011b58ac"
  },
  registry: {
    name: "com.notion/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "N",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M4.459 4.208c.746.606 1.026.56 2.428.466l13.215-.793c.28 0 .047-.28-.046-.326L17.86 1.968c-.42-.326-.981-.7-2.055-.607L3.01 2.295c-.466.046-.56.28-.374.466zm.793 3.08v13.904c0 .747.373 1.027 1.214.98l14.523-.84c.841-.046.935-.56.935-1.167V6.354c0-.606-.233-.933-.748-.887l-15.177.887c-.56.047-.747.327-.747.933zm14.337.745c.093.42 0 .84-.42.888l-.7.14v10.264c-.608.327-1.168.514-1.635.514-.748 0-.935-.234-1.495-.933l-4.577-7.186v6.952L12.21 19s0 .84-1.168.84l-3.222.186c-.093-.186 0-.653.327-.746l.84-.233V9.854L7.822 9.76c-.094-.42.14-1.026.793-1.073l3.456-.233 4.764 7.279v-6.44l-1.215-.139c-.093-.514.28-.887.747-.933zM1.936 1.035l13.31-.98c1.634-.14 2.055-.047 3.082.7l4.249 2.986c.7.513.934.653.934 1.213v16.378c0 1.026-.373 1.634-1.68 1.726l-15.458.934c-.98.047-1.448-.093-1.962-.747l-3.129-4.06c-.56-.747-.793-1.306-.793-1.96V2.667c0-.839.374-1.54 1.447-1.632z",
          fill: "#000000"
        }
      ],
      source: "https://simpleicons.org/?q=notion"
    }
  },
  reviewed: {
    on: "2026-11-04",
    probe: "oauth: 401 then metadata and dynamic client registration accepted"
  }
};

// src/catalog/openart.json
var openart_default = {
  slug: "openart",
  name: "OpenArt",
  publisher: "OpenArt",
  category: "design",
  tagline: {
    en: "AI images and videos",
    fr: "Images et vidéos par IA"
  },
  description: {
    en: "Lets your agents generate images, videos and audio with the models OpenArt offers, find your past creations, and follow ready-made skills for ad videos. Generations spend the credits of your OpenArt account.",
    fr: "Vos agents génèrent des images, des vidéos et de l’audio avec les modèles proposés par OpenArt, retrouvent vos créations et suivent des scénarios prêts à l’emploi pour les vidéos publicitaires. Les générations consomment les crédits de votre compte OpenArt."
  },
  examples: {
    en: [
      "Create a 30-second ad video for my product",
      "Make several versions of this ad that differ only in the opening",
      "Find the images I generated last week"
    ],
    fr: [
      "Crée une vidéo publicitaire de 30 secondes pour mon produit",
      "Fais plusieurs versions de cette publicité qui ne changent que l’accroche",
      "Retrouve les images que j’ai générées la semaine dernière"
    ]
  },
  mcp: {
    url: "https://mcp.openart.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://openart.ai",
    privacy: "https://openart.ai/privacy/",
    terms: "https://openart.ai/terms/"
  },
  registry: {
    proof: "publisher",
    evidence: "https://openart.ai/mcp/"
  },
  icon: {
    monogram: "OA",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 -6.27 31.24 31.24",
      paths: [
        {
          d: "M22.3954 3.8838e-06C24.7301 0.00180874 26.9693 0.984863 28.6241 2.73453C30.279 4.48423 31.215 6.85846 31.2278 9.33878C31.2216 11.1585 30.7176 12.937 29.7773 14.458C28.837 15.9789 27.5008 17.1768 25.9314 17.9056C24.3619 18.6345 22.6268 18.8631 20.9373 18.5635C19.2479 18.2639 17.6767 17.449 16.4153 16.2181C14.8633 14.8422 13.3037 13.4859 11.7367 12.1489L13.9805 10.2469C16.1692 12.1112 18.0664 13.7588 18.8143 14.3986C19.8426 15.2154 21.092 15.6569 22.3759 15.6574C25.5844 15.6574 28.427 12.8128 28.372 9.33878C28.3611 8.16598 28.0455 7.01913 27.46 6.02487C26.8745 5.0306 26.0416 4.22742 25.0536 3.70405C24.0657 3.18071 22.9609 2.95756 21.8611 3.05899C20.7612 3.16042 19.7091 3.58257 18.8208 4.27896C14.0614 8.47538 9.15308 12.5342 4.30624 16.6068C2.34419 18.0756 0.0194258 16.6308 0.0194258 14.199C-0.00647521 10.9657 -0.00647529 7.73473 0.0194258 4.50605C0.0259012 2.06388 2.34747 0.601992 4.31274 2.06386L9.59987 6.61442L7.41434 8.49267L2.85897 4.67458C2.83523 7.78861 2.83523 10.8981 2.85897 14.003C7.4274 10.2193 11.9699 6.39085 16.4282 2.46964C18.0547 0.879501 20.185 -0.00213532 22.3954 3.8838e-06Z"
        }
      ],
      source: "https://openart.ai/mcp/"
    }
  },
  palette: [
    "#0B090C",
    "#FB23C2",
    "#FF82DB"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted on 2026-12-26"
  }
};

// src/catalog/openpanel.json
var openpanel_default = {
  slug: "openpanel",
  name: "OpenPanel",
  publisher: "OpenPanel",
  category: "data",
  tagline: {
    en: "Web and product analytics",
    fr: "Statistiques web et produit"
  },
  description: {
    en: "Lets your agents query your OpenPanel analytics: events, funnels, retention, profiles and saved reports; with a root client they can also manage dashboards. Connects with the MCP token of a read or root API client.",
    fr: "Vos agents interrogent vos analytics OpenPanel : événements, entonnoirs, rétention, profils et rapports ; avec un client root, ils gèrent aussi les tableaux de bord. La connexion se fait avec le jeton MCP d’un client d’API en lecture ou root."
  },
  examples: {
    en: [
      "Which pages had the most visitors this week?",
      "Show the sign-up funnel for the last 30 days",
      "Run the report on my main dashboard"
    ],
    fr: [
      "Quelles pages ont eu le plus de visiteurs cette semaine ?",
      "Montre l’entonnoir d’inscription des 30 derniers jours",
      "Exécute le rapport de mon tableau de bord principal"
    ]
  },
  mcp: {
    url: "https://api.openpanel.dev/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "key",
    header: "Authorization",
    prefix: "Bearer ",
    help_url: "https://openpanel.dev/docs/mcp",
    label: {
      en: "OpenPanel MCP token",
      fr: "Jeton MCP OpenPanel"
    }
  },
  links: {
    website: "https://openpanel.dev",
    privacy: "https://openpanel.dev/privacy",
    terms: "https://openpanel.dev/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://openpanel.dev/docs/mcp"
  },
  icon: {
    monogram: "Op",
    color: "#161616",
    logo: {
      viewBox: "0 -12.75 60.25 60.25",
      paths: [
        {
          d: "M14.212 0C6.36293 0 0 6.36293 0 14.212V20.02C0 27.8691 6.36293 34.232 14.212 34.232C22.0611 34.232 28.424 27.8691 28.424 20.02V14.212C28.424 6.36293 22.0611 0 14.212 0ZM14.2379 8.35999C11.3805 8.35999 9.06419 10.6763 9.06419 13.5337V20.6971C9.06419 23.5545 11.3805 25.8708 14.2379 25.8708C17.0953 25.8708 19.4116 23.5545 19.4116 20.6971V13.5337C19.4116 10.6763 17.0953 8.35999 14.2379 8.35999Z"
        },
        {
          d: "M39.201 0.368h0a5.174 5.174 0 0 1 5.174 5.174v23.878a5.174 5.174 0 0 1 -5.174 5.174h-0a5.174 5.174 0 0 1 -5.174 -5.174v-23.878a5.174 5.174 0 0 1 5.174 -5.174z"
        },
        {
          d: "M55.12 0.368h0a5.174 5.174 0 0 1 5.174 5.174v7.163a5.174 5.174 0 0 1 -5.174 5.174h-0a5.174 5.174 0 0 1 -5.174 -5.174v-7.163a5.174 5.174 0 0 1 5.174 -5.174z"
        }
      ],
      source: "https://openpanel.dev/"
    }
  },
  palette: [
    "#161616",
    "#FFFFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "key: anonymous initialize refused (401), a key is expected"
  }
};

// src/catalog/opusclip.json
var opusclip_default = {
  slug: "opusclip",
  name: "OpusClip",
  publisher: "OpusClip",
  category: "design",
  tagline: {
    en: "Short clips from long videos",
    fr: "Des clips courts à partir de longues vidéos"
  },
  description: {
    en: "Lets your agents cut long videos into short clips, edit their captions and framing, and schedule or publish them to your connected social accounts. The agent can post publicly, cancel scheduled posts and disconnect an account; several actions spend OpusClip credits.",
    fr: "Vos agents découpent de longues vidéos en clips courts, retouchent sous-titres et cadrage, et les programment ou les publient sur vos comptes sociaux reliés. L’agent peut publier, annuler une publication programmée et déconnecter un compte ; plusieurs actions coûtent des crédits."
  },
  examples: {
    en: [
      "Make clips out of this YouTube video",
      "Fix the captions of my best clip and remove the filler words",
      "Schedule this clip for tomorrow at 9am on my connected account"
    ],
    fr: [
      "Fais des clips à partir de cette vidéo YouTube",
      "Corrige les sous-titres de mon meilleur clip et retire les hésitations",
      "Programme ce clip demain à 9 h sur mon compte relié"
    ]
  },
  mcp: {
    url: "https://mcp.opus.pro/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.opus.pro",
    privacy: "https://www.opus.pro/privacy-policy",
    terms: "https://www.opus.pro/terms-of-service"
  },
  registry: {
    name: "io.github.opus-pro/opusclip",
    proof: "documented",
    evidence: "https://help.opus.pro/api-reference/agent-setup.md"
  },
  icon: {
    monogram: "Op",
    color: "#0E1015",
    logo: {
      viewBox: "-0.05 0 24 24",
      paths: [
        {
          d: "M11.954 3.817c-4.49 0-8.132 3.644-8.152 8.146v12H0V12C0 5.373 5.352 0 11.954 0s11.953 5.373 11.953 12-5.351 12-11.953 12a12 12 0 0 1-1.718-.123v-3.876q.831.181 1.718.182c4.502 0 8.152-3.663 8.152-8.183s-3.65-8.183-8.152-8.183"
        },
        {
          d: "M5.118 24V11.995c0-3.79 3.062-6.857 6.836-6.857 3.773 0 6.836 3.068 6.836 6.857s-3.063 6.857-6.836 6.857c-.594 0-1.17-.076-1.718-.218V14.5c.488.337 1.08.534 1.718.534a3.037 3.037 0 0 0 3.034-3.04 3.037 3.037 0 0 0-3.034-3.04 3.037 3.037 0 0 0-3.034 3.008V24z"
        }
      ],
      source: "https://www.opus.pro"
    }
  },
  palette: [
    "#0E1015",
    "#6723FF",
    "#D1FF05"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted on 2026-12-26"
  }
};

// src/catalog/otter.json
var otter_default = {
  slug: "otter",
  name: "Otter.ai",
  publisher: "Otter.ai",
  category: "productivity",
  tagline: {
    en: "Search and read your meeting transcripts",
    fr: "Cherchez et lisez vos transcriptions de réunion"
  },
  description: {
    en: "Lets your agents search your Otter meetings and read their full transcripts and summaries. The tools only read: they create, change and delete nothing.",
    fr: "Vos agents cherchent dans vos réunions Otter et lisent les transcriptions complètes et les résumés. Les outils ne font que lire : ils ne créent, ne modifient et ne suppriment rien."
  },
  examples: {
    en: [
      "Which meetings mentioned the budget this month?",
      "Give me the action points from Monday’s call"
    ],
    fr: [
      "Quelles réunions ont parlé du budget ce mois-ci ?",
      "Donne-moi les points d’action de l’appel de lundi"
    ]
  },
  mcp: {
    url: "https://mcp.otter.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://otter.ai",
    privacy: "https://otter.ai/privacy-policy",
    terms: "https://otter.ai/terms-of-service"
  },
  registry: {
    proof: "publisher",
    evidence: "https://help.otter.ai/api/v2/help_center/en-us/articles/35287607569687.json"
  },
  icon: {
    monogram: "Ot",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 -17.15 56.11 56.11",
      paths: [
        {
          d: "M36.171 0.305C34.636 0.305 33.387 1.553 33.387 3.088L33.387 18.711C33.387 20.246 34.636 21.495 36.171 21.495C37.706 21.495 38.955 20.246 38.955 18.711L38.955 3.088C38.955 1.553 37.706 0.305 36.171 0.305ZM30.372 3.089C30.372 1.553 29.124 0.305 27.589 0.305C26.053 0.305 24.805 1.553 24.805 3.089L24.805 18.711C24.805 20.246 26.053 21.495 27.589 21.495C29.124 21.495 30.372 20.246 30.372 18.711L30.372 3.089ZM44.747 7.352C43.212 7.352 41.963 8.6 41.963 10.135L41.963 11.975C41.963 13.51 43.212 14.759 44.747 14.759C46.282 14.759 47.531 13.51 47.531 11.975L47.531 10.135C47.531 8.6 46.282 7.352 44.747 7.352ZM53.323 4.289C51.788 4.289 50.539 5.538 50.539 7.073L50.539 14.73C50.539 16.265 51.788 17.514 53.323 17.514C54.858 17.514 56.107 16.265 56.107 14.73L56.107 7.073C56.107 5.538 54.858 4.289 53.323 4.289ZM10.9 0C4.888 0 0 4.891 0 10.899C0 16.907 4.892 21.799 10.9 21.799C16.907 21.799 21.799 16.907 21.799 10.899C21.799 4.891 16.907 0 10.9 0ZM10.91 16.489C7.79 16.489 5.249 13.948 5.249 10.828C5.249 7.708 7.79 5.167 10.91 5.167C14.031 5.167 16.571 7.708 16.571 10.828C16.571 13.948 14.031 16.489 10.91 16.489Z",
          fill: "#007AFF"
        }
      ],
      source: "https://otter.ai"
    }
  },
  palette: [
    "#007AFF",
    "#FFFFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/outer.json
var outer_default = {
  slug: "outer",
  name: "Outer",
  publisher: "Outer",
  category: "code",
  tagline: {
    en: "Host the apps your agent builds",
    fr: "Héberger les applications que construit votre agent"
  },
  description: {
    en: "Lets your agents create, deploy and manage small web apps hosted by Outer, with database, sign-in and email. An app they publish is reachable by link; they can invite collaborators by email and delete an app for good.",
    fr: "Vos agents créent, déploient et gèrent de petites applications web hébergées par Outer, avec base de données, connexion et e-mail. Une application publiée est accessible par lien ; ils peuvent inviter par e-mail et supprimer définitivement."
  },
  examples: {
    en: [
      "Make an RSVP page for my event",
      "List my apps and their addresses",
      "Why did the last deploy of this app fail?"
    ],
    fr: [
      "Fais une page de réponse à mon invitation",
      "Liste mes applications et leurs adresses",
      "Pourquoi le dernier déploiement de cette application a-t-il échoué ?"
    ]
  },
  mcp: {
    url: "https://outer.now/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://outer.now",
    privacy: "https://outer.now/privacy",
    terms: "https://outer.now/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://outer.now/docs"
  },
  icon: {
    monogram: "Ou",
    color: "#F5F3FF",
    logo: {
      viewBox: "47.309 53.88 343.46 343.46",
      paths: [
        {
          d: "M309.039,381.495C240.211,421.232,144.004,383.645,94.331,297.610C44.659,211.575,60.211,109.463,129.039,69.725C197.867,29.988,294.074,67.575,343.746,153.610C393.419,239.645,377.867,341.757,309.039,381.495M290.752,347.213C344.284,316.306,356.381,236.885,317.746,169.969C279.113,103.053,204.284,73.819,150.752,104.726C97.219,135.633,85.123,215.053,123.757,281.969C162.391,348.885,237.219,378.120,290.752,347.213",
          fill: "#4634FF"
        },
        {
          d: "M129.039,381.495C60.211,341.757,44.659,239.645,94.331,153.610C144.004,67.576,240.211,29.988,309.039,69.726C377.867,109.464,393.419,211.576,343.747,297.610C294.074,383.645,197.867,421.233,129.039,381.495M149.584,348.517C203.117,379.424,277.945,350.189,316.579,283.273C355.213,216.357,343.117,136.937,289.584,106.030C236.052,75.122,161.223,104.357,122.590,171.273C83.955,238.189,96.052,317.610,149.584,348.517",
          fill: "#34A5FF"
        }
      ],
      source: "https://outer.now/favicon.svg"
    }
  },
  palette: [
    "#4634FF",
    "#34A5FF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: anonymous initialize 200, OAuth metadata; one dynamic client registration as TIMON accepted (201)"
  }
};

// src/catalog/pandadoc.json
var pandadoc_default = {
  slug: "pandadoc",
  name: "PandaDoc",
  publisher: "PandaDoc",
  category: "business",
  tagline: {
    en: "Documents, quotes and e-signatures",
    fr: "Documents, devis et signatures électroniques"
  },
  description: {
    en: "Lets your agents find your PandaDoc documents and templates, create documents and quotes, send them for signature and remind recipients. They can also delete templates and catalog items. Accounts hosted in the EU use another address and cannot connect here.",
    fr: "Vos agents retrouvent vos documents et modèles PandaDoc, créent documents et devis, les envoient en signature et relancent les destinataires. Ils peuvent aussi supprimer des modèles et des articles du catalogue. Les comptes hébergés dans l’UE ont une autre adresse et ne se connectent pas ici."
  },
  examples: {
    en: [
      "Which documents are still waiting for a signature?",
      "Create a proposal for this client from our template",
      "Remind those who have not signed the contract yet"
    ],
    fr: [
      "Quels documents attendent encore une signature ?",
      "Prépare une proposition pour ce client depuis notre modèle",
      "Relance ceux qui n’ont pas encore signé le contrat"
    ]
  },
  mcp: {
    url: "https://mcp.pandadoc.com/v1/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.pandadoc.com",
    privacy: "https://www.pandadoc.com/legal/privacy-notice/",
    terms: "https://www.pandadoc.com/legal/master-services-agreement/"
  },
  registry: {
    name: "com.pandadoc.mcp/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Pd",
    color: "#248567",
    logo: {
      viewBox: "3 3 24 24",
      paths: [
        { d: "m22 10.99-.08.04c-.64-.53-1.47-.87-2.53-.87-1.36 0-2.61.49-3.44 1.48l1.29 1.37c.64-.61 1.32-.95 2.19-.95 1.63.04 2.68 1.29 2.68 2.97S21.01 18 19.35 18c-4.16 0-2.99-7.83-8.58-7.83-2.8 0-4.76 2.09-4.76 4.87v8.48h2v-4.53l.08-.04c.64.53 1.47.87 2.53.87 1.36 0 2.61-.49 3.44-1.48l-1.29-1.37c-.64.61-1.32.95-2.19.95-1.63-.04-2.68-1.29-2.68-2.97s1.1-2.97 2.76-2.97c4.16 0 2.99 7.83 8.58 7.83 2.8 0 4.76-2.09 4.76-4.87V6.5h-2v4.49Z" }
      ],
      source: "https://images.ctfassets.net/a4zep9yar86b/4eqW0p16A4cHs80dWvZvcN/9608620c23febb59a19701f71ffd312e/PandaDoc-mobile.svg"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/paper-cloud.json
var paper_cloud_default = {
  slug: "paper-cloud",
  name: "Paper",
  publisher: "Paper",
  category: "design",
  tagline: {
    en: "Design canvas built on HTML and CSS",
    fr: "Canevas de design bâti sur HTML et CSS"
  },
  description: {
    en: "Lets your agents read and write your Paper files through Paper’s cloud server, even with the desktop app closed: lay out a screen, fill it with real content, or turn a frame into code. The agent can change your designs. Calls are metered by your Paper plan.",
    fr: "Vos agents lisent et modifient vos fichiers Paper par le serveur hébergé de Paper, même application de bureau fermée : composer un écran, le remplir de vrais contenus ou tirer du code d’un cadre. L’agent peut modifier vos designs. Les appels sont décomptés par votre offre."
  },
  examples: {
    en: [
      "Lay out a pricing page in my Paper file",
      "Create three colour tokens and a swatch for them",
      "Turn the selected frame into a React component"
    ],
    fr: [
      "Compose une page de tarifs dans mon fichier Paper",
      "Crée trois variables de couleur et un nuancier",
      "Tire un composant React du cadre sélectionné"
    ]
  },
  mcp: {
    url: "https://mcp.paper.design",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://paper.design",
    privacy: "https://paper.design/legal/privacy",
    terms: "https://paper.design/legal/tos"
  },
  registry: {
    proof: "publisher",
    evidence: "https://paper.design/docs/mcp"
  },
  icon: {
    monogram: "Pa",
    color: "#81ACEC",
    logo: {
      viewBox: "0 0 21 21",
      paths: [
        {
          d: "M3 0H21V13H13V3H3ZM0 3H3V13H13V21H0Z",
          fill: "#F5F5F2"
        }
      ],
      source: "https://paper.design"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted on 2026-12-26"
  }
};

// src/catalog/parallel.json
var parallel_default = {
  slug: "parallel",
  name: "Parallel",
  publisher: "Parallel",
  category: "research",
  tagline: {
    en: "Web search and page reading for agents",
    fr: "Recherche web et lecture de pages pour les agents"
  },
  description: {
    en: "Lets your agents search the web, read pages, find images and places, and get sourced estimates on a question with Parallel. No account or key is needed, at lower rate limits; deep research is reserved for signed-in use.",
    fr: "Vos agents cherchent sur le web, lisent des pages, trouvent des images et des lieux et obtiennent des estimations sourcées sur une question avec Parallel. Ni compte ni clé, avec un débit réduit ; la recherche approfondie est réservée aux comptes connectés."
  },
  examples: {
    en: [
      "Search for the latest release notes of this library",
      "Read these three pages and compare their pricing",
      "Find museums open near the Gare de Lyon"
    ],
    fr: [
      "Cherche les dernières notes de version de cette bibliothèque",
      "Lis ces trois pages et compare leurs tarifs",
      "Trouve des musées ouverts près de la gare de Lyon"
    ]
  },
  mcp: {
    url: "https://mcp.parallel.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "none"
  },
  links: {
    website: "https://parallel.ai",
    privacy: "https://parallel.ai/privacy-policy",
    terms: "https://parallel.ai/customer-terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.parallel.ai/integrations/mcp/quickstart.md"
  },
  icon: {
    monogram: "Pa",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 -0.5 271 271",
      paths: [
        {
          d: "M267.804 105.65H193.828C194.026 106.814 194.187 107.996 194.349 109.178H76.6703C76.4546 110.736 76.2388 112.312 76.0591 113.87H1.63342C1.27387 116.198 0.950289 118.543 0.698608 120.925H75.3759C75.2501 122.483 75.1602 124.059 75.0703 125.617H195.949C196.003 126.781 196.057 127.962 196.093 129.144H270.68V125.384C270.195 118.651 269.242 112.061 267.804 105.65Z",
          fill: "#1D1C1A"
        },
        {
          d: "M195.949 144.401H75.0703C75.1422 145.977 75.2501 147.535 75.3759 149.093H0.698608C0.950289 151.457 1.2559 153.802 1.63342 156.148H76.0591C76.2388 157.724 76.4366 159.282 76.6703 160.84H194.349C194.187 162.022 194.008 163.186 193.828 164.367H267.804C269.242 157.957 270.195 151.367 270.68 144.634V140.874H196.093C196.057 142.055 196.003 143.219 195.949 144.401Z",
          fill: "#1D1C1A"
        },
        {
          d: "M190.628 179.642H80.3559C80.7514 181.218 81.1828 182.776 81.6143 184.334H9.30994C10.2448 186.715 11.2515 189.061 12.3121 191.389H83.7536C84.2749 192.965 84.7962 194.523 85.3535 196.08H185.594C185.163 197.262 184.732 198.426 184.282 199.608H254.519C258.6 192.177 261.98 184.316 264.604 176.114H191.455C191.185 177.296 190.898 178.46 190.61 179.642H190.628Z",
          fill: "#1D1C1A"
        },
        {
          d: "M177.666 214.883H93.3352C94.1082 216.458 94.9172 218.034 95.7441 219.574H29.8756C31.8351 221.992 33.8666 224.337 35.9699 226.63H99.6632C100.598 228.205 101.551 229.781 102.522 231.321H168.498C167.761 232.503 167.006 233.685 166.233 234.849H226.762C234.474 227.847 241.36 219.95 247.292 211.355H179.356C178.799 212.537 178.26 213.719 177.684 214.883H177.666Z",
          fill: "#1D1C1A"
        },
        {
          d: "M154.943 250.106H116.058C117.371 251.699 118.701 253.257 120.067 254.797H73.021C91.6094 264.431 112.715 269.946 135.096 270C135.24 270 135.366 270 135.492 270C135.618 270 135.761 270 135.887 270C164.04 269.911 190.178 261.28 211.805 246.56H157.748C156.813 247.742 155.878 248.924 154.925 250.088L154.943 250.106Z",
          fill: "#1D1C1A"
        },
        {
          d: "M116.059 19.9124H154.943C155.896 21.0764 156.831 22.2582 157.766 23.4401H211.823C190.179 8.72065 164.058 0.0895344 135.906 0C135.762 0 135.636 0 135.51 0C135.384 0 135.24 0 135.115 0C112.715 0.0716275 91.6277 5.56904 73.0393 15.2029H120.086C118.719 16.7429 117.389 18.3187 116.077 19.8945L116.059 19.9124Z",
          fill: "#1D1C1A"
        },
        {
          d: "M93.3356 55.1532H177.667C178.242 56.3171 178.799 57.499 179.339 58.6808H247.274C241.342 50.0855 234.457 42.1886 226.744 35.187H166.215C166.988 36.351 167.743 37.5328 168.48 38.7147H102.504C101.533 40.2726 100.58 41.8305 99.6456 43.4063H35.9523C33.831 45.6804 31.7996 48.0262 29.858 50.4616H95.7265C94.8996 52.0195 94.1086 53.5774 93.3176 55.1532H93.3356Z",
          fill: "#1D1C1A"
        },
        {
          d: "M80.3736 90.3758H190.646C190.933 91.5398 191.221 92.7216 191.491 93.9035H264.64C262.015 85.7021 258.636 77.841 254.555 70.4097H184.318C184.767 71.5736 185.199 72.7555 185.63 73.9373H85.3893C84.832 75.4952 84.2927 77.0531 83.7893 78.6289H12.3479C11.2872 80.9389 10.2805 83.2847 9.3457 85.6842H81.65C81.2186 87.2421 80.7871 88.8 80.3916 90.3758H80.3736Z",
          fill: "#1D1C1A"
        }
      ],
      source: "https://parallel.ai/views/icons/logo-parallel.svg"
    }
  },
  palette: [
    "#1D1C1A",
    "#FB631B"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "none: anonymous initialize answered 200"
  }
};

// src/catalog/paypal.json
var paypal_default = {
  slug: "paypal",
  name: "PayPal",
  publisher: "PayPal",
  category: "business",
  tagline: {
    en: "Orders, invoices and transactions",
    fr: "Commandes, factures et transactions"
  },
  description: {
    en: "Lets your agents create and send PayPal invoices, look up orders and transactions, and follow disputes of your business account.",
    fr: "Vos agents créent et envoient des factures PayPal, consultent commandes et transactions, et suivent les litiges de votre compte professionnel."
  },
  examples: {
    en: [
      "Send an invoice of 450 € to this client",
      "List the transactions of yesterday",
      "Which disputes are still open?"
    ],
    fr: [
      "Envoie une facture de 450 € à ce client",
      "Liste les transactions d’hier",
      "Quels litiges sont toujours ouverts ?"
    ]
  },
  mcp: {
    url: "https://mcp.paypal.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.paypal.com",
    privacy: "https://www.paypal.com/myaccount/privacy/privacyhub",
    terms: "https://www.paypal.com/us/legalhub/paypal/useragreement-full"
  },
  registry: {
    name: "com.paypal.mcp/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "PP",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M15.607 4.653H8.941L6.645 19.251H1.82L4.862 0h7.995c3.754 0 6.375 2.294 6.473 5.513-.648-.478-2.105-.86-3.722-.86m6.57 5.546c0 3.41-3.01 6.853-6.958 6.853h-2.493L11.595 24H6.74l1.845-11.538h3.592c4.208 0 7.346-3.634 7.153-6.949a5.24 5.24 0 0 1 2.848 4.686M9.653 5.546h6.408c.907 0 1.942.222 2.363.541-.195 2.741-2.655 5.483-6.441 5.483H8.714Z",
          fill: "#003087"
        }
      ],
      source: "https://simpleicons.org/?q=paypal"
    }
  },
  palette: ["#003087", "#009CDE"],
  reviewed: {
    on: "2026-11-04",
    probe: "oauth: 401 then metadata and dynamic client registration accepted"
  }
};

// src/catalog/pennylane.json
var pennylane_default = {
  slug: "pennylane",
  name: "Pennylane",
  publisher: "Pennylane",
  category: "business",
  tagline: {
    en: "Read your invoices, transactions and accounting",
    fr: "Consulter vos factures, transactions et comptes"
  },
  description: {
    en: "Lets your agents read what you can see in Pennylane: customers and suppliers, sales and purchase invoices, bank transactions and accounting entries, for your company or the files of an accounting firm. Read only. A company needs the Essentiel plan or higher.",
    fr: "Vos agents lisent ce que vous voyez dans Pennylane : clients et fournisseurs, factures de vente et d’achat, transactions bancaires et écritures, pour votre entreprise ou les dossiers d’un cabinet. Lecture seule. Une entreprise doit avoir l’abonnement Essentiel ou supérieur."
  },
  examples: {
    en: [
      "What are my five largest unpaid invoices?",
      "List the supplier invoices due this week",
      "How much did we spend on rent this year?"
    ],
    fr: [
      "Quelles sont mes cinq plus grosses factures impayées ?",
      "Liste les factures fournisseurs à payer cette semaine",
      "Combien avons-nous dépensé en loyer cette année ?"
    ]
  },
  mcp: {
    url: "https://mcp.pennylane.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.pennylane.com",
    privacy: "https://www.pennylane.com/fr/legal/privacy",
    terms: "https://www.pennylane.com/fr/conditions-generales"
  },
  registry: {
    proof: "publisher",
    evidence: "https://help.pennylane.com/fr/articles/757740-demarrer-avec-le-serveur-mcp-pennylane"
  },
  icon: {
    monogram: "Pe",
    color: "#FFFFFF",
    logo: {
      viewBox: "-0.5 0 103 103",
      paths: [
        {
          d: "M50.6422 68.0214C47.6788 69.749 44.3118 70.6649 40.881 70.6766C37.4502 70.6885 34.0778 69.7957 31.1027 68.0888C28.1276 66.3817 25.6556 63.921 23.9368 60.9545C22.218 57.9879 21.3124 54.6209 21.3124 51.1932C21.3124 47.7656 22.218 44.3986 23.9368 41.432C25.6556 38.4655 28.1276 36.0045 31.1027 34.2977C34.0778 32.5906 37.4502 31.6979 40.881 31.7097C44.3118 31.7216 47.6788 32.6375 50.6422 34.3648C47.6986 36.0809 45.2569 38.5375 43.5596 41.4902C41.8625 44.4428 40.9694 47.7883 40.9694 51.1932C40.9694 54.5982 41.8625 57.9435 43.5596 60.8961C45.2569 63.8487 47.6986 66.3055 50.6422 68.0214Z",
          fill: "#00F872"
        },
        {
          d: "M79.9989 51.1868C80.0011 53.747 79.499 56.2822 78.5199 58.6482C77.5408 61.014 76.1043 63.1639 74.2932 64.975C72.4821 66.7861 70.332 68.2229 67.9648 69.2029C65.5975 70.1832 63.0601 70.6878 60.4975 70.6878C57.0332 70.6992 53.6305 69.7727 50.6513 68.0065C53.5905 66.2869 56.0278 63.8291 57.7217 60.8767C59.4158 57.9246 60.307 54.581 60.307 51.178C60.307 47.7753 59.4158 44.4315 57.7217 41.4794C56.0278 38.5272 53.5905 36.0692 50.6513 34.3499C53.6174 32.6286 56.9849 31.7182 60.415 31.7096C63.8453 31.7013 67.2169 32.5951 70.1915 34.3018C73.1661 36.0084 75.6384 38.4672 77.3601 41.4313C79.0819 44.3953 79.9916 47.76 79.9989 51.1868Z",
          fill: "#003D3D"
        },
        {
          d: "M50.6415 101.64C40.6456 101.64 30.8747 98.6788 22.5634 93.1306C14.2523 87.5822 7.77418 79.6961 3.94897 70.4698C0.123766 61.2432 -0.877412 51.0907 1.07256 41.2958C3.02265 31.5011 7.8367 22.5041 14.9049 15.4422C21.9731 8.38069 30.9777 3.5716 40.7817 1.62329C50.5854 -0.325023 60.7471 0.674934 69.982 4.49668C79.2169 8.31842 87.1108 14.7902 92.6641 23.0939C98.2174 31.3976 101.181 41.16 101.181 51.1466C101.181 64.5384 95.857 77.3817 86.3791 86.851C76.901 96.3204 64.0455 101.64 50.6415 101.64ZM50.6415 11.1C42.7139 11.1 34.9646 13.4487 28.3729 17.849C21.7814 22.2494 16.6435 28.5038 13.6098 35.8214C10.5759 43.1389 9.78167 51.1911 11.3283 58.9595C12.875 66.7276 16.6931 73.8632 22.2989 79.4639C27.9047 85.0646 35.0466 88.8785 42.8221 90.424C50.5976 91.9691 58.6566 91.1759 65.9807 88.1449C73.3051 85.1139 79.5657 79.9811 83.9699 73.3953C88.3744 66.8096 90.7248 59.0672 90.7248 51.1466C90.7201 40.5287 86.4949 30.3472 78.9783 22.8406C71.4617 15.3343 61.2692 11.1174 50.6415 11.1174V11.1Z",
          fill: "#003D3D"
        }
      ],
      source: "https://www.pennylane.com/favicon.svg"
    }
  },
  palette: ["#003D3D", "#00F872"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic registration 201 with the localhost callback"
  }
};

// src/catalog/picsart.json
var picsart_default = {
  slug: "picsart",
  name: "Picsart",
  publisher: "Picsart",
  category: "design",
  tagline: {
    en: "Generate and edit images, video and audio",
    fr: "Générer et retoucher images, vidéos et sons"
  },
  description: {
    en: "Lets your agents generate and edit images, videos and audio with the models Picsart offers. Generations spend the credits of your Picsart account.",
    fr: "Vos agents génèrent et retouchent des images, des vidéos et de l’audio avec les modèles proposés par Picsart. Les générations consomment les crédits de votre compte Picsart."
  },
  examples: {
    en: [
      "Generate a cover image for this article",
      "Remove the background of this product photo",
      "Turn this picture into a short video"
    ],
    fr: [
      "Génère une image de couverture pour cet article",
      "Détoure le fond de cette photo de produit",
      "Fais de cette image une courte vidéo"
    ]
  },
  mcp: {
    url: "https://api.picsart.com/gen-ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://picsart.com",
    privacy: "https://picsart.com/privacy-policy/",
    terms: "https://picsart.com/terms-of-use/"
  },
  registry: {
    name: "com.picsart.api/gen-ai",
    proof: "domain"
  },
  icon: {
    monogram: "Pi",
    color: "#C209C1",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M11.999 0h-.012c-2.21 0-4.3.863-5.888 2.432-.15.148-.428.458-.428.458-.096.11-.188.22-.276.334l-.036.047a8.683 8.683 0 0 0-1.836 5.016v15.41a.32.32 0 0 0 .05.17.304.304 0 0 0 .254.133h2.881a.303.303 0 0 0 .305-.304v-7.843c0-.054.037-.08.053-.087a.1.1 0 0 1 .104.008 8.293 8.293 0 0 0 4.815 1.525c1.32 0 2.547-.305 3.68-.86 2.847-1.392 4.812-4.356 4.812-7.793 0-4.78-3.796-8.645-8.478-8.645zm-.013 13.994c-2.841 0-5.152-2.396-5.152-5.34 0-2.946 2.31-5.342 5.152-5.342 2.841 0 5.152 2.396 5.152 5.341 0 2.945-2.31 5.341-5.152 5.341z"
        }
      ],
      source: "https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/picsart.svg"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted on 2026-12-26"
  }
};

// src/catalog/pipedrive.json
var pipedrive_default = {
  slug: "pipedrive",
  name: "Pipedrive",
  publisher: "Pipedrive",
  category: "marketing",
  tagline: {
    en: "Sales CRM: deals, contacts and pipeline",
    fr: "CRM de vente : affaires, contacts et pipeline"
  },
  description: {
    en: "Lets your agents find deals, contacts and organisations, read the pipeline and linked emails, and create or update records and activities. The tools listed neither delete records nor send emails.",
    fr: "Vos agents trouvent affaires, contacts et organisations, lisent le pipeline et les e-mails liés, créent ou mettent à jour fiches et activités. Les outils listés ne suppriment pas de fiches et n’envoient pas d’e-mails."
  },
  examples: {
    en: [
      "Which deals have had no activity for two weeks?",
      "Create a follow-up call for this deal on Friday",
      "Update the value of the Acme deal"
    ],
    fr: [
      "Quelles affaires sont sans activité depuis deux semaines ?",
      "Crée un appel de relance vendredi pour cette affaire",
      "Mets à jour le montant de l’affaire Acme"
    ]
  },
  mcp: {
    url: "https://mcp.pipedrive.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.pipedrive.com",
    privacy: "https://www.pipedrive.com/en/privacy",
    terms: "https://www.pipedrive.com/en/terms-of-service"
  },
  registry: {
    proof: "publisher",
    evidence: "https://support.pipedrive.com/en/article/mcp"
  },
  icon: {
    monogram: "Pi",
    color: "#017737",
    image: {
      type: "webp",
      data: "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",
      source: "https://cdn.dub-1.pipedriveassets.com/www-main-renderer/_next/static/media/favicon-196x196.98c71512.png"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/planetscale.json
var planetscale_default = {
  slug: "planetscale",
  name: "PlanetScale",
  publisher: "PlanetScale",
  category: "data",
  tagline: {
    en: "Databases, branches, schemas and insights",
    fr: "Bases de données, branches, schémas et analyses"
  },
  description: {
    en: "Lets your agents explore your PlanetScale databases, branches, schemas and query insights, and run SQL within the access you grant. With write or billing access they can change data and the payment method.",
    fr: "Vos agents explorent vos bases PlanetScale, leurs branches, schémas et analyses de requêtes, et exécutent du SQL dans les droits accordés. Avec l’écriture ou la facturation, ils modifient les données et le moyen de paiement."
  },
  examples: {
    en: [
      "Which queries are the slowest in my database?",
      "Show the schema of the orders table",
      "What indexes would you suggest for this branch?"
    ],
    fr: [
      "Quelles requêtes sont les plus lentes dans ma base ?",
      "Montre le schéma de la table des commandes",
      "Quels index proposerais-tu pour cette branche ?"
    ]
  },
  mcp: {
    url: "https://mcp.pscale.dev/mcp/planetscale",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://planetscale.com",
    privacy: "https://planetscale.com/legal/privacy",
    terms: "https://planetscale.com/legal/siteterms"
  },
  registry: {
    name: "io.github.planetscale/mcp-server",
    proof: "documented",
    evidence: "https://planetscale.com/docs/mcp-server.md"
  },
  icon: {
    monogram: "Ps",
    color: "#000000",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M0 12C0 5.373 5.373 0 12 0c4.873 0 9.067 2.904 10.947 7.077l-15.87 15.87a11.981 11.981 0 0 1-1.935-1.099L14.99 12H12l-8.485 8.485A11.962 11.962 0 0 1 0 12Zm12.004 12L24 12.004C23.998 18.628 18.628 23.998 12.004 24Z"
        }
      ],
      source: "https://simpleicons.org/?q=planetscale"
    }
  },
  palette: [
    "#000000",
    "#0B6EC5"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; one dynamic client registration as TIMON accepted (201)"
  }
};

// src/catalog/planningcenter.json
var planningcenter_default = {
  slug: "planningcenter",
  name: "Planning Center",
  publisher: "Planning Center",
  category: "productivity",
  tagline: {
    en: "Church management: people, services, plans",
    fr: "Gestion d’église : membres, cultes, plannings"
  },
  description: {
    en: "Lets your agents query the Planning Center products you authorise, with your own permissions. In Services they can also create and edit plans, assign people to positions and answer scheduling requests.",
    fr: "Vos agents interrogent les produits Planning Center que vous autorisez, avec vos propres droits. Dans Services, ils peuvent aussi créer et modifier des plans, affecter des personnes à des postes et répondre aux demandes de planning."
  },
  examples: {
    en: [
      "Who is scheduled to serve this Sunday?",
      "Which positions are still empty next week?",
      "Add this song to Sunday’s plan"
    ],
    fr: [
      "Qui est prévu au service ce dimanche ?",
      "Quels postes restent à pourvoir la semaine prochaine ?",
      "Ajoute ce chant au plan de dimanche"
    ]
  },
  mcp: {
    url: "https://mcp.planningcenteronline.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.planningcenter.com",
    privacy: "https://www.planningcenter.com/privacy",
    terms: "https://www.planningcenter.com/terms"
  },
  registry: {
    name: "com.planningcenter/mcp",
    proof: "documented",
    evidence: "https://help.planningcenter.com/en/151880-connect-ai-tools-to-planning-center.html"
  },
  icon: {
    monogram: "PC",
    color: "#016EFF",
    logo: {
      viewBox: "6.13 6.88 14.74 14.74",
      paths: [
        {
          d: "M18.5 7.8L13.7 9.2C13.5 9.2 13.4 9.3 13.2 9.2L8.4 7.8C7.4 7.5 6.5 8.2 6.5 9.2L6.5 20C6.5 20.2 6.6 20.4 6.8 20.4L8.6 20.9C8.9 21 9.1 20.8 9.1 20.5L9.1 18S9.1 17.9 9.2 17.9L12.8 19C13.3 19.1 13.8 19.1 14.2 19L19.6 17.3C20.2 17.2 20.5 16.8 20.5 16.3L20.5 9.3C20.5 8.3 19.5 7.5 18.5 7.8ZM17.9 15C17.9 15.1 17.8 15.2 17.7 15.2L13.8 16.4C13.6 16.5 13.4 16.5 13.2 16.4L9.4 15.3C9.3 15.3 9.2 15.2 9.2 15.1L9.2 11.1C9.2 11 9.3 10.9 9.5 10.9L12.6 11.8C13.2 12 13.9 12 14.5 11.8L17.6 10.9C17.7 10.9 17.9 11 17.9 11.1L17.9 15Z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://www.planningcenter.com"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted (201)"
  }
};

// src/catalog/plaud.json
var plaud_default = {
  slug: "plaud",
  name: "Plaud",
  publisher: "Plaud",
  category: "productivity",
  tagline: {
    en: "Meeting recordings, transcripts and summaries",
    fr: "Enregistrements de réunion, transcriptions et résumés"
  },
  description: {
    en: "Lets your agents list your Plaud recordings and read their transcripts, summaries and action items. The connection is read-only: it records, edits and sends nothing. Recordings of a Team workspace are not available.",
    fr: "Vos agents listent vos enregistrements Plaud et lisent leurs transcriptions, résumés et actions à mener. La connexion est en lecture seule : elle n’enregistre, ne modifie et n’envoie rien. Les fichiers d’un espace Team ne sont pas accessibles."
  },
  examples: {
    en: [
      "List my recordings from this week",
      "Summarise Tuesday’s stand-up recording",
      "What are the action items from my last meeting?"
    ],
    fr: [
      "Liste mes enregistrements de la semaine",
      "Résume l’enregistrement du point de mardi",
      "Quelles actions sont ressorties de ma dernière réunion ?"
    ]
  },
  mcp: {
    url: "https://mcp.plaud.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.plaud.ai",
    privacy: "https://www.plaud.ai/policies/privacy-policy",
    terms: "https://www.plaud.ai/policies/terms-of-service"
  },
  registry: {
    proof: "publisher",
    evidence: "https://support.plaud.ai/api/v2/help_center/en-us/articles/57751078986265.json"
  },
  icon: {
    monogram: "Pl",
    color: "#FFFFFF",
    logo: {
      viewBox: "23 22.5 105 105",
      paths: [
        {
          d: "M128,119.4l-21.2-66.2c-4.3-13.4-17.2-22.5-31.3-22.5s-27,9.1-31.3,22.5l-21.2,66.2h17.9l20.7-69.3c.6-1.9,2.3-3.2,4.3-3.2h19.1c2,0,3.7,1.3,4.3,3.2l20.7,69.3h17.9ZM75.5,93.3c6.4,0,11.5-5.2,11.5-11.5s-5.2-11.5-11.5-11.5-11.5,5.2-11.5,11.5,5.2,11.5,11.5,11.5Z"
        }
      ],
      source: "https://docs.plaud.ai/plaud-mcp-cli/mcp"
    }
  },
  palette: ["#000000", "#FFFFFF"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/plugent.json
var plugent_default = {
  slug: "plugent",
  name: "Plugent",
  publisher: "Plugent",
  category: "automation",
  tagline: {
    en: "Your shop, ads and analytics accounts behind one address",
    fr: "Boutique, publicités et statistiques derrière une seule adresse"
  },
  description: {
    en: "Lets your agents query the accounts you link to Plugent: Google Analytics and Ads, WooCommerce, WordPress, GitHub, Notion and others. They start read-only. Once you allow a change, they can act, such as pausing a campaign; risky ones ask your approval.",
    fr: "Vos agents interrogent les comptes reliés à Plugent : Google Analytics et Ads, WooCommerce, WordPress, GitHub, Notion et d’autres. Ils commencent en lecture seule. Une modification autorisée, comme mettre une campagne en pause, devient possible ; les risquées demandent votre accord."
  },
  examples: {
    en: [
      "Where did our traffic come from this week?",
      "List yesterday’s orders",
      "Which Google Ads campaigns cost the most this month?"
    ],
    fr: [
      "D’où venait notre trafic cette semaine ?",
      "Liste les commandes d’hier",
      "Quelles campagnes Google Ads ont le plus coûté ce mois-ci ?"
    ]
  },
  mcp: {
    url: "https://app.plugent.eu/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://plugent.eu",
    privacy: "https://plugent.eu/en/privacy",
    terms: "https://plugent.eu/en/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://plugent.eu/en"
  },
  icon: {
    monogram: "Pl",
    color: "#0B1F3A",
    logo: {
      viewBox: "12.25 10.4 42.5 42.5",
      paths: [
        {
          d: "M15.5 24A13.5 13.5 0 0 1 29 10.5H36A15.5 15.5 0 0 1 51.5 26V27A15.5 15.5 0 0 1 36 42.5H34A3.5 3.5 0 0 1 34 35.5H36A8.5 8.5 0 0 0 44.5 27V26A8.5 8.5 0 0 0 36 17.5H29A6.5 6.5 0 0 0 22.5 24V39A3.5 3.5 0 0 1 15.5 39Z",
          fill: "#FFFFFF"
        },
        {
          d: "M25.75 27.5A5.75 5.75 0 1 1 37.25 27.5A5.75 5.75 0 1 1 25.75 27.5ZM29.25 27.5A2.25 2.25 0 1 0 33.75 27.5A2.25 2.25 0 1 0 29.25 27.5Z",
          fill: "#22C55E"
        },
        {
          d: "M19.25 45.5A5.75 5.75 0 1 1 30.75 45.5A5.75 5.75 0 1 1 19.25 45.5ZM22.75 45.5A2.25 2.25 0 1 0 27.25 45.5A2.25 2.25 0 1 0 22.75 45.5Z",
          fill: "#22C55E"
        },
        {
          d: "M29.367 28.371L24.367 41.371A1.75 1.75 0 0 0 27.633 42.629L32.633 29.629A1.75 1.75 0 0 0 29.367 28.371Z",
          fill: "#22C55E"
        }
      ],
      source: "https://app.plugent.eu/favicon.svg"
    }
  },
  palette: [
    "#0B1F3A",
    "#22C55E"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic registration of client TIMON accepted (201)"
  }
};

// src/catalog/posthog.json
var posthog_default = {
  slug: "posthog",
  name: "PostHog",
  publisher: "PostHog",
  category: "data",
  tagline: {
    en: "Product analytics, flags and experiments",
    fr: "Analytique produit, flags et expériences"
  },
  description: {
    en: "Lets your agents query your PostHog product analytics, read insights and dashboards, and manage feature flags and experiments.",
    fr: "Vos agents interrogent l’analytique produit de PostHog, lisent les insights et tableaux de bord, et gèrent les feature flags et les expériences."
  },
  examples: {
    en: [
      "How many users signed up last week?",
      "Roll the new-onboarding flag out to 20 % of users",
      "Which events changed the most since the last release?"
    ],
    fr: [
      "Combien d’utilisateurs se sont inscrits la semaine dernière ?",
      "Active le flag new-onboarding pour 20 % des utilisateurs",
      "Quels événements ont le plus changé depuis la dernière version ?"
    ]
  },
  mcp: {
    url: "https://mcp.posthog.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://posthog.com",
    privacy: "https://posthog.com/privacy",
    terms: "https://posthog.com/terms"
  },
  registry: {
    name: "com.posthog/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "PH",
    color: "#F54E00",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M9.854 14.5 5 9.647.854 5.5A.5.5 0 0 0 0 5.854V8.44a.5.5 0 0 0 .146.353L5 13.647l.147.146L9.854 18.5l.146.147v-.049c.065.03.134.049.207.049h2.586a.5.5 0 0 0 .353-.854L9.854 14.5zm0-5-4-4a.487.487 0 0 0-.409-.144.515.515 0 0 0-.356.21.493.493 0 0 0-.089.288V8.44a.5.5 0 0 0 .147.353l9 9a.5.5 0 0 0 .853-.354v-2.585a.5.5 0 0 0-.146-.354l-5-5zm1-4a.5.5 0 0 0-.854.354V8.44a.5.5 0 0 0 .147.353l4 4a.5.5 0 0 0 .853-.354V9.854a.5.5 0 0 0-.146-.354l-4-4zm12.647 11.515a3.863 3.863 0 0 1-2.232-1.1l-4.708-4.707a.5.5 0 0 0-.854.354v6.585a.5.5 0 0 0 .5.5H23.5a.5.5 0 0 0 .5-.5v-.6c0-.276-.225-.497-.499-.532zm-5.394.032a.8.8 0 1 1 0-1.6.8.8 0 0 1 0 1.6zM.854 15.5a.5.5 0 0 0-.854.354v2.293a.5.5 0 0 0 .5.5h2.293c.222 0 .39-.135.462-.309a.493.493 0 0 0-.109-.545L.854 15.501zM5 14.647.854 10.5a.5.5 0 0 0-.854.353v2.586a.5.5 0 0 0 .146.353L4.854 18.5l.146.147h2.793a.5.5 0 0 0 .353-.854L5 14.647z"
        }
      ],
      source: "https://simpleicons.org/?q=posthog"
    }
  },
  reviewed: {
    on: "2026-11-04",
    probe: "oauth: 401 then metadata and dynamic client registration accepted"
  }
};

// src/catalog/postiz.json
var postiz_default = {
  slug: "postiz",
  name: "Postiz",
  publisher: "Postiz",
  category: "marketing",
  tagline: {
    en: "Plan and publish social posts from one calendar",
    fr: "Planifier et publier des posts depuis un seul calendrier"
  },
  description: {
    en: "Lets your agents list your channels, draft and schedule posts, generate images and videos, and read analytics. They can publish immediately on your social accounts and delete posts from Postiz.",
    fr: "Vos agents listent vos canaux, rédigent et programment des posts, génèrent images et vidéos et lisent les statistiques. Ils peuvent publier immédiatement sur vos réseaux et supprimer des posts dans Postiz."
  },
  examples: {
    en: [
      "List my connected channels",
      "Plan a week of posts about our launch",
      "What is scheduled this week?"
    ],
    fr: [
      "Liste mes canaux connectés",
      "Planifie une semaine de posts sur notre lancement",
      "Qu’est-ce qui est programmé cette semaine ?"
    ]
  },
  mcp: {
    url: "https://mcp.postiz.com/mcp-oauth-dynamic",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://postiz.com",
    privacy: "https://postiz.com/privacy-policy",
    terms: "https://postiz.com/terms-of-service"
  },
  registry: {
    proof: "publisher",
    evidence: "https://postiz.com/mcp"
  },
  icon: {
    monogram: "Po",
    color: "#612BD3",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M19.902 0a15 15 0 0 0-1.123.063L8.165.886C7.21.96 6.731.996 6.38 1.21a1.72 1.72 0 0 0-.69.805c-.157.38-.12.857-.046 1.814l1.049 13.546c.074.956.111 1.435.326 1.786.188.308.469.55.803.688.38.158.859.121 1.815.047l10.613-.82c.957-.075 1.434-.112 1.785-.327.308-.188.55-.469.688-.803.158-.38.122-.859.047-1.815L21.722 2.585c-.074-.957-.11-1.435-.325-1.786a1.7 1.7 0 0 0-.804-.689c-.19-.079-.404-.109-.69-.11M4.852 3.472l-.293.067c-1.37.316-2.054.474-2.516.86a2.5 2.5 0 0 0-.822 1.317c-.146.584.013 1.27.329 2.639l2.825 12.252c.316 1.37.474 2.054.86 2.516.341.406.802.694 1.317.822.584.146 1.269-.011 2.639-.327l9.384-2.165c1.37-.316 2.054-.475 2.515-.862.305-.255.542-.577.697-.938-.46.11-1.073.157-1.982.227l-9.603.743c-1.4.109-2.101.163-2.658-.069a2.5 2.5 0 0 1-1.178-1.009c-.314-.514-.368-1.214-.477-2.615L4.92 4.393c-.026-.348-.05-.652-.067-.921m7.976.277.091 1.188q.247-.306.645-.528.395-.238.981-.282.538-.043 1.03.126.506.168.907.6.414.412.693 1.14.28.728.361 1.789a8.3 8.3 0 0 1-.024 1.532q-.069.77-.354 1.398-.287.627-.827 1.051-.526.408-1.366.472-.601.045-.962-.085a1.5 1.5 0 0 1-.554-.356l.299 3.85-2.237.745-.963-12.463zm1.077 1.573a.9.9 0 0 0-.538.25q-.255.21-.35.617l.341 4.417q.09.121.272.235a.85.85 0 0 0 .469.075.98.98 0 0 0 .675-.323q.264-.308.388-.764.14-.457.161-1 .037-.56-.006-1.098-.066-.871-.264-1.366-.182-.496-.405-.717-.225-.237-.436-.285a1 1 0 0 0-.307-.04"
        }
      ],
      source: "https://simpleicons.org/?q=postiz"
    }
  },
  palette: [
    "#612BD3",
    "#24005E"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic registration of client TIMON accepted (201)"
  }
};

// src/catalog/postman.json
var postman_default = {
  slug: "postman",
  name: "Postman",
  publisher: "Postman",
  category: "code",
  tagline: {
    en: "API collections, specs and environments",
    fr: "Collections, spécifications et environnements d’API"
  },
  description: {
    en: "Lets your agents work with your Postman workspaces: collections, specifications, environments and documentation. They can create, change and delete them.",
    fr: "Vos agents travaillent avec vos espaces Postman : collections, spécifications, environnements et documentation. Ils peuvent les créer, les modifier et les supprimer."
  },
  examples: {
    en: [
      "List the collections of my workspace",
      "Create a collection from this API description",
      "Add a request with an example to this collection"
    ],
    fr: [
      "Liste les collections de mon espace de travail",
      "Crée une collection à partir de cette description d’API",
      "Ajoute une requête avec un exemple à cette collection"
    ]
  },
  mcp: {
    url: "https://mcp.postman.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.postman.com",
    privacy: "https://privacy.postman.com/policies/",
    terms: "https://www.postman.com/legal/terms/"
  },
  registry: {
    name: "com.postman/postman-mcp-server",
    proof: "domain"
  },
  icon: {
    monogram: "Po",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M13.527.099C6.955-.744.942 3.9.099 10.473c-.843 6.572 3.8 12.584 10.373 13.428 6.573.843 12.587-3.801 13.428-10.374C24.744 6.955 20.101.943 13.527.099zm2.471 7.485a.855.855 0 0 0-.593.25l-4.453 4.453-.307-.307-.643-.643c4.389-4.376 5.18-4.418 5.996-3.753zm-4.863 4.861l4.44-4.44a.62.62 0 1 1 .847.903l-4.699 4.125-.588-.588zm.33.694l-1.1.238a.06.06 0 0 1-.067-.032.06.06 0 0 1 .01-.073l.645-.645.512.512zm-2.803-.459l1.172-1.172.879.878-1.979.426a.074.074 0 0 1-.085-.039.072.072 0 0 1 .013-.093zm-3.646 6.058a.076.076 0 0 1-.069-.083.077.077 0 0 1 .022-.046h.002l.946-.946 1.222 1.222-2.123-.147zm2.425-1.256a.228.228 0 0 0-.117.256l.203.865a.125.125 0 0 1-.211.117h-.003l-.934-.934-.294-.295 3.762-3.758 1.82-.393.874.874c-1.255 1.102-2.971 2.201-5.1 3.268zm5.279-3.428h-.002l-.839-.839 4.699-4.125a.952.952 0 0 0 .119-.127c-.148 1.345-2.029 3.245-3.977 5.091zm3.657-6.46l-.003-.002a1.822 1.822 0 0 1 2.459-2.684l-1.61 1.613a.119.119 0 0 0 0 .169l1.247 1.247a1.817 1.817 0 0 1-2.093-.343zm2.578 0a1.714 1.714 0 0 1-.271.218h-.001l-1.207-1.207 1.533-1.533c.661.72.637 1.832-.054 2.522zM18.855 6.05a.143.143 0 0 0-.053.157.416.416 0 0 1-.053.45.14.14 0 0 0 .023.197.141.141 0 0 0 .084.03.14.14 0 0 0 .106-.05.691.691 0 0 0 .087-.751.138.138 0 0 0-.194-.033z",
          fill: "#FF6C37"
        }
      ],
      source: "https://simpleicons.org/?q=postman"
    }
  },
  palette: [
    "#212121",
    "#FF6C37"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; one dynamic client registration as TIMON accepted (201)"
  }
};

// src/catalog/prisma.json
var prisma_default = {
  slug: "prisma",
  name: "Prisma",
  publisher: "Prisma",
  category: "data",
  tagline: {
    en: "Prisma Postgres databases and deployments",
    fr: "Bases Prisma Postgres et déploiements"
  },
  description: {
    en: "Lets your agents manage your Prisma Postgres databases, Prisma Compute deployments and object storage, and read logs. They can change or delete resources, which can lose data or stop live traffic.",
    fr: "Vos agents gèrent vos bases Prisma Postgres, vos déploiements Prisma Compute et le stockage d’objets, et lisent les journaux. Ils peuvent modifier ou supprimer des ressources, avec perte de données ou coupure de service."
  },
  examples: {
    en: [
      "List my Prisma databases",
      "Show the runtime logs of this deployment",
      "Create a database for a test"
    ],
    fr: [
      "Liste mes bases de données Prisma",
      "Montre les journaux d’exécution de ce déploiement",
      "Crée une base de données pour un essai"
    ]
  },
  mcp: {
    url: "https://mcp.prisma.io/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.prisma.io",
    privacy: "https://www.prisma.io/legal/privacy",
    terms: "https://www.prisma.io/legal/terms"
  },
  registry: {
    name: "io.prisma/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Pr",
    color: "#FFFFFF",
    logo: {
      viewBox: "-0.5 0 264 264",
      paths: [
        {
          d: "M57.336 92.500L0 149.939V53.5L53.211 0.104V0H149.524L57.336 92.500Z",
          fill: "#04D5E7"
        },
        {
          d: "M263 91.745L91.054 264H0V172.229L171.92 0H263V91.745Z",
          fill: "#FE4352"
        },
        {
          d: "M209.686 264H113.373L156.453 220.773L263.001 114.034V210.5L209.686 264Z",
          fill: "#FEBE29"
        }
      ],
      source: "https://www.prisma.io/icon.svg"
    }
  },
  palette: [
    "#04D5E7",
    "#FE4352",
    "#FEBE29"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; one dynamic client registration as TIMON accepted (201)"
  }
};

// src/catalog/profound.json
var profound_default = {
  slug: "profound",
  name: "Profound",
  publisher: "Profound",
  category: "marketing",
  tagline: {
    en: "Brand visibility in AI answers",
    fr: "Visibilité de marque dans les réponses d’IA"
  },
  description: {
    en: "Lets your agents read how AI answer engines mention and cite your brand, and act in Profound: run and publish workflows, create, disable or delete prompts, and write to knowledge bases and documents.",
    fr: "Vos agents voient comment les moteurs de réponse IA mentionnent et citent votre marque, et agissent dans Profound : lancer et publier des workflows, créer, désactiver ou supprimer des prompts, écrire dans les bases de connaissances et documents."
  },
  examples: {
    en: [
      "How visible is my brand in AI answers this month?",
      "Which sources are cited most about our category?",
      "Add prompts about our new product to tracking"
    ],
    fr: [
      "Quelle est la visibilité de ma marque dans les réponses d’IA ce mois-ci ?",
      "Quelles sources sont les plus citées sur notre catégorie ?",
      "Ajoute au suivi des prompts sur notre nouveau produit"
    ]
  },
  mcp: {
    url: "https://mcp.tryprofound.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.tryprofound.com",
    privacy: "https://www.tryprofound.com/legal/privacy-policy",
    terms: "https://www.tryprofound.com/legal/master-subscription-agreement"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.tryprofound.com/mcp/overview.md"
  },
  icon: {
    monogram: "Pf",
    color: "#000000",
    logo: {
      viewBox: "5.5 5 21.25 21.25",
      paths: [
        {
          d: "M5.85999 19.1278V13.2544C5.85999 12.8293 5.95905 12.4089 6.14859 12.0298C6.33564 11.6529 6.60968 11.3259 6.94809 11.0759L14.3409 5.61976C14.8133 5.27034 15.3851 5.0812 15.9727 5.08H15.9961C16.6037 5.08 17.191 5.275 17.6809 5.63614L25.0519 11.0759C25.3888 11.3239 25.6626 11.6515 25.8522 12.0298C26.0409 12.4089 26.14 12.8285 26.14 13.2544V17.9648C26.14 18.3907 26.0409 18.8103 25.8514 19.1894C25.6643 19.5663 25.3903 19.8933 25.0519 20.1434L17.6653 25.5893C17.1832 25.946 16.5996 26.139 16 26.14C15.3981 26.1401 14.8121 25.9468 14.3284 25.5885L11.8067 23.7298V16.482C11.8067 16.4597 11.8124 16.4391 11.8239 16.4204C11.8348 16.4023 11.8504 16.3875 11.8691 16.3775C11.8877 16.3675 11.9087 16.363 11.9298 16.3646C11.9508 16.3663 11.9709 16.374 11.9877 16.3869L15.9337 19.2986C15.9527 19.3132 15.976 19.3211 16 19.3211C16.0239 19.3211 16.0472 19.3132 16.0663 19.2986L20.9358 15.7052C20.9507 15.6942 20.9628 15.6798 20.9711 15.6633C20.9793 15.6468 20.9836 15.6285 20.9834 15.61C20.9837 15.5916 20.9795 15.5734 20.9714 15.5568C20.9633 15.5403 20.9514 15.5259 20.9366 15.5148L16.0663 11.9214C16.0472 11.9068 16.0239 11.899 16 11.899C15.976 11.899 15.9527 11.9068 15.9337 11.9214L6.04095 19.2214C6.02822 19.2308 6.01367 19.2373 5.99823 19.2407C5.9828 19.244 5.96683 19.2441 5.95138 19.2408C5.93592 19.2376 5.92132 19.2311 5.90853 19.2219C5.89574 19.2126 5.88504 19.2008 5.87715 19.1871C5.86622 19.1692 5.8603 19.1487 5.85999 19.1278Z"
        }
      ],
      source: "https://static.tryprofound.com/favicons/v1/production/light.svg"
    }
  },
  palette: [
    "#000000",
    "#FFFFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/pylon.json
var pylon_default = {
  slug: "pylon",
  name: "Pylon",
  publisher: "Pylon",
  category: "marketing",
  tagline: {
    en: "B2B support: issues, accounts and knowledge base",
    fr: "Support B2B : tickets, comptes et base de connaissances"
  },
  description: {
    en: "Lets your agents read and manage Pylon issues, accounts, contacts, tasks and knowledge base drafts with your permissions. They can send replies and broadcasts to customers, which cannot be unsent, and delete records, some for good. This is the US server, not the EU one.",
    fr: "Vos agents consultent et gèrent les tickets, comptes, contacts, tâches et brouillons d’articles Pylon, avec vos droits. Ils peuvent envoyer des réponses et des annonces aux clients, sans rappel possible, et supprimer des fiches, parfois définitivement. Serveur américain, pas européen."
  },
  examples: {
    en: [
      "Which open issues have waited longest for a reply?",
      "Summarise what this account reported this month",
      "Draft a knowledge base article from this resolved issue"
    ],
    fr: [
      "Quels tickets ouverts attendent une réponse depuis le plus longtemps ?",
      "Résume ce que ce compte a signalé ce mois-ci",
      "Rédige un brouillon d’article à partir de ce ticket résolu"
    ]
  },
  mcp: {
    url: "https://mcp.usepylon.com",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.usepylon.com",
    privacy: "https://www.usepylon.com/legal/privacy",
    terms: "https://www.usepylon.com/legal/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://support.usepylon.com/articles/2407390554-connecting-to-the-pylon-mcp-server"
  },
  icon: {
    monogram: "Py",
    color: "#5B0EFF",
    logo: {
      viewBox: "0 0 27.7 27.7",
      paths: [
        {
          d: "M23.6317 4.04813C21.0176 1.43673 17.5407 0 13.8416 0C10.1425 0 6.66563 1.43673 4.05335 4.04631C1.43923 6.65588 0 10.1249 0 13.8176C0 17.5102 1.43923 20.9792 4.05335 23.5888C6.66746 26.1984 10.1444 27.637 13.8434 27.637C17.5424 27.637 21.0194 26.2002 23.6336 23.5906C26.2477 20.9811 27.6869 17.512 27.6869 13.8194C27.6869 10.1268 26.2477 6.65771 23.6336 4.04813H23.6317ZM24.7956 13.8194C24.7956 19.2951 20.7128 23.9406 15.2863 24.6572V2.97792C20.7128 3.69445 24.7956 8.34185 24.7956 13.8176V13.8194ZM5.34389 6.9271C7.12273 4.74268 9.61936 3.34443 12.3987 2.97792V6.9271H5.34389ZM12.3987 9.81156V12.39H2.9831C3.09876 11.5067 3.32455 10.6398 3.65131 9.81156H12.3987ZM12.3987 15.2726V17.851H3.66233C3.3319 17.0227 3.10426 16.1559 2.98677 15.2726H12.3987ZM12.3987 20.7355V24.6572C9.63404 24.2925 7.14477 22.9034 5.36775 20.7355H12.3987Z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://www.usepylon.com"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/qonto.json
var qonto_default = {
  slug: "qonto",
  name: "Qonto",
  publisher: "Qonto",
  category: "business",
  tagline: {
    en: "Business account, invoices, cards and expenses",
    fr: "Compte pro, factures, cartes et dépenses"
  },
  description: {
    en: "Lets your agents read the transactions, statements and invoices of your Qonto account and, within your role, create, lock or discard cards, create and send invoices and quotes, create payment links, manage clients, invite members and prepare transfer requests. A transfer request is approved by a person in Qonto.",
    fr: "Vos agents lisent transactions, relevés et factures de votre compte Qonto et, selon votre rôle, créent, bloquent ou suppriment des cartes, émettent et envoient factures et devis, créent des liens de paiement, gèrent les clients, invitent des membres et préparent des virements, qu’une personne approuve dans Qonto."
  },
  examples: {
    en: [
      "Which clients have not paid us in the last 60 days?",
      "Show last month’s transactions with no attachment",
      "Draft an invoice for this client from their last quote"
    ],
    fr: [
      "Quels clients ne nous ont pas payés depuis 60 jours ?",
      "Montre les transactions du mois dernier sans justificatif",
      "Prépare la facture de ce client à partir de son dernier devis"
    ]
  },
  mcp: {
    url: "https://mcp.qonto.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://qonto.com",
    privacy: "https://legal.qonto.com/fr#template-6lrfpw-ck",
    terms: "https://legal.qonto.com/fr#general-terms-conditions-fr"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.qonto.com/mcp/overview.md"
  },
  icon: {
    monogram: "Qo",
    color: "#050505",
    image: {
      type: "webp",
      data: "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",
      source: "https://qonto.com/blog/assets/apple-touch-icon-4d8a168a3ba8d53fa08beaf4d665da32d9a43f49b88fa9f08d3017e23663ef53.png"
    }
  },
  palette: [
    "#050505",
    "#FFFFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic registration 201 with the localhost callback"
  }
};

// src/catalog/quo.json
var quo_default = {
  slug: "quo",
  name: "Quo",
  publisher: "Quo",
  category: "marketing",
  tagline: {
    en: "Business phone: calls, texts, contacts and tasks",
    fr: "Téléphonie pro : appels, SMS, contacts et tâches"
  },
  description: {
    en: "Lets your agents read conversations and call transcripts and manage contacts and tasks in Quo (formerly OpenPhone). They can send texts and have Quo’s AI agent place calls, which use paid credits, submit a billed carrier registration, change inbox settings and delete deals.",
    fr: "Vos agents lisent conversations et transcriptions d’appels et gèrent contacts et tâches dans Quo (ex-OpenPhone). Ils peuvent envoyer des SMS et faire appeler l’agent IA de Quo (crédits payants), déposer un enregistrement opérateur facturé, régler les boîtes et supprimer des affaires."
  },
  examples: {
    en: [
      "Which missed calls and voicemails have I not answered?",
      "Summarise my last call with this customer",
      "Create a task to call this contact back on Monday"
    ],
    fr: [
      "Quels appels manqués et messages vocaux sont restés sans réponse ?",
      "Résume mon dernier appel avec ce client",
      "Crée une tâche pour rappeler ce contact lundi"
    ]
  },
  mcp: {
    url: "https://mcp.quo.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.quo.com",
    privacy: "https://www.quo.com/privacy",
    terms: "https://www.quo.com/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://www.quo.com/docs/mcp/overview"
  },
  icon: {
    monogram: "Qu",
    color: "#EDFC47",
    logo: {
      viewBox: "0 -10.6 49 49",
      paths: [
        {
          d: "M41.3692 4.32537C43.1937 4.32537 44.6774 5.80989 44.6774 7.63515V16.0645C44.6774 17.8897 43.1937 19.3742 41.3692 19.3742C39.5447 19.3742 38.0607 17.8897 38.0607 16.0645V7.63515C38.0607 5.80989 39.5447 4.32537 41.3692 4.32537ZM41.3692 0C37.1543 0 33.7383 3.41845 33.7383 7.63433V16.0636C33.7383 20.2803 37.1552 23.698 41.3692 23.698C45.5841 23.698 49.0001 20.2795 49.0001 16.0636V7.63433C49.0001 3.41765 45.5832 0 41.3692 0Z",
          fill: "#0A0A0C"
        },
        {
          d: "M27.9855 0.564453V16.0643C27.9855 17.9876 26.4216 19.5514 24.5001 19.5514C22.5785 19.5514 21.0145 17.9868 21.0145 16.0643V0.564453H16.8691V16.0643C16.8691 20.281 20.2861 23.6988 24.5001 23.6988C28.7149 23.6988 32.131 20.2802 32.131 16.0643V0.564453H27.9855Z",
          fill: "#0A0A0C"
        },
        {
          d: "M7.63093 4.32537C9.45537 4.32537 10.9393 5.80989 10.9393 7.63515V16.0645C10.9393 17.8897 9.45537 19.3742 7.63093 19.3742C5.80651 19.3742 4.32263 17.8897 4.32263 16.0645V7.63515C4.32263 5.80989 5.80651 4.32537 7.63093 4.32537ZM7.63093 0C3.41694 0 0 3.41845 0 7.63433V16.0636C0 20.2803 3.41694 23.698 7.63093 23.698C11.8458 23.698 15.2619 20.2795 15.2619 16.0636V7.63433C15.2627 3.41845 11.8458 0 7.63093 0Z",
          fill: "#0A0A0C"
        },
        {
          d: "M15.3528 27.7732C11.724 28.0096 10.4786 26.0549 4.91724 26.0549C5.32523 24.6372 5.81909 23.327 6.24852 21.9092C10.8222 21.8233 12.4326 23.778 16.6412 23.606C16.3853 24.5661 15.7693 26.4797 15.3612 27.7472L15.3528 27.7732Z",
          fill: "#0A0A0C"
        }
      ],
      source: "https://www.quo.com"
    }
  },
  palette: ["#0E0F17", "#EDFC47"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/railway.json
var railway_default = {
  slug: "railway",
  name: "Railway",
  publisher: "Railway",
  category: "code",
  tagline: {
    en: "Projects, services and deployments",
    fr: "Projets, services et déploiements"
  },
  description: {
    en: "Lets your agents create projects, deploy templates, manage environments and variables, read logs and redeploy services on Railway. They can delete resources, and running services can be billed.",
    fr: "Vos agents créent des projets, déploient des modèles, gèrent environnements et variables, lisent les journaux et redéploient vos services Railway. Ils peuvent supprimer des ressources, et les services actifs peuvent être facturés."
  },
  examples: {
    en: [
      "Why is my API service crashing on deploy?",
      "Deploy a Postgres database",
      "Redeploy the API service in production"
    ],
    fr: [
      "Pourquoi mon service d’API plante-t-il au déploiement ?",
      "Déploie une base de données Postgres",
      "Redéploie le service d’API en production"
    ]
  },
  mcp: {
    url: "https://mcp.railway.com/",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://railway.com",
    privacy: "https://railway.com/legal/privacy",
    terms: "https://railway.com/legal/terms"
  },
  registry: {
    name: "com.railway/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Ra",
    color: "#0B0D0E",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M.113 10.27A13.026 13.026 0 000 11.48h18.23c-.064-.125-.15-.237-.235-.347-3.117-4.027-4.793-3.677-7.19-3.78-.8-.034-1.34-.048-4.524-.048-1.704 0-3.555.005-5.358.01-.234.63-.459 1.24-.567 1.737h9.342v1.216H.113v.002zm18.26 2.426H.009c.02.326.05.645.094.961h16.955c.754 0 1.179-.429 1.315-.96zm-17.318 4.28s2.81 6.902 10.93 7.024c4.855 0 9.027-2.883 10.92-7.024H1.056zM11.988 0C7.5 0 3.593 2.466 1.531 6.108l4.75-.005v-.002c3.71 0 3.849.016 4.573.047l.448.016c1.563.052 3.485.22 4.996 1.364.82.621 2.007 1.99 2.712 2.965.654.902.842 1.94.396 2.934-.408.914-1.289 1.458-2.353 1.458H.391s.099.42.249.886h22.748A12.026 12.026 0 0024 12.005C24 5.377 18.621 0 11.988 0z"
        }
      ],
      source: "https://simpleicons.org/?q=railway"
    }
  },
  palette: [
    "#0B0D0E",
    "#6B42C2",
    "#A78BFE"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; one dynamic client registration as TIMON accepted (201)"
  }
};

// src/catalog/raindrop.json
var raindrop_default = {
  slug: "raindrop",
  name: "Raindrop.io",
  publisher: "Raindrop.io",
  category: "research",
  tagline: {
    en: "Bookmarks, collections, tags and highlights",
    fr: "Signets, collections, tags et surlignages"
  },
  description: {
    en: "Lets your agents search your Raindrop.io bookmarks, read their content, save new ones and organise collections, tags and highlights. They can delete: a bookmark goes to the trash, and is removed for good if already there. Text and semantic search need a Pro plan.",
    fr: "Vos agents cherchent dans vos signets Raindrop.io, en lisent le contenu, en ajoutent et rangent collections, tags et surlignages. Ils peuvent supprimer : un signet va à la corbeille, ou disparaît pour de bon s’il y est déjà. La recherche plein texte et sémantique demande un abonnement Pro."
  },
  examples: {
    en: [
      "Find the articles I saved about pricing",
      "Save these links in my reading list",
      "Which of my tags are duplicates? Merge them"
    ],
    fr: [
      "Retrouve les articles que j’ai gardés sur les tarifs",
      "Enregistre ces liens dans ma liste de lecture",
      "Quels tags font doublon ? Fusionne-les"
    ]
  },
  mcp: {
    url: "https://api.raindrop.io/rest/v2/ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://raindrop.io",
    privacy: "https://help.raindrop.io/privacy",
    terms: "https://help.raindrop.io/terms"
  },
  registry: {
    name: "io.raindrop/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Ra",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 0 48 48",
      paths: [
        {
          d: "M35.314 9.686c6.248 6.249 6.248 16.38 0 22.628q-.314.313-.64.605L24 43 13.326 32.92q-.326-.293-.64-.606c-6.248-6.249-6.248-16.38 0-22.628s16.38-6.248 22.628 0",
          fill: "#1988E0"
        },
        {
          d: "M12 19c6.627 0 12 5.373 12 12v12H12C5.373 43 0 37.627 0 31s5.373-12 12-12",
          fill: "#2CC3ED"
        },
        {
          d: "M24 43V31l.004-.305C24.166 24.209 29.474 19 36 19c6.627 0 12 5.373 12 12s-5.373 12-12 12z",
          fill: "#3147FF"
        },
        {
          d: "M24 43 13.326 32.92q-.326-.293-.64-.606a15.97 15.97 0 0 1-4.63-12.65A12 12 0 0 1 12 19c6.525 0 11.834 5.209 11.996 11.695L24 31Z",
          fill: "#0CB5E0"
        },
        {
          d: "M36 19c1.382 0 2.71.234 3.945.664a15.97 15.97 0 0 1-5.27 13.255L24 43V31l.004-.305C24.166 24.209 29.474 19 36 19Z",
          fill: "#3152FF"
        }
      ],
      source: "https://help.raindrop.io/integrations/mcp"
    }
  },
  palette: ["#1988E0", "#2CC3ED", "#3147FF"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/readai.json
var readai_default = {
  slug: "readai",
  name: "Read AI",
  publisher: "Read AI",
  category: "productivity",
  tagline: {
    en: "Meeting notes, transcripts and recordings",
    fr: "Notes, transcriptions et enregistrements de réunion"
  },
  description: {
    en: "Lets your agents find your Read AI meetings and read their summaries, action items, transcripts and recordings, and tidy folders. They can also share a report, with an email invitation to anyone you name, and send the Read AI notetaker into a video meeting.",
    fr: "Vos agents retrouvent vos réunions Read AI, lisent résumés, actions, transcriptions et enregistrements, et rangent les dossiers. Ils peuvent aussi partager un compte rendu, avec invitation par e-mail à la personne désignée, et envoyer le preneur de notes Read AI dans une visioconférence."
  },
  examples: {
    en: [
      "What was decided about pricing in last week’s meetings?",
      "List the action items assigned to me since Monday",
      "Share the report of today’s client call with a colleague"
    ],
    fr: [
      "Qu’a-t-on décidé sur les tarifs dans les réunions de la semaine dernière ?",
      "Liste les actions qui me reviennent depuis lundi",
      "Partage le compte rendu de l’appel client du jour avec un collègue"
    ]
  },
  mcp: {
    url: "https://api.read.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.read.ai",
    privacy: "https://www.read.ai/privacy-policy",
    terms: "https://www.read.ai/termsofservice"
  },
  registry: {
    proof: "publisher",
    evidence: "https://support.read.ai/api/v2/help_center/en-us/articles/49381158409491.json"
  },
  icon: {
    monogram: "Re",
    color: "#5861F4",
    logo: {
      viewBox: "143 143 294 294",
      paths: [
        {
          d: "M399.317 288.907C399.317 349.885 349.885 399.317 288.907 399.317C227.929 399.317 178.497 349.885 178.497 288.907C178.497 227.929 227.929 178.497 288.907 178.497C349.885 178.497 399.317 227.929 399.317 288.907ZM288.907 373.081C335.395 373.081 373.081 335.395 373.081 288.907C373.081 242.419 335.395 204.733 288.907 204.733C242.419 204.733 204.733 242.419 204.733 288.907C204.733 335.395 242.419 373.081 288.907 373.081Z",
          fill: "#FFFFFF"
        },
        {
          d: "M253.252 301.182C253.792 300.986 254.389 301.266 254.6 301.801C260.011 315.474 273.349 325.115 288.907 325.115C304.465 325.115 317.803 315.474 323.213 301.801C323.425 301.266 324.021 300.986 324.562 301.182L347.264 309.426C347.805 309.623 348.084 310.222 347.879 310.759C338.817 334.476 315.849 351.351 288.907 351.351C261.965 351.351 238.997 334.476 229.935 310.759C229.729 310.222 230.009 309.623 230.55 309.426L253.252 301.182Z",
          fill: "#FFFFFF"
        },
        {
          d: "M410.248 401.503V358.818C410.248 358.243 410.715 357.776 411.29 357.776H435.443C436.018 357.776 436.484 358.243 436.484 358.818V401.503C436.484 420.823 420.823 436.484 401.503 436.484H358.818C358.243 436.484 357.776 436.018 357.776 435.443V411.29C357.776 410.715 358.243 410.248 358.818 410.248H401.503C406.333 410.248 410.248 406.333 410.248 401.503Z",
          fill: "#FFFFFF"
        },
        {
          d: "M169.752 178.497V221.182C169.752 221.757 169.285 222.224 168.71 222.224H144.557C143.982 222.224 143.516 221.757 143.516 221.182V178.497C143.516 159.177 159.177 143.516 178.497 143.516H221.182C221.757 143.516 222.224 143.982 222.224 144.557V168.71C222.224 169.285 221.757 169.752 221.182 169.752H178.497C173.667 169.752 169.752 173.667 169.752 178.497Z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://www.read.ai"
    }
  },
  palette: ["#4361EE", "#7B61FF"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (200)"
  }
};

// src/catalog/readwise.json
var readwise_default = {
  slug: "readwise",
  name: "Readwise",
  publisher: "Readwise",
  category: "research",
  tagline: {
    en: "Your highlights and Reader documents",
    fr: "Vos surlignages et vos documents Reader"
  },
  description: {
    en: "Lets your agents search your Readwise highlights and Reader documents and answer from what you saved. They can also save documents, create, edit and delete highlights, change tags and move documents, for example to the archive.",
    fr: "Vos agents cherchent dans vos surlignages Readwise et vos documents Reader et répondent à partir de ce que vous avez gardé. Ils peuvent aussi enregistrer des documents, créer, modifier et supprimer des surlignages, gérer les étiquettes et déplacer des documents."
  },
  examples: {
    en: [
      "What did I highlight about deliberate practice?",
      "Summarise the articles I saved this week",
      "Tag my unread documents about design and move them to the shortlist"
    ],
    fr: [
      "Qu’ai-je surligné à propos de la pratique délibérée ?",
      "Résume les articles que j’ai enregistrés cette semaine",
      "Étiquette mes documents non lus sur le design et mets-les dans la sélection"
    ]
  },
  mcp: {
    url: "https://mcp2.readwise.io/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://readwise.io",
    privacy: "https://readwise.io/privacy-policy",
    terms: "https://readwise.io/terms-of-service"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.readwise.io/tools/mcp"
  },
  icon: {
    monogram: "Rw",
    color: "#000000",
    logo: {
      viewBox: "10.83 10.84 29.3 29.3",
      paths: [
        {
          d: "M36.2225 35.7866C37.2767 37.5404 38.1366 38.1234 39.8953 38.3323V40.0861H31.2186L23.091 26.527H21.0603V35.4174C21.0603 37.7979 21.6481 38.1282 24.15 38.3371V40.0909H11.0525V38.3371C13.5544 38.1282 14.1423 37.793 14.1423 35.4174V15.5524C14.1423 13.1331 13.6322 12.8416 11.0525 12.6327V10.8789H24.5338C32.6615 10.8789 36.9075 12.589 36.9075 18.5985C36.9075 23.1457 34.6971 25.3173 30.2422 26.0655L36.2225 35.7866ZM20.9543 23.7446C23.1016 21.9568 29.5824 21.9276 29.5824 21.9276C29.8933 21.8596 30.1071 21.5827 30.0925 21.2669C30.0925 21.2669 29.0334 15.2914 29.7184 14.0234Z"
        }
      ],
      source: "https://d34adp677peecb.cloudfront.net/static/images/new_icons/logo-standalone-dark.3c96569ac523.svg"
    }
  },
  palette: [
    "#376EF2",
    "#000000"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic client registration accepted (201) for the local redirect address"
  }
};

// src/catalog/refero.json
var refero_default = {
  slug: "refero",
  name: "Refero",
  publisher: "Refero",
  category: "design",
  tagline: {
    en: "Design references from real products",
    fr: "Références de design tirées de vrais produits"
  },
  description: {
    en: "Lets your agents search Refero’s catalogue of design styles, real web and iOS screens and user flows, so that what they design starts from shipped products. Read only. Refero requires a paid plan for this access.",
    fr: "Vos agents cherchent dans le catalogue Refero de styles graphiques, d’écrans web et iOS réels et de parcours, pour que leurs maquettes partent de produits existants. Lecture seule. Refero exige une offre payante pour cet accès."
  },
  examples: {
    en: [
      "Find fintech products with a strong dashboard design",
      "Show me subscription cancellation flows with a retention offer",
      "Which styles suit the website of a developer tool?"
    ],
    fr: [
      "Trouve des produits de fintech au tableau de bord réussi",
      "Montre-moi des parcours de résiliation avec une offre de rétention",
      "Quels styles conviennent au site d’un outil pour développeurs ?"
    ]
  },
  mcp: {
    url: "https://api.refero.design/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://refero.design",
    privacy: "https://doc.refero.design/legal/privacy-policy",
    terms: "https://doc.refero.design/legal/terms-of-use"
  },
  registry: {
    name: "io.github.referodesign/refero",
    proof: "documented",
    evidence: "https://doc.refero.design/mcp/getting-started.md"
  },
  icon: {
    monogram: "Re",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 0 48 48",
      paths: [
        {
          d: "M0 24a24 24 0 1 1 48 0a24 24 0 1 1 -48 0ZM4.571400000000001 24a19.4286 19.4286 0 1 0 38.8572 0a19.4286 19.4286 0 1 0 -38.8572 0Z"
        },
        {
          d: "M17.85 35.4286H13.1429L17.497 11.4286H27.3427C31.5007 11.4286 34.2857 14.819 34.2857 18.2857C34.2857 21.4857 32.599 23.5048 30.9515 24.6095C29.9708 25.2571 28.8725 25.7524 27.6565 26.0952L31.7752 35.4286H26.4797L22.9886 26.6667H19.4583L17.85 35.4286ZM21.4196 15.8095L20.2428 22.2857H25.6952C27.735 22.2857 29.5394 20.7238 29.5394 18.8571C29.5394 17.3333 28.3233 15.8095 26.5582 15.8095H21.4196Z"
        }
      ],
      source: "https://styles.refero.design/refero-logo.svg"
    }
  },
  palette: [
    "#0D0F15",
    "#FCFCFC"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted on 2026-12-26"
  }
};

// src/catalog/render.json
var render_default = {
  slug: "render",
  name: "Render",
  publisher: "Render",
  category: "code",
  tagline: {
    en: "Services, databases, logs and metrics",
    fr: "Services, bases de données, journaux et métriques"
  },
  description: {
    en: "Lets your agents manage your Render resources: list and create services and databases, redeploy, read logs and metrics, change environment variables. These changes can be destructive and billed.",
    fr: "Vos agents gèrent vos ressources Render : lister et créer services et bases de données, redéployer, lire journaux et métriques, modifier les variables d’environnement. Ces changements peuvent être destructeurs et facturés."
  },
  examples: {
    en: [
      "List my services and their status",
      "Show the errors in the logs of my API",
      "Redeploy the API service and clear the build cache"
    ],
    fr: [
      "Liste mes services et leur état",
      "Montre les erreurs dans les journaux de mon API",
      "Redéploie le service d’API en vidant le cache de build"
    ]
  },
  mcp: {
    url: "https://mcp.render.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "key",
    header: "Authorization",
    prefix: "Bearer ",
    help_url: "https://render.com/docs/api-keys",
    label: {
      en: "Render API key",
      fr: "Clé d’API Render"
    }
  },
  links: {
    website: "https://render.com",
    privacy: "https://render.com/privacy",
    terms: "https://render.com/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://render.com/docs/mcp-server"
  },
  icon: {
    monogram: "Re",
    color: "#000000",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M18.263.007c-3.121-.147-5.744 2.109-6.192 5.082-.018.138-.045.272-.067.405-.696 3.703-3.936 6.507-7.827 6.507-1.388 0-2.691-.356-3.825-.979a0.2020.202 0 0 0-.302.178V24H12v-8.999c0-1.656 1.338-3 2.987-3h2.988c3.382 0 6.103-2.817 5.97-6.244-.12-3.084-2.61-5.603-5.682-5.75"
        }
      ],
      source: "https://simpleicons.org/?q=render"
    }
  },
  palette: [
    "#581CCB",
    "#7E64FB"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "key: anonymous initialize refused with 401; publisher gives the Authorization Bearer header"
  }
};

// src/catalog/restream.json
var restream_default = {
  slug: "restream",
  name: "Restream",
  publisher: "Restream",
  category: "marketing",
  tagline: {
    en: "Live streams, destinations and their audience figures",
    fr: "Directs, plateformes de diffusion et audiences"
  },
  description: {
    en: "Lets your agents create, schedule, rename and remove Restream events, pick the platforms each one streams to, prepare the studio, upload videos, cut clips and manage webinars, then read viewer counts, chat and transcripts. An event can go live on your public channels.",
    fr: "Vos agents créent, programment, renomment et retirent des événements Restream, choisissent les plateformes, préparent le studio, importent des vidéos, taillent des extraits et gèrent des webinaires, puis lisent audiences, chat et transcriptions. Un direct peut partir sur vos chaînes publiques."
  },
  examples: {
    en: [
      "Schedule my usual Friday stream for 6 pm",
      "How many viewers did my last stream get on each platform?",
      "What did the chat ask most during yesterday’s stream?"
    ],
    fr: [
      "Programme mon direct habituel de vendredi à 18 h",
      "Combien de spectateurs par plateforme pour mon dernier direct ?",
      "Quelles questions revenaient le plus dans le chat d’hier ?"
    ]
  },
  mcp: {
    url: "https://mcp.restream.io/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://restream.io",
    privacy: "https://restream.io/privacy-policy",
    terms: "https://restream.io/terms-of-service"
  },
  registry: {
    proof: "publisher",
    evidence: "https://support.restream.io/en/articles/15645895-connect-restream-mcp-server-to-your-ai-assistant"
  },
  icon: {
    monogram: "Rs",
    color: "#FFFFFF",
    image: {
      type: "webp",
      data: "UklGRioDAABXRUJQVlA4TB4DAAAvf8AfAAUlbJsMydYfkXUwPNe2bdu2ba+M5X3uztrZtm3btu17u+fp7oz4Lytn5lSsT0T/J4DTiu6WszWat0d/ZGSkk/mfuedNZfxqgb7+vtHtn3GWmRdYdavDz7n79Z9JmnlDfTkLxn54pX0u/JJkbqjZIaMlIqKaqgoAZtntSbIXTE1JlQDY83nSYgIgooLpTuzQovp3BWz2JS0wSMJiH9ECAxJW/IEWGSZgj5xDQ8IVtNAEC/zOxkvVv1NKMhpQnMte09VNKmUVNui6N5pg9Z223mabbTZbd7kBAFokMvASc6Ml3MuOmXVaP757x+6TISWocGHj3c/M/39qWWhJkv3pDXefd/0/zYxfLA4tUKzRY8Pdzx7/v8NLNBUIZm3R4zD/YQGkesCEXyJh5jqj8FUoPd+xrPowlMw9oUWfh9LjZkglk34JxTrLlwjmarM5x0H2V6aH1FNsYIFYj8cioX6Fo+hBuHXJ24dUChJuYK/h7rOOmRlJjlw4BEH9JPN+QWu4x/mf+dsnz1wfUJTgMBobDZhr0UUWXXTRRRaYYwBQQaHowKveeHU1oTjhRBqbTvS/RVBeYfU/3RtvLBMWeZ/GsLTCwm/SGFYCNv+SxrgwxyltZsY1cMSHpDEqxTIfkz1nDKKiUiQzv+ZdNvAojW7C1vQwhmeeYeZJkAIIbqPFkHDJB29+cH2/SIHK0r+aB/EoSe4DLZCEU5mDuNc62T+ZXqQeVGf+1C2G+9mj82RoARQH0eMw+2kxSQXQCU8zh8HMSyBSkLBR1zwMt7wGtEAU1zCHQePDolIPKgv/Zh6GO/dAKoDgJFoYzHxretUCleneZQ6DxuNRgoS96R6G+49zixSI6iO0MGg8H1oAxWpd8zjsj9WQCkRwHnMYzLw9aQGSzPetWxh0bgMtgOJEehzG14ZUCkQG3qSFwcwjkQqQsC3N4/AP5xAtEK3uZA6DmadBCpCwYss8DPfW0tACKM6lNccsKL+vHjNvUpTP9AW9Kb5aoK+/r/5g30MFnjvb9g311e8fnHwkzRuB9PYoZhZbu7TVbrcYqXPazAE=",
      source: "https://restream.io/apple-touch-icon.png"
    }
  },
  palette: [
    "#000000",
    "#5683FF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/revenuecat.json
var revenuecat_default = {
  slug: "revenuecat",
  name: "RevenueCat",
  publisher: "RevenueCat",
  category: "business",
  tagline: {
    en: "Subscriptions, products and paywalls of your apps",
    fr: "Abonnements, produits et paywalls de vos applications"
  },
  description: {
    en: "Lets your agents manage your RevenueCat projects: apps, products, entitlements, offerings and paywalls, change product prices and availability in App Store Connect and Google Play, and read charts and experiment results. Connects with a secret API v2 key, whose permissions set what an agent may change.",
    fr: "Vos agents gèrent vos projets RevenueCat : applications, produits, droits, offres et paywalls, changent prix et disponibilité des produits dans App Store Connect et Google Play, et lisent les graphiques et les résultats d’expériences. La connexion se fait avec une clé API v2 secrète, dont les droits fixent ce qu’un agent peut changer."
  },
  examples: {
    en: [
      "Which offering is live for my iOS app?",
      "Create a yearly product and add it to the default offering",
      "How did revenue move over the last 30 days?"
    ],
    fr: [
      "Quelle offre est en ligne pour mon application iOS ?",
      "Crée un produit annuel et ajoute-le à l’offre par défaut",
      "Comment le revenu a-t-il évolué sur 30 jours ?"
    ]
  },
  mcp: {
    url: "https://mcp.revenuecat.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "key",
    header: "Authorization",
    prefix: "Bearer ",
    help_url: "https://www.revenuecat.com/docs/projects/authentication",
    label: {
      en: "Secret API key (v2)",
      fr: "Clé API secrète (v2)"
    }
  },
  links: {
    website: "https://www.revenuecat.com",
    privacy: "https://www.revenuecat.com/privacy",
    terms: "https://www.revenuecat.com/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://www.revenuecat.com/docs/tools/mcp.md"
  },
  icon: {
    monogram: "RC",
    color: "#F2545B",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M4.3036.3999c-1.5246 0-3.2129.1508-4.303.4136v14.9997c.3083.1722.8432.28 1.5632.28.7404 0 1.2553-.1072 1.5433-.28v-5.2323a14.8588 14.8588 0 0 0 2.121.1512h.3294l2.8604 5.0588c.432.195 1.0288.3024 1.9348.3024.8033 0 1.38-.1104 1.6476-.3024l-3.437-5.8358c1.4195-.8004 2.326-2.2698 2.326-4.4964C10.8894 1.827 8.4232.4 4.3037.4zm15.4543 0c-1.3788 0-2.624.2707-3.6901.7945-2.4552 1.203-3.9609 3.7376-3.9609 7.3627 0 4.8245 2.6552 7.7155 7.1659 7.7155.9 0 1.5868-.3014 2.005.2554.4194.5568-.3582 1.2165-.7746 1.5105-1.6338 1.1544-5.7217-.1024-9.4908-.4804C5.5994 17.015.9264 16.3009.146 19.1928c-.4104 1.5264.1225 2.5013.6421 3.0503 1.044 1.1046 2.882 1.357 4.344 1.357a13.959 13.959 0 0 0 2.0508-.1558 1.311 1.311 0 0 0 1.023-.8063c.1674-.4254.0861-.904-.212-1.2562a1.3464 1.3464 0 0 0-1.2352-.4523c-1.5012.2706-3.6213.8685-4.4343.0105-.2748-.291-.2268-1.0037 0-1.2257.6048-.8748 4.493-.5393 8.4127-.0293 4.329.4344 8.4023 1.8609 10.945.6351.9955-.48 2.318-1.1941 2.318-3.792h-.0012c0-1.1473-.1489-2.274-.4476-3.3797-1.3818.1872-2.4783.2857-3.2883.2941-2.845 0-4.869-1.4484-4.869-5.0963 0-3.648 2.0461-5.1573 5.0179-5.1573 1.2011 0 2.129.2512 3.1405.7336.1062-.9234-.1058-2.1605-.5906-2.8523-.78-.4608-2.0014-.6703-3.2038-.6703zM4.51 3.1889c2.0579 0 3.2108.7111 3.2108 2.4421 0 1.6824-1.0912 2.3554-2.8816 2.3554a10.2838 10.2838 0 0 1-1.7706-.1511V3.3166a7.7782 7.7782 0 0 1 1.4413-.1277z"
        }
      ],
      source: "https://simpleicons.org/?q=revenuecat"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "key: anonymous initialize refused (401); dynamic registration refused (400 invalid_client)"
  }
};

// src/catalog/riverside.json
var riverside_default = {
  slug: "riverside",
  name: "Riverside",
  publisher: "Riverside",
  category: "design",
  tagline: {
    en: "Podcast and video recordings, clips and posts",
    fr: "Enregistrements podcast et vidéo, clips et publications"
  },
  description: {
    en: "Lets your agents search the transcripts of your Riverside recordings, cut and edit clips, schedule or publish them to linked social accounts, and manage your podcast episodes. The agent can publish publicly. Riverside offers this access on its Grow, Webinar and Business plans.",
    fr: "Vos agents cherchent dans les transcriptions de vos enregistrements Riverside, en tirent des clips, les programment ou les publient sur les comptes sociaux reliés, et gèrent vos épisodes de podcast. L’agent peut publier. Riverside réserve cet accès aux offres Grow, Webinar et Business."
  },
  examples: {
    en: [
      "Find where we talked about pricing in my last episodes",
      "Cut three clips from my latest recording",
      "Schedule this clip for Tuesday at 9am"
    ],
    fr: [
      "Retrouve où nous avons parlé des tarifs dans mes derniers épisodes",
      "Tire trois clips de mon dernier enregistrement",
      "Programme ce clip mardi à 9 h"
    ]
  },
  mcp: {
    url: "https://mcp.riverside.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://riverside.com",
    privacy: "https://riverside.com/privacy-policy",
    terms: "https://riverside.com/terms-conditions"
  },
  registry: {
    proof: "publisher",
    evidence: "https://support.riverside.com/api/v2/help_center/en-us/articles/37803607978141.json"
  },
  icon: {
    monogram: "Ri",
    color: "#090A0C",
    logo: {
      viewBox: "6.08 6 12.96 12.96",
      paths: [
        {
          d: "M19 12.79C18.8 13.37 18.46 14.23 17.96 15.04C17.43 15.91 16.84 16.51 16.22 16.81C15.9 16.97 15.57 17.05 15.24 17.05C15.11 17.05 14.98 17.04 14.86 17.01C14.4 16.92 13.96 16.69 13.56 16.3C12.86 15.62 12.26 14.47 11.71 12.77C11.16 11.06 10.66 10.34 10.34 10.03C10.18 9.88 10.08 9.84 10.03 9.83C10 9.83 9.95 9.83 9.85 9.87C9.57 10 9.22 10.38 8.88 10.92C8.55 11.44 8.23 12.1 7.98 12.8C7.8 13.3 7.25 13.56 6.74 13.38C6.49 13.29 6.29 13.12 6.18 12.88C6.07 12.65 6.06 12.39 6.14 12.15C6.35 11.57 6.71 10.71 7.22 9.9C7.77 9.03 8.37 8.44 9 8.14C9.45 7.93 9.91 7.86 10.37 7.94C10.84 8.02 11.28 8.26 11.68 8.64C12.39 9.32 13 10.48 13.55 12.18C14.1 13.89 14.59 14.62 14.91 14.92C15.07 15.08 15.17 15.11 15.2 15.11C15.22 15.11 15.26 15.12 15.35 15.07C15.62 14.94 15.96 14.56 16.28 14.03C16.6 13.51 16.9 12.84 17.14 12.15C17.31 11.65 17.86 11.38 18.37 11.55C18.62 11.63 18.82 11.81 18.94 12.04C19.05 12.27 19.07 12.53 18.99 12.77L19 12.79Z"
        }
      ],
      source: "https://riverside.com"
    }
  },
  palette: [
    "#090A0C",
    "#9671FF",
    "#DFFF84"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted on 2026-12-26"
  }
};

// src/catalog/roam.json
var roam_default = {
  slug: "roam",
  name: "Roam Research",
  publisher: "Roam Research",
  category: "productivity",
  tagline: {
    en: "Your graph: pages, blocks and daily notes",
    fr: "Votre graphe : pages, blocs et notes quotidiennes"
  },
  description: {
    en: "Lets your agents search and read the graphs you choose, then create and edit pages and blocks, add to the daily notes and comment. They can also delete pages and blocks, which may be hard or impossible to undo.",
    fr: "Vos agents cherchent et lisent dans les graphes que vous choisissez, puis créent et modifient pages et blocs, complètent les notes quotidiennes et commentent. Ils peuvent aussi supprimer des pages et des blocs, ce qui peut être difficile, voire impossible, à annuler."
  },
  examples: {
    en: [
      "What did I write about this project this month?",
      "Add today’s meeting notes to my daily page",
      "List the pages that link to this idea"
    ],
    fr: [
      "Qu’ai-je écrit sur ce projet ce mois-ci ?",
      "Ajoute les notes de la réunion à ma page du jour",
      "Liste les pages qui renvoient à cette idée"
    ]
  },
  mcp: {
    url: "https://mcp.roamresearch.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://roamresearch.com",
    privacy: "https://roamresearch.com/#/app/help/page/bnQcAUM0i",
    terms: "https://roamresearch.com/#/app/help/page/MHRK1dgTE"
  },
  registry: {
    proof: "publisher",
    evidence: "https://mcp.roamresearch.com/"
  },
  icon: {
    monogram: "Ro",
    color: "#343A40",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M11.14.028C7.315.36 4.072 2.263 1.98 5.411.487 7.646-.232 10.589.067 13.211c.32 2.772 1.4 5.124 3.242 7.049 4.643 4.852 12.252 5.001 17.038.343 1.085-1.057 1.738-1.959 2.407-3.303a11.943 11.943 0 0 0-2.429-13.925C18.372 1.495 16.015.388 13.27.078c-.68-.083-1.56-.1-2.13-.05zm4.814 2.567c1.112.437 2.086 1.068 3.032 1.986.62.598 1.323 1.46 1.3 1.599-.016.072-1.626.725-1.792.725-.056 0-.078-.072-.078-.25 0-.138-.011-.248-.028-.248-.01 0-.758.459-1.654 1.023-.897.565-1.666 1.024-1.71 1.024-.05 0-.133-.061-.194-.139-.127-.16-.216-.171-.354-.044-.066.056-.1.166-.1.316v.226l-.824.46c-.46.249-.89.453-.968.453h-.144V8.161c0-.863.016-2.025.038-2.573.034-.99.04-1.007.155-1.007.117 0 .128-.028.155-.514.067-1.107.25-1.284 1.362-1.323l.514-.016.16-.233c.156-.226.167-.226.366-.171.116.028.46.15.764.271zm-7.05.011l.122.183.641-.006c.604 0 .659.011.902.15.355.21.482.497.526 1.145l.033.498.172.016.171.017.017 2.716.011 2.722-.232.138a3.024 3.024 0 0 0-.936.875l-.177.27h-5.24v-.325l-.592-.017-.598-.017-.398-.586c-.332-.493-.454-.626-.758-.825-.415-.265-.404-.193-.139-1.023.659-2.025 2.203-3.945 4.1-5.107.67-.409 1.932-.995 2.159-1.001.055-.005.155.078.216.177zm12.163 4.902c.354.686.725 1.588.725 1.765 0 .071-.1.149-.327.26-.326.154-.393.237-.393.503 0 .155-.166.36-.564.692l-.327.27h-.99v.333h-2.767v-.886l-.332-.42c-.183-.227-.332-.432-.332-.454 0-.022 1.073-.68 2.39-1.46 2.17-1.29 2.402-1.417 2.485-1.34.05.045.244.377.432.737zm-5.556 3.087c.243.354.454.664.46.686.01.027-.394.05-.892.05h-.918l-.2-.332c-.11-.183-.193-.36-.182-.388.028-.083 1.167-.708 1.234-.68.033.011.254.31.498.664zm-7.282 2.567c.254.398.442.741.415.769-.111.1-5.163 3.32-5.213 3.32-.155 0-.813-1.317-1.024-2.048-.249-.863-.265-.769.188-1.045.178-.111.371-.321.637-.703l.387-.548.603-.027.609-.028.017-.21.016-.205H7.77l.459.725zm1.815-.476c.066.122.127.249.127.288 0 .077-.996.686-1.057.647-.05-.028-.714-1.1-.714-1.15 0-.023.343-.028.758-.023l.758.017.128.221zm9.158-.044l.016.21.554.028c.597.027.525 0 1.184.481.011.006.06.194.11.41.095.425.128.459.493.547.288.072.293.133.072.78-.57 1.682-1.787 3.425-3.287 4.686-.642.542-.603.542-.559-.055.045-.614-.027-.935-.254-1.162-.26-.255-.526-.221-1.3.177-.51.26-.698.332-.897.332-.327 0-.631-.094-.825-.255l-.16-.127.393-.36c.42-.381.62-.73.525-.907-.16-.298-.453-.37-1.045-.26-.498.1-.864.105-1.013.028-.188-.105-.288-.376-.26-.741.028-.332.022-.343-.216-.62l-.238-.282v-1.765l.393-.271c.216-.144.559-.448.758-.675l.37-.404h5.17l.017.205zm-7.814 2.157v.758l-.276.282-.277.283.083.238c.1.282.105.52.022.674-.1.194-.293.222-.896.133a8.212 8.212 0 0 0-.764-.083c-.68 0-.703.482-.06 1.256.31.37.31.365-.084.564-.553.277-.902.25-1.389-.116-.41-.304-.647-.393-.968-.36-.21.017-.31.061-.443.2l-.177.177.006.686c0 .382-.011.691-.023.691-.06 0-1.023-.846-1.45-1.272-.442-.448-.995-1.123-.995-1.217 0-.044 1.516-.72 1.615-.72.034 0 .045.084.034.194-.011.105-.006.194.01.194.017 0 1.362-.747 2.989-1.66a204.276 204.276 0 0 1 3.005-1.66c.022 0 .038.343.038.758z"
        }
      ],
      source: "https://simpleicons.org/?q=roamresearch"
    }
  },
  palette: ["#343A40", "#FFFFFF"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/runpod.json
var runpod_default = {
  slug: "runpod",
  name: "Runpod",
  publisher: "Runpod",
  category: "code",
  tagline: {
    en: "GPU Pods, serverless endpoints and storage",
    fr: "Pods GPU, endpoints serverless et stockage"
  },
  description: {
    en: "Lets your agents create and manage Runpod Pods, serverless endpoints, templates, network volumes and container registries. Starting compute is billed, and they can delete resources.",
    fr: "Vos agents créent et gèrent vos Pods, endpoints serverless, modèles, volumes réseau et registres de conteneurs Runpod. Démarrer du calcul est facturé, et ils peuvent supprimer des ressources."
  },
  examples: {
    en: [
      "List my running Pods and their GPUs",
      "Create a serverless endpoint from this template",
      "Stop the Pods I no longer use"
    ],
    fr: [
      "Liste mes Pods actifs et leurs GPU",
      "Crée un endpoint serverless à partir de ce modèle",
      "Arrête les Pods que je n’utilise plus"
    ]
  },
  mcp: {
    url: "https://mcp.runpod.io/",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.runpod.io",
    privacy: "https://www.runpod.io/legal/privacy-policy",
    terms: "https://www.runpod.io/legal/terms-of-service"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.runpod.io/get-started/mcp-servers.md"
  },
  icon: {
    monogram: "Rp",
    color: "#5D29F0",
    logo: {
      viewBox: "-1.523 4.035 197.93 197.93",
      paths: [
        {
          d: "M170.04 163.76C180.216 157.899 186.485 147.067 186.485 135.344L186.485 70.656C186.485 58.933 180.216 48.101 170.04 42.24L113.887 9.896C103.71 4.035 91.173 4.035 80.997 9.896L24.843 42.24C14.667 48.101 8.398 58.933 8.398 70.656L8.398 135.344C8.398 147.067 14.667 157.899 24.843 163.76L80.997 196.104C91.173 201.965 103.711 201.965 113.887 196.104L170.04 163.76ZM170.04 135.344C170.04 141.205 166.906 146.621 161.818 149.552L132.428 166.48C129.838 167.972 128.543 168.718 127.48 168.607C126.553 168.51 125.711 168.025 125.163 167.272C124.535 166.41 124.535 164.918 124.535 161.934L124.535 128.078C124.535 122.217 127.669 116.801 132.757 113.87L148.493 104.806C150.654 103.562 151.734 102.939 152.52 102.068C153.214 101.298 153.739 100.39 154.058 99.404C154.42 98.290 154.418 97.045 154.413 94.556L154.412 93.808C154.405 90.084 154.402 88.223 153.616 87.147C152.931 86.208 151.879 85.603 150.721 85.482C149.393 85.344 147.777 86.275 144.545 88.136L124.535 99.662C114.359 105.523 108.09 116.355 108.09 128.078V177.704C108.09 179.434 107.165 181.031 105.664 181.896C100.576 184.827 94.307 184.827 89.219 181.896L33.066 149.552C27.978 146.621 24.843 141.205 24.843 135.344L24.843 102.001C24.843 99.017 24.843 97.525 25.471 96.662C26.019 95.910 26.861 95.425 27.788 95.328C28.851 95.216 30.146 95.962 32.737 97.454L61.518 114.031C66.606 116.961 69.740 122.378 69.740 128.239L69.740 145.503C69.740 147.992 69.740 149.237 70.104 150.35C70.425 151.336 70.951 152.243 71.647 153.012C72.434 153.881 73.516 154.502 75.679 155.743L76.328 156.115C79.564 157.971 81.182 158.9 82.509 158.759C83.666 158.636 84.718 158.029 85.401 157.089C86.185 156.012 86.185 154.15 86.185 150.426L86.185 128.239C86.185 116.516 79.916 105.684 69.740 99.823L27.715 75.618C25.938 74.595 24.843 72.703 24.843 70.656C24.843 64.795 27.977 59.379 33.066 56.448L89.219 24.104C94.307 21.173 100.576 21.173 105.664 24.104L134.734 40.848C137.325 42.340 138.62 43.086 139.055 44.060C139.434 44.910 139.434 45.880 139.055 46.729C138.62 47.703 137.325 48.449 134.734 49.941L105.21 66.947C100.121 69.878 93.853 69.878 88.765 66.947L72.223 57.419C70.576 56.471 69.753 55.996 68.876 55.806C68.101 55.638 67.299 55.631 66.521 55.786C65.642 55.962 64.811 56.422 63.148 57.343L61.097 58.479C57.773 60.320 56.110 61.241 55.548 62.462C55.057 63.527 55.047 64.751 55.520 65.824C56.061 67.055 57.708 68.003 61.001 69.900L80.542 81.155C90.718 87.017 103.256 87.017 113.432 81.155L156.327 56.448C158.026 55.469 160.119 55.469 161.818 56.448C166.906 59.379 170.04 64.795 170.04 70.656V135.344Z"
        }
      ],
      source: "https://www.runpod.io"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; one dynamic client registration as TIMON accepted (201)"
  }
};

// src/catalog/runway.json
var runway_default = {
  slug: "runway",
  name: "Runway",
  publisher: "Runway",
  category: "design",
  tagline: {
    en: "Video, image, audio and 3D generation",
    fr: "Génération de vidéos, d’images, de sons et de 3D"
  },
  description: {
    en: "Lets your agents generate and edit videos, images, audio and 3D with the models available in Runway, and follow the generations they start. Each generation spends the credits of your Runway account.",
    fr: "Vos agents génèrent et modifient des vidéos, des images, de l’audio et de la 3D avec les modèles disponibles dans Runway, et suivent les générations lancées. Chaque génération consomme les crédits de votre compte Runway."
  },
  examples: {
    en: [
      "Create a 15-second social video for this product",
      "Make headshots of new models from this casting brief",
      "Compose a short music track for this video"
    ],
    fr: [
      "Crée une vidéo de 15 secondes pour ce produit",
      "Fais des portraits de mannequins fictifs d’après ce brief de casting",
      "Compose une courte musique pour cette vidéo"
    ]
  },
  mcp: {
    url: "https://mcp.runwayml.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://runway.com",
    privacy: "https://runway.com/privacy-policy",
    terms: "https://runway.com/terms-of-use"
  },
  registry: {
    name: "com.runwayml/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Ru",
    color: "#0C0C0C",
    logo: {
      viewBox: "-0.01 -0.01 200.02 200.02",
      paths: [
        {
          d: "M153.324 199.878C129.093 202.093 108.833 173.699 93.3023 159.297C85.4492 215.882 -0.058357 210.518 2.98872e-05 153.117C0.0292233 129.008 2.98872e-05 70.0909 2.98872e-05 46.7398C2.98872e-05 38.3439 2.30631 29.8897 6.62694 22.7182C14.8303 8.81245 30.6823 -0.166499 46.8263 0.00841558C71.1444 0.037568 129.706 -0.0207369 153.324 0.00841558C210.777 0.00841558 216.236 85.4834 159.455 93.1796L186.4 120.087C216.002 147.928 193.786 201.102 153.324 199.878ZM140.275 166.206C156.973 183.406 183.627 156.761 166.432 140.086L119.722 93.442H93.5942C93.5942 95.9782 93.5942 117.726 93.5942 119.563L133.969 159.88L140.275 166.206ZM28.2885 153.146C27.909 177.051 65.6561 177.139 65.2766 153.146V46.7398C65.5977 34.8164 52.9861 25.3419 41.6007 29.0151C41.1044 29.1609 40.6373 29.3066 40.1994 29.4815C33.047 32.1344 28.0841 39.4517 28.2885 47.0896V153.146ZM153.324 65.1933C177.321 65.5723 177.292 27.8781 153.324 28.2571H89.8866C94.7036 38.4022 93.4774 54.2028 93.565 65.1933C97.0098 65.1933 151.631 65.1933 153.324 65.1933Z",
          fill: "#EFEEE6"
        }
      ],
      source: "https://runway.com"
    }
  },
  palette: [
    "#0C0C0C",
    "#EFEEE6"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted on 2026-12-26"
  }
};

// src/catalog/ryze.json
var ryze_default = {
  slug: "ryze",
  name: "Ryze AI",
  publisher: "Ryze AI",
  category: "marketing",
  tagline: {
    en: "Ad, analytics and store accounts",
    fr: "Comptes publicitaires, analytics et boutique"
  },
  description: {
    en: "Lets your agents report on the ad, analytics, store and CRM accounts you link in Ryze AI, such as Google Ads or Meta Ads. Write tools can change live campaigns and products, and spend money. Needs a Ryze AI plan or trial.",
    fr: "Vos agents analysent les comptes publicitaires, analytics, boutique et CRM reliés à Ryze AI, comme Google Ads ou Meta Ads. Certains outils modifient des campagnes et produits en ligne, et engagent des dépenses. Offre ou essai Ryze AI requis."
  },
  examples: {
    en: [
      "Which Google Ads campaigns cost the most per conversion?",
      "Compare Meta and Google spend and results this week",
      "Pause the ads that brought no conversion in 30 days"
    ],
    fr: [
      "Quelles campagnes Google Ads coûtent le plus par conversion ?",
      "Compare dépenses et résultats Meta et Google cette semaine",
      "Mets en pause les annonces sans conversion depuis 30 jours"
    ]
  },
  mcp: {
    url: "https://connector.get-ryze.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.get-ryze.ai",
    privacy: "https://www.get-ryze.ai/privacy",
    terms: "https://www.get-ryze.ai/terms-of-use"
  },
  registry: {
    proof: "publisher",
    evidence: "https://www.get-ryze.ai/integrations"
  },
  icon: {
    monogram: "Ry",
    color: "#0A0A0A",
    logo: {
      viewBox: "17.75 18 64 64",
      paths: [
        {
          d: "M57.97 81.64L57.6 81.51C57.5 81.32 57.45 81.09 57.3 80.93C57.12 80.74 56.83 80.7 56.64 80.51C56.46 80.33 56.33 80.09 56.24 79.85C55.98 79.13 55.86 78.37 55.58 77.66C55.34 77.03 54.92 76.47 54.69 75.83C54.39 75.04 54.29 74.18 54.01 73.38C53.7 72.51 53.2 71.73 52.93 70.85C52.55 69.6 52.36 68.3 52.06 67.02C52.01 66.79 51.97 66.55 51.87 66.34C51.83 66.25 51.73 66.2 51.66 66.13C51.5 66.59 51.3 67.04 51.17 67.52C50.96 68.25 50.74 68.98 50.63 69.73C50.51 70.62 50.62 71.53 50.49 72.42C50.32 73.55 49.98 74.64 49.72 75.75C49.65 76.01 49.61 76.27 49.5 76.5C49.32 76.89 48.98 77.2 48.85 77.61C48.69 78.15 48.78 78.74 48.66 79.29C48.6 79.57 48.45 79.84 48.29 80.08C48.21 80.22 48.09 80.34 47.94 80.42C47.73 80.53 47.5 80.63 47.27 80.64C46.26 80.68 45.25 80.68 44.24 80.59C43.86 80.55 43.52 80.34 43.15 80.26C42.58 80.14 41.99 80.16 41.44 79.98C41.18 79.9 41 79.65 40.78 79.48C40.72 79.22 40.57 78.97 40.59 78.71C40.65 77.71 40.81 76.72 41.02 75.74C41.35 74.19 41.74 72.65 42.19 71.14C42.55 69.92 43.07 68.75 43.46 67.54C43.55 67.26 43.62 66.96 43.65 66.66C43.79 65.31 43.82 63.95 43.97 62.6C44.04 61.94 44.22 61.3 44.3 60.65C44.31 60.56 44.26 60.48 44.23 60.4C44.12 60.36 44 60.28 43.88 60.26C43.75 60.25 43.62 60.31 43.49 60.33C43.39 60.53 43.23 60.71 43.19 60.92C43.1 61.5 43.23 62.11 43.09 62.68C42.73 64.2 42.34 65.72 41.7 67.14C40.93 68.86 39.78 70.38 38.88 72.03C38.42 72.89 38.07 73.81 37.62 74.68C37.17 75.56 36.76 76.45 36.2 77.26C35.96 77.61 35.58 77.82 35.26 78.09C34.81 78.08 34.34 78.18 33.9 78.05C33.13 77.81 32.41 77.42 31.71 77.03C31.27 76.78 30.89 76.42 30.48 76.11C30.43 75.87 30.33 75.64 30.33 75.39C30.32 75 30.37 74.61 30.45 74.23C30.49 74.01 30.57 73.79 30.67 73.58C31.56 71.71 32.46 69.85 33.39 68.01C33.76 67.28 34.16 66.57 34.58 65.88C34.85 65.44 35.25 65.08 35.46 64.61C35.71 64.05 35.74 63.41 35.94 62.83C36.1 62.34 36.29 61.85 36.54 61.4C36.9 60.76 37.47 60.25 37.77 59.59C38.05 58.96 38.11 58.24 38.28 57.57L37.24 56.27C37.16 56.3 37.05 56.3 36.98 56.37C36.44 56.86 35.99 57.46 35.43 57.93C34.33 58.87 33.09 59.63 32.03 60.59C30.75 61.75 29.73 63.18 28.41 64.3C27.88 64.76 27.16 64.92 26.55 65.28C26.27 65.44 26.06 65.72 25.76 65.85C25.43 65.98 25.07 66.06 24.72 66.03C24.45 66.01 24.2 65.87 23.98 65.71C23.69 65.49 23.44 65.21 23.22 64.92C22.8 64.35 22.39 63.76 22.08 63.13C21.97 62.9 22.02 62.62 21.98 62.37C22.14 62.13 22.26 61.86 22.45 61.65C23.01 61.04 23.59 60.45 24.23 59.92C24.69 59.52 25.28 59.3 25.72 58.88C27.03 57.62 28.15 56.17 29.46 54.9C29.92 54.44 30.46 54.07 31.01 53.72C31.65 53.3 32.4 53.05 33.03 52.6C33.91 51.97 34.67 51.19 35.49 50.48L35.35 50.35C34.86 50.34 34.37 50.37 33.89 50.34C33.43 50.3 32.98 50.17 32.52 50.14C31.87 50.1 31.22 50.08 30.57 50.12C29.03 50.22 27.51 50.45 25.98 50.55C23.73 50.68 21.49 50.77 19.24 50.81C18.99 50.82 18.72 50.8 18.49 50.69C18.3 50.61 18.15 50.44 18.04 50.27C17.95 50.14 17.92 49.96 17.92 49.8C17.9 48.8 17.84 47.79 17.96 46.8C17.99 46.49 18.17 46.2 18.36 45.95C18.5 45.76 18.71 45.61 18.94 45.54C19.93 45.25 20.94 44.96 21.97 44.88C25.78 44.58 29.61 44.56 33.43 44.4C33.4 44.32 33.39 44.22 33.32 44.17C32.79 43.75 32.17 43.44 31.65 43.01C31.2 42.65 30.86 42.16 30.42 41.8C29.97 41.43 29.48 41.09 28.97 40.8C28.66 40.63 28.32 40.53 27.98 40.43C27.24 40.23 26.47 40.16 25.74 39.93C24.96 39.68 24.2 39.34 23.47 38.98C23.05 38.77 22.64 38.52 22.29 38.21C21.85 37.83 21.58 37.29 21.13 36.92C20.73 36.59 20.22 36.41 19.76 36.15C19.69 35.89 19.52 35.63 19.54 35.35C19.58 34.8 19.7 34.24 19.91 33.72C20.1 33.27 20.52 32.93 20.71 32.48C20.85 32.17 20.76 31.79 20.9 31.48C21.1 31.01 21.37 30.55 21.72 30.16C21.86 30 22.11 29.98 22.3 29.88C22.51 29.94 22.75 29.93 22.94 30.04C23.25 30.23 23.44 30.6 23.77 30.77C24.33 31.07 24.99 31.14 25.55 31.44C26.44 31.91 27.2 32.62 28.1 33.08C28.99 33.54 30 33.74 30.89 34.2C33.02 35.29 35.14 36.41 37.15 37.7C38.54 38.59 39.73 39.75 41.06 40.73C41.15 40.8 41.28 40.8 41.39 40.84L41.54 40.71C41.47 40.56 41.43 40.39 41.33 40.26C40.71 39.42 40.07 38.6 39.39 37.81C38.79 37.11 38.06 36.52 37.51 35.78C36.87 34.93 36.48 33.91 35.84 33.05C35.04 31.98 34.01 31.1 33.21 30.02C32.25 28.74 31.5 27.32 30.58 26.01C29.99 25.18 29.32 24.41 28.7 23.6C28.71 23.44 28.65 23.26 28.73 23.11C28.87 22.85 29.07 22.61 29.31 22.43C29.58 22.22 29.95 22.17 30.22 21.97C30.43 21.82 30.53 21.56 30.72 21.39C30.86 21.27 31.02 21.17 31.19 21.09C31.61 20.9 32.06 20.8 32.48 20.6C32.78 20.47 33.03 20.23 33.33 20.1C33.6 19.98 33.89 19.9 34.18 19.87C34.42 19.84 34.67 19.86 34.91 19.93C35.18 20.01 35.45 20.15 35.68 20.33C36.16 20.69 36.62 21.08 37.02 21.53C38.17 22.82 39.33 24.12 40.32 25.55C40.62 25.99 40.64 26.58 40.85 27.07C40.99 27.37 41.15 27.67 41.36 27.92C42.87 29.73 44.58 31.37 46.02 33.23C46.59 33.97 46.94 34.86 47.35 35.7C47.56 36.13 47.66 36.62 47.86 37.05C47.94 37.22 48.04 37.39 48.18 37.52C48.24 37.59 48.35 37.59 48.44 37.63L48.82 37.35C48.86 37.1 48.93 36.85 48.93 36.6C48.93 35.08 48.58 33.54 48.81 32.04C49.1 30.17 50.12 28.46 50.48 26.6C50.66 25.66 50.33 24.68 50.42 23.73C50.57 22.14 50.85 20.56 51.18 19C51.23 18.77 51.38 18.56 51.54 18.39C51.64 18.28 51.79 18.2 51.93 18.18C52.65 18.08 53.38 18.03 54.1 18.03C54.44 18.03 54.79 18.07 55.12 18.18C55.58 18.33 56.02 18.56 56.43 18.81C56.57 18.9 56.68 19.03 56.75 19.17C56.84 19.34 56.94 19.54 56.91 19.73C56.83 20.3 56.47 20.82 56.45 21.4C56.41 22.46 56.87 23.51 56.74 24.57C56.54 26.17 55.74 27.66 55.48 29.26C55.31 30.23 55.51 31.24 55.45 32.23C55.4 33.08 55.29 33.93 55.15 34.77C55.04 35.39 54.82 36 54.72 36.62C54.67 36.91 54.64 37.21 54.69 37.5C54.72 37.68 54.86 37.81 54.95 37.97L55.7 38.1L56.64 38.47L56.91 38.31C57.33 37.85 57.74 37.37 58.1 36.86C59.28 35.16 60.23 33.3 61.52 31.68C62.52 30.42 63.81 29.42 64.92 28.25C65.53 27.62 66.03 26.89 66.65 26.27C66.84 26.09 67.13 26.04 67.33 25.87C67.98 25.36 68.56 24.75 69.2 24.23C69.49 23.99 69.78 23.74 70.13 23.6C70.44 23.47 70.79 23.4 71.12 23.45C71.49 23.5 71.86 23.66 72.16 23.89C72.87 24.44 73.51 25.08 74.1 25.75C74.55 26.26 74.88 26.87 75.27 27.43C74.95 28.42 74.73 29.46 74.31 30.41C74.12 30.84 73.81 31.22 73.47 31.52C72.52 32.35 71.41 32.97 70.46 33.79C69.65 34.51 68.82 35.23 68.2 36.12C67.98 36.44 68.23 36.92 68.07 37.27C67.71 38.03 67.2 38.72 66.69 39.39C66.01 40.3 65.3 41.19 64.51 42C63.96 42.56 63.27 42.97 62.67 43.48L62.6 43.64L62.73 43.75C63.16 43.65 63.61 43.61 64.03 43.47C65.35 43 66.65 42.48 67.93 41.9C68.63 41.59 69.26 41.14 69.95 40.8C70.52 40.52 71.1 40.23 71.71 40.03C72.78 39.69 73.9 39.5 74.98 39.18C75.83 38.92 76.64 38.56 77.49 38.29C78.08 38.1 78.67 37.93 79.27 37.8C79.5 37.76 79.74 37.75 79.97 37.78C80.08 37.79 80.2 37.85 80.28 37.93C80.43 38.07 80.59 38.23 80.67 38.42C80.78 38.67 80.75 38.97 80.85 39.22C81.05 39.72 81.36 40.16 81.56 40.65C81.68 40.96 81.75 41.28 81.78 41.6C81.81 41.87 81.74 42.15 81.72 42.42C81.44 42.69 81.19 43 80.88 43.23C80.47 43.52 79.97 43.67 79.56 43.96C79.12 44.27 78.78 44.69 78.35 45C77.77 45.44 77.17 45.86 76.53 46.21C75.38 46.84 74.2 47.42 73 47.95C71.85 48.45 70.68 48.91 69.49 49.32C68.69 49.6 67.83 49.7 67.04 50C66.57 50.18 66.15 50.46 65.75 50.76C65.34 51.06 65.01 51.44 64.64 51.78C64.7 51.86 64.72 51.99 64.81 52.03C66.11 52.61 67.43 53.16 68.78 53.63C69.39 53.85 70.06 53.89 70.68 54.08C71.3 54.27 71.89 54.58 72.51 54.78C74.29 55.37 76.13 55.8 77.89 56.44C78.45 56.65 78.9 57.1 79.45 57.31C79.73 57.42 80.06 57.34 80.35 57.41C80.46 57.44 80.54 57.53 80.63 57.6C80.66 57.7 80.72 57.8 80.72 57.91C80.71 58.17 80.65 58.43 80.59 58.68C80.4 59.49 80.28 60.32 79.97 61.08C79.84 61.43 79.48 61.64 79.28 61.95C79.08 62.27 78.98 62.67 78.76 62.99C78.53 63.33 78.16 63.58 77.94 63.93C77.71 64.28 77.63 64.71 77.42 65.07C77.15 65.54 76.89 66.03 76.51 66.4C76.18 66.71 75.76 66.92 75.34 67.08C75.16 67.15 74.95 67.15 74.77 67.08C73.99 66.78 73.31 66.28 72.52 66.01C71.58 65.69 70.57 65.57 69.61 65.31C69.03 65.15 68.46 64.98 67.9 64.76C67.5 64.6 67.11 64.4 66.73 64.17C66.27 63.9 65.92 63.41 65.4 63.27C63.27 62.69 61.01 62.67 58.9 62.05C58.37 61.89 58.07 61.31 57.62 60.99C57.56 60.95 57.49 60.98 57.42 60.97C57.65 61.66 57.97 62.33 58.1 63.04C58.55 65.44 58.61 67.91 59.17 70.28C59.87 73.24 61.06 76.07 61.87 79C61.94 79.24 61.91 79.51 61.81 79.73C61.69 80.01 61.51 80.29 61.25 80.44C60.81 80.68 60.27 80.68 59.8 80.85C59.18 81.08 58.58 81.38 57.97 81.64Z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://www.get-ryze.ai/favicon.webp"
    }
  },
  palette: [
    "#0A0A0A",
    "#FFFFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/sanity.json
var sanity_default = {
  slug: "sanity",
  name: "Sanity",
  publisher: "Sanity",
  category: "data",
  tagline: {
    en: "Content, schemas and releases",
    fr: "Contenus, schémas et publications"
  },
  description: {
    en: "Lets your agents query your Sanity content, create and patch documents, manage schemas and releases. Edits usually go to drafts, but they can publish, delete schema types and change live content.",
    fr: "Vos agents interrogent vos contenus Sanity, créent et modifient des documents, gèrent schémas et releases. Les modifications vont en général en brouillon, mais ils peuvent publier, supprimer des types et toucher au contenu en ligne."
  },
  examples: {
    en: [
      "Which articles are still drafts?",
      "Add an English summary to these posts, as drafts",
      "Show the schema of the product type"
    ],
    fr: [
      "Quels articles sont encore en brouillon ?",
      "Ajoute un résumé en anglais à ces articles, en brouillon",
      "Montre le schéma du type produit"
    ]
  },
  mcp: {
    url: "https://mcp.sanity.io",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.sanity.io",
    privacy: "https://www.sanity.io/legal/privacy",
    terms: "https://www.sanity.io/legal/tos"
  },
  registry: {
    name: "io.sanity.www/mcp",
    proof: "documented",
    evidence: "https://www.sanity.io/docs/ai/mcp-server"
  },
  icon: {
    monogram: "Sa",
    color: "#0D0E12",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "m23.327 15.205-.893-1.555-4.321 2.632 4.799-6.11.726-.426-.179-.27.33-.421-1.515-1.261-.693.883-13.992 8.186 5.173-6.221 9.636-5.282-.915-1.769-5.248 2.876 2.584-3.106-1.481-1.305-5.816 6.994-5.777 3.168 4.423-5.847 2.771-1.442-.88-1.789-8.075 4.203L6.186 4.43 4.648 3.198 0 9.349l.072.058.868 1.768 5.153-2.683-4.696 6.207.77.617.458.885 5.425-2.974-5.974 7.185 1.481 1.304.297-.358 14.411-8.459-4.785 6.094.078.065-.007.005.992 1.726 6.364-3.877-2.451 3.954 1.642 1.077L24 15.648z"
        }
      ],
      source: "https://simpleicons.org/?q=sanity"
    }
  },
  palette: [
    "#0D0E12",
    "#F9BC15",
    "#13C184"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; one dynamic client registration as TIMON accepted (201)"
  }
};

// src/catalog/scrapecreators.json
var scrapecreators_default = {
  slug: "scrapecreators",
  name: "Scrape Creators",
  publisher: "Scrape Creators",
  category: "research",
  tagline: {
    en: "Public data from social platforms",
    fr: "Données publiques des réseaux sociaux"
  },
  description: {
    en: "Lets your agents read public data from TikTok, Instagram, YouTube, LinkedIn, Reddit and other platforms: profiles, posts, comments, transcripts and ad libraries. It only reads, and most calls cost one Scrape Creators credit.",
    fr: "Vos agents lisent les données publiques de TikTok, Instagram, YouTube, LinkedIn, Reddit et d’autres plateformes : profils, publications, commentaires, transcriptions et bibliothèques publicitaires. Lecture seule ; la plupart des appels coûtent un crédit."
  },
  examples: {
    en: [
      "What are the latest videos of this TikTok profile and how did they do?",
      "Get the transcript of this YouTube video",
      "Which ads is this brand running right now?"
    ],
    fr: [
      "Quelles sont les dernières vidéos de ce profil TikTok et leurs résultats ?",
      "Récupère la transcription de cette vidéo YouTube",
      "Quelles publicités cette marque diffuse-t-elle en ce moment ?"
    ]
  },
  mcp: {
    url: "https://api.scrapecreators.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://scrapecreators.com",
    privacy: "https://scrapecreators.com/privacy",
    terms: "https://scrapecreators.com/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://scrapecreators.com/"
  },
  icon: {
    monogram: "SC",
    color: "#000000",
    logo: {
      viewBox: "22.1 23.05 213.4 213.4",
      paths: [
        {
          d: "M49 84.6L52.9 84.6 54.6 85.2 56.7 88.1 57 91.1 56.4 92.9 54.9 94.7 53.6 95.4 49.6 96 47.6 97.7 46.5 99.4 46.1 105.4 46.2 119.4 43.6 124.4 40.6 128.1 39.8 130.6 40.6 132.6 43.6 135.2 45.7 138.4 46.3 143.9 46 156.9 46.5 158.9 49.6 163.1 54.9 164.7 56.2 167.1 56.6 169.9 56.1 172.1 54.4 174.3 52.4 174.7 46.9 174.8 39.4 172.6 34.8 168.4 32.2 162.4 31.8 157.4 32.1 143.6 31 138.9 30.3 137.6 27.8 135.4 23.6 133.4 22.4 131.4 22.1 128.6 22.5 126.6 23.5 125.4 27.9 123.5 30.8 121.1 31.7 119.6 31.8 100.4 33.3 93.6 36.7 88.9 39.9 86 44.9 84.9ZM206 84.6L212.1 84.8 217.4 85.9 220.7 88.9 223.9 93.3 224.7 95.1 225.6 100.4 225.7 119.6 226.9 121.4 229.4 123.5 232.9 124.5 234.1 125.4 235 126.6 235.5 128.9 235.1 131.4 234.1 133.4 229.6 135.4 227.3 137.4 226.3 139.4 225.4 143.6 225.6 156.9 225.3 162.4 222.8 168.1 218.1 172.6 210.4 174.9 204.6 174.6 202.6 173.9 201.1 171.1 201 168.1 201.6 166.1 202.6 164.7 207.7 163.1 210.9 158.9 211.4 156.9 211.1 143.9 211.7 138.4 213.6 135.4 216.9 132.6 217.6 130.6 217 128.4 213.8 124.4 211.2 119.1 211.3 105.1 210.9 99.4 209.6 97.6 207.6 96 202.6 94.7 200.6 91.6 200.5 89.1 201.8 86.4 203.4 85ZM90 87.9L97.4 88 108.6 90.7 114.4 95.1 115.6 97.6 115.3 99.9 111.4 105.1 110.1 106.1 108.6 106.5 106.4 105.9 102.6 103 97.9 101.3 90.4 100.8 83.9 101.7 81.1 104.1 79.7 106.1 79.4 109.4 80.5 112.4 82.9 115 88.4 117.5 97.6 118.8 102.6 120.3 105.6 121.9 109.1 123 114.4 127 117.7 131.6 119.7 139.4 119.5 145.9 118.1 151.6 114.4 157.3 108.6 161.8 105.6 162.6 102.9 164 97.1 165.3 90.1 165.4 84.4 164.6 72.9 161.2 66.4 156.6 64 153.9 63.3 152.1 63.4 150.4 64.3 148.4 68.4 143.4 70.9 142 73.4 142.7 77.6 147.2 82.4 150.3 89.4 151.8 93.1 151.9 98.6 150.9 102.4 148.1 103.8 145.9 104.4 143.1 104 140.4 102.8 137.9 100.6 135.9 97.6 133.9 93.9 133.4 77.6 128.8 72.9 126.1 67 119.6 64.4 113.6 64.2 107.1 64.5 104.9 66.7 99.6 71.6 93.6 77.6 90.1 83.9 88.4ZM162 87.9L167.1 87.8 173.2 88.4 179.6 90.1 183.6 92 185.6 93.4 191.1 98.9 192.9 101.4 193.5 103.4 192.9 105.4 190.6 107.6 186.8 109.9 184.4 110.5 180.6 108.9 177.4 105.1 173.4 101.9 167.4 101 159.9 101.2 155.4 102.9 153.6 104 148.1 110.6 146 115.9 145.6 117.9 145.1 126.4 145.6 135.1 147.8 141.6 151 146.1 154.1 149.4 158.9 151.1 164.9 151.9 167.9 151.8 173.6 150.6 178.6 146.6 180.9 142.9 183.4 140.2 185.9 138.9 187.9 139.1 189.9 140.1 192.5 142.6 193.6 144.4 193.9 147.4 192.7 150.6 184.6 159.9 179.1 162.6 173.9 164.4 167.6 165.4 160.9 165.3 154.4 164 151.6 162.6 148.4 161.7 142.6 158.1 137 152.4 133.6 146.6 132.8 143.6 131.3 140.4 130.1 135.1 129.5 130.1 129.6 122.1 130.4 115.9 134 105.1 137.6 99.6 142.9 94.5 148.6 90.7 154.9 89Z"
        }
      ],
      source: "https://scrapecreators.com/favicon.ico"
    }
  },
  palette: [
    "#000000",
    "#8A2BE2"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic client registration accepted (201) for the local redirect address"
  }
};

// src/catalog/searchatlas.json
var searchatlas_default = {
  slug: "searchatlas",
  name: "Search Atlas",
  publisher: "Search Atlas",
  category: "marketing",
  tagline: {
    en: "SEO audits, fixes and content from your account",
    fr: "Audits SEO, correctifs et contenus depuis votre compte"
  },
  description: {
    en: "Lets your agents work in your Search Atlas account: analyse traffic and rankings, audit sites, write content briefs, build reports and queue OTTO fixes. They can change your site and publish content; Search Atlas asks you to confirm first.",
    fr: "Vos agents travaillent dans votre compte Search Atlas : analyse du trafic et des positions, audits, briefs de contenu, rapports et correctifs OTTO. Ils peuvent modifier votre site et publier du contenu ; Search Atlas vous demande d’abord de confirmer."
  },
  examples: {
    en: [
      "Why did my traffic drop last week?",
      "Audit my site and queue fixes for the broken links",
      "Which article should we refresh first?"
    ],
    fr: [
      "Pourquoi mon trafic a-t-il baissé la semaine dernière ?",
      "Audite mon site et prépare les correctifs des liens cassés",
      "Quel article devons-nous actualiser en premier ?"
    ]
  },
  mcp: {
    url: "https://mcp.searchatlas.com/mcp/",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://searchatlas.com",
    privacy: "https://searchatlas.com/privacy-policy/",
    terms: "https://searchatlas.com/terms-of-use/"
  },
  registry: {
    proof: "publisher",
    evidence: "https://chat.labs.searchatlas.com/hc/searchatlas-help/articles/1786754954-how-to-connect-mcp-overview"
  },
  icon: {
    monogram: "SA",
    color: "#101114",
    logo: {
      viewBox: "5.1 5.8 37.9 37.9",
      paths: [
        {
          d: "M23.9 6.8L24.3 6.9 24.5 7.1 24.8 7.9 25.2 12.7 25.8 16.3 25.9 17.5 26.1 18.1 26.4 18.4 26.7 18.4 27.7 17.7 29 16.3 29.8 15.8 30.2 15.2 30.8 14.8 31.3 14.2 31.8 13.8 32.3 13.3 32.8 12.9 33.3 12.3 33.9 11.9 34.3 11.3 35 10.9 35.4 10.4 35.7 10.4 35.9 10.5 35.9 10.8 35.7 11.4 35.2 12.1 34.8 13 34.3 13.5 33.8 14.6 33.2 15.3 32.8 16 32.3 16.6 31.8 17.7 31.3 18.3 30.8 19.4 30.2 20.1 29.8 21.3 29.9 21.6 30.7 21.7 36 21.3 41 21.1 42.5 21.2 42.8 21.3 43 21.5 42.9 21.7 42.6 21.8 40.7 22.2 39.2 22.8 37.2 23.2 36 23.8 34.3 24.3 33.1 24.9 31.3 25.2 31 25.4 30.8 25.6 31 26.3 31.3 26.8 31.9 27.2 32.4 27.7 33.3 28.2 33.9 28.8 34.7 29.2 35.2 29.8 36 30.3 36.4 30.8 37 31.2 37.7 31.7 38.7 32.3 39.1 32.8 39.8 33.2 40 33.4 40 33.7 39.8 34 39.3 34 38.5 33.8 37.8 33.3 36.4 32.8 35.6 32.3 34 31.8 32.7 31.2 31.4 30.9 30.6 30.3 30.1 30.1 28.6 29.7 28.3 29.9 28.2 30.5 28.2 30.8 28.8 33.4 29.2 35.8 29.9 37.9 30.3 40.7 30.7 41.3 30.8 41.6 30.8 42.4 30.7 42.7 30.6 42.7 30.5 42.7 30.3 42.6 29.9 41.4 29.4 41.1 29.2 40.8 28.7 39.6 28.3 38.8 27.8 37.6 27.2 36.9 26.8 36 26.2 35 25.8 34 25.2 33.1 24.8 31.9 24.5 31.6 24 31.5 23.6 31.5 23.3 31.8 22.8 33 22.3 33.9 21.8 35 21.2 35.9 20.8 36.9 20.3 37.6 19.8 38.8 19.3 39.5 18.9 40.8 18.7 41 18.1 41.4 17.7 42.6 17.5 42.7 17.4 42.7 17.2 42.2 17.3 41.5 17.4 41.2 17.8 40.7 18.2 37.8 18.9 35.9 19.3 33 19.9 30.8 19.9 30.3 19.8 30 19.7 29.8 19.5 29.7 17.9 30.1 17.4 30.3 16.7 30.9 15.3 31.2 14.2 31.8 12.5 32.3 11.6 32.8 10.2 33.3 9.5 33.8 8.7 34 8.2 34 8 33.7 8.1 33.4 8.3 33.2 8.9 32.9 9.4 32.2 10.2 31.8 11 31.2 11.7 30.8 12.2 30.2 12.9 29.8 13.4 29.2 14 28.8 14.7 28.3 15.6 27.7 16.2 27.2 16.8 26.8 17 26.4 17.2 25.6 17.1 25.4 16.8 25.2 14.8 24.8 13.8 24.3 12 23.9 10.8 23.2 9 22.9 7.4 22.2 5.5 21.9 5.2 21.7 5.1 21.5 5.2 21.3 5.6 21.2 7 21.1 12 21.3 17.3 21.7 18.1 21.6 18.2 21.5 18.2 21.3 17.9 20.2 17.2 19.3 16.8 18.3 16.3 17.8 15.7 16.7 15.2 16 14.8 15.3 14.2 14.6 13.7 13.5 13.2 12.9 12.9 12.1 12.4 11.5 12.2 10.9 12.1 10.5 12.3 10.4 12.7 10.4 13.1 11 13.7 11.3 14.2 11.9 14.7 12.3 15.2 12.9 15.8 13.3 16.3 13.8 16.7 14.2 17.2 14.8 17.9 15.2 18.3 15.8 19 16.3 20.4 17.7 21.4 18.4 21.7 18.4 22 18.1 22.2 17.5 22.3 16.3 22.9 12.7 23.3 7.9 23.5 7.2Z",
          fill: "#946BDB"
        }
      ],
      source: "https://searchatlas.com/favicon.ico"
    }
  },
  palette: [
    "#101114",
    "#926BD9",
    "#00FFD4"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic client registration accepted (201) for the local redirect address"
  }
};

// src/catalog/semrush.json
var semrush_default = {
  slug: "semrush",
  name: "Semrush",
  publisher: "Semrush",
  category: "research",
  tagline: {
    en: "Keyword, traffic and competitor data",
    fr: "Mots-clés, trafic et concurrence"
  },
  description: {
    en: "Lets your agents query Semrush data: keywords, rankings, backlinks, website traffic and your projects. Access is read-only. Requests use the API units of your subscription, which must include MCP or API access.",
    fr: "Vos agents interrogent les données Semrush : mots-clés, positions, backlinks, trafic des sites et vos projets. L’accès est en lecture seule. Les requêtes consomment les unités d’API de votre abonnement, qui doit inclure l’accès MCP ou API."
  },
  examples: {
    en: [
      "Which keywords does this competitor rank for that we do not?",
      "How has the traffic of these three sites changed this year?",
      "List the new referring domains of our site"
    ],
    fr: [
      "Sur quels mots-clés ce concurrent se classe-t-il et pas nous ?",
      "Comment le trafic de ces trois sites a-t-il évolué cette année ?",
      "Liste les nouveaux domaines référents de notre site"
    ]
  },
  mcp: {
    url: "https://mcp.semrush.com/v2/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.semrush.com",
    privacy: "https://www.semrush.com/company/legal/privacy-policy/",
    terms: "https://www.semrush.com/company/legal/terms-of-service/"
  },
  registry: {
    proof: "publisher",
    evidence: "https://developer.semrush.com/api/v3/introduction/semrush-mcp/"
  },
  icon: {
    monogram: "Se",
    color: "#181E15",
    logo: {
      viewBox: "0 0 47 47",
      paths: [
        {
          d: "M32.54 9c-2.22 0-4.65.81-7.35 2.23L11 19h12L0 31h25l-13 7.06L32.9 38c7.84-.2 14.1-6.6 14.1-14.5S40.5 9 32.54 9",
          fill: "#C190FF"
        }
      ],
      source: "https://www.semrush.com/__static__/favicon.37cab19e6995.svg"
    }
  },
  palette: [
    "#181E15",
    "#C190FF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic client registration accepted (201) for the local redirect address"
  }
};

// src/catalog/sentry.json
var sentry_default = {
  slug: "sentry",
  name: "Sentry",
  publisher: "Sentry",
  category: "code",
  tagline: {
    en: "Errors, issues and releases",
    fr: "Erreurs, issues et versions"
  },
  description: {
    en: "Lets your agents search the errors and performance issues of your Sentry organisations, read stack traces and events, and follow a fix from the issue to the release.",
    fr: "Vos agents cherchent les erreurs et problèmes de performance de vos organisations Sentry, lisent les traces et les événements, et suivent un correctif de l’issue à la version."
  },
  examples: {
    en: [
      "What are the most frequent unresolved errors this week?",
      "Explain the stack trace of the latest crash in production",
      "Which release introduced this issue?"
    ],
    fr: [
      "Quelles sont les erreurs non résolues les plus fréquentes cette semaine ?",
      "Explique la trace du dernier crash en production",
      "Quelle version a introduit cette issue ?"
    ]
  },
  mcp: {
    url: "https://mcp.sentry.dev/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://sentry.io",
    privacy: "https://sentry.io/privacy/",
    terms: "https://sentry.io/terms/"
  },
  registry: {
    name: "io.github.getsentry/sentry-mcp",
    proof: "documented",
    evidence: "https://docs.sentry.io/product/sentry-mcp/"
  },
  icon: {
    monogram: "Se",
    color: "#362D59",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M13.91 2.505c-.873-1.448-2.972-1.448-3.844 0L6.904 7.92a15.478 15.478 0 0 1 8.53 12.811h-2.221A13.301 13.301 0 0 0 5.784 9.814l-2.926 5.06a7.65 7.65 0 0 1 4.435 5.848H2.194a.365.365 0 0 1-.298-.534l1.413-2.402a5.16 5.16 0 0 0-1.614-.913L.296 19.275a2.182 2.182 0 0 0 .812 2.999 2.24 2.24 0 0 0 1.086.288h6.983a9.322 9.322 0 0 0-3.845-8.318l1.11-1.922a11.47 11.47 0 0 1 4.95 10.24h5.915a17.242 17.242 0 0 0-7.885-15.28l2.244-3.845a.37.37 0 0 1 .504-.13c.255.14 9.75 16.708 9.928 16.9a.365.365 0 0 1-.327.543h-2.287c.029.612.029 1.223 0 1.831h2.297a2.206 2.206 0 0 0 1.922-3.31z"
        }
      ],
      source: "https://simpleicons.org/?q=sentry"
    }
  },
  reviewed: {
    on: "2026-11-04",
    probe: "oauth: 401 then metadata and dynamic client registration accepted"
  }
};

// src/catalog/seranking.json
var seranking_default = {
  slug: "seranking",
  name: "SE Ranking",
  publisher: "SE Ranking",
  category: "research",
  tagline: {
    en: "SEO data, rank tracking and site audits",
    fr: "Données SEO, suivi de positions et audits"
  },
  description: {
    en: "Lets your agents research keywords, backlinks, domains and AI search visibility in SE Ranking, and run your projects: rank tracking, audits, competitors. They can add, change and delete projects, keywords and audits; data calls use credits.",
    fr: "Vos agents étudient mots-clés, backlinks, domaines et visibilité dans la recherche IA avec SE Ranking, et gèrent vos projets : positions, audits, concurrents. Ils peuvent ajouter, modifier et supprimer projets, mots-clés et audits ; les données coûtent des crédits."
  },
  examples: {
    en: [
      "Which of our tracked keywords lost positions this week?",
      "Run a site audit and list the most serious issues",
      "Compare our backlink profile with this competitor"
    ],
    fr: [
      "Lesquels de nos mots-clés suivis ont perdu des places cette semaine ?",
      "Lance un audit du site et liste les problèmes les plus graves",
      "Compare notre profil de backlinks à celui de ce concurrent"
    ]
  },
  mcp: {
    url: "https://api.seranking.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://seranking.com",
    privacy: "https://seranking.com/legal/privacy-statement.html",
    terms: "https://seranking.com/legal/terms-of-service.html"
  },
  registry: {
    name: "com.seranking/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "SR",
    color: "#123AF8",
    logo: {
      viewBox: "3 3.5 10 10",
      paths: [
        {
          d: "M8.50946 7.53797L10.1086 5.93888C10.1943 5.85313 10.2425 5.73683 10.2425 5.61546V3.86447C10.2425 3.66601 10.0816 3.50512 9.88316 3.50512H8.13215C8.01078 3.50512 7.89449 3.55331 7.80873 3.63906L3.4314 8.01639H7.35449C7.78766 8.01639 8.2032 7.84423 8.50946 7.53797Z"
        },
        {
          d: "M7.30938 11.5546V13.4951L12.5686 8.23586H8.64549C8.21232 8.23586 7.79679 8.40802 7.49052 8.71428L5.00956 11.1953H6.95004C7.14849 11.1953 7.30938 11.3561 7.30938 11.5546Z"
        }
      ],
      source: "https://seranking.com/wp-content/themes/se_theme/images/favicons/favicon_48x48.svg"
    }
  },
  palette: [
    "#123AF8",
    "#1B81F7"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic client registration accepted (201) for the local redirect address"
  }
};

// src/catalog/smartlead.json
var smartlead_default = {
  slug: "smartlead",
  name: "Smartlead",
  publisher: "Smartlead",
  category: "marketing",
  tagline: {
    en: "Cold email campaigns, leads and replies",
    fr: "Campagnes de prospection par e-mail, contacts et réponses"
  },
  description: {
    en: "Lets your agents create campaigns and sequences, add leads, work the shared inbox, test deliverability and read statistics. Starting a campaign or replying sends real email, and some searches and tests spend credits.",
    fr: "Vos agents créent campagnes et séquences, ajoutent des prospects, traitent la boîte de réception, testent la délivrabilité et lisent les statistiques. Lancer une campagne ou répondre envoie de vrais e-mails, et certaines recherches et tests consomment des crédits."
  },
  examples: {
    en: [
      "Show the reply rate of each active campaign",
      "Which replies came from interested leads today?",
      "Draft a three-step sequence for this offer"
    ],
    fr: [
      "Donne le taux de réponse de chaque campagne active",
      "Quelles réponses de prospects intéressés aujourd’hui ?",
      "Rédige une séquence en trois étapes pour cette offre"
    ]
  },
  mcp: {
    url: "https://mcp.smartlead.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.smartlead.ai",
    privacy: "https://www.smartlead.ai/privacy-policy",
    terms: "https://www.smartlead.ai/new-terms-and-conditions"
  },
  registry: {
    name: "ai.smartlead/smartlead",
    proof: "domain"
  },
  icon: {
    monogram: "Sm",
    color: "#6E58F1",
    logo: {
      viewBox: "5.8 5.9 28.6 28.6",
      paths: [
        {
          d: "M5.77344 17.095C5.77344 13.6447 8.55981 10.8477 11.997 10.8477H12.3549C13.8089 10.8477 14.9875 12.0308 14.9875 13.4903V20.6997C14.9875 22.1593 13.8089 23.3423 12.3549 23.3423H11.997C8.55981 23.3423 5.77344 20.5454 5.77344 17.095Z"
        },
        {
          d: "M16.4062 11.9526C16.4062 11.2826 16.7982 10.675 17.4074 10.4011L26.467 6.32634C27.5876 5.82235 28.8533 6.64534 28.8533 7.87791V26.4506C28.8533 27.6911 27.5727 28.5141 26.4506 27.9946L17.3909 23.8018C16.7907 23.5241 16.4062 22.9211 16.4062 22.2578V21.3979C16.4062 20.6906 16.8426 20.0571 17.5019 19.8073L22.5513 17.8941C23.2817 17.6173 23.2817 16.5802 22.5513 16.3034L17.5019 14.3902C16.8426 14.1403 16.4062 13.5069 16.4062 12.7995V11.9526Z"
        },
        {
          d: "M34.2182 18.5853V18.2067C34.2182 16.1156 32.5295 14.4204 30.4465 14.4204C30.3422 14.4204 30.2578 14.5051 30.2578 14.6097V22.1823C30.2578 22.2868 30.3422 22.3716 30.4465 22.3716C32.5295 22.3716 34.2182 20.6764 34.2182 18.5853Z"
        },
        {
          d: "M11.9922 25.7605C11.9922 25.3887 12.2924 25.0874 12.6627 25.0874H16.1711C16.5415 25.0874 16.8417 25.3887 16.8417 25.7605V31.7405C16.8417 33.0847 15.7561 34.1745 14.417 34.1745C13.0778 34.1745 11.9922 33.0847 11.9922 31.7405V25.7605Z"
        }
      ],
      source: "https://cdn.prod.website-files.com/6204a703ff61516512c04f55/66f1559407af2449526f6d99_logoheader.svg"
    }
  },
  palette: [
    "#6E58F1",
    "#00056A"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic registration of client TIMON accepted (201)"
  }
};

// src/catalog/spacefast.json
var spacefast_default = {
  slug: "spacefast",
  name: "Spacefast",
  publisher: "Automattic",
  category: "code",
  tagline: {
    en: "Publish what you build as a website",
    fr: "Publiez en site web ce que vous créez"
  },
  description: {
    en: "Lets your agents publish files as a website, manage your Spaces and their versions, and read domains, comments and build logs. They can also put content online for anyone to see, invite people, buy domain names, and delete Spaces and domains.",
    fr: "Vos agents publient des fichiers en site web, gèrent vos Spaces et leurs versions, et consultent domaines, commentaires et journaux de build. Ils peuvent aussi rendre un contenu visible de tous, inviter des personnes, acheter des noms de domaine et supprimer des Spaces et des domaines."
  },
  examples: {
    en: [
      "Publish this folder and give me the link",
      "Which versions does this site have?",
      "Show me the comments left on my latest page"
    ],
    fr: [
      "Publie ce dossier et donne-moi le lien",
      "Quelles versions de ce site existent ?",
      "Montre-moi les commentaires laissés sur ma dernière page"
    ]
  },
  mcp: {
    url: "https://mcp.spacefast.com",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://spacefast.com",
    privacy: "https://automattic.com/privacy/",
    terms: "https://automattic.com/tos/"
  },
  registry: {
    name: "io.github.spacefast/mcp",
    proof: "documented",
    evidence: "https://spacefast.com/docs/agents/mcp-server/"
  },
  icon: {
    monogram: "Sf",
    color: "#1EFE57",
    logo: {
      viewBox: "37 36.7 207 207",
      paths: [
        {
          d: "M144.237 162.275L78.975 156.525C50.225 153.938 37 144.45 37 115.7L37 92.125C37 63.0875 51.375 49 80.125 49L200.875 49C229.625 49 244 63.375 244 92.125V109.375H157.75V97.875L123.25 97.875V99.025C123.25 110.525 124.687 111.388 136.188 112.25L199.15 117.713C227.9 120.013 244 132.663 244 161.413V188.438C244 217.188 229.625 231.563 200.875 231.563L80.125 231.563C51.0875 231.563 37 217.188 37 188.438V165.438H123.25L123.25 182.688L157.75 182.688L157.75 176.075C157.75 164.575 155.738 163.138 144.237 162.275Z"
        }
      ],
      source: "https://spacefast.com"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/speko.json
var speko_default = {
  slug: "speko",
  name: "Speko",
  publisher: "Speko",
  category: "automation",
  tagline: {
    en: "Build voice agents and follow their calls",
    fr: "Créer des agents vocaux et suivre leurs appels"
  },
  description: {
    en: "Lets your agents create, deploy and roll back Speko voice agents, manage phone numbers and knowledge bases, and read calls, transcripts and usage. They can place calls and send text messages, which use your credits.",
    fr: "Vos agents créent, déploient et rétablissent des agents vocaux Speko, gèrent numéros et bases de connaissances et lisent appels, transcriptions et consommation. Ils peuvent passer des appels et envoyer des SMS, débités de vos crédits."
  },
  examples: {
    en: [
      "What is my remaining credit balance?",
      "Show the transcript of the last failed call",
      "Create an agent that answers booking calls"
    ],
    fr: [
      "Quel est mon solde de crédits ?",
      "Montre la transcription du dernier appel raté",
      "Crée un agent qui prend les réservations par téléphone"
    ]
  },
  mcp: {
    url: "https://mcp.speko.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://speko.com",
    privacy: "https://speko.com/privacy-policy",
    terms: "https://speko.com/terms-of-service"
  },
  registry: {
    name: "ai.speko/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Sp",
    color: "#2F6AD1",
    logo: {
      viewBox: "7 7 34 34",
      paths: [
        {
          d: "M14 7h6v6h-6zM21 7h6v6h-6zM28 7h6v6h-6zM35 7h6v6h-6zM7 14h6v6h-6zM14 21h6v6h-6zM21 21h6v6h-6zM28 21h6v6h-6zM35 28h6v6h-6zM7 35h6v6h-6zM14 35h6v6h-6zM21 35h6v6h-6zM28 35h6v6h-6z"
        }
      ],
      source: "https://speko.com/brand/speko-mark.svg"
    }
  },
  palette: [
    "#2F6AD1",
    "#5B8DEF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic registration of client TIMON accepted (201)"
  }
};

// src/catalog/square.json
var square_default = {
  slug: "square",
  name: "Square",
  publisher: "Square",
  category: "business",
  tagline: {
    en: "Payments, orders, catalogue and customers",
    fr: "Paiements, commandes, catalogue et clients"
  },
  description: {
    en: "Lets your agents work with your Square seller account through the Square APIs: look up and update customers, orders, items and inventory, and run the other operations you authorise at sign-in, which can include payments and refunds. It acts on your real account, not the test one. The publisher calls the server a beta.",
    fr: "Vos agents travaillent sur votre compte vendeur Square via les API Square : ils consultent et modifient clients, commandes, articles et stocks, et lancent les autres opérations autorisées à la connexion, dont éventuellement paiements et remboursements. Ils agissent sur votre compte réel, pas sur celui de test. L’éditeur présente le serveur comme une bêta."
  },
  examples: {
    en: [
      "Show this week’s orders over 100 euros",
      "Add a new item to my catalogue",
      "Which customers have not bought anything since June?"
    ],
    fr: [
      "Montre les commandes de plus de 100 euros cette semaine",
      "Ajoute un nouvel article à mon catalogue",
      "Quels clients n’ont rien acheté depuis juin ?"
    ]
  },
  mcp: {
    url: "https://mcp.squareup.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://squareup.com",
    privacy: "https://squareup.com/us/en/legal/general/privacy",
    terms: "https://squareup.com/us/en/legal/general/ua"
  },
  registry: {
    proof: "publisher",
    evidence: "https://developer.squareup.com/docs/mcp"
  },
  icon: {
    monogram: "Sq",
    color: "#000000",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M4.01 0A4.01 4.01 0 000 4.01v15.98c0 2.21 1.8 4 4.01 4.01h15.98C22.2 24 24 22.2 24 19.99V4A4.01 4.01 0 0019.99 0H4zm1.62 4.36h12.74c.7 0 1.26.57 1.26 1.27v12.74c0 .7-.56 1.27-1.26 1.27H5.63c-.7 0-1.26-.57-1.26-1.27V5.63a1.27 1.27 0 011.26-1.27zm3.83 4.35a.73.73 0 00-.73.73v5.09c0 .4.32.72.72.72h5.1a.73.73 0 00.73-.72V9.44a.73.73 0 00-.73-.73h-5.1Z"
        }
      ],
      source: "https://simpleicons.org/?q=square"
    }
  },
  palette: ["#006AFF", "#000000"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic registration 201 with the localhost callback"
  }
};

// src/catalog/statsig.json
var statsig_default = {
  slug: "statsig",
  name: "Statsig",
  publisher: "Statsig",
  category: "code",
  tagline: {
    en: "Feature gates, experiments and metrics",
    fr: "Feature gates, expérimentations et métriques"
  },
  description: {
    en: "Lets your agents read your Statsig gates, experiments, dynamic configs, metrics and audit logs. With write access they can create and update them, which changes what your users see.",
    fr: "Vos agents lisent vos gates, expérimentations, configurations dynamiques, métriques et journaux d’audit Statsig. Avec l’écriture, ils les créent et les modifient, ce qui change ce que voient vos utilisateurs."
  },
  examples: {
    en: [
      "Which experiments are running now?",
      "Who changed this gate last week?",
      "Create a gate for the new onboarding, closed to all"
    ],
    fr: [
      "Quelles expérimentations tournent en ce moment ?",
      "Qui a modifié cette gate la semaine dernière ?",
      "Crée une gate pour le nouvel onboarding, fermée à tous"
    ]
  },
  mcp: {
    url: "https://api.statsig.com/v3/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.statsig.com",
    privacy: "https://www.statsig.com/privacy",
    terms: "https://www.statsig.com/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.statsig.com/integrations/mcp/codex"
  },
  icon: {
    monogram: "St",
    color: "#202020",
    logo: {
      viewBox: "7.352 7.351 45.296 45.296",
      paths: [
        {
          d: "M45.713 19.094L33.166 37.853L27.130 28.857L13.149 49.698L13.211 49.791H38.367C39.234 49.791 40.042 49.361 40.523 48.645L52.070 31.422C52.648 30.559 52.648 29.438 52.070 28.574L45.710 19.090L45.713 19.094Z"
        },
        {
          d: "M27.130 21.444L33.158 30.433L46.688 10.208H21.633C20.766 10.208 19.958 10.638 19.477 11.355L7.930 28.574C7.352 29.437 7.352 30.559 7.930 31.422L14.182 40.745L27.130 21.444Z"
        }
      ],
      source: "https://www.statsig.com/images/favicons/favicon.svg"
    }
  },
  palette: [
    "#1B63D2",
    "#367EED",
    "#ACCFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; one dynamic client registration as TIMON accepted (201)"
  }
};

// src/catalog/stripe.json
var stripe_default = {
  slug: "stripe",
  name: "Stripe",
  publisher: "Stripe",
  category: "business",
  tagline: {
    en: "Payments, customers and subscriptions",
    fr: "Paiements, clients et abonnements"
  },
  description: {
    en: "Lets your agents look up customers, payments, invoices and subscriptions in your Stripe account, create payment links and search the Stripe documentation.",
    fr: "Vos agents consultent clients, paiements, factures et abonnements de votre compte Stripe, créent des liens de paiement et cherchent dans la documentation Stripe."
  },
  examples: {
    en: [
      "How much did we bill last month?",
      "Create a payment link for the yearly plan",
      "Which subscriptions failed to renew this week?"
    ],
    fr: [
      "Combien avons-nous facturé le mois dernier ?",
      "Crée un lien de paiement pour l’offre annuelle",
      "Quels abonnements n’ont pas pu être renouvelés cette semaine ?"
    ]
  },
  mcp: {
    url: "https://mcp.stripe.com",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://stripe.com",
    privacy: "https://stripe.com/privacy",
    terms: "https://stripe.com/legal/ssa"
  },
  registry: {
    name: "com.stripe/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "S",
    color: "#635BFF",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l.89-5.494C18.252.975 15.697 0 12.165 0 9.667 0 7.589.654 6.104 1.872 4.56 3.147 3.757 4.992 3.757 7.218c0 4.039 2.467 5.76 6.476 7.219 2.585.92 3.445 1.574 3.445 2.583 0 .98-.84 1.545-2.354 1.545-1.875 0-4.965-.921-6.99-2.109l-.9 5.555C5.175 22.99 8.385 24 11.714 24c2.641 0 4.843-.624 6.328-1.813 1.664-1.305 2.525-3.236 2.525-5.732 0-4.128-2.524-5.851-6.594-7.305h.003z"
        }
      ],
      source: "https://simpleicons.org/?q=stripe"
    }
  },
  reviewed: {
    on: "2026-11-04",
    probe: "oauth: 401 then metadata and dynamic client registration accepted"
  }
};

// src/catalog/sunra.json
var sunra_default = {
  slug: "sunra",
  name: "Sunra",
  publisher: "Sunra",
  category: "design",
  tagline: {
    en: "Images, video, audio and 3D models",
    fr: "Modèles d’images, de vidéos, d’audio et de 3D"
  },
  description: {
    en: "Lets your agents generate images, videos, audio and 3D models with the models Sunra hosts: the agent picks a model, writes the prompt and brings back the result. Generations spend the credits of your Sunra account.",
    fr: "Vos agents génèrent des images, des vidéos, de l’audio et des modèles 3D avec les modèles hébergés par Sunra : l’agent choisit le modèle, rédige la consigne et rapporte le résultat. Les générations consomment les crédits de votre compte Sunra."
  },
  examples: {
    en: [
      "Generate a short video of waves at sunset",
      "Create a logo sketch for my podcast",
      "Make a 3D model of this object from a photo"
    ],
    fr: [
      "Génère une courte vidéo de vagues au coucher du soleil",
      "Crée une esquisse de logo pour mon podcast",
      "Fais un modèle 3D de cet objet à partir d’une photo"
    ]
  },
  mcp: {
    url: "https://mcp.sunra.ai",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://sunra.ai",
    privacy: "https://sunra.ai/privacy-policy",
    terms: "https://sunra.ai/terms-of-use"
  },
  registry: {
    name: "ai.sunra/sunra",
    proof: "domain"
  },
  icon: {
    monogram: "Su",
    color: "#F9F4EC",
    logo: {
      viewBox: "0 0 64.01 64.01",
      paths: [
        {
          d: "M41.1429 20.5714C41.1429 31.9327 31.9327 41.1429 20.5714 41.1429C9.21014 41.1429 0 31.9327 0 20.5714C0 9.21014 9.21014 0 20.5714 0C31.9327 0 41.1429 9.21014 41.1429 20.5714Z",
          fill: "#FF632F"
        },
        {
          d: "M0.126854 45.7096C-0.0131222 44.455 1.02335 43.4286 2.28572 43.4286H38.8571C40.1195 43.4286 41.156 44.455 41.016 45.7096C40.802 47.628 40.3185 49.5106 39.577 51.3009C38.5431 53.7968 37.0279 56.0645 35.1176 57.9748C33.2074 59.885 30.9396 61.4003 28.4438 62.4341C25.9479 63.4679 23.2729 64 20.5714 64C17.8699 64 15.1949 63.4679 12.6991 62.4341C10.2032 61.4003 7.93547 59.885 6.02523 57.9748C4.115 56.0645 2.59972 53.7968 1.56591 51.3009C0.824315 49.5106 0.340893 47.628 0.126854 45.7096Z",
          fill: "#FF632F"
        },
        {
          d: "M43.4286 61.7143C43.4286 62.9767 44.455 64.0131 45.7096 63.8731C47.628 63.6591 49.5106 63.1757 51.3009 62.4341C53.7968 61.4003 56.0645 59.885 57.9748 57.9748C59.885 56.0645 61.4003 53.7968 62.4341 51.3009C63.1757 49.5106 63.6591 47.628 63.8731 45.7096C64.0131 44.455 62.9767 43.4286 61.7143 43.4286H45.7143C44.4519 43.4286 43.4286 44.4519 43.4286 45.7143V61.7143Z",
          fill: "#FF632F"
        },
        {
          d: "M45.7096 41.016C44.455 41.156 43.4286 40.1195 43.4286 38.8571V2.28571C43.4286 1.02335 44.455 -0.0131221 45.7096 0.126854C47.628 0.340893 49.5106 0.824315 51.3009 1.56591C53.7968 2.59972 56.0645 4.115 57.9748 6.02523C59.885 7.93547 61.4003 10.2032 62.4341 12.6991C63.4679 15.1949 64 17.8699 64 20.5714C64 23.2729 63.4679 25.9479 62.4341 28.4438C61.4003 30.9396 59.885 33.2074 57.9748 35.1176C56.0645 37.0279 53.7968 38.5431 51.3009 39.577C49.5106 40.3185 47.628 40.802 45.7096 41.016Z",
          fill: "#FF632F"
        }
      ],
      source: "https://sunra.ai"
    }
  },
  palette: [
    "#F9F4EC",
    "#FF632F"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted on 2026-12-26"
  }
};

// src/catalog/sunsama.json
var sunsama_default = {
  slug: "sunsama",
  name: "Sunsama",
  publisher: "Sunsama",
  category: "productivity",
  tagline: {
    en: "Daily planning: tasks, calendar and weekly objectives",
    fr: "Plan de journée : tâches, agenda et objectifs de la semaine"
  },
  description: {
    en: "Lets your agents create, edit, complete and reschedule Sunsama tasks and subtasks, read, create and move calendar events, run timers and manage weekly objectives and channels. They cannot read your email or the other tools you connected to Sunsama.",
    fr: "Vos agents créent, modifient, terminent et reprogramment les tâches et sous-tâches Sunsama, lisent, créent et déplacent des événements d’agenda, lancent des minuteurs et gèrent objectifs hebdomadaires et canaux. Ils ne lisent ni vos e-mails ni les autres outils reliés à Sunsama."
  },
  examples: {
    en: [
      "What is on my plan today?",
      "Block two hours tomorrow morning for this task",
      "Move what I did not finish to tomorrow"
    ],
    fr: [
      "Qu’ai-je au programme aujourd’hui ?",
      "Réserve deux heures demain matin pour cette tâche",
      "Reporte à demain ce que je n’ai pas terminé"
    ]
  },
  mcp: {
    url: "https://api.sunsama.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.sunsama.com",
    privacy: "https://www.sunsama.com/privacy",
    terms: "https://www.sunsama.com/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://help.sunsama.com/docs/ai/mcp/"
  },
  icon: {
    monogram: "Su",
    color: "#FFFFFF",
    logo: {
      viewBox: "18.9 -8.8 163.4 163.4",
      paths: [
        {
          d: "M21.91 91.88 L21.14 89.00 L20.49 86.10 L20.02 83.16 L19.74 80.19 L19.62 77.22 L19.56 74.26 L19.47 71.30 L19.32 68.33 L19.12 65.35 L18.97 62.34 L18.97 59.32 L19.21 56.31 L19.71 53.33 L20.45 50.41 L21.33 47.52 L22.28 44.67 L23.26 41.82 L24.27 38.97 L25.38 36.17 L26.68 33.44 L28.20 30.84 L29.96 28.38 L31.89 26.05 L33.88 23.80 L35.87 21.57 L37.80 19.32 L39.68 17.03 L41.58 14.75 L43.57 12.53 L45.68 10.44 L47.94 8.50 L50.29 6.67 L52.68 4.91 L55.08 3.14 L57.46 1.34 L59.86 -0.49 L62.32 -2.26 L64.88 -3.87 L67.58 -5.25 L70.40 -6.36 L73.30 -7.24 L76.24 -7.95 L79.18 -8.60 L82.13 -9.22 L85.07 -9.82 L88.03 -10.33 L91.01 -10.68 L94.01 -10.79 L97.01 -10.67 L100.00 -10.37 L102.96 -10.00 L105.90 -9.65 L108.85 -9.39 L111.80 -9.18 L114.77 -8.97 L117.74 -8.64 L120.69 -8.11 L123.59 -7.37 L126.43 -6.46 L129.25 -5.44 L132.05 -4.40 L134.87 -3.35 L137.69 -2.28 L140.49 -1.10 L143.20 0.27 L145.76 1.88 L148.16 3.74 L150.40 5.79 L152.52 7.95 L154.60 10.13 L156.67 12.29 L158.74 14.44 L160.77 16.63 L162.70 18.91 L164.47 21.31 L166.07 23.83 L167.53 26.42 L168.94 29.04 L170.37 31.62 L171.87 34.17 L173.43 36.72 L174.97 39.29 L176.39 41.95 L177.61 44.70 L178.59 47.55 L179.37 50.45 L180.01 53.39 L180.59 56.34 L181.16 59.30 L181.69 62.27 L182.10 65.27 L182.30 68.29 L182.23 71.32 L181.88 74.32 L181.30 77.30 L180.61 80.24 L179.90 83.14 L179.24 86.04 L178.62 88.95 L177.97 91.85 Q130 94 100 92 Q70 94 21.47 92Z",
          fill: "#F48450"
        },
        {
          d: "M27.50 109.21 L29.31 107.47 L31.13 107.24 L32.94 107.20 L34.75 107.23 L36.56 107.23 L38.38 107.13 L40.19 106.93 L42.00 106.72 L43.81 106.56 L45.63 106.50 L47.44 106.51 L49.25 106.52 L51.06 106.48 L52.88 106.41 L54.69 106.37 L56.50 106.42 L58.31 106.58 L60.13 106.81 L61.94 107.00 L63.75 107.09 L65.56 107.08 L67.38 107.00 L69.19 106.93 L71.00 106.91 L72.81 106.92 L74.63 106.88 L76.44 106.75 L78.25 106.55 L80.06 106.34 L81.88 106.21 L83.69 106.21 L85.50 106.30 L87.31 106.41 L89.13 106.47 L90.94 106.46 L92.75 106.42 L94.56 106.41 L96.38 106.45 L98.19 106.53 L100.00 106.55 L101.81 106.47 L103.63 106.26 L105.44 106.00 L107.25 105.76 L109.06 105.62 L110.88 105.56 L112.69 105.53 L114.50 105.48 L116.31 105.38 L118.13 105.29 L119.94 105.26 L121.75 105.33 L123.56 105.50 L125.38 105.66 L127.19 105.74 L129.00 105.71 L130.81 105.60 L132.63 105.47 L134.44 105.41 L136.25 105.39 L138.06 105.39 L139.88 105.33 L141.69 105.20 L143.50 105.05 L145.31 104.97 L147.13 105.02 L148.94 105.19 L150.75 105.43 L152.56 105.65 L154.38 105.79 L156.19 105.89 L158.00 106.00 L159.81 106.16 L161.63 106.39 L163.44 106.63 L165.25 106.80 L167.06 106.89 L168.88 106.96 L170.69 107.16 L172.50 108.94L172.50 111.06 L170.69 112.93 L168.88 113.22 L167.06 113.37 L165.25 113.55 L163.44 113.80 L161.63 114.12 L159.81 114.43 L158.00 114.68 L156.19 114.87 L154.38 115.05 L152.56 115.28 L150.75 115.57 L148.94 115.88 L147.13 116.13 L145.31 116.25 L143.50 116.24 L141.69 116.16 L139.88 116.10 L138.06 116.11 L136.25 116.16 L134.44 116.21 L132.63 116.20 L130.81 116.13 L129.00 116.07 L127.19 116.09 L125.38 116.22 L123.56 116.42 L121.75 116.63 L119.94 116.74 L118.13 116.75 L116.31 116.68 L114.50 116.61 L112.69 116.58 L110.88 116.58 L109.06 116.54 L107.25 116.41 L105.44 116.19 L103.63 115.93 L101.81 115.73 L100.00 115.65 L98.19 115.67 L96.38 115.74 L94.56 115.78 L92.75 115.75 L90.94 115.69 L89.13 115.67 L87.31 115.71 L85.50 115.79 L83.69 115.86 L81.88 115.82 L80.06 115.66 L78.25 115.41 L76.44 115.17 L74.63 115.00 L72.81 114.91 L71.00 114.87 L69.19 114.79 L67.38 114.67 L65.56 114.54 L63.75 114.46 L61.94 114.49 L60.13 114.62 L58.31 114.78 L56.50 114.87 L54.69 114.86 L52.88 114.74 L51.06 114.59 L49.25 114.48 L47.44 114.41 L45.63 114.34 L43.81 114.20 L42.00 113.96 L40.19 113.67 L38.38 113.39 L36.56 113.20 L34.75 113.11 L32.94 113.06 L31.13 112.94 L29.31 112.62 L27.50 110.79Z",
          fill: "#F58C71"
        },
        {
          d: "M47.50 126.07 L48.81 124.46 L50.13 124.15 L51.44 124.04 L52.75 124.04 L54.06 124.04 L55.38 123.97 L56.69 123.83 L58.00 123.66 L59.31 123.53 L60.63 123.45 L61.94 123.40 L63.25 123.31 L64.56 123.14 L65.88 122.92 L67.19 122.71 L68.50 122.59 L69.81 122.59 L71.13 122.68 L72.44 122.78 L73.75 122.84 L75.06 122.85 L76.38 122.85 L77.69 122.89 L79.00 123.00 L80.31 123.13 L81.63 123.20 L82.94 123.17 L84.25 123.04 L85.56 122.87 L86.88 122.73 L88.19 122.66 L89.50 122.67 L90.81 122.69 L92.13 122.68 L93.44 122.63 L94.75 122.58 L96.06 122.61 L97.38 122.73 L98.69 122.92 L100.00 123.09 L101.31 123.19 L102.63 123.18 L103.94 123.10 L105.25 123.02 L106.56 122.98 L107.88 122.98 L109.19 122.96 L110.50 122.88 L111.81 122.73 L113.13 122.56 L114.44 122.45 L115.75 122.46 L117.06 122.57 L118.38 122.72 L119.69 122.84 L121.00 122.89 L122.31 122.90 L123.63 122.93 L124.94 123.01 L126.25 123.13 L127.56 123.22 L128.88 123.24 L130.19 123.15 L131.50 122.99 L132.81 122.86 L134.13 122.81 L135.44 122.85 L136.75 122.95 L138.06 123.04 L139.38 123.09 L140.69 123.14 L142.00 123.24 L143.31 123.44 L144.63 123.73 L145.94 124.05 L147.25 124.33 L148.56 124.53 L149.88 124.70 L151.19 124.94 L152.50 126.43L152.50 127.51 L151.19 128.92 L149.88 129.10 L148.56 129.19 L147.25 129.33 L145.94 129.54 L144.63 129.79 L143.31 130.01 L142.00 130.14 L140.69 130.17 L139.38 130.16 L138.06 130.15 L136.75 130.17 L135.44 130.21 L134.13 130.19 L132.81 130.08 L131.50 129.89 L130.19 129.68 L128.88 129.53 L127.56 129.49 L126.25 129.54 L124.94 129.61 L123.63 129.64 L122.31 129.62 L121.00 129.59 L119.69 129.60 L118.38 129.68 L117.06 129.79 L115.75 129.87 L114.44 129.85 L113.13 129.71 L111.81 129.52 L110.50 129.35 L109.19 129.24 L107.88 129.21 L106.56 129.19 L105.25 129.14 L103.94 129.05 L102.63 128.97 L101.31 128.95 L100.00 129.04 L98.69 129.22 L97.38 129.41 L96.06 129.54 L94.75 129.58 L93.44 129.54 L92.13 129.51 L90.81 129.51 L89.50 129.55 L88.19 129.58 L86.88 129.55 L85.56 129.43 L84.25 129.29 L82.94 129.19 L81.63 129.20 L80.31 129.31 L79.00 129.48 L77.69 129.63 L76.38 129.72 L75.06 129.76 L73.75 129.82 L72.44 129.93 L71.13 130.09 L69.81 130.23 L68.50 130.29 L67.19 130.22 L65.88 130.07 L64.56 129.91 L63.25 129.81 L61.94 129.78 L60.63 129.79 L59.31 129.78 L58.00 129.72 L56.69 129.62 L55.38 129.55 L54.06 129.55 L52.75 129.62 L51.44 129.68 L50.13 129.65 L48.81 129.41 L47.50 127.86Z",
          fill: "#F7A694"
        },
        {
          d: "M70.00 140.97 L70.75 139.78 L71.50 139.50 L72.25 139.40 L73.00 139.39 L73.75 139.41 L74.50 139.40 L75.25 139.36 L76.00 139.32 L76.75 139.34 L77.50 139.42 L78.25 139.52 L79.00 139.57 L79.75 139.52 L80.50 139.39 L81.25 139.23 L82.00 139.11 L82.75 139.06 L83.50 139.07 L84.25 139.08 L85.00 139.06 L85.75 139.01 L86.50 138.98 L87.25 139.02 L88.00 139.16 L88.75 139.36 L89.50 139.54 L90.25 139.65 L91.00 139.67 L91.75 139.64 L92.50 139.62 L93.25 139.64 L94.00 139.69 L94.75 139.71 L95.50 139.67 L96.25 139.57 L97.00 139.45 L97.75 139.40 L98.50 139.45 L99.25 139.59 L100.00 139.75 L100.75 139.87 L101.50 139.93 L102.25 139.97 L103.00 140.03 L103.75 140.13 L104.50 140.25 L105.25 140.35 L106.00 140.35 L106.75 140.26 L107.50 140.11 L108.25 139.97 L109.00 139.90 L109.75 139.90 L110.50 139.93 L111.25 139.93 L112.00 139.90 L112.75 139.85 L113.50 139.85 L114.25 139.93 L115.00 140.07 L115.75 140.21 L116.50 140.29 L117.25 140.27 L118.00 140.18 L118.75 140.07 L119.50 140.00 L120.25 139.97 L121.00 139.94 L121.75 139.87 L122.50 139.73 L123.25 139.58 L124.00 139.47 L124.75 139.46 L125.50 139.56 L126.25 139.71 L127.00 139.86 L127.75 139.97 L128.50 140.06 L129.25 140.22 L130.00 141.23L130.00 141.79 L129.25 142.89 L128.50 143.13 L127.75 143.31 L127.00 143.51 L126.25 143.74 L125.50 143.98 L124.75 144.16 L124.00 144.23 L123.25 144.21 L122.50 144.13 L121.75 144.08 L121.00 144.09 L120.25 144.13 L119.50 144.17 L118.75 144.17 L118.00 144.14 L117.25 144.11 L116.50 144.16 L115.75 144.30 L115.00 144.51 L114.25 144.71 L113.50 144.85 L112.75 144.90 L112.00 144.91 L111.25 144.92 L110.50 144.97 L109.75 145.04 L109.00 145.08 L108.25 145.05 L107.50 144.95 L106.75 144.83 L106.00 144.76 L105.25 144.79 L104.50 144.91 L103.75 145.05 L103.00 145.17 L102.25 145.24 L101.50 145.28 L100.75 145.35 L100.00 145.48 L99.25 145.63 L98.50 145.76 L97.75 145.81 L97.00 145.74 L96.25 145.62 L95.50 145.49 L94.75 145.43 L94.00 145.43 L93.25 145.44 L92.50 145.44 L91.75 145.38 L91.00 145.32 L90.25 145.30 L89.50 145.36 L88.75 145.50 L88.00 145.64 L87.25 145.73 L86.50 145.72 L85.75 145.63 L85.00 145.52 L84.25 145.44 L83.50 145.39 L82.75 145.33 L82.00 145.21 L81.25 145.02 L80.50 144.78 L79.75 144.58 L79.00 144.45 L78.25 144.42 L77.50 144.44 L76.75 144.44 L76.00 144.38 L75.25 144.27 L74.50 144.14 L73.75 144.05 L73.00 143.98 L72.25 143.89 L71.50 143.70 L70.75 143.33 L70.00 142.05Z",
          fill: "#F9C0B4"
        }
      ],
      source: "https://www.sunsama.com"
    }
  },
  palette: ["#F05F53", "#F69949"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/supabase.json
var supabase_default = {
  slug: "supabase",
  name: "Supabase",
  publisher: "Supabase",
  category: "data",
  tagline: {
    en: "Postgres projects, tables and functions",
    fr: "Projets Postgres, tables et fonctions"
  },
  description: {
    en: "Lets your agents work on your Supabase projects: browse tables, run SQL, apply migrations, read logs and manage edge functions.",
    fr: "Vos agents travaillent sur vos projets Supabase : parcourir les tables, lancer du SQL, appliquer des migrations, lire les logs et gérer les edge functions."
  },
  examples: {
    en: [
      "Which tables of my project have no row-level security?",
      "Write and apply a migration that adds a created_at column",
      "Show the errors of the API logs in the last hour"
    ],
    fr: [
      "Quelles tables de mon projet n’ont pas de row-level security ?",
      "Écris et applique une migration qui ajoute une colonne created_at",
      "Montre les erreurs des logs de l’API de la dernière heure"
    ]
  },
  mcp: {
    url: "https://mcp.supabase.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://supabase.com",
    privacy: "https://supabase.com/privacy",
    terms: "https://supabase.com/terms"
  },
  registry: {
    name: "com.supabase/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Sb",
    color: "#1C1C1C",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M11.9 1.036c-.015-.986-1.26-1.41-1.874-.637L.764 12.05C-.33 13.427.65 15.455 2.409 15.455h9.579l.113 7.51c.014.985 1.259 1.408 1.873.636l9.262-11.653c1.093-1.375.113-3.403-1.645-3.403h-9.642z",
          fill: "#3ECF8E"
        }
      ],
      source: "https://simpleicons.org/?q=supabase"
    }
  },
  reviewed: {
    on: "2026-11-04",
    probe: "oauth: 401 then metadata and dynamic client registration accepted"
  }
};

// src/catalog/superhuman.json
var superhuman_default = {
  slug: "superhuman",
  name: "Superhuman Mail",
  publisher: "Superhuman",
  category: "productivity",
  tagline: {
    en: "Your inbox and calendar in Superhuman Mail",
    fr: "Votre messagerie et votre agenda Superhuman Mail"
  },
  description: {
    en: "Lets your agents search your email and events, draft replies in your voice, set reminders, and create or update calendar events. They can send emails for you and discard drafts. A Business plan or higher and Ask AI are required.",
    fr: "Vos agents cherchent dans vos e-mails et votre agenda, rédigent des réponses à votre manière, posent des rappels et créent ou modifient des événements. Ils peuvent envoyer des e-mails en votre nom et supprimer des brouillons. Un abonnement Business ou supérieur et Ask AI sont nécessaires."
  },
  examples: {
    en: [
      "Which emails are still waiting for my answer?",
      "Draft a reply to this thread in my tone",
      "Put a 30-minute call with this contact on Thursday"
    ],
    fr: [
      "Quels e-mails attendent encore ma réponse ?",
      "Rédige une réponse à ce fil avec mon ton habituel",
      "Cale un appel de 30 minutes avec ce contact jeudi"
    ]
  },
  mcp: {
    url: "https://mcp.mail.superhuman.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://superhuman.com/mail",
    privacy: "https://superhuman.com/legal/privacy-policy",
    terms: "https://superhuman.com/legal/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://help.superhuman.com/api/v2/help_center/en-us/articles/46005696690317.json"
  },
  icon: {
    monogram: "Sh",
    color: "#241013",
    logo: {
      viewBox: "4.19 3.84 14.75 14.75",
      paths: [
        {
          d: "M11.5715 3.84741C12.8036 3.84741 13.8014 4.84317 13.8014 6.07133C13.8014 7.29949 12.8036 8.29525 11.5715 8.29525C10.3393 8.29525 9.34159 7.29949 9.34159 6.07133C9.34159 4.84317 10.3393 3.84741 11.5715 3.84741ZM15.779 18.4993H15.781L11.9101 16.3796C11.6997 16.2634 11.4432 16.2634 11.2329 16.3796L7.36202 18.4993C6.73891 18.8399 6.0598 18.1487 6.41838 17.5395L10.9664 9.83397C11.2369 9.37517 11.9041 9.37517 12.1745 9.83397L16.7226 17.5395C17.0812 18.1487 16.4041 18.8399 15.779 18.4993Z",
          fill: "#DEDBD5"
        }
      ],
      source: "https://superhuman.com/mail"
    }
  },
  palette: ["#241013", "#DEDBD5"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/supermemory.json
var supermemory_default = {
  slug: "supermemory",
  name: "Supermemory",
  publisher: "Supermemory",
  category: "research",
  tagline: {
    en: "A memory shared by your assistants",
    fr: "Une mémoire partagée entre vos assistants"
  },
  description: {
    en: "Lets your agents search the memories and documents of your Supermemory spaces, read them, save new information and files, and switch spaces. They can also make it forget information. You choose at sign-in which spaces they reach.",
    fr: "Vos agents cherchent dans les souvenirs et les documents de vos espaces Supermemory, les lisent, enregistrent informations et fichiers, et changent d’espace. Ils peuvent aussi faire oublier des informations. Vous choisissez à la connexion les espaces accessibles."
  },
  examples: {
    en: [
      "What did we decide about this launch?",
      "Remember that our releases go out on Thursdays",
      "Which documents do I have about this client?"
    ],
    fr: [
      "Qu’avons-nous décidé pour ce lancement ?",
      "Retiens que nos versions sortent le jeudi",
      "Quels documents ai-je sur ce client ?"
    ]
  },
  mcp: {
    url: "https://mcp.supermemory.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://supermemory.ai",
    privacy: "https://supermemory.ai/privacy/",
    terms: "https://supermemory.ai/terms/"
  },
  registry: {
    proof: "publisher",
    evidence: "https://supermemory.ai/docs/supermemory-mcp/setup.md"
  },
  icon: {
    monogram: "Sm",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 -2.68 29.36 29.36",
      paths: [
        {
          d: "M29.3388 9.46767H18.448V0.00146484H14.9293V10.2725C14.9293 11.3634 15.36 12.411 16.1254 13.183L25.018 22.151L27.506 19.6419L20.938 13.0183H29.3408V9.46975L29.3388 9.46767Z",
          fill: "#0B1015"
        },
        {
          d: "M1.82839 4.36056L8.39633 10.9842H-0.00646973V14.5328H10.8843V23.999H14.403V13.728C14.403 12.637 13.9723 11.5894 13.2069 10.8175L4.31635 1.85147L1.82839 4.36056Z",
          fill: "#0B1015"
        }
      ],
      source: "https://supermemory.ai"
    }
  },
  palette: ["#0B1015", "#FFFFFF"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/syncro.json
var syncro_default = {
  slug: "syncro",
  name: "Syncro",
  publisher: "Syncro",
  category: "productivity",
  tagline: {
    en: "IT provider tools: tickets, customers, assets and billing",
    fr: "Infogérance : tickets, clients, parc et facturation"
  },
  description: {
    en: "Lets your agents read, create and update Syncro tickets, customers, contacts, appointments, assets, estimates and invoices. They can email invoices and estimates to your customers. No tool deletes a ticket, a customer or an invoice; a purchase order line can be removed.",
    fr: "Vos agents consultent, créent et mettent à jour tickets, clients, contacts, rendez-vous, équipements, devis et factures Syncro. Ils peuvent envoyer factures et devis à vos clients par e-mail. Aucun outil ne supprime un ticket, un client ou une facture ; une ligne de commande fournisseur peut l’être."
  },
  examples: {
    en: [
      "What is open or overdue for this customer?",
      "Which closed tickets have time that was not invoiced?",
      "Create a ticket for this outage and book a visit"
    ],
    fr: [
      "Qu’y a-t-il d’ouvert ou en retard chez ce client ?",
      "Quels tickets clos ont du temps non facturé ?",
      "Crée un ticket pour cette panne et planifie une visite"
    ]
  },
  mcp: {
    url: "https://mcp.services.syncromsp.com/mcp/stream",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://syncrosecure.com",
    privacy: "https://syncrosecure.com/privacy-policy/",
    terms: "https://syncrosecure.com/terms-of-service/"
  },
  registry: {
    name: "com.syncrosecure/mcp-server",
    proof: "documented",
    evidence: "https://docs.syncrosecure.com/model-context-protocol/connect-syncro-mcp"
  },
  icon: {
    monogram: "Sy",
    color: "#BD4A16",
    logo: {
      viewBox: "-4.4 0.4 23.6 23.6",
      paths: [
        {
          d: "M8.80902 10.9584C6.397 9.77581 3.63554 8.45804 3.63554 5.75538C3.63554 3.63587 5.78476 2.20541 8.04578 2.24174C8.99218 2.25714 9.72228 2.28577 10.482 2.39046L9.29352 0.519102C8.88993 0.455369 8.48028 0.420269 8.07477 0.417498V0.416883H8.01648V0.417498C4.64724 0.441206 1.46817 2.53055 1.46817 5.78894C1.46817 9.57321 4.85875 11.1949 7.83013 12.6478C10.2421 13.8304 12.6191 15.1817 12.6191 17.7495C12.6191 20.3173 10.3119 22.108 7.65525 22.108C5.31331 22.108 3.18098 20.9254 2.27217 18.8644H0C1.04865 22.0742 4.12483 24 7.65525 24C11.4654 24 14.7862 21.3309 14.7862 17.7495C14.7862 14.1682 11.7804 12.4449 8.80902 10.9584Z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://syncrosecure.com"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/tavily.json
var tavily_default = {
  slug: "tavily",
  name: "Tavily",
  publisher: "Tavily",
  category: "research",
  tagline: {
    en: "Web search, extraction and crawling",
    fr: "Recherche, extraction et exploration du web"
  },
  description: {
    en: "Lets your agents search the web, extract clean content from pages, map and crawl sites and run multi-source research with Tavily. It only reads the web; calls count against the credits of your Tavily account.",
    fr: "Vos agents cherchent sur le web, extraient le contenu des pages, cartographient et parcourent des sites et mènent des recherches à plusieurs sources avec Tavily. Lecture seule ; les appels sont décomptés des crédits de votre compte Tavily."
  },
  examples: {
    en: [
      "Research the current state of solid-state batteries, with sources",
      "Extract the text of these five pages",
      "Map this documentation site and find the pages about authentication"
    ],
    fr: [
      "Fais le point, sources à l’appui, sur les batteries à électrolyte solide",
      "Extrais le texte de ces cinq pages",
      "Cartographie ce site de documentation et trouve les pages sur l’authentification"
    ]
  },
  mcp: {
    url: "https://mcp.tavily.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.tavily.com",
    privacy: "https://www.tavily.com/privacy",
    terms: "https://www.tavily.com/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.tavily.com/documentation/mcp.md"
  },
  icon: {
    monogram: "Tv",
    color: "#1F1E1E",
    logo: {
      viewBox: "12 10.2 34 34",
      paths: [
        {
          d: "M23.3863 30.405C23.0885 30.405 22.7934 30.4638 22.5183 30.5782C22.2433 30.6926 21.9933 30.8603 21.7827 31.0716L17.4534 35.4188L16.3029 34.2638C15.4573 33.415 14.0099 33.8346 13.7471 35.0064L12.1073 42.3023C12.0498 42.5532 12.0568 42.8148 12.128 43.0621C12.199 43.3085 12.3313 43.5327 12.5123 43.7136L12.5108 43.7159C12.6915 43.8987 12.9155 44.0321 13.1619 44.1037C13.4083 44.1752 13.6688 44.1824 13.9188 44.1246L21.1862 42.4776C22.3527 42.2137 22.7715 40.7614 21.9259 39.9124L20.7754 38.7574L25.1056 34.411C25.5306 33.9842 25.7695 33.4049 25.7695 32.8013C25.7695 32.1977 25.5306 31.6185 25.1056 31.1916L25.0476 31.1334L25.0497 31.1319L24.9896 31.0716C24.7791 30.8603 24.529 30.6926 24.254 30.5782C23.979 30.4638 23.684 30.4051 23.3863 30.405Z M39.0054 27.6663C37.9941 27.0245 36.6768 27.7546 36.6766 28.9556V30.5884H27.3981C27.7081 31.1832 27.8847 31.8596 27.8847 32.5774C27.8846 33.6152 27.5181 34.5672 26.908 35.3099L36.6758 35.3096L36.6752 36.9424C36.6753 38.1434 37.9941 38.8736 39.0054 38.2319L45.3045 34.2387C45.7757 33.9384 46.0114 33.443 46.0115 32.948C46.0109 32.4536 45.7752 31.9592 45.303 31.6601L39.0054 27.6663Z M23.6104 10.2206C23.3539 10.2194 23.101 10.2839 22.8763 10.4081C22.6514 10.5325 22.4614 10.7132 22.3253 10.9318L18.3472 17.2549H18.3458C17.7067 18.2701 18.4346 19.5933 19.6307 19.5936H21.2578V28.9869C21.9327 28.5406 22.7403 28.2801 23.609 28.2801C24.4781 28.2801 25.2864 28.5407 25.9615 28.9875V19.5936H27.5884C28.7849 19.5936 29.5112 18.2702 28.8728 17.2541L24.8939 10.9318C24.5951 10.4584 24.1029 10.2212 23.6104 10.2206Z",
          fill: "#FFFCF6"
        }
      ],
      source: "https://www.tavily.com/icon.svg"
    }
  },
  palette: [
    "#1F1E1E",
    "#2677FF",
    "#FF7300"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic client registration accepted (201) for the local redirect address"
  }
};

// src/catalog/tessie.json
var tessie_default = {
  slug: "tessie",
  name: "Tessie",
  publisher: "Tessie",
  category: "automation",
  tagline: {
    en: "Check and control your Tesla",
    fr: "Consulter et commander votre Tesla"
  },
  description: {
    en: "Lets your agents read your vehicle’s data through Tessie, such as charge, location and lock status, and control it: door locks, trunks, windows, charging, climate and Sentry Mode. Connects with a Tessie access token, which gives control of the car: only give the connector to agents you trust.",
    fr: "Vos agents lisent les données de votre véhicule via Tessie, comme la charge, la position et le verrouillage, et le commandent : portes, coffres, vitres, recharge, climatisation et mode Sentinelle. La connexion se fait avec un jeton Tessie, qui donne la main sur la voiture : ne l’ouvrez qu’aux agents de confiance."
  },
  examples: {
    en: [
      "What is the battery level of my car?",
      "Is the car locked? Lock it if it is not",
      "Turn on the climate in the car"
    ],
    fr: [
      "Quel est le niveau de batterie de ma voiture ?",
      "La voiture est-elle verrouillée ? Sinon verrouille-la",
      "Lance la climatisation de la voiture"
    ]
  },
  mcp: {
    url: "https://mcp.tessie.com",
    transport: "streamable-http"
  },
  auth: {
    type: "key",
    header: "Authorization",
    prefix: "Bearer ",
    help_url: "https://dash.tessie.com/settings/developer",
    label: {
      en: "Access token",
      fr: "Jeton d’accès"
    }
  },
  links: {
    website: "https://www.tessie.com",
    privacy: "https://www.tessie.com/privacy",
    terms: "https://www.tessie.com/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://developer.tessie.com/reference/mcp"
  },
  icon: {
    monogram: "Te",
    color: "#000000",
    image: {
      type: "webp",
      data: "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",
      source: "https://cdn.prod.website-files.com/636438cc25b4915a5b7bc573/6552b78d94db7398c3281d27_square_crop_centered.png"
    }
  },
  palette: [
    "#245BD6",
    "#000000",
    "#8BB5FF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "key: anonymous initialize refused (401), Bearer token as the publisher documents it"
  }
};

// src/catalog/ticktick.json
var ticktick_default = {
  slug: "ticktick",
  name: "TickTick",
  publisher: "TickTick",
  category: "productivity",
  tagline: {
    en: "Tasks, lists and habits",
    fr: "Tâches, listes et habitudes"
  },
  description: {
    en: "Lets your agents read, create, edit and complete your TickTick tasks, organise lists and tags, and follow habits. They can also delete: a task goes to the trash, and comments or tags can be removed.",
    fr: "Vos agents lisent, créent, modifient et terminent vos tâches TickTick, organisent listes et tags, et suivent vos habitudes. Ils peuvent aussi supprimer : une tâche va à la corbeille, et des commentaires ou des tags peuvent être effacés."
  },
  examples: {
    en: [
      "What do I have to do today?",
      "Add “Prepare the meeting” tomorrow at 3 pm, high priority",
      "Mark “Buy milk” as done"
    ],
    fr: [
      "Qu’ai-je à faire aujourd’hui ?",
      "Ajoute « Préparer la réunion » demain à 15 h, priorité haute",
      "Coche « Acheter du lait »"
    ]
  },
  mcp: {
    url: "https://mcp.ticktick.com",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://ticktick.com",
    privacy: "https://ticktick.com/privacy",
    terms: "https://ticktick.com/tos"
  },
  registry: {
    proof: "publisher",
    evidence: "https://help.ticktick.com/articles/7438129581631995904"
  },
  icon: {
    monogram: "Tt",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M12 0C5.383 0 0 5.383 0 12s5.383 12 12 12 12-5.383 12-12h-2.7c0 5.128-4.172 9.3-9.3 9.3-5.128 0-9.3-4.172-9.3-9.3 0-5.128 4.172-9.3 9.3-9.3V0Z",
          fill: "#4772FA"
        },
        {
          d: "M19.4 2.583l-7.505 9.371L8.388 9.08l-2.002 2.436 4.741 3.888a1.573 1.573 0 0 0 2.231-.233l8.504-10.617L19.4 2.583Z",
          fill: "#FFB000"
        }
      ],
      source: "https://simpleicons.org/?q=ticktick"
    }
  },
  palette: ["#4772FA", "#FFB000"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/tinyfish.json
var tinyfish_default = {
  slug: "tinyfish",
  name: "TinyFish",
  publisher: "TinyFish",
  category: "automation",
  tagline: {
    en: "Search the web and run tasks on websites",
    fr: "Chercher sur le web et exécuter des tâches sur des sites"
  },
  description: {
    en: "Lets your agents search the web, read pages and hand a task to a browser that navigates a site and fills forms, signed in where you set it up. It can submit and change things on those sites. Usage is billed to your TinyFish account.",
    fr: "Vos agents cherchent sur le web, lisent des pages et confient une tâche à un navigateur qui parcourt un site et remplit des formulaires, connecté là où vous l’avez prévu. Il peut y envoyer et modifier des choses. L’usage est facturé sur votre compte TinyFish."
  },
  examples: {
    en: [
      "Search for this week’s news about our market",
      "Fetch this documentation page and summarise it",
      "Go to this shop and collect the prices of these products"
    ],
    fr: [
      "Cherche les actualités de la semaine sur notre marché",
      "Récupère cette page de documentation et résume-la",
      "Va sur cette boutique et relève le prix de ces produits"
    ]
  },
  mcp: {
    url: "https://agent.tinyfish.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.tinyfish.ai",
    privacy: "https://www.tinyfish.ai/privacy-policy",
    terms: "https://www.tinyfish.ai/terms"
  },
  registry: {
    name: "ai.tinyfish.agent/web-agent",
    proof: "domain"
  },
  icon: {
    monogram: "Ti",
    color: "#D0FFAB",
    image: {
      type: "webp",
      data: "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",
      source: "https://www.tinyfish.ai/favicon-for-app/apple-icon.png"
    }
  },
  palette: [
    "#D0FFAB",
    "#FF6700",
    "#FECB8B"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic registration of client TIMON accepted (201)"
  }
};

// src/catalog/todoist.json
var todoist_default = {
  slug: "todoist",
  name: "Todoist",
  publisher: "Doist",
  category: "productivity",
  tagline: {
    en: "Tasks and projects",
    fr: "Tâches et projets"
  },
  description: {
    en: "Lets your agents find your Todoist tasks and projects, create and edit them, and mark tasks done. With full access they can also delete items; you can choose read-only access when you connect.",
    fr: "Vos agents retrouvent vos tâches et projets Todoist, les créent, les modifient et terminent les tâches. En accès complet, ils peuvent aussi supprimer des éléments ; un accès en lecture seule peut être choisi à la connexion."
  },
  examples: {
    en: [
      "What is due this week?",
      "Turn these notes into tasks in the right project",
      "Push my overdue tasks to Friday"
    ],
    fr: [
      "Qu’est-ce qui arrive à échéance cette semaine ?",
      "Transforme ces notes en tâches dans le bon projet",
      "Reporte mes tâches en retard à vendredi"
    ]
  },
  mcp: {
    url: "https://ai.todoist.net/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.todoist.com",
    privacy: "https://www.todoist.com/privacy",
    terms: "https://www.todoist.com/terms-of-service"
  },
  registry: {
    name: "net.todoist/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Td",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M21 0H3C1.35 0 0 1.35 0 3v3.858s3.854 2.24 4.098 2.38c.31.18.694.177 1.004 0 .26-.147 8.02-4.608 8.136-4.675.279-.161.58-.107.748-.01.164.097.606.348.84.48.232.134.221.502.013.622l-9.712 5.59c-.346.2-.69.204-1.048.002C3.478 10.907.998 9.463 0 8.882v2.02l4.098 2.38c.31.18.694.177 1.004 0 .26-.147 8.02-4.609 8.136-4.676.279-.16.58-.106.748-.008.164.096.606.347.84.48.232.133.221.5.013.62-.208.121-9.288 5.346-9.712 5.59-.346.2-.69.205-1.048.002C3.478 14.951.998 13.506 0 12.926v2.02l4.098 2.38c.31.18.694.177 1.004 0 .26-.147 8.02-4.609 8.136-4.676.279-.16.58-.106.748-.009.164.097.606.348.84.48.232.133.221.502.013.622l-9.712 5.59c-.346.199-.69.204-1.048.001C3.478 18.994.998 17.55 0 16.97V21c0 1.65 1.35 3 3 3h18c1.65 0 3-1.35 3-3V3c0-1.65-1.35-3-3-3z",
          fill: "#E44332"
        }
      ],
      source: "https://simpleicons.org/?q=todoist"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/transcriptapi.json
var transcriptapi_default = {
  slug: "transcriptapi",
  name: "TranscriptAPI",
  publisher: "TranscriptAPI",
  category: "research",
  tagline: {
    en: "YouTube transcripts and search",
    fr: "Transcriptions et recherche YouTube"
  },
  description: {
    en: "Lets your agents fetch the transcript and details of a YouTube video, search YouTube and browse the videos, playlists and posts of a channel. It only reads; most calls cost one TranscriptAPI credit per request or page.",
    fr: "Vos agents récupèrent la transcription et les informations d’une vidéo YouTube, cherchent sur YouTube et parcourent les vidéos, playlists et publications d’une chaîne. Lecture seule ; la plupart des appels coûtent un crédit par requête ou par page."
  },
  examples: {
    en: [
      "Summarise this video with the timestamps of its main points",
      "What has this channel published this month?",
      "Find videos that explain Raft consensus"
    ],
    fr: [
      "Résume cette vidéo avec l’horodatage de ses points clés",
      "Qu’a publié cette chaîne ce mois-ci ?",
      "Trouve des vidéos qui expliquent le consensus Raft"
    ]
  },
  mcp: {
    url: "https://transcriptapi.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://transcriptapi.com",
    privacy: "https://transcriptapi.com/privacy",
    terms: "https://transcriptapi.com/terms"
  },
  registry: {
    name: "com.transcriptapi/youtube-transcript-and-youtube-search",
    proof: "domain"
  },
  icon: {
    monogram: "TA",
    color: "#FFFFFF",
    logo: {
      viewBox: "125.6 127.5 1881.9 1881.9",
      paths: [
        {
          d: "M698.7 401L1409.2 399.9 1450.8 402.6 1517.5 419 1569.5 443.9 1619.5 481.2 1666.2 534.3 1697.3 590.5 1714.1 642.6 1720.4 682.2 1722 769.7 1675.8 792.5 1638.3 816.9 1604.7 846.7 1568.9 890.5 1544.2 934.2 1525.4 986.3 1516.8 1032.1 1515.1 1084.2 1521 1132.1 1531.7 1171.7 1550.4 1215.4 1573.4 1252.9 1604.7 1290.4 1638.3 1320.2 1675.8 1344.6 1721 1365.4 1720.3 1457.1 1707.9 1517.5 1678.2 1584.1 1640.4 1635.2 1586.2 1682.6 1546.6 1705.7 1505 1722.5 1463.3 1732.8 1425.8 1737 705.1 1736.8 634.3 1724.4 573.9 1699.2 515.5 1657.9 466.8 1602.9 435.7 1546.6 418.9 1494.6 411.7 1440.4 411.2 1361.2 457.2 1339.1 494.7 1313.8 533.1 1277.9 562.2 1240.4 589.1 1190.4 603.4 1148.8 612.1 1103 613.8 1050.9 607.9 1003 595.6 959.2 578.1 919.6 553.6 880.1 525.2 846.7 492.6 817.5 457.2 793.9 411.2 771.8 411.7 696.8 417 650.9 431.5 600.9 454.7 553 479.3 517.6 515.5 479.2 559.3 446.5 605.1 423.1 648.9 408.8ZM961.3 706.1L960.1 840.5 953.2 871.7 940.2 886.3 913.4 894.8 803 895.7 802 1013.4 947.8 1017.5 948 1290.4 952.4 1321.7 962.5 1350.8 977.2 1375.8 998.8 1399.4 1023.8 1415.5 1053 1426.3 1103 1433 1309.2 1433.1 1309.2 1313.5 1102.8 1313.3 1101.9 1017.5 1309.4 1015.5 1311.3 896.7 1103 895.7 1101.9 707.2Z",
          fill: "#CC2F02"
        },
        {
          d: "M287.7 880.1L323.9 879.7 363.5 888 394.7 902.1 421.8 920.9 447.3 946.7 467.6 978 480.7 1009.2 488.7 1053 487.2 1094.6 480.7 1123.8 464.3 1161.3 447.3 1186.3 419.7 1213.8 394.7 1230.9 363.5 1244.9 323.9 1253.3 290.6 1253.3 257.3 1246.9 221.8 1232.2 194.8 1214.1 166.9 1186.3 146.3 1155 131.6 1117.5 125.6 1084.2 125.6 1048.8 131.6 1015.5 146.3 978 165.2 948.8 194.8 918.9 221.8 900.7 257.3 886ZM1804.5 880.1L1840.3 879.6 1879.9 887.8 1913.2 902.7 1942.4 923.4 1970 953 1986.9 980.1 2001.4 1017.5 2007.4 1050.9 2007.5 1084.2 2001.4 1119.6 1989 1152.9 1970 1184.2 1942.4 1213.8 1913.2 1234.5 1879.9 1249.4 1840.3 1257.5 1794.5 1255.8 1761.2 1247 1727.9 1230.4 1700.8 1209.7 1679.4 1186.3 1658.8 1152.9 1645.8 1117.5 1640 1080 1641.6 1040.5 1648.1 1011.3 1660.9 980.1 1679.4 950.9 1700.8 927.5 1738.3 900.6 1773.7 886.2Z",
          fill: "#FF6434"
        }
      ],
      source: "https://transcriptapi.com/brand/logo.svg"
    }
  },
  palette: [
    "#CC2F02",
    "#FF6434"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic client registration accepted (201) for the local redirect address"
  }
};

// src/catalog/trello.json
var trello_default = {
  slug: "trello",
  name: "Trello",
  publisher: "Atlassian",
  category: "productivity",
  tagline: {
    en: "Boards, lists, cards and checklists",
    fr: "Tableaux, listes, cartes et checklists"
  },
  description: {
    en: "Lets your agents read and search the Trello workspaces you authorise, create and update boards, cards and checklists, move cards and assign members. They can archive boards, lists and cards, and nothing is permanently deleted.",
    fr: "Vos agents consultent et fouillent les espaces Trello que vous autorisez, créent et modifient tableaux, cartes et checklists, déplacent des cartes et affectent des membres. Ils peuvent archiver tableaux, listes et cartes, sans rien supprimer définitivement."
  },
  examples: {
    en: [
      "Which of my cards are due this week?",
      "Create a board for the plan we just discussed",
      "Recap the cards I completed this month"
    ],
    fr: [
      "Lesquelles de mes cartes arrivent à échéance cette semaine ?",
      "Crée un tableau pour le plan dont on vient de parler",
      "Fais le bilan des cartes que j’ai terminées ce mois-ci"
    ]
  },
  mcp: {
    url: "https://mcp.trello.com/v1",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.atlassian.com/software/trello",
    privacy: "https://www.atlassian.com/legal/privacy-policy",
    terms: "https://www.atlassian.com/legal/atlassian-customer-agreement"
  },
  registry: {
    proof: "publisher",
    evidence: "https://support.atlassian.com/trello/docs/connect-trello-to-ai-assistants-with-trello-mcp/"
  },
  icon: {
    monogram: "Tr",
    color: "#1558BC",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M10.34 17.287a.953.953 0 01-.953.953h-4a.954.954 0 01-.954-.953V5.38a.953.953 0 01.954-.953h4a.954.954 0 01.953.953zM19.573 11.82a.944.944 0 01-.953.947h-4a.947.947 0 01-.953-.947V5.38a.953.953 0 01.953-.953h4a.954.954 0 01.953.953z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://simpleicons.org/?q=trello"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/truthifi.json
var truthifi_default = {
  slug: "truthifi",
  name: "Truthifi",
  publisher: "Truthifi",
  category: "business",
  tagline: {
    en: "Your investment accounts, read-only",
    fr: "Vos comptes d’investissement en lecture seule"
  },
  description: {
    en: "Lets your agents read the financial accounts you link in Truthifi: holdings, transactions, fees and performance. They cannot move money or trade; a few tools change data inside Truthifi. Some tools need a paid plan.",
    fr: "Vos agents lisent les comptes financiers reliés à Truthifi : positions, opérations, frais et performance. Ils ne peuvent ni virer ni passer d’ordres ; quelques outils modifient des données dans Truthifi. Certains outils demandent une offre payante."
  },
  examples: {
    en: [
      "What fees did I pay across my accounts this year?",
      "How is my portfolio allocated today?",
      "Compare my performance with last year"
    ],
    fr: [
      "Quels frais ai-je payés cette année sur mes comptes ?",
      "Comment mon portefeuille est-il réparti aujourd’hui ?",
      "Compare ma performance avec celle de l’an dernier"
    ]
  },
  mcp: {
    url: "https://api.truthifi.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://truthifi.com",
    privacy: "https://truthifi.com/privacy",
    terms: "https://truthifi.com/terms"
  },
  registry: {
    name: "com.truthifi/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Tr",
    color: "#023558",
    logo: {
      viewBox: "23.5 26.25 53.5 53.5",
      paths: [
        {
          d: "M55.03 79.53C51.87 79.55 48.71 79.66 45.56 79.6C45.37 79.59 45.23 79.42 45.06 79.33L45.01 35.81L44.66 35.66L28.46 35.63C28.4 35.49 28.29 35.37 28.29 35.22C28.27 32.26 28.36 29.3 28.39 26.34L71.9 26.38L71.85 35.58C66.42 35.61 60.99 35.55 55.56 35.65C55.41 35.66 55.31 35.82 55.18 35.9L55.03 79.53Z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://truthifi.com/"
    }
  },
  palette: [
    "#023558",
    "#0473C0",
    "#FFFFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/trypost.json
var trypost_default = {
  slug: "trypost",
  name: "TryPost",
  publisher: "TryPost",
  category: "marketing",
  tagline: {
    en: "Write, schedule and measure social posts",
    fr: "Rédiger, programmer et mesurer des posts"
  },
  description: {
    en: "Lets your agents manage ideas, drafts, the publishing queue, labels and analytics of a TryPost workspace. They can publish and schedule posts on your social accounts, delete content, and change workspace settings your role allows.",
    fr: "Vos agents gèrent idées, brouillons, file de publication, étiquettes et statistiques d’un espace TryPost. Ils peuvent publier et programmer des posts sur vos réseaux, supprimer des contenus et modifier les réglages que votre rôle permet."
  },
  examples: {
    en: [
      "How did last month go on my accounts?",
      "Plan next week around the free slots",
      "Save this as a draft for Instagram and LinkedIn"
    ],
    fr: [
      "Comment s’est passé le mois dernier sur mes comptes ?",
      "Planifie la semaine prochaine sur les créneaux libres",
      "Enregistre ceci en brouillon pour Instagram et LinkedIn"
    ]
  },
  mcp: {
    url: "https://app.trypost.it/mcp/trypost",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://trypost.it",
    privacy: "https://trypost.it/en/legal/privacy-policy",
    terms: "https://trypost.it/en/legal/terms-of-service"
  },
  registry: {
    name: "io.github.trypostit/trypost",
    proof: "documented",
    evidence: "https://trypost.it/en/mcp"
  },
  icon: {
    monogram: "Tr",
    color: "#FFFFFF",
    logo: {
      viewBox: "0 0 410 410",
      paths: [
        {
          d: "M410 109.736V410H128.863L410 109.736Z",
          fill: "#3660E0"
        },
        {
          d: "M410 0H281.138L205 81.3178L410 300.264V0Z",
          fill: "#855ED4"
        },
        {
          d: "M0 0V300.264L205 81.3178L281.138 0H0Z",
          fill: "#FFCC33"
        },
        {
          d: "M0 109.736V410H128.862L205 328.682L0 109.736Z",
          fill: "#F39200"
        }
      ],
      source: "https://trypost.it/en"
    }
  },
  palette: [
    "#3660E0",
    "#855ED4",
    "#FFCC33",
    "#F39200"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic registration of client TIMON accepted (201)"
  }
};

// src/catalog/turso.json
var turso_default = {
  slug: "turso",
  name: "Turso",
  publisher: "Turso",
  category: "data",
  tagline: {
    en: "SQLite databases in Turso Cloud",
    fr: "Bases de données SQLite dans Turso Cloud"
  },
  description: {
    en: "Lets your agents list, create, branch and delete Turso Cloud databases and run SQL, including writes and schema changes. You choose what they can access when you sign in.",
    fr: "Vos agents listent, créent, dupliquent en branches et suppriment vos bases Turso Cloud, et exécutent du SQL, écritures et changements de schéma compris. Vous choisissez leur accès à la connexion."
  },
  examples: {
    en: [
      "List my databases and their groups",
      "How many users signed up this week?",
      "Create a branch of this database to test a migration"
    ],
    fr: [
      "Liste mes bases de données et leurs groupes",
      "Combien d’utilisateurs se sont inscrits cette semaine ?",
      "Crée une branche de cette base pour tester une migration"
    ]
  },
  mcp: {
    url: "https://mcp.turso.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://turso.tech",
    privacy: "https://turso.tech/privacy-policy",
    terms: "https://turso.tech/terms-of-use"
  },
  registry: {
    proof: "publisher",
    evidence: "https://docs.turso.tech/integrations/mcp"
  },
  icon: {
    monogram: "Tu",
    color: "#4FF8D2",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "m23.31.803-.563-.42-1.11 1.189-.891-1.286-.512.235.704 1.798-.326.35L18.082 0l-.574.284 2.25 4.836-2.108.741h-.05l-1.143-1.359-1.144 1.36H8.687l-1.144-1.36-1.146 1.363H6.36l-2.12-.745L6.491.284 5.919 0l-2.53 2.668-.327-.349.705-1.798-.512-.236-.89 1.287L1.253.382.69.804 2.42 3.69l-.89.939.311 2.375 2.061.787L3.9 8.817H1.947v.444l.755 1.078 1.197.433v6.971l3.057 4.55L7.657 24l1.101-1.606L9.9 24l.999-1.606L12 24l1.102-1.606L14.1 24l1.141-1.606L16.343 24l.701-1.706 3.058-4.55v-6.972l1.196-.433.756-1.078v-.444h-1.952l.003-1.03 2.054-.784.311-2.375-.89-.939zm-8.93 18.718H8.033l.793-1.615.794 1.615.793-1.083.793 1.083.794-1.083.793 1.083.794-1.083.793 1.083.793-1.615.794 1.615zm3.886-7.39-3.3 1.084-.143 3.061-2.827.627-2.826-.627-.142-3.06-3.3-1.085v-1.635l4.266 1.21-.052 4.126h4.109l-.052-4.127 4.266-1.209z"
        }
      ],
      source: "https://simpleicons.org/?q=turso"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; one dynamic client registration as TIMON accepted (201)"
  }
};

// src/catalog/twilio-docs.json
var twilio_docs_default = {
  slug: "twilio-docs",
  name: "Twilio Docs",
  publisher: "Twilio",
  category: "code",
  tagline: {
    en: "Search Twilio documentation and API specs",
    fr: "Chercher dans la documentation et les API de Twilio"
  },
  description: {
    en: "Lets your agents search the Twilio documentation and API specifications and read the matching pages, to write integrations with up-to-date references. Read only, no account needed.",
    fr: "Vos agents cherchent dans la documentation et les spécifications d’API de Twilio et lisent les pages trouvées, pour écrire des intégrations à partir de références à jour. Lecture seule, sans compte."
  },
  examples: {
    en: [
      "How do I send an SMS with the Messaging API?",
      "Which parameters does a call creation take?",
      "Find how to verify a phone number"
    ],
    fr: [
      "Comment envoyer un SMS avec l’API Messaging ?",
      "Quels paramètres prend la création d’un appel ?",
      "Trouve comment vérifier un numéro de téléphone"
    ]
  },
  mcp: {
    url: "https://mcp.twilio.com/docs",
    transport: "streamable-http"
  },
  auth: {
    type: "none"
  },
  links: {
    website: "https://www.twilio.com",
    privacy: "https://www.twilio.com/en-us/legal/privacy",
    terms: "https://www.twilio.com/en-us/legal/tos"
  },
  registry: {
    proof: "publisher",
    evidence: "https://www.twilio.com/docs/ai/mcp"
  },
  icon: {
    monogram: "Tw",
    color: "#F22F46",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M12 0C5.381-.008.008 5.352 0 11.971V12c0 6.64 5.359 12 12 12 6.64 0 12-5.36 12-12 0-6.641-5.36-12-12-12zm0 20.801c-4.846.015-8.786-3.904-8.801-8.75V12c-.014-4.846 3.904-8.786 8.75-8.801H12c4.847-.014 8.786 3.904 8.801 8.75V12c.015 4.847-3.904 8.786-8.75 8.801H12zm5.44-11.76c0 1.359-1.12 2.479-2.481 2.479-1.366-.007-2.472-1.113-2.479-2.479 0-1.361 1.12-2.481 2.479-2.481 1.361 0 2.481 1.12 2.481 2.481zm0 5.919c0 1.36-1.12 2.48-2.481 2.48-1.367-.008-2.473-1.114-2.479-2.48 0-1.359 1.12-2.479 2.479-2.479 1.361-.001 2.481 1.12 2.481 2.479zm-5.919 0c0 1.36-1.12 2.48-2.479 2.48-1.368-.007-2.475-1.113-2.481-2.48 0-1.359 1.12-2.479 2.481-2.479 1.358-.001 2.479 1.12 2.479 2.479zm0-5.919c0 1.359-1.12 2.479-2.479 2.479-1.367-.007-2.475-1.112-2.481-2.479 0-1.361 1.12-2.481 2.481-2.481 1.358 0 2.479 1.12 2.479 2.481z"
        }
      ],
      source: "https://simpleicons.org/?q=twilio"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "none: anonymous initialize answered 200"
  }
};

// src/catalog/typeform.json
var typeform_default = {
  slug: "typeform",
  name: "Typeform",
  publisher: "Typeform",
  category: "marketing",
  tagline: {
    en: "Forms, responses and contacts",
    fr: "Formulaires, réponses et contacts"
  },
  description: {
    en: "Lets your agents build, edit and publish forms and pages, read responses and analytics, manage contacts and set up automations that can send emails. They can also delete forms. This is the server for accounts hosted outside the EU.",
    fr: "Vos agents créent, modifient et publient formulaires et pages, lisent réponses et statistiques, gèrent les contacts et montent des automatisations qui peuvent envoyer des e-mails. Ils peuvent aussi supprimer des formulaires. Serveur des comptes hébergés hors de l’UE."
  },
  examples: {
    en: [
      "Build a five-question satisfaction survey",
      "What do the latest responses complain about most?",
      "Which question makes people abandon this form?"
    ],
    fr: [
      "Crée une enquête de satisfaction en cinq questions",
      "De quoi se plaignent le plus les dernières réponses ?",
      "Quelle question fait abandonner ce formulaire ?"
    ]
  },
  mcp: {
    url: "https://api.typeform.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.typeform.com",
    privacy: "https://www.typeform.com/legal/privacy-policy",
    terms: "https://www.typeform.com/legal/service-terms-and-conditions"
  },
  registry: {
    name: "com.typeform/typeform",
    proof: "domain"
  },
  icon: {
    monogram: "Tf",
    color: "#FAF9FB",
    logo: {
      viewBox: "50 50 580 580",
      paths: [
        {
          d: "M147 189.4c-16 4.5-28.4 17.5-34.4 36.1-4.4 14.1-4.6 17.8-4.6 114.5 0 77.7 0.2 93.1 1.5 100.6 2 11.3 3.9 17.2 8.3 25.8 8.7 16.7 23.5 25.6 42.7 25.6 14.2 0 24.1-3.7 33.2-12.3 10-9.4 16-22.7 18.8-41.4 2.2-14.3 2.2-182.2 0-196.3-2.7-18-8.1-30.6-17.1-40-6.2-6.5-12.5-10.3-20.9-12.5-7-1.8-21.2-1.8-27.5-0.1z",
          fill: "#3C323E"
        },
        {
          d: "M332 188.7c-42.7 4.3-66.8 19-76 46.3-5.2 15.4-5.3 16.1-5.7 98.5-0.5 83-0.1 93.1 4.4 108.5 8.6 29.9 32 45 75.8 49.1 8 0.7 37.5 0.9 89 0.7 84.8-0.4 85.4-0.5 105-6.9 25.4-8.5 39.9-24.2 45.7-49.9 2.1-9.2 2.2-12 2.6-87.5 0.2-52.4 0-81.5-0.8-88.7-1.3-12.7-4.9-25.9-9.3-34.3-3.9-7.2-14.2-17.8-22-22.4-10.6-6.3-27.2-10.9-46.9-13-8.9-1-152.7-1.4-161.8-0.4z",
          fill: "#3C323E"
        }
      ],
      source: "https://public-assets.typeform.com/public/favicon/safari-pinned-tab.svg"
    }
  },
  palette: ["#3C323E", "#FAF9FB"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/typefully.json
var typefully_default = {
  slug: "typefully",
  name: "Typefully",
  publisher: "Typefully",
  category: "marketing",
  tagline: {
    en: "Write and schedule social media posts",
    fr: "Rédigez et programmez vos posts sur les réseaux"
  },
  description: {
    en: "Lets your agents write, edit and schedule drafts for X, LinkedIn, Threads, Bluesky and Mastodon, upload media, tag content and review your queue and published posts. A scheduled post is published on your accounts, and drafts can be deleted.",
    fr: "Vos agents rédigent, modifient et programment des brouillons pour X, LinkedIn, Threads, Bluesky et Mastodon, ajoutent des médias, étiquettent et consultent file d’attente et posts publiés. Un post programmé est publié sur vos comptes, et des brouillons peuvent être supprimés."
  },
  examples: {
    en: [
      "Turn these release notes into a thread",
      "Schedule this post for Tuesday at 9 am on LinkedIn",
      "What is in my queue this week?"
    ],
    fr: [
      "Transforme ces notes de version en fil",
      "Programme ce post mardi à 9 h sur LinkedIn",
      "Qu’y a-t-il dans ma file d’attente cette semaine ?"
    ]
  },
  mcp: {
    url: "https://mcp.typefully.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://typefully.com",
    privacy: "https://typefully.com/privacy",
    terms: "https://typefully.com/terms"
  },
  registry: {
    name: "com.typefully/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Ty",
    color: "#1880F5",
    logo: {
      viewBox: "2.49 2.99 26.02 26.02",
      paths: [
        {
          d: "m22.0781 28.9919c1.3619 0 2.4613-1.0884 2.4613-2.4368 0-1.3483-1.0994-2.4367-2.4613-2.4367-1.362 0-2.4613 1.0884-2.4613 2.4367 0 1.3484 1.0993 2.4368 2.4613 2.4368zm-3.0356-11.5745c.3117-.0894.402 0 .2871.3086-.5825 1.6326-1.9855 3.647-4.7175 4.3699-1.2963.3412-2.5516.3087-3.5607.5767-.599.1543-1.08302.4549-1.56708 1.0965-1.21426 1.6002-2.65823 5.2228-4.0858 5.2309-.28715 0-.42663-.1949-.39381-.4305.04923-.3817.40202-.9828.7466-1.7138 7.00659-14.7667 9.41869-23.8557 19.08349-23.8557 1.8624 0 1.0173.60106.6727.99094-3.3802 3.87441-3.1505 8.37426-5.4969 10.75416-1.7886 1.8275-5.5134 2.2824-7.0722 2.388-.3364.0244-.3774.2355-.0575.3655 1.9855.8122 4.8078.2924 6.1616-.0894z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://typefully.com"
    }
  },
  palette: ["#1880F5", "#32B2F6"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/upwork.json
var upwork_default = {
  slug: "upwork",
  name: "Upwork",
  publisher: "Upwork",
  category: "productivity",
  tagline: {
    en: "Find freelancers or freelance work",
    fr: "Trouver des freelances ou des missions"
  },
  description: {
    en: "Lets your agents search jobs or talent on Upwork, draft job posts and proposals, invite freelancers, send messages and follow contracts and timesheets. Job posts, invitations and milestones are drafts you confirm first; offers, escrow and payments are completed on upwork.com.",
    fr: "Vos agents cherchent des missions ou des talents sur Upwork, rédigent offres et propositions, invitent des freelances, envoient des messages et suivent contrats et relevés d’heures. Annonces, invitations et jalons sont des brouillons à confirmer ; offres fermes, séquestre et paiements se terminent sur upwork.com."
  },
  examples: {
    en: [
      "Find React developers available for a two-month project",
      "Draft a job post for a logo redesign",
      "Summarise the proposals received on my job"
    ],
    fr: [
      "Trouve des développeurs React pour un projet de deux mois",
      "Rédige une annonce pour la refonte d’un logo",
      "Résume les propositions reçues sur mon annonce"
    ]
  },
  mcp: {
    url: "https://mcp.upwork.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.upwork.com",
    privacy: "https://www.upwork.com/legal#privacy",
    terms: "https://www.upwork.com/legal#terms-of-use"
  },
  registry: {
    name: "com.upwork.mcp/upwork-mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Up",
    color: "#6FDA44",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M18.561 13.158c-1.102 0-2.135-.467-3.074-1.227l.228-1.076.008-.042c.207-1.143.849-3.06 2.839-3.06 1.492 0 2.703 1.212 2.703 2.703-.001 1.489-1.212 2.702-2.704 2.702zm0-8.14c-2.539 0-4.51 1.649-5.31 4.366-1.22-1.834-2.148-4.036-2.687-5.892H7.828v7.112c-.002 1.406-1.141 2.546-2.547 2.548-1.405-.002-2.543-1.143-2.545-2.548V3.492H0v7.112c0 2.914 2.37 5.303 5.281 5.303 2.913 0 5.283-2.389 5.283-5.303v-1.19c.529 1.107 1.182 2.229 1.974 3.221l-1.673 7.873h2.797l1.213-5.71c1.063.679 2.285 1.109 3.686 1.109 3 0 5.439-2.452 5.439-5.45 0-3-2.439-5.439-5.439-5.439z"
        }
      ],
      source: "https://simpleicons.org/?q=upwork"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic registration 201 with the localhost callback"
  }
};

// src/catalog/vercel.json
var vercel_default = {
  slug: "vercel",
  name: "Vercel",
  publisher: "Vercel",
  category: "code",
  tagline: {
    en: "Projects, deployments and logs",
    fr: "Projets, déploiements et logs"
  },
  description: {
    en: "Lets your agents look at your Vercel teams and projects, follow deployments, read build logs and search the Vercel documentation.",
    fr: "Vos agents consultent vos équipes et projets Vercel, suivent les déploiements, lisent les logs de build et cherchent dans la documentation Vercel."
  },
  examples: {
    en: [
      "Why did the last deployment of this project fail?",
      "List my projects and their production domains",
      "Show the build logs of the latest preview"
    ],
    fr: [
      "Pourquoi le dernier déploiement de ce projet a-t-il échoué ?",
      "Liste mes projets et leurs domaines de production",
      "Montre les logs de build de la dernière preview"
    ]
  },
  mcp: {
    url: "https://mcp.vercel.com",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://vercel.com",
    privacy: "https://vercel.com/legal/privacy-policy",
    terms: "https://vercel.com/legal/terms"
  },
  registry: {
    name: "com.vercel/vercel-mcp",
    proof: "domain"
  },
  icon: {
    monogram: "V",
    color: "#000000",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "m12 1.608 12 20.784H0Z"
        }
      ],
      source: "https://simpleicons.org/?q=vercel"
    }
  },
  reviewed: {
    on: "2026-11-04",
    probe: "oauth: 401 then metadata and dynamic client registration accepted"
  }
};

// src/catalog/videogen.json
var videogen_default = {
  slug: "videogen",
  name: "VideoGen",
  publisher: "VideoGen",
  category: "design",
  tagline: {
    en: "Narrated videos from a script",
    fr: "Des vidéos narrées à partir d’un script"
  },
  description: {
    en: "Lets your agents turn a script, a voice-over or slides into a finished video, generate images, clips, voice, music and avatars, edit a video and export it. The agent can upload files to your VideoGen account; generations spend its credits.",
    fr: "Vos agents transforment un script, une voix off ou des diapositives en vidéo finie, génèrent images, plans, voix, musique et avatars, retouchent une vidéo et l’exportent. L’agent peut envoyer des fichiers sur votre compte VideoGen ; les générations consomment ses crédits."
  },
  examples: {
    en: [
      "Turn this script into a narrated video with captions",
      "Remove the background of this video",
      "Export my latest project as an MP4"
    ],
    fr: [
      "Fais de ce script une vidéo narrée avec des sous-titres",
      "Détoure le fond de cette vidéo",
      "Exporte mon dernier projet en MP4"
    ]
  },
  mcp: {
    url: "https://mcp.videogen.io/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://videogen.io",
    privacy: "https://videogen.io/privacy-policy",
    terms: "https://videogen.io/terms-of-service"
  },
  registry: {
    proof: "publisher",
    evidence: "https://videogen.io/videogen-mcp"
  },
  icon: {
    monogram: "VG",
    color: "#FFFFFF",
    logo: {
      viewBox: "0.6 -11.67 100.04 100.04",
      paths: [
        {
          d: "M75.6113 22.3958L95.2988 11.302C95.8018 10.9729 96.3823 10.7815 96.9819 10.7468C97.582 10.7119 98.1807 10.8352 98.7183 11.104C99.2559 11.3726 99.7134 11.7776 100.045 12.2786C100.378 12.7793 100.573 13.3584 100.611 13.9583V62.6145C100.578 63.217 100.387 63.8 100.057 64.3049C99.7266 64.8101 99.269 65.2192 98.731 65.4917C98.1924 65.7639 97.5918 65.8899 96.9893 65.8567C96.3872 65.8232 95.8037 65.6321 95.2988 65.302L75.6113 54.2083V69.5833C75.6113 71.241 74.9526 72.8306 73.7808 74.0027C72.6084 75.1748 71.019 75.8333 69.3613 75.8333H13.1113C9.7959 75.8333 6.6167 74.5164 4.27246 72.1721C1.92822 69.8279 0.611328 66.6484 0.611328 63.3333V13.3333C0.611328 10.0181 1.92822 6.83862 4.27246 4.49438C6.6167 2.15015 9.7959 0.833252 13.1113 0.833252H69.3613C71.019 0.833252 72.6084 1.4917 73.7808 2.66382C74.9526 3.83594 75.6113 5.42554 75.6113 7.08325V22.3958ZM38.0039 18L37.6191 18.0232L37.6152 18.0269C36.9243 18.1208 36.29 18.4622 35.8315 18.9875C35.3726 19.5129 35.1191 20.187 35.1191 20.8845V23.7654L21.6577 23.7693C20.521 23.7688 19.395 23.9922 18.3447 24.4268C17.2944 24.8616 16.3398 25.4988 15.5361 26.3025C14.7319 27.1062 14.0942 28.0603 13.6592 29.1106C13.2241 30.1606 13 31.2864 13 32.4231V49.7461C13 52.0413 13.9116 54.2424 15.5347 55.8652C17.1577 57.4883 19.3589 58.3999 21.6538 58.3999H54.3462C56.6411 58.3999 58.8423 57.4883 60.4653 55.8652C62.0884 54.2424 63 52.0413 63 49.7461V32.4192C63 30.124 62.0884 27.9229 60.4653 26.3C58.8423 24.6772 56.6411 23.7654 54.3462 23.7654H40.8848L40.8887 20.8845L40.8613 20.4922C40.7666 19.8018 40.4253 19.1687 39.8999 18.7107C39.3745 18.2524 38.7007 18 38.0039 18ZM27.4482 35.6167C28.0537 35.387 28.6992 35.2817 29.3462 35.3076C30.5869 35.3574 31.7603 35.8853 32.6206 36.7808C33.481 37.676 33.9614 38.8696 33.9614 40.1116C33.9614 41.3533 33.481 42.5469 32.6206 43.4424C31.7603 44.3379 30.5869 44.8657 29.3462 44.9153C28.6992 44.9412 28.0537 44.8362 27.4482 44.6064C26.8428 44.3767 26.29 44.0271 25.8232 43.5784C25.356 43.1299 24.9844 42.5913 24.731 41.9956C24.4771 41.3999 24.3462 40.759 24.3462 40.1116C24.3462 39.4641 24.4771 38.8232 24.731 38.2273C24.9844 37.6316 25.356 37.0933 25.8232 36.6448C26.29 36.196 26.8428 35.8464 27.4482 35.6167ZM44.729 35.6167C45.3345 35.387 45.98 35.2817 46.627 35.3076C47.8677 35.3574 49.041 35.8853 49.9014 36.7808C50.7617 37.676 51.2422 38.8696 51.2422 40.1116C51.2422 41.3533 50.7617 42.5469 49.9014 43.4424C49.041 44.3379 47.8677 44.8657 46.627 44.9153C46.2637 44.9299 45.9009 44.9031 45.5454 44.8362C45.2676 44.7839 44.9946 44.7073 44.729 44.6064C44.1235 44.3767 43.5708 44.0271 43.104 43.5784C42.8379 43.3228 42.6025 43.0378 42.4023 42.7297C42.2515 42.4973 42.1206 42.2517 42.0117 41.9956C41.7578 41.3999 41.627 40.759 41.627 40.1116C41.627 39.4641 41.7578 38.8232 42.0117 38.2273C42.2651 37.6316 42.6367 37.0933 43.104 36.6448C43.5708 36.196 44.1235 35.8464 44.729 35.6167Z",
          fill: "#DC2626"
        }
      ],
      source: "https://videogen.io/logos/logo-black.svg"
    }
  },
  palette: [
    "#DC2626",
    "#FFFFFF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic client registration accepted on 2026-12-26"
  }
};

// src/catalog/vidiq.json
var vidiq_default = {
  slug: "vidiq",
  name: "vidIQ",
  publisher: "vidIQ",
  category: "marketing",
  tagline: {
    en: "YouTube research, analytics and publishing",
    fr: "Recherche, statistiques et publication YouTube"
  },
  description: {
    en: "Lets your agents research YouTube keywords, competitors and transcripts and read your channel’s analytics through vidIQ. Signed in, they can also change the titles, thumbnails or visibility of your videos, reply to comments and publish posts to your social accounts. Tool calls use your vidIQ credits.",
    fr: "Vos agents étudient mots-clés, concurrents et transcriptions YouTube et lisent les statistiques de votre chaîne via vidIQ. Une fois connectés, ils peuvent aussi changer titres, miniatures ou visibilité de vos vidéos, répondre aux commentaires et publier sur vos réseaux. Les appels consomment vos crédits vidIQ."
  },
  examples: {
    en: [
      "Find low-competition keywords for a cooking video",
      "Compare my channel with this competitor over 30 days",
      "Which of my last five videos underperformed?"
    ],
    fr: [
      "Trouve des mots-clés peu disputés pour une vidéo de cuisine",
      "Compare ma chaîne à ce concurrent sur 30 jours",
      "Laquelle de mes cinq dernières vidéos a le moins marché ?"
    ]
  },
  mcp: {
    url: "https://mcp.vidiq.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://vidiq.com",
    privacy: "https://vidiq.com/privacy/",
    terms: "https://vidiq.com/terms/"
  },
  registry: {
    name: "com.vidiq/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "vQ",
    color: "#2574F5",
    logo: {
      viewBox: "27.25 -16.15 52.4 52.4",
      paths: [
        {
          d: "M33.78 -6.25L73.03 9.95L33.78 26.34Z",
          fill: "#0B0D17"
        },
        {
          d: "M54.5693 0C60.7233 0.000157628 64.3366 3.12444 64.3418 9.6377C64.3418 12.0017 64.0054 13.9548 63.1934 15.4648L66.917 19.0986L64.0742 22L60.2314 18.25C58.8052 18.9278 56.9486 19.2753 54.5693 19.2754C47.8989 19.2754 44.8174 16.349 44.8174 9.6377C44.8174 3.12427 48.1639 0 54.5693 0ZM43.4746 18.9502H38.1016V0.231445H43.4746V18.9502ZM54.5693 4.98633C51.7236 4.98633 49.9375 6.67125 49.9375 9.6377C49.9375 12.6041 51.7047 14.327 54.5693 14.29C57.3735 14.2614 59.1743 12.8388 59.2002 9.6377C59.2294 6.6647 57.4148 4.98651 54.5693 4.98633Z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://vidiq.com/favicons/android-icon-192x192.png"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic registration 201 with the localhost callback"
  }
};

// src/catalog/webflow.json
var webflow_default = {
  slug: "webflow",
  name: "Webflow",
  publisher: "Webflow",
  category: "design",
  tagline: {
    en: "Sites, pages and CMS collections",
    fr: "Sites, pages et collections CMS"
  },
  description: {
    en: "Lets your agents work on your Webflow sites: read and update pages and their SEO fields, manage CMS collections and items, and publish.",
    fr: "Vos agents travaillent sur vos sites Webflow : lire et modifier les pages et leurs champs SEO, gérer les collections et éléments du CMS, et publier."
  },
  examples: {
    en: [
      "List the pages of my site that have no meta description",
      "Add three draft posts to the blog collection",
      "Publish the site once the changes are done"
    ],
    fr: [
      "Liste les pages de mon site sans meta description",
      "Ajoute trois articles en brouillon à la collection du blog",
      "Publie le site une fois les changements faits"
    ]
  },
  mcp: {
    url: "https://mcp.webflow.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://webflow.com",
    privacy: "https://webflow.com/legal/eu-privacy-policy",
    terms: "https://webflow.com/legal/terms"
  },
  registry: {
    name: "com.webflow/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Wf",
    color: "#146EF5",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "m24 4.515-7.658 14.97H9.149l3.205-6.204h-.144C9.566 16.713 5.621 18.973 0 19.485v-6.118s3.596-.213 5.71-2.435H0V4.515h6.417v5.278l.144-.001 2.622-5.277h4.854v5.244h.144l2.72-5.244H24Z"
        }
      ],
      source: "https://simpleicons.org/?q=webflow"
    }
  },
  reviewed: {
    on: "2026-11-04",
    probe: "oauth: 401 then metadata and dynamic client registration accepted"
  }
};

// src/catalog/wellnessproject.json
var wellnessproject_default = {
  slug: "wellnessproject",
  name: "Wellness Project",
  publisher: "Wellness Project",
  category: "productivity",
  tagline: {
    en: "Your training, meals, sleep and wearable data",
    fr: "Entraînement, repas, sommeil et capteurs"
  },
  description: {
    en: "Lets your agents read the health and fitness data your devices and logs bring into Wellness Project, such as workouts, nutrition, sleep and recovery, and add, change or delete entries when you ask. The answers are not medical advice.",
    fr: "Vos agents lisent les données de santé et de sport que vos appareils et vos saisies apportent à Wellness Project, comme les séances, la nutrition, le sommeil et la récupération, et ajoutent, modifient ou suppriment des entrées à votre demande. Les réponses ne valent pas un avis médical."
  },
  examples: {
    en: [
      "How did my training look this week?",
      "Show my sleep over the last month",
      "Log today’s lunch: a chicken burrito bowl"
    ],
    fr: [
      "Comment s’est passé mon entraînement cette semaine ?",
      "Montre mon sommeil du mois dernier",
      "Note mon déjeuner : un bol burrito au poulet"
    ]
  },
  mcp: {
    url: "https://wellnessproject.ai/api/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://wellnessproject.ai",
    privacy: "https://wellnessproject.ai/privacy",
    terms: "https://wellnessproject.ai/terms"
  },
  registry: {
    name: "ai.wellnessproject/wellness-project",
    proof: "domain"
  },
  icon: {
    monogram: "WP",
    color: "#0B3940",
    image: {
      type: "webp",
      data: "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",
      source: "https://wellnessproject.ai/icon.png"
    }
  },
  palette: [
    "#0B3940",
    "#7FE3C0"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: discovery passed; dynamic registration accepted in the first review of the day"
  }
};

// src/catalog/whop.json
var whop_default = {
  slug: "whop",
  name: "Whop",
  publisher: "Whop",
  category: "business",
  tagline: {
    en: "Products, payments and members of your Whop business",
    fr: "Produits, paiements et membres de votre activité Whop"
  },
  description: {
    en: "Lets your agents read and change the live data of your Whop businesses, such as products, members and payments, and search the Whop developer documentation. Some calls move money or delete things, on your production account: check what an agent proposes before you approve it.",
    fr: "Vos agents lisent et modifient les données réelles de vos activités Whop, comme les produits, les membres et les paiements, et cherchent dans la documentation développeur. Certains appels déplacent de l’argent ou suppriment des données, en production : vérifiez ce qu’un agent propose avant de l’approuver."
  },
  examples: {
    en: [
      "How much did I sell this week?",
      "Create a product for my new course",
      "List the members who joined this month"
    ],
    fr: [
      "Combien ai-je vendu cette semaine ?",
      "Crée un produit pour ma nouvelle formation",
      "Liste les membres arrivés ce mois-ci"
    ]
  },
  mcp: {
    url: "https://mcp.whop.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://whop.com",
    privacy: "https://whop.com/privacy/",
    terms: "https://whop.com/tos/"
  },
  registry: {
    name: "com.whop/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Wh",
    color: "#FA4616",
    logo: {
      viewBox: "0 0 256 256",
      paths: [
        {
          d: "M59.5369 84.7C46.3784 84.7 37.3076 90.4737 30.4432 97.0029C30.4432 97.0029 27.6714 99.6296 27.7064 99.7096L56.535 128.538L85.3586 99.7096C79.9001 92.1948 69.6084 84.7 59.5369 84.7Z",
          fill: "#FFFFFF"
        },
        {
          d: "M130.715 84.7039C117.557 84.7039 108.486 90.4776 101.622 97.0068C101.622 97.0068 99.0899 99.5635 98.9748 99.7135L63.3418 135.352L92.1254 164.135L156.537 99.7135C151.078 92.1987 140.792 84.7039 130.715 84.7039Z",
          fill: "#FFFFFF"
        },
        {
          d: "M202.102 84.7C188.943 84.7 179.872 90.4737 173.008 97.0029C173.008 97.0029 170.371 99.5796 170.271 99.7096L98.99 171.001L106.535 178.546C118.207 190.218 137.315 190.218 148.987 178.546L227.833 99.7096H227.923C222.465 92.1948 212.178 84.7 202.102 84.7Z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://whop.com/static/docs/api-icons/v1/whop-avatar-orange.svg"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic registration 201 with the localhost callback"
  }
};

// src/catalog/windsor.json
var windsor_default = {
  slug: "windsor",
  name: "Windsor.ai",
  publisher: "Windsor.ai",
  category: "marketing",
  tagline: {
    en: "Marketing data and ad campaigns in one place",
    fr: "Données marketing et campagnes publicitaires réunies"
  },
  description: {
    en: "Lets your agents query the marketing, sales and analytics sources you connected to Windsor.ai, such as Google Ads, Meta Ads, Google Analytics or Shopify. They can also change ad campaigns and budgets, publish posts, and update store or CRM records in the connected accounts.",
    fr: "Vos agents interrogent les sources marketing, ventes et statistiques que vous avez reliées à Windsor.ai, comme Google Ads, Meta Ads, Google Analytics ou Shopify. Ils peuvent aussi modifier campagnes et budgets publicitaires, publier des posts et mettre à jour boutique ou CRM dans les comptes reliés."
  },
  examples: {
    en: [
      "Compare Google Ads and Meta Ads spend this month",
      "Which campaigns have the best return on ad spend?",
      "Pause the campaigns that spent without any sale"
    ],
    fr: [
      "Compare les dépenses Google Ads et Meta Ads ce mois-ci",
      "Quelles campagnes ont le meilleur retour sur dépense ?",
      "Mets en pause les campagnes qui dépensent sans vendre"
    ]
  },
  mcp: {
    url: "https://mcp.windsor.ai",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://windsor.ai",
    privacy: "https://windsor.ai/privacy-statement/",
    terms: "https://windsor.ai/terms-of-service/"
  },
  registry: {
    proof: "publisher",
    evidence: "https://mcp.windsor.ai/llms.txt"
  },
  icon: {
    monogram: "Wi",
    color: "#263244",
    image: {
      type: "webp",
      data: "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",
      source: "https://windsor.ai/wp-content/uploads/2020/02/favicon-310-300x300.png"
    }
  },
  palette: [
    "#0E2640",
    "#6EC7FF",
    "#B3E2FF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic registration 201 with the localhost callback"
  }
};

// src/catalog/withings.json
var withings_default = {
  slug: "withings",
  name: "Withings",
  publisher: "Withings",
  category: "productivity",
  tagline: {
    en: "Your weight, sleep, activity and blood pressure",
    fr: "Votre poids, sommeil, activité et tension"
  },
  description: {
    en: "Lets your agents read the health data you measure with Withings, such as weight, body composition, sleep, activity and blood pressure, and, with your approval, log a measurement or save a note to your Health Memory. Requires a Withings+ membership. The answers are not medical advice.",
    fr: "Vos agents lisent les données de santé que vous mesurez avec Withings, comme le poids, la composition corporelle, le sommeil, l’activité et la tension, et, avec votre accord, notent une mesure ou une remarque dans votre mémoire santé. Abonnement Withings+ requis. Les réponses ne valent pas un avis médical."
  },
  examples: {
    en: [
      "How has my weight changed since June?",
      "Sum up three months of blood pressure for my doctor",
      "Did I sleep better on the days I walked more?"
    ],
    fr: [
      "Comment mon poids a-t-il évolué depuis juin ?",
      "Résume trois mois de tension pour mon médecin",
      "Ai-je mieux dormi les jours où j’ai plus marché ?"
    ]
  },
  mcp: {
    url: "https://mcp.withings.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.withings.com",
    privacy: "https://www.withings.com/en-us/policies/privacy-policy",
    terms: "https://www.withings.com/en-us/policies/terms-of-service"
  },
  registry: {
    proof: "publisher",
    evidence: "https://static.withings.com/content/v2/app/mcp/en/index.html"
  },
  icon: {
    monogram: "Wg",
    color: "#0F0F0F",
    logo: {
      viewBox: "-4.39 -7.53 35.12 35.12",
      paths: [
        {
          d: "M0 1.16134H3.36838L7.57165 14.2606L11.9189 1.10376H14.5387L18.8859 14.2606L23.0892 1.16134H26.3424L20.1815 18.9533H17.504L13.1856 6.25709L8.83839 18.9533H6.16096L0 1.16134Z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://static.withings.com/content/v2/app/mcp/assets/favicon.svg"
    }
  },
  palette: ["#6784FE", "#0F0F0F"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic registration 201 with the localhost callback"
  }
};

// src/catalog/wix.json
var wix_default = {
  slug: "wix",
  name: "Wix",
  publisher: "Wix",
  category: "design",
  tagline: {
    en: "Manage and publish your Wix sites",
    fr: "Gérer et publier vos sites Wix"
  },
  description: {
    en: "Lets your agents search the Wix documentation and act on your account: create sites from templates, manage their content and business data, upload media and publish a site.",
    fr: "Vos agents cherchent dans la documentation Wix et agissent sur votre compte : créer des sites à partir de modèles, gérer leurs contenus et leurs données, envoyer des médias et publier un site."
  },
  examples: {
    en: [
      "List my sites",
      "Create a site from a template for my bakery",
      "Publish the latest changes of this site"
    ],
    fr: [
      "Liste mes sites",
      "Crée un site pour ma boulangerie à partir d’un modèle",
      "Publie les dernières modifications de ce site"
    ]
  },
  mcp: {
    url: "https://mcp.wix.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.wix.com",
    privacy: "https://www.wix.com/about/privacy",
    terms: "https://www.wix.com/about/terms-of-use"
  },
  registry: {
    name: "com.wix/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Wx",
    color: "#0C6EFC",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "m0 7.354 2.113 9.292h.801a1.54 1.54 0 0 0 1.506-1.218l1.351-6.34a.171.171 0 0 1 .167-.137c.08 0 .15.058.167.137l1.352 6.34a1.54 1.54 0 0 0 1.506 1.218h.805l2.113-9.292h-.565c-.62 0-1.159.43-1.296 1.035l-1.26 5.545-1.106-5.176a1.76 1.76 0 0 0-2.19-1.324c-.639.176-1.113.716-1.251 1.365l-1.094 5.127-1.26-5.537A1.33 1.33 0 0 0 .563 7.354H0zm13.992 0a.951.951 0 0 0-.951.95v8.342h.635a.952.952 0 0 0 .951-.95V7.353h-.635zm1.778 0 3.158 4.66-3.14 4.632h1.325c.368 0 .712-.181.918-.486l1.756-2.59a.12.12 0 0 1 .197 0l1.754 2.59c.206.305.55.486.918.486h1.326l-3.14-4.632L24 7.354h-1.326c-.368 0-.712.181-.918.486l-1.772 2.617a.12.12 0 0 1-.197 0L18.014 7.84a1.108 1.108 0 0 0-.918-.486H15.77z"
        }
      ],
      source: "https://simpleicons.org/?q=wix"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; one dynamic client registration as TIMON accepted (201)"
  }
};

// src/catalog/wordpress.json
var wordpress_default = {
  slug: "wordpress",
  name: "WordPress.com",
  publisher: "Automattic",
  category: "design",
  tagline: {
    en: "Posts, pages and settings of your sites",
    fr: "Articles, pages et réglages de vos sites"
  },
  description: {
    en: "Lets your agents work on your WordPress.com and Jetpack-connected sites: posts, pages, comments, media, categories and site creation. They can publish and delete, some deletions for good; the tools available depend on your access level, plan and role.",
    fr: "Vos agents travaillent sur vos sites WordPress.com ou reliés par Jetpack : articles, pages, commentaires, médias, catégories et création de site. Ils peuvent publier et supprimer, parfois définitivement ; les outils ouverts dépendent du niveau d’accès, de l’offre et de votre rôle."
  },
  examples: {
    en: [
      "Draft a post from these notes on my blog",
      "Which comments are waiting for approval?",
      "List my pages that mention the old pricing"
    ],
    fr: [
      "Rédige sur mon blog un brouillon à partir de ces notes",
      "Quels commentaires attendent une validation ?",
      "Liste mes pages qui citent les anciens tarifs"
    ]
  },
  mcp: {
    url: "https://public-api.wordpress.com/wpcom/v2/mcp/v1",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://wordpress.com",
    privacy: "https://automattic.com/privacy/",
    terms: "https://automattic.com/tos/"
  },
  registry: {
    proof: "publisher",
    evidence: "https://wordpress.com/support/mcp/mcp-server/"
  },
  icon: {
    monogram: "Wp",
    color: "#3858E9",
    logo: {
      viewBox: "0 0 24 24",
      paths: [
        {
          d: "M21.469 6.825c.84 1.537 1.318 3.3 1.318 5.175 0 3.979-2.156 7.456-5.363 9.325l3.295-9.527c.615-1.54.82-2.771.82-3.864 0-.405-.026-.78-.07-1.11m-7.981.105c.647-.03 1.232-.105 1.232-.105.582-.075.514-.93-.067-.899 0 0-1.755.135-2.88.135-1.064 0-2.85-.15-2.85-.15-.585-.03-.661.855-.075.885 0 0 .54.061 1.125.09l1.68 4.605-2.37 7.08L5.354 6.9c.649-.03 1.234-.1 1.234-.1.585-.075.516-.93-.065-.896 0 0-1.746.138-2.874.138-.2 0-.438-.008-.69-.015C4.911 3.15 8.235 1.215 12 1.215c2.809 0 5.365 1.072 7.286 2.833-.046-.003-.091-.009-.141-.009-1.06 0-1.812.923-1.812 1.914 0 .89.513 1.643 1.06 2.531.411.72.89 1.643.89 2.977 0 .915-.354 1.994-.821 3.479l-1.075 3.585-3.9-11.61.001.014zM12 22.784c-1.059 0-2.081-.153-3.048-.437l3.237-9.406 3.315 9.087c.024.053.05.101.078.149-1.12.393-2.325.609-3.582.609M1.211 12c0-1.564.336-3.05.935-4.39L7.29 21.709C3.694 19.96 1.212 16.271 1.211 12M12 0C5.385 0 0 5.385 0 12s5.385 12 12 12 12-5.385 12-12S18.615 0 12 0"
        }
      ],
      source: "https://simpleicons.org/?q=wordpress"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/workable.json
var workable_default = {
  slug: "workable",
  name: "Workable",
  publisher: "Workable",
  category: "productivity",
  tagline: {
    en: "Recruiting and HR: candidates, jobs and time off",
    fr: "Recrutement et RH : candidats, offres et congés"
  },
  description: {
    en: "Lets your agents follow jobs and candidates, move or disqualify applicants, and handle requisitions, employees, time off and reviews in Workable. They can approve or reject offers and leave, and invite or remove members, within your permissions.",
    fr: "Vos agents suivent offres d’emploi et candidats, déplacent ou écartent des candidatures et gèrent demandes de poste, salariés, congés et évaluations dans Workable. Ils peuvent approuver ou refuser propositions et congés, inviter ou retirer des membres, selon vos droits."
  },
  examples: {
    en: [
      "Which candidates are in the final interview stage?",
      "Which time-off requests are pending this month?",
      "Move this candidate to the offer stage"
    ],
    fr: [
      "Quels candidats en sont à l’entretien final ?",
      "Quelles demandes de congés sont en attente ce mois-ci ?",
      "Passe ce candidat à l’étape de la proposition"
    ]
  },
  mcp: {
    url: "https://mcp.workable.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://www.workable.com",
    privacy: "https://www.workable.com/privacy",
    terms: "https://www.workable.com/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://help.workable.com/hc/en-us/articles/39415735712407-Using-the-Workable-MCP-server-to-connect-to-AI-assistant"
  },
  icon: {
    monogram: "Wk",
    color: "#00665B",
    logo: {
      viewBox: "104.19 125.31 303.62 303.62",
      paths: [
        {
          d: "M381.511 242.629C381.285 243.756 381.06 244.883 380.834 246.235C374.07 297.623 344.307 341.122 299.211 317.231C298.309 318.358 297.407 319.71 296.505 320.837C291.996 326.246 286.81 330.754 282.075 334.586C281.849 334.586 281.849 334.36 281.624 334.36C286.584 337.516 291.545 339.995 296.505 341.798C351.973 363.209 402.706 310.244 407.666 243.756L381.511 242.629Z",
          fill: "#FFFFFF"
        },
        {
          d: "M296.506 284.324C306.427 266.745 311.613 251.193 311.388 239.248C311.162 224.373 305.3 213.329 296.506 206.116C270.35 184.254 218.941 195.974 219.618 239.924C219.843 256.602 227.96 278.014 248.93 303.933C248.93 303.933 260.655 293.565 263.135 284.099C207.442 208.37 324.465 204.313 266.292 288.156C266.292 288.156 259.527 299.2 250.959 306.412C232.695 323.541 216.236 328.95 202.03 326.696C152.2 318.583 144.308 244.206 140.475 200.031H104.173C104.173 200.482 104.173 200.933 104.173 201.609V209.948C105.976 297.622 168.209 419.554 267.419 323.766C277.34 313.85 282.752 306.187 282.752 306.187C287.938 298.298 292.673 291.086 296.506 284.324Z",
          fill: "#FFFFFF"
        }
      ],
      source: "https://www.workable.com"
    }
  },
  palette: ["#00665B", "#7436DC"],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (200)"
  }
};

// src/catalog/workos.json
var workos_default = {
  slug: "workos",
  name: "WorkOS",
  publisher: "WorkOS",
  category: "code",
  tagline: {
    en: "Organizations, users and SSO connections",
    fr: "Organisations, utilisateurs et connexions SSO"
  },
  description: {
    en: "Lets your agents read and change your WorkOS workspace with your dashboard role: organizations, SSO connections, users, branding and more. Production access is used only when you ask for it.",
    fr: "Vos agents lisent et modifient votre espace WorkOS avec votre rôle : organisations, connexions SSO, utilisateurs, apparence et plus. La production n’est touchée que si vous le demandez."
  },
  examples: {
    en: [
      "List the organizations of my environment",
      "Which SSO connections are not active?",
      "Create an organization for a new customer"
    ],
    fr: [
      "Liste les organisations de mon environnement",
      "Quelles connexions SSO ne sont pas actives ?",
      "Crée une organisation pour un nouveau client"
    ]
  },
  mcp: {
    url: "https://mcp.workos.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://workos.com",
    privacy: "https://workos.com/legal/privacy",
    terms: "https://workos.com/legal/terms-of-service"
  },
  registry: {
    name: "com.workos/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Wo",
    color: "#6363F1",
    logo: {
      viewBox: "0 -1.846 27.692 27.692",
      paths: [
        {
          d: "M0 12c0 .526.138 1.052.406 1.505l4.856 8.409c.498.858 1.255 1.56 2.196 1.874a3.94 3.94 0 0 0 4.69-1.763l1.172-2.031L8.695 12l4.883-8.465 1.173-2.03A4.78 4.78 0 0 1 16.126 0H8.594C7.274 0 6.055.702 5.4 1.846l-4.994 8.65A2.968 2.968 0 0 0 0 12Z"
        },
        {
          d: "M27.692 12c0-.526-.138-1.053-.406-1.505l-4.92-8.52a3.962 3.962 0 0 0-4.69-1.763c-.94.314-1.698 1.015-2.196 1.874l-1.108 1.91L18.997 12l-4.883 8.464-1.173 2.031c-.35.6-.821 1.108-1.375 1.505h7.532c1.32 0 2.539-.702 3.194-1.846l4.994-8.65c.268-.452.406-.978.406-1.504Z"
        }
      ],
      source: "https://workos.com"
    }
  },
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; one dynamic client registration as TIMON accepted (201)"
  }
};

// src/catalog/wpvibe.json
var wpvibe_default = {
  slug: "wpvibe",
  name: "WPVibe",
  publisher: "SeedProd",
  category: "design",
  tagline: {
    en: "Manage your self-hosted WordPress sites",
    fr: "Gérez vos sites WordPress auto-hébergés"
  },
  description: {
    en: "Lets your agents manage content, media, themes, plugins and WooCommerce on the self-hosted WordPress sites you connect. Edits can go live at once and some deletions are permanent; riskier operations such as SQL writes or refunds wait for your approval.",
    fr: "Vos agents gèrent contenus, médias, thèmes, extensions et WooCommerce sur les sites WordPress auto-hébergés que vous reliez. Des modifications peuvent être en ligne aussitôt et certaines suppressions sont définitives ; le plus risqué (écritures SQL, remboursements) attend votre accord."
  },
  examples: {
    en: [
      "Which plugins on my site need an update?",
      "Draft a page for our new service",
      "List last week’s WooCommerce orders"
    ],
    fr: [
      "Quelles extensions de mon site sont à mettre à jour ?",
      "Prépare un brouillon de page pour notre nouveau service",
      "Liste les commandes WooCommerce de la semaine dernière"
    ]
  },
  mcp: {
    url: "https://mcp.wpvibe.ai/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://wpvibe.ai",
    privacy: "https://wpvibe.ai/privacy/",
    terms: "https://wpvibe.ai/terms/"
  },
  registry: {
    proof: "publisher",
    evidence: "https://wpvibe.ai/docs/"
  },
  icon: {
    monogram: "Wv",
    color: "#FFFFFF",
    image: {
      type: "webp",
      data: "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",
      source: "https://wpvibe.ai/wp-content/uploads/2026/06/cropped-favicon-transparent-270x270.png"
    }
  },
  palette: [
    "#0B1633",
    "#2563EB",
    "#60A5FA"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata, dynamic client registration accepted (201)"
  }
};

// src/catalog/you.json
var you_default = {
  slug: "you",
  name: "You.com",
  publisher: "You.com",
  category: "research",
  tagline: {
    en: "Web search, page content and research",
    fr: "Recherche web, contenu des pages et études"
  },
  description: {
    en: "Lets your agents search the web and news, extract the content of pages and get researched answers with citations from You.com. It only reads; calls are billed to your You.com account.",
    fr: "Vos agents cherchent sur le web et dans l’actualité, extraient le contenu des pages et obtiennent de You.com des réponses étayées et sourcées. Lecture seule ; les appels sont facturés sur votre compte You.com."
  },
  examples: {
    en: [
      "What was announced about the EU AI Act this week?",
      "Get the content of this page as Markdown",
      "Research the main open-source vector databases, with citations"
    ],
    fr: [
      "Qu’a-t-on annoncé cette semaine sur l’AI Act européen ?",
      "Récupère le contenu de cette page en Markdown",
      "Étudie les principales bases vectorielles open source, avec les sources"
    ]
  },
  mcp: {
    url: "https://api.you.com/mcp",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://you.com",
    privacy: "https://you.com/privacy",
    terms: "https://you.com/terms"
  },
  registry: {
    proof: "publisher",
    evidence: "https://you.com/docs/agents/mcp-server.md"
  },
  icon: {
    monogram: "Yo",
    color: "#5368EE",
    logo: {
      viewBox: "0 0 32 32",
      paths: [
        {
          d: "M13.5352 0.605469C15.0794 -0.201214 16.9196 -0.201214 18.4639 0.605469L29.1299 6.17969C30.8939 7.10131 32 8.93134 32 10.9268V15.0801H24.6396C20.3974 15.0801 16.959 11.6326 16.959 7.37891V3.84961H15.0391V7.37891C15.0391 11.6326 11.6016 15.0801 7.35938 15.0801H3.83887V17.0049H7.35938C11.6016 17.0049 15.0391 20.4545 15.0391 24.7061V32C14.5213 31.9042 14.0148 31.7324 13.5352 31.4834L2.87012 25.9053C1.10623 24.9848 0.000111665 23.1545 0 21.1592V10.9277C0 8.93231 1.10614 7.10237 2.87012 6.17969L13.5352 0.605469ZM31.999 17.0049V21.1592C31.9989 23.1544 30.8927 24.9847 29.1289 25.9053L18.4629 31.4834C17.9833 31.7313 17.4768 31.9042 16.959 32V24.7061H16.958C16.958 20.4546 20.3956 17.0051 24.6377 17.0049H31.999Z"
        }
      ],
      source: "https://you.com/icon.svg"
    }
  },
  palette: [
    "#5368EE",
    "#C478FF"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401, metadata, dynamic client registration accepted (201) for the local redirect address"
  }
};

// src/catalog/zapier.json
var zapier_default = {
  slug: "zapier",
  name: "Zapier",
  publisher: "Zapier",
  category: "automation",
  tagline: {
    en: "Actions in your apps and scheduled workflows",
    fr: "Des actions dans vos applications et des workflows programmés"
  },
  description: {
    en: "Lets your agents find and run actions in the apps linked to your Zapier account, and build Zaps that run on a schedule or an event. They can send messages, create and change records, and delete where an app allows it. Actions count as Zapier tasks.",
    fr: "Vos agents trouvent et exécutent des actions dans les applications reliées à votre compte Zapier, et créent des Zaps programmés ou déclenchés. Ils peuvent envoyer des messages, créer et modifier des fiches, et supprimer si l’application le permet. Les actions comptent comme des tâches Zapier."
  },
  examples: {
    en: [
      "What meetings do I have tomorrow?",
      "Send me a Slack message listing today’s new leads",
      "Every weekday at 9, email me my open tasks"
    ],
    fr: [
      "Quelles réunions ai-je demain ?",
      "Envoie-moi sur Slack la liste des nouveaux prospects du jour",
      "Chaque jour ouvré à 9 h, envoie-moi mes tâches ouvertes"
    ]
  },
  mcp: {
    url: "https://mcp.zapier.com/api/v1/connect",
    transport: "streamable-http"
  },
  auth: {
    type: "oauth"
  },
  links: {
    website: "https://zapier.com",
    privacy: "https://zapier.com/privacy",
    terms: "https://zapier.com/legal/terms-of-service"
  },
  registry: {
    name: "com.zapier/mcp",
    proof: "domain"
  },
  icon: {
    monogram: "Za",
    color: "#FF4F00",
    logo: {
      viewBox: "2.4 2.07 19.8 19.8",
      paths: [
        {
          d: "M14.767 8.761h.03a.577.577 0 0 1 .23.038.585.585 0 0 1 .201.124.63.63 0 0 1 .162.431.612.612 0 0 1-.162.435.58.58 0 0 1-.201.128.58.58 0 0 1-.23.042.529.529 0 0 1-.235-.042.585.585 0 0 1-.332-.328.559.559 0 0 1-.038-.235.613.613 0 0 1 .17-.431.59.59 0 0 1 .405-.162Zm2.853 1.572c.03.004.061.004.095.004.325-.011.646.064.937.219.238.144.431.355.552.609.128.279.189.582.185.888v.193a2 2 0 0 1 0 .219h-2.498c.003.227.075.45.204.642a.78.78 0 0 0 .646.265.714.714 0 0 0 .484-.136.642.642 0 0 0 .23-.318l.915.257a1.398 1.398 0 0 1-.28.537c-.14.159-.321.284-.521.355a2.234 2.234 0 0 1-.836.136 1.923 1.923 0 0 1-1.001-.245 1.618 1.618 0 0 1-.665-.703 2.221 2.221 0 0 1-.227-1.036 1.95 1.95 0 0 1 .48-1.398 1.9 1.9 0 0 1 1.3-.488Zm-9.607.023c.162.004.325.026.48.079.207.065.4.174.563.314.26.302.393.692.366 1.088v2.276H8.53l-.109-.711h-.065c-.064.163-.155.31-.272.439a1.122 1.122 0 0 1-.374.264 1.023 1.023 0 0 1-.453.083 1.334 1.334 0 0 1-.866-.264.965.965 0 0 1-.329-.801.993.993 0 0 1 .076-.431 1.02 1.02 0 0 1 .242-.363 1.478 1.478 0 0 1 1.043-.303h.952v-.181a.696.696 0 0 0-.136-.454.553.553 0 0 0-.438-.154.695.695 0 0 0-.378.086.48.48 0 0 0-.193.254l-.99-.144a1.26 1.26 0 0 1 .257-.563c.14-.174.321-.302.533-.378.261-.091.54-.136.82-.129.053-.003.106-.007.163-.007Zm4.384.007c.174 0 .347.038.506.114.182.083.34.211.458.374.257.423.377.911.351 1.406a2.53 2.53 0 0 1-.355 1.448 1.148 1.148 0 0 1-1.009.517c-.204 0-.401-.045-.582-.136a1.052 1.052 0 0 1-.48-.457 1.298 1.298 0 0 1-.114-.234h-.045l.004 1.784h-1.059v-4.713h.904l.117.805h.057c.068-.208.177-.401.328-.56a1.129 1.129 0 0 1 .843-.344h.076v-.004Zm7.559.084h.903l.113.805h.053a1.37 1.37 0 0 1 .235-.484.813.813 0 0 1 .313-.242.82.82 0 0 1 .39-.076h.234v1.051h-.401a.662.662 0 0 0-.313.008.623.623 0 0 0-.272.155.663.663 0 0 0-.174.26.683.683 0 0 0-.027.314v1.875h-1.054v-3.666Zm-17.515.003h3.262v.896L3.73 13.104l.034.113h1.973l.042.9H2.4v-.9l1.931-1.754-.045-.117H2.441v-.896Zm11.815 0h1.055v3.659h-1.055V10.45Zm3.443.684.019.016a.69.69 0 0 0-.351.045.756.756 0 0 0-.287.204c-.11.155-.174.336-.189.522h1.545c-.034-.526-.257-.787-.74-.787h.003Zm-5.718.163c-.026 0-.057 0-.083.004a.78.78 0 0 0-.31.053.746.746 0 0 0-.257.189 1.016 1.016 0 0 0-.204.695v.064c-.015.257.057.507.204.711a.634.634 0 0 0 .253.196.638.638 0 0 0 .314.061.644.644 0 0 0 .578-.265c.14-.223.204-.48.189-.74a1.216 1.216 0 0 0-.181-.711.677.677 0 0 0-.503-.257Zm-4.509 1.266a.464.464 0 0 0-.268.102.373.373 0 0 0-.114.276c0 .053.008.106.027.155a.375.375 0 0 0 .087.132.576.576 0 0 0 .397.11v.004a.863.863 0 0 0 .563-.182.573.573 0 0 0 .211-.457v-.14h-.903Z"
        }
      ],
      source: "https://simpleicons.org/?q=zapier"
    }
  },
  palette: [
    "#FF4F00",
    "#201515"
  ],
  reviewed: {
    on: "2026-12-26",
    probe: "oauth: 401 then metadata; dynamic registration of client TIMON accepted (201)"
  }
};

// src/catalog-index.ts
var CATALOG_FILES = [
  st_default,
  chat_default,
  adobe_analytics_default,
  agentmail_default,
  ahrefs_default,
  airtable_default,
  airwallex_default,
  akiflow_default,
  aleph_default,
  algolia_default,
  alphavantage_default,
  amplemarket_default,
  amplitude_default,
  ando_default,
  apify_default,
  apollo_default,
  appsignal_default,
  artie_default,
  atlan_default,
  atlassian_default,
  attio_default,
  aws_knowledge_default,
  base44_default,
  basecamp_default,
  beehiiv_default,
  betterstack_default,
  bird_default,
  blotato_default,
  brex_default,
  brightdata_default,
  browserless_default,
  buffer_default,
  buildkite_default,
  bulkpublish_default,
  calendly_default,
  canva_default,
  cartesia_default,
  circleback_default,
  clarify_default,
  clerk_default,
  clickhouse_default,
  clickup_default,
  close_default,
  cloud66_default,
  cloudflare_default,
  cloudinary_default,
  cobrain_default,
  coda_default,
  coingecko_default,
  coinmarketcap_default,
  composio_default,
  context7_default,
  craft_default,
  crustdata_default,
  customerio_default,
  customerio_eu_default,
  dart_default,
  datadog_default,
  datadog_eu_default,
  dataforseo_default,
  dealroom_default,
  deepledger_default,
  deepwiki_default,
  digitalocean_default,
  eden_default,
  era_default,
  evernote_default,
  exa_default,
  fal_default,
  fanvue_default,
  fastmail_default,
  fathom_default,
  fellow_default,
  fireflies_default,
  floot_default,
  folk_default,
  freee_default,
  gitbook_default,
  github_default,
  gitlab_default,
  godaddy_default,
  gojiberry_default,
  grafana_default,
  granola_default,
  greenhouse_default,
  guru_default,
  harmonic_default,
  helpscout_default,
  hex_default,
  higgsfield_default,
  hindsight_default,
  honcho_default,
  hospitable_default,
  hostinger_default,
  huggingface_default,
  incidentio_default,
  instantly_default,
  intercom_default,
  invideo_default,
  kajabi_default,
  kit_default,
  klaviyo_default,
  krisp_default,
  launchdarkly_default,
  lemlist_default,
  linear_default,
  littlebird_default,
  lovable_default,
  lusha_default,
  magicpatterns_default,
  magnific_default,
  mailerlite_default,
  make_default,
  mem_default,
  mem0_default,
  mercury_default,
  metricool_default,
  miro_default,
  mixpanel_default,
  mobbin_default,
  monday_default,
  monid_default,
  mural_default,
  navan_default,
  neon_default,
  northbeam_default,
  notion_default,
  openart_default,
  openpanel_default,
  opusclip_default,
  otter_default,
  outer_default,
  pandadoc_default,
  paper_cloud_default,
  parallel_default,
  paypal_default,
  pennylane_default,
  picsart_default,
  pipedrive_default,
  planetscale_default,
  planningcenter_default,
  plaud_default,
  plugent_default,
  posthog_default,
  postiz_default,
  postman_default,
  prisma_default,
  profound_default,
  pylon_default,
  qonto_default,
  quo_default,
  railway_default,
  raindrop_default,
  readai_default,
  readwise_default,
  refero_default,
  render_default,
  restream_default,
  revenuecat_default,
  riverside_default,
  roam_default,
  runpod_default,
  runway_default,
  ryze_default,
  sanity_default,
  scrapecreators_default,
  searchatlas_default,
  semrush_default,
  sentry_default,
  seranking_default,
  smartlead_default,
  spacefast_default,
  speko_default,
  square_default,
  statsig_default,
  stripe_default,
  sunra_default,
  sunsama_default,
  supabase_default,
  superhuman_default,
  supermemory_default,
  syncro_default,
  tavily_default,
  tessie_default,
  ticktick_default,
  tinyfish_default,
  todoist_default,
  transcriptapi_default,
  trello_default,
  truthifi_default,
  trypost_default,
  turso_default,
  twilio_docs_default,
  typeform_default,
  typefully_default,
  upwork_default,
  vercel_default,
  videogen_default,
  vidiq_default,
  webflow_default,
  wellnessproject_default,
  whop_default,
  windsor_default,
  withings_default,
  wix_default,
  wordpress_default,
  workable_default,
  workos_default,
  wpvibe_default,
  you_default,
  zapier_default
];

// src/categories.ts
var APP_CATEGORIES = ["code", "data", "design", "productivity", "business", "marketing", "research", "automation"];

// src/raster.ts
var RASTER_TYPES = ["png", "webp"];
var RASTER_MAX_BYTES = 24 * 1024;
var RASTER_MIN_SIDE = 64;
var RASTER_MAX_SIDE = 192;
var PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
function size(type, bytes) {
  if (bytes.length < 30) return null;
  if (type === "png") {
    if (!bytes.subarray(0, 8).equals(PNG_SIGNATURE) || bytes.toString("latin1", 12, 16) !== "IHDR") return null;
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  if (bytes.toString("latin1", 0, 4) !== "RIFF" || bytes.toString("latin1", 8, 12) !== "WEBP") return null;
  const chunk = bytes.toString("latin1", 12, 16);
  if (chunk === "VP8 ") {
    if (bytes.readUIntBE(23, 3) !== 10289450) return null;
    return { width: bytes.readUInt16LE(26) & 16383, height: bytes.readUInt16LE(28) & 16383 };
  }
  if (chunk === "VP8L") {
    if (bytes[20] !== 47) return null;
    const bits = bytes.readUInt32LE(21);
    return { width: (bits & 16383) + 1, height: (bits >>> 14 & 16383) + 1 };
  }
  if (chunk === "VP8X" && (bytes[20] & 2) === 0) {
    return { width: bytes.readUIntLE(24, 3) + 1, height: bytes.readUIntLE(27, 3) + 1 };
  }
  return null;
}
function rasterProblem(type, data) {
  const bytes = Buffer.from(data, "base64");
  if (bytes.length > RASTER_MAX_BYTES) return `image larger than ${RASTER_MAX_BYTES} bytes`;
  const found = size(type, bytes);
  if (!found) return `not a still ${type} image`;
  if (found.width !== found.height) return "image is not square";
  if (found.width < RASTER_MIN_SIDE || found.width > RASTER_MAX_SIDE) {
    return `image side outside ${RASTER_MIN_SIDE}-${RASTER_MAX_SIDE} pixels`;
  }
  return null;
}

// src/timon.ts
var timon;
function useTimon(api) {
  timon = api;
}

// src/schema.ts
function build() {
  const { z } = timon.kit;
  const https = z.string().max(2048).refine((value) => {
    try {
      return new URL(value).protocol === "https:";
    } catch {
      return false;
    }
  }, "must be an https URL");
  const hexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/);
  const text = (max) => z.string().trim().min(1).max(max);
  const localized = (max) => z.object({ en: text(max), fr: text(max) }).strict();
  const examples = z.array(text(160)).min(2).max(3);
  const auth = z.discriminatedUnion("type", [
    z.object({ type: z.literal("oauth") }).strict(),
    z.object({
      type: z.literal("key"),
      header: z.string().regex(/^[A-Za-z][A-Za-z0-9-]{0,63}$/),
      prefix: z.string().max(16).regex(/^[A-Za-z0-9 _-]*$/).optional(),
      /** Where the publisher lets a user create the key. */
      help_url: https,
      label: localized(60)
    }).strict(),
    z.object({ type: z.literal("none") }).strict()
  ]);
  const registryName = z.string().regex(/^[A-Za-z0-9.-]+\/[A-Za-z0-9._-]+$/);
  const registry = z.discriminatedUnion("proof", [
    z.object({ name: registryName, proof: z.literal("domain") }).strict(),
    z.object({ name: registryName, proof: z.literal("documented"), evidence: https }).strict(),
    z.object({ proof: z.literal("publisher"), evidence: https }).strict()
  ]);
  return z.object({
    slug: z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/),
    name: text(40),
    publisher: text(60),
    category: z.enum(APP_CATEGORIES),
    tagline: localized(90),
    description: localized(420),
    examples: z.object({ en: examples, fr: examples }).strict(),
    mcp: z.object({
      url: https,
      // `type: "http"` of the agents' MCP configurations is streamable HTTP:
      // an SSE-only endpoint would be written in a shape no CLI reads.
      transport: z.literal("streamable-http")
    }).strict(),
    auth,
    links: z.object({ website: https, privacy: https, terms: https }).strict(),
    registry,
    /**
     * The brand tile: `color` is its background, `monogram` what a card paints
     * when there is no mark. The mark is one of two things. `logo` is SVG path
     * data, painted with `fill` or, without it, in the ink that reads on `color`.
     * Path data rather than SVG markup: a card draws `<path d>` itself, so a
     * reviewed file can never carry a script or an external reference. `image`,
     * for a publisher without a usable SVG, is their PNG or WebP icon carried in
     * the entry as base64 (`raster.ts`), so that no screen fetches it; it fills
     * the tile.
     */
    icon: z.object({
      monogram: z.string().regex(/^[A-Za-z0-9]{1,2}$/),
      color: hexColor,
      logo: z.object({
        viewBox: z.string().regex(/^-?\d+(\.\d+)? -?\d+(\.\d+)? \d+(\.\d+)? \d+(\.\d+)?$/),
        paths: z.array(z.object({
          d: z.string().min(1).max(12e3).regex(/^[MmZzLlHhVvCcSsQqTtAa0-9eE.,\s+-]+$/),
          fill: hexColor.optional()
        }).strict()).min(1).max(8),
        /** Where the mark was taken from: Simple Icons (CC0 drawings) or the publisher's own site. */
        source: https
      }).strict().optional(),
      image: z.object({
        type: z.enum(RASTER_TYPES),
        // The base64 alphabet alone: an address can never stand here.
        data: z.string().min(1).max(Math.ceil(RASTER_MAX_BYTES / 3) * 4).regex(/^[A-Za-z0-9+/]+={0,2}$/),
        /** The publisher's file the picture was made from, by resizing only. */
        source: https
      }).strict().refine((image) => rasterProblem(image.type, image.data) === null, "not an acceptable image (raster.ts)").optional()
    }).strict().refine((icon) => !(icon.logo && icon.image), "one mark: a logo or an image, not both"),
    /**
     * Colours of the banner at the head of the connector's page, when the logo's
     * own do not say the brand (a white tile, a second brand colour). The first
     * one is the ground.
     */
    palette: z.array(hexColor).min(2).max(4).optional(),
    reviewed: z.object({
      on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      /** What the live probe answered on that day (`node scripts/mcp-apps-catalog.mjs probe`). */
      probe: text(200)
    }).strict()
  }).strict();
}
var schema = null;
function appEntrySchema() {
  return schema ??= build();
}

// src/catalog.ts
function load(raw) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const item of raw) {
    const entry = appEntrySchema().parse(item);
    if (seen.has(entry.slug)) throw new Error(`mcp-apps: duplicate slug ${entry.slug}`);
    seen.add(entry.slug);
    out.push(Object.freeze(entry));
  }
  return Object.freeze(out.sort((a, b) => a.name.localeCompare(b.name)));
}
var catalog = null;
function appCatalog() {
  return catalog ??= load(CATALOG_FILES);
}
function appEntry(slug) {
  return appCatalog().find((entry) => entry.slug === slug);
}
function appServerId(slug) {
  return `app-${slug}`;
}

// src/routes.ts
function viewOf(entry, servers) {
  const id = appServerId(entry.slug);
  const server = servers.get(id);
  const ours = !!server && server.app_slug === entry.slug;
  return {
    ...entry,
    state: {
      connected: ours,
      blocked: !!server && !ours,
      mcp_id: id,
      oauth_status: ours ? server.oauth_status : null,
      last_status: ours ? server.last_status ?? null : null
    }
  };
}
function listAppViews(catalog2 = appCatalog()) {
  const servers = new Map(timon.mcp.listMcp().map((s) => [s.id, s]));
  return catalog2.map((entry) => viewOf(entry, servers));
}
function endpoint(address) {
  try {
    const url = new URL(address);
    return `${url.protocol}//${url.host}${url.pathname.replace(/\/+$/, "")}`;
  } catch {
    return null;
  }
}
function sameEndpoint(catalog2 = appCatalog()) {
  const slugs = new Map(catalog2.map((entry) => [endpoint(entry.mcp.url), entry.slug]));
  const found = {};
  for (const { id, transport_type, app_slug } of timon.mcp.listMcp()) {
    if (transport_type !== "http" || app_slug) continue;
    const transport = timon.mcp.getMcp(id)?.transport;
    const address = transport?.type === "http" ? endpoint(transport.url) : null;
    const slug = address ? slugs.get(address) : void 0;
    if (slug) found[id] = slug;
  }
  return found;
}
var connectBody = () => timon.kit.z.object({
  key: timon.kit.z.string().trim().min(8).max(4096).regex(/^[\x21-\x7E]+$/, "printable characters without spaces").optional()
}).strict();
function appSecretName(slug) {
  return `MCP_APP_${slug.toUpperCase().replace(/-/g, "_")}_KEY`;
}
function rejectAppWrite(req, res) {
  const { apiError } = timon.kit;
  const { isMissionToken, rejectIfDenied, requireAuth } = timon.identity;
  if (!requireAuth(req, res)) return true;
  if (isMissionToken(req)) {
    const reason = "Connecting an app is a gesture of the user, not of an agent.";
    res.status(403).json({ ...apiError("mission_refused", reason), reason });
    return true;
  }
  return rejectIfDenied(req, res, "mcp:manage");
}
function registerMcpAppsRoutes(router, catalog2 = appCatalog()) {
  const { apiError } = timon.kit;
  const { auditRequest, rejectOverride, requireAuth } = timon.identity;
  const { deleteMcp, getMcp, globalRefusal, upsertMcp } = timon.mcp;
  const { createSecret, deleteSecret, vaultEnabled } = timon.secrets;
  const connect = connectBody();
  router.get("/api/mcp-apps", (req, res) => {
    if (!requireAuth(req, res)) return;
    res.json({ apps: listAppViews(catalog2), vault: vaultEnabled(), same_endpoint: sameEndpoint(catalog2) });
  });
  router.post("/api/mcp-apps/:slug/connect", (req, res) => {
    if (rejectAppWrite(req, res)) return;
    const entry = appEntry(req.params.slug ?? "");
    if (!entry) {
      res.status(404).json(apiError("mcp_app_unknown", "unknown app"));
      return;
    }
    const parsed = connect.safeParse(req.body ?? {});
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => i.message);
      res.status(400).json({ ...apiError("invalid_detail", "invalid body", { detail: issues.join("; ") }), issues });
      return;
    }
    const id = appServerId(entry.slug);
    const existing = getMcp(id);
    if (existing && existing.app_slug !== entry.slug) {
      const reason = `An MCP server named ${id} already exists and was not added from Apps.`;
      res.status(409).json({ ...apiError("mcp_app_id_taken", reason, { id }), reason });
      return;
    }
    if (existing?.scope === "all") {
      const refused = globalRefusal(req, id);
      if (refused) {
        rejectOverride(req, res, "mcp.write_denied", `mcp:${id}`, refused);
        return;
      }
    }
    const auth = entry.auth;
    const key = parsed.data.key;
    if (auth.type === "key" && !key) {
      res.status(400).json(apiError("mcp_app_key_required", "this app needs a key"));
      return;
    }
    if (auth.type !== "key" && key) {
      res.status(400).json(apiError("mcp_app_takes_no_key", "no key for this app"));
      return;
    }
    if (auth.type === "key" && !vaultEnabled()) {
      const reason = "The key is kept in the secrets vault, which is switched off.";
      res.status(409).json({ ...apiError("mcp_app_vault_off", reason), reason });
      return;
    }
    let secretId = null;
    try {
      if (auth.type === "key" && key) {
        secretId = createSecret({ name: appSecretName(entry.slug), value: key, note: `Apps: ${entry.name} key (server ${id})` }).id;
      }
      upsertMcp({
        id,
        name: id,
        description: entry.tagline.en,
        transport: { type: "http", url: entry.mcp.url },
        appSlug: entry.slug,
        ...auth.type === "key" && secretId ? { headerSecrets: { [auth.header]: { secret_id: secretId, ...auth.prefix ? { prefix: auth.prefix } : {} } } } : {}
      });
    } catch (err) {
      if (secretId) {
        try {
          deleteSecret(secretId);
        } catch {
        }
      }
      res.status(500).json(apiError("mcp_app_connect_failed", err.message, { detail: err.message }));
      return;
    }
    auditRequest(req, "mcp-apps.connect", `mcp:${id} — ${entry.name} (${auth.type})`);
    const view = listAppViews().find((app) => app.slug === entry.slug);
    res.json({ app: view, next: auth.type === "oauth" ? "oauth" : null });
  });
  router.delete("/api/mcp-apps/:slug", (req, res) => {
    if (rejectAppWrite(req, res)) return;
    const entry = appEntry(req.params.slug ?? "");
    if (!entry) {
      res.status(404).json(apiError("mcp_app_unknown", "unknown app"));
      return;
    }
    const id = appServerId(entry.slug);
    const existing = getMcp(id);
    if (!existing || existing.app_slug !== entry.slug) {
      res.status(404).json(apiError("mcp_app_not_connected", "not connected"));
      return;
    }
    deleteMcp(id);
    auditRequest(req, "mcp-apps.disconnect", `mcp:${id} — ${entry.name}`);
    res.json({ ok: true });
  });
}

// src/index.ts
function apply(ctx) {
  useTimon(ctx.timon);
  registerMcpAppsRoutes(ctx.timon.http.router());
}
export {
  apply
};
