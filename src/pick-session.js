const PLAYING = 4;
const isSpotify = (s) => /spotify/i.test(s.sourceAppId || '');

// Spotify wins if it is playing, then anything playing, then a paused Spotify.
function pickSession(sessions) {
  return sessions.find((s) => isSpotify(s) && s.playback?.playbackStatus === PLAYING)
    || sessions.find((s) => s.playback?.playbackStatus === PLAYING)
    || sessions.find(isSpotify) || null;
}
module.exports = { pickSession, isSpotify, PLAYING };
