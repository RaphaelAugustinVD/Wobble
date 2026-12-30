// Draws the blob. Everything is laid out on a 620 x 620 grid and scaled to the window.
class MusicBlob {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.t = 0; this.wobble = 0.1; this.speed = 0; this.sparks = []; this.cover = null;
    this.from = this.to = FALLBACK_PALETTE.map(toRgb); this.fade = 1;
  }
  setPalette(hexes) {
    this.from = this.colors(); this.to = hexes.map(toRgb); this.fade = 0;
  }
  colors() { return this.to.map((c, i) => c.map((v, j) => this.from[i][j] + (v - this.from[i][j]) * this.fade)); }
  hitBass(power) { this.speed += 7 * power; }
  hitTreble(power) {
    for (let i = 0; i < Math.round(9 * power) && this.sparks.length < 160; i++)
      this.sparks.push({ a: Math.random() * Math.PI * 2, r: 180 + Math.random() * 25, v: 40 + Math.random() * 110,
        z: 7 + Math.random() * 13, life: 1, k: Math.floor(Math.random() * 4) });
  }
  radius(a, r, o) {
    const t = this.t;
    return r * (1 + this.wobble * (0.1 * Math.sin(3 * a + t * 2.1 + o) + 0.08 * Math.sin(5 * a - t * 2.9 + o * 2)
      + 0.045 * Math.sin(8 * a + t * 4.2 - o)) + 0.035 * Math.sin(2 * a - t * 0.8 + o));
  }
  path(cx, cy, r, o) {
    this.g.beginPath();
    for (let i = 0; i < 120; i++) {
      const a = i / 120 * Math.PI * 2, q = this.radius(a, r, o);
      this.g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q);
    }
    this.g.closePath();
  }
  // Is this point (0 to 1 across the window) on the blob?
  contains(x, y) { return Math.hypot(x - 0.5, y - 0.5) * 620 < 205; }
  draw(dt, level, coverInside) {
    const { g, canvas } = this, px = Math.round(canvas.clientWidth * devicePixelRatio);
    if (canvas.width !== px) canvas.width = canvas.height = px;
    this.t += dt * (0.55 + level * 0.9);
    this.fade = Math.min(1, this.fade + dt / 0.8);
    this.speed += ((0.1 + level * 0.55 - this.wobble) * 60 - this.speed * 5) * dt;
    this.wobble = Math.max(0, Math.min(1.7, this.wobble + this.speed * dt));
    const c = this.colors().map((v) => `rgb(${v.map(Math.round)})`), m = 310, R = 168 * (1 + this.wobble * 0.09);
    g.setTransform(px / 620, 0, 0, px / 620, 0, 0);
    g.clearRect(0, 0, 620, 620);

    if (coverInside && this.cover) {
      g.fillStyle = c[2]; this.path(m, m, R * 1.08, 1.2); g.fill();
      g.save(); this.path(m, m, R, 0); g.clip();
      const q = R * 2.7; g.drawImage(this.cover, m - q / 2, m - q / 2, q, q);
      g.restore();
    } else {
      g.fillStyle = c[0]; this.path(m, m, R * 1.08, 0); g.fill();
      g.save(); g.clip();
      [[c[1], 0.9, 0.6, 12], [c[2], 0.66, 1.3, 4], [c[3], 0.38, 2.2, -14]].forEach(([color, k, o, d], i) => {
        g.fillStyle = color;
        this.path(m + Math.sin(this.t * 0.9 + i) * 16 + d, m + Math.cos(this.t * 0.7 + i) * 16 + d, R * k, o);
        g.fill();
      });
      g.restore();
    }
    g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 15; g.beginPath();
    for (let a = 3.75; a < 4.5; a += 0.05) { const q = this.radius(a, R, 0) * 0.84; g.lineTo(m + Math.cos(a) * q, m + Math.sin(a) * q); }
    g.stroke();
    const d = this.radius(4.75, R, 0) * 0.84;
    g.beginPath(); g.arc(m + Math.cos(4.75) * d, m + Math.sin(4.75) * d, 8, 0, 7); g.fill();

    this.sparks = this.sparks.filter((p) => p.life > 0);
    for (const p of this.sparks) {
      p.r += p.v * dt; p.life -= dt * 1.25;
      g.globalAlpha = Math.max(0, Math.min(1, p.life * 1.6, (305 - p.r) / 25));
      g.fillStyle = p.k ? c[p.k] : '#fff';
      const x = m + Math.cos(p.a) * p.r, y = m + Math.sin(p.a) * p.r, z = p.z * (0.65 + 0.35 * Math.sin(p.life * 20));
      g.beginPath(); g.moveTo(x, y - z);
      g.quadraticCurveTo(x, y, x + z, y); g.quadraticCurveTo(x, y, x, y + z);
      g.quadraticCurveTo(x, y, x - z, y); g.quadraticCurveTo(x, y, x, y - z); g.fill();
    }
    g.globalAlpha = 1;
  }
}
function toRgb(h) { return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); }
