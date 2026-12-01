// Runs on prnt.sc (hidden-tab fallback): hand the image to the site's own uploader and resolve with the link.
window.__lsUpload = async (dataUrl) => {
  const blob = await (await fetch(dataUrl)).blob();
  const input = document.querySelector('input.js-file-upload-input');
  if (!input) throw new Error('prnt.sc upload input not found (site changed?)');
  const link = document.getElementById('link-textbox');
  const done = new Promise((resolve, reject) => {
    new MutationObserver((_, obs) => {
      const url = link.getAttribute('href');
      if (url && url !== '#') { obs.disconnect(); resolve(url); }
    }).observe(link, { attributes: true, attributeFilter: ['href'] });
    setTimeout(() => reject(new Error('prnt.sc upload timed out')), 30000);
  });
  const dt = new DataTransfer();
  dt.items.add(new File([blob], 'screenshot.png', { type: 'image/png' }));
  input.files = dt.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
  return done;
};
