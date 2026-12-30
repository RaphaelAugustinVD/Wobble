<p align="center">
  <img src="wobble-banner.gif" alt="Wobble: your music, as a little blob on your desktop" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.1.0-7F77DD?style=for-the-badge&labelColor=26215C" alt="Version 1.1.0">
  <img src="https://img.shields.io/badge/Windows-10%20%26%2011-ED93B1?style=for-the-badge&labelColor=26215C" alt="Windows 10 and 11">
  <img src="https://img.shields.io/badge/made%20with-Electron-FAC775?style=for-the-badge&labelColor=26215C" alt="Made with Electron">
</p>

<h3 align="center">Bass makes it ripple. Treble makes it sparkle.<br>Every song gives it new colors.</h3>

<p align="center">
  <a href="#get-wobble">Get Wobble</a> &nbsp;•&nbsp;
  <a href="#use-it">Use it</a> &nbsp;•&nbsp;
  <a href="#questions">Questions</a> &nbsp;•&nbsp;
  <a href="#for-developers">For developers</a>
</p>

<br>

<p align="center">
  <img src="wobble-colors.gif" alt="Blob in layered colors, rippling to a beat" width="49%">
  <img src="wobble-cover.gif" alt="Blob filled with an album cover, rippling to a beat" width="49%">
</p>
<p align="center"><sub>Two styles: <b>Colors only</b> and <b>Cover inside</b>. Shown with the built-in demo.</sub></p>

<br>

<table>
  <tr><td><b>Any music app</b></td><td>Moves to Spotify, YouTube or anything else playing on your PC</td></tr>
  <tr><td><b>Colors from the cover</b></td><td>Matches the album art when your music app shares it with Windows</td></tr>
  <tr><td><b>No login</b></td><td>Never asks for your Spotify account</td></tr>
  <tr><td><b>Out of your way</b></td><td>Clicks around the blob go straight to your desktop</td></tr>
  <tr><td><b>Private</b></td><td>Sound is never recorded, saved or sent anywhere</td></tr>
</table>

## Get Wobble

1. Install [Node.js](https://nodejs.org) (22.12 or later).
2. On this page, choose **Code → Download ZIP**, then extract it.
3. Double-click **Start Wobble.bat** and play a song.

> [!NOTE]
> The first start takes a few minutes while it downloads what it needs. Wobble works on Windows 11, and on Windows 10 version 1809 or later.

## Use it

**Drag** to move it. **Hover** to see the song. **Right-click** for style, size, sensitivity, always on top and quit.

## Questions

<details>
<summary><b>Why isn't it reacting?</b></summary>
<br>

Right-click the blob and choose **Restart listening**. Music has to play on the same PC, so it can't hear Spotify on your phone or a speaker.

Still nothing? Run `npm run demo` in the project folder. If the demo moves, the problem is in hearing your PC's sound.

</details>

<details>
<summary><b>Why does it move when no music is playing?</b></summary>
<br>

It hears everything on your PC, including videos and notifications.

</details>

<details>
<summary><b>Why don't the colors change?</b></summary>
<br>

Your music app may not share its cover with Windows. Wobble uses its own colors when that happens.

</details>

## For developers

```bash
npm install
npm start       # run Wobble
npm run demo    # run with a silent made-up beat
npm test        # run the tests
```

Built with [Electron](https://www.electronjs.org), the Web Audio API and [windows-smtc-monitor](https://github.com/LeagueTavern/node-windows-smtc-monitor). The code is in [`src`](src): `beat.js` finds the hits, `palette.js` picks the colors and `blob.js` draws the blob.
