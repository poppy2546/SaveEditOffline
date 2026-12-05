  const activeModalStack = [];
  function openModalOverlay(modal, opts = {}) {
    if (!modal) return () => {};
    if (typeof modal._closeActiveModal === 'function') {
      modal._closeActiveModal(false, true);
    }
    const prevFocus = document.activeElement;
    const triggerEl = opts.triggerEl || null;
    if (triggerEl && typeof triggerEl.setAttribute === 'function') {
      triggerEl.setAttribute('aria-expanded', 'true');
    }
    activeModalStack.push(modal);
    showWithTransition(modal, 'flex');

    const close = (result = false, silent = false) => {
      const idx = activeModalStack.lastIndexOf(modal);
      if (idx !== -1) activeModalStack.splice(idx, 1);
      modal._closeActiveModal = null;
      if (typeof document.removeEventListener === 'function') {
        document.removeEventListener('keydown', onKey);
      }
      modal.onclick = null;
      if (triggerEl && typeof triggerEl.setAttribute === 'function') {
        triggerEl.setAttribute('aria-expanded', 'false');
      }
      closeWithTransition(modal, 125);
      if (!silent && prevFocus && typeof prevFocus.focus === 'function') {
        prevFocus.focus();
      }
      if (!silent && typeof opts.onClose === 'function') {
        opts.onClose(result);
      }
    };

    const onKey = (e) => {
      if (activeModalStack[activeModalStack.length - 1] !== modal) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (typeof e.stopPropagation === 'function') e.stopPropagation();
        close(false);
        return;
      }
      if (e.key === 'Tab') {
        const focusables = modal.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
        if (!focusables || focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;
        if (e.shiftKey) {
          if (active === first || (typeof modal.contains === 'function' && !modal.contains(active))) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (active === last || (typeof modal.contains === 'function' && !modal.contains(active))) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    modal._closeActiveModal = close;
    if (typeof document.addEventListener === 'function') {
      document.addEventListener('keydown', onKey);
    }
    modal.onclick = (e) => { if (e && e.target === modal) close(false); };
    if (opts.focusEl && typeof opts.focusEl.focus === 'function') {
      opts.focusEl.focus();
    }
    return close;
  }

  function closeModalOverlay(modal, result = false) {
    if (!modal) return;
    if (typeof modal._closeActiveModal === 'function') {
      modal._closeActiveModal(result);
    } else {
      closeWithTransition(modal, 125);
    }
  }

  function openConfirmDialog({ title, message, confirmLabel = 'Confirm', danger = true, onConfirm }) {
    const modal = document.getElementById('studio-confirm-modal');
    if (!modal || typeof document.addEventListener !== 'function') {
      return typeof onConfirm === 'function' ? onConfirm() : undefined;
    }
    const titleEl = document.getElementById('confirm-modal-title');
    const msgEl = document.getElementById('confirm-modal-msg');
    const btnOk = document.getElementById('btn-confirm-ok');
    const btnCancel = document.getElementById('btn-confirm-cancel');

    if (titleEl) titleEl.textContent = title || 'Confirm Action';
    if (msgEl) msgEl.textContent = message || '';
    if (btnOk) {
      btnOk.textContent = confirmLabel;
      btnOk.className = 'btn btn-sm ' + (danger ? 'btn-danger' : 'btn-warn');
    }

    const close = openModalOverlay(modal, {
      focusEl: btnCancel,
      onClose: (confirmed) => {
        if (btnCancel) btnCancel.onclick = null;
        if (btnOk) btnOk.onclick = null;
        if (confirmed && typeof onConfirm === 'function') onConfirm();
      }
    });
    if (btnCancel) btnCancel.onclick = () => close(false);
    if (btnOk) btnOk.onclick = () => close(true);
  }

  const btnOpenHelp = document.getElementById('btn-open-help');
  const helpModalEl = document.getElementById('help-modal');
  const btnHelpClose = document.getElementById('btn-help-close');
  const btnHelpCloseTop = document.getElementById('btn-help-close-top');
  function closeHelpModal() {
    closeModalOverlay(helpModalEl, false);
  }
  function openHelpModal() {
    if (!helpModalEl) return;
    openModalOverlay(helpModalEl, {
      triggerEl: btnOpenHelp,
      focusEl: btnHelpClose || btnHelpCloseTop
    });
  }
  if (btnOpenHelp) btnOpenHelp.onclick = openHelpModal;
  if (btnHelpClose) btnHelpClose.onclick = closeHelpModal;
  if (btnHelpCloseTop) btnHelpCloseTop.onclick = closeHelpModal;
