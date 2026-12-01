// Small extension window: show Chrome's share picker, grab one frame, hand it to background.js, close.
const tabId = new URLSearchParams(location.search).get('tab');
const send = (m) => chrome.runtime.sendMessage({ type: 'screen', tabId, ...m });

(async () => {
  let stream;
  try {
    const id = await new Promise((r) => chrome.desktopCapture.chooseDesktopMedia(['screen', 'window'], r));
    if (!id) return; // picker cancelled
    // Get this window out of the shot before grabbing the frame.
    const win = await chrome.windows.getCurrent();
    await chrome.windows.update(win.id, { state: 'minimized' });
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { mandatory: { chromeMediaSource: 'desktop', chromeMediaSourceId: id, maxWidth: 8192, maxHeight: 8192 } },
    });
    await new Promise((r) => setTimeout(r, 300)); // let the minimize animation finish
    const frame = await new ImageCapture(stream.getVideoTracks()[0]).grabFrame();
    const c = new OffscreenCanvas(frame.width, frame.height);
    c.getContext('2d').drawImage(frame, 0, 0);
    const blob = await c.convertToBlob({ type: 'image/png' });
    const dataUrl = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
    await send({ dataUrl });
  } catch (e) {
    await send({ error: e.message || String(e) });
  } finally {
    stream?.getTracks().forEach((t) => t.stop());
    window.close();
  }
})();
