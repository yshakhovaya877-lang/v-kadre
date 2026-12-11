'use strict';
const form = document.querySelector('#project-form');
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const projectType = document.querySelector('#project-type').value;
  const details = document.querySelector('#project-text').value.trim();
  const draft = ['Привет!', projectType && 'Интересует: '+projectType+'.', details].filter(Boolean).join('\n\n');
  const target = new URL(form.action);
  target.searchParams.set('text', draft);
  window.location.assign(target.href);
});

const dialog = document.querySelector('.player');
const video = dialog.querySelector('video');
let trigger = null;
const clips = {
  '1.54': 'creative', '4.1': 'holiday', '6.7': 'story',
  '9.2': 'action', '10.9': 'pro', '13.3': 'site-showcase'
};
for (const button of document.querySelectorAll('[data-reel]')) {
  button.addEventListener('click', () => {
    trigger = button;
    video.src = 'media/'+clips[button.dataset.reel]+'.mp4?v=e1906ca';
    video.muted = false;
    dialog.showModal();
    video.play().catch(() => {});
  });
}
dialog.addEventListener('close', () => {
  video.pause();
  trigger?.focus();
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
  return { button, img, frames, preload };
});

let shuffleTimer = 0;
let turn = 0;

function updateShuffle() {
  clearInterval(shuffleTimer);
  if (reducedMotion.matches || document.hidden) return;
  shuffleTimer = setInterval(() => {
    if (dialog.open || photos.matches(':active') || photos.querySelector(':focus-visible') ||
        (hoverDevice.matches && photos.matches(':hover'))) return;

    turn += 1;
    photoCards.forEach(({ button, img, frames }, index) => {
      button.dataset.photoPosition = (index + turn) % photoCards.length + 1;
      img.src = frames[turn % frames.length];
      img.animate([{ opacity: .58 }, { opacity: 1 }], {
        duration: 330,
        easing: 'ease-out'
      });
    });
  }, 5200);
}

Promise.all(photoCards.map(async ({ frames, preload }) => {
  frames.push(...(await Promise.all(preload)).filter(Boolean));
})).then(() => {
  document.addEventListener('visibilitychange', updateShuffle);
  reducedMotion.addEventListener('change', updateShuffle);
  updateShuffle();
});
