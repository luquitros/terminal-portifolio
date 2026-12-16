// A typographic eye and two wireframe hands. All positions are local to the page.
function createTracking(root, pressEditorKey) {
  const canvas = root.querySelector("#tracking");
  const ctx = canvas.getContext("2d");
  const motion = root.querySelector("#motion");
  const keyboard = root.querySelector("#keys");
  const position = root.querySelector("#position");
  const replayButton = root.querySelector("#replay");
  const mode = root.querySelector(".mode");
  const command = root.querySelector("#ex-input");
  const rows = [
    ["esc", ..."1234567890-=", "←"],
    ["tab", ..."qwertyuiop[]"],
    [..."asdfghjkl;'", "↵"],
    [..."zxcvbnm,./", "↑", "↓"],
    [" "],
  ];
  const special = { "←": "Backspace", "↵": "Enter", "↑": "ArrowUp", "↓": "ArrowDown", esc: "Escape", tab: "Tab" };
  const keys = new Map();
  for (const row of rows) {
    const group = document.createElement("div");
    group.className = "key-row";
    for (const value of row) {
      const key = document.createElement("button");
      const input = special[value] || value;
      key.type = "button";
      key.tabIndex = -1;
      key.textContent = value;
      key.setAttribute("aria-label", value === " " ? "Space" : input);
      key.addEventListener("pointerdown", (event) => event.preventDefault());
      key.addEventListener("pointerenter", (event) => {
        if (!paused && !replay && event.pointerType === "mouse") react(input);
      });
      key.addEventListener("click", () => {
        pressEditorKey(input);
        react(input);
      });
      group.append(key);
      keys.set(input, key);
    }
    keyboard.append(group);
  }

  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let paused = REDUCED;
  let visible = false;
  let language = "pt";
  let messages = [];
  let phrase = 0;
  let length = 0;
  let deleting = false;
  let timer;
  let activeKey;
  let pointer;
  let ink;
  let eye;
  let board;
  let origin;
  let typing;
  let caret;
  let lineNumber;
  let frame;
  let selection;
  let replay;
  let eyelid = 1;
  // After one full round of phrases without input, typing rests on the first phrase.
  let rounds = 0;
  let resting = false;
  let eyeCache = null;
  let blinkFrame;
  let blinkTimer;
  let releaseTimer;
  let handFrame;
  const handPoses = new Map();

  function rect(element) {
    const box = element.getBoundingClientRect();
    return { x: box.left + scrollX, y: box.top + scrollY, w: box.width, h: box.height };
  }

  function refresh() {
    if (!visible || !caret) return;
    eyeCache = null;
    origin = canvas.getBoundingClientRect();
    const scale = Math.min(2, window.devicePixelRatio);
    canvas.width = origin.width * scale;
    canvas.height = origin.height * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    eye = rect(root.querySelector(".eye-space"));
    board = rect(keyboard);
    const style = getComputedStyle(root);
    ink = style.getPropertyValue("--ink").trim();
    handPoses.clear();
    draw();
  }

  function line(points, opacity = 0.6, dashed = false) {
    ctx.beginPath();
    ctx.setLineDash(dashed ? [3, 4] : []);
    ctx.globalAlpha = opacity;
    ctx.lineWidth = 0.75;
    ctx.strokeStyle = ink;
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function box(x, y, w, h, alpha) {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.7;
    ctx.strokeRect(x, y, w, h);
  }

  function label(text, x, y) {
    ctx.globalAlpha = 0.88;
    ctx.font = '10px "IBM Plex Mono", monospace';
    ctx.fillStyle = ink;
    ctx.fillText(text, x, y);
  }

  // Tempo até o DOM ficar pronto nesta visita (PerformanceNavigationTiming).
  function loadTime() {
    if (!loadTime.value) {
      const nav = performance.getEntriesByType?.("navigation")[0];
      const ms = nav && nav.domContentLoadedEventEnd;
      if (!ms) return "…";
      loadTime.value = ms < 1000 ? Math.round(ms) + "ms" : (ms / 1000).toFixed(2) + "s";
    }
    return loadTime.value;
  }

  const EYE_GLYPHS = "lucas.portfolio{}[]local:network()_0123456789";

  // Glyph and base brightness of one cell of the eye, before the iris is applied.
  function eyeCell(row, col) {
    const edge = Math.abs(row / (14 * eyelid)) + (col / 39) ** 2;
    if (edge > 1) return null;
    const noise = (Math.sin(row * 73 + col * 137) + 1) / 2;
    const index = (col + 39 + (row + 14) * 17) % EYE_GLYPHS.length;
    return { noise, glyph: EYE_GLYPHS[index], alpha: (0.19 + noise * 0.26) * Math.min(1, (1 - edge) * 5) };
  }

  // The open eye without its iris barely changes, so it is drawn once and reused;
  // each frame only repaints the cells around the pupil.
  function eyeLayer(cx, cy, cell, font) {
    const scale = Math.min(2, window.devicePixelRatio);
    const key = [cx, cy, cell, ink, scale].join("|");
    if (eyeCache?.key === key) return eyeCache;
    const x0 = Math.floor((cx - 41 * cell) * scale) / scale;
    const y0 = Math.floor((cy - 25 * cell) * scale) / scale;
    const w = 84 * cell;
    const h = 50 * cell;
    const sheet = document.createElement("canvas");
    sheet.width = Math.ceil(w * scale);
    sheet.height = Math.ceil(h * scale);
    const pen = sheet.getContext("2d");
    pen.setTransform(scale, 0, 0, scale, -x0 * scale, -y0 * scale);
    pen.font = font;
    pen.fillStyle = ink;
    for (let row = -14; row <= 14; row++) {
      for (let col = -39; col <= 39; col++) {
        const base = eyeCell(row, col);
        if (!base) continue;
        pen.globalAlpha = base.alpha;
        pen.fillText(base.glyph, cx + col * cell, cy + row * cell * 1.52);
      }
    }
    eyeCache = { key, sheet, x0, y0, w: sheet.width / scale, h: sheet.height / scale };
    return eyeCache;
  }

  function drawEye(target) {
    const wide = eye.x > board.x;
    const width = Math.min(eye.w * 0.68, eye.h * 1.82, 310);
    const cx = eye.x + eye.w * (wide ? 0.41 : 0.47);
    const cy = eye.y + eye.h / 2;
    const dx = target.x - cx;
    const dy = target.y - cy;
    const distance = Math.max(Math.hypot(dx, dy), width * 0.45);
    const px = cx + width * 0.155 * dx / distance;
    const py = cy + width * 0.09 * dy / distance * eyelid;
    const radius = width * 0.116;
    const cell = width / 78;
    const font = (cell * 1.68) + 'px "IBM Plex Mono", monospace';
    const rowHeight = cell * 1.52;

    // The eyelids taper at the corners. Vary glyph density across the iris.
    const paint = (row, col) => {
      const base = eyeCell(row, col);
      if (!base) return;
      const x = cx + col * cell;
      const y = cy + row * rowHeight;
      const depth = Math.hypot(x - px, y - py) / radius;
      const glint = Math.hypot(x - px + radius * 0.38, y - py + radius * 0.4) < radius * 0.16;
      if (depth < 0.55 && !glint) return;
      let intensity = base.alpha;
      if (depth < 1.1) intensity = 0.4 + 0.5 * base.noise;
      if (depth < 0.65 || glint) intensity = 1;
      ctx.globalAlpha = intensity;
      ctx.fillText(glint ? "█" : base.glyph, x, y);
    };

    if (eyelid < 1) {
      ctx.font = font;
      ctx.fillStyle = ink;
      for (let row = -14; row <= 14; row++) {
        for (let col = -39; col <= 39; col++) paint(row, col);
      }
    } else {
      const layer = eyeLayer(cx, cy, cell, font);
      ctx.globalAlpha = 1;
      ctx.drawImage(layer.sheet, layer.x0, layer.y0, layer.w, layer.h);
      // Swap the cached cells around the pupil for the iris. The clip is wider than
      // the iris so whole glyphs are replaced, and every cell reaching into it is redrawn.
      const reach = radius * 1.1 + cell * 3;
      const span = reach + cell * 2;
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, reach, 0, Math.PI * 2);
      ctx.clip();
      ctx.clearRect(px - reach, py - reach, reach * 2, reach * 2);
      ctx.font = font;
      ctx.fillStyle = ink;
      const rowFrom = Math.max(-14, Math.floor((py - span - cy) / rowHeight));
      const rowTo = Math.min(14, Math.ceil((py + span - cy) / rowHeight));
      const colFrom = Math.max(-39, Math.floor((px - span - cx) / cell));
      const colTo = Math.min(39, Math.ceil((px + span - cx) / cell));
      for (let row = rowFrom; row <= rowTo; row++) {
        for (let col = colFrom; col <= colTo; col++) {
          if (Math.hypot(col * cell + cx - px, row * rowHeight + cy - py) <= span) paint(row, col);
        }
      }
      ctx.restore();
    }
    box(px - radius, py - radius * eyelid, radius * 2, radius * 2 * eyelid, 0.52);
    const anchor = [cx + width * 0.33, cy - width * 0.13];
    const right = Math.min(origin.width - 100, cx + width * 0.56);
    const top = cy - width * 0.24;
    line([anchor, [right - 3, top]], 0.42);
    // Telemetria de verdade: o olho é o watchdog da página.
    label("['watchdog']:ok", right, top + 2);
    label("load " + loadTime(), right, top + 15);
    label((px / origin.width).toFixed(3) + " " + (py / origin.height).toFixed(3), right, top + 28);
    return [px, py];
  }

  function drawHand(side, key) {
    const unit = board.w / 14;
    const middle = board.x + board.w / 2;
    const closest = key && (key.x < middle ? -1 : 1) === side;
    const rest = middle + side * unit * 2.45;
    const shift = closest ? Math.max(-0.55, Math.abs(key.x - middle) / unit - 4) : 0;
    const goalX = rest + side * shift * unit;
    const lift = closest ? Math.min(0, key.y - board.y - 1.8 * unit) : 0;
    const goalY = board.y + unit * (side < 0 ? 5.1 : 4.7) + lift;
    const pose = handPoses.get(side) || { x: goalX, y: goalY };
    const moving = Math.abs(goalX - pose.x) + Math.abs(goalY - pose.y) > 0.7;
    const ease = moving && !paused ? 0.45 : 1;
    pose.x += (goalX - pose.x) * ease;
    pose.y += (goalY - pose.y) * ease;
    handPoses.set(side, pose);
    if (ease < 1 && !handFrame) {
      handFrame = requestAnimationFrame(() => {
        handFrame = null;
        draw();
      });
    }
    const { x: center, y: base } = pose;
    const point = (x, y) => [center + side * x * unit, base + y * unit];
    const wrist = point(0, 1.7);
    const joints = [];
    const tips = [];
    const fingers = [[-1.5, -0.15], [-1.15, -2.9], [-0.3, -3.6], [0.55, -3.35], [1.5, -2.65]];
    const nearestFinger = closest ? Math.round((key.x - goalX) / unit * side + 2.35) : -1;
    const reach = closest ? Math.max(1, Math.min(4, nearestFinger)) : -1;
    const palm = [];
    fingers.forEach(([x, y], i) => {
      const start = point(x * 0.74, i ? -0.75 + Math.abs(x) * 0.12 : 0.65);
      const tip = i === reach ? [key.x, key.y] : point(x, y);
      const path = [start];
      for (const t of [0.42, 0.73, 1]) {
        path.push([start[0] + (tip[0] - start[0]) * t, start[1] + (tip[1] - start[1]) * t]);
      }
      if ([0, 1, 4].includes(i)) line([wrist, start], 0.5);
      if (i) palm.push(start);
      joints.push(...path);
      tips.push(tip);
      line(path, i === reach ? 1 : 0.58);
    });
    line(palm);
    const minY = Math.min(...tips.map((tip) => tip[1])) - 5;
    const left = center - unit * 1.85;
    box(left, minY, unit * 3.7, wrist[1] - minY + 5, 0.32);
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = ink;
    for (const [x, y] of joints) ctx.fillRect(x - 0.8, y - 0.8, 1.6, 1.6);
    for (const [x, y] of tips) ctx.fillRect(x - 1.4, y - 1.4, 2.8, 2.8);
    if (origin.width > 610) {
      // Rótulo ao lado da caixa, alinhado à base: fica fora do teclado.
      const text = "['hand" + (side < 0 ? 0 : 1) + "']:u " + (center / origin.width).toFixed(5);
      ctx.font = '10px "IBM Plex Mono", monospace';
      const labelX = side < 0 ? left - ctx.measureText(text).width - 8 : left + unit * 3.7 + 8;
      label(text, labelX, wrist[1] + 5);
    }
    return tips[1];
  }

  function draw() {
    if (!visible || !caret || !origin) return;
    ctx.clearRect(0, 0, origin.width, origin.height);
    const cursor = rect(selection || caret);
    const target = replay?.cursor || pointer || { x: cursor.x + cursor.w / 2, y: cursor.y + cursor.h / 2 };
    const pupil = drawEye(target);
    box(target.x - 9, target.y - 7, 18, 14, 0.68);
    const active = activeKey && rect(activeKey);
    const key = active && { x: active.x + active.w / 2, y: active.y + active.h / 2 };
    const left = drawHand(-1, key);
    const right = drawHand(1, key);
    if (eye.x > board.x) {
      const finger = key ? [key.x, key.y] : deleting ? left : right;
      // Só a linha do alvo até o olho, bem fraca: não disputa com o texto.
      line([[target.x, target.y], pupil], 0.2, true);
      box(finger[0] - 9, finger[1] - 7, 18, 14, 0.55);
    }
  }

  function highlight(value) {
    activeKey?.classList.remove("hit");
    activeKey = keys.get(value) || keys.get(value.toLowerCase());
    activeKey?.classList.add("hit");
  }

  function tick() {
    clearTimeout(timer);
    if (!visible || !typing || paused || document.hidden) return;
    const text = messages[phrase];
    length += deleting ? -1 : 1;
    typing.textContent = text.slice(0, length);
    highlight(deleting ? "Backspace" : text[length - 1] || "");
    if (!selection) position.textContent = lineNumber + ":" + (length + 4);
    draw();
    let wait = deleting ? 80 : 185;
    if (length >= text.length) {
      if (rounds >= 1 && phrase === 0) return rest();
      deleting = true;
      wait = 2600;
    } else if (length === 0) {
      deleting = false;
      phrase = (phrase + 1) % messages.length;
      if (phrase === 0) rounds++;
      wait = 550;
    }
    // The caret stays solid while typing and blinks while it waits.
    caret.classList.toggle("busy", wait < 1000);
    timer = setTimeout(tick, wait);
  }

  // Stop typing until the visitor does something; the caret keeps blinking.
  function rest() {
    resting = true;
    deleting = true;
    highlight("");
    caret.classList.remove("busy");
    draw();
  }

  function wake(delay = 1200) {
    if (!resting) return;
    resting = false;
    rounds = 0;
    clearTimeout(timer);
    if (!paused && visible && typing && !document.hidden) timer = setTimeout(tick, delay);
  }

  function blink() {
    clearTimeout(blinkTimer);
    cancelAnimationFrame(blinkFrame);
    if (paused || !visible || document.hidden) return;
    const start = performance.now();
    function animate(now) {
      const progress = Math.min(1, Math.max(0, now - start) / 240);
      eyelid = Math.max(0.025, Math.abs(Math.cos(progress * Math.PI)));
      draw();
      if (progress < 1) blinkFrame = requestAnimationFrame(animate);
      else blinkTimer = setTimeout(blink, 3500 + Math.random() * 3200);
    }
    blinkFrame = requestAnimationFrame(animate);
  }

  function react(key) {
    clearTimeout(releaseTimer);
    clearTimeout(timer);
    resting = false;
    rounds = 0;
    pointer = null;
    highlight(key);
    if (!paused) draw();
    releaseTimer = setTimeout(() => {
      highlight("");
      if (!paused) draw();
    }, 260);
    if (!paused && visible) timer = setTimeout(tick, 2000);
  }

  function replayStep() {
    if (!replay || paused || !visible || document.hidden) return;
    const row = replay.rows[replay.index];
    const text = row.innerText;
    replay.column = Math.min(text.length, replay.column + 2);
    row.classList.remove("unwritten");
    const bounds = rect(row);
    const cell = rect(caret).w;
    const gutter = parseFloat(getComputedStyle(row).paddingLeft);
    const progress = text.length ? replay.column / text.length : 1;
    const x = Math.min(bounds.w, gutter + replay.column * cell);
    row.style.clipPath = progress < 1 ? "inset(0 " + (bounds.w - x) + "px 0 0)" : "";
    replay.cursor = { x: bounds.x + x, y: bounds.y + bounds.h / 2 };
    position.textContent = (replay.index + 1) + ":" + (replay.column + 1);
    highlight(text[replay.column - 1] || "Enter");
    draw();
    if (progress === 1) {
      replay.column = 0;
      replay.index++;
    }
    if (replay.index === replay.rows.length) stopReplay();
    else timer = setTimeout(replayStep, progress === 1 ? 100 : 35);
  }

  function stopReplay() {
    if (!replay) return;
    replay.rows.forEach((row) => {
      row.classList.remove("unwritten");
      row.style.clipPath = "";
    });
    replay = null;
    highlight("");
    selectLine(null);
    updateMotion();
  }

  // Linhas visíveis do arquivo: em notebooks baixos as linhas vazias ficam ocultas
  // e não contam na numeração nem na posição do cursor.
  function codeRows() {
    return Array.from(root.querySelectorAll(".code-line")).filter((row) => row.getClientRects().length);
  }

  function toggleReplay() {
    if (replay) return stopReplay();
    paused = false;
    pointer = null;
    const rows = codeRows();
    rows.forEach((row) => row.classList.add("unwritten"));
    replay = { rows, index: 0, column: 0 };
    mode.textContent = "REPLAY";
    clearTimeout(releaseTimer);
    updateMotion();
  }

  function selectLine(link) {
    selection = link;
    pointer = null;
    mode.textContent = link ? "SELECT" : "INSERT";
    if (!caret) return;
    if (link) {
      const rows = codeRows();
      position.textContent = (rows.indexOf(link.parentElement) + 1) + ":1";
    } else {
      position.textContent = lineNumber + ":" + (length + 4);
    }
    draw();
  }

  function updateMotion() {
    // Com movimento reduzido no sistema, a pausa padrão mantém os fades curtos de
    // motion.css; "off" (congela tudo) fica para quem aperta "pausar".
    document.documentElement.dataset.motion = !paused ? "on" : REDUCED ? "reduced" : "off";
    caret?.classList.remove("busy");
    motion.textContent = language === "pt" ? (paused ? "animar" : "pausar") : (paused ? "play" : "pause");
    replayButton.textContent = language === "pt" ? (replay ? "pular" : "redigitar") : (replay ? "skip" : "replay");
    clearTimeout(timer);
    clearTimeout(blinkTimer);
    cancelAnimationFrame(blinkFrame);
    eyelid = 1;
    resting = false;
    rounds = 0;
    if (!paused && visible && typing && !document.hidden) {
      timer = replay ? setTimeout(replayStep, 40) : setTimeout(tick, 1600);
      blinkTimer = setTimeout(blink, 3700);
    }
  }

  motion.addEventListener("click", () => {
    paused = !paused;
    pointer = null;
    updateMotion();
    draw();
  });

  root.addEventListener("pointermove", (event) => {
    if (paused || event.pointerType !== "mouse" || !visible || !origin) return;
    pointer = { x: event.pageX, y: event.pageY };
    wake();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  });
  root.addEventListener("pointerleave", () => {
    pointer = null;
    draw();
  });
  document.addEventListener("keydown", (event) => {
    if (!visible || event.ctrlKey || event.metaKey || event.altKey) return;
    if ([motion, replayButton].includes(event.target) && ["Enter", " "].includes(event.key)) return;
    stopReplay();
    react(event.key);
  });
  command.addEventListener("focus", stopReplay);
  root.querySelector("#code").addEventListener("pointerdown", stopReplay);
  root.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch" && !paused) {
      pointer = { x: event.pageX, y: event.pageY };
      wake();
      draw();
    }
  });
  document.addEventListener("visibilitychange", updateMotion);
  new ResizeObserver(refresh).observe(root);
  document.fonts.ready.then(refresh);
  // O tempo de carregamento só existe depois do DOMContentLoaded: redesenha.
  if (document.readyState === "complete") draw();
  else window.addEventListener("load", () => draw(), { once: true });

  // Olha para um elemento (um link de contato) e pisca.
  function look(element) {
    if (paused || !visible || !origin) return;
    const box = rect(element);
    pointer = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
    blink();
    wake();
    draw();
  }

  return {
    refresh,
    blink,
    look,
    selectLine,
    toggleReplay,
    stopReplay,
    get replaying() { return Boolean(replay); },
    setSource(lang, phrases) {
      stopReplay();
      language = lang;
      keyboard.setAttribute("aria-label", lang === "pt" ? "Teclado virtual" : "Virtual keyboard");
      messages = phrases;
      highlight("");
      phrase = 0;
      length = phrases[0].length;
      deleting = true;
      typing = root.querySelector("#typing");
      typing.textContent = phrases[0];
      caret = root.querySelector("#caret");
      lineNumber = codeRows().indexOf(caret.parentElement) + 1;
      position.textContent = lineNumber + ":" + (length + 4);
      refresh();
      updateMotion();
    },
    setVisible(value) {
      visible = value;
      if (!visible) stopReplay();
      pointer = null;
      updateMotion();
    },
  };
}
