'use strict';
// 첫 화면 순환 배너(2026-12-01). 6초마다 다음 장으로 넘기고, 점을 누르면 그 장으로 간다.
// 화면 움직임 줄이기를 켠 기기에서는 저절로 넘기지 않는다.
(() => {
  const box = document.querySelector('.hero-carousel');
  if (!box) return;
  const slides = [...box.querySelectorAll('.hero-slides > .hero')];
  const dots = [...box.querySelectorAll('.hero-dot')];
  const pause = box.querySelector('.hero-pause');
  let i = 0, timer = null;
  let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  function show(n) {
    i = (n + slides.length) % slides.length;
    slides.forEach((s, k) => { s.classList.toggle('is-active', k === i); s.setAttribute('aria-hidden', String(k !== i)); s.inert = k !== i; });
    dots.forEach((d, k) => d.setAttribute('aria-current', String(k === i)));
  }
  function play() {
    clearInterval(timer);
    if (playing) timer = setInterval(() => show(i + 1), 6000);
    pause.textContent = playing ? '일시정지' : '재생';
    pause.setAttribute('aria-pressed', String(!playing));
  }
  dots.forEach((d, k) => d.addEventListener('click', () => { show(k); play(); }));
  pause.addEventListener('click', () => { playing = !playing; play(); });
  show(0); play();
})();
