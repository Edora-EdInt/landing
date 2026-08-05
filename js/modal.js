/* ==========================================================================
   EDORA MODAL - PILOT PROGRAMME APPLICATION DIALOG
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const modalBackdrop = document.getElementById('pilotModal');
  const triggerBtns = document.querySelectorAll('.trigger-pilot-modal');
  const closeBtn = document.getElementById('closeModalBtn');
  const pilotForm = document.getElementById('pilotForm');
  const modalSuccessMessage = document.getElementById('modalSuccessMessage');

  if (!modalBackdrop) return;

  function openModal() {
    modalBackdrop.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    modalBackdrop.classList.remove('active');
    document.body.style.overflow = '';
  }

  triggerBtns.forEach((btn) => btn.addEventListener('click', (e) => {
    e.preventDefault();
    openModal();
  }));

  if (closeBtn) closeBtn.addEventListener('click', closeModal);

  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalBackdrop.classList.contains('active')) {
      closeModal();
    }
  });

  if (pilotForm) {
    pilotForm.addEventListener('submit', (e) => {
      e.preventDefault();
      // Simulate pilot application submission
      const submitBtn = pilotForm.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting Application...';

      setTimeout(() => {
        pilotForm.style.display = 'none';
        if (modalSuccessMessage) {
          modalSuccessMessage.style.display = 'block';
        }
      }, 1200);
    });
  }
});
