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
    email: "lucas_bandeirafreitas@outlook.com",
    github: "https://github.com/luquitros",
    linkedin: "https://www.linkedin.com/in/lucasbandeirafre",
    cv: "assets/cv/lucas-bandeira-de-freitas-cv.pdf",
    careerStart: "2019-06-01",
    bio: {
      pt: [
        "Trabalho com suporte e infraestrutura de TI no Armazém Cruzeiro do Sul, em Imperatriz (MA). No dia a dia atendo usuários em N1/N2, administro máquinas virtuais, acompanho o ERP WinThor na TOTVS Cloud e monitoro a rede com UniFi e pfSense.",
        "Também desenvolvo projetos de monitoramento, mensageria e análise de dados com Docker, Prometheus, Grafana e Python. Curso Análise e Desenvolvimento de Sistemas na Facimp Wyden e tenho a certificação AWS Academy Cloud Foundations.",
      ],
      en: [
        "I work in IT support and infrastructure at Armazém Cruzeiro do Sul in Imperatriz, Brazil. Day to day I handle Tier 1/2 support for internal users, administer virtual machines, keep the WinThor ERP running on TOTVS Cloud and monitor the network with UniFi and pfSense.",
        "I also build monitoring, messaging and data projects with Docker, Prometheus, Grafana and Python. I'm studying Systems Analysis and Development at Facimp Wyden and hold the AWS Academy Cloud Foundations credential.",
      ],
    },
  },

  experience: [
    {
      file: "2025-armazem-cruzeiro-do-sul.md",
      title: { pt: "Suporte de TI", en: "IT Support" },
      company: "Armazém Cruzeiro do Sul",
      mode: { pt: "presencial", en: "on-site" },
      period: { pt: "nov 2025 – atual", en: "Nov 2025 – Present" },
      current: true,
      bullets: {
        pt: [
          "Presto suporte técnico N1/N2 a usuários internos, diagnosticando e resolvendo incidentes de hardware, software e conectividade.",
          "Dou suporte aos sistemas corporativos e ao ERP WinThor, acompanhando chamados e documentando procedimentos técnicos.",
          "Monitoro a disponibilidade e a operação do ERP WinThor em ambiente SaaS hospedado na infraestrutura TOTVS Cloud.",
          "Crio, configuro e administro máquinas virtuais (VMs) para atender às demandas de infraestrutura e operação de TI.",
          "Executo e acompanho atualizações de rotinas e componentes do WinThor, contribuindo para a estabilidade do sistema e a continuidade operacional.",
          "Monitoro a infraestrutura de rede com UniFi e pfSense, acompanhando disponibilidade, conectividade e desempenho dos dispositivos.",
          "Crio, edito e formato documentos e planilhas para organizar informações e apoiar rotinas administrativas e operacionais.",
        ],
        en: [
          "Provide Tier 1/Tier 2 technical support to internal users, diagnosing and resolving hardware, software and connectivity incidents.",
          "Support corporate systems and the WinThor ERP, tracking incidents and documenting technical procedures.",
          "Monitor the availability and operation of the WinThor ERP in a SaaS environment hosted on TOTVS Cloud infrastructure.",
          "Create, configure and administer virtual machines (VMs) to meet IT infrastructure and operations needs.",
          "Run and track updates to WinThor routines and components, contributing to system stability and operational continuity.",
          "Monitor network infrastructure with UniFi and pfSense, tracking device availability, connectivity and performance.",
          "Create, edit and format documents and spreadsheets to organize information and support administrative and operational routines.",
        ],
      },
    },
    {
      file: "2025-star-quimica.md",
      title: { pt: "Representante Comercial", en: "Sales Representative" },
      company: "Star Química",
      period: { pt: "jan 2025 – jul 2025", en: "Jan 2025 – Jul 2025" },
      bullets: {
        pt: [
          "Atendi clientes, identificando necessidades e resolvendo solicitações.",
          "Prestei suporte técnico básico sobre os produtos vendidos e colaborei com as equipes internas.",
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
      period: { pt: "jun 2019 – jul 2019", en: "Jun 2019 – Jul 2019" },
      bullets: {
        pt: [
          "Ministrei aulas introdutórias de informática e apoiei os alunos em atividades práticas e no uso de ferramentas do computador.",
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
        pt: ["Fundamentos de cloud computing", "AWS (EC2, S3 e Lambda – introdutório)", "Virtualização (VMs)", "Infraestrutura de TI"],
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
        pt: ["Docker", "Git", "GitHub", "Prometheus", "Grafana", "Monitoramento SNMP"],
        en: ["Docker", "Git", "GitHub", "Prometheus", "Grafana", "SNMP monitoring"],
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
      name: { pt: "Monitoramento de impressoras e infraestrutura", en: "Printer & Infrastructure Monitoring" },
      stack: "Docker, Prometheus, Grafana, SNMP",
      bullets: {
        pt: [
          "Monitorei equipamentos Brother via SNMP, coletando métricas como contagem de páginas e nível de suprimentos.",
          "Configurei serviços em contêineres integrados ao Prometheus e ao Grafana para acompanhamento operacional.",
        ],
        en: [
          "Monitored Brother devices via SNMP, collecting metrics such as page counts and supply levels.",
          "Configured containerized services integrated with Prometheus and Grafana for operational tracking.",
        ],
      },
    },
    {
      slug: "iot-messaging",
      name: { pt: "Sistema de mensageria IoT", en: "IoT Messaging System" },
      stack: "Python, RabbitMQ, AMQP, Docker",
      bullets: {
        pt: [
          "Construí uma arquitetura produtor–consumidor para enviar e receber dados de sensores com RabbitMQ.",
          "Configurei o broker em Docker e habilitei a comunicação entre máquinas na mesma rede.",
        ],
        en: [
          "Built a producer–consumer architecture to send and receive sensor data with RabbitMQ.",
          "Set up the broker in Docker and enabled communication between machines on the same network.",
        ],
      },
    },
    {
      slug: "data-analytics-dashboard",
      name: { pt: "Dashboard de análise de dados", en: "Data Analytics Dashboard" },
      stack: "Python, FastAPI, pandas, React/Vite",
      bullets: {
        pt: [
          "Construí uma API para importar e analisar planilhas, com endpoints de indicadores, mapas e alertas.",
          "Publiquei o backend e o integrei a uma interface web para consulta dos dados.",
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
        pt: "Análise e visualização de dados de saúde pública",
        en: "Public Health Data Analysis & Visualization System",
      },
      context: { pt: "Hackathon de Saúde de Imperatriz", en: "Imperatriz Health Hackathon" },
      highlight: { pt: "virou base de um artigo científico", en: "became the basis for a scientific paper" },
      stack: "Python, TypeScript, JavaScript, HTML, CSS, Claude Code",
      bullets: {
        pt: [
          "Desenvolvi uma solução para análise e visualização de dados de saúde pública.",
          "Contribuí para uma aplicação que transforma dados brutos em informação para apoiar análises e tomadas de decisão.",
          "O projeto virou base de um artigo científico.",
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
      name: { pt: "Letterboxd Stats Dashboard", en: "Letterboxd Stats Dashboard" },
      stack: "Python, HTML, CSS, REST APIs",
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
      level: { pt: "intermediário-avançado (B2)", en: "upper-intermediate (B2)" },
      short: "B2",
    },
  ],

  // Sequência de boot (status: ok | wait)
  boot: [
    { s: "ok", pt: "Iniciado nó imperatriz (MA, Brasil).", en: "Started imperatriz node (MA, Brazil)." },
    { s: "ok", pt: "Montado /home/lucas.", en: "Mounted /home/lucas." },
    { s: "ok", pt: "Iniciado monitoramento de rede: UniFi, pfSense.", en: "Started network monitoring: UniFi, pfSense." },
    { s: "ok", pt: "Iniciados contêineres: prometheus, grafana, snmp-exporter.", en: "Started containers: prometheus, grafana, snmp-exporter." },
    { s: "ok", pt: "Iniciado watchdog do ERP WinThor (TOTVS Cloud).", en: "Started WinThor ERP watchdog (TOTVS Cloud)." },
    { s: "ok", pt: "Alcançado cloud-foundations.target (AWS Academy).", en: "Reached target cloud-foundations.target (AWS Academy)." },
    { s: "wait", pt: "Análise e Desenvolvimento de Sistemas: conclusão prevista para 2027.", en: "Systems Analysis and Development: graduation expected in 2027." },
  ],
};
