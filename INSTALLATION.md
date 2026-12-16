# Installation

## Chrome and compatible browsers

Use the [Chrome Web Store listing](https://chromewebstore.google.com/detail/rhythia-reimagined/ekjfnmfocjohkiieakohbnagjcdbfolb) and choose **Add to Chrome**, then open [Rhythia](https://rhythia.com). Store installations update by themselves.

Chrome 116+ is supported, along with compatible versions of Edge, Brave, Opera, and Opera GX.

## Manual Chromium installation

1. Download and extract the [public source](https://github.com/Rhythia-Reimagined-Extension/Extension).
2. Open `chrome://extensions/` and enable **Developer mode**.
3. Choose **Load unpacked** and select the downloaded `extension` folder.

## Firefox

Use the [Firefox Add-ons listing](https://addons.mozilla.org/firefox/addon/rhythia-reimagined/) and choose **Add to Firefox**, then open [Rhythia](https://rhythia.com). It needs Firefox 140+ on a computer or Firefox for Android 142+, and updates by itself. When you install it, Firefox lists the kinds of data the extension handles.

To test from source, download and extract the [public source](https://github.com/Rhythia-Reimagined-Extension/Extension), copy `firefox/manifest.json` over `extension/manifest.json` in that copy, open `about:debugging`, choose **This Firefox**, then **Load Temporary Add-on**, and select `extension/manifest.json`. Firefox removes temporary add-ons when it closes.

## First setup and updates

Open Rhythia after installing or updating. A small card in the corner offers online history: choose **Use online history** or **Keep it local**. Nothing is sent to the history service before you choose, and profile visit reports stay off until you turn them on in the popup. Classic is the look after installing; the experimental Exodus look can be chosen at the top of the popup.

Your Rhythia sign-in is used with Rhythia's own site, and with the Atlas app only when you ask Atlas to sign in through Reimagined; it never goes to the history service. See [Privacy](PRIVACY.md).

Updates keep your history, settings and own themes. After an update from 1.1.0, supported history and settings are carried over, and online history waits until you answer the card again.
