const theme = document.querySelector('#theme');
function applyTheme(light) {
  document.documentElement.classList.toggle('light', light);
  theme.setAttribute('aria-pressed', String(light));
}

try {
  applyTheme(localStorage.getItem('portfolio-theme') === 'light');
} catch { applyTheme(false); }

theme.addEventListener('click', () => {
  const light = !document.documentElement.classList.contains('light');
  applyTheme(light);
  try {
    localStorage.setItem('portfolio-theme', light ? 'light' : 'dark');
  } catch { /* Storage can be unavailable for local files. */ }
});

const copyButton = document.querySelector('#copy');
let resetLabel;
copyButton.addEventListener('click', async () => {
  const address = document.querySelector('.address');
  try {
    await navigator.clipboard.writeText(address.textContent);
    copyButton.textContent = 'Copied';
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(address);
    copyButton.textContent = 'Select Copy to finish';
  }
  clearTimeout(resetLabel);
  resetLabel = setTimeout(() => { copyButton.textContent = 'Copy email'; }, 2500);
});

// Navigation tracks the visible section, including short sections at the end.
const header = document.querySelector('header');
const navigation = [...document.querySelectorAll('nav a')];
const sections = navigation.map(link => document.querySelector(link.hash));
function updateNav() {
  header.classList.toggle('scrolled', scrollY > 10);
  const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const current = bottom ? sections.length - 1 : sections.findLastIndex(section =>
    section.getBoundingClientRect().top <= header.offsetHeight + 60);
  navigation.forEach((link, index) => {
    link.classList.toggle('current', index === current);
    if (index === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
addEventListener('scroll', updateNav, { passive: true });
new ResizeObserver(updateNav).observe(document.body);
updateNav();

const bio = document.querySelector('#biodata');
document.querySelector('#bio').onclick = () => bio.showModal();
bio.addEventListener('click', event => {
  if (event.target === bio && !bio.matches(':hover')) bio.close();
});

const indiaTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit'
});
function updateTime() {
  document.querySelector('time').textContent = indiaTime.format(new Date());
}
updateTime();
setInterval(updateTime, 10000);

function addLink(parent, url, label, className = '') {
  if (!/^https?:\/\//i.test(url || '')) return;
  const link = document.createElement('a');
  link.href = url;
  link.textContent = label + ' ↗';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.className = className;
  parent.append(link);
}
for (const project of document.querySelectorAll('[data-key]')) {
  const links = portfolioLinks.projects[project.dataset.key];
  const description = project.querySelector('.description');
  addLink(description, links?.demo, 'Live demo');
  addLink(description, links?.source, 'Source code');
}
addLink(document.querySelector('.contact-grid .card:last-child'), portfolioLinks.github, 'GitHub', 'contact-link');

// Draw a family of contours around the photo. Pointer motion shifts their peaks.
const canvas = document.querySelector('canvas');
const context = canvas.getContext('2d');
const motion = document.querySelector('#motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reduced.matches;
let visible = true;
let frame, lastTime = 0, phase = 0, offset = 0, target = 0;
let size, gradient;

function resizeArt() {
  size = canvas.clientWidth;
  const scale = Math.min(2, devicePixelRatio);
  canvas.width = canvas.height = Math.round(size * scale);
  context.setTransform(scale, 0, 0, scale, 0, 0);
  gradient = context.createLinearGradient(0, size, size, 0);
  const light = document.documentElement.classList.contains('light');
  gradient.addColorStop(0, light ? '#006785' : '#528cff');
  gradient.addColorStop(.55, light ? '#008e80' : '#51e6cd');
  gradient.addColorStop(1, light ? '#008899' : '#b1fce8');
  drawArt();
}
function drawArt() {
  context.clearRect(0, 0, size, size);
  context.strokeStyle = gradient;
  context.lineWidth = .85;
  for (let ring = 0; ring < 48; ring++) {
    const depth = ring / 47;
    context.globalAlpha = .67 - .52 * depth;
    context.beginPath();
    for (let point = 0; point < 240; point++) {
      const angle = point * Math.PI / 120;
      const wave = Math.sin(angle * 3 + phase + depth * 4 + offset)
        + .55 * Math.cos(angle * 5 - phase * .8 + depth * 2)
        + .22 * Math.sin(angle * 8 + depth * 4 + phase);
      const radius = size * (.259 + .126 * depth + (.008 + .042 * depth) * wave);
      context.lineTo(size/2 + radius*Math.cos(angle), size/2 + radius*Math.sin(angle));
    }
    context.closePath();
    context.stroke();
  }
}
function animate(now) {
  if (now - lastTime >= 40) {
    phase += Math.min(now - lastTime, 80) * .00033;
    offset += (target - offset) * .07;
    lastTime = now;
    drawArt();
  }
  frame = requestAnimationFrame(animate);
}
function syncMotion() {
  cancelAnimationFrame(frame);
  motion.textContent = paused ? '▷  Play animation' : 'Ⅱ  Pause animation';
  if (visible && !paused) frame = requestAnimationFrame(animate);
}
document.querySelector('.hero').onpointermove = event => target = event.clientX / innerWidth - .5;
motion.onclick = () => { paused = !paused; syncMotion(); };
theme.addEventListener('click', resizeArt);
reduced.onchange = () => { paused = reduced.matches; syncMotion(); };
new ResizeObserver(resizeArt).observe(canvas);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  syncMotion();
}).observe(canvas);
resizeArt();
syncMotion();
