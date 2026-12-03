// Басты бет: тақырып сөздері мен карточкалардың пайда болу анимациясы (anime.js)
import { animate, stagger } from 'animejs';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const title = document.querySelector('.hub-hero h1');

// Тақырыпты сөздерге бөлу
const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
const nodes = [];
while (walker.nextNode()) nodes.push(walker.currentNode);
nodes.forEach(n => {
  const frag = document.createDocumentFragment();
  n.textContent.split(/(\s+)/).forEach(part => {
    if (!part) return;
    if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
    const w = document.createElement('span');
    const i = document.createElement('i');
    w.className = 'w';
    i.textContent = part;
    w.appendChild(i);
    frag.appendChild(w);
  });
  n.replaceWith(frag);
});

if (!reduce) {
  animate(title.querySelectorAll('.w > i'), { y: ['112%', '0%'], opacity: [0, 1], duration: 1000, ease: 'outExpo', delay: stagger(90, { start: 150 }) });
  animate('.hub-hero p', { y: [24, 0], opacity: [0, 1], duration: 900, ease: 'outQuart', delay: 500 });
  animate('.card', { y: [40, 0], opacity: [0, 1], duration: 900, ease: 'outQuart', delay: stagger(80, { start: 650 }) });
  animate('.hub-head', { opacity: [0, 1], duration: 800 });
}
