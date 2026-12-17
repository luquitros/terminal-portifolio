/*
 * Terminal portfolio: motor do terminal (sem dependências).
 * O conteúdo fica em js/content.js.
 */
(() => {
  "use strict";

  const C = window.PORTFOLIO;
  const P = C.person;
  const HOME = `/home/${P.host}`;

  /* ------------------------------------------------------------------ */
  /* Ambiente                                                            */
  /* ------------------------------------------------------------------ */

  const store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(`tp:${key}`);
        return raw === null ? fallback : JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(`tp:${key}`, JSON.stringify(value));
      } catch {
        /* modo privado: segue sem salvar */
      }
    },
  };

  const media = (q) => (window.matchMedia ? window.matchMedia(q).matches : false);
  const REDUCED_MOTION = media("(prefers-reduced-motion: reduce)");
  const TOUCH = media("(pointer: coarse)");

  // Animações respeitam o sistema (prefers-reduced-motion) e o botão "pausar" da página inicial.
  const still = () => REDUCED_MOTION || document.documentElement.dataset.motion === "off";

  // View Transitions com uma classe no <html> ("vt-<tipo>"), para que cada
  // tipo tenha a sua animação em motion.css sem interferir nos outros.
  function transition(kind, update) {
    if (still() || !document.startViewTransition) {
      update();
      return null;
    }
    const root = document.documentElement;
    // A transição anterior, se houver, é interrompida: a classe dela sai já.
    root.classList.remove(...[...root.classList].filter((name) => name.startsWith("vt-")));
    root.classList.add("vt-" + kind);
    const t = document.startViewTransition(update);
    transition.current = t;
    // Transição interrompida rejeita "ready"; não é erro, a página já está certa.
    t.ready.catch(() => {});
    // Uma transição nova interrompe a anterior; só a mais recente limpa a classe.
    t.finished.finally(() => {
      if (transition.current === t) root.classList.remove("vt-" + kind);
    });
    return t;
  }

  // Troca de tema com um círculo que se abre a partir do elemento clicado.
  function morph(update, from) {
    if (still() || !document.startViewTransition) return update();
    const box = from && from.getBoundingClientRect();
    const x = box && box.width ? box.left + box.width / 2 : innerWidth / 2;
    const y = box && box.height ? box.top + box.height / 2 : innerHeight / 2;
    const root = document.documentElement.style;
    root.setProperty("--morph-x", `${x}px`);
    root.setProperty("--morph-y", `${y}px`);
    root.setProperty("--morph-r", `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
    transition("morph", update);
  }

  // carbon e paper são a dupla principal (escuro/claro) dos dois modos; os
  // outros continuam acessíveis por "tema X" no terminal e ":colorscheme X".
  const THEMES = {
    carbon: "#0c0c0c",
    paper: "#eef1ee",
    petrol: "#0b1d23",
    graphite: "#0d1117",
    phosphor: "#061208",
  };
  const CYCLE = ["carbon", "paper"];
  const nextTheme = (t) => CYCLE[(CYCLE.indexOf(t) + 1) % CYCLE.length];

  // Uma só paleta para o terminal e a página inicial. Sem escolha salva,
  // segue a preferência clara/escura do sistema.
  function initialTheme() {
    const saved = store.get("palette") || store.get("editorTheme");
    if (THEMES[saved]) return saved;
    return window.matchMedia?.("(prefers-color-scheme: light)").matches ? "paper" : "carbon";
  }
  const LANGS = ["pt", "en"];

  function detectLang() {
    const fromUrl = new URLSearchParams(location.search).get("lang");
    if (LANGS.includes(fromUrl)) return fromUrl;
    const saved = store.get("lang");
    if (LANGS.includes(saved)) return saved;
    const first = (navigator.languages && navigator.languages[0]) || navigator.language || "";
    return first.toLowerCase().startsWith("pt") ? "pt" : "en";
  }

  const savedHistory = store.get("history", []);
  const state = {
    lang: detectLang(),
    theme: initialTheme(),
    cwd: [],
    history: Array.isArray(savedHistory) ? savedHistory.slice(-100) : [],
    hIdx: null,
    draft: "",
    since: Date.now(),
    window: null,
    prefixTimer: null,
  };

  /* ------------------------------------------------------------------ */
  /* DOM                                                                 */
  /* ------------------------------------------------------------------ */

  const $ = (sel) => document.querySelector(sel);
  const screen = $("#screen");
  const output = $("#output");
  const form = $("#command-form");
  const input = $("#command-input");
  const promptLabel = $("#prompt-label");
  const sideBody = $("#side-body");
  const windowsEl = $("#windows");
  const langBtn = $("#lang-toggle");
  const themeBtn = $("#theme-toggle");
  const prefixEl = $("#prefix");
  const clockEl = $("#clock");
  const shellTitle = $("#shell-title");
  const summaryToggle = $("#summary-toggle");
  const metaTheme = $('meta[name="theme-color"]');

  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v == null || v === false) continue;
        if (k === "class") el.className = v;
        else el.setAttribute(k, v === true ? "" : v);
      }
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.append(kid instanceof Node ? kid : String(kid));
    }
    return el;
  }

  const span = (cls, ...kids) => h("span", { class: cls }, ...kids);
  const ln = (...kids) => h("div", { class: "ln" }, ...kids);
  const lnc = (cls, ...kids) => h("div", { class: `ln ${cls}` }, ...kids);
  const blank = () => h("div", { class: "ln", "aria-hidden": "true" });
  const para = (text) => h("p", { class: "ln prose" }, text);

  function cmd(command, label = command, extra = "") {
    return h(
      "button",
      { type: "button", class: `cmd ${extra}`.trim(), "data-cmd": command, title: `${T("run")}: ${command}` },
      label,
    );
  }

  function ext(href, label) {
    const isWeb = /^https?:/.test(href);
    const text = label ?? href.replace(/^mailto:/, "").replace(/^https?:\/\/(www\.)?/, "");
    return h("a", { class: "link", href, target: isWeb ? "_blank" : null, rel: isWeb ? "noopener noreferrer" : null }, text);
  }

  // Currículo: português é o principal; inglês fica como alternativa.
  const CV_NAMES = { pt: "Lucas-Bandeira-de-Freitas-Curriculo.pdf", en: "Lucas-Bandeira-de-Freitas-Resume.pdf" };
  const cvUrl = (lang = state.lang) => P.cv[lang] || P.cv.pt;
  const otherLang = () => (state.lang === "pt" ? "en" : "pt");

  function download(label, lang = state.lang) {
    return h("a", { class: "link", href: cvUrl(lang), download: CV_NAMES[lang] }, label);
  }

  function dl(rows, cls = "") {
    return h(
      "dl",
      { class: `dl ${cls}`.trim() },
      rows.filter(Boolean).map(([k, v]) => [h("dt", null, k), h("dd", null, v)]),
    );
  }

  const bullets = (items) => h("ul", { class: "bullets" }, items.map((i) => h("li", null, i)));
  const cmdRow = (list) => list.flatMap((c, i) => (i ? ["   ", cmd(c)] : [cmd(c)]));

  /* ------------------------------------------------------------------ */
  /* Idioma                                                              */
  /* ------------------------------------------------------------------ */

  const L = (v) =>
    v && typeof v === "object" && !Array.isArray(v) && ("pt" in v || "en" in v) ? v[state.lang] ?? v.pt : v;

  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  const UI = {
    pt: {
      locale: "pt-BR",
      htmlLang: "pt-BR",
      envLang: "pt_BR.UTF-8",
      title: `${P.name} | Cloud & Infraestrutura de TI`,
      input: "Digite um comando",
      shellPane: "terminal",
      sidePane: "perfil",
      lastLogin: "Último acesso",
      nav: "Seções do portfólio",
      langToggle: "Mudar o idioma para inglês",
      themeToggle: (t) => `Tema atual: ${t}. Clique para trocar`,
      run: "Executar",
      bootDone: "Iniciando o shell do portfólio...",
      skipBoot: "qualquer tecla pula",
      next: "Veja também:",
      groups: { portfolio: "Portfólio", files: "Arquivos", extras: "Extras", shell: "Terminal" },
      keys: "Atalhos",
      keyRows: [
        ["↑ ↓", "comandos anteriores"],
        ["Tab", "completar comando ou arquivo"],
        ["Ctrl+L", "limpar a tela"],
        ["Ctrl+C", "cancelar a linha"],
        ["Ctrl+B 0–6", "trocar de aba, como no tmux"],
        ["!!", "repetir o último comando"],
      ],
      helpFor: (name) => `Uso de ${name}`,
      aliases: "também:",
      notFound: (n) => `${n}: comando não encontrado`,
      didYouMean: "Você quis dizer",
      tryHelp: () => ["Digite ", cmd("help"), " para ver a lista de comandos."],
      isFileHint: (n) => `${n} é um arquivo. Para ler:`,
      isDirHint: (n) => `${n} é uma pasta. Para entrar:`,
      noSuch: (c, p) => `${c}: ${p}: arquivo ou pasta não encontrado`,
      notDir: (c, p) => `${c}: ${p}: não é uma pasta`,
      isDir: (c, p) => `${c}: ${p}: é uma pasta`,
      denied: (c, p) => `${c}: ${p}: permissão negada. Este portfólio fica em ~`,
      catUsage: () => ["uso: cat <arquivo>. Para ver os arquivos: ", cmd("ls")],
      eventNotFound: (e) => `${e}: evento não encontrado no histórico`,
      crash: "Esse comando falhou. Tente de novo ou digite help.",
      inProgress: "em andamento",
      current: "atual",
      projectsIntro: (n) => `${n} projetos. Clique no nome ou digite projetos <n> para ver os detalhes.`,
      projectMissing: (a) => `Não há projeto "${a}".`,
      seeAll: "Veja a lista:",
      code: "código:",
      prev: "anterior:",
      nextProject: "próximo:",
      education: "Formação",
      certs: "Cursos e certificações",
      languages: "Idiomas",
      copy: "copiar",
      cvLabel: "currículo",
      cvLink: "baixar PDF",
      cvOther: "versão em inglês",
      opening: "Abrindo o currículo em uma nova aba. Se ela não abrir, use os links abaixo.",
      cvMeta: "PDF de 2 páginas. Também há uma versão em inglês.",
      cvOpen: "abrir PDF",
      cvDownload: "baixar PDF",
      cvHere: "Ou leia aqui mesmo:",
      cvBinary: (f) => `${f}: documento PDF, 2 páginas`,
      copying: "Copiando...",
      copied: (v) => `✓ copiado: ${v}`,
      grepUsage: "uso: grep <termo>",
      grepNone: (t) => `grep: nenhuma ocorrência de "${t}"`,
      grepCount: (n, f) => `${n} ${n === 1 ? "linha" : "linhas"} em ${f} ${f === 1 ? "arquivo" : "arquivos"}`,
      jobIntro: "Cole a descrição de uma vaga depois do comando: eu mostro quais tecnologias pedidas aparecem no portfólio e em qual arquivo.",
      jobTry: "exemplo:",
      jobExample: "vaga Analista de infraestrutura com Linux, Docker, AWS, Zabbix e inglês",
      jobNone: "Não reconheci nenhum termo técnico nessa descrição.",
      jobGrep: "Dá para procurar um termo direto:",
      jobSummary: (n, k) => `${n} ${n === 1 ? "termo técnico reconhecido" : "termos técnicos reconhecidos"} na vaga · ${k} no portfólio`,
      jobVia: (w) => `via ${w}`,
      jobMissing: "não aparece no portfólio",
      jobNote: `✓ aparece no portfólio (clique para ver as linhas) · ausente não quer dizer que o ${P.short.split(" ")[0]} não conheça: vale perguntar.`,
      copyFail: "Não foi possível copiar. Selecione o texto e use Ctrl+C.",
      copyUsage: () => ["uso: copiar <email|linkedin|github>. Exemplo: ", cmd("copiar email")],
      openUsage: () => ["uso: abrir <github|linkedin|email|cv>. Exemplo: ", cmd("abrir github")],
      openingTarget: (t) => `Abrindo ${t}...`,
      langNow: "Idioma atual: português.",
      langSet: "Idioma alterado para português.",
      langUsage: "uso: idioma <pt|en>",
      themeNow: (t) => `Tema atual: ${t}. Escolha outro:`,
      themeSet: (t) => `Tema alterado para ${t}.`,
      themeUsage: (t) => `Tema "${t}" não existe. Opções:`,
      historyEmpty: "O histórico está vazio.",
      historyCleared: "Histórico apagado.",
      whoami: () => ["(o dono desta máquina é o Lucas: ", cmd("sobre"), ")"],
      sudo1: "[sudo] senha para guest:",
      sudo2: "guest não está no arquivo sudoers.",
      sudo3: () => ["Quem tem acesso root aqui é o Lucas: ", cmd("contato")],
      exit: () => ["Não há para onde sair. Antes de ir, leve o currículo: ", cmd("curriculo")],
      rm: "rm: operação não permitida. Esta máquina é monitorada por Prometheus e Grafana.",
      ping: () => ["Para receber resposta, mande um e-mail ou chame no LinkedIn: ", cmd("contato")],
      reposLoading: "Consultando api.github.com...",
      reposError: (e) => `Não foi possível falar com o GitHub agora (${e}).`,
      reposFallback: "Veja direto em",
      reposEmpty: "Nenhum repositório público encontrado.",
      reposIntro: (n) => `${plural(n, "repositório público", "repositórios públicos")}, do mais recente ao mais antigo:`,
      updated: (d) => `atualizado em ${d}`,
      traceTitle: "traceroute para cloud-infra, 30 saltos no máximo",
      here: "você está aqui",
      nextHop: "próximo salto: Cloud & Infraestrutura de TI",
      career: (y, m) => `${[y ? plural(y, "ano", "anos") : "", m || !y ? plural(m, "mês", "meses") : ""].filter(Boolean).join(" e ")} em TI`,
      since: (d) => `desde ${d}`,
      side: {
        focus: "foco",
        now: "atual",
        base: "base",
        study: "estudo",
        cert: "cert",
        langs: "idiomas",
        stack: "stack",
        links: "links",
        cv: "currículo (PDF)",
      },
      readme: () => [
        para(`Este terminal é o portfólio de ${P.name}.`),
        blank(),
        ln("Comece por: ", ...cmdRow(["sobre", "experiencia", "projetos", "curriculo"])),
        ln("Lista completa de comandos: ", cmd("help")),
        ln("In English: ", cmd("lang en")),
      ],
    },
    en: {
      locale: "en-US",
      htmlLang: "en",
      envLang: "en_US.UTF-8",
      title: `${P.name} | Cloud & IT Infrastructure`,
      input: "Type a command",
      shellPane: "terminal",
      sidePane: "summary",
      lastLogin: "Last login",
      nav: "Portfolio sections",
      langToggle: "Switch language to Portuguese",
      themeToggle: (t) => `Current theme: ${t}. Click to change`,
      run: "Run",
      bootDone: "Starting portfolio shell...",
      skipBoot: "press any key to skip",
      next: "See also:",
      groups: { portfolio: "Portfolio", files: "Files", extras: "Extras", shell: "Terminal" },
      keys: "Shortcuts",
      keyRows: [
        ["↑ ↓", "previous commands"],
        ["Tab", "complete a command or file"],
        ["Ctrl+L", "clear the screen"],
        ["Ctrl+C", "cancel the line"],
        ["Ctrl+B 0–6", "switch tabs, like tmux"],
        ["!!", "repeat the last command"],
      ],
      helpFor: (name) => `Usage of ${name}`,
      aliases: "also:",
      notFound: (n) => `${n}: command not found`,
      didYouMean: "Did you mean",
      tryHelp: () => ["Type ", cmd("help"), " for the list of commands."],
      isFileHint: (n) => `${n} is a file. To read it:`,
      isDirHint: (n) => `${n} is a folder. To open it:`,
      noSuch: (c, p) => `${c}: ${p}: no such file or folder`,
      notDir: (c, p) => `${c}: ${p}: not a folder`,
      isDir: (c, p) => `${c}: ${p}: is a folder`,
      denied: (c, p) => `${c}: ${p}: permission denied. This portfolio lives in ~`,
      catUsage: () => ["usage: cat <file>. To see the files: ", cmd("ls")],
      eventNotFound: (e) => `${e}: event not found in history`,
      crash: "That command failed. Try again or type help.",
      inProgress: "in progress",
      current: "current",
      projectsIntro: (n) => `${n} projects. Click a name or type projects <n> for details.`,
      projectMissing: (a) => `There is no project "${a}".`,
      seeAll: "See the list:",
      code: "code:",
      prev: "previous:",
      nextProject: "next:",
      education: "Education",
      certs: "Courses & certifications",
      languages: "Languages",
      copy: "copy",
      cvLabel: "resume",
      cvLink: "download PDF",
      cvOther: "Portuguese version",
      opening: "Opening the resume in a new tab. If it doesn't open, use the links below.",
      cvMeta: "2-page PDF. A Portuguese version is also available.",
      cvOpen: "open PDF",
      cvDownload: "download PDF",
      cvHere: "Or read it right here:",
      cvBinary: (f) => `${f}: PDF document, 2 pages`,
      copying: "Copying...",
      copied: (v) => `✓ copied: ${v}`,
      grepUsage: "usage: grep <term>",
      grepNone: (t) => `grep: no matches for "${t}"`,
      grepCount: (n, f) => `${n} ${n === 1 ? "line" : "lines"} in ${f} ${f === 1 ? "file" : "files"}`,
      jobIntro: "Paste a job description after the command: I'll show which of the requested technologies appear in the portfolio, and in which file.",
      jobTry: "example:",
      jobExample: "job Infrastructure analyst with Linux, Docker, AWS, Zabbix and English",
      jobNone: "I didn't recognize any technical terms in that description.",
      jobGrep: "You can search for a term directly:",
      jobSummary: (n, k) => `${n} technical ${n === 1 ? "term" : "terms"} recognized in the job · ${k} in the portfolio`,
      jobVia: (w) => `via ${w}`,
      jobMissing: "not in the portfolio",
      jobNote: `✓ appears in the portfolio (click to see the lines) · missing doesn't mean ${P.short.split(" ")[0]} doesn't know it: worth asking.`,
      copyFail: "Couldn't copy. Select the text and press Ctrl+C.",
      copyUsage: () => ["usage: copy <email|linkedin|github>. Example: ", cmd("copy email")],
      openUsage: () => ["usage: open <github|linkedin|email|cv>. Example: ", cmd("open github")],
      openingTarget: (t) => `Opening ${t}...`,
      langNow: "Current language: English.",
      langSet: "Language set to English.",
      langUsage: "usage: lang <pt|en>",
      themeNow: (t) => `Current theme: ${t}. Pick another:`,
      themeSet: (t) => `Theme set to ${t}.`,
      themeUsage: (t) => `There is no "${t}" theme. Options:`,
      historyEmpty: "History is empty.",
      historyCleared: "History cleared.",
      whoami: () => ["(this machine belongs to Lucas: ", cmd("about"), ")"],
      sudo1: "[sudo] password for guest:",
      sudo2: "guest is not in the sudoers file.",
      sudo3: () => ["Lucas is the one with root here: ", cmd("contact")],
      exit: () => ["There's nowhere to exit to. Before you go, grab the resume: ", cmd("resume")],
      rm: "rm: operation not permitted. This machine is monitored by Prometheus and Grafana.",
      ping: () => ["For a reply, send an email or a LinkedIn message: ", cmd("contact")],
      reposLoading: "Querying api.github.com...",
      reposError: (e) => `Couldn't reach GitHub right now (${e}).`,
      reposFallback: "See them at",
      reposEmpty: "No public repositories found.",
      reposIntro: (n) => `${plural(n, "public repository", "public repositories")}, most recent first:`,
      updated: (d) => `updated ${d}`,
      traceTitle: "traceroute to cloud-infra, 30 hops max",
      here: "you are here",
      nextHop: "next hop: Cloud & IT Infrastructure",
      career: (y, m) => `${[y ? plural(y, "year", "years") : "", m || !y ? plural(m, "month", "months") : ""].filter(Boolean).join(", ")} in IT`,
      since: (d) => `since ${d}`,
      side: {
        focus: "focus",
        now: "now",
        base: "based",
        study: "study",
        cert: "cert",
        langs: "langs",
        stack: "stack",
        links: "links",
        cv: "resume (PDF)",
      },
      readme: () => [
        para(`This terminal is ${P.name}'s portfolio.`),
        blank(),
        ln("Start with: ", ...cmdRow(["about", "experience", "projects", "resume"])),
        ln("Full list of commands: ", cmd("help")),
        ln("Em português: ", cmd("lang pt")),
      ],
    },
  };

  function T(key, ...args) {
    const v = UI[state.lang][key] ?? UI.pt[key];
    return typeof v === "function" ? v(...args) : v;
  }

  /* ------------------------------------------------------------------ */
  /* Arte ASCII                                                          */
  /* ------------------------------------------------------------------ */

  // Monograma "LF", o mesmo da página inicial, em retângulos (x, y, largura,
  // altura em % da caixa).
  const MONOGRAM = [
    [0, 0, 22, 100],
    [22, 78, 28, 22],
    [50, 0, 20, 100],
    [70, 0, 30, 20],
    [70, 40, 25, 20],
  ];

  const RACK = [
    "┌──────────────────┐",
    "│ ━━━━ ━━━━    • • │",
    "├──────────────────┤",
    "│ ━━━━ ━━━━    • • │",
    "├──────────────────┤",
    "│ ▒▒▒▒▒▒▒▒▒    • • │",
    "├──────────────────┤",
    "│ ━━━━ ━━━━    • • │",
    "├──────────────────┤",
    "│ ━━━━ ━━━━    • • │",
    "└──────────────────┘",
  ];

  // Agrupa caracteres consecutivos da mesma classe em <span>s.
  function paint(lines, classify) {
    return lines.map((row, r) => {
      const parts = [];
      let cls = null;
      let buf = "";
      [...row].forEach((ch, c) => {
        const k = classify(ch, r, c);
        if (k !== cls && buf) {
          parts.push(cls ? span(cls, buf) : buf);
          buf = "";
        }
        cls = k;
        buf += ch;
      });
      if (buf) parts.push(cls ? span(cls, buf) : buf);
      return [...parts, "\n"];
    });
  }

  // Desenha o monograma como SVG, com a sombra em bloco como uma camada
  // deslocada; cada barra sobe em sequência, da esquerda para a direita.
  function bannerNode() {
    const NS = "http://www.w3.org/2000/svg";
    const W = 66;
    const H = 60;
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "banner");
    svg.setAttribute("viewBox", `0 0 ${W + 5} ${H + 5}`);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", P.name);
    svg.setAttribute("shape-rendering", "crispEdges");
    // A animação de subida só acontece na primeira vez da sessão.
    if (bannerNode.shown) svg.classList.add("settled");
    bannerNode.shown = true;
    for (const [cls, d] of [["shade", 5], ["fill", 0]]) {
      const g = document.createElementNS(NS, "g");
      g.setAttribute("class", cls);
      for (const [x, y, w, hgt] of MONOGRAM) {
        const rect = document.createElementNS(NS, "rect");
        rect.setAttribute("x", (x * W) / 100 + d);
        rect.setAttribute("y", (y * H) / 100 + d);
        rect.setAttribute("width", (w * W) / 100);
        rect.setAttribute("height", (hgt * H) / 100);
        if (cls === "fill") rect.style.setProperty("--d", `${Math.round(x * 5 + y * 2)}ms`);
        g.append(rect);
      }
      svg.append(g);
    }
    return svg;
  }

  function rackNode() {
    let led = 0;
    const rack = h(
      "pre",
      { class: "rack", "aria-hidden": "true" },
      paint(RACK, (ch) => {
        // Um LED de atividade; os outros ficam acesos, sem piscar.
        if (ch === "•") return led++ === 1 ? "led-act" : "led-ok";
        if (ch === "━") return "bay";
        if (ch === "▒") return "vent";
        return ch === " " ? null : "edge";
      }),
    );
    return rack;
  }

  /* ------------------------------------------------------------------ */
  /* Seções do portfólio                                                 */
  /* ------------------------------------------------------------------ */

  const n = (id) => nameOf(byId[id]);
  const currentJob = () => C.experience.find((e) => e.current) || C.experience[0];

  function renderAbout() {
    return [
      lnc("em", P.name),
      lnc("acc", L(P.role)),
      lnc("dim", L(P.location)),
      blank(),
      L(P.bio).flatMap((p, i) => (i ? [blank(), para(p)] : [para(p)])),
      blank(),
      ln(span("dim", T("next")), " ", cmdRow([n("experience"), n("projects"), n("resume")])),
    ];
  }

  function jobNode(e) {
    return h(
      "div",
      { class: "job" },
      h("div", { class: `job__when ${e.current ? "acc" : "dim"}` }, L(e.period)),
      h(
        "div",
        { class: "job__what" },
        lnc("em", L(e.title)),
        lnc("dim", e.mode ? `${e.company}, ${L(e.mode)}` : e.company),
        bullets(L(e.bullets)),
      ),
    );
  }

  function renderExperience() {
    return [
      h("div", { class: "timeline" }, C.experience.map(jobNode)),
      blank(),
      ln(span("dim", T("next")), " ", cmdRow([n("skills"), n("projects"), n("education")])),
    ];
  }

  function renderSkills() {
    return [dl(C.skills.map((g) => [L(g.group), L(g.items).join(", ")]), "dl--skills")];
  }

  function findProject(arg) {
    const a = String(arg).toLowerCase().replace(/\.md$/, "");
    if (/^\d+$/.test(a)) return Number(a) >= 1 && Number(a) <= C.projects.length ? Number(a) - 1 : -1;
    return C.projects.findIndex((p) => p.slug === a || p.slug.startsWith(a));
  }

  function renderProjects() {
    const name = n("projects");
    return [
      lnc("dim", T("projectsIntro", C.projects.length)),
      blank(),
      h(
        "div",
        { class: "projects" },
        C.projects.map((p, i) =>
          h(
            "div",
            { class: "project" },
            ln(span("dim idx", `[${i + 1}]`), cmd(`${name} ${i + 1}`, L(p.name), "cmd--strong")),
            p.highlight ? lnc("acc indent", `↳ ${L(p.highlight)}`) : null,
            lnc("dim indent", L(p.stack)),
            h("p", { class: "ln indent prose" }, L(p.bullets)[0]),
          ),
        ),
      ),
    ];
  }

  function renderProject(i) {
    const p = C.projects[i];
    const name = n("projects");
    const nav = [];
    if (i > 0) nav.push(span("dim", T("prev")), " ", cmd(`${name} ${i}`), "   ");
    if (i < C.projects.length - 1) nav.push(span("dim", T("nextProject")), " ", cmd(`${name} ${i + 2}`), "   ");
    nav.push(cmd(name, `${name}`));
    return [
      lnc("em", L(p.name)),
      p.context ? lnc("acc", L(p.context)) : null,
      lnc("dim", L(p.stack)),
      blank(),
      bullets(L(p.bullets)),
      // Runbook: o mesmo diagrama de fluxo do arquivo .lua da página inicial
      p.flow ? [blank(), L(p.flow).map((step) => lnc(/^\s/.test(step) ? "dim flow-ln" : "flow-ln", step))] : null,
      p.link ? [blank(), ln(span("dim", T("code")), " ", ext(p.link))] : null,
      blank(),
      ln(nav),
    ];
  }

  function renderEducation() {
    return [
      lnc("h", T("education")),
      C.education.map((e) =>
        h(
          "div",
          { class: "job" },
          h("div", { class: "job__when dim" }, e.period),
          h(
            "div",
            { class: "job__what" },
            ln(span("em", L(e.title)), e.status ? [" ", span("acc", `(${L(e.status)})`)] : null),
            lnc("dim", e.school),
          ),
        ),
      ),
      blank(),
      lnc("h", T("certs")),
      C.certifications.map((c) => ln(span("em", c.name))),
      blank(),
      lnc("h", T("languages")),
      dl(C.languages.map((l) => [L(l.name), L(l.level)]), "dl--tight"),
    ];
  }

  function renderContact() {
    return [
      dl([
        ["e-mail", [ext(`mailto:${P.email}`, P.email), "  ", cmd(`${n("copy")} email`, `[${T("copy")}]`, "cmd--quiet")]],
        ["linkedin", ext(P.linkedin)],
        ["github", ext(P.github)],
        [T("cvLabel"), [download(T("cvLink")), span("dim", "  ·  "), download(T("cvOther"), otherLang())]],
      ]),
    ];
  }

  function renderResume(args, ctx) {
    const lines = [];
    if (ctx.gesture) {
      window.open(cvUrl(), "_blank", "noopener");
      lines.push(lnc("ok", T("opening")));
    }
    lines.push(
      lnc("dim", T("cvMeta")),
      ln(ext(cvUrl(), T("cvOpen")), "   ", download(T("cvDownload"))),
      ln(span("dim", `${T("cvOther")}:`), " ", ext(cvUrl(otherLang()), T("cvOpen")), "   ", download(T("cvDownload"), otherLang())),
      blank(),
      ln(span("dim", T("cvHere")), " ", cmdRow([n("about"), n("experience"), n("projects")])),
    );
    return lines;
  }

  /* ------------------------------------------------------------------ */
  /* Sistema de arquivos virtual                                         */
  /* ------------------------------------------------------------------ */

  const dir = (children) => ({ type: "dir", children });
  const file = (render) => ({ type: "file", render });

  const FS = dir({
    "README.md": file(() => T("readme")),
    "about.txt": file(renderAbout),
    "contact.txt": file(renderContact),
    "education.txt": file(renderEducation),
    "skills.txt": file(renderSkills),
    "curriculo.pdf": file(() => [
      ln(T("cvBinary", "curriculo.pdf")),
      ln(span("dim", "→"), " ", cmd(n("resume")), "   ", download(T("cvDownload"), "pt")),
    ]),
    "resume.pdf": file(() => [
      ln(T("cvBinary", "resume.pdf")),
      ln(span("dim", "→"), " ", cmd(n("resume")), "   ", download(T("cvDownload"), "en")),
    ]),
    experience: dir(Object.fromEntries(C.experience.map((e) => [e.file, file(() => [jobNode(e)])]))),
    projects: dir(Object.fromEntries(C.projects.map((p, i) => [`${p.slug}.md`, file(() => renderProject(i))]))),
  });

  const cwdLabel = (segs = state.cwd) => (segs.length ? `~/${segs.join("/")}` : "~");
  const absLabel = (segs) => `~/${segs.join("/")}`;

  function nodeAt(segs) {
    let node = FS;
    for (const s of segs) {
      if (node.type !== "dir" || !Object.hasOwn(node.children, s)) return null;
      node = node.children[s];
    }
    return node;
  }

  // Devolve { node, path } | { denied: true } | null
  function resolve(p) {
    let segs;
    if (p === "~" || p.startsWith("~/")) segs = p.slice(1).split("/");
    else if (p.startsWith("/")) {
      const abs = p.split("/").filter(Boolean);
      if (abs[0] === "home" && abs[1] === P.host) segs = abs.slice(2);
      else if (abs.length <= 1) return { denied: true };
      else return null;
    } else segs = [...state.cwd, ...p.split("/")];

    const out = [];
    for (const s of segs) {
      if (!s || s === ".") continue;
      if (s === "..") {
        if (!out.length) return { denied: true };
        out.pop();
      } else out.push(s);
    }
    const node = nodeAt(out);
    return node ? { node, path: out } : null;
  }

  function fsError(command, p, r) {
    if (r && r.denied) return lnc("err", T("denied", command, p));
    return lnc("err", T("noSuch", command, p));
  }

  function entryButton(name, node, segs) {
    const abs = absLabel([...segs, name]);
    return node.type === "dir"
      ? cmd(`cd ${abs} && ls`, `${name}/`, "cmd--dir")
      : cmd(`cat ${abs}`, name, "cmd--file");
  }

  function completePath(partial, { dirsOnly = false } = {}) {
    const slash = partial.lastIndexOf("/");
    const dirPart = slash >= 0 ? partial.slice(0, slash + 1) : "";
    const base = slash >= 0 ? partial.slice(slash + 1) : partial;
    const r = dirPart ? resolve(dirPart) : { node: nodeAt(state.cwd), path: state.cwd };
    if (!r || r.denied || r.node.type !== "dir") return [];
    return Object.entries(r.node.children)
      .filter(([name, node]) => name.startsWith(base) && (!dirsOnly || node.type === "dir"))
      .map(([name, node]) => dirPart + name + (node.type === "dir" ? "/" : ""));
  }

  function treeLines(node, prefix, segs) {
    const entries = Object.entries(node.children);
    return entries.flatMap(([name, child], i) => {
      const last = i === entries.length - 1;
      const row = ln(span("dim", prefix + (last ? "└── " : "├── ")), entryButton(name, child, segs));
      return child.type === "dir"
        ? [row, ...treeLines(child, prefix + (last ? "    " : "│   "), [...segs, name])]
        : [row];
    });
  }

  /* ------------------------------------------------------------------ */
  /* GitHub e extras                                                     */
  /* ------------------------------------------------------------------ */

  async function fetchRepos() {
    const key = "tp:repos";
    try {
      const cached = JSON.parse(sessionStorage.getItem(key));
      if (Array.isArray(cached)) return cached;
    } catch {
      /* sem cache */
    }
    const user = P.github.replace(/\/+$/, "").split("/").pop();
    const res = await fetch(`https://api.github.com/users/${user}/repos?sort=pushed&per_page=30`, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const repos = (await res.json())
      .filter((r) => !r.fork && !r.archived)
      .slice(0, 8)
      .map((r) => ({ name: r.name, url: r.html_url, desc: r.description, lang: r.language, pushed: r.pushed_at }));
    try {
      sessionStorage.setItem(key, JSON.stringify(repos));
    } catch {
      /* ignora */
    }
    return repos;
  }

  function renderRepos() {
    // Spinner em braille enquanto a API do GitHub responde.
    const spin = span("acc", "⠋");
    const frames = "⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏";
    let frame = 0;
    const spinner = still() ? 0 : setInterval(() => (spin.textContent = frames[++frame % frames.length]), 80);
    const box = h("div", { class: "async" }, ln(spin, " ", span("dim", T("reposLoading"))));
    const fmt = (d) => new Date(d).toLocaleDateString(T("locale"), { day: "2-digit", month: "short", year: "numeric" });
    fetchRepos()
      .then((repos) => {
        if (!repos.length) {
          box.replaceChildren(lnc("dim", T("reposEmpty")), ln(span("dim", T("reposFallback")), " ", ext(P.github)));
          return;
        }
        box.replaceChildren(
          lnc("dim", T("reposIntro", repos.length)),
          blank(),
          ...repos.map((r) =>
            h(
              "div",
              { class: "repo" },
              ln(ext(r.url, r.name), r.lang ? ["  ", span("acc", r.lang)] : null),
              r.desc ? h("p", { class: "ln indent prose" }, r.desc) : null,
              lnc("dim indent", T("updated", fmt(r.pushed))),
            ),
          ),
        );
      })
      .catch((err) => {
        box.replaceChildren(
          lnc("err", T("reposError", err.message || "offline")),
          ln(span("dim", T("reposFallback")), " ", ext(P.github)),
        );
      })
      .finally(() => {
        clearInterval(spinner);
        keepPromptInView();
      });
    return [box];
  }

  function slugHost(s) {
    return s
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function renderTraceroute() {
    // Do emprego mais antigo ao atual; a faculdade (2025) entra antes do emprego atual.
    const jobs = [...C.experience].reverse();
    const hops = jobs.map((e) => ({
      host: slugHost(e.company),
      when: L(e.period).split(" – ")[0],
      what: L(e.title),
      here: e.current,
    }));
    const edu = C.education[0];
    if (edu) {
      const at = Math.max(0, hops.findIndex((x) => x.here));
      hops.splice(at, 0, { host: `${slugHost(edu.school)}.edu`, when: edu.period.split(" – ")[0], what: L(edu.title) });
    }
    const w = Math.max(...hops.map((x) => x.host.length)) + 2;
    return [
      lnc("dim", T("traceTitle")),
      hops.map((x, i) =>
        ln(
          span("dim", String(i + 1).padStart(2)),
          "  ",
          span(x.here ? "acc" : "", x.host.padEnd(w)),
          span("dim", x.when.padEnd(10)),
          x.what,
          x.here ? ["  ", span("acc", `← ${T("here")}`)] : null,
        ),
      ),
      ln(span("dim", String(hops.length + 1).padStart(2)), "  ", span("dim", "* * *".padEnd(w + 10)), span("acc", T("nextHop"))),
    ];
  }

  // Tempo no cargo atual de TI, contado a partir de experience[].start.
  function careerSpan() {
    const [y0, m0] = currentJob().start.split("-").map(Number);
    const now = new Date();
    const months = (now.getFullYear() - y0) * 12 + (now.getMonth() + 1 - m0);
    return T("career", Math.floor(months / 12), months % 12);
  }

  function renderNeofetch() {
    const job = currentJob();
    const edu = C.education[0];
    const packages = C.skills.reduce((sum, g) => sum + L(g.items).length, 0);
    const title = `guest@${P.host}`;
    const info = h(
      "div",
      { class: "neofetch__info" },
      ln(span("ok", "guest"), "@", span("link-c", P.host)),
      lnc("dim", "─".repeat(title.length)),
      dl(
        [
          ["os", L(P.role)],
          ["host", L(P.location)],
          ["uptime", `${careerSpan()} (${T("since", L(job.period).split(" – ")[0])})`],
          ["shell", `${L(job.title)} @ ${job.company}`],
          edu ? ["kernel", `${L(edu.title)} @ ${edu.school} (${edu.period})`] : null,
          ["packages", `${packages} (skills)`],
          ["cert", C.certifications.map((c) => c.name).join(", ")],
          ["locale", C.languages.map((l) => `${l.code} (${L(l.short)})`).join(", ")],
          ["theme", state.theme],
          ["watchdog", L({ pt: "ativo (o olho da página inicial)", en: "active (the eye on the home page)" })],
          ["terminal", "tmux-web (html, css, js)"],
        ],
        "dl--neofetch",
      ),
      h(
        "div",
        { class: "swatches", "aria-hidden": "true" },
        ["bg", "line", "dim", "fg", "acc", "ok", "link", "err"].map((c) => h("span", { class: `sw sw--${c}` })),
      ),
    );
    return [h("div", { class: "neofetch" }, rackNode(), info)];
  }

  /* ------------------------------------------------------------------ */
  /* Busca (grep) e triagem de vaga                                      */
  /* ------------------------------------------------------------------ */

  // Texto de cada arquivo do sistema virtual, linha por linha, como o cat mostra.
  // Linhas de navegação (só botões de comando) ficam de fora.
  function textLines(nodes) {
    const out = [];
    const flat = (el) => {
      const copy = el.cloneNode(true);
      copy.querySelectorAll(".cmd--quiet").forEach((b) => b.remove());
      return copy.textContent.replace(/\s+/g, " ").trim();
    };
    const walk = (node) => {
      if (node == null || node === false) return;
      if (Array.isArray(node)) return node.forEach(walk);
      if (typeof node === "string") {
        if (node.trim()) out.push(node.trim());
        return;
      }
      if (!(node instanceof Element)) return;
      if (node.matches("dl")) {
        node.querySelectorAll(":scope > dt").forEach((dt) => out.push(`${flat(dt)}: ${flat(dt.nextElementSibling)}`));
        return;
      }
      if (node.matches(".ln, li, p") || !node.firstElementChild) {
        if (node.querySelector(".cmd")) return;
        const text = flat(node);
        if (text) out.push(text);
        return;
      }
      [...node.children].forEach(walk);
    };
    walk(nodes);
    return out;
  }

  // [{ path: ["projects", "x.md"], lines: [...] }] no idioma atual (PDFs ficam de fora).
  function corpus() {
    if (corpus.lang === state.lang) return corpus.files;
    const files = [];
    const visit = (node, segs) => {
      for (const [name, child] of Object.entries(node.children)) {
        if (child.type === "dir") visit(child, [...segs, name]);
        else if (!name.endsWith(".pdf")) files.push({ path: [...segs, name], lines: textLines(child.render()) });
      }
    };
    visit(FS, []);
    corpus.lang = state.lang;
    corpus.files = files;
    return files;
  }

  // Trechos de "text" que casam com "needle", sem diferenciar maiúsculas e acentos.
  function matchRanges(text, needle) {
    let flat = "";
    const at = [];
    [...text].forEach((ch, i) => {
      for (const c of norm(ch)) {
        flat += c;
        at.push(i);
      }
    });
    const chars = [...text];
    const target = norm(needle);
    const ranges = [];
    for (let i = flat.indexOf(target); target && i >= 0; i = flat.indexOf(target, i + target.length)) {
      ranges.push([at[i], at[i + target.length - 1] + 1]);
    }
    return { chars, ranges };
  }

  function highlight(text, needle) {
    const { chars, ranges } = matchRanges(text, needle);
    const out = [];
    let last = 0;
    for (const [a, b] of ranges) {
      out.push(chars.slice(last, a).join(""), h("mark", { class: "hit" }, chars.slice(a, b).join("")));
      last = b;
    }
    out.push(chars.slice(last).join(""));
    return out;
  }

  function grepLines(needle) {
    return corpus()
      .map((f) => ({ ...f, hits: f.lines.map((text, i) => [i + 1, text]).filter(([, text]) => matchRanges(text, needle).ranges.length) }))
      .filter((f) => f.hits.length);
  }

  function renderGrep(args) {
    const needle = args.filter((a) => !/^-/.test(a)).join(" ").trim();
    if (!needle) return [lnc("err", T("grepUsage")), ln(cmdRow(["grep docker", "grep snmp", "grep python"]))];
    const files = grepLines(needle);
    if (!files.length) return [lnc("dim", T("grepNone", needle))];
    const total = files.reduce((sum, f) => sum + f.hits.length, 0);
    return [
      files.map((f, i) => [
        i ? blank() : null,
        ln(cmd(`cat ${absLabel(f.path)}`, absLabel(f.path), "cmd--file")),
        f.hits.map(([n, text]) => h("div", { class: "ln grep-hit" }, span("dim", String(n).padStart(3) + "  "), highlight(text, needle))),
      ]),
      blank(),
      lnc("dim", T("grepCount", total, files.length)),
    ];
  }

  // Tecnologias e práticas comuns em vagas de infra, suporte e desenvolvimento.
  // [rótulo, termos procurados na vaga, termos que contam como evidência no
  // portfólio (por padrão, os mesmos)]. Tudo em minúsculas e sem acento.
  const TERMS = [
    ["Linux", ["linux", "ubuntu", "debian", "centos", "red hat", "rhel"]],
    ["Windows", ["windows"]],
    ["Windows Server", ["windows server"]],
    ["Active Directory", ["active directory", "ldap"]],
    ["Microsoft 365", ["microsoft 365", "office 365", "o365", "m365"]],
    ["Docker", ["docker", "container", "containers", "conteiner", "conteineres", "containerized", "containerizacao"]],
    ["Kubernetes", ["kubernetes", "k8s"]],
    ["AWS", ["aws", "amazon web services", "ec2", "s3"]],
    ["Azure", ["azure"]],
    ["Google Cloud", ["gcp", "google cloud"]],
    ["Cloud", ["cloud", "nuvem", "computacao em nuvem"]],
    [{ pt: "Virtualização", en: "Virtualization" }, ["virtualizacao", "virtualization", "maquinas virtuais", "maquina virtual", "virtual machines", "virtual machine", "vm", "vms"]],
    ["VMware", ["vmware", "vsphere", "esxi"]],
    ["Hyper-V", ["hyper-v", "hyperv"]],
    ["Proxmox", ["proxmox"]],
    [{ pt: "Redes", en: "Networking" }, ["redes", "rede de computadores", "infraestrutura de rede", "networking", "network infrastructure", "computer networks"], ["redes", "rede", "network", "networking"]],
    ["TCP/IP", ["tcp/ip", "tcp"]],
    ["DNS", ["dns"]],
    ["DHCP", ["dhcp"]],
    ["VPN", ["vpn", "vpns"]],
    ["VLAN", ["vlan", "vlans"]],
    ["Firewall", ["firewall", "firewalls"], ["firewall", "firewalls", "pfsense"]],
    ["pfSense", ["pfsense"]],
    ["UniFi", ["unifi", "ubiquiti"]],
    ["MikroTik", ["mikrotik"]],
    ["Cisco", ["cisco", "ccna"]],
    ["SNMP", ["snmp"]],
    [{ pt: "Monitoramento", en: "Monitoring" }, ["monitoramento", "monitoring", "observabilidade", "observability"]],
    ["Prometheus", ["prometheus"]],
    ["Grafana", ["grafana"]],
    ["Alertmanager", ["alertmanager"]],
    ["Zabbix", ["zabbix"]],
    ["Nagios", ["nagios"]],
    ["Git", ["git"]],
    ["GitHub", ["github"]],
    ["GitLab", ["gitlab"]],
    ["CI/CD", ["ci/cd", "integracao continua", "entrega continua", "continuous integration", "continuous delivery", "github actions"]],
    ["Jenkins", ["jenkins"]],
    ["Terraform", ["terraform"]],
    ["Ansible", ["ansible"]],
    ["IaC", ["iac", "infraestrutura como codigo", "infrastructure as code"]],
    ["Python", ["python"]],
    ["JavaScript", ["javascript"]],
    ["TypeScript", ["typescript"]],
    ["Node.js", ["node.js", "nodejs"]],
    ["Bash", ["bash", "shell script", "shell scripting", "shellscript"]],
    ["PowerShell", ["powershell"]],
    ["SQL", ["sql", "banco de dados", "bancos de dados", "database", "databases"]],
    ["PostgreSQL", ["postgresql", "postgres"]],
    ["MySQL", ["mysql", "mariadb"]],
    ["React", ["react", "reactjs"]],
    ["HTML/CSS", ["html", "css"]],
    ["APIs REST", ["api", "apis", "restful", "rest api", "api rest", "apis rest"]],
    ["FastAPI", ["fastapi"]],
    ["pandas", ["pandas"]],
    ["RabbitMQ", ["rabbitmq"]],
    ["Kafka", ["kafka"]],
    ["Mensageria", ["mensageria", "messaging", "amqp", "mqtt", "message broker"]],
    ["IoT", ["iot", "internet das coisas", "internet of things"]],
    ["ERP", ["erp", "totvs", "winthor", "protheus"]],
    ["SAP", ["sap"]],
    [{ pt: "Suporte N1/N2", en: "IT support (L1/L2)" }, ["suporte tecnico", "suporte de ti", "help desk", "helpdesk", "service desk", "suporte ao usuario", "suporte a usuarios", "n1", "n2", "nivel 1", "nivel 2", "tier 1", "tier 2", "technical support", "it support"], ["n1", "n2", "tier 1", "tier 2", "suporte tecnico", "technical support", "it support", "suporte de ti"]],
    ["Troubleshooting", ["troubleshooting", "resolucao de problemas", "resolucao de incidentes", "incidentes", "incidents"], ["troubleshooting", "diagnostico", "diagnosing", "incidentes", "incidents"]],
    ["Hardware", ["hardware"]],
    ["Impressoras", ["impressoras", "impressora", "printers", "printer"]],
    ["ITIL", ["itil"]],
    ["Jira", ["jira"]],
    ["GLPI", ["glpi"]],
    [{ pt: "Documentação", en: "Documentation" }, ["documentacao", "documentation"]],
    ["Backup", ["backup", "backups"]],
    [{ pt: "Segurança da informação", en: "Information security" }, ["seguranca da informacao", "information security", "cybersecurity", "ciberseguranca"]],
    ["Nginx", ["nginx"]],
    ["Apache", ["apache"]],
    // Evidência só no nível declarado (education.txt), não em "versão em inglês" do site
    [{ pt: "Inglês", en: "English" }, ["ingles", "english"], ["ingles:", "english:"]],
  ];

  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const hasWord = (text, word) => new RegExp(`(^|[^a-z0-9])${escapeRe(word)}(?![a-z0-9])`).test(text);

  // Termos da vaga, na ordem em que aparecem, com onde cada um aparece no portfólio.
  function matchJob(text) {
    // "redes sociais" e "social media" não são redes de computadores
    const job = norm(text).replace(/redes sociais|social media|social networks?/g, " ");
    const files = corpus().map((f) => ({ path: f.path, text: norm(f.lines.join("\n")) }));
    return TERMS.map(([name, wanted, evidence = wanted]) => {
      const label = L(name);
      const positions = wanted.filter((w) => hasWord(job, w)).map((w) => job.search(new RegExp(`(^|[^a-z0-9])${escapeRe(w)}(?![a-z0-9])`)));
      if (!positions.length) return null;
      const found = files
        .map((f) => ({ path: f.path, word: evidence.find((w) => hasWord(f.text, w)) }))
        .filter((f) => f.word);
      return { label, at: Math.min(...positions), found, via: found.length && !wanted.some((w) => found[0].word.startsWith(w)) ? found[0].word : null };
    })
      .filter(Boolean)
      .sort((a, b) => a.at - b.at);
  }

  function renderJob(args) {
    const text = (args[0] || "").trim();
    if (!text) {
      // A linha fica com "vaga " escrito: só falta colar a descrição.
      if (!input.value) {
        input.value = n("job") + " ";
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }
      return [
        ln(T("jobIntro")),
        ln(span("dim", T("jobTry")), " ", cmd(T("jobExample"))),
      ];
    }
    const terms = matchJob(text);
    if (!terms.length) return [lnc("dim", T("jobNone")), ln(span("dim", T("jobGrep")), " ", cmd("grep docker"))];
    const have = terms.filter((t) => t.found.length);
    const missing = terms.filter((t) => !t.found.length);
    const width = Math.max(...terms.map((t) => t.label.length)) + 2;
    const name = (f) => f.path[f.path.length - 1];
    return [
      ln(span("em", T("jobSummary", terms.length, have.length))),
      blank(),
      have.map((t) =>
        h(
          "div",
          { class: "ln job-hit", style: `--hang: ${width + 2}ch` },
          span("ok", "✓ "),
          cmd(`grep ${t.found[0].word}`, t.label, "cmd--strong"),
          " ".repeat(Math.max(1, width - t.label.length)),
          t.found.slice(0, 3).flatMap((f, i) => [i ? span("dim", " · ") : null, cmd(`cat ${absLabel(f.path)}`, name(f), "cmd--file")]),
          t.found.length > 3 ? span("dim", ` +${t.found.length - 3}`) : null,
          t.via ? span("dim", `  (${T("jobVia", t.via)})`) : null,
        ),
      ),
      missing.length ? [blank(), missing.map((t) => ln(span("dim", "· "), span("dim", t.label.padEnd(width)), span("dim", T("jobMissing"))))] : null,
      blank(),
      lnc("dim", T("jobNote")),
    ];
  }

  /* ------------------------------------------------------------------ */
  /* Comandos                                                            */
  /* ------------------------------------------------------------------ */

  const DEFS = [];
  const REG = new Map();
  const byId = {};

  const norm = (s) =>
    String(s)
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase();

  const nameOf = (d) => d.name[state.lang];

  function def(d) {
    DEFS.push(d);
    byId[d.id] = d;
    for (const name of new Set([d.name.pt, d.name.en, ...(d.aliases || [])])) REG.set(norm(name), d);
  }

  const desc = (pt, en) => ({ pt, en });

  // Portfólio (cada um vira uma aba na barra do tmux)
  def({
    id: "about",
    name: { pt: "sobre", en: "about" },
    aliases: ["quem", "whois", "bio"],
    group: "portfolio",
    window: true,
    desc: desc("quem sou e o que faço", "who I am and what I do"),
    run: renderAbout,
  });
  def({
    id: "experience",
    name: { pt: "experiência", en: "experience" },
    aliases: ["exp", "trabalho", "work", "jobs"],
    group: "portfolio",
    window: true,
    desc: desc("experiência profissional", "work experience"),
    run: renderExperience,
  });
  def({
    id: "skills",
    name: { pt: "skills", en: "skills" },
    aliases: ["habilidades", "stack", "tecnologias"],
    group: "portfolio",
    window: true,
    desc: desc("tecnologias e ferramentas", "technologies and tools"),
    run: renderSkills,
  });
  def({
    id: "projects",
    name: { pt: "projetos", en: "projects" },
    aliases: ["proj", "portfolio"],
    group: "portfolio",
    window: true,
    args: "[n]",
    desc: desc("projetos; projetos 2 mostra um em detalhe", "projects; projects 2 shows one in detail"),
    complete: (partial) => [
      ...C.projects.map((_, i) => String(i + 1)),
      ...C.projects.map((p) => p.slug),
    ].filter((c) => c.startsWith(partial)),
    run: (args) => {
      if (!args[0]) return renderProjects();
      const i = findProject(args[0]);
      if (i < 0) {
        return [lnc("err", T("projectMissing", args[0])), ln(span("dim", T("seeAll")), " ", cmd(n("projects")))];
      }
      return renderProject(i);
    },
  });
  def({
    id: "education",
    name: { pt: "formação", en: "education" },
    aliases: ["edu", "certificacoes", "certs", "cursos", "courses", "idiomas", "languages"],
    group: "portfolio",
    window: true,
    desc: desc("formação, certificações e idiomas", "education, certifications and languages"),
    run: renderEducation,
  });
  def({
    id: "contact",
    name: { pt: "contato", en: "contact" },
    aliases: ["email", "social", "links"],
    group: "portfolio",
    window: true,
    desc: desc("e-mail, LinkedIn e GitHub", "email, LinkedIn and GitHub"),
    run: renderContact,
  });
  def({
    id: "resume",
    name: { pt: "currículo", en: "resume" },
    aliases: ["cv", "pdf"],
    group: "portfolio",
    window: true,
    desc: desc("abre o currículo em PDF", "opens the PDF resume"),
    run: renderResume,
  });
  def({
    id: "job",
    name: { pt: "vaga", en: "job" },
    aliases: ["match", "fit"],
    group: "portfolio",
    // Recebe a linha inteira: descrições de vaga trazem ";", "&&" e aspas.
    raw: true,
    args: { pt: "<descrição da vaga>", en: "<job description>" },
    desc: desc("compara uma vaga com o portfólio", "compares a job post with the portfolio"),
    run: renderJob,
  });

  // Arquivos
  def({
    id: "ls",
    name: { pt: "ls", en: "ls" },
    aliases: ["dir", "ll"],
    group: "files",
    args: { pt: "[pasta]", en: "[folder]" },
    desc: desc("lista os arquivos", "lists files"),
    complete: (partial) => completePath(partial, { dirsOnly: true }),
    run: (args) => {
      const target = args.find((a) => !a.startsWith("-"));
      const r = target ? resolve(target) : { node: nodeAt(state.cwd), path: state.cwd };
      if (!r || r.denied) return [fsError("ls", target, r)];
      if (r.node.type === "file") return [ln(cmd(`cat ${absLabel(r.path)}`, r.path[r.path.length - 1], "cmd--file"))];
      return [
        h(
          "div",
          { class: "ln ls" },
          Object.entries(r.node.children).map(([name, node]) => entryButton(name, node, r.path)),
        ),
      ];
    },
  });
  def({
    id: "cd",
    name: { pt: "cd", en: "cd" },
    group: "files",
    args: { pt: "[pasta]", en: "[folder]" },
    desc: desc("entra em uma pasta", "changes folder"),
    complete: (partial) => completePath(partial, { dirsOnly: true }),
    run: (args) => {
      const target = args[0] || "~";
      if (target === "-") return [];
      const r = resolve(target);
      if (!r || r.denied) return [fsError("cd", target, r)];
      if (r.node.type !== "dir") return [lnc("err", T("notDir", "cd", target))];
      state.cwd = r.path;
      renderPrompt();
      return [];
    },
  });
  def({
    id: "cat",
    name: { pt: "cat", en: "cat" },
    aliases: ["less", "more", "open-file"],
    group: "files",
    args: { pt: "<arquivo>", en: "<file>" },
    desc: desc("mostra um arquivo", "prints a file"),
    complete: (partial) => completePath(partial),
    run: (args) => {
      if (!args.length) return [lnc("err", T("catUsage"))];
      return args.flatMap((p, i) => {
        const r = resolve(p);
        const sep = i ? [blank()] : [];
        if (!r || r.denied) return [...sep, fsError("cat", p, r)];
        if (r.node.type === "dir") return [...sep, lnc("err", T("isDir", "cat", p))];
        return [...sep, ...[r.node.render()].flat()];
      });
    },
  });
  def({
    id: "tree",
    name: { pt: "tree", en: "tree" },
    group: "files",
    desc: desc("mostra todas as pastas e arquivos", "shows every folder and file"),
    complete: (partial) => completePath(partial, { dirsOnly: true }),
    run: (args) => {
      const r = args[0] ? resolve(args[0]) : { node: nodeAt(state.cwd), path: state.cwd };
      if (!r || r.denied) return [fsError("tree", args[0], r)];
      if (r.node.type !== "dir") return [lnc("err", T("notDir", "tree", args[0]))];
      return [lnc("link-c", cwdLabel(r.path)), treeLines(r.node, "", r.path)];
    },
  });
  def({
    id: "pwd",
    name: { pt: "pwd", en: "pwd" },
    group: "files",
    desc: desc("mostra a pasta atual", "prints the current folder"),
    run: () => [ln([HOME, ...state.cwd].join("/"))],
  });
  def({
    id: "grep",
    name: { pt: "grep", en: "grep" },
    aliases: ["buscar", "search", "find"],
    group: "files",
    args: { pt: "<termo>", en: "<term>" },
    desc: desc("procura um termo em todos os arquivos", "searches every file for a term"),
    complete: (partial) => C.stack.filter((t) => t.startsWith(partial)),
    run: renderGrep,
  });

  // Extras
  def({
    id: "neofetch",
    name: { pt: "neofetch", en: "neofetch" },
    aliases: ["fastfetch", "screenfetch", "sysinfo"],
    group: "extras",
    desc: desc("resumo do sistema (ou seja, do Lucas)", "system summary (that is, Lucas)"),
    run: renderNeofetch,
  });
  def({
    id: "repos",
    name: { pt: "repos", en: "repos" },
    aliases: ["github", "gh"],
    group: "extras",
    desc: desc("repositórios recentes, direto da API do GitHub", "recent repositories, live from the GitHub API"),
    run: renderRepos,
  });
  def({
    id: "traceroute",
    name: { pt: "traceroute", en: "traceroute" },
    aliases: ["tracert", "trajetoria", "path", "timeline"],
    group: "extras",
    desc: desc("a trajetória até aqui, salto a salto", "the path so far, hop by hop"),
    run: renderTraceroute,
  });
  const targets = () => ({ github: P.github, linkedin: P.linkedin, email: `mailto:${P.email}`, "e-mail": `mailto:${P.email}`, cv: cvUrl(), curriculo: cvUrl("pt"), resume: cvUrl("en") });
  def({
    id: "open",
    name: { pt: "abrir", en: "open" },
    aliases: ["xdg-open"],
    group: "extras",
    args: { pt: "<alvo>", en: "<target>" },
    desc: desc("abre github, linkedin, email ou cv", "opens github, linkedin, email or cv"),
    complete: (partial) => ["github", "linkedin", "email", "cv"].filter((t) => t.startsWith(partial)),
    run: (args, ctx) => {
      const key = norm(args[0] || "");
      const url = targets()[key];
      if (!url) return [lnc("err", T("openUsage"))];
      if (ctx.gesture) {
        if (url.startsWith("mailto:")) location.href = url;
        else window.open(url, "_blank", "noopener");
      }
      return [lnc("ok", T("openingTarget", key)), ln(ext(url))];
    },
  });
  def({
    id: "repo",
    name: { pt: "repo", en: "repo" },
    hidden: true,
    desc: desc("abre o GitHub", "opens GitHub"),
    run: (args, ctx) => byId.open.run(["github"], ctx),
  });
  def({
    id: "copy",
    name: { pt: "copiar", en: "copy" },
    aliases: ["cp", "pbcopy"],
    group: "extras",
    args: { pt: "<alvo>", en: "<target>" },
    desc: desc("copia email, linkedin ou github", "copies email, linkedin or github"),
    complete: (partial) => ["email", "linkedin", "github"].filter((t) => t.startsWith(partial)),
    run: (args) => {
      const key = norm(args[0] || "");
      const value = { email: P.email, "e-mail": P.email, linkedin: P.linkedin, github: P.github }[key];
      if (!value) return [lnc("err", T("copyUsage"))];
      const line = lnc("dim", T("copying"));
      const fail = () => {
        line.className = "ln err";
        line.textContent = T("copyFail");
      };
      if (!navigator.clipboard) fail();
      else {
        navigator.clipboard.writeText(value).then(() => {
          line.className = "ln ok";
          line.textContent = T("copied", value);
        }, fail);
      }
      return [line];
    },
  });

  // Terminal
  def({
    id: "help",
    name: { pt: "help", en: "help" },
    aliases: ["ajuda", "?", "comandos", "commands", "man"],
    group: "shell",
    args: { pt: "[comando]", en: "[command]" },
    desc: desc("esta lista", "this list"),
    complete: (partial) => DEFS.filter((d) => !d.hidden).map(nameOf).filter((c) => c.startsWith(partial)),
    run: (args) => {
      if (args[0]) {
        const d = REG.get(norm(args[0]));
        if (!d) return notFound(args[0]);
        const others = [...new Set([d.name.pt, d.name.en, ...(d.aliases || [])])].filter((x) => x !== nameOf(d));
        return [
          ln(cmd(nameOf(d)), d.args ? span("dim", ` ${L(d.args)}`) : null),
          ln(L(d.desc)),
          others.length ? lnc("dim", `${T("aliases")} ${others.join(", ")}`) : null,
        ];
      }
      const groups = ["portfolio", "files", "extras", "shell"];
      return [
        groups.map((g, gi) => [
          gi ? blank() : null,
          lnc("h", T("groups")[g]),
          dl(
            DEFS.filter((d) => d.group === g && !d.hidden).map((d) => [
              [cmd(nameOf(d)), d.args ? span("dim", ` ${L(d.args)}`) : null],
              L(d.desc),
            ]),
            "dl--help",
          ),
        ]),
        blank(),
        lnc("h", T("keys")),
        dl(T("keyRows"), "dl--help"),
      ];
    },
  });
  def({
    id: "lang",
    name: { pt: "idioma", en: "lang" },
    aliases: ["language", "lingua"],
    group: "shell",
    args: "<pt|en>",
    desc: desc("troca o idioma (pt ou en)", "switches language (pt or en)"),
    complete: (partial) => LANGS.filter((l) => l.startsWith(partial)),
    run: (args) => {
      const v = norm(args[0] || "");
      if (!v) return [ln(T("langNow")), ln(cmdRow(LANGS.map((l) => `${nameOf(byId.lang)} ${l}`)))];
      if (!LANGS.includes(v)) return [lnc("err", T("langUsage"))];
      setLang(v);
      return [lnc("ok", T("langSet"))];
    },
  });
  def({
    id: "theme",
    name: { pt: "tema", en: "theme" },
    aliases: ["themes", "temas", "colors", "cores"],
    group: "shell",
    args: { pt: "[nome]", en: "[name]" },
    desc: desc(`troca as cores: ${Object.keys(THEMES).join(", ")}`, `changes colors: ${Object.keys(THEMES).join(", ")}`),
    complete: (partial) => Object.keys(THEMES).filter((t) => t.startsWith(partial)),
    run: (args) => {
      const v = norm(args[0] || "");
      const options = () => ln(cmdRow(Object.keys(THEMES).map((t) => `${nameOf(byId.theme)} ${t}`)));
      if (!v) return [ln(T("themeNow", state.theme)), options()];
      if (!THEMES[v]) return [lnc("err", T("themeUsage", v)), options()];
      setTheme(v);
      return [lnc("ok", T("themeSet", v))];
    },
  });
  def({
    id: "history",
    name: { pt: "histórico", en: "history" },
    group: "shell",
    desc: desc("comandos já digitados; history -c apaga", "past commands; history -c clears them"),
    run: (args) => {
      if (args[0] === "-c") {
        state.history = [];
        store.set("history", []);
        return [lnc("ok", T("historyCleared"))];
      }
      if (!state.history.length) return [lnc("dim", T("historyEmpty"))];
      return state.history.map((c, i) => ln(span("dim", String(i + 1).padStart(4)), "  ", cmd(c)));
    },
  });
  def({
    id: "clear",
    name: { pt: "limpar", en: "clear" },
    aliases: ["cls", "reset"],
    group: "shell",
    desc: desc("limpa a tela (Ctrl+L)", "clears the screen (Ctrl+L)"),
    run: () => {
      output.replaceChildren();
      return [];
    },
  });
  def({
    id: "banner",
    name: { pt: "banner", en: "banner" },
    aliases: ["logo"],
    group: "shell",
    desc: desc("mostra o banner de novo", "shows the banner again"),
    run: () => [bannerNode(), lnc("em", P.name), lnc("acc", L(P.role))],
  });
  def({
    id: "date",
    name: { pt: "data", en: "date" },
    group: "shell",
    desc: desc("data e hora", "date and time"),
    run: () => [ln(new Date().toLocaleString(T("locale"), { dateStyle: "full", timeStyle: "medium" }))],
  });
  def({
    id: "echo",
    name: { pt: "echo", en: "echo" },
    group: "shell",
    args: { pt: "<texto>", en: "<text>" },
    desc: desc("repete o texto; entende $USER, $HOME...", "prints text; knows $USER, $HOME..."),
    run: (args) => {
      const env = {
        USER: "guest",
        HOME,
        PWD: [HOME, ...state.cwd].join("/"),
        SHELL: "/bin/bash",
        LANG: T("envLang"),
        THEME: state.theme,
        HOSTNAME: P.host,
      };
      return [ln(args.join(" ").replace(/\$\{?(\w+)\}?/g, (m, k) => env[k] ?? ""))];
    },
  });
  def({
    id: "whoami",
    name: { pt: "whoami", en: "whoami" },
    group: "shell",
    desc: desc("quem é você", "who you are"),
    run: () => [ln("guest"), lnc("dim", T("whoami"))],
  });
  def({
    id: "uname",
    name: { pt: "uname", en: "uname" },
    group: "shell",
    desc: desc("informações do sistema", "system information"),
    run: (args) => [ln(args.includes("-a") ? `Linux ${P.host} 6.12.0-imperatriz #2026 SMP x86_64 GNU/Linux` : "Linux")],
  });
  def({
    id: "uptime",
    name: { pt: "uptime", en: "uptime" },
    group: "shell",
    desc: desc("há quanto tempo a sessão está aberta", "how long this session has been open"),
    run: () => {
      const mins = Math.max(1, Math.round((Date.now() - state.since) / 60000));
      const time = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      return [ln(` ${time} up ${mins} min, 1 user, load average: 0.04, 0.02, 0.00`), lnc("dim", careerSpan())];
    },
  });

  def({
    id: "changelog",
    name: { pt: "changelog", en: "changelog" },
    aliases: ["versoes", "versions"],
    group: "extras",
    desc: desc("como este site evoluiu", "how this site has evolved"),
    run: () => [
      lnc("dim", L({ pt: "git log --reverse (resumo)", en: "git log --reverse (summary)" })),
      (C.changelog || []).map((entry) => ln(span("acc", entry.date), "  ", L(entry))),
      ln(span("dim", "→"), " ", ext(P.github + "/terminal-portifolio/commits", "github.com/luquitros/terminal-portifolio")),
    ],
  });

  // Easter eggs (fora do help)
  def({ id: "sudo", name: { pt: "sudo", en: "sudo" }, aliases: ["su", "doas"], hidden: true, run: () => [lnc("dim", T("sudo1")), lnc("err", T("sudo2")), ln(T("sudo3"))] });
  def({ id: "exit", name: { pt: "exit", en: "exit" }, aliases: ["logout", "quit", "sair", ":q", ":wq"], hidden: true, run: () => [lnc("dim", "logout"), ln(T("exit"))] });
  def({ id: "rm", name: { pt: "rm", en: "rm" }, aliases: ["rmdir", "mv", "chmod", "shutdown", "reboot"], hidden: true, run: () => [lnc("err", T("rm"))] });
  def({
    id: "ping",
    name: { pt: "ping", en: "ping" },
    hidden: true,
    run: () => [ln(`PING ${P.host} (${P.email}): 56 data bytes`), ln(T("ping"))],
  });

  const WINDOWS = DEFS.filter((d) => d.window).map((d) => d.id);

  /* ------------------------------------------------------------------ */
  /* Execução                                                            */
  /* ------------------------------------------------------------------ */

  function tokenize(line) {
    const out = [];
    const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
    let m;
    while ((m = re.exec(line))) out.push(m[1] ?? m[2] ?? m[3]);
    return out;
  }

  function lev(a, b) {
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
    }
    return dp[a.length][b.length];
  }

  function notFound(name) {
    const lines = [lnc("err", T("notFound", name))];
    const r = !name.startsWith("-") ? resolve(name) : null;
    if (r && r.node) {
      const abs = absLabel(r.path);
      return r.node.type === "dir"
        ? [...lines, ln(span("dim", T("isDirHint", name)), " ", cmd(`cd ${abs} && ls`))]
        : [...lines, ln(span("dim", T("isFileHint", name)), " ", cmd(`cat ${abs}`))];
    }
    const key = norm(name);
    let best = null;
    let bestD = Infinity;
    for (const [alias, d] of REG) {
      if (d.hidden) continue;
      const dist = lev(key, alias);
      if (dist < bestD) {
        bestD = dist;
        best = d;
      }
    }
    if (best && bestD <= Math.max(1, Math.min(2, Math.floor(key.length / 3)))) {
      return [...lines, ln(span("dim", T("didYouMean")), " ", cmd(nameOf(best)), span("dim", "?"))];
    }
    return [...lines, ln(T("tryHelp"))];
  }

  function promptParts(segs = state.cwd) {
    return [span("p-user", "guest"), span("dim", "@"), span("p-host", P.host), span("dim", ":"), span("p-path", cwdLabel(segs)), span("dim", "$")];
  }

  function renderPrompt() {
    promptLabel.replaceChildren(...promptParts());
    shellTitle.textContent = `bash ${cwdLabel()}`;
  }

  // A resposta aparece linha a linha, como a saída de um programa.
  function printIn(entry) {
    if (still() || !entry.isConnected) return;
    const rows = [];
    for (const kid of entry.children) {
      if (kid.classList.contains("echo") || kid.classList.contains("pr")) continue;
      if (kid instanceof SVGElement) continue;
      const nested = kid.matches(".timeline, .bullets, .dl, .neofetch, .shortcuts") ? [...kid.children] : [kid];
      nested.forEach((row, i) => rows.push([row, kid.matches(".dl") ? i % 2 : 0]));
    }
    // Até 24 ms por linha, mas a resposta inteira começa a aparecer em até 300 ms.
    const steps = rows.filter(([, sameRow]) => !sameRow).length;
    const gap = Math.min(24, 300 / Math.max(1, steps));
    let step = 0;
    rows.forEach(([row, sameRow]) => {
      if (!sameRow) step++;
      row.style.setProperty("--d", `${Math.round(step * gap)}ms`);
      row.classList.add("pr");
    });
  }

  function newEntry(raw) {
    const entry = h("section", { class: "entry" });
    if (raw != null) entry.append(h("div", { class: "ln echo" }, promptParts(), " ", span("echo__cmd", raw)));
    output.append(entry);
    return entry;
  }

  function append(ctx, nodes) {
    const list = [nodes].flat(Infinity).filter(Boolean);
    if (!list.length) return;
    if (!ctx.entry.isConnected) ctx.entry = newEntry(null);
    ctx.entry.append(...list);
  }

  function isError(nodes) {
    const first = [nodes].flat(Infinity).find(Boolean);
    return Boolean(first && first.classList && first.classList.contains("err"));
  }

  function execute(line, ctx) {
    const argv = tokenize(line);
    if (!argv.length) return true;
    const d = REG.get(norm(argv[0]));
    if (!d) {
      append(ctx, notFound(argv[0]));
      return false;
    }
    const args = d.raw ? [line.trim().replace(/^\S+\s*/, "")] : argv.slice(1);
    let out;
    try {
      out = d.run(args, ctx) || [];
    } catch (err) {
      console.error(err);
      out = [lnc("err", T("crash"))];
    }
    append(ctx, out);
    const failed = isError(out);
    if (d.window && !failed) setWindow(d.id, args);
    // Comandos sem aba (help, ls, neofetch...) deixam de destacar a aba anterior;
    // idioma e tema só mudam a aparência e mantêm a aba.
    else if (!failed && state.window && !["lang", "theme"].includes(d.id)) {
      state.window = null;
      renderStatus();
      if (location.hash !== "#terminal") history.replaceState(null, "", "#terminal");
    }
    return !failed;
  }

  function expandHistory(line) {
    if (line === "!!") return state.history[state.history.length - 1] ?? null;
    const m = line.match(/^!(\d+)$/);
    if (m) return state.history[Number(m[1]) - 1] ?? null;
    return line;
  }

  function pushHistory(line) {
    if (state.history[state.history.length - 1] !== line) state.history.push(line);
    state.history = state.history.slice(-100);
    store.set("history", state.history);
  }

  function submit(raw, { gesture = true } = {}) {
    const line = raw.trim();
    const ctx = { entry: newEntry(raw), gesture };
    state.hIdx = null;
    state.draft = "";
    if (line) {
      const expanded = expandHistory(line);
      if (expanded === null) {
        append(ctx, lnc("err", T("eventNotFound", line)));
      } else {
        if (expanded !== line) append(ctx, lnc("dim", expanded));
        pushHistory(expanded);
        // "a && b" para no primeiro erro; "a ; b" executa tudo. Comandos "raw"
        // (vaga) recebem a linha inteira, sem divisão.
        const head = REG.get(norm(tokenize(expanded)[0] || ""));
        const parts = head?.raw ? [expanded] : expanded.split(/\s*(&&|;)\s*/);
        let ok = true;
        for (let i = 0; i < parts.length; i += 2) {
          const op = parts[i - 1];
          if (op === "&&" && !ok) break;
          ok = execute(parts[i], ctx);
        }
      }
    }
    printIn(ctx.entry);
    reveal(ctx.entry);
  }

  // Mostra o começo da resposta se ela for maior que a tela; senão, rola até o fim.
  function reveal(entry) {
    if (!entry.isConnected) {
      screen.scrollTop = 0;
      return;
    }
    const view = screen.getBoundingClientRect();
    const top = entry.getBoundingClientRect().top - view.top + screen.scrollTop;
    const needed = screen.scrollHeight - top;
    screen.scrollTop = needed > screen.clientHeight ? top - 12 : screen.scrollHeight;
  }

  function keepPromptInView() {
    const view = screen.getBoundingClientRect();
    const promptBox = form.getBoundingClientRect();
    if (promptBox.top < view.bottom && promptBox.bottom > view.bottom - 400) screen.scrollTop = screen.scrollHeight;
  }

  function runFromUI(command) {
    submit(command);
    if (!TOUCH) input.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------------ */
  /* Autocompletar                                                       */
  /* ------------------------------------------------------------------ */

  function commonPrefix(list) {
    return list.reduce((acc, s) => {
      let i = 0;
      while (i < acc.length && i < s.length && acc[i] === s[i]) i++;
      return acc.slice(0, i);
    });
  }

  function completionOptions(value) {
    const first = value.match(/^(\s*)(\S*)$/);
    let before;
    let partial;
    let candidates;
    if (first) {
      before = first[1];
      partial = norm(first[2]);
      const visible = [...new Set(DEFS.filter((d) => !d.hidden).map(nameOf))];
      candidates = visible.filter((c) => norm(c).startsWith(partial));
      if (!candidates.length) candidates = [...REG.keys()].filter((c) => c.startsWith(partial) && !REG.get(c).hidden);
    } else {
      const idx = value.search(/\S*$/);
      before = value.slice(0, idx);
      partial = value.slice(idx);
      const words = tokenize(before.split(/&&|;/).pop());
      const d = REG.get(norm(words[0] || ""));
      candidates = d && d.complete ? d.complete(partial) : [];
    }
    return { before, partial, candidates: [...new Set(candidates)] };
  }

  function complete() {
    const value = input.value;
    const { before, partial, candidates } = completionOptions(value);
    if (!candidates.length) return;
    if (candidates.length === 1) {
      const c = candidates[0];
      input.value = before + c + (c.endsWith("/") ? "" : " ");
      return;
    }
    const common = commonPrefix(candidates);
    if (common.length > partial.length) {
      input.value = before + common;
      return;
    }
    const entry = newEntry(value);
    entry.append(h("div", { class: "ln ls" }, candidates.map((c) => span(c.endsWith("/") ? "link-c" : "", c))));
    reveal(entry);
  }

  /* ------------------------------------------------------------------ */
  /* Interface: painel lateral, barra de status, tema e idioma           */
  /* ------------------------------------------------------------------ */

  const lastVisit = store.get("lastVisit");

  function renderSide() {
    const s = T("side");
    const job = currentJob();
    const edu = C.education[0];
    sideBody.replaceChildren(
      ln(span("em", `${P.host}@imperatriz`)),
      blank(),
      dl(
        [
          [s.focus, L(P.role)],
          [s.now, [L(job.title), h("br"), span("dim", job.company), h("br"), span("dim", L(job.period))]],
          [s.base, L(P.location)],
          edu ? [s.study, [L(edu.title), h("br"), span("dim", `${edu.school}, ${edu.period}`)]] : null,
          [s.cert, C.certifications.map((c) => c.name).join(", ")],
          [s.langs, C.languages.map((l, i) => [i ? h("br") : null, L(l.name), " ", span("dim", L(l.short))])],
          [s.stack, C.stack.join("  ")],
          [
            s.links,
            [
              ext(P.github),
              h("br"),
              ext(P.linkedin),
              h("br"),
              ext(`mailto:${P.email}`, P.email),
              h("br"),
              download(s.cv),
            ],
          ],
        ],
        "dl--side",
      ),
    );
    if (lastVisit) {
      const date = new Date(lastVisit).toLocaleString(T("locale"), { dateStyle: "short", timeStyle: "short" });
      sideBody.append(lnc("dim", `${T("lastLogin")}: ${date}`));
    }
  }

  const tabMark = h("span", { class: "tab-mark", "aria-hidden": "true" });

  // O indicador da aba ativa desliza até ela em vez de saltar.
  function placeTabMark(animate = true) {
    const active = windowsEl.querySelector('[aria-current="true"]');
    tabMark.classList.toggle("on", Boolean(active));
    if (!active) return;
    if (!animate || !tabMark.dataset.placed) tabMark.style.transition = "none";
    tabMark.style.setProperty("--x", `${active.offsetLeft}px`);
    tabMark.style.setProperty("--w", `${active.offsetWidth}px`);
    tabMark.dataset.placed = "1";
    tabMark.getBoundingClientRect();
    tabMark.style.transition = "";
  }

  // Esmaece a borda da barra de abas enquanto houver abas escondidas à direita.
  function fadeTabs() {
    windowsEl.classList.toggle("more", windowsEl.scrollLeft + windowsEl.clientWidth < windowsEl.scrollWidth - 2);
  }
  windowsEl.addEventListener("scroll", fadeTabs, { passive: true });

  function renderStatus() {
    const scroll = windowsEl.scrollLeft;
    windowsEl.replaceChildren(
      tabMark,
      ...WINDOWS.map((id, i) => {
        const d = byId[id];
        const active = state.window === id;
        return h(
          "button",
          {
            type: "button",
            class: "win",
            "data-cmd": nameOf(d),
            "aria-current": active ? "true" : null,
            title: L(d.desc),
          },
          span("win-index", String(i)), nameOf(d),
        );
      }),
    );
    windowsEl.scrollLeft = scroll;
    placeTabMark();
    fadeTabs();
    const active = windowsEl.querySelector('[aria-current="true"]');
    if (active) {
      const left = active.offsetLeft;
      const right = left + active.offsetWidth;
      if (left < windowsEl.scrollLeft) windowsEl.scrollLeft = left;
      else if (right > windowsEl.scrollLeft + windowsEl.clientWidth) windowsEl.scrollLeft = right - windowsEl.clientWidth;
    }
    langBtn.replaceChildren(span(state.lang === "pt" ? "on" : "", "pt"), span("dim", "/"), span(state.lang === "en" ? "on" : "", "en"));
    langBtn.setAttribute("aria-label", T("langToggle"));
    themeBtn.textContent = state.theme;
    themeBtn.setAttribute("aria-label", T("themeToggle", state.theme));
  }

  function setWindow(id, args = []) {
    state.window = id;
    renderStatus();
    // Endereços sem acento (#experiencia), mesmo com o rótulo acentuado na tela.
    const hash = `#${[norm(nameOf(byId[id])), ...args].map(encodeURIComponent).join("/")}`;
    if (location.hash !== hash) history.replaceState(null, "", hash);
  }

  // Aplica o tema aos dois modos. Só guarda a escolha quando ela muda, para
  // que quem nunca escolheu continue seguindo o sistema.
  function setTheme(t, from = terminal.hidden ? null : themeBtn) {
    const changed = state.theme !== t;
    state.theme = t;
    if (changed) store.set("palette", t);
    const apply = () => {
      document.documentElement.dataset.theme = t;
      if (metaTheme) metaTheme.setAttribute("content", THEMES[t]);
      if (themeBtn) renderStatus();
      updateEditorTheme();
      tracking.refresh();
    };
    if (changed && from) morph(apply, from);
    else apply();
  }

  function applyLang() {
    document.documentElement.lang = T("htmlLang");
    document.title = T("title");
    input.setAttribute("aria-label", T("input"));
    input.setAttribute("placeholder", T("input"));
    summaryToggle.textContent = T("sidePane");
    $("#statusbar").setAttribute("aria-label", T("nav"));
    renderPrompt();
    renderSide();
    renderStatus();
  }

  function setLang(l) {
    state.lang = l;
    store.set("lang", l);
    applyLang();
  }

  function updateClock() {
    const now = new Date();
    clockEl.textContent = now.toLocaleTimeString(T("locale"), { hour: "2-digit", minute: "2-digit" });
    clockEl.setAttribute("datetime", now.toISOString());
  }

  /* ------------------------------------------------------------------ */
  /* Teclado e cliques                                                   */
  /* ------------------------------------------------------------------ */

  function caretToEnd() {
    requestAnimationFrame(() => input.setSelectionRange(input.value.length, input.value.length));
  }

  input.addEventListener("keydown", (e) => {
    const key = e.key;
    if (key === "ArrowUp") {
      if (!state.history.length) return;
      e.preventDefault();
      if (state.hIdx === null) {
        state.draft = input.value;
        state.hIdx = state.history.length;
      }
      if (state.hIdx > 0) state.hIdx--;
      input.value = state.history[state.hIdx];
      caretToEnd();
    } else if (key === "ArrowDown") {
      if (state.hIdx === null) return;
      e.preventDefault();
      state.hIdx++;
      if (state.hIdx >= state.history.length) {
        state.hIdx = null;
        input.value = state.draft;
      } else input.value = state.history[state.hIdx];
      caretToEnd();
    } else if (key === "Tab") {
      // Com a linha vazia, Tab segue o fluxo normal do teclado (acessibilidade).
      if (!input.value.trim() || e.shiftKey) return;
      e.preventDefault();
      complete();
    } else if (key === "Escape") {
      input.value = "";
    } else if (e.ctrlKey && !e.altKey && !e.metaKey) {
      const k = key.toLowerCase();
      if (k === "l") {
        e.preventDefault();
        output.replaceChildren();
      } else if (k === "c" && input.selectionStart === input.selectionEnd && !String(window.getSelection())) {
        e.preventDefault();
        const entry = newEntry(input.value);
        entry.querySelector(".echo__cmd").append(span("dim", "^C"));
        input.value = "";
        state.hIdx = null;
        reveal(entry);
      } else if (k === "u") {
        e.preventDefault();
        input.value = "";
      }
    }
  });

  input.addEventListener("input", keepPromptInView);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const raw = input.value;
    input.value = "";
    submit(raw);
  });

  // Ctrl+B + tecla, como o prefixo do tmux
  function setPrefix(on) {
    clearTimeout(state.prefixTimer);
    prefixEl.hidden = !on;
    state.prefixTimer = on ? setTimeout(() => setPrefix(false), 2000) : null;
  }

  document.addEventListener(
    "keydown",
    (e) => {
      if (terminal.hidden) return;
      if (!prefixEl.hidden) {
        if (["Control", "Shift", "Alt", "Meta"].includes(e.key)) return;
        e.preventDefault();
        e.stopPropagation();
        setPrefix(false);
        const cur = Math.max(0, WINDOWS.indexOf(state.window));
        let idx = null;
        if (/^[0-9]$/.test(e.key)) idx = Number(e.key);
        else if (e.key === "n") idx = state.window ? (cur + 1) % WINDOWS.length : 0;
        else if (e.key === "p") idx = (cur - 1 + WINDOWS.length) % WINDOWS.length;
        else if (e.key === "?") return runFromUI("help");
        if (idx !== null && WINDOWS[idx]) runFromUI(nameOf(byId[WINDOWS[idx]]));
        return;
      }
      if (e.ctrlKey && !e.altKey && !e.metaKey && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setPrefix(true);
      }
    },
    true,
  );

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-cmd]");
    if (trigger) {
      runFromUI(trigger.dataset.cmd);
      return;
    }
    if (e.target.closest("#screen") && !e.target.closest("a, button, input") && !String(window.getSelection())) {
      input.focus({ preventScroll: true });
    }
  });

  // Texto colado com quebras de linha (uma descrição de vaga) vira uma linha só.
  // Texto colado com várias linhas (uma descrição de vaga, por exemplo) vira uma linha só,
  // com espaços no lugar das quebras: o <input> apagaria as quebras e colaria as palavras.
  function pasteAsOneLine(event) {
    const field = event.currentTarget;
    const text = event.clipboardData?.getData("text") || "";
    if (!/[\r\n]/.test(text)) return;
    event.preventDefault();
    field.setRangeText(text.replace(/\s+/g, " ").trim(), field.selectionStart, field.selectionEnd, "end");
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }
  input.addEventListener("paste", pasteAsOneLine);

  langBtn.addEventListener("click", () => runFromUI(`${nameOf(byId.lang)} ${state.lang === "pt" ? "en" : "pt"}`));
  themeBtn.addEventListener("click", () => runFromUI(`${nameOf(byId.theme)} ${nextTheme(state.theme)}`));

  function commandFromHash() {
    const raw = location.hash.replace(/^#/, "");
    if (!raw) return null;
    const words = raw.split("/").map((w) => {
      try {
        return decodeURIComponent(w);
      } catch {
        return w;
      }
    });
    const d = REG.get(norm(words[0]));
    return d && !d.hidden ? words.join(" ") : null;
  }

  /* ------------------------------------------------------------------ */
  /* Boot                                                                */
  /* ------------------------------------------------------------------ */

  function bootLine(item) {
    const ok = item.s === "ok";
    return ln(span("dim", "["), span(ok ? "ok" : "acc", ok ? "  OK  " : " WAIT "), span("dim", "] "), L(item));
  }

  function boot() {
    return new Promise((resolveBoot) => {
      let seen = false;
      try {
        seen = sessionStorage.getItem("tp:booted") === "1";
        sessionStorage.setItem("tp:booted", "1");
      } catch {
        /* ignora */
      }
      if (REDUCED_MOTION || seen) {
        resolveBoot();
        return;
      }
      const box = h("div", { class: "boot", "aria-hidden": "true" });
      output.append(box);
      let i = 0;
      let timer = null;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        window.removeEventListener("keydown", finish, true);
        window.removeEventListener("pointerdown", finish, true);
        box.remove();
        resolveBoot();
      };
      const step = () => {
        if (i < C.boot.length) {
          box.append(bootLine(C.boot[i++]));
          timer = setTimeout(step, 110 + Math.random() * 120);
        } else {
          box.append(blank(), lnc("dim", T("bootDone")));
          timer = setTimeout(finish, 600);
        }
      };
      box.append(lnc("dim", `${T("skipBoot")}`), blank());
      window.addEventListener("keydown", finish, true);
      window.addEventListener("pointerdown", finish, true);
      step();
    });
  }

  function welcome() {
    store.set("lastVisit", Date.now());
    const entry = newEntry(null);
    entry.classList.add("entry--welcome");
    entry.append(
      bannerNode(),
      lnc("welcome-name", P.name),
      ln(L(P.role)),
      lnc("dim", L(P.location)),
      h("div", { class: "shortcuts" }, ...[n("about"), n("experience"), n("projects"), n("resume"), n("job"), "help"].map((name) => cmd(name))),
    );
    printIn(entry);
  }

  /* ------------------------------------------------------------------ */
  /* Início                                                              */
  /* ------------------------------------------------------------------ */

  const portfolio = $("#portfolio");
  const terminal = $(".tmux");
  const exInput = $("#ex-input");
  let pendingCommand = "";
  const tracking = createTracking(portfolio, pressEditorKey);
  const inspector = $("#inspector");
  const browse = $("#browse");
  let projectIndex = -1;
  let projectRows = [];
  // Arquivo aberto no editor: -1 é portfolio.lua; 0..n é projects/<slug>.lua.
  let fileIndex = -1;
  const fileHref = (i) => "#editor/" + C.projects[(i + C.projects.length) % C.projects.length].slug;
  let suggestion = "";
  $("#github").href = P.github;

  const HOME_STACK = {
    network: ["UniFi", "pfSense", "SNMP"],
    cloud: ["AWS", "TOTVS Cloud"],
    metrics: ["Prometheus", "Grafana"],
    tools: ["Linux", "Docker", "Python"],
  };

  // Leitores de tela recebem um resumo semântico do arquivo; no código, só os links
  // continuam expostos, sem a pontuação da sintaxe.
  function writeSummary(heading, ...blocks) {
    $("#code-summary").replaceChildren(h("h2", null, heading), ...blocks.filter(Boolean));
  }

  function hideSyntax(code) {
    for (const row of code.querySelectorAll(".code-line")) {
      if (!row.querySelector("a")) {
        row.setAttribute("aria-hidden", "true");
        continue;
      }
      for (const node of [...row.childNodes]) {
        if (node.nodeName === "A" || (node.nodeType === 1 && node.querySelector("a"))) continue;
        if (node.nodeType === 1) {
          node.setAttribute("aria-hidden", "true");
        } else if (node.textContent.trim()) {
          const wrap = h("span", { "aria-hidden": "true" });
          node.replaceWith(wrap);
          wrap.append(node);
        }
      }
    }
  }

  function renderSource() {
    const job = currentJob();
    const code = $("#code");
    closePreview();
    code.replaceChildren();
    // Linhas vazias levam a classe "blank": em notebooks baixos elas somem para o arquivo caber na tela.
    const line = (...parts) => code.append(h("div", { class: parts.length ? "code-line" : "code-line blank" }, parts));
    const comment = (text) => line(span("comment", "-- " + text));
    const keyword = (text) => span("keyword", text);
    const literal = (value) => span("literal", `"${value}"`);
    const field = (key, value) => line("  ", span("field", key.padEnd(9)), " = ", literal(value), ",");
    const route = (id) => "#" + norm(nameOf(byId[id]));
    const action = (label, href) => h("a", { href }, label);
    const section = (id) => line(span("comment", "-- ── "), action(n(id), route(id)), span("comment", " ──"));
    const typingLine = () => line(span("comment", "-- "), h("span", { id: "typing" }), h("span", { id: "caret", "aria-hidden": "true" }));
    const list = (values) => values.flatMap((value, i) => (i ? [", ", literal(value)] : [literal(value)]));

    showFile(fileIndex);
    if (fileIndex >= 0) {
      const project = C.projects[fileIndex];
      const name = L(project.name);
      const stack = L(project.stack).split(", ");
      const total = C.projects.length;
      const neighbour = (step) => C.projects[(fileIndex + step + total) % total].slug;
      const text = (pt, en) => L({ pt, en });
      comment(name);
      if (project.context) comment(L(project.context));
      comment(stack.join(" · "));
      line();
      line(keyword("local "), "project = {");
      line("  ", span("field", "id".padEnd(7)), " = ", span("number", String(fileIndex + 1)), ",");
      line("  ", span("field", "name".padEnd(7)), " = ", literal(name), ",");
      line("  ", span("field", "stack".padEnd(7)), " = { ", list(stack), " },");
      if (project.link) {
        line("  ", span("field", "repo".padEnd(7)), " = ", h("a", { href: project.link, target: "_blank", rel: "noopener noreferrer" }, `"${project.link.replace("https://", "")}"`), ",");
      }
      line("}");
      line();
      const flow = project.flow && L(project.flow);
      if (flow) {
        line(span("comment", "-- ── " + text("fluxo", "flow") + " ──"));
        line("project.flow = [[");
        // --i numera os saltos: um "pacote" percorre o diagrama uma vez (motion.css).
        let hop = 0;
        flow.forEach((step) => {
          const [, name, note = ""] = step.match(/^(\S.*?)(\s{2,}.*)?$/) || [];
          if (name) hop++;
          line("  ", name ? [span("flow-step", name), span("flow-arrow", note)] : span("flow-arrow", step));
          code.lastElementChild.classList.add("flow-line");
          code.lastElementChild.style.setProperty("--i", String(hop));
        });
        line("]]");
        watchFlow(code);
        line();
      }
      line(span("comment", "-- ── " + text("notas", "notes") + " ──"));
      line("project.notes = {");
      L(project.bullets).forEach((note) => {
        line("  ", literal(note), ",");
        code.lastElementChild.classList.add("hang");
      });
      line("}");
      if (project.highlight) {
        line();
        line(span("comment", "-- "), span("number", "★ "), span("comment", L(project.highlight)));
      }
      line();
      typingLine();
      line(keyword("return "), "project");
      line();
      line(span("comment", "-- ← "), action(neighbour(-1), fileHref(fileIndex - 1)), span("comment", "  /  "),
        action(neighbour(1), fileHref(fileIndex + 1)), span("comment", " →"));
      line(span("comment", "-- "), action(":q portfolio.lua", "#home"), span("comment", "  /  "),
        action(">_ " + n("projects") + " " + (fileIndex + 1), route("projects") + "/" + (fileIndex + 1)));
      // Como no vim, "~" marca o fim do arquivo e mantém a tela do mesmo tamanho.
      while (code.children.length < 32 + C.projects.length) {
        code.append(h("div", { class: "code-line eof", "aria-hidden": "true" }));
      }
      projectRows = [];
      code.append(inspector);
      writeSummary(
        name,
        project.context ? h("p", null, L(project.context)) : null,
        h("p", null, "Stack: " + stack.join(", ") + "."),
        flow ? h("p", null, text("Fluxo: ", "Flow: ") + flow.filter((step) => !/^\s/.test(step)).map((step) => step.replace(/\s{2,}.*$/, "").trim()).join(" → ") + ".") : null,
        h("ul", null, L(project.bullets).map((note) => h("li", null, note))),
        // O destaque só entra se ainda não estiver nas notas, para não ser lido duas vezes.
        project.highlight && !L(project.bullets).some((note) => note.toLowerCase().includes(L(project.highlight).toLowerCase()))
          ? h("p", null, L(project.highlight))
          : null,
      );
      hideSyntax(code);
      cascade(code);
      tracking.setSource(state.lang, [
        text("↑↓ outros projetos", "↑↓ more projects"),
        text("esc volta para o portfólio", "esc back to the portfolio"),
      ]);
      return;
    }

    comment(P.name);
    comment(L(P.role) + "  /  " + L(P.location));
    comment(L({ pt: "Suporte N1/N2, redes e monitoramento de serviços.", en: "Tier 1/2 support, networking and service monitoring." }));
    // Para quem está contratando: a triagem de vaga fica a um clique, sem precisar achar o terminal.
    const hiring = action(L({ pt: "compare uma vaga com este portfólio →", en: "match a job description to this portfolio →" }), route("job"));
    hiring.classList.add("hiring");
    line(span("comment", L({ pt: "-- recrutando? ", en: "-- hiring? " })), hiring);
    line();
    line(keyword("local "), "lucas = {");
    field("role", L(job.title));
    field("company", job.company);
    field("since", L(job.period).split(" – ")[0]);
    // Credenciais que sustentam uma candidatura júnior: visíveis sem sair da página inicial.
    const study = C.education[0];
    const english = C.languages.find((language) => language.code === "en");
    if (study) field("education", `${L(study.title)}, ${study.school} (${study.period})`);
    if (C.certifications[0]) field("cert", C.certifications[0].name);
    if (english) field("english", L(english.level));
    line("  email     = ", action(`"${P.email}"`, "mailto:" + P.email), ",");
    line("  github    = ", action(`"${P.github.split("/").pop()}"`, P.github), ",");
    line("}");
    line();
    section("skills");
    line("lucas.stack = {");
    Object.entries(HOME_STACK).forEach(([group, items]) => line("  " + group.padEnd(7) + " = { ", list(items), " },"));
    line("}");
    line();
    section("projects");
    line("lucas.projects = {");
    C.projects.forEach((project, i) => {
      const stack = L(project.stack).split(", ").slice(0, 4).join(", ");
      const padding = " ".repeat(Math.max(1, 26 - project.slug.length));
      line("  [", span("number", String(i + 1)), "] = ",
        action(`"${project.slug}"`, fileHref(i)), ",",
        span("stack-note", padding + "-- " + stack),
      );
      const row = code.lastElementChild;
      row.classList.add("project-line");
      const link = row.querySelector("a");
      link.setAttribute("aria-label", `${project.slug}: ${L(project.name)}`);
      row.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "mouse" && !tracking.replaying) previewProject(i);
      });
      link.addEventListener("focus", () => previewProject(i));
      row.addEventListener("click", (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.pointerType === "touch" || (TOUCH && event.detail)) {
          event.preventDefault();
        }
        previewProject(i, true);
      });
    });
    projectRows = Array.from(code.querySelectorAll(".project-line"));
    code.append(inspector);
    line("}");
    line();
    typingLine();
    line(keyword("function "), span("field", "lucas.connect"), "()");
    line("  ", keyword("return "), action('"linkedin"', P.linkedin), ", ", h("a", { href: cvUrl(), download: CV_NAMES[state.lang] }, `"${n("resume")}.pdf"`));
    line(keyword("end"));
    line();
    line(keyword("return "), "lucas");
    line();
    // A carreira como saltos de rede (traceroute) fica a um clique da página inicial.
    const links = ["about", "experience", "traceroute", "contact"].map((id) => action(n(id), route(id)));
    line(span("comment", "-- "), links.flatMap((link, i) => i ? ["  /  ", link] : [link]));
    writeSummary(
      P.name,
      h("p", null, L(P.role) + ", " + L(P.location) + "."),
      h("p", null, `${L(job.title)}, ${job.company}, ${T("since", L(job.period).split(" – ")[0])}.`),
      h("p", null, [
        study && `${L(study.title)}, ${study.school} (${study.period}). `,
        C.certifications[0] && `${C.certifications[0].name}. `,
        english && `${L(english.name)}: ${L(english.level)}.`,
      ].filter(Boolean).join("")),
      h("p", null, "Stack: " + Object.values(HOME_STACK).flat().join(", ") + "."),
      h("p", null, L({ pt: `${C.projects.length} projetos, listados abaixo.`, en: `${C.projects.length} projects, listed below.` })),
    );
    hideSyntax(code);
    cascade(code);
    tracking.setSource(state.lang, [
      L({ pt: "Entre em contato", en: "Get in touch" }),
      P.email,
      P.linkedin.replace("https://www.", ""),
    ]);
  }

  // O pacote só percorre o diagrama quando ele aparece na tela.
  function watchFlow(code) {
    const first = code.querySelector(".flow-line");
    if (!first || still() || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      code.querySelectorAll(".flow-line").forEach((row) => row.classList.add("live"));
    }, { threshold: 1 });
    observer.observe(first);
  }

  // O arquivo "abre" linha por linha.
  function cascade(code) {
    if (still()) return;
    code.classList.add("opening");
    code.querySelectorAll(".code-line").forEach((row, i) => row.style.setProperty("--d", `${i * 16}ms`));
    clearTimeout(cascade.timer);
    cascade.timer = setTimeout(() => code.classList.remove("opening"), code.children.length * 16 + 500);
  }

  // Cabeçalho, barra do vim e botões mudam conforme o arquivo aberto.
  function showFile(index) {
    const file = index >= 0 ? "projects/" + C.projects[index].slug + ".lua" : "portfolio.lua";
    $("#file-title").textContent = "-- ── lucas/" + file + " ──";
    $("#file-path").textContent = "~/lucas/" + file;
    $(".source").setAttribute("aria-label", file);
    $("#file-nav").hidden = index < 0;
    browse.hidden = index >= 0;
    $("#file-index").textContent = index >= 0 ? (index + 1) + "/" + C.projects.length : "";
    updateAction();
  }

  function openFile(index) {
    location.hash = index < 0 ? "#home" : fileHref(index);
  }

  function fileFromHash() {
    const match = location.hash.match(/^#editor\/(.+)$/);
    if (!match) return -1;
    let slug = match[1];
    try {
      slug = decodeURIComponent(slug);
    } catch {
      /* mantém como veio */
    }
    return findProject(slug);
  }

  function closePreview() {
    if (projectIndex === -1) return;
    const current = projectRows[projectIndex];
    if (current?.contains(document.activeElement)) document.activeElement.blur();
    current?.classList.remove("selected");
    projectIndex = -1;
    inspector.hidden = true;
    browse.setAttribute("aria-expanded", "false");
    tracking.selectLine(null);
    updateAction();
  }

  function previewProject(index, scroll = false) {
    if (index === projectIndex && index >= 0 && !scroll) return;
    tracking.stopReplay();
    projectRows[projectIndex]?.classList.remove("selected");
    const from = projectIndex;
    projectIndex = (index + C.projects.length) % C.projects.length;
    // Ao trocar de projeto, o texto entra pelo lado da seta usada.
    if (from >= 0 && from !== projectIndex) {
      inspector.style.setProperty("--dir", index < from ? -1 : 1);
      inspector.classList.remove("swap");
      inspector.offsetWidth;
      inspector.classList.add("swap");
    }
    const project = C.projects[projectIndex];
    const row = projectRows[projectIndex];
    row.classList.add("selected");
    $("#project-index").textContent = n("projects") + " " + (projectIndex + 1) + "/" + C.projects.length;
    $("#project-name").textContent = L(project.name);
    $("#project-description").textContent = L(project.bullets)[0];
    $("#project-tech").textContent = L(project.stack);
    $("#open-project").textContent = L({ pt: "Ver detalhes ↵", en: "View details ↵" });
    $("#open-project").href = row.querySelector("a").href;
    inspector.hidden = false;
    browse.setAttribute("aria-expanded", "true");
    tracking.selectLine(row.querySelector("a"));
    if (scroll) inspector.scrollIntoView({ block: "nearest" });
    updateAction();
  }

  browse.addEventListener("click", () => {
    if (projectIndex < 0) previewProject(0, true);
    else closePreview();
  });
  $("#previous-project").addEventListener("click", () => previewProject(projectIndex - 1));
  $("#next-project").addEventListener("click", () => previewProject(projectIndex + 1));
  $("#close-project").addEventListener("click", closePreview);
  $("#previous-file").addEventListener("click", () => openFile(fileIndex - 1));
  $("#next-file").addEventListener("click", () => openFile(fileIndex + 1));
  $("#close-file").addEventListener("click", () => openFile(-1));
  $("#replay").addEventListener("click", () => {
    closePreview();
    $("#code").classList.remove("opening");
    tracking.toggleReplay();
  });
  $("#theme-cycle").addEventListener("click", (event) => cycleTheme(undefined, event.currentTarget));
  // O olho repara nos links de contato: olha para eles e pisca uma vez.
  const CONTACT = 'a[href^="mailto:"], a[href*="linkedin.com"], a[download], #github';
  const lookAt = (event) => {
    const link = event.target.closest?.(CONTACT);
    if (link && !link.contains(event.relatedTarget)) tracking.look(link);
  };
  portfolio.addEventListener("pointerover", lookAt);
  portfolio.addEventListener("focusin", lookAt);
  $(".eye-space").addEventListener("click", (event) => {
    cycleTheme(undefined, event.currentTarget);
    tracking.blink();
  });

  function cycleTheme(color, from = $("#execute")) {
    setTheme(color || nextTheme(state.theme), from);
  }

  function updateEditorTheme() {
    portfolio.dataset.palette = state.theme;
    exInput.placeholder = "colorscheme " + state.theme;
  }

  function renderPortfolio() {
    updateEditorTheme();
    $(".editor-header h1 .sr-only").textContent = `${P.name}, ${L(P.role)}`;
    // Currículo e e-mail no cabeçalho: o que um recrutador procura primeiro.
    Object.assign($("#header-cv"), { href: cvUrl(), download: CV_NAMES[state.lang], textContent: L({ pt: "currículo ↓", en: "resume ↓" }) });
    Object.assign($("#header-email"), { href: "mailto:" + P.email, textContent: "email" });
    $("#header-cv").setAttribute("aria-label", L({ pt: "Baixar currículo (PDF)", en: "Download resume (PDF)" }));
    $("#theme-cycle").textContent = ":" + L({ pt: "tema", en: "theme" });
    $("#change-language").textContent = otherLang();
    $("#change-language").setAttribute("aria-label", T("langToggle"));
    exInput.setAttribute("aria-label", T("input"));
    browse.textContent = "↑↓ " + n("projects");
    $("#close-file").textContent = L({ pt: "esc voltar", en: "esc back" });
    $("#previous-file").setAttribute("aria-label", T("prev"));
    $("#next-file").setAttribute("aria-label", T("nextProject"));
    $("#previous-project").setAttribute("aria-label", T("prev"));
    $("#next-project").setAttribute("aria-label", T("nextProject"));
    $("#close-project").setAttribute("aria-label", L({ pt: "Fechar", en: "Close" }));
    const eye = $(".eye-space");
    eye.title = L({ pt: "Mudar o tema", en: "Change theme" });
    eye.setAttribute("aria-label", eye.title);
    renderSource();
    updateAction();
  }

  $("#change-language").addEventListener("click", () => {
    setLang(otherLang());
    renderPortfolio();
  });

  function updateAction() {
    const value = exInput.value.trimStart().replace(/^:/, "");
    // Com o campo vazio, enter faz o próximo passo natural: ver os projetos,
    // abrir o selecionado ou, dentro de um arquivo, ir para o próximo.
    const idle = fileIndex >= 0 ? L({ pt: "próximo", en: "next" }) : projectIndex >= 0 ? L({ pt: "abrir", en: "open" }) : n("projects");
    $("#ex-action").textContent = ":" + (value ? T("run").toLowerCase() : idle);
    suggestion = "";
    if (value) {
      const { before, candidates } = completionOptions(value);
      const [candidate] = candidates;
      if (candidate && norm(before + candidate) !== norm(value)) suggestion = before + candidate;
    }
    $("#completion").textContent = suggestion ? "Tab → " + suggestion : "";
    $("#completion").hidden = !suggestion;
  }

  function fillCommand(text) {
    exInput.value = text;
    exInput.setSelectionRange(text.length, text.length);
    updateAction();
  }

  $("#completion").addEventListener("click", () => {
    fillCommand(suggestion);
    exInput.focus({ preventScroll: true });
  });
  exInput.addEventListener("input", () => {
    if (projectIndex >= 0) closePreview();
    updateAction();
  });
  exInput.addEventListener("focus", closePreview);
  exInput.addEventListener("paste", pasteAsOneLine);
  $("#ex-form").addEventListener("submit", (event) => {
    event.preventDefault();
    tracking.stopReplay();
    const command = exInput.value.trim().replace(/^:/, "");
    fillCommand("");
    const [name, color] = command.toLowerCase().split(/\s+/);
    const changeColor = ["theme", "tema", "colorscheme"].includes(name);
    const target = ["e", "edit"].includes(name) && color ? findProject(color) : -1;
    if (fileIndex >= 0 && ["q", "q!", "quit", "wq", "x"].includes(name)) {
      openFile(-1);
    } else if (target >= 0) {
      openFile(target);
    } else if (!command) {
      if (fileIndex >= 0) openFile(fileIndex + 1);
      else if (projectIndex >= 0) $("#open-project").click();
      else previewProject(0, true);
    } else if (changeColor && (!color || THEMES[color])) {
      cycleTheme(color);
    } else {
      pendingCommand = command;
      location.hash = "terminal";
    }
  });

  function pressEditorKey(key) {
    tracking.stopReplay();
    if (fileIndex >= 0 && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(key)) {
      openFile(fileIndex + (key === "ArrowUp" || key === "ArrowLeft" ? -1 : 1));
    } else if (key === "Escape") {
      if (fileIndex >= 0 && !exInput.value) openFile(-1);
      closePreview();
      fillCommand("");
      exInput.blur();
    } else if (key === "ArrowUp" || key === "ArrowDown") {
      const direction = key === "ArrowDown" ? 1 : -1;
      const index = projectIndex < 0 ? (direction > 0 ? 0 : -1) : projectIndex + direction;
      previewProject(index, true);
    } else if (key === "Enter") {
      if (projectIndex >= 0) $("#open-project").click();
      else $("#ex-form").requestSubmit();
    } else if (key === "Tab") {
      if (suggestion) fillCommand(suggestion);
    } else {
      closePreview();
      const start = exInput.selectionStart;
      const end = exInput.selectionEnd;
      const erase = key === "Backspace";
      const from = erase && start === end ? Math.max(0, start - 1) : start;
      exInput.setRangeText(erase ? "" : key, from, end, "end");
      updateAction();
    }
  }

  document.addEventListener("keydown", (event) => {
    if (portfolio.hidden || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
    const key = event.key;
    if (event.target.closest("a, button") && ["Enter", " "].includes(key)) return;
    if (key === "Tab" && suggestion && !event.shiftKey && event.target === exInput) {
      event.preventDefault();
      pressEditorKey(key);
    } else if (
      key === "Escape" ||
      (["ArrowUp", "ArrowDown"].includes(key) && !exInput.value) ||
      (["ArrowLeft", "ArrowRight"].includes(key) && fileIndex >= 0 && !exInput.value)
    ) {
      event.preventDefault();
      pressEditorKey(key);
      if (projectIndex >= 0) projectRows[projectIndex].querySelector("a").focus({ preventScroll: true });
    } else if (key === "Enter" && event.target !== exInput) {
      event.preventDefault();
      pressEditorKey(key);
    } else if (key.length === 1 && event.target !== exInput) {
      exInput.focus({ preventScroll: true });
      if (key === ":") event.preventDefault();
    }
  });

  let started = false;
  // Troca de modo (editor ↔ terminal) e de arquivo ganham uma transição; a
  // primeira exibição não.
  let viewShown = false;
  function showView() {
    const command = pendingCommand || commandFromHash();
    pendingCommand = "";
    const showTerminal = location.hash === "#terminal" || Boolean(command);
    const apply = () => applyView(command, showTerminal);
    const modeChange = viewShown && showTerminal !== portfolio.hidden;
    const file = showTerminal ? fileIndex : fileFromHash();
    const fileChange = viewShown && !showTerminal && !portfolio.hidden && file !== fileIndex;
    viewShown = true;
    if (modeChange) transition("mode", apply);
    else if (fileChange) fileTransition(apply, file, fileIndex);
    else apply();
  }

  // Lista → arquivo: o nome do projeto na lista vira o título do arquivo (e o
  // contrário na volta). Entre arquivos, o título só se transforma.
  function fileTransition(update, to, from) {
    if (still() || !document.startViewTransition) return update();
    const title = $("#file-title");
    const link = (i) => projectRows[i]?.querySelector("a");
    const tag = (el) => el && (el.style.viewTransitionName = "file-title");
    title.style.viewTransitionName = "";
    tag(from < 0 && link(to) ? link(to) : title);
    const t = transition("file", () => {
      update();
      title.style.viewTransitionName = "";
      tag(to < 0 && link(from) ? link(from) : title);
    });
    t?.finished.finally(() => {
      if (transition.current !== t) return;
      title.style.viewTransitionName = "";
      projectRows.forEach((row) => (row.querySelector("a").style.viewTransitionName = ""));
    });
  }

  function applyView(command, showTerminal) {
    const returningHome = portfolio.hidden;
    portfolio.hidden = showTerminal;
    terminal.hidden = !showTerminal;
    tracking.setVisible(!showTerminal);
    if (!showTerminal) {
      const file = fileFromHash();
      const from = fileIndex;
      fileIndex = file;
      if (returningHome || file !== from) renderPortfolio();
      if (location.hash === "#home" || file !== from) window.scrollTo(0, 0);
      // Ao sair de um projeto, a linha dele fica selecionada na lista.
      if (!returningHome && file < 0 && from >= 0) previewProject(from, true);
      return;
    }

    metaTheme.content = THEMES[state.theme];
    if (!started) {
      started = true;
      const ready = command ? Promise.resolve() : boot();
      ready.then(() => {
        welcome();
        if (command && !terminal.hidden) submit(command, { gesture: false });
      });
    } else if (command) {
      submit(command, { gesture: false });
    }
    if (!TOUCH) input.focus({ preventScroll: true });
  }

  setTheme(state.theme);
  applyLang();
  updateClock();
  setInterval(updateClock, 15000);
  if (window.ResizeObserver) new ResizeObserver(() => { placeTabMark(false); fadeTabs(); }).observe(windowsEl);
  window.addEventListener("hashchange", showView);
  showView();
})();
