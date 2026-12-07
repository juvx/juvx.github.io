(() => {
  if (typeof HTMLDialogElement === 'undefined') return;
  document.addEventListener('click', event => {
    const link = event.target.closest('a.loc-frame,button.media-trigger');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const dialog = document.createElement('dialog');
    if (!dialog.showModal) return;
    event.preventDefault();
    dialog.className = 'loc-light';
    const caption = link.matches('.media-trigger') ? link.querySelector('img').alt : (link.closest('figure')?.querySelector('figcaption')?.textContent || link.querySelector('img')?.alt || 'Location image');
    dialog.setAttribute('aria-label', caption);
    dialog.innerHTML = '<div class="loc-bar"><button type="button" class="loc-zoom" aria-pressed="false">Zoom in</button><button type="button" class="loc-close">Close</button></div><div class="loc-canvas"><div class="loc-frame"></div></div><p class="loc-caption"></p>';
    const frame = dialog.querySelector('.loc-frame');
    for (const child of link.children) frame.append(child.cloneNode(true));
    frame.querySelector('img').loading = 'eager';
    dialog.querySelector('.loc-caption').textContent = caption;
    const zoom = dialog.querySelector('.loc-zoom');
    zoom.onclick = () => {
      const large = frame.classList.toggle('loc-expanded');
      zoom.setAttribute('aria-pressed', String(large));
      zoom.textContent = large ? 'Fit image' : 'Zoom in';
      const canvas = frame.parentElement;
      const ring = frame.querySelector('.loc-ring');
      const fraction = ring ? parseFloat(ring.style.left) / 100 : 0.5;
      canvas.scrollLeft = frame.clientWidth * fraction - canvas.clientWidth / 2;
      const vertical = ring ? parseFloat(ring.style.top) / 100 : 0.5;
      canvas.scrollTop = frame.clientHeight * vertical - canvas.clientHeight / 2;
    };
    dialog.querySelector('.loc-close').onclick = () => dialog.close();
    dialog.addEventListener('close', () => { dialog.remove(); link.focus({preventScroll:true}); }, {once:true});
    document.body.append(dialog);
    dialog.showModal();
    dialog.querySelector('.loc-close').focus();
  });
})();
