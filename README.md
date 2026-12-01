# Lightshot Upload (Chrome extension)

Click the toolbar icon (or press `Alt+Shift+S`), drag over part of the page, and the shot is uploaded to https://prnt.sc. No new tab: the prnt.sc link is copied to the clipboard and shown in a small toast on the page.

## Install
1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and pick this folder.

## Use
- Click the icon, then drag to select. `Esc` cancels.
- Area mode captures the visible part of the current tab. `chrome://` pages and the Chrome Web Store block it; the icon shows `ERR`.
- **Whole screen or another app:** right-click the icon → *Capture screen or app window*, or press `Alt+Shift+D`. Chrome's "Choose what to share" picker always appears (Chrome does not allow skipping it); pick a screen or a window and it is uploaded as-is. A small helper window opens for the picker and closes itself.

## How it works
`select.js` draws the selection overlay → `background.js` captures the tab and crops it (`crop.js`) → POSTs the image to `prntscr.com/upload.php` (the same request the prnt.sc page makes) → copies the link and shows a toast.

If that request is blocked (prnt.sc sits behind Cloudflare), it falls back to opening prnt.sc in a background tab, letting `upload.js` drive the site's own uploader, reading the link, and closing the tab.

Uploads on prnt.sc are public to anyone who has the link. The site has no official API, so if prnt.sc changes its page the upload step may break.

## Test
`node crop.test.js`
