
(() => {
  document.documentElement.classList.add('source-copy-enabled');
  document.addEventListener('click', async event => {
    const button = event.target.closest('.copy-source-url');
    if (!button) return;
    const input = button.parentElement.querySelector('input');
    const status = button.closest('details').querySelector('[role=status]');
    try {
      await navigator.clipboard.writeText(input.value);
      status.textContent = 'Copied. Paste the address into Safari.';
    } catch {
      input.focus();
      input.select();
      input.setSelectionRange(0, input.value.length);
      status.textContent = 'Address selected. Use Copy, then paste it into Safari.';
    }
  });
})();
