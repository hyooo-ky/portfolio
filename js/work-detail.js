(() => {
  // Returning through browser history preserves the overview's original scroll position.
  const overview = new URL('../../', window.location.href);
  let cameFromOverview = false;
  try {
    const previous = new URL(document.referrer);
    cameFromOverview = previous.origin === overview.origin &&
      [overview.pathname, overview.pathname + 'index.html'].includes(previous.pathname);
  } catch {}
  if (cameFromOverview && window.history.length > 1) {
    document.querySelectorAll('.back-link, .return-row a').forEach(link => {
      link.addEventListener('click', event => {
        if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        window.history.back();
      });
    });
  }

  const header = document.querySelector('.case-header');
  const progress = document.createElement('div');
  progress.className = 'reading-progress';
  progress.setAttribute('aria-hidden', 'true');
  document.body.append(progress);
  let readingFrame = 0;
  const updateReading = () => {
    readingFrame = 0;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const fraction = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    header?.classList.toggle('is-scrolled', window.scrollY > 30);
    progress.style.transform = `scaleX(${fraction})`;
  };
  const scheduleReading = () => {
    if (!readingFrame) readingFrame = requestAnimationFrame(updateReading);
  };
  window.addEventListener('scroll', scheduleReading, { passive: true });
  window.addEventListener('resize', scheduleReading, { passive: true });
  window.addEventListener('pageshow', scheduleReading);
  if ('ResizeObserver' in window) new ResizeObserver(scheduleReading).observe(document.documentElement);
  updateReading();

  const track = document.querySelector('.screen-track');
  const navigation = document.querySelector('.screen-navigation');
  if (track && navigation) {
    const previous = navigation.querySelector('.screen-previous');
    const next = navigation.querySelector('.screen-next');
    const position = navigation.querySelector('.screen-position');
    const slides = [...track.querySelectorAll('.screen-figure')];
    let scheduled = false;
    const update = () => {
      scheduled = false;
      const max = track.scrollWidth - track.clientWidth;
      navigation.hidden = max <= 2;
      previous.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max - 2;
      const bounds = track.getBoundingClientRect();
      const visible = slides.map((slide, index) => ({ index, bounds: slide.getBoundingClientRect() }))
        .filter(slide => Math.min(slide.bounds.right, bounds.right) - Math.max(slide.bounds.left, bounds.left) > slide.bounds.width / 2);
      if (visible.length) {
        const first = visible[0].index + 1;
        const last = visible[visible.length - 1].index + 1;
        const label = (first === last ? first : `${first}–${last}`) + ` / ${slides.length}`;
        if (position.textContent !== label) position.textContent = label;
      }
    };
    const schedule = () => { if (!scheduled) { scheduled = true; requestAnimationFrame(update); } };
    const move = (direction, edge) => {
      let motionOff = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      try { motionOff ||= localStorage.getItem('portfolio-motion') === 'off'; } catch {}
      const step = slides.length > 1 ? slides[1].getBoundingClientRect().left - slides[0].getBoundingClientRect().left : track.clientWidth;
      const left = edge === 'start' ? 0 : edge === 'end' ? track.scrollWidth - track.clientWidth : track.scrollLeft + direction * step;
      track.scrollTo({ left, behavior: motionOff ? 'auto' : 'smooth' });
    };
    previous.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    track.addEventListener('scroll', schedule, { passive: true });
    track.addEventListener('keydown', event => {
      if (event.target !== track) return;
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1, event.key === 'Home' ? 'start' : event.key === 'End' ? 'end' : undefined);
    });
    if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(track);
    else window.addEventListener('resize', schedule);
    update();
  }
  const dialog = document.querySelector('.screen-dialog');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const image = dialog.querySelector('.expanded-screen');
  const close = dialog.querySelector('.screen-close');
  let trigger;
  document.querySelectorAll('[data-screen-preview]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      trigger = link;
      image.src = link.href;
      image.alt = link.querySelector('img')?.alt || 'コーヒーログの詳細画面';
      dialog.showModal();
      dialog.querySelector('.screen-dialog-scroll').scrollTop = 0;
      document.body.classList.add('dialog-open');
      close.focus({ preventScroll: true });
    });
  });
  function closePreview(event) {
    const link = trigger;
    if (link && (event.detail > 0 || event.pointerType)) {
      const previous = link.style.outline;
      const restore = () => {
        link.style.outline = previous;
        link.removeEventListener('blur', restore);
        link.removeEventListener('keydown', restore);
      };
      link.style.outline = 'none';
      link.addEventListener('blur', restore);
      link.addEventListener('keydown', restore);
    }
    dialog.close();
  }
  close.addEventListener('click', closePreview);
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closePreview(event);
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('dialog-open');
    image.removeAttribute('src');
    trigger?.focus({ preventScroll: true });
  });
})();
