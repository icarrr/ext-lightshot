import { cropBox } from './crop.js';

const badge = (tabId, text, color = '#555', title) => {
  chrome.action.setBadgeBackgroundColor({ color, tabId });
  chrome.action.setBadgeText({ text, tabId });
  if (title) chrome.action.setTitle({ title, tabId });
};
const fail = (tabId, e) => { console.error(e); badge(tabId, 'ERR', '#d00', 'Lightshot Upload failed: ' + e.message); };

// Mode 1: select an area of the current page.
chrome.action.onClicked.addListener(async (tab) => {
  try {
    const [{ result: sel }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['select.js'] });
    if (!sel) return; // cancelled
    const shot = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
    const bmp = await createImageBitmap(await (await fetch(shot)).blob());
    const b = cropBox(sel, sel.vw, bmp.width, bmp.height);
    if (b.w < 1 || b.h < 1) return;
    const canvas = new OffscreenCanvas(b.w, b.h);
    canvas.getContext('2d').drawImage(bmp, b.x, b.y, b.w, b.h, 0, 0, b.w, b.h);
    await uploadAndShow(tab.id, await canvas.convertToBlob({ type: 'image/png' }));
  } catch (e) {
    fail(tab.id, e); // e.g. chrome:// pages or Web Store, where injection is blocked
  }
});

// Mode 2: whole screen or another app window, via Chrome's share picker in a small extension window.
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: 'capture-screen', title: 'Capture screen or app window', contexts: ['action'] });
});
chrome.contextMenus.onClicked.addListener((info, tab) => info.menuItemId === 'capture-screen' && openScreenCapture(tab));
chrome.commands.onCommand.addListener((cmd, tab) => cmd === 'capture-screen' && openScreenCapture(tab));

function openScreenCapture(tab) {
  chrome.windows.create({ url: `capture.html?tab=${tab?.id ?? ''}`, type: 'popup', width: 360, height: 160, focused: true });
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type !== 'screen') return;
  const tabId = Number(msg.tabId) || undefined;
  if (msg.error) return fail(tabId, new Error(msg.error));
  fetch(msg.dataUrl).then((r) => r.blob()).then((blob) => uploadAndShow(tabId, blob)).catch((e) => fail(tabId, e));
});

async function uploadAndShow(tabId, blob) {
  badge(tabId, '…');
  const url = (await uploadDirect(blob)) || (await uploadViaHiddenTab(blob));
  badge(tabId, '');
  try {
    await chrome.scripting.executeScript({ target: { tabId }, func: showLink, args: [url] });
  } catch {
    chrome.tabs.create({ url }); // page doesn't allow injection (chrome://, Web Store): just open the link
  }
}

// Same request the prnt.sc page makes. Returns null if blocked (e.g. Cloudflare challenge).
async function uploadDirect(blob) {
  try {
    const fd = new FormData();
    fd.append('image', blob, 'screenshot.png');
    const r = await fetch('https://prntscr.com/upload.php', { method: 'POST', body: fd, credentials: 'include' });
    const j = await r.json();
    return j.status === 'success' ? j.data.replace('prntscr.com', 'prnt.sc') : null;
  } catch (e) {
    console.warn('direct upload failed, using hidden tab', e);
    return null;
  }
}

// Fallback: let the real prnt.sc page upload it in a background tab, then close that tab.
async function uploadViaHiddenTab(blob) {
  const up = await chrome.tabs.create({ url: 'https://prnt.sc/', active: false });
  try {
    await tabLoaded(up.id);
    await chrome.scripting.executeScript({ target: { tabId: up.id }, files: ['upload.js'] });
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: up.id }, func: (d) => window.__lsUpload(d), args: [await blobToDataUrl(blob)],
    });
    if (!result) throw new Error('prnt.sc did not return a link');
    return result;
  } finally {
    chrome.tabs.remove(up.id).catch(() => {});
  }
}

// Injected into the user's tab: copy the link and show a toast.
async function showLink(url) {
  let copied = false;
  try { await navigator.clipboard.writeText(url); copied = true; } catch {
    const t = document.createElement('textarea');
    t.value = url; document.body.appendChild(t); t.select();
    copied = document.execCommand('copy'); t.remove();
  }
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;background:#222;color:#fff;padding:10px 14px;border-radius:6px;font:14px system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.3)';
  d.textContent = copied ? 'Link copied: ' : 'Uploaded: ';
  const a = document.createElement('a');
  a.href = url; a.target = '_blank'; a.textContent = url; a.style.color = '#8cf';
  d.appendChild(a);
  document.documentElement.appendChild(d);
  setTimeout(() => d.remove(), 6000);
}

function blobToDataUrl(blob) {
  return blob.arrayBuffer().then((buf) => {
    let s = '';
    const bytes = new Uint8Array(buf);
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return 'data:image/png;base64,' + btoa(s);
  });
}

function tabLoaded(tabId) {
  return new Promise((resolve) => {
    const l = (id, info) => {
      if (id === tabId && info.status === 'complete') { chrome.tabs.onUpdated.removeListener(l); resolve(); }
    };
    chrome.tabs.onUpdated.addListener(l);
  });
}
