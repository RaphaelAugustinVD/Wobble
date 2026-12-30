const $ = (id) => document.getElementById(id);
const DEMO = new URLSearchParams(location.search).has('demo');
const blob = new Wobble($('stage'));
const beat = new BeatDetector();
let settings = { mode: 'colors', sensitivity: 1 };
let audio = null, attempt = 0, spectrum, song = null, problem = '', hovering = false, dragging = false, through = false;

// ---- Listening ----
window.startAudio = async () => {
  const mine = ++attempt;
  stopAudio();
  try {
    const ctx = new AudioContext(), analyser = ctx.createAnalyser();
    analyser.fftSize = 2048; analyser.smoothingTimeConstant = 0;
    let stream = null;
    if (DEMO) demoBeat(ctx, analyser);
    else {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: true, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      stream.getVideoTracks().forEach((t) => { t.stop(); stream.removeTrack(t); });
      const [track] = stream.getAudioTracks();
      if (!track) throw new Error('no sound track');
      track.onended = () => { if (mine === attempt) retry(); };
      ctx.createMediaStreamSource(stream).connect(analyser);
    }
    if (mine !== attempt) { stream?.getTracks().forEach((t) => t.stop()); ctx.close(); return; }
    // The analyser is not connected to the speakers, so nothing plays twice.
    audio = { ctx, analyser, stream };
    spectrum = new Float32Array(analyser.frequencyBinCount);
    await ctx.resume();
    problem = '';
  } catch (e) {
    console.error('listening:', e);
    if (mine === attempt) problem = "Can't hear your computer's sound. Right-click and choose Restart listening.";
  }
  showLabel();
};
function stopAudio() {
  if (!audio) return;
  audio.stream?.getTracks().forEach((t) => { t.onended = null; t.stop(); });
  audio.ctx.close();
  audio = null;
}
let retryTimer;
function retry() { clearTimeout(retryTimer); retryTimer = setTimeout(window.startAudio, 800); }
// Plugging in headphones changes the output, so listen to the new one.
const outputs = async () => (await navigator.mediaDevices.enumerateDevices())
  .filter((d) => d.kind === 'audiooutput').map((d) => d.deviceId + d.groupId).join();
let knownOutputs = outputs();
navigator.mediaDevices.addEventListener('devicechange', async () => {
  const before = await knownOutputs, now = await (knownOutputs = outputs());
  if (!DEMO && now !== before) retry();
});

// ---- Song and colors ----
let coverJob = 0;
desktop.onSettings((s) => { settings = s; });
desktop.onMedia(async (m) => {
  song = m; showLabel();
  const mine = ++coverJob;
  let img = null;
  if (m?.cover) {
    try {
      img = await createImageBitmap(new Blob([m.cover]));
      // Spotify's Windows cover is padded, with its logo along the bottom. Keep only the art.
      if (m.spotify && img.width === 300 && img.height === 300) img = await createImageBitmap(img, 34, 1, 233, 233);
    } catch (e) { console.error('cover:', e); img = null; }
  }
  if (mine === coverJob) setCover(img);
});
function setCover(img) {
  blob.cover = img;
  if (!img) return blob.setPalette(FALLBACK_PALETTE);
  const c = new OffscreenCanvas(48, 48).getContext('2d');
  c.drawImage(img, 0, 0, 48, 48);
  blob.setPalette(pickPalette(c.getImageData(0, 0, 48, 48).data));
}

// ---- Mouse ----
function showLabel() {
  $('title').textContent = problem || song?.title || 'Play something';
  $('artist').textContent = problem ? '' : song?.artist || '';
  $('label').classList.toggle('wrap', !!problem);
  $('label').classList.toggle('on', !!problem || (hovering && !dragging));
}
function onMove(e) {
  hovering = blob.contains(e.clientX / innerWidth, e.clientY / innerHeight);
  // Clicks outside the blob go to whatever is behind the window.
  const pass = !hovering && !dragging;
  if (pass !== through) desktop.clickThrough(through = pass);
  showLabel();
}
addEventListener('mousemove', onMove);
document.addEventListener('mouseleave', () => { hovering = false; showLabel(); });
addEventListener('contextmenu', (e) => { e.preventDefault(); desktop.menu(); });
addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  dragging = true; document.body.setPointerCapture(e.pointerId); desktop.dragStart(); showLabel();
});
function endDrag() { if (dragging) { dragging = false; desktop.dragEnd(); showLabel(); } }
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', endDrag);
addEventListener('blur', endDrag);

// ---- Animation ----
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
  let level = 0;
  if (audio) {
    audio.analyser.getFloatFrequencyData(spectrum);
    const b = beat.update(spectrum, audio.ctx.sampleRate / audio.analyser.fftSize, dt), s = settings.sensitivity;
    // Mostly bass, with enough mid that songs without much bass still move.
    level = (b.bass.level * 0.7 + b.mid.level * 0.4) * s;
    if (b.bass.hit) blob.hitBass(b.bass.hit * s);
    if (b.mid.hit) blob.hitMid(b.mid.hit * s);
    if (b.treble.hit) blob.hitTreble(b.treble.hit * s);
  }
  blob.draw(dt, Math.min(1.5, level), settings.mode === 'cover');
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
showLabel();

// ---- Demo: a silent made-up beat and cover, to check the blob without music ----
function demoBeat(ctx, out) {
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // A steady bassline and chord under the beat, as in a real song.
  for (const [f, v] of [[55, 0.25], [110, 0.12], [440, 0.05], [554, 0.05], [659, 0.05]]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = f; g.gain.value = v; o.connect(g).connect(out); o.start();
  }
  let next = ctx.currentTime + 0.1, step = 0;
  const timer = setInterval(() => {
    if (ctx.state === 'closed') return clearInterval(timer);
    for (; next < ctx.currentTime + 0.4; next += 0.15, step++) {
      const g = ctx.createGain(); g.connect(out);
      if (step % 4 === 0) {
        const o = ctx.createOscillator(); o.frequency.setValueAtTime(120, next); o.frequency.exponentialRampToValueAtTime(45, next + 0.12);
        g.gain.setValueAtTime(0.8, next); g.gain.exponentialRampToValueAtTime(0.001, next + 0.25);
        o.connect(g); o.start(next); o.stop(next + 0.26);
      } else {
        const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(); n.buffer = noise; f.type = 'highpass'; f.frequency.value = 7000;
        g.gain.setValueAtTime(step % 4 === 2 ? 0.3 : 0.1, next); g.gain.exponentialRampToValueAtTime(0.001, next + 0.06);
        n.connect(f).connect(g); n.start(next); n.stop(next + 0.07);
      }
    }
  }, 100);
}
if (DEMO) {
  const c = new OffscreenCanvas(233, 233), g = c.getContext('2d');
  [['#ED93B1', 0, 0, 233, 233], ['#F0997B', 0, 140, 233, 93], ['#534AB7', 20, 95, 50, 138], ['#3C3489', 80, 125, 45, 108], ['#534AB7', 135, 80, 45, 153]]
    .forEach(([k, ...r]) => { g.fillStyle = k; g.fillRect(...r); });
  g.fillStyle = '#FAC775'; g.beginPath(); g.arc(116, 80, 45, 0, 7); g.fill();
  song = { title: 'Late Bus Home', artist: 'Paper Lanterns (demo)' };
  setCover(c.transferToImageBitmap());
}
