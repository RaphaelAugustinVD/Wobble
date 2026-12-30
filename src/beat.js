// Turns a frequency spectrum into bass and treble levels (0 to 1) plus hits.
(function (root) {
  class Band {
    constructor(lo, hi, gap) { Object.assign(this, { lo, hi, gap, peak: 0, avg: 0, level: 0, wait: 0 }); }
    update(db, hzPerBin, dt) {
      const a = Math.max(1, Math.round(this.lo / hzPerBin)), b = Math.min(db.length - 1, Math.round(this.hi / hzPerBin));
      let sum = 0;
      for (let i = a; i <= b; i++) sum += Number.isFinite(db[i]) ? 10 ** (db[i] / 20) : 0;
      const raw = sum / (b - a + 1);
      // Measure against the recent loudest moment, so quiet and loud volumes both work.
      this.peak = Math.max(raw, this.peak * Math.exp(-dt / 8));
      const v = this.peak > 1e-4 ? raw / Math.max(this.peak, 4e-4) : 0;
      this.wait -= dt;
      const hit = v > this.avg * 1.35 + 0.08 && this.wait <= 0;
      if (hit) this.wait = this.gap;
      this.avg += (v - this.avg) * (1 - Math.exp(-dt / 0.25));
      this.level += (v - this.level) * (1 - Math.exp(-dt / (v > this.level ? 0.015 : 0.12)));
      return { level: this.level, hit: hit ? v : 0 };
    }
  }
  class BeatDetector {
    constructor() { this.bass = new Band(35, 150, 0.16); this.treble = new Band(5000, 13000, 0.07); }
    update(db, hzPerBin, dt) {
      return { bass: this.bass.update(db, hzPerBin, dt), treble: this.treble.update(db, hzPerBin, dt) };
    }
  }
  root.BeatDetector = BeatDetector;
  if (typeof module !== 'undefined') module.exports = { BeatDetector };
})(globalThis);
