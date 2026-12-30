// Turns a frequency spectrum into bass, mid and treble levels (0 to 1) plus hits.
//
// Finished songs are loud all the time, so comparing against the loudest moment makes
// everything look equally loud. Each band instead tracks its own recent quiet and loud
// points and stretches what lies between them, so a kick over a steady bassline shows.
(function (root) {
  const SILENT = -100;   // dB
  const MIN_RANGE = 8;   // dB: a steady hum should not be stretched into movement
  const MAX_RANGE = 24;  // dB: a pause should not flatten what comes after it
  const ease = (dt, seconds) => 1 - Math.exp(-dt / seconds);

  class Band {
    constructor(lo, hi, { gap, rise }) {
      Object.assign(this, { lo, hi, gap, rise, quiet: SILENT, loud: SILENT, level: 0, wait: 0, past: [] });
    }
    update(db, hzPerBin, dt) {
      const a = Math.max(1, Math.round(this.lo / hzPerBin)), b = Math.min(db.length - 1, Math.round(this.hi / hzPerBin));
      let sum = 0;
      for (let i = a; i <= b; i++) if (db[i] > SILENT) sum += 10 ** (db[i] / 10);
      const now = Math.max(SILENT, 10 * Math.log10(sum / (b - a + 1) || 1e-10));

      this.loud = now > this.loud ? now : this.loud + (now - this.loud) * ease(dt, 4);
      this.quiet = now < this.quiet ? now : this.quiet + (now - this.quiet) * ease(dt, 1.5);
      this.quiet = Math.max(this.quiet, this.loud - MAX_RANGE);
      const range = Math.max(MIN_RANGE, this.loud - this.quiet);
      const v = now <= SILENT + 1 ? 0 : Math.max(0, Math.min(1, (now - this.quiet) / range));

      // A hit is a fast jump in loudness over the last 70 ms or so.
      this.past = this.past.filter((p) => (p.age += dt) < 0.07);
      const jump = this.past.length ? now - Math.min(...this.past.map((p) => p.now)) : 0;
      this.past.push({ now, age: 0 });
      this.wait -= dt;
      let hit = 0;
      if (jump > this.rise && v > 0.45 && this.wait <= 0) {
        hit = Math.min(1, 0.45 + jump / 16);
        this.wait = this.gap;
      }
      this.level += (v - this.level) * ease(dt, v > this.level ? 0.012 : 0.11);
      return { level: this.level, hit, sound: now > SILENT + 1 };
    }
  }
  class BeatDetector {
    constructor() {
      this.bass = new Band(35, 150, { gap: 0.15, rise: 2.5 });
      this.mid = new Band(250, 3000, { gap: 0.12, rise: 2.5 });
      this.treble = new Band(5000, 13000, { gap: 0.07, rise: 2.5 });
    }
    update(db, hzPerBin, dt) {
      return { bass: this.bass.update(db, hzPerBin, dt), mid: this.mid.update(db, hzPerBin, dt), treble: this.treble.update(db, hzPerBin, dt) };
    }
  }
  root.BeatDetector = BeatDetector;
  if (typeof module !== 'undefined') module.exports = { BeatDetector };
})(globalThis);
