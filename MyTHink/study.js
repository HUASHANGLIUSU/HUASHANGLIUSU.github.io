"use strict";
(() => {
  const { english: en, resume, saveWith } = window.MyTHinkLanguage || {english:document.documentElement.lang === "en", resume:{}, saveWith(){}};
  const tr = (zh, english) => en ? english : zh;
  const scenes = window.MyTHinkScenes;
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const player = $("#film"), home = $("#film-home"), frame = $("#frame"), cursor = $("#pointer");
  const stage = $(".screen"), play = $("#film-play"), bar = $("#scrub"), menu = $("#scene-menu");
  const theater = $("#theater"), expand = $("#film-expand"), still = $("#still");
  const chapters = all("[data-topic]"), cues = all("[data-cue]"), skips = all("[data-skip]");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let reduceMotion = reduced.matches;
  const shareIds = ["snap","matrix","derive","cases","notes","recall","compare","quiz","contest","week","review","backup"];
  const seconds = 10, length = seconds * scenes.length;
  const pad = n => String(n).padStart(2, "0");
  const stamp = n => pad(Math.floor(n / 60)) + ":" + pad(Math.floor(n % 60));
  const clamp = x => Math.max(0, Math.min(x, 1));
  const ease = t => t * t * (3 - 2 * t);
  const target = shareIds.indexOf(new URLSearchParams(location.search).get("demo"));
  const first = Math.max(0, target);
  let time = first * seconds, index = -1, step = -1, path = [], spans = [], inks = [], texts = [], ghosts = [];
  const restoreTime = Number.isFinite(resume.t) && resume.t >= 0 && resume.t <= length &&
    (target < 0 || Math.min(scenes.length - 1, Math.floor(resume.t / seconds)) === first);
  if (restoreTime) time = resume.t;
  let requested = !reduceMotion && !navigator.connection?.saveData && (!restoreTime || resume.playing === true);
  saveWith(() => ({t:time,playing:requested}));
  let inView = false, running = false, raf = 0, last = 0;
  let isSeeking = false, resumeSeek = false, copyReset = 0, shareReset = 0, moves = [];
  const status = $("#film-status");
  bar.max = length;
  for (const [n, scene] of scenes.entries()) {
    const opt = new Option(pad(n + 1) + " · " + scene.label, String(n));
    menu.add(opt);
  }
  // The frame contains only local templates rendered at build time. All coordinates are
  // measured from the actual DOM, not recorded screen pixels.
  function measure() {
    const r = stage.getBoundingClientRect();
    if (r.width < 1) return;
    moves = [];
    const cells = frame.querySelectorAll(".v-morph .v-matrix>div");
    frame.querySelectorAll("[data-source]").forEach((el,i)=>{
      const dest = cells[i];
      dest.style.transform = "none";
      const a=el.getBoundingClientRect(), b=dest.getBoundingClientRect();
      moves.push([dest, a.left-b.left+(a.width-b.width)/2,a.top-b.top+(a.height-b.height)/2]);
    });
    path = [{t:0,x:r.width*.39,y:r.height*.73}];
    for (const el of frame.querySelectorAll("[data-hit]")) {
      const box = el.getBoundingClientRect();
      for (const entry of el.dataset.hit.split(" ").filter(Boolean)) {
        const t = parseFloat(entry);
        if (path.some(key => key.t === t)) continue;
        path.push({t, x: box.left - r.left + box.width/2, y: box.top - r.top + box.height/2, click: entry.endsWith("*")});
      }
    }
    path.sort((a,b) => a.t-b.t);
  }
  function mount(n) {
    index = n;
    const s = scenes[n];
    player.dataset.scene = shareIds[n];
    menu.value = n;
    $("#scene-name").textContent = s.label;
    $("#scene-label").textContent = tr(["公式工作台","数学笔记","AI 原生","竞赛库","周计划","备份与恢复"],
      ["Formula editor","Math notes","AI assistant","Competitions","Weekly plan","Backup and restore"])[s.topic];
    $("#scene-count").textContent = pad(n+1)+" / "+scenes.length;
    $("#scene-heading").innerHTML = s.heading.replace("|",en ? "<br> " : "<br>");
    s.steps.forEach((label,i) => { cues[i].querySelector("span").textContent = label; cues[i].setAttribute("aria-label",en ? `Show step ${i+1}. ${label}` : "查看第 "+(i+1)+" 步，"+label); });
    chapters.forEach((b,i) => b.setAttribute("aria-pressed", String(i === s.topic)));
    skips[0].disabled = !n;
    skips[1].disabled = n === scenes.length-1;
    $("#film-next span").textContent = n === scenes.length-1 ? tr("重新播放", "Replay") : tr("下一段 · ", "Next · ")+scenes[n+1].label;
    $("[data-formula-copy]").hidden = !s.tex;
    $("[data-formula-copy] span").textContent = tr("复制公式", "Copy formula");
    clearTimeout(copyReset);
    clearTimeout(shareReset);
    $("[data-share] span").textContent=tr("复制本段链接", "Copy demo link");
    frame.innerHTML = s.html;
    const timed = (key) => [...frame.querySelectorAll("[data-"+key+"]")].map(el => [el,...el.dataset[key].split(" ").map(Number)]);
    spans = timed("span");
    inks = timed("ink");
    texts = timed("type");
    ghosts = timed("ghost");
    measure();
    step = -1;
  }
  function paint(t) {
    const quiet = reduceMotion;
    const show = (el, value) => {
      el.style.opacity = value;
      el.style.visibility = value === 0 ? "hidden" : "visible";
    };
    for (const [el,a,b] of spans) {
      const opacity = quiet ? +(t >= a && t < b) :
        Math.min(a === 0 ? 1 : ease(clamp((t-a+.105)/.21)), ease(clamp((b+.105-t)/.21)));
      show(el, opacity);
    }
    // Move the four selected table values to their individual matrix cells.
    if (moves.length) {
      const f=quiet ? 0 : 1-ease(clamp((t-3.17)/.78));
      for (const [el,x,y] of moves) el.style.transform="translate("+x*f+"px,"+y*f+"px) scale("+(1-f*.56)+")";
    }
    for (const [el,a] of inks) {
      el.style.setProperty("--coverage", (quiet ? +(t >= a) : ease(clamp((t-a)/.53)))*100+"%");
    }
    for (const [el,a] of texts) {
      const count = el.textContent.length;
      const k = quiet ? +(t>=a) : Math.round(clamp((t-a)/Math.min(1.53,count*.1))*count)/count;
      el.style.clipPath = "inset(0 "+((1-k)*100)+"% 0 0)";
    }
    if (!path.length) return;
    const stop = path.findIndex(p=>p.t>t);
    const prev = path[stop < 0 ? path.length-1 : Math.max(0,stop-1)];
    const next = path[stop] || prev;
    const moving = ghosts.find(([,a,b])=>t>=a && t<b);
    const duration = Math.max(.001,Math.min(next.t-prev.t,moving?1.27:.75));
    const mix = quiet || next===prev ? 0 : ease(clamp(1-(next.t-t)/duration));
    const lift = quiet ? 0 : Math.sin(mix*Math.PI)*Math.min(22,Math.abs(next.x-prev.x)*.12);
    const x = prev.x+(next.x-prev.x)*mix, y = prev.y+(next.y-prev.y)*mix-lift;
    const press = prev.click ? clamp((t-prev.t)/.42) : 1;
    cursor.style.transform = "translate3d("+x+"px,"+y+"px,0)";
    cursor.style.opacity = quiet || path.length === 1 ? 0 : Math.min(clamp(t/.28),clamp((path.at(-1).t+.77-t)/.35));
    cursor.firstElementChild.style.opacity = 1-press;
    cursor.firstElementChild.style.transform = "translate(-50%,-50%) scale("+(.2+press)+")";
    cursor.lastElementChild.style.transform = "scale("+(.78+.22*press)+")";
    for (const [el,a,b] of ghosts) {
      el.style.visibility = quiet || t < a || t>=b ? "hidden" : "visible";
      el.style.transform = "translate3d("+x+"px,"+y+"px,0) translate(-83%,-83%)";
    }
  }
  function draw() {
    const n = Math.min(scenes.length-1,Math.floor(time/seconds));
    if (n!==index) mount(n);
    const t = time - n*seconds;
    const k = Math.min(2,Math.floor(3*t/seconds));
    if (step !== k) {
      step = k;
      cues.forEach((el,i)=>{
        if (k===i) el.setAttribute("aria-current","step");
        else el.removeAttribute("aria-current");
      });
      bar.setAttribute("aria-valuetext",scenes[n].label+tr("，第 ",", step ")+(k+1)+tr(" 步，",". ")+scenes[n].steps[k]);
    }
    bar.value = time.toFixed(1);
    bar.style.setProperty("--played",(time/length)*100+"%");
    const clock = stamp(time);
    if ($("#elapsed").textContent !== clock) $("#elapsed").textContent = clock;
    paint(t);
  }
  function tick(now) {
    if (!running) return;
    time = Math.min(length,time + Math.min(.125,Math.max(0,now-last)/1000));
    last = now;
    draw();
    if (time >= length) { requested = false; sync(); }
    else raf = requestAnimationFrame(tick);
  }
  function sync() {
    const otherDialog = all("dialog[open]").some(d=>d!==theater);
    const go = requested && !isSeeking && !document.hidden && !otherDialog && (inView || theater.open);
    if (go !== running) {
      cancelAnimationFrame(raf);
      running = go;
      last = performance.now();
      if (go) raf = requestAnimationFrame(tick);
    }
    player.dataset.state = running ? "playing" : time>=length ? "finished" : "paused";
    play.title = running ? tr("暂停", "Pause") : time>=length ? tr("重新播放", "Replay") : tr("播放", "Play");
    play.setAttribute("aria-label",play.title);
  }
  function seek(to, autoplay = requested, announce = true) {
    time = Math.max(0,Math.min(length,to));
    requested = autoplay && time<length;
    last = performance.now();
    draw();
    sync();
    if (announce) status.textContent = scenes[index].label+tr("，",". ")+scenes[index].steps[step];
  }
  const goTo = n => seek(n*seconds+(reduceMotion ? 2.55 : 0),!reduceMotion);
  function toggle() { seek(time===length ? 0 : time,!running); }
  function watch() {
    seek(0, true);
    if (matchMedia("(max-height:530px) and (orientation:landscape)").matches) {
      fullscreen(true);
      return;
    }
    const top=$(".top").offsetHeight;
    const area=innerHeight-top;
    const goal=player.offsetHeight>area+55 ? $(".projector") : player;
    const y=scrollY+goal.getBoundingClientRect().top-top-Math.max(8,(area-goal.offsetHeight)/2);
    window.scrollTo({top:y,behavior:reduceMotion?"instant":"smooth"});
    player.focus({preventScroll:true});
  }
  $("[data-watch]").addEventListener("click",()=>{
    if (reduceMotion) {
      watch();
      seek(2.55,false);
    } else watch();
  });
  $("[data-restart]").addEventListener("click",watch);
  play.addEventListener("click",toggle);
  stage.addEventListener("click",toggle);
  chapters.forEach((button,i)=>button.addEventListener("click",()=>goTo(scenes.findIndex(s=>s.topic===i))));
  menu.addEventListener("change",()=>goTo(Number(menu.value)));
  skips.forEach(b=>b.addEventListener("click",()=>goTo(index+Number(b.dataset.skip))));
  $("#film-next").addEventListener("click",()=>goTo((index+1)%scenes.length));
  // Stopping on each selected step makes it possible to study fast movements and
  // makes all three outcomes available with Reduce Motion turned on.
  cues.forEach((el,i)=>el.addEventListener("click",()=>seek(index*seconds+([2.55,5.41,9.54][i]),false)));
  bar.addEventListener("pointerdown",()=>{
    isSeeking=true;
    resumeSeek=requested;
    sync();
  });
  const endSeek = ()=>{
    if(!isSeeking) return;
    isSeeking=false;
    seek(+bar.value,resumeSeek);
  };
  window.addEventListener("pointerup",endSeek);
  window.addEventListener("pointercancel",endSeek);
  bar.addEventListener("input",()=>seek(+bar.value,false,false));
  bar.addEventListener("change",endSeek);
  player.addEventListener("keydown",e=>{
    if (e.target.matches("select,input") || e.metaKey || e.ctrlKey || e.altKey) return;
    const delta = {ArrowLeft:-1, ArrowRight:1}[e.key];
    if (delta) {
      e.preventDefault();
      seek(Math.max(0,Math.min(scenes.length-1,index+delta))*seconds,running);
    } else if (e.key===" " && !e.target.closest("button")) {
      e.preventDefault();
      toggle();
    }
  });
  function fullscreen(on) {
    if(on) {
      home.style.height = player.offsetHeight+"px";
      theater.append(player);
      theater.showModal();
    } else {
      home.append(player);
      home.style.height = "";
    }
    expand.title = on ? tr("退出放大", "Exit expanded tour") : tr("放大演示", "Expand tour");
    expand.setAttribute("aria-label", expand.title);
    expand.focus({preventScroll:true});
    measure();
    draw();
    sync();
  }
  $(".leave-film").addEventListener("click",()=>theater.close());
  expand.addEventListener("click",()=>theater.open?theater.close():fullscreen(true));
  theater.addEventListener("close",()=>fullscreen(false));
  const size = $("#still-size"), image = $("#still-image");
  function resizePicture(native) {
    size.setAttribute("aria-pressed",String(native));
    size.querySelector("span").textContent = native?tr("适应窗口", "Fit to window"):tr("原始大小", "Actual size");
    image.classList.toggle("natural",native);
    image.parentElement.scrollTo(0,0);
  }
  size.addEventListener("click",()=>resizePicture(!image.classList.contains("natural")));
  image.addEventListener("click",()=>size.click());
  $("[data-picture]").addEventListener("click",()=>{
    const scene = scenes[index];
    $("#still-title").textContent = scene.alt;
    image.alt = scene.alt;
    image.src="assets/"+scene.pic+".png";
    resizePicture(false);
    still.showModal();
    sync();
  });
  // Only an explicit request for a recording loads a video. Browsing these
  // examples keeps the main animation's chapter, time and pause state intact.
  const recording = $("#recording"), video = $("#clip"), options = $("#clip-menu");
  const prevClip = $("#clip-prev"), nextClip = $("#clip-next"), failure = $("#clip-error");
  const explanations = {
    snap: "把 2 拖到 x 旁边，分别预览上标和分母。回到右上角松手，得到 x²。",
    matrix: "开启拖拽复制，把矩阵左上角的 2 拖到 x 的右上角。原来的 2 还在。",
    derive: "逐行回看推导。给 x 代入负数，检查化简前后的结果是否相同。",
    cases: "从另一条公式拖出 x，补进分段函数的第一行，原式保持不变。",
    notes: "输入 [[，选中另一篇笔记里的公式。在阅读模式下点开链接，预览原式。",
    recall: "遮住求根公式的分母，自己填入 2a，再和原式核对。",
    compare: "选中问题，引用另一篇笔记里的定义。点 S2 回看引用原文，核对预设的 AI 回答。",
    quiz: "请 AI 根据选中的内容出题，先回答再插回笔记。这里使用预设的题目和答案。",
    contest: "从一份虚构的校内通知中识别截止时间，核对后再安排备赛。",
    week: "把三次练习加入周计划并创建笔记。从笔记返回周历，查看周一、周三和周六的安排。",
    review: "从周历打开错题，独立重做、核对要点。标记已掌握，复习日程也会同步完成。",
    backup: "预演恢复，先看备份和当前资料的差异，再把备份恢复到独立副本。"
  };
  for (const entry of menu.options) options.add(entry.cloneNode(true));
  let clipIndex = 0;
  // Timed text is available below the original Mac recordings and in the
  // native player's captions menu. No external tracks or network calls.
  const captions = en && window.MyTHinkCaptions;
  const comment = $("#clip-comment");
  let currentLines = [], cc;
  function syncCaption() {
    if (!currentLines.length) return;
    const t = video.currentTime;
    let i = currentLines.length - 1;
    while (i && t < currentLines[i][0]) i--;
    const text = currentLines[i][1];
    if (comment.textContent !== text) comment.textContent = text;
  }
  if (captions) {
    for (const event of ["timeupdate","seeked","playing"]) video.addEventListener(event,syncCaption);
    if (window.VTTCue && video.addTextTrack) {
      cc = video.addTextTrack("captions","English","en");
      video.addEventListener("loadedmetadata",()=>{
        if (!recording.open || !Number.isFinite(video.duration)) return;
        const mode = cc.mode;
        cc.mode = "hidden";
        for (const cue of Array.from(cc.cues || [])) cc.removeCue(cue);
        currentLines.forEach(([start, text],i)=>{
          const end = Math.min(currentLines[i+1]?.[0] ?? video.duration,video.duration);
          if (end > start) cc.addCue(new VTTCue(start,end,text));
        });
        cc.mode = mode;
      });
    }
  }
  function selectClip(n) {
    clipIndex = n;
    const id = shareIds[n];
    options.value = String(n);
    $("#clip-name").textContent = scenes[n].label;
    $("#clip-count").textContent = pad(n+1)+" / "+pad(scenes.length);
    currentLines = captions?.[id] || [];
    comment.textContent = currentLines[0]?.[1] || (en ? scenes[n].steps.join(" ") : explanations[id]);
    prevClip.disabled = n === 0;
    nextClip.disabled = n === scenes.length-1;
    failure.hidden = true;
    failure.querySelector("a").href = "assets/" + scenes[n].pic + ".png";
    video.hidden = false;
    video.src = "assets/demo/" + id + ".mp4";
    // iOS Low Power Mode can require an additional tap. Native controls stay usable.
    video.play().catch(() => {});
  }
  $("#watch-clip").addEventListener("click",() => {
    recording.showModal();
    sync();
    selectClip(index);
  });
  options.addEventListener("change",() => selectClip(+options.value));
  prevClip.addEventListener("click",() => selectClip(clipIndex-1));
  nextClip.addEventListener("click",() => selectClip(clipIndex+1));
  recording.addEventListener("keydown",e => {
    if (e.target.matches("video,select") || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "ArrowLeft") prevClip.click();
    if (e.key === "ArrowRight") nextClip.click();
  });
  video.addEventListener("error",() => {
    if (!recording.open || !video.error) return;
    failure.hidden = false;
    video.hidden = true;
  });
  document.addEventListener("visibilitychange",() => {
    if (document.hidden && recording.open) video.pause();
  });
  recording.addEventListener("close",() => {
    video.pause();
    video.removeAttribute("src");
    video.load();
  });

  $("[data-share]").addEventListener("click",async()=>{
    const n=index;
    const url=new URL(document.querySelector("link[rel=canonical]").href);
    url.searchParams.set("demo",shareIds[n]);
    url.hash="study";
    try {
      await navigator.clipboard.writeText(url.href);
      if(n!==index) return;
      const label=$("[data-share] span");
      status.textContent=label.textContent=tr("链接已复制", "Link copied");
      clearTimeout(shareReset);
      shareReset=setTimeout(()=>{label.textContent=tr("复制本段链接", "Copy demo link");},1700);
    } catch { window.prompt(tr("复制本段链接", "Copy demo link"),url.href); }
  });
  $("[data-formula-copy]").addEventListener("click",async()=>{
    const n = index;
    const tex = scenes[n].tex;
    if(!tex) return;
    try {
      await navigator.clipboard.writeText(tex);
      if (index!==n) return;
      const label=$("[data-formula-copy] span");
      label.textContent = tr("已复制", "Copied");
      status.textContent=tr("LaTeX 已复制", "LaTeX copied");
      clearTimeout(copyReset);
      copyReset = setTimeout(()=>{label.textContent = tr("复制公式", "Copy formula");},1750);
    } catch {
      window.prompt(tr("复制 LaTeX", "Copy LaTeX"),tex);
    }
  });
  const logo=$("[data-brand-motion]");
  const intro=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting) return;
    if(!reduceMotion) logo.src="assets/mythink-motion.svg";
    intro.disconnect();
  });
  intro.observe(logo);
  new IntersectionObserver(([entry])=>{
    inView = entry.isIntersecting && entry.intersectionRatio>=.36;
    sync();
  }, {threshold:[0,.36,.75]}).observe(stage);
  const layout = () => {measure();paint(time-index*seconds);};
  new ResizeObserver(layout).observe(stage);
  document.fonts.ready.then(layout);
  document.addEventListener("visibilitychange",sync);
  const dialogs = new MutationObserver(sync);
  all("dialog").forEach(el=>dialogs.observe(el,{attributes:true,attributeFilter:["open"]}));
  reduced.addEventListener("change",event=>{
    reduceMotion = event.matches;
    if(reduceMotion) {requested=false;logo.src="assets/mythink.svg";}
    draw();
    sync();
  });
  draw();
  sync();
})();
