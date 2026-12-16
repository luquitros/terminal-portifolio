# Terminal Portfolio

Portfólio de **Lucas Bandeira de Freitas** (Cloud & Infraestrutura de TI) em formato de terminal: uma sessão tmux em tela cheia com shell, painel de resumo e abas clicáveis. Sem dependências e sem etapa de build.

## Como abrir

Abra `index.html` no navegador ou sirva a pasta:

```bash
python3 -m http.server 8000
# http://localhost:8000
```

## Publicar no GitHub Pages

No repositório: **Settings → Pages → Build and deployment → Deploy from a branch**, escolha `main` e a pasta `/ (root)`. O site fica em `https://luquitros.github.io/terminal-portifolio/`.

## Como atualizar o conteúdo

Todo o texto fica em `js/content.js`, em português e inglês (`{ pt: "...", en: "..." }`): perfil, experiência, skills, projetos, formação, certificações, idiomas e as mensagens do boot.

Na página inicial, o `portfolio.lua` mostra o cargo atual, a formação em andamento, a primeira certificação e o nível de inglês, lidos de `experience`, `education`, `certifications` e `languages`. Ao atualizar esses campos, a página inicial acompanha.

O tempo "em TI" mostrado no `neofetch` e no `uptime` é contado a partir do campo `start` (ano-mês) do cargo atual em `experience`. Ao trocar de emprego, atualize esse campo.

A imagem de prévia dos links (LinkedIn, WhatsApp etc.) é `assets/og-image.png` (1200×630). As tags `og:url`, `og:image` e `canonical` em `index.html` apontam para `https://luquitros.github.io/terminal-portifolio/`; se o endereço mudar, atualize as três.

O currículo principal é o em português (`assets/cv/lucas-bandeira-de-freitas-cv-pt.pdf`); a versão em inglês fica em `assets/cv/lucas-bandeira-de-freitas-cv-en.pdf`. Para atualizar, substitua o arquivo mantendo o nome.

## Comandos

| Portfólio | Arquivos | Extras | Terminal |
| --- | --- | --- | --- |
| `sobre` / `about` | `ls` | `neofetch` | `help` |
| `experiência` / `experience` | `cd` | `repos` (API do GitHub) | `idioma` / `lang` |
| `skills` | `cat` | `traceroute` | `tema` / `theme` |
| `projetos [n]` / `projects [n]` | `tree` | `abrir` / `open` | `histórico` / `history` |
| `formação` / `education` | `pwd` | `copiar` / `copy` | `limpar` / `clear` |
| `contato` / `contact` | `grep <termo>` | `changelog` | `date`, `echo`, `whoami`, `uname`, `uptime`, `banner` |
| `currículo` / `resume` | | | |
| `vaga <texto>` / `job <text>` | | | |

Os comandos funcionam nos dois idiomas, com ou sem acento. Também há alguns easter eggs (`sudo`, `exit`, `rm`, `ping`).

### Atalhos

- `↑` `↓`: comandos anteriores (salvos no navegador)
- `Tab`: completa comandos, arquivos e argumentos
- `Ctrl+L`: limpa a tela · `Ctrl+C`: cancela a linha · `!!`: repete o último comando
- `Ctrl+B` + `0`–`6`: troca de aba, como no tmux (`n` e `p` vão para a próxima e a anterior)

### Links diretos

Cada seção tem um endereço próprio: `#experiencia`, `#projetos/4`, `#contact`... O idioma é detectado pelo navegador e pode ser forçado com `?lang=en` ou `?lang=pt`.

Na página inicial, cada projeto abre como um arquivo `.lua` no próprio editor, em `#editor/<slug>` (por exemplo `#editor/iot-messaging`). Lá, `↑` `↓` (ou `←` `→`) trocam de projeto e `Esc` ou `:q` voltam para `portfolio.lua`; `:e 3` abre um projeto pelo número ou nome.

### Busca e triagem de vaga

- `grep <termo>` procura em todos os arquivos do portfólio, sem diferenciar acento nem maiúscula, e mostra `arquivo:linha` com o trecho destacado. Clicar no arquivo abre com `cat`.
- `vaga <descrição>` (ou `job`) é para quem está contratando: cole a descrição da vaga inteira depois do comando (texto com várias linhas vira uma linha só). O site lista os termos técnicos que reconheceu, na ordem da vaga, e separa em ✓ (aparece no portfólio, com os arquivos de evidência) e · (não aparece). Clicar num termo ✓ roda o `grep` que mostra as linhas que o comprovam.
- Na página inicial, a linha 4 do `portfolio.lua` (`-- recrutando? compare uma vaga com este portfólio →`) leva a `#vaga`. Sem texto, o comando explica o uso e já deixa `vaga ` escrito na linha de comando: basta colar a descrição. Colar texto com várias linhas no campo `:` da página inicial também funciona.

A lista de termos e sinônimos fica em `TERMS`, em `js/terminal.js`: cada entrada tem o rótulo, as palavras que contam na vaga e, quando diferem, as palavras que contam como evidência (por exemplo, `pfSense` comprova "Firewall", mas "versão em inglês" do site não comprova "Inglês"). O comando nunca inventa: a evidência é sempre um trecho do próprio conteúdo de `js/content.js`.

### Projetos como runbook

Em `js/content.js`, um projeto pode ter `flow`: o diagrama do fluxo, uma etapa por linha (linhas recuadas são as setas; texto depois de dois espaços é anotação). Ele aparece como `project.flow` no arquivo do projeto e no `projetos <n>` do terminal, e vira uma frase ("Fluxo: a → b → c") para leitores de tela. Hoje os dois projetos de infraestrutura têm um.

### Temas

Terminal e página inicial usam a mesma paleta. Sem uma escolha salva, o site segue o sistema: `carbon` (escuro) ou `paper` (claro). O botão de tema, o clique no olho e `Enter` vazio alternam entre os dois; `petrol`, `graphite` e `phosphor` continuam disponíveis com `tema <nome>` no terminal ou `:colorscheme <nome>` no editor.

## Estrutura

```
index.html          estrutura da página (painéis tmux e barra de status)
styles.css          temas do terminal (carbon, paper, petrol, graphite, phosphor) e layout
portfolio.css       página inicial (editor): paletas e layout
motion.css          animações (respeitam prefers-reduced-motion e o botão "pausar")
js/content.js       conteúdo do CV em PT/EN
js/terminal.js      motor do terminal: comandos, arquivos virtuais, histórico
assets/cv/          currículo em PDF (pt principal, en alternativo)
assets/fonts/       IBM Plex Mono (licença SIL OFL 1.1 em OFL.txt)
assets/og-image.png prévia dos links compartilhados (1200×630)
```
