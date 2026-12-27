"use strict";
(() => {
  const {english: en, resume, saveWith} = window.MyTHinkLanguage || {
    english:document.documentElement.lang === "en", resume:{}, saveWith(){}
  };
  const tr = (zh, english) => en ? english : zh;
  const $ = (selector,parent=document) => parent.querySelector(selector);
  const all = (selector,parent=document) => [...parent.querySelectorAll(selector)];
  const guide = $("#study"), topics = all("[data-group]",guide), jump = $(".jump select",guide);
  const nav = $(".demo-index"), header = $(".top"), theater = $("#theater");
  const scenes = window.MyTHinkScenes;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let reduceMotion = reduced.matches;
  const automatic = () => !reduceMotion && !navigator.connection?.saveData;
  const clamp = x => Math.max(0,Math.min(1,x));
  const ease = t => t*t*(3-2*t);
  const seconds = 10;

  // Independent local clocks. Only the featured illustration requests animation frames.
  let featured = null, current = null, expanded = null, manual = null;
  let tickFrame = 0, layoutFrame = 0, last = 0, noticeTimer;
  const visibleSoon = new IntersectionObserver(items => {
    for (const item of items) if (item.isIntersecting) {
      byId.get(item.target.dataset.demo).mount();
      visibleSoon.unobserve(item.target);
    }
    refresh();
  },{rootMargin:"480px 0px"});

  function createDemo(article,n) {
    const scene = scenes[n], id = article.dataset.demo;
    const figure = $(".illustration",article), stage = $(".screen",figure);
    const frame = $(".scene-art",stage), cursor = $(".scene-pointer",stage);
    const play = $(".play-control",figure), expand = $(".grow-demo",figure);
    const precise = $(".precise input",figure), elapsed = $(".precise span",figure);
    const steps = all(".moment",figure), note = $(".action-note",figure);
    const name = $(".kicker span:last-child",article).textContent;
    const bounds = [0,...article.dataset.breaks.split(",").map(Number),seconds];
    const cues = article.dataset.cues.split(",").map(Number);
    const saved = resume.demos?.[id];
    const restored = Number.isFinite(saved?.time) && saved.time >= 0 && saved.time <= seconds;
    let time = restored ? saved.time : cues[0];
    let started = restored, wants = automatic() && (!restored || saved.enabled === true);
    let ready = false, step = -1, running = false, seeking = false, beforeSeek = false;
    let path = [], moves = [], spans = [], inks = [], texts = [], ghosts = [];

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

    function mount() {
      if (ready) return;
      ready = true;
      // Build the diagram only as it approaches the viewport. The source is a
      // bundled template containing the original KaTeX and local SVG symbols.
      frame.innerHTML = scene.html;
      const timed = key => all("[data-"+key+"]",frame).map(el =>
        [el,...el.dataset[key].split(" ").map(Number)]);
      spans = timed("span");
      inks = timed("ink");
      texts = timed("type");
      ghosts = timed("ghost");
      resize();
      new ResizeObserver(resize).observe(stage);
    }
    function resize() {
      if (!ready || stage.clientWidth < 1) return;
      measure();
      render();
    }
    function render() {
      const k = time < bounds[1] ? 0 : time < bounds[2] ? 1 : 2;
      if (k !== step) {
        step = k;
        steps.forEach((button,i)=>{
          button.toggleAttribute("data-past",i<step);
          if (i!==step) button.removeAttribute("aria-current");
          else button.setAttribute("aria-current","step");
        });
        note.textContent = scene.steps[step];
        figure.dataset.step = String(step+1);
        precise.setAttribute("aria-valuetext",scene.steps[step]);
      }
      const fraction = clamp((time-bounds[k])/(bounds[k+1]-bounds[k]));
      steps[k].style.setProperty("--progress",String(.12+.88*fraction));
      const tenth = time.toFixed(1);
      if (precise.valueAsNumber !== +tenth) precise.value = tenth;
      const clock = "0:"+String(Math.floor(time)).padStart(2,"0");
      if (elapsed.textContent!==clock) elapsed.textContent=clock;
      paint(time);
    }
    function setRunning(value) {
      if (value && !started) { started=true;time=0;render(); }
      running = value;
      const label = running ? tr("暂停","Pause") : tr("播放","Play");
      figure.dataset.state = running ? "playing" : "paused";
      play.title = label;
      play.setAttribute("aria-label",label+" · "+name);
    }
    function advance(delta) {
      time += delta;
      if (time >= seconds) time -= seconds;
      render();
    }
    function seek(t,enabled) {
      mount();
      time = Math.max(0,Math.min(seconds,t));
      started = true;
      wants = enabled;
      manual = demo;
      render();
      update();
    }
    function toggle() {
      seek(running ? time : !started || time>=seconds ? 0 : time, !running);
    }
    function enlarge(on) {
      const label = on ? tr("退出放大","Exit expanded view") : tr("放大演示","Expand demo");
      expand.title=label;
      expand.setAttribute("aria-label",label+" · "+name);
      resize();
    }
    const demo = {article,figure,stage,id,name,scene,mount,resize,advance,setRunning,expand,enlarge,
      state:()=>started?{time,enabled:wants}:null,
      enabled:()=>wants&&!seeking,
      preference:()=>{if(!automatic()) wants=false; if(ready)render();}
    };
    setRunning(false);
    play.addEventListener("click",toggle);
    stage.addEventListener("click",toggle);
    steps.forEach((button,k)=>button.addEventListener("click",()=>seek(cues[k],false)));
    figure.addEventListener("keydown",e=>{
      if (e.target===precise || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key==="ArrowRight" || e.key==="ArrowLeft") {
        e.preventDefault();
        const k = (step+(e.key==="ArrowRight"?1:2))%3;
        seek(cues[k],false);
        if (e.target.closest(".moment")) steps[k].focus({preventScroll:true});
      }
    });
    precise.addEventListener("pointerdown",()=>{
      beforeSeek=wants;seeking=true;update();
    });
    precise.addEventListener("input",()=>seek(precise.valueAsNumber,false));
    function stopSeek() {
      if (!seeking) return;
      seeking=false;
      seek(precise.valueAsNumber,beforeSeek);
    }
    for(const type of ["pointerup","pointercancel","lostpointercapture","change","blur"]) {
      precise.addEventListener(type,stopSeek);
    }
    expand.addEventListener("click",()=>theater.open?theater.close():openLarge(demo));
    $("[data-recording]",article).addEventListener("click",e=>{
      if (nativeLink(e)) return;
      e.preventDefault(); openClip(demo);
    });
    $("[data-picture]",article).addEventListener("click",e=>{
      if (nativeLink(e)) return;
      e.preventDefault(); openImage(demo);
    });
    $("[data-share]",article).addEventListener("click",()=>{
      const url = new URL($("link[rel=canonical]").href);
      url.hash = article.id;
      copy(url.href,tr("复制链接","Copy link"),tr("链接已复制","Link copied"));
    });
    $("[data-formula-copy]",article)?.addEventListener("click",()=>{
      copy(scene.tex,tr("复制 LaTeX","Copy LaTeX"),tr("公式已复制","LaTeX copied"));
    });
    return demo;
  }
  const demos = all("[data-demo]",guide).map(createDemo);
  const byId = new Map(demos.map(demo=>[demo.id,demo]));
  saveWith(()=>({demos:Object.fromEntries(demos.map(d=>[d.id,d.state()]).filter(([,s])=>s))}));

  function identify(demo) {
    if (demo===current) return;
    current=demo;
    guide.dataset.current=demo.id;
    jump.value=demo.id;
    $(".jump-current").textContent=demo.name;
    for(const topic of topics) {
      if(topic.dataset.group===demo.article.dataset.category) topic.setAttribute("aria-current","location");
      else topic.removeAttribute("aria-current");
    }
  }
  function tick(now) {
    if (!featured) return;
    featured.advance(Math.max(0,Math.min(.09,(now-last)/1000)));
    last=now;
    tickFrame=requestAnimationFrame(tick);
  }
  function run(next) {
    if (featured===next) return;
    if (featured) {
      cancelAnimationFrame(tickFrame);
      featured.setRunning(false);
    }
    featured=next;
    if(featured) {
      featured.mount();
      featured.setRunning(true);
      last=performance.now();
      tickFrame=requestAnimationFrame(tick);
    }
  }
  // Keep the last visible article across a phone/tablet rotation, even if
  // a dialog is open. Browser chrome changes height without changing width.
  let viewWidth=innerWidth, viewHeight=innerHeight, reading=null, turned=false;
  function update() {
    const width=innerWidth, height=innerHeight;
    if (reading && (width>height)!==(viewWidth>viewHeight) &&
        Math.abs(width-viewWidth)>=64 && Math.min(width,viewWidth)<=900) turned=true;
    viewWidth=width;
    viewHeight=height;
    if(document.hidden) return run(null);
    // The theater's close handler puts the original figure back before refresh.
    if(expanded) return run(theater.open && expanded.enabled()?expanded:null);
    if($("dialog[open]")) return run(null);
    if(turned && reading?.hash===location.hash){
      reading.article.scrollIntoView({behavior:"instant",block:"start"});
    }
    turned=false;
    reading=null;
    const head=header.getBoundingClientRect().bottom;
    const base=head+(getComputedStyle(nav).position==="sticky"?nav.offsetHeight:0);
    const bottom=innerHeight, room=bottom-base;
    const box=guide.getBoundingClientRect();
    if(room<=0||box.top>=bottom||box.bottom<=head){
      manual=null;
      return run(null);
    }
    // Match the illustration nearest the reading area. Never move the viewport
    // or advance into the next article when an animation finishes.
    const middle=base+room*.46;
    let selected=null,score=-Infinity,canPlay=false;
    for(const demo of demos){
      const row=demo.article.getBoundingClientRect();
      if(row.bottom<=base||row.top>=bottom)continue;
      const stage=demo.stage.getBoundingClientRect();
      const seen=Math.max(0,Math.min(stage.bottom,bottom)-Math.max(stage.top,base));
      const ratio=seen/Math.max(1,Math.min(room,stage.height));
      const distance=Math.abs(middle-(stage.top+stage.bottom)/2);
      const fixed=manual===demo && ratio>.15;
      const pointed=Math.abs(row.top-base)<6;
      const priority=fixed?4:pointed?3:ratio-distance/room;
      if(priority>score){
        score=priority;selected=demo;canPlay=fixed||ratio>=.38;
      }
    }
    if(!selected) return run(null);
    if(manual!==selected)manual=null;
    if(canPlay) reading={article:selected.article,hash:location.hash};
    identify(selected);
    run(canPlay&&selected.enabled()?selected:null);
  }

  function refresh(){
    if (!layoutFrame) layoutFrame=requestAnimationFrame(()=>{layoutFrame=0;update()});
  }
  window.addEventListener("scroll",()=>{manual=null;refresh()},{passive:true});
  window.addEventListener("resize",refresh);
  document.addEventListener("visibilitychange",update);
  const modals=new MutationObserver(update);
  for(const dialog of all("dialog"))modals.observe(dialog,{attributes:true,attributeFilter:["open"]});
  reduced.addEventListener("change",()=>{
    reduceMotion=reduced.matches;
    demos.forEach(d=>d.preference());
    update();
  });
  for(const demo of demos)visibleSoon.observe(demo.article);
  document.fonts.ready.then(()=>{
    demos.forEach(d=>d.resize());refresh();
  });

  // New links are ordinary anchors. Translate legacy links from the portfolio
  // and previously shared URLs once, without adding a browser history entry.
  const original=new URL(location.href);
  const legacy=byId.get(original.searchParams.get("demo"));
  if (legacy && (!original.hash||original.hash==="#study")){
    original.searchParams.delete("demo");
    original.hash=legacy.article.id;
    try {history.replaceState(history.state,"",original.href)}catch{}
    legacy.article.scrollIntoView({behavior:"instant",block:"start"});
  }
  function targetChanged(){
    const target=byId.get(location.hash.slice(6));
    if(target&&location.hash.startsWith("#demo-")) {
      manual=null;
      target.mount();
    }
    refresh();
  }
  window.addEventListener("hashchange",targetChanged);
  window.addEventListener("pageshow",targetChanged);
  jump.addEventListener("change",()=>{
    const chosen=byId.get(jump.value);
    if (!chosen) return;
    manual=null;
    if (location.hash==="#"+chosen.article.id)chosen.article.scrollIntoView({block:"start"});
    else location.hash=chosen.article.id;
    chosen.mount();
  });
  targetChanged();

  // Enlarging reparents the very same diagram, so no state or progress is lost.
  let spacer;
  function openLarge(demo) {
    if (expanded||theater.open) return;
    demo.mount();
    expanded=demo;
    spacer=document.createElement("div");
    spacer.setAttribute("aria-hidden","true");
    spacer.style.gridArea="art";
    spacer.style.height=demo.figure.offsetHeight+"px";
    demo.figure.before(spacer);
    const style=getComputedStyle(demo.article);
    for(const prop of ["--accent","--tint","--glow","--grid"])theater.style.setProperty(prop,style.getPropertyValue(prop));
    $("#theater-title").textContent=demo.name;
    $(".theater-content").append(demo.figure);
    theater.showModal();
    demo.enlarge(true);
    demo.expand.focus({preventScroll:true});
    update();
  }
  theater.addEventListener("close",()=>{
    if(!expanded)return;
    const demo=expanded;
    expanded=null;
    spacer.replaceWith(demo.figure);
    demo.enlarge(false);
    demo.expand.focus({preventScroll:true});
    refresh();
  });
  const still=$("#still"),size=$("#still-size"),image=$("#still-image");
  function resizePicture(native) {
    size.setAttribute("aria-pressed",String(native));
    $("span",size).textContent=native?tr("适应窗口","Fit to window"):tr("原始大小","Actual size");
    image.classList.toggle("natural",native);
    image.parentElement.scrollTo(0,0);
  }
  size.addEventListener("click",()=>resizePicture(!image.classList.contains("natural")));
  image.addEventListener("click",()=>size.click());
  function openImage(demo) {
    $("#still-title").textContent=demo.name;
    image.alt=demo.scene.alt;
    image.src="assets/"+demo.scene.pic+".png";
    resizePicture(false);
    still.showModal();
  }
  const recording=$("#recording"), video=$("#clip"),failure=$("#clip-error");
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
  function openClip(demo) {
    const id=demo.id;
    $("#clip-name").textContent=demo.name+tr(" · Mac 实机录屏"," · Mac video");
    currentLines=captions?.[id]||[];
    comment.textContent=currentLines[0]?.[1]||(en?demo.scene.steps.join(" "):explanations[id]);
    failure.hidden=true;
    $("a",failure).href="assets/"+demo.scene.pic+".png";
    video.hidden=false;
    recording.showModal();
    video.src="assets/demo/"+id+".mp4";
    video.play().catch(()=>{});
  }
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
  const nativeLink=e=>e.defaultPrevented||e.metaKey||e.altKey||e.ctrlKey||e.shiftKey||e.button!==0;
  async function copy(value,label,message) {
    try {
      await navigator.clipboard.writeText(value);
      const notice=$("#demo-notice");
      clearTimeout(noticeTimer);
      notice.textContent=message;
      noticeTimer=setTimeout(()=>{notice.textContent=""},1700);
    } catch {window.prompt(label,value)}
  }
  identify(byId.get(location.hash.slice(6))||demos[0]);
  update();
})();
