const profile = {
  name: "Seu Nome",
  role: "Desenvolvedor Full Stack",
  location: "Brasil",
  email: "seu.email@exemplo.com",
  github: "https://github.com/seu-usuario",
  linkedin: "https://linkedin.com/in/seu-usuario",
  bio:
    "Crio interfaces rapidas, APIs organizadas e experiencias digitais com atencao aos detalhes.",
  skills: ["JavaScript", "TypeScript", "React", "Node.js", "CSS", "Git"],
  projects: [
    {
      name: "terminal-portfolio",
      description: "Portfolio interativo inspirado em uma experiencia CLI.",
      link: "https://github.com/seu-usuario/terminal-portfolio",
    },
    {
      name: "api-dashboard",
      description: "Painel para visualizar metricas, filtros e integracoes.",
      link: "https://github.com/seu-usuario/api-dashboard",
    },
    {
      name: "micro-saas",
      description: "Aplicacao SaaS enxuta com autenticacao e pagamentos.",
      link: "https://github.com/seu-usuario/micro-saas",
    },
  ],
};

const ascii = String.raw`
          ,---------------------------,
          |  ,---------------------,  |
          |  |      Hello          |  |
          |  |      World!         |  |
          |  |      CLI is cool!   |  |
          |  '---------------------'  |
          '-------------[]------------'
             /_____________________\
        ,-----------------------------,
       /  [] [] []              ____ /|
      /_____________________________/ |
      |  ___   ___   ___   ___      | |
      | |   | |   | |   | |   |     | /
      | |___| |___| |___| |___|     |/
      '-----------------------------'
   ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
`;

const commands = {
  help: {
    run: () => [
      line("Comandos disponiveis:", "accent"),
      definitionList([
        ["sobre", "quem sou eu"],
        ["skills", "tecnologias e ferramentas"],
        ["projetos", "projetos em destaque"],
        ["contato", "links e e-mail"],
        ["repo", "abre o GitHub"],
        ["clear", "limpa o terminal"],
      ]),
    ],
  },
  sobre: {
    run: () => [
      line(`${profile.name} - ${profile.role}`, "accent"),
      definitionList([
        ["Local", profile.location],
        ["Bio", profile.bio],
        ["Foco", "Produtos web, automacoes e interfaces bem acabadas."],
      ]),
    ],
  },
  skills: {
    run: () => [line(profile.skills.join("  |  "), "accent")],
  },
  projetos: {
    run: () =>
      profile.projects.flatMap((project) => [
        line(project.name, "accent"),
        line(`  ${project.description}`),
        linkLine(`  ${project.link}`, project.link),
      ]),
  },
  contato: {
    run: () => [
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
      return [line("Abrindo GitHub...", "accent")];
    },
  },
  clear: {
    run: () => {
      output.innerHTML = "";
      return [];
    },
  },
};

const screen = document.querySelector("#screen");
const output = document.querySelector("#output");
const form = document.querySelector("#command-form");
const input = document.querySelector("#command-input");
const clock = document.querySelector("#clock");

document.querySelector(".ascii").textContent = ascii;
updateClock();
setInterval(updateClock, 1000);

write([
  line("Bem vindo ao meu portfolio interativo!"),
  helpLine(),
]);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const rawCommand = input.value.trim();
  input.value = "";

  if (!rawCommand) {
    return;
  }

  write([line(`[# guest@portfolio.local ~] $ ${rawCommand}`, "command-row")]);

  const command = rawCommand.toLowerCase();
  const handler = commands[command];

  if (!handler) {
    write([
      line(`Comando nao encontrado: ${rawCommand}`, "error"),
      helpLine(),
    ]);
    return;
  }

  write(handler.run());
});

screen.addEventListener("click", () => input.focus());

function write(nodes) {
  const fragment = document.createDocumentFragment();
  nodes.filter(Boolean).forEach((node) => fragment.append(node));
  output.append(fragment);
  screen.scrollTop = screen.scrollHeight;
}

function line(text, variant = "") {
  const p = document.createElement("p");
  p.className = `line ${variant ? `line--${variant}` : ""}`;
  p.textContent = text;
  return p;
}

function helpLine() {
  const p = document.createElement("p");
  p.className = "line";
  p.append("Para uma lista de comandos, escreva ");
  const strong = document.createElement("strong");
  strong.textContent = "help";
  p.append(strong, ".");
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

  items.forEach(([term, description]) => {
    const dt = document.createElement("dt");
    const dd = document.createElement("dd");
    dt.textContent = term;
    dd.textContent = description;
    dl.append(dt, dd);
  });

  return dl;
}

function updateClock() {
  const now = new Date();
  clock.textContent = now.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
}
