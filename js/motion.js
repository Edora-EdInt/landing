/* ==========================================================================
   EDORA MOTION - LENIS SMOOTH SCROLL, MAGNETIC BUTTONS & REVEALS
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Instant Native Scrolling (Lenis disabled per user request for 100% instant scroll response)

  // 2. Magnetic Pull Effect on Primary CTAs
  const magneticButtons = document.querySelectorAll('.btn-magnetic');

  magneticButtons.forEach((btn) => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;

      btn.style.transform = `translate3d(${x * 0.22}px, ${y * 0.22}px, 0)`;
    });

    btn.addEventListener('mouseleave', () => {
      btn.style.transform = `translate3d(0px, 0px, 0)`;
    });
  });

  // 3. Ripple Click Feedback
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn');
    if (!btn) return;

    const rect = btn.getBoundingClientRect();
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.style.left = `${e.clientX - rect.left}px`;
    ripple.style.top = `${e.clientY - rect.top}px`;

    btn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
  });

  // 4. IntersectionObserver for Reveal-on-Scroll Elements
  const observerOptions = {
    root: null,
    rootMargin: '0px 0px -80px 0px',
    threshold: 0.12,
  };

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  document.querySelectorAll('.reveal-on-scroll, .split-line').forEach((el) => {
    revealObserver.observe(el);
  });

  // 5. Navbar Glassmorphism on Scroll
  const navbar = document.querySelector('.navbar');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  });
});
