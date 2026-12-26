"use strict";
(() => {
  const $ = (sel, scope = document) => scope.querySelector(sel);
  const all = (sel, scope = document) => [...scope.querySelectorAll(sel)];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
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
      mode === "done" ? "这是刚才组合出的公式。" : "选择符号和落点，即可复制对应的 LaTeX。";
  }
  function display(state, index = active) {
    mode = state;
    active = index;
    bench.dataset.mode = state;
    const done = state === "done",
      chosen = formulae[selected],
      item = chosen.results[index];
    const name = directions[index][1];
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
    $(".result-tag span").textContent = name + "已就位";
    foot.hidden = done;
    if (done) {
      result.innerHTML = item.math;
      result.setAttribute("aria-label", item.tex + "，点击重新选择吸附点");
      status.textContent = chosen.label + " 已放在 " + name + "，" + item.tex;
    } else {
      foot.textContent = state === "aim" ? "选择落点，松开或点击确认" : "拖动符号，或轻点任一吸附点";
      status.textContent = "当前符号 " + chosen.label + "，" + name;
    }
    updateCode();
    if (state === "ready") trace();
  }
  function reset() {
    selected = 0;
    display("ready", 2);
    status.textContent = "已重置。可以选择符号或吸附点。";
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
      status.textContent = "已取消拖动，原式保留。";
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
  display("ready", 2);

  // Reparent the same editor in the large view. The landing page keeps its height.
  const expand = $(".expand");
  let opener;
  function enlarge(from) {
    if (studio.open) return;
    opener = from;
    appHome.style.height = bench.offsetHeight + "px";
    $("#stage").append(bench);
    expand.setAttribute("aria-label", "缩小体验");
    expand.title = "缩小体验";
    studio.showModal();
    expand.focus({ preventScroll: true });
    trace();
  }
  studio.addEventListener("close", () => {
    endDrag(false);
    appHome.append(bench);
    appHome.style.height = "";
    expand.setAttribute("aria-label", "放大体验");
    expand.title = "放大体验";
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
      ? "已复制 LaTeX。"
      : "已选中公式，请手动复制。";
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
    burger.setAttribute("aria-label", open ? "收起导航" : "展开导航");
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
  const tabs = all("[role=tab]"),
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
      title: "表格里的数字，<br>直接排成矩阵。",
      copy: "粘贴数据，勾选要跳过的行名和列名，就能生成最多 6 × 6 的矩阵。原表留在笔记里，新矩阵还能接着拖动编辑。",
      alt: "选择跳过首行和首列，将数据表转换成二阶矩阵",
    },
    {
      image: "recall",
      title: "把容易忘的部分，<br>留给自己填。",
      copy: "在自己的笔记里选中分母、根号里的式子或矩阵中的一格。自测时动手补全，再对照原式检查书写结构。",
      alt: "求根公式隐藏了分母和被开方项，等待作答",
    },
    {
      image: "plan",
      title: "约个时间，<br>再做一遍。",
      copy: "把需要重练的题安排到周计划。时间到了，点击日历里的复习时段，就能直接打开这组题。",
      alt: "在周计划的复习时段中打开单位矩阵题组",
    },
  ];
  let story = 0;
  const zoom = $("#zoom"),
    large = $("#zoom-img"),
    zoomButton = $("#full-size");
  function normalSize(zoomed) {
    $(".zoom-scroll").classList.toggle("natural", zoomed);
    zoomButton.setAttribute("aria-pressed", String(zoomed));
    $("span", zoomButton).textContent = zoomed ? "适应窗口" : "原始大小";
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
    if (!complete) quizStatus.textContent = "填满四格后自动核对";
    else if (correct === 4) quizStatus.textContent = "四格全对！再试试用矩阵乘法检验。";
    else quizStatus.textContent = "答对 " + correct + " 格，试着再算一下标记的格子。";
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
    $("span", reveal).textContent = visible ? "再做一次" : "揭开答案";
    $(".hidden-matrix").hidden = visible;
    $(".filled-matrix").hidden = !visible;
    if (visible) {
      quizStatus.textContent = "主对角线交换，另外两个数变号。";
      quizStatus.classList.remove("ok");
    } else {
      entries.forEach((el) => (el.value = ""));
      review();
    }
    $(".quiz").setAttribute(
      "aria-label",
      "B 的两行分别是 2、1 和 1、3，行列式等于 5。" +
        (visible ? "B 的逆矩阵为五分之一乘以两行分别是 3、负 1 和负 1、2 的矩阵。" : "求 B 的逆矩阵。"),
    );
  });

  // The tour only starts on request. No codec, remote video, or hidden player.
  const tour = $("#tour"),
    play = $(".pause"),
    ticks = all("[data-scene]");
  const scenes = [
    ["拖动一个符号", "把 2 拖到 x 旁边，移向右上角的吸附点。"],
    ["松手，写成平方", "右上方表示上标。换到正上方，同一个 2 就会成为分子。"],
    ["在矩阵里编辑", "点击矩阵中的元素，同样可以用八点吸附添加上标。", "snap"],
    ["逐行回看推导", "用左右方向键翻看推导，记下每一步用到的理由。", "derive"],
    ["给自己出一道题", "把分母和根号里的式子藏起来，合上原文再动手填。", "recall"],
    ["把复习放进日历", "点开安排好的时段，直接回到这组练习。", "plan"],
  ];
  const moving = $(".motion"),
    frame = $(".cinema img"),
    chip = $(".motion-chip");
  const points = directions.map(([, , x, y]) => {
    const dot = document.createElement("i");
    dot.style.left = (x + 1) * 50 + "%";
    dot.style.top = (y + 1) * 50 + "%";
    $(".aim").append(dot);
    return dot;
  });
  let playing = false,
    last = 0,
    elapsed = 0,
    scene = -1,
    request = 0;
  const stepMs = 5000;
  const duration = scenes.length * stepMs;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  function drawFrame() {
    const n = Math.min(scenes.length - 1, Math.floor(elapsed / stepMs));
    if (scene !== n) {
      scene = n;
      const [label, detail, image] = scenes[n];
      $(".subtitles strong").textContent = label;
      $(".subtitles span").textContent = detail;
      moving.hidden = !!image;
      frame.hidden = !image;
      if (image) {
        frame.src = "assets/shots/" + image + ".png";
        frame.alt = detail;
      }
      $(".motion-text").hidden = $(".motion-chip").hidden = $(".motion-source").hidden = n !== 0;
      $(".motion-result").hidden = n !== 1;
      ticks.forEach((b, k) => {
        if (n === k) b.setAttribute("aria-current", "step");
        else b.removeAttribute("aria-current");
      });
      tour.querySelector("[data-back]").disabled = n === 0;
      tour.querySelector("[data-forward]").disabled = n === scenes.length - 1;
    }
    if (!n) {
      const t = reduced.matches ? 1 : clamp((elapsed - 410) / 2950);
      const pos = t * t * (3 - 2 * t);
      chip.style.left = 24 + 36 * pos + 10 * Math.sin(Math.PI * pos) + "%";
      chip.style.top = 81 - 57 * pos + "%";
      points[2].classList.toggle("active", t > 0.76);
    }
    ticks.forEach((btn, i) => {
      const percent = clamp(elapsed / stepMs - i) * 100;
      btn.style.setProperty("--elapsed", percent + "%");
    });
    $(".time").textContent = "00:" + String(Math.floor(elapsed / 1000)).padStart(2, "0") + " / 00:30";
  }
  function tick(now) {
    if (!playing || !tour.open) return;
    elapsed = Math.min(duration, elapsed + Math.max(0, now - last));
    last = now;
    drawFrame();
    if (elapsed >= duration) setPlay(false);
    else request = requestAnimationFrame(tick);
  }
  function setPlay(on) {
    cancelAnimationFrame(request);
    if (on && elapsed >= duration) elapsed = 0;
    playing = on;
    tour.dataset.state = playing ? "playing" : elapsed >= duration ? "finished" : "paused";
    play.setAttribute("aria-label", playing ? "暂停" : elapsed >= duration ? "重新播放" : "播放");
    last = performance.now();
    if (on) request = requestAnimationFrame(tick);
  }
  function jump(n) {
    elapsed = stepMs * Math.max(0, Math.min(n, scenes.length - 1));
    drawFrame();
    setPlay(playing);
  }
  $("[data-watch]").addEventListener("click", () => {
    elapsed = 0;
    tour.showModal();
    drawFrame();
    setPlay(!reduced.matches);
    scenes.slice(2).forEach(([, , src]) => {
      const img = new Image();
      img.src = "assets/shots/" + src + ".png";
    });
  });
  tour.addEventListener("close", () => setPlay(false));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && tour.open) setPlay(false);
  });
  reduced.addEventListener("change", () => {
    if (reduced.matches && tour.open) {
      setPlay(false);
      drawFrame();
    }
  });
  play.addEventListener("click", () => setPlay(!playing));
  $("[data-back]").addEventListener("click", () => jump(scene - 1));
  $("[data-forward]").addEventListener("click", () => jump(scene + 1));
  ticks.forEach((el, i) => el.addEventListener("click", () => jump(i)));
  tour.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      jump(scene + (e.key === "ArrowRight" ? 1 : -1));
    }
    if (e.key === " " && e.target.tagName !== "BUTTON") {
      e.preventDefault();
      setPlay(!playing);
    }
  });

  // file: documents have opaque origins in some browsers. Keep the user on the page when
  // downloading a PDF or Markdown example. Hosted sites use the regular relative links.
  if (location.protocol === "file:") {
    const assets = document.createElement("script");
    assets.src = "assets/samples.js";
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
