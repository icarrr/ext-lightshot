// Injected into the page; the Promise below is the script's result (resolves to rect or null).
new Promise((resolve) => {
  const o = document.createElement('div');
  o.style.cssText = 'position:fixed;inset:0;z-index:2147483647;cursor:crosshair;background:rgba(0,0,0,.3)';
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;border:1px dashed #fff;outline:1px dashed #000;background:rgba(255,255,255,.1);display:none;pointer-events:none';
  o.appendChild(box);
  document.documentElement.appendChild(o);
  let start = null, rect = null;

  const done = (r) => {
    o.remove();
    removeEventListener('keydown', onKey, true);
    // wait for the overlay removal to paint so it is not in the screenshot
    requestAnimationFrame(() => requestAnimationFrame(() => resolve(r)));
  };
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); done(null); } };
  addEventListener('keydown', onKey, true);

  o.addEventListener('mousedown', (e) => { start = { x: e.clientX, y: e.clientY }; box.style.display = 'block'; });
  o.addEventListener('mousemove', (e) => {
    if (!start) return;
    rect = { x: Math.min(start.x, e.clientX), y: Math.min(start.y, e.clientY), w: Math.abs(e.clientX - start.x), h: Math.abs(e.clientY - start.y) };
    Object.assign(box.style, { left: rect.x + 'px', top: rect.y + 'px', width: rect.w + 'px', height: rect.h + 'px' });
  });
  o.addEventListener('mouseup', () => {
    done(rect && rect.w > 2 && rect.h > 2 ? { ...rect, vw: window.innerWidth } : null);
  });
});
