(function (root) {
  'use strict';
  function read(n) {
    const fps = n.rate / n.hop, run = d => { let f = 0; return d.map(x => (f += x) / fps); };
    const beats = run(n.beats), q = run(n.quiet), quiet = []; for (let i = 0; i < q.length; i += 2) quiet.push([q[i], q[i + 1]]);
    const strength = n.strength.map(x => x / 10000), energy = n.energy.map(x => x / 10000), bar = Array.from(n.bar, Number), meter = Array.from(n.meter.length === 1 ? n.meter.repeat(beats.length) : n.meter, Number);
    const isQuiet = t => quiet.some(k => t >= k[0] && t < k[1]);
    const beatIndexAt = t => { let lo = 0, hi = beats.length; while (lo < hi) { const m = (lo + hi) >> 1; if (beats[m] < t) lo = m + 1; else hi = m; } return lo; };
    return {
      duration: n.duration, beats, strength, bar, meter, quiet, energy: { rate: fps / n.every, values: energy }, isQuiet, beatIndexAt,
      meterAt(t) { if (isQuiet(t)) return 0; const i = Math.min(beats.length - 1, beatIndexAt(t)); return i < 0 ? 4 : meter[i]; },
      energyAt(t) { const x = t * fps / n.every, i = Math.floor(x), last = energy.length - 1; return i < 0 ? energy[0] || 0 : i >= last ? energy[last] || 0 : energy[i] + (energy[i + 1] - energy[i]) * (x - i); },
      bpmAt(t) { const i = beatIndexAt(t), g = []; for (let k = Math.max(1, i - 4); k < Math.min(beats.length, i + 4); k++) g.push(beats[k] - beats[k - 1]); if (!g.length) return 0; g.sort((a, b) => a - b); return 60 / g[g.length >> 1]; },
    };
  }
  function write(s, rate, hop) {
    const fps = rate / hop, steps = ts => { let f = 0; return ts.map(t => { const g = Math.round(t * fps), d = g - f; f = g; return d; }); }, k = a => Array.from(a, v => Math.round(v * 10000)), m = s.meter.join('');
    return { duration: s.duration, rate, hop, every: Math.round(fps / s.energy.rate), beats: steps(s.beats), quiet: steps(s.quiet.flat()), strength: k(s.strength), bar: s.bar.join(''), meter: /^(.)\1*$/.test(m) ? m[0] : m, energy: k(s.energy.values) };
  }
  root.Heard = { read, write };
})(window);
