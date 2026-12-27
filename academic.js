// All content and navigation also work without JavaScript.
const nav = [...document.querySelectorAll('nav a')];
const home = document.body.classList.contains('profile');
const language = document.querySelector('.language');
const target = language.getAttribute('href');
const sections = home ? nav.map(a => document.getElementById(a.hash.slice(1))) : [];

function markCurrent(index) {
  for (const [i, link] of nav.entries()) {
    if (i === index) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

if (home) {
  let scheduled = false;
  let last = -1;
  function trackSection() {
    scheduled = false;
    const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    const point = Math.min(window.innerHeight * .32, 200);
    let current = 0;
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= point) current = index;
    });
    if (bottom) current = sections.length - 1;
    const anchor = nav.findIndex(link => link.hash === location.hash);
    if (bottom && anchor >= 0 && sections[anchor].getBoundingClientRect().top >= 0) current = anchor;
    if (current !== last) {
      markCurrent(current);
      last = current;
    }
  }
  function schedule() {
    if (!scheduled) requestAnimationFrame(trackSection);
    scheduled = true;
  }
  addEventListener('scroll', schedule, {passive: true});
  addEventListener('resize', schedule);
  addEventListener('hashchange', schedule);
  addEventListener('pageshow', schedule);
  trackSection();
} else {
  markCurrent(1);
}

function preserveAnchor() {
  const hash = location.hash;
  language.setAttribute('href', target + (document.getElementById(hash.slice(1)) ? hash : ''));
}
preserveAnchor();
addEventListener('hashchange', preserveAnchor);

const copy = document.getElementById('copy');
if (copy && navigator.clipboard?.writeText) {
  const status = document.querySelector('.status');
  const email = document.getElementById('email-link');
  const en = document.documentElement.lang === 'en';
  let timer;
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(email.textContent.trim());
      status.textContent = en ? 'Email copied' : '邮箱已复制';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(email.querySelector('span'));
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = en ? 'Selected. Copy manually.' : '已选中，请手动复制';
    }
    clearTimeout(timer);
    timer = setTimeout(() => { status.textContent = ''; }, 2200);
  });
}

// Leave native controls in place when scripts are unavailable.
const startRecording = document.querySelector('.recording button');
if (startRecording) {
  const clip = document.getElementById(startRecording.getAttribute('aria-controls'));
  if (clip?.canPlayType('video/mp4')) {
    clip.controls = false;
    startRecording.hidden = false;
    startRecording.addEventListener('click', () => {
      startRecording.hidden = true;
      clip.controls = true;
      clip.focus({ preventScroll: true });
      clip.play().catch(() => { /* Playback may require a tap on the native controls. */ });
    }, { once: true });
  }
}
