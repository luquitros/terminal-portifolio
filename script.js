const profile = {
  name: "Lucas Bandeira",
  role: "Desenvolvedor Full Stack",
  location: "Imperatriz, Brasil",
  email: "lucas_bandeirafreitas@outlook.com",
  github: "https://github.com/luquitros",
  linkedin: "www.linkedin.com/in/lucasbandeirafre",
  bio: "Crio interfaces rápidas, APIs organizadas e experiências digitais com atenção aos detalhes.",
  skills: ["JavaScript", "TypeScript", "React", "Node.js", "CSS", "Git"],
  projects: [
    {
      name: "terminal-portfolio",
      description: "Portfolio interativo inspirado em uma experiência CLI.",
      link: "https://github.com/seu-usuario/terminal-portfolio",
    },
    {
      name: "api-dashboard",
      description: "Painel para visualizar métricas, filtros e integrações.",
      link: "https://github.com/seu-usuario/api-dashboard",
    },
    {
      name: "letterboxd",
      description:
        "dashboard pessoal do Letterboxd com mapa de paises de producao e estatisticas.",
      link: "https://github.com/luquitros/letterboxd",
    },
  ],
};

const pad = (str, len) => str.slice(0, len).padEnd(len);

const ascii = [
  "  ╭────────────────────────────────────────╮",
  "  │                                        │",
  "  │  $ whoami                              │",
  `  │  ${pad(profile.name, 38)}│`,
  "  │                                        │",
  "  │  $ cat role.txt                        │",
  `  │  ${pad(profile.role, 38)}│`,
  "  │                                        │",
  "  ╰────────────────────────────────────────╯",
].join("\n");

const cmdMeta = {
  help: "lista todos os comandos disponíveis",
  sobre: "quem eu sou",
  skills: "tecnologias e ferramentas",
  projetos: "projetos em destaque",
  contato: "links e formas de contato",
  whoami: "identidade do usuário atual",
  ls: "alias para help",
  date: "data e hora atual",
  echo: "imprime texto na tela",
  banner: "volta ao banner do topo",
  repo: "abre o GitHub em nova aba",
  curriculo: "abre o currículo em nova aba",
  clear: "limpa o terminal",
};

// DOM
const screen = document.querySelector("#screen");
const output = document.querySelector("#output");
const form = document.querySelector("#command-form");
const input = document.querySelector("#command-input");
const clock = document.querySelector("#clock");
const asciiEl = document.querySelector(".ascii");

// State
let cmdHistory = [];
let historyIdx = -1;

// Init
asciiEl.textContent = ascii;
updateClock();
setInterval(updateClock, 1000);

write([
  line(
    `Sessão iniciada em ${new Date().toLocaleString("pt-BR", { dateStyle: "long", timeStyle: "short" })}`,
    "dim",
  ),
  line(""),
  line("Bem-vindo ao meu portfolio interativo!", "accent"),
  helpHint(),
  sep(),
]);

// Events
form.addEventListener("submit", handleSubmit);
screen.addEventListener("click", () => input.focus());

input.addEventListener("keydown", (e) => {
  if (e.key === "ArrowUp") {
    e.preventDefault();
    if (historyIdx < cmdHistory.length - 1) {
      historyIdx++;
      input.value = cmdHistory[historyIdx];
      setTimeout(
        () => input.setSelectionRange(input.value.length, input.value.length),
        0,
      );
    }
  } else if (e.key === "ArrowDown") {
    e.preventDefault();
    if (historyIdx > 0) {
      historyIdx--;
      input.value = cmdHistory[historyIdx];
    } else {
      historyIdx = -1;
      input.value = "";
    }
  } else if (e.key === "Tab") {
    e.preventDefault();
    const partial = input.value.toLowerCase().trim();
    if (!partial) return;
    const matches = Object.keys(cmdMeta).filter((c) => c.startsWith(partial));
    if (matches.length === 1) {
      input.value = matches[0];
    } else if (matches.length > 1) {
      write([line(matches.join("   "), "dim")]);
    }
  }
});

function handleSubmit(e) {
  e.preventDefault();
  const raw = input.value.trim();
  input.value = "";
  if (!raw) return;

  cmdHistory.unshift(raw);
  historyIdx = -1;

  write([line(`[guest@portfolio ~] $ ${raw}`, "command-row")]);

  const parts = raw.split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const args = parts.slice(1).join(" ");
  const handler = commands[cmd];

  if (!handler) {
    write([line(`bash: ${cmd}: command not found`, "error"), helpHint()]);
    return;
  }

  const result = handler.run(args);
  if (result?.length) write(result);
}

// Commands
const commands = {
  help: {
    run: () => [
      line("Comandos disponíveis:", "accent"),
      definitionList(Object.entries(cmdMeta)),
      sep(),
      line("↑ ↓  histórico de comandos   Tab  autocompletar", "dim"),
    ],
  },
  ls: { run: () => commands.help.run() },
  sobre: {
    run: () => [
      line(profile.name, "accent"),
      line(profile.role, "dim"),
      sep(),
      definitionList([
        ["Local", profile.location],
        ["Bio", profile.bio],
      ]),
    ],
  },
  whoami: {
    run: () => [line("guest", "success")],
  },
  skills: {
    run: () => [
      line("Stack:", "accent"),
      ...profile.skills.map((s) => line(`  ›  ${s}`)),
    ],
  },
  projetos: {
    run: () => [
      line("Projetos em destaque:", "accent"),
      ...profile.projects.flatMap((p, i) => [
        ...(i > 0 ? [sep()] : []),
        line(p.name, "accent"),
        line(`  ${p.description}`),
        linkLine(`  ↗  ${p.link}`, p.link),
      ]),
    ],
  },
  contato: {
    run: () => [
      line("Contato:", "accent"),
      definitionList([
        ["E-mail", profile.email],
        ["GitHub", profile.github],
        ["LinkedIn", profile.linkedin],
      ]),
    ],
  },
  repo: {
    run: () => {
      window.open(profile.github, "_blank", "noopener,noreferrer");
      return [line("↗  Abrindo GitHub em nova aba...", "success")];
    },
  },
  date: {
    run: () => [
      line(
        new Date().toLocaleString("pt-BR", {
          dateStyle: "full",
          timeStyle: "medium",
        }),
      ),
    ],
  },
  echo: {
    run: (args) => [line(args ?? "")],
  },
  banner: {
    run: () => {
      asciiEl.scrollIntoView({ behavior: "smooth" });
      return [line("↑  Banner exibido no topo.", "dim")];
    },
  },
  curriculo: {
    run: () => {
      window.open("https://drive.google.com/file/d/1zGAiuqzoSB2SAqzn1YGVZQc9bnlfVa5-/view?usp=sharing", "_blank", "noopener,noreferrer");
      return [line("↗  Abrindo currículo em nova aba...", "success")];
    },
  },
  clear: {
    run: () => {
      output.innerHTML = "";
      return [];
    },
  },
};

// Helpers
function write(nodes) {
  const frag = document.createDocumentFragment();
  nodes.filter(Boolean).forEach((n) => frag.append(n));
  output.append(frag);
  screen.scrollTop = screen.scrollHeight;
}

function line(text, variant = "") {
  const p = document.createElement("p");
  p.className = `line${variant ? ` line--${variant}` : ""}`;
  p.textContent = text;
  return p;
}

function sep() {
  const hr = document.createElement("hr");
  hr.className = "separator";
  return hr;
}

function helpHint() {
  const p = document.createElement("p");
  p.className = "line line--dim";
  p.append("Digite ");
  const s = document.createElement("strong");
  s.textContent = "help";
  p.append(s, " para ver os comandos disponíveis.");
  return p;
}

function linkLine(text, href) {
  const p = document.createElement("p");
  p.className = "line";
  const a = document.createElement("a");
  a.className = "link";
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.textContent = text;
  p.append(a);
  return p;
}

function definitionList(items) {
  const dl = document.createElement("dl");
  dl.className = "grid";
  items.forEach(([term, desc]) => {
    const dt = document.createElement("dt");
    const dd = document.createElement("dd");
    dt.textContent = term;
    dd.textContent = desc;
    dl.append(dt, dd);
  });
  return dl;
}

function updateClock() {
  clock.textContent = new Date().toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}
