"use strict";
(() => {
  const { english: en, resume, saveWith } = window.MyTHinkLanguage || {english:document.documentElement.lang === "en", resume:{}, saveWith(){}};
  const tr = (zh, english) => en ? english : zh;
  const $ = (sel, scope = document) => scope.querySelector(sel);
  const all = (sel, scope = document) => [...scope.querySelectorAll(sel)];
  const { directions, formulae } = window.MyTHinkExamples;
  // A parametric grid on the page itself, with no background animation or external requests.
  function draw(canvas) {
    const dark = canvas.closest(".closing") !== null;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio || 1, 2);
    if (!w || !h) return;
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const pen = canvas.getContext("2d");
    if (!pen) return;
    pen.scale(scale, scale);
    const slim = w < 901,
      { cos, sin, exp } = Math;
    const bell = (u, x, r) => exp(-((u - x) ** 2) / (r * r));
    function point(u, v) {
      const x = u + 0.055 * (2 * v - 1) * sin(u * 9 + 1) + 0.067 * (v - 0.5);
      let y = 0.99 - 0.214 * bell(u, 0.465, 0.158) + 0.05 * cos(u * 14 - 0.4);
      y += (0.17 - 0.028 * sin(9 * u)) * (v - 0.5) + 0.092 * sin(v * 4.7 + u * 9 - 2.6);
      y -= (0.84 - 0.57 * v) * bell(u, 1.07 - 0.08 * v, 0.253 - 0.068 * v);
      y += 0.096 * bell(u, 0.73, 0.095);
      if (slim) y = 0.58 + y * 0.43;
      if (dark) y = 0.87 + 0.22 * cos(9 * u + v * 4) + 0.26 * v - 0.86 * bell(u, 0.94, 0.183);
      return [x * w, y * h];
    }
    function paint(horizontal) {
      const colour = dark ? "121,229,191" : "22,151,121";
      const opacity = dark ? 0.62 : slim ? 0.53 : 1;
      const ink = pen.createLinearGradient(0, 0, w, 0);
      const stops = [
        [0, 0.11],
        [0.18, 0.04],
        [0.41, 0.1],
        [0.57, 0.18],
        [0.74, 0.24],
        [1, 0.29],
      ];
      for (const [x, a] of stops)
        ink.addColorStop(x, "rgba(" + colour + "," + opacity * a * (horizontal ? 1 : 0.7) + ")");
      pen.strokeStyle = ink;
      pen.lineWidth = horizontal ? 0.95 : 0.75;
      const lines = horizontal ? (dark ? 26 : 42) : Math.floor(w / 12),
        steps = horizontal ? 236 : 44;
      for (let i = 0; i <= lines; i++) {
        pen.beginPath();
        for (let j = 0; j <= steps; j++) {
          const u = 1.26 * (horizontal ? j / steps : i / lines) - 0.13,
            v = horizontal ? i / lines : j / steps;
          const [x, y] = point(u, v);
          if (j === 0) pen.moveTo(x, y);
          else pen.lineTo(x, y);
        }
        pen.stroke();
      }
    }
    paint(true);
    paint(false);
  }
  const waveObserver = new ResizeObserver((items) => items.forEach((item) => draw(item.target)));
  all(".wave").forEach((c) => waveObserver.observe(c));

  const bench = $(".workbench"),
    paper = $(".paper"),
    ports = all(".port"),
    symbols = all(".symbol");
  const studio = $("#studio"),
    goals = all(".direction");
  const status = $("#bench-status"),
    result = $(".composed"),
    foot = $(".foot-hint");
  let selected = 0,
    active = 2,
    mode = "ready",
    drag = null;
  function trace() {
    if (mode !== "ready" || selected !== 0) return;
    const box = paper.getBoundingClientRect(),
      a = symbols[0].getBoundingClientRect(),
      b = $(".calling").getBoundingClientRect();
    const x = a.left - box.left + a.width / 2,
      y = a.top - box.top - 9;
    const tx = b.left - box.left + 11,
      ty = b.top - box.top + 34;
    const w = box.width;
    $(".flight path").setAttribute(
      "d",
      `M${x} ${y} C${x + w * 0.07} ${y - w * 0.19} ${tx + w * (w < 460 ? 0.055 : 0.094)} ${y + w * 0.06} ${tx} ${ty}`,
    );
  }
  bench.dataset.mode = "ready";
  ports[active].classList.add("active");
  new ResizeObserver(trace).observe(paper);
  document.fonts.ready.then(trace);

  const appHome = $("#play-home");
  const preview = $(".mini-preview");
  const copyBtn = $("[data-copy]");
  const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  function updateCode() {
    $("#latex-text").textContent = formulae[selected].results[active].tex;
    copyBtn.classList.remove("copied");
    $("#copy-status").textContent = "";
    $("#copy-note").textContent =
      mode === "done" ? tr("这是刚才组合出的公式。", "Copy the LaTeX for your new formula.") : tr("选择符号和落点，即可复制对应的 LaTeX。", "Choose a symbol and a snap point, then copy the LaTeX.");
  }
  function display(state, index = active) {
    mode = state;
    active = index;
    bench.dataset.mode = state;
    const done = state === "done",
      chosen = formulae[selected],
      item = chosen.results[index];
    const name = goals[index].textContent.trim();
    ports.forEach((item, i) => {
      item.classList.toggle("active", index === i);
      item.tabIndex = index === i ? 0 : -1;
      goals[i].classList.toggle("active", index === i);
      goals[i].setAttribute("aria-pressed", String(index === i));
    });
    symbols.forEach((el, i) => el.setAttribute("aria-pressed", String(selected === i)));
    preview.innerHTML = state === "aim" ? `<b>${name}</b>${item.part}` : "";
    $(".hint-token").innerHTML = chosen.icon;
    $(".result-tag").hidden = result.hidden = $(".retry").hidden = !done;
    $(".result-tag span").textContent = en ? name + " applied" : name + "已就位";
    foot.hidden = done;
    if (done) {
      result.innerHTML = item.math;
      result.setAttribute("aria-label", item.tex + tr("，点击重新选择吸附点", ". Choose another snap point."));
      status.textContent = en ? `${name} selected. Result ${item.tex}` : chosen.label + " 已放在 " + name + "，" + item.tex;
    } else {
      foot.textContent = state === "aim" ? tr("选择落点，松开或点击确认", "Release or tap to place it") : tr("拖动符号，或轻点任一吸附点", "Drag a symbol or tap a point");
      status.textContent = en ? `Selected ${chosen.label}, ${name}` : "当前符号 " + chosen.label + "，" + name;
    }
    updateCode();
    if (state === "ready") trace();
  }
  function reset() {
    selected = 0;
    display("ready", 2);
    status.textContent = tr("已重置。可以选择符号或吸附点。", "Reset. Choose a symbol or a snap point.");
  }
  function aim(i) {
    display("aim", i);
  }
  function finish(i) {
    const fromPort = ports.includes(document.activeElement);
    display("done", i);
    if (fromPort) result.focus({ preventScroll: true });
  }
  for (const [i, el] of ports.entries()) {
    el.addEventListener("click", () => finish(i));
    el.addEventListener("pointermove", (e) => {
      if (
        e.pointerType === "mouse" &&
        e.buttons === 0 &&
        !drag &&
        mode !== "done" &&
        (mode !== "aim" || active !== i)
      )
        aim(i);
    });
    el.addEventListener("focus", () => {
      if (!drag) aim(i);
    });
    el.addEventListener("keydown", (e) => {
      if (!(e.key in arrow)) return;
      e.preventDefault();
      const [, , dx, dy] = directions[i],
        [a, b] = arrow[e.key];
      const wrap = (n) => (n > 1 ? -1 : n < -1 ? 1 : n);
      let x = wrap(dx + a),
        y = wrap(dy + b);
      if (x === 0 && y === 0) {
        x += a;
        y += b;
      }
      const next = directions.findIndex(([, , u, v]) => x === u && y === v);
      if (next >= 0) ports[next].focus({ preventScroll: true });
    });
    goals[i].addEventListener("click", () => finish(i));
  }
  $(".reset").addEventListener("click", reset);
  function retry() {
    aim(active);
    ports[active].focus({ preventScroll: true });
  }
  $(".retry").addEventListener("click", retry);
  result.addEventListener("click", retry);
  function choose(i) {
    selected = i;
    aim(active);
  }
  function nearest(x, y) {
    const box = $(".target").getBoundingClientRect();
    const dx = x - (box.left + box.width / 2),
      dy = y - (box.top + box.height / 2);
    const d = Math.hypot(dx, dy),
      r = box.width / 2;
    if (d < r * 0.37 || Math.max(Math.abs(dx), Math.abs(dy)) > r + 34) return -1;
    let min = Infinity,
      ix = -1;
    directions.forEach(([, , a, b], n) => {
      const distance = (dx - a * r) ** 2 + (dy - b * r) ** 2;
      if (distance < min) {
        ix = n;
        min = distance;
      }
    });
    return ix;
  }
  const ghost = $(".ghost");
  function endDrag(commit) {
    if (!drag) return;
    const { el, pid, moved, current, previous } = drag;
    drag = null;
    bench.classList.remove("dragging");
    if (el.hasPointerCapture(pid)) el.releasePointerCapture(pid);
    if (!moved) return;
    if (commit && current >= 0) {
      finish(current);
    } else {
      selected = previous.selected;
      display(previous.mode, previous.active);
      status.textContent = tr("已取消拖动，原式保留。", "Drag canceled. Your formula is unchanged.");
    }
  }
  for (const [i, el] of symbols.entries()) {
    let ignorePointerClick = false;
    el.addEventListener("click", (e) => {
      if (e.detail !== 0 && ignorePointerClick) {
        ignorePointerClick = false;
        return;
      }
      choose(i);
    });
    el.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp") {
        e.preventDefault();
        choose(i);
        ports[active].focus({ preventScroll: true });
      }
    });
    el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || !e.isPrimary || drag) return;
      ignorePointerClick = false;
      el.setPointerCapture(e.pointerId);
      drag = {
        el,
        pid: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        moved: false,
        current: -1,
        previous: { mode, active, selected },
      };
    });
    el.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.pid) return;
      if (!drag.moved) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
        drag.moved = ignorePointerClick = true;
        selected = i;
        display("moving", active);
        bench.classList.add("dragging");
        ghost.innerHTML = formulae[i].icon;
      }
      const rect = paper.getBoundingClientRect();
      ghost.style.left = e.clientX - rect.left + "px";
      ghost.style.top = e.clientY - rect.top + "px";
      const ix = nearest(e.clientX, e.clientY);
      if (ix !== drag.current) {
        drag.current = ix;
        if (ix >= 0) aim(ix);
        else display("moving", active);
      }
    });
    el.addEventListener("pointerup", (e) => {
      if (!drag || e.pointerId !== drag.pid) return;
      drag.current = nearest(e.clientX, e.clientY);
      endDrag(true);
    });
    for (const type of ["pointercancel", "lostpointercapture"])
      el.addEventListener(type, (e) => {
        if (drag?.pid === e.pointerId) endDrag(false);
      });
  }
  window.addEventListener("blur", () => endDrag(false));
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drag) {
      e.preventDefault();
      endDrag(false);
    }
  });
  if (Number.isInteger(resume.symbol) && symbols[resume.symbol] &&
      Number.isInteger(resume.port) && ports[resume.port] &&
      ["aim","done","ready"].includes(resume.mode)) {
    selected = resume.symbol;
    display(resume.mode, resume.port);
  } else display("ready", 2);

  // Reparent the same editor in the large view. The landing page keeps its height.
  const expand = $(".expand");
  let opener;
  function enlarge(from) {
    if (studio.open) return;
    opener = from;
    appHome.style.height = bench.offsetHeight + "px";
    $("#stage").append(bench);
    expand.setAttribute("aria-label", tr("缩小体验", "Close expanded editor"));
    expand.title = tr("缩小体验", "Close expanded editor");
    studio.showModal();
    expand.focus({ preventScroll: true });
    trace();
  }
  studio.addEventListener("close", () => {
    endDrag(false);
    appHome.append(bench);
    appHome.style.height = "";
    expand.setAttribute("aria-label", tr("放大体验", "Expand editor"));
    expand.title = tr("放大体验", "Expand editor");
    opener?.focus({ preventScroll: true });
    trace();
  });
  expand.addEventListener("click", () => (studio.open ? studio.close() : enlarge(expand)));
  const download = $("#download");
  copyBtn.addEventListener("click", async () => {
    const node = $("#latex-text"),
      code = node.textContent;
    let success = false;
    try {
      await navigator.clipboard.writeText(code);
      success = true;
    } catch {
      const range = document.createRange();
      range.selectNodeContents(node);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      try {
        success = document.execCommand("copy");
      } catch {}
      if (success) selection.removeAllRanges();
    }
    if (code !== node.textContent) return;
    copyBtn.classList.toggle("copied", success);
    $("#copy-status").textContent = $("#copy-note").textContent = success
      ? tr("已复制 LaTeX。", "LaTeX copied.")
      : tr("已选中公式，请手动复制。", "Formula selected. Use your keyboard to copy it.");
  });
  all("[data-close]").forEach((btn) => btn.addEventListener("click", () => btn.closest("dialog").close()));
  all("dialog").forEach((d) => {
    let outside = false;
    const out = (e) => {
      const box = d.getBoundingClientRect();
      return e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom;
    };
    d.addEventListener("pointerdown", (e) => (outside = out(e)));
    d.addEventListener("click", (e) => {
      if (e.target === d && outside && out(e)) d.close();
      outside = false;
    });
  });
  all("[data-download]").forEach((b) =>
    b.addEventListener("click", () => {
      menu(false);
      download.showModal();
    }),
  );
  $("[data-try]").addEventListener("click", () => {
    download.close();
    enlarge(document.activeElement);
  });

  // Sticky navigation and the four product stories
  const topbar = $(".top"),
    burger = $(".burger"),
    links = all("nav a"),
    sections = links.map((a) => $(a.hash));
  function menu(open) {
    topbar.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? tr("收起导航", "Close navigation") : tr("展开导航", "Open navigation"));
  }
  burger.addEventListener("click", () => menu(!topbar.classList.contains("open")));
  document.addEventListener("click", (e) => {
    if (!burger.contains(e.target)) menu(false);
  });
  document.addEventListener("focusin", (e) => {
    if (!topbar.contains(e.target)) menu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && topbar.classList.contains("open")) {
      menu(false);
      burger.focus();
    }
  });
  window.matchMedia("(max-width:750px)").addEventListener("change", () => menu(false));
  let now = -1;
  function scroll() {
    topbar.classList.toggle("scrolled", scrollY > 4);
    const limit = topbar.getBoundingClientRect().bottom + Math.min(150, innerHeight * 0.18);
    let idx = sections.reduce((n, sec, i) => (sec.getBoundingClientRect().top < limit ? i : n), 0);
    if (Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2) idx = links.length - 1;
    if (idx === now) return;
    now = idx;
    links.forEach((link, i) => {
      if (i === idx) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  window.addEventListener("scroll", scroll, { passive: true });
  window.addEventListener("resize", scroll);
  scroll();
  const tabs = all("#features [role=tab]"),
    panel = $("#feature");
  const stories = [
    {
      image: "derive",
      title: $("#chapter-title").innerHTML,
      copy: $("#chapter-desc").textContent,
      alt: $(".screenshot img").alt,
    },
    {
      image: "matrix",
      title: tr("表格里的数字，<br>直接排成矩阵。", "Turn a table<br> into a matrix."),
      copy: tr("粘贴数据，勾选要跳过的行名和列名，就能生成最多 6 × 6 的矩阵。原表留在笔记里，新矩阵还能接着拖动编辑。", "Paste a table and choose which headers to skip. Make a matrix up to 6 × 6, then drag symbols into individual entries. The original table stays in your note."),
      alt: tr("选择跳过首行和首列，将数据表转换成二阶矩阵", "Converting a table into a 2 × 2 matrix after skipping the first row and column"),
    },
    {
      image: "recall",
      title: tr("把容易忘的部分，<br>留给自己填。", "Hide the part<br> you tend to forget."),
      copy: tr("在自己的笔记里选中分母、根号里的式子或矩阵中的一格。自测时动手补全，再对照原式检查书写结构。", "Select a denominator, a term under a radical or a single matrix entry in your notes. Fill it in from memory, then check your work against the original."),
      alt: tr("求根公式隐藏了分母和被开方项，等待作答", "The quadratic formula with its denominator and the term under the radical hidden for practice"),
    },
    {
      image: "plan",
      title: tr("约个时间，<br>再做一遍。", "Set a time<br> to try again."),
      copy: tr("把需要重练的题安排到周计划。时间到了，点击日历里的复习时段，就能直接打开这组题。", "Add a problem set to your weekly plan. When it’s time to review, open the calendar event to return directly to those questions."),
      alt: tr("在周计划的复习时段中打开单位矩阵题组", "Opening exercises on the identity matrix from a scheduled review"),
    },
  ];
  let story = 0;
  const zoom = $("#zoom"),
    large = $("#zoom-img"),
    zoomButton = $("#full-size");
  function normalSize(zoomed) {
    $(".zoom-scroll").classList.toggle("natural", zoomed);
    zoomButton.setAttribute("aria-pressed", String(zoomed));
    $("span", zoomButton).textContent = zoomed ? tr("适应窗口", "Fit to window") : tr("原始大小", "Actual size");
    $(".zoom-scroll").scrollTo(0, 0);
  }
  function syncZoom() {
    large.src = $(".screenshot img").src;
    large.alt = stories[story].alt;
    $("#zoom-title").textContent =
      $("#chapter-name").textContent + " · " + (story + 1) + " / " + stories.length;
    normalSize(false);
  }
  function showStory(n, focus = false) {
    story = (n + stories.length) % stories.length;
    const data = stories[story];
    tabs.forEach((el, i) => {
      el.setAttribute("aria-selected", String(i === story));
      el.tabIndex = i === story ? 0 : -1;
    });
    const tab = tabs[story];
    panel.setAttribute("aria-labelledby", tab.id);
    $("#chapter-title").innerHTML = data.title;
    $("#chapter-name").textContent = $("b", tab).textContent;
    $("#chapter-desc").textContent = data.copy;
    $("#ordinal").textContent = String(story + 1).padStart(2, "0") + " / 04";
    $(".screenshot img").src = "assets/shots/" + data.image + ".png";
    $(".screenshot img").alt = data.alt;
    $("#panel-status").textContent = $("#chapter-title").textContent;
    if (zoom.open) syncZoom();
    if (focus) tab.focus({ preventScroll: true });
  }
  tabs.forEach((btn, i) => {
    btn.addEventListener("click", () => {
      showStory(i);
      if (panel.getBoundingClientRect().top > innerHeight * 0.5)
        $("#features").scrollIntoView({ block: "start" });
    });
    btn.addEventListener("keydown", (e) => {
      const keys = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: tabs.length - 1 };
      if (e.key in keys) {
        e.preventDefault();
        showStory(keys[e.key], true);
      }
    });
  });
  $("[data-prev]").addEventListener("click", () => showStory(story - 1));
  $("[data-next]").addEventListener("click", () => showStory(story + 1));
  $("[data-zoom]").addEventListener("click", () => {
    syncZoom();
    zoom.showModal();
  });
  $("[data-zoom-prev]").addEventListener("click", () => showStory(story - 1));
  $("[data-zoom-next]").addEventListener("click", () => showStory(story + 1));
  zoom.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      showStory(story + (e.key === "ArrowLeft" ? -1 : 1));
    }
  });
  [large, zoomButton].forEach((el) =>
    el.addEventListener("click", () => normalSize(zoomButton.getAttribute("aria-pressed") !== "true")),
  );
  if (Number.isInteger(resume.story) && stories[resume.story]) showStory(resume.story);

  const reveal = $(".reveal"),
    entries = all(".hidden-matrix input"),
    quizStatus = $("#quiz-status");
  const expected = [3, -1, -1, 2];
  function review() {
    const values = entries.map((el) => el.value.normalize("NFKC").trim().replace(/[−–]/g, "-"));
    const complete = values.every((v) => v.length > 0 && v !== "-");
    let correct = 0;
    entries.forEach((el, i) => {
      const ok = /^[+-]?\d+$/.test(values[i]) && Number(values[i]) === expected[i];
      if (ok) correct++;
      if (complete) el.setAttribute("aria-invalid", String(!ok));
      else el.removeAttribute("aria-invalid");
    });
    if (!complete) quizStatus.textContent = tr("填满四格后自动核对", "Fill all four entries to check your answer.");
    else if (correct === 4) quizStatus.textContent = tr("四格全对！再试试用矩阵乘法检验。", "All four correct! Check by multiplying the matrices.");
    else quizStatus.textContent = en ? `${correct} of 4 correct. Check the highlighted entries.` : "答对 " + correct + " 格，试着再算一下标记的格子。";
    quizStatus.classList.toggle("ok", correct === 4);
  }
  entries.forEach((el, i) => {
    el.addEventListener("input", review);
    el.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.isComposing) return;
      if (entries[i + 1]) entries[i + 1].focus();
      else el.blur();
    });
  });
  reveal.addEventListener("click", () => {
    const visible = reveal.getAttribute("aria-expanded") === "false";
    reveal.setAttribute("aria-expanded", String(visible));
    $("span", reveal).textContent = visible ? tr("再做一次", "Try again") : tr("揭开答案", "Show answer");
    $(".hidden-matrix").hidden = visible;
    $(".filled-matrix").hidden = !visible;
    if (visible) {
      quizStatus.textContent = tr("主对角线交换，另外两个数变号。", "Swap the diagonal entries. Negate the other two.");
      quizStatus.classList.remove("ok");
    } else {
      entries.forEach((el) => (el.value = ""));
      review();
    }
    $(".quiz").setAttribute(
      "aria-label",
      tr("B 的两行分别是 2、1 和 1、3，行列式等于 5。", "The rows of B are 2, 1 and 1, 3. Its determinant is 5. ") +
        (visible ? tr("B 的逆矩阵为五分之一乘以两行分别是 3、负 1 和负 1、2 的矩阵。", "The inverse is one fifth times the matrix with rows 3, minus 1 and minus 1, 2.") : tr("求 B 的逆矩阵。", "Find the inverse of B.")),
    );
  });

  // Store only the four small numeric entries during a language switch.
  const answer = value => {
    if (typeof value !== "string") return "";
    const normalized = value.normalize("NFKC");
    return /^[+−–\d -]{0,4}$/.test(normalized) ? normalized : "";
  };
  if (Array.isArray(resume.answers)) {
    entries.forEach((el, i) => { el.value = answer(resume.answers[i]); });
    review();
    if (resume.revealed === true) reveal.click();
  }
  saveWith(() => ({
    symbol:selected, port:active, mode, story,
    answers:entries.map(el => answer(el.value)),
    revealed:reveal.getAttribute("aria-expanded") === "true",
  }));

  // file: documents have opaque origins in some browsers. Keep the user on the page when
  // downloading a PDF or Markdown example. Hosted sites use the regular relative links.
  if (location.protocol === "file:") {
    const assets = document.createElement("script");
    assets.src = en ? "assets/samples-en.js" : "assets/samples.js";
    document.head.appendChild(assets);
    for (const link of all("a[download]:not(#zip)"))
      link.addEventListener("click", (e) => {
        const path = link.getAttribute("href"),
          bytes = window.MyTHinkSamples?.[path];
        if (!bytes || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
        e.preventDefault();
        const anchor = document.createElement("a");
        anchor.href = "data:application/octet-stream;base64," + bytes;
        anchor.download = link.download;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
      });
  }
})();
