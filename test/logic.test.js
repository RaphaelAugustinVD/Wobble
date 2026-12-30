const test = require('node:test'), assert = require('node:assert');
const { BeatDetector } = require('../src/beat.js');
const { pickPalette, FALLBACK } = require('../src/palette.js');
const { pickSession } = require('../src/pick-session.js');

const HZ = 48000 / 2048;
const spec = (bass, treble) => Float32Array.from({ length: 1024 }, (_, i) => {
  const f = i * HZ, v = f < 160 ? bass : f > 4500 ? treble : 0;
  return v ? 20 * Math.log10(v) : -Infinity;
});
function hits(gain, silent) {
  const b = new BeatDetector(); let bass = 0, treble = 0;
  for (let i = 0; i < 600; i++) { // 10 s: a kick every 0.5 s, a hi-hat in between
    const p = i % 30, r = silent ? b.update(spec(0, 0), HZ, 1 / 60)
      : b.update(spec(gain * 0.3 * Math.exp(-p / 5), gain * 0.02 * Math.exp(-((p + 15) % 30) / 3)), HZ, 1 / 60);
    bass += !!r.bass.hit; treble += !!r.treble.hit;
  }
  return { bass, treble };
}
test('finds each kick and hi-hat, loud or quiet', () => {
  for (const gain of [1, 0.1]) {
    const h = hits(gain);
    assert.ok(Math.abs(h.bass - 20) <= 1, `bass ${h.bass}`);
    assert.ok(Math.abs(h.treble - 20) <= 2, `treble ${h.treble}`);
  }
});
test('finds kicks over a loud, steady bassline', () => {
  const b = new BeatDetector(); let n = 0, lo = 1, hi = 0;
  for (let i = 0; i < 600; i++) {
    const r = b.update(spec(0.2 + 0.15 * Math.exp(-(i % 30) / 5), 0.01), HZ, 1 / 60).bass;
    n += !!r.hit;
    if (i > 180) { lo = Math.min(lo, r.level); hi = Math.max(hi, r.level); }
  }
  assert.ok(Math.abs(n - 20) <= 1, `hits ${n}`);
  assert.ok(hi - lo > 0.4, `level only moved ${hi - lo}`);
});
test('a steady hum does not keep the blob moving', () => {
  const b = new BeatDetector(); let r;
  for (let i = 0; i < 1200; i++) r = b.update(spec(0.2, 0.01), HZ, 1 / 60).bass;
  assert.ok(r.level < 0.1, `level ${r.level}`);
});
test('silence makes no hits', () => assert.deepEqual(hits(1, true), { bass: 0, treble: 0 }));
test('palette is always four valid colors', () => {
  const px = (...cs) => Uint8ClampedArray.from(cs.flatMap((c) => Array(50).fill([...c, 255]).flat()));
  for (const p of [px([0, 0, 0]), px([255, 255, 255]), px([200, 30, 30], [20, 60, 200], [240, 220, 60], [30, 160, 80])]) {
    const r = pickPalette(p); assert.equal(r.length, 4); assert.equal(new Set(r).size, 4);
    r.forEach((h) => assert.match(h, /^#[0-9a-f]{6}$/));
  }
  assert.deepEqual(pickPalette(new Uint8ClampedArray(0)), FALLBACK);
});
test('a playing Spotify beats a playing browser, which beats a paused Spotify', () => {
  const s = (sourceAppId, playbackStatus) => ({ sourceAppId, playback: { playbackStatus } });
  assert.equal(pickSession([s('chrome', 4), s('Spotify.exe', 4)]).sourceAppId, 'Spotify.exe');
  assert.equal(pickSession([s('Spotify.exe', 5), s('chrome', 4)]).sourceAppId, 'chrome');
  assert.equal(pickSession([]), null);
});
