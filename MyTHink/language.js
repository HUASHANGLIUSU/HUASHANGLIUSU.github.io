"use strict";
// The link always works as plain HTML. With scripts enabled it also keeps the
// active section and carries transient exercise state across one language change.
window.MyTHinkLanguage = (() => {
  const english = document.documentElement.lang === "en";
  const link = document.querySelector("a.language");
  const other = link.getAttribute("href");
  const film = document.getElementById("film");
  const workbench = document.getElementById("play-home");
  const faq = [...document.querySelectorAll(".answers details")];
  const key = "MyTHink.languageTransition";
  const readers = [];
  let resume = {};
  try {
    const transition = JSON.parse(sessionStorage.getItem(key));
    if (transition) {
      sessionStorage.removeItem(key);
      const age = Date.now() - transition.created;
      if (transition.to === location.href && age >= 0 && age < 60000 && transition.data) {
        resume = transition.data;
      }
    }
  } catch { /* Browsers can disallow storage, especially for local files. */ }
  if (Array.isArray(resume.questions)) {
    faq.forEach((item,i) => { item.open = resume.questions.includes(i); });
  }

  function updateLink() {
    const current = document.querySelector("#nav a[aria-current]");
    let hash = current?.hash || "#overview";
    if (hash === "#overview") {
      if (scrollY > 100 && workbench.getBoundingClientRect().top < 135 || location.hash === "#play-home" && scrollY > 0) {
        hash = "#play-home";
      } else if (!location.hash || scrollY < 15) hash = "";
    }
    const scene = hash === "#study" && film.dataset.scene;
    const dest = other + (scene ? "?demo=" + encodeURIComponent(scene) : "") + hash;
    if (link.getAttribute("href") !== dest) link.setAttribute("href",dest);
  }
  // Both the introduction and the interactive editor belong to Overview.
  new IntersectionObserver(updateLink, {threshold:[0,.25,.75,1]}).observe(workbench);
  const changes = new MutationObserver(updateLink);
  changes.observe(document.getElementById("nav"), {subtree:true,attributes:true,attributeFilter:["aria-current"]});
  changes.observe(film, {attributes:true,attributeFilter:["data-scene"]});
  for (const event of ["load","pageshow","hashchange"]) window.addEventListener(event,updateLink);
  link.addEventListener("focus",updateLink);
  link.addEventListener("pointerdown",updateLink);
  link.addEventListener("click",event=>{
    updateLink();
    if (event.defaultPrevented || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    const data = {questions:faq.flatMap((item,i)=>item.open?[i]:[])};
    for (const read of readers) Object.assign(data, read());
    try {
      sessionStorage.setItem(key, JSON.stringify({created:Date.now(),to:link.href,data}));
    } catch { /* The normal link still points to the selected demo. */ }
  });
  updateLink();
  return {english,resume,saveWith(read){readers.push(read);}};
})();
