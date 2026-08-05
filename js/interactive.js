/* ==========================================================================
   EDORA INTERACTIVE - CALCULATOR, TRANSFORMATION TOGGLE & MODULE SANDBOX
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Signature Hero Transformation Visual Toggle
  const switchYesterday = document.getElementById('switchYesterday');
  const switchEdora = document.getElementById('switchEdora');
  const stateYesterday = document.getElementById('stateYesterday');
  const stateEdora = document.getElementById('stateEdora');

  if (switchYesterday && switchEdora && stateYesterday && stateEdora) {
    function showYesterday() {
      switchYesterday.classList.add('active');
      switchEdora.classList.remove('active');
      stateYesterday.classList.remove('hidden');
      stateEdora.classList.add('hidden');
    }

    function showEdora() {
      switchEdora.classList.add('active');
      switchYesterday.classList.remove('active');
      stateEdora.classList.remove('hidden');
      stateYesterday.classList.add('hidden');
    }

    // Center-Viewport Pinned Transformation Sequence:
    // 1. User scrolls naturally until transformation card reaches the CENTER of the screen
    // 2. Card pins at screen center while displaying "Yesterday (Manual Friction)"
    // 3. Continued scrolling morphs card to "Edora OS (Automated)"
    // 4. Pin unlocks and natural scrolling resumes down the page
    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);

      const transContainer = document.querySelector('.transformation-container');

      if (transContainer) {
        ScrollTrigger.create({
          trigger: transContainer,
          start: 'center center',
          end: '+=450',
          pin: true,
          pinSpacing: true,
          scrub: 0.3,
          onUpdate: (self) => {
            if (self.progress >= 0.45) {
              showEdora();
            } else {
              showYesterday();
            }
          }
        });
      }
    } else {
      // Fallback scroll listener if GSAP isn't loaded
      let isTransformed = false;
      window.addEventListener('scroll', () => {
        if (window.scrollY > 140 && !isTransformed) {
          showEdora();
          isTransformed = true;
        } else if (window.scrollY <= 40 && isTransformed) {
          showYesterday();
          isTransformed = false;
        }
      }, { passive: true });
    }
  }

  // 2. Interactive Pricing & ROI Savings Calculator
  const studentRange = document.getElementById('studentRange');
  const studentValDisplay = document.getElementById('studentValDisplay');
  const moduleCheckboxes = document.querySelectorAll('.calc-module-checkbox');
  const estimatedSavingsDisplay = document.getElementById('estimatedSavingsDisplay');
  const costPerStudentDisplay = document.getElementById('costPerStudentDisplay');

  function calculateSavings() {
    if (!studentRange) return;

    const studentCount = parseInt(studentRange.value, 10);
    studentValDisplay.textContent = `${studentCount.toLocaleString('en-IN')} Students`;

    let activeModulesCount = 0;
    moduleCheckboxes.forEach((cb) => {
      if (cb.checked) activeModulesCount++;
    });

    // Traditional flat ERP cost baseline: ~₹350 - ₹500 per student/year
    // Edora usage-based cost: ~₹150 per student/year (only paying per active module)
    const legacyCostPerYear = studentCount * 420;
    const edoraCostPerYear = studentCount * (activeModulesCount * 45);
    const yearlySavingsRupees = Math.max(0, legacyCostPerYear - edoraCostPerYear);

    // Format in Indian Lakhs/Thousands
    let formattedSavings = '';
    if (yearlySavingsRupees >= 100000) {
      formattedSavings = `₹${(yearlySavingsRupees / 100000).toFixed(2)} Lakhs/yr`;
    } else {
      formattedSavings = `₹${yearlySavingsRupees.toLocaleString('en-IN')}/yr`;
    }

    estimatedSavingsDisplay.textContent = formattedSavings;
    costPerStudentDisplay.textContent = `₹${(edoraCostPerYear / studentCount).toFixed(0)}/student/yr`;
  }

  if (studentRange) {
    studentRange.addEventListener('input', calculateSavings);
    moduleCheckboxes.forEach((cb) => cb.addEventListener('change', calculateSavings));
    calculateSavings(); // Initial run
  }

  // 3. Module Preview Tab Switcher
  const tabBtns = document.querySelectorAll('.tab-btn');
  const modulePanels = document.querySelectorAll('.module-display-card');

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetModule = btn.getAttribute('data-tab');

      tabBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      modulePanels.forEach((panel) => {
        if (panel.id === `module-${targetModule}`) {
          panel.style.display = 'grid';
        } else {
          panel.style.display = 'none';
        }
      });
    });
  });

  // 4. Animated Numeric Count-up Engine
  const countUpElements = document.querySelectorAll('[data-count]');

  const countUpObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const targetNum = parseInt(el.getAttribute('data-count'), 10);
        const prefix = el.getAttribute('data-prefix') || '';
        const suffix = el.getAttribute('data-suffix') || '';

        let current = 0;
        const duration = 1800; // ms
        const increment = Math.ceil(targetNum / (duration / 16));

        const timer = setInterval(() => {
          current += increment;
          if (current >= targetNum) {
            current = targetNum;
            clearInterval(timer);
          }
          el.textContent = `${prefix}${current.toLocaleString('en-IN')}${suffix}`;
        }, 16);

        observer.unobserve(el);
      }
    });
  }, { threshold: 0.5 });

  countUpElements.forEach((el) => countUpObserver.observe(el));
});
