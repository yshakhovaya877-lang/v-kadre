'use strict';
const form = document.querySelector('#project-form');
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const projectType = document.querySelector('#project-type').value;
  const details = document.querySelector('#project-text').value.trim();
  const draft = ['Привет!', projectType && 'Интересует: '+projectType, details].filter(Boolean).join('\n\n');
  const target = new URL('/' + document.querySelector('#recipient').value, form.action);
  target.searchParams.set('text', draft);
  window.location.assign(target.href);
});

const dialog = document.querySelector('.player');
const video = dialog.querySelector('video');

const clips = {
  '1.54': 'creative', '4.1': 'holiday', '6.7': 'story',
  '9.2': 'action', '10.9': 'pro', '13.3': 'site-showcase'
};
for (const button of document.querySelectorAll('[data-reel]')) {
  button.addEventListener('click', () => {
    const clip = clips[button.dataset.reel];
    const version = 'ace1712';
    video.src = 'media/'+clip+'.mp4?v='+version;
    video.muted = false;
    const source = button.getBoundingClientRect();
    dialog.showModal();
    if (!reducedMotion.matches) {
      const x = source.left + source.width / 2 - innerWidth / 2;
      const y = source.top + source.height / 2 - innerHeight / 2;
      dialog.animate([
        { transform: 'translate(' + x * .16 + 'px,' + y * .16 + 'px) scale(.89)', opacity: 0 },
        { transform: 'none', opacity: 1 }
      ], { duration: 290, easing: 'cubic-bezier(.18,.8,.22,1)' });
    }
    video.play().catch(() => {});
  });
}
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  dialog.getAnimations().forEach(animation => animation.cancel());
  video.pause();
});
dialog.addEventListener('click', (event) => {
  if (event.target !== dialog) return;
  const frame = dialog.getBoundingClientRect();
  if (event.clientX < frame.left || event.clientX > frame.right ||
      event.clientY < frame.top || event.clientY > frame.bottom) dialog.close();
});

const photos = document.querySelector('.work-photos');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const hoverDevice = matchMedia('(hover: hover)');
const photoCards = [...photos.querySelectorAll('.work-photo')].map((button) => {
  const img = button.querySelector('img');
  const frames = [img.src];
  const clip = clips[button.dataset.reel];
  const preload = [1, 2].map(async (take) => {
    const frame = new Image();
    frame.src = 'media/'+clip+'-alt-'+take+'.webp';
    try {
      await frame.decode();
      return frame.src;
    } catch {
      return null;
    }
  });
  return { button, img, frames, preload, label: button.querySelector('.photo-label') };
});

let shuffleTimer = 0;
let turn = 0;

// Measure both layouts as a batch. Only transforms move the prints between them.
function pose({ button, label }) {
  const css = getComputedStyle(button);
  return {
    x: button.offsetLeft, y: button.offsetTop,
    labelX: label.offsetLeft, labelY: label.offsetTop,
    angle: parseFloat(css.getPropertyValue('--angle'))
  };
}

function shuffle() {
  const before = photoCards.map(pose);
  turn += 1;
  photoCards.forEach(({ button }, index) => {
    button.dataset.photoPosition = (index + turn) % photoCards.length + 1;
  });
  const after = photoCards.map(pose);
  photoCards.forEach(({ button, img, frames, label }, index) => {
    const slot = Number(button.dataset.photoPosition);
    const front = slot === 5;
    const dx = before[index].x - after[index].x;
    const dy = before[index].y - after[index].y;
    const lift = button.offsetWidth * (front ? .19 : .1);
    const delay = [0, 30, 65, 95, 55, 105, 0][slot];
    const duration = front ? 740 : 640;
    const transform = (x, y, angle, scale) =>
      'translate(-50%, -50%) translate(' + x + 'px,' + y + 'px) rotate(' + angle + 'deg) scale(' + scale + ')';
    const a = before[index].angle;
    const b = after[index].angle;
    button.animate([
      { transform: transform(dx, dy, a, 1), easing: 'cubic-bezier(.4,0,.75,.55)' },
      { transform: transform(dx * .56, dy * .56 - lift, (a+b)/2 + (front ? -7 : 3), front ? 1.11 : 1.04),
        boxShadow: '0 24px 34px rgb(0 0 0 / .52)', offset: .4, easing: 'cubic-bezier(.18,.68,.28,1)' },
      { transform: transform(0, 0, b, 1) }
    ], { duration, delay, fill: 'backwards' });

    // Crossfade the two frames inside the same paper border.
    const old = img.cloneNode();
    old.style.cssText = 'position:absolute;inset:0;box-sizing:border-box;padding:inherit;pointer-events:none';
    img.after(old);
    img.src = frames[turn % frames.length];
    const fade = old.animate([{ opacity: 1 }, { opacity: 0 }], {
      delay: delay + 70, duration: 300, fill: 'both', easing: 'ease-in-out'
    });
    fade.onfinish = fade.oncancel = () => old.remove();
    const lx = before[index].labelX - after[index].labelX;
    const ly = before[index].labelY - after[index].labelY;
    if (lx || ly) {
      label.animate([
        { transform: 'translate(' + lx + 'px,' + ly + 'px)' },
        { transform: 'none' }
      ], { delay, duration: duration * .86, fill: 'backwards', easing: 'cubic-bezier(.5,0,.2,1)' });
    }
  });
}

function updateShuffle() {
  clearInterval(shuffleTimer);
  if (reducedMotion.matches || document.hidden) {
    photos.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
    return;
  }
  shuffleTimer = setInterval(() => {
    if (dialog.open || photos.matches(':active') || photos.querySelector(':focus-visible') ||
        (hoverDevice.matches && photos.matches(':hover'))) return;

    if (photos.getBoundingClientRect().bottom > 0) shuffle();
  }, 5200);
}

Promise.all(photoCards.map(async ({ frames, preload }) => {
  frames.push(...(await Promise.all(preload)).filter(Boolean));
})).then(() => {
  document.addEventListener('visibilitychange', updateShuffle);
  reducedMotion.addEventListener('change', updateShuffle);
  updateShuffle();
});
