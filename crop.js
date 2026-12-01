// Convert a CSS-pixel selection into image-pixel crop box, clamped to the image.
export function cropBox(rect, viewportWidth, imgW, imgH) {
  const s = imgW / viewportWidth; // handles devicePixelRatio and page zoom together
  const x = Math.max(0, Math.round(rect.x * s));
  const y = Math.max(0, Math.round(rect.y * s));
  const w = Math.min(imgW - x, Math.round(rect.w * s));
  const h = Math.min(imgH - y, Math.round(rect.h * s));
  return { x, y, w, h };
}
