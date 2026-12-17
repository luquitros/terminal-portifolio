/*
 * Conteúdo do portfólio (PT / EN).
 * Para atualizar o site, edite só este arquivo.
 * Textos bilíngues usam { pt: "...", en: "..." }.
 */
window.PORTFOLIO = {
  person: {
    name: "Lucas Bandeira de Freitas",
    short: "Lucas Bandeira",
    host: "lucas",
    role: { pt: "Cloud & Infraestrutura de TI", en: "Cloud & IT Infrastructure" },
    location: { pt: "Imperatriz, MA – Brasil", en: "Imperatriz, MA – Brazil" },
    email: "lucasbandeirafre@gmail.com",
    github: "https://github.com/luquitros",
    linkedin: "https://www.linkedin.com/in/lucasbandeirafre",
    // Currículo em PDF: o português é o principal
    cv: {
      pt: "assets/cv/lucas-bandeira-de-freitas-cv-pt.pdf",
      en: "assets/cv/lucas-bandeira-de-freitas-cv-en.pdf",
    },
    bio: {
      pt: [
        "Trabalho com suporte e infraestrutura de TI no Armazém Cruzeiro do Sul, em Imperatriz (MA). No dia a dia atendo usuários em N1/N2, administro máquinas virtuais, acompanho o ERP WinThor na TOTVS Cloud e monitoro a rede com UniFi e pfSense.",
        "Também desenvolvo projetos de monitoramento, mensageria e análise de dados com Docker, Prometheus, Grafana e Python. Curso Análise e Desenvolvimento de Sistemas na Facimp Wyden e tenho a certificação AWS Academy Cloud Foundations.",
        "Antes da TI, trabalhei com atendimento comercial e dei aulas de informática básica.",
      ],
      en: [
        "I work in IT support and infrastructure at Armazém Cruzeiro do Sul in Imperatriz, Brazil. Day to day I handle Tier 1/2 support for internal users, administer virtual machines, keep the WinThor ERP running on TOTVS Cloud and monitor the network with UniFi and pfSense.",
        "I also build monitoring, messaging and data projects with Docker, Prometheus, Grafana and Python. I'm studying Systems Analysis and Development at Facimp Wyden and hold the AWS Academy Cloud Foundations credential.",
        "Before IT, I worked in sales and customer service and taught introductory computer classes.",
      ],
    },
  },

  experience: [
    {
      file: "2025-armazem-cruzeiro-do-sul.md",
      title: { pt: "Suporte de TI", en: "IT Support" },
      company: "Armazém Cruzeiro do Sul",
      mode: { pt: "Presencial", en: "on-site" },
      period: { pt: "Nov 2025 – Atual", en: "Nov 2025 – Present" },
      // Início do cargo atual (ano-mês): base do tempo "em TI" no neofetch e no uptime
      start: "2025-11",
      current: true,
      bullets: {
        pt: [
          "Suporte técnico N1/N2 a usuários internos: diagnóstico e resolução de incidentes de hardware, software e conectividade.",
          "Suporte ao ERP WinThor (SaaS na TOTVS Cloud): monitoramento da disponibilidade, atualização de rotinas e componentes, acompanhamento de chamados e documentação de procedimentos.",
          "Criação, configuração e administração de máquinas virtuais (VMs) para as demandas de infraestrutura e operações de TI.",
          "Monitoramento da rede com UniFi e pfSense: disponibilidade, conectividade e desempenho dos dispositivos.",
        ],
        en: [
          "Tier 1/2 support for internal users: diagnosing and resolving hardware, software and connectivity incidents.",
          "Support for the WinThor ERP (SaaS on TOTVS Cloud): availability monitoring, updates to routines and components, incident tracking and documentation of procedures.",
          "Create, configure and administer virtual machines (VMs) for IT infrastructure and operations needs.",
          "Network monitoring with UniFi and pfSense: device availability, connectivity and performance.",
        ],
      },
    },
    {
      file: "2025-star-quimica.md",
      title: { pt: "Representante Comercial", en: "Sales Representative" },
      company: "Star Química",
      period: { pt: "Jan 2025 – Jul 2025", en: "Jan 2025 – Jul 2025" },
      bullets: {
        pt: [
          "Atendimento a clientes, identificando necessidades e resolvendo solicitações.",
          "Suporte técnico básico sobre os produtos comercializados e colaboração com equipes internas.",
        ],
        en: [
          "Served customers, identifying their needs and resolving requests.",
          "Provided basic technical support on the products sold and collaborated with internal teams.",
        ],
      },
    },
    {
      file: "2019-amazon-cursos.md",
      title: { pt: "Instrutor de Informática", en: "Computer Instructor" },
      company: "Amazon Cursos",
      period: { pt: "Jun 2019 – Jul 2019", en: "Jun 2019 – Jul 2019" },
      bullets: {
        pt: [
          "Ministração de aulas de informática básica e apoio aos alunos em atividades práticas e ferramentas do computador.",
        ],
        en: [
          "Taught introductory computer classes and supported students with hands-on activities and computer tools.",
        ],
      },
    },
  ],

  skills: [
    {
      group: { pt: "Cloud e infraestrutura", en: "Cloud & infrastructure" },
      items: {
        pt: ["Fundamentos de computação em nuvem", "AWS (EC2, S3 e Lambda – introdutório)", "Virtualização (VMs)", "Infraestrutura de TI"],
        en: ["Cloud computing fundamentals", "AWS (EC2, S3 and Lambda – introductory)", "Virtualization (VMs)", "IT infrastructure"],
      },
    },
    {
      group: { pt: "Sistemas e redes", en: "Systems & networking" },
      items: {
        pt: ["Linux", "Windows", "TCP/IP", "UniFi", "pfSense", "Troubleshooting de conectividade", "Suporte N1/N2", "ERP corporativo"],
        en: ["Linux", "Windows", "TCP/IP", "UniFi", "pfSense", "Connectivity troubleshooting", "Tier 1/2 support", "Corporate ERP"],
      },
    },
    {
      group: { pt: "DevOps e monitoramento", en: "DevOps & monitoring" },
      items: {
        pt: ["Docker", "Git", "GitHub", "Prometheus", "Grafana", "Alertmanager", "Monitoramento SNMP"],
        en: ["Docker", "Git", "GitHub", "Prometheus", "Grafana", "Alertmanager", "SNMP monitoring"],
      },
    },
    {
      group: { pt: "Desenvolvimento", en: "Development" },
      items: {
        pt: ["Python", "JavaScript", "HTML", "CSS", "React", "APIs REST"],
        en: ["Python", "JavaScript", "HTML", "CSS", "React", "REST APIs"],
      },
    },
    {
      group: { pt: "Ferramentas", en: "Tools" },
      items: {
        pt: ["Visual Studio Code", "Claude Code", "Codex"],
        en: ["Visual Studio Code", "Claude Code", "Codex"],
      },
    },
  ],

  // Resumo da stack mostrado no painel lateral
  stack: ["linux", "docker", "prometheus", "grafana", "pfsense", "unifi", "aws", "python", "git"],

  projects: [
    {
      slug: "printer-monitoring",
      name: { pt: "Monitoramento de Impressoras e Infraestrutura", en: "Printer & Infrastructure Monitoring" },
      stack: "Docker, Prometheus, Grafana, Alertmanager, SNMP",
      link: "https://github.com/luquitros/printer-monitoring",
      // Fluxo do runbook: linhas que começam com letra são etapas (viram o resumo
      // para leitores de tela); as recuadas são as setas. Depois de dois espaços
      // vem uma anotação que o resumo ignora.
      flow: {
        pt: [
          "impressoras de rede",
          "  │ snmp, ping e web",
          "  ▼",
          "exporters       (snmp + blackbox)",
          "  │ métricas",
          "  ▼",
          "prometheus      (dashboards no grafana)",
          "  │ 22 regras de alerta",
          "  ▼",
          "alertmanager    (docker)",
          "  │ e-mail, teams ou telegram",
          "  ▼",
          "equipe de ti",
        ],
        en: [
          "network printers",
          "  │ snmp, ping and web",
          "  ▼",
          "exporters       (snmp + blackbox)",
          "  │ metrics",
          "  ▼",
          "prometheus      (dashboards in grafana)",
          "  │ 22 alerting rules",
          "  ▼",
          "alertmanager    (docker)",
          "  │ email, teams or telegram",
          "  ▼",
          "it team",
        ],
      },
      bullets: {
        pt: [
          "Stack em Docker que monitora impressoras de rede de qualquer fabricante via SNMP (Printer-MIB): status, toner, cilindro, papel, atolamentos e páginas impressas, com previsão de troca dos suprimentos.",
          "16 alertas de impressora cobertos por testes unitários, com notificações em português por e-mail, Microsoft Teams ou Telegram, só em horário comercial.",
          "Containers com versões fixas, sem root e somente leitura; modo demonstração com impressoras simuladas e CI que valida as configurações a cada mudança.",
        ],
        en: [
          "Docker stack that monitors network printers from any vendor via SNMP (Printer-MIB): status, toner, drum, paper, jams and page counts, with supply replacement forecasts.",
          "16 printer alerts covered by unit tests, with notifications in Portuguese by email, Microsoft Teams or Telegram, during business hours only.",
          "Pinned, non-root, read-only containers; a demo mode with simulated printers and CI that validates the configuration on every change.",
        ],
      },
    },
    {
      slug: "iot-messaging",
      name: { pt: "Sistema de Mensageria IoT", en: "IoT Messaging System" },
      stack: "Python, RabbitMQ, AMQP, Docker",
      flow: {
        pt: [
          "sensores → produtor (python)",
          "  │ amqp",
          "  ▼",
          "rabbitmq (docker)",
          "  │ amqp, mesma rede",
          "  ▼",
          "consumidor (python)",
        ],
        en: [
          "sensors → producer (python)",
          "  │ amqp",
          "  ▼",
          "rabbitmq (docker)",
          "  │ amqp, same network",
          "  ▼",
          "consumer (python)",
        ],
      },
      bullets: {
        pt: [
          "Desenvolvimento de arquitetura produtor–consumidor para envio e recebimento de dados de sensores com RabbitMQ.",
          "Configuração do broker em Docker, viabilizando a comunicação entre máquinas na mesma rede.",
        ],
        en: [
          "Built a producer–consumer architecture to send and receive sensor data with RabbitMQ.",
          "Set up the broker in Docker and enabled communication between machines on the same network.",
        ],
      },
    },
    {
      slug: "data-analytics-dashboard",
      name: { pt: "Dashboard de Análise de Dados", en: "Data Analytics Dashboard" },
      stack: "Python, FastAPI, pandas, React/Vite",
      bullets: {
        pt: [
          "Desenvolvimento de API para importação e análise de planilhas, com endpoints de indicadores, mapas e alertas.",
          "Deploy do backend e integração com interface web para consulta dos dados.",
        ],
        en: [
          "Built an API to import and analyze spreadsheets, with endpoints for indicators, maps and alerts.",
          "Deployed the backend and integrated it with a web interface for querying the data.",
        ],
      },
    },
    {
      slug: "public-health-hackathon",
      name: {
        pt: "Sistema de Análise e Visualização de Dados de Saúde Pública",
        en: "Public Health Data Analysis & Visualization System",
      },
      context: { pt: "Hackathon Saúde Imperatriz", en: "Imperatriz Health Hackathon" },
      highlight: { pt: "serviu de base para um artigo científico", en: "became the basis for a scientific paper" },
      stack: "Python, TypeScript, JavaScript, HTML, CSS, Claude Code",
      bullets: {
        pt: [
          "Desenvolvimento de solução para análise e visualização de dados de saúde pública.",
          "Contribuição em aplicação que transforma dados brutos em informações para apoiar análises e tomadas de decisão.",
          "O projeto serviu de base para um artigo científico.",
        ],
        en: [
          "Developed a solution for analyzing and visualizing public health data.",
          "Contributed to an application that turns raw data into information to support analysis and decision-making.",
          "The project became the basis for a scientific paper.",
        ],
      },
    },
    {
      slug: "letterboxd-stats",
      name: { pt: "Dashboard de Estatísticas do Letterboxd", en: "Letterboxd Stats Dashboard" },
      stack: { pt: "Python, HTML, CSS, APIs REST", en: "Python, HTML, CSS, REST APIs" },
      link: "https://github.com/luquitros/letterboxd",
      bullets: {
        pt: [
          "Dashboard de estatísticas de filmes integrado à API do TMDB, com métricas, rankings e visualização geográfica.",
        ],
        en: [
          "Movie statistics dashboard integrated with the TMDB API, featuring metrics, rankings and geographic visualization.",
        ],
      },
    },
    {
      slug: "terminal-portfolio",
      name: { pt: "Terminal Portfolio (este site)", en: "Terminal Portfolio (this site)" },
      stack: "HTML, CSS, JavaScript",
      link: "https://github.com/luquitros/terminal-portifolio",
      bullets: {
        pt: [
          "Portfólio interativo em formato de terminal, sem dependências: sistema de arquivos virtual, autocompletar, temas e versão em inglês.",
        ],
        en: [
          "Dependency-free interactive portfolio shaped like a terminal: virtual file system, tab completion, themes and a Portuguese version.",
        ],
      },
    },
  ],

  education: [
    {
      title: { pt: "Análise e Desenvolvimento de Sistemas", en: "Systems Analysis and Development" },
      school: "Facimp Wyden",
      period: "2025 – 2027",
      status: { pt: "em andamento", en: "in progress" },
    },
  ],

  certifications: [{ name: "AWS Academy Cloud Foundations", issuer: "AWS Academy" }],

  languages: [
    {
      code: "pt-BR",
      name: { pt: "Português", en: "Portuguese" },
      level: { pt: "nativo", en: "native" },
      short: { pt: "nativo", en: "native" },
    },
    {
      code: "en",
      name: { pt: "Inglês", en: "English" },
      level: { pt: "intermediário avançado (B2)", en: "upper-intermediate (B2)" },
      short: "B2",
    },
  ],

  // Histórico do site (comando "changelog"), a partir do git log do repositório
  changelog: [
    { date: "2026-05-26", pt: "primeira versão do portfólio em formato de terminal", en: "first version of the portfolio as a terminal" },
    { date: "2026-12-03", pt: "redesenho como sessão tmux; conteúdo do currículo em PT/EN; fonte IBM Plex Mono", en: "redesigned as a tmux session; résumé content in PT/EN; IBM Plex Mono font" },
    { date: "2026-12-04", pt: "currículo em PDF em português (principal) e em inglês", en: "PDF résumé in Portuguese (main) and English" },
    { date: "2026-12-15", pt: "página inicial em formato de editor; animações; projetos como arquivos .lua", en: "editor-style home page; animations; projects as .lua files" },
    { date: "2026-12-15", pt: "auditoria de UX: correções, paleta única, runbooks, transições e watchdog", en: "UX audit: fixes, single palette, runbooks, transitions and watchdog" },
    { date: "2026-12-16", pt: "comandos grep (busca no portfólio) e vaga (compara uma vaga com o portfólio)", en: "grep (search the portfolio) and job (match a job description against the portfolio) commands" },
    { date: "2026-12-16", pt: "pesquisa com usuários: formação, certificação e inglês na página inicial; atalho para recrutadores", en: "user research: education, certification and English on the home page; shortcut for recruiters" },
    { date: "2026-12-17", pt: "projeto de monitoramento de impressoras atualizado a partir do repositório", en: "printer monitoring project updated from its repository" },
  ],

  // Sequência de boot (status: ok | wait)
  boot: [
    { s: "ok", pt: "Iniciado nó imperatriz (MA, Brasil).", en: "Started imperatriz node (MA, Brazil)." },
    { s: "ok", pt: "Montado /home/lucas.", en: "Mounted /home/lucas." },
    { s: "ok", pt: "Iniciado monitoramento de rede: UniFi, pfSense.", en: "Started network monitoring: UniFi, pfSense." },
    { s: "ok", pt: "Iniciados contêineres: prometheus, grafana, alertmanager, snmp-exporter.", en: "Started containers: prometheus, grafana, alertmanager, snmp-exporter." },
    { s: "ok", pt: "Iniciado watchdog do ERP WinThor (TOTVS Cloud).", en: "Started WinThor ERP watchdog (TOTVS Cloud)." },
    { s: "ok", pt: "Alcançado cloud-foundations.target (AWS Academy).", en: "Reached target cloud-foundations.target (AWS Academy)." },
    { s: "wait", pt: "Análise e Desenvolvimento de Sistemas: conclusão prevista para 2027.", en: "Systems Analysis and Development: graduation expected in 2027." },
  ],
};
