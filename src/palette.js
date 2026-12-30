// Picks four distinct colors from RGBA pixels, favoring common and vivid ones.
(function (root) {
  const FALLBACK = ['#7C5CFC', '#FF7AB6', '#4CC9F0', '#FFE3A3'];
  const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const light = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  function pickPalette(px) {
    const bins = new Map();
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 128) continue;
      const k = (px[i] >> 5) << 10 | (px[i + 1] >> 5) << 5 | px[i + 2] >> 5;
      const b = bins.get(k) || { n: 0, c: [0, 0, 0] };
      b.n++; b.c[0] += px[i]; b.c[1] += px[i + 1]; b.c[2] += px[i + 2];
      bins.set(k, b);
    }
    if (!bins.size) return [...FALLBACK];
    const all = [...bins.values()].map(({ n, c }) => {
      const m = c.map((v) => v / n), sat = Math.max(...m) - Math.min(...m);
      return { c: m, w: Math.sqrt(n) * (0.25 + sat / 255) * (light(m) < 35 ? 0.3 : 1) };
    }).sort((a, b) => b.w - a.w);
    const out = [all[0].c];
    for (const gap of [90, 55]) for (const { c } of all)
      if (out.length < 4 && out.every((o) => dist(o, c) > gap)) out.push(c);
    // Covers with few colors get lighter and darker versions of what they have.
    for (let i = 0; out.length < 4; i++) {
      const base = out[i % out.length];
      out.push(mix(base, light(base) > 140 ? [20, 20, 28] : [255, 255, 255], 0.35 + 0.15 * i));
    }
    // Lift near-black so the blob stays visible, and put the lightest color in the middle.
    const lifted = out.map((c) => (light(c) < 45 ? mix(c, [255, 255, 255], 0.22) : c));
    return lifted.sort((a, b) => light(a) - light(b)).map(hex);
  }
  Object.assign(root, { pickPalette, FALLBACK_PALETTE: FALLBACK });
  if (typeof module !== 'undefined') module.exports = { pickPalette, FALLBACK };
})(globalThis);
