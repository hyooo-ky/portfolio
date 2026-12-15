(() => {
  const root = document.documentElement;
  const usePointer = () => { root.dataset.focusInput = 'pointer'; };
  // Update before the browser focuses the target, including Safari touch events.
  for (const type of ['pointerdown', 'touchstart', 'mousedown']) {
    document.addEventListener(type, usePointer, { capture: true, passive: true });
  }
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    if (['Alt', 'Control', 'Meta', 'Shift'].includes(event.key)) return;
    delete root.dataset.focusInput;
  }, true);
})();
