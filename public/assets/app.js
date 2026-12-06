(() => {
  const dialog = document.querySelector('.qr-dialog');
  const toast = document.querySelector('.toast');
  let toastTimer;
  const notify = text => {
    toast.textContent = text;
    toast.hidden = false;
    const dialogStatus = document.querySelector('[data-dialog-status]');
    if (dialogStatus) dialogStatus.textContent = text;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 3500);
  };
  const profileUrl = document.body.dataset.profileUrl;
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      notify('Link copiato. Condividilo dove vuoi.');
    } catch {
      const field = document.createElement('textarea');
      field.value = profileUrl;
      field.setAttribute('readonly', '');
      field.className = 'copy-fallback';
      document.body.append(field);
      field.select();
      const copied = document.execCommand('copy');
      field.remove();
      notify(copied ? 'Link copiato. Condividilo dove vuoi.' : `Copia questo link: ${profileUrl}`);
    }
  };
  document.querySelectorAll('[data-open-qr]').forEach(button => button.addEventListener('click', () => dialog.showModal()));
  document.querySelector('[data-close-qr]')?.addEventListener('click', () => dialog.close());
  dialog?.addEventListener('click', event => { if (event.target === dialog) { const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); } });
  document.querySelector('[data-copy]')?.addEventListener('click', copyLink);
  document.querySelector('[data-share]')?.addEventListener('click', async () => {
    if (navigator.share) {
      try { await navigator.share({ title: `${document.body.dataset.profileName} · NoNick`, text: 'Il mio biglietto da visita digitale.', url: profileUrl }); }
      catch (error) { if (error.name !== 'AbortError') await copyLink(); }
    } else await copyLink();
  });
})();
