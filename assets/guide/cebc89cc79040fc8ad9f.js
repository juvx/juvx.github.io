(() => {
  if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
  const selectors = '.maprow img,.hunt figure img,.spot figure img,.images figure img';
  document.querySelectorAll('.atlas-layout').forEach(atlas => {
    atlas.querySelectorAll(selectors).forEach(img => {
      const link = img.closest('a');
      const parent = link || img;
      const control = document.createElement('button');
      control.className = 'media-trigger';
      control.type = 'button';
      control.setAttribute('aria-label', 'Enlarge ' + (img.alt || 'location image'));
      parent.before(control);
      control.append(img);
      if (link) {
        const row = control.closest('.maprow');
        const figure = control.closest('figure');
        const credit = row?.querySelector(':scope > div') || figure?.querySelector('figcaption');
        link.className = 'media-credit';
        link.textContent = row ? 'Open location source' : 'Original map';
        link.setAttribute('aria-label', link.textContent + ' · ' + img.alt);
        if (credit) credit.append(' ',link);
      }
    });
  });
  const tabs = document.querySelector('.fieldtabs'), cur = tabs?.querySelector('[aria-current="page"]');
  if (cur && tabs.scrollWidth > tabs.clientWidth) tabs.scrollLeft = Math.max(0, cur.offsetLeft - (tabs.clientWidth - cur.offsetWidth) / 2);
  const size = document.querySelector('.atlas-size');
  if (!size) return;
  const bar = size.closest('.fieldbar');
  if (bar && window.ResizeObserver) {
    new ResizeObserver(() => {
      document.documentElement.style.setProperty('--fieldbar-height', bar.offsetHeight + 'px');
    }).observe(bar);
  }
  const key = 'vlad-gta6-gpt-ui-v1';
  function read() { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } }
  function render(large) {
    document.documentElement.classList.toggle('large-type',large);
    size.setAttribute('aria-pressed',String(large));
    size.textContent = large ? 'Standard text' : 'Larger text';
    size.hidden = false;
  }
  render(!!read().large);
  size.onclick = () => {
    const prefs = read();
    prefs.large = !document.documentElement.classList.contains('large-type');
    try { localStorage.setItem(key,JSON.stringify(prefs)); } catch {}
    render(prefs.large);
  };
  window.addEventListener('storage', e => { if(e.key===key) render(!!read().large); });
})();
