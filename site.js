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
  '0': 'reel-fullhd', '1.54': 'creative', '4.1': 'holiday', '6.7': 'story',
  '9.2': 'action', '10.9': 'pro', '13.3': 'site-showcase'
};
for (const button of document.querySelectorAll('[data-reel]')) {
  button.addEventListener('click', () => {
    trigger = button;
    video.src = 'media/'+clips[button.dataset.reel]+'.mp4';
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

const preview = document.querySelector('.reel-frame');
const previewToggle = document.querySelector('.preview-toggle');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let previewVisible = false;
let previewPaused = false;
function updatePreview() {
  if (reducedMotion.matches || previewPaused || !previewVisible || document.hidden || dialog.open) {
    preview.pause();
    return;
  }
  if (!preview.getAttribute('src')) preview.src = preview.dataset.src;
  preview.play().catch(() => { previewToggle.hidden = true; });
}
preview.addEventListener('playing', () => { previewToggle.hidden = false; });
previewToggle.addEventListener('click', () => {
  previewPaused = !previewPaused;
  previewToggle.textContent = previewPaused ? 'Включить превью' : 'Пауза';
  updatePreview();
});
new IntersectionObserver(([entry]) => {
  previewVisible = entry.isIntersecting;
  updatePreview();
}, {threshold: 0.25}).observe(preview);
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) previewToggle.hidden = true;
  updatePreview();
});
document.addEventListener('visibilitychange', updatePreview);
document.querySelector('.reel').addEventListener('click', updatePreview);
dialog.addEventListener('close', updatePreview);
