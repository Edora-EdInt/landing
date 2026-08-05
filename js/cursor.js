/* ==========================================================================
   EDORA CURSOR - PRECISION MAGNETIC CURSOR TRACKER
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const dot = document.querySelector('.custom-cursor-dot');
  const ring = document.querySelector('.custom-cursor-ring');

  if (!dot || !ring) return;

  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let ringX = mouseX;
  let ringY = mouseY;

  // Track mouse coordinates
  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;

    dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
  });

  // Smooth ring lag interpolation
  function renderCursorRing() {
    ringX += (mouseX - ringX) * 0.18;
    ringY += (mouseY - ringY) * 0.18;

    ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
    requestAnimationFrame(renderCursorRing);
  }
  requestAnimationFrame(renderCursorRing);

  // Expand ring over interactive elements
  const interactiveTargets = 'a, button, input[type="range"], .switch-tab-btn, .tab-btn, .stat-card, .roadmap-card';

  document.addEventListener('mouseover', (e) => {
    if (e.target.closest(interactiveTargets)) {
      ring.classList.add('hovered');
    }
  });

  document.addEventListener('mouseout', (e) => {
    if (e.target.closest(interactiveTargets)) {
      ring.classList.remove('hovered');
    }
  });
});
