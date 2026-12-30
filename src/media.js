// Asks Windows what is playing: the same info as the volume popup.
const { SMTCMonitor } = require('@coooookies/windows-smtc-monitor');
const { pickSession, isSpotify, PLAYING } = require('./pick-session');

let last = '';
function poll() {
  try {
    const s = pickSession(SMTCMonitor.getMediaSessions());
    const art = s?.media?.thumbnail;
    // The cover often arrives a moment after the title, so its size is part of the key.
    const key = s ? [s.sourceAppId, s.media?.title, s.media?.artist, s.playback?.playbackStatus, art?.length].join('|') : 'none';
    if (key !== last) {
      last = key;
      process.parentPort.postMessage(s ? {
        title: s.media?.title || '', artist: s.media?.artist || '',
        playing: s.playback?.playbackStatus === PLAYING, spotify: isSpotify(s),
        cover: art?.length ? new Uint8Array(art) : null,
      } : null);
    }
  } catch (e) { console.error('media info:', e.message); }
  setTimeout(poll, 1000);
}
poll();
