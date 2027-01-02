(function (root) {
  'use strict';
  const STYLE = {
    julian: { size: { big: 3, small: 1.5, still: 0.4 }, facings: [0, 0, 20, -20, 35, -35, 60, -60, 90, -90, 180] },
    vex:    { size: { big: 0.8, small: 3, still: 1.6 }, facings: [0, 15, -15, 30, -30, 45, -45, 90, -90] },
    pidgey: { size: { big: 1, small: 2.5, still: 0.8 }, facings: [0, 0, 25, -25, 50, -50, 90, -90, 135, -135, 180] },
  };
  const ANY = { size: { big: 2, small: 2, still: 1 }, facings: [0, 20, -20, 45, -45, 90, -90] };
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function pickWeighted(items, weights, r) {
    let sum = 0; for (const w of weights) sum += w;
    if (sum <= 0) return items[Math.floor(r() * items.length)];
    let x = r() * sum;
    for (let i = 0; i < items.length; i++) { x -= weights[i]; if (x <= 0) return items[i]; }
    return items[items.length - 1];
  }
  function Choreo(opts) {
    const { audio, song, stage } = opts;
    const dancers = opts.dancers || ['julian'];
    const beats = song.beats, bar = song.bar, strength = song.strength;
    const seed = opts.seed != null ? opts.seed : hash(String(Math.round(song.duration * 10)));
    const log = [];
    let state = {}, pulseIdx = 0, quietIdx = 0, lastT = 0, raf = 0, running = false, seekedFlag = false;
    const hearsSeeks = typeof audio.addEventListener === 'function';
    if (hearsSeeks) audio.addEventListener('seeking', () => { seekedFlag = true; });
    const unison = {};
    const beatLenAt = i => {
      const g = [];
      for (let k = Math.max(1, i); k < Math.min(beats.length, i + 5); k++) g.push(beats[k] - beats[k - 1]);
      if (!g.length) return 0.5;
      g.sort((a, b) => a - b);
      return g[g.length >> 1];
    };
    const runFrom = i => {
      const L = beatLenAt(i); let n = 1;
      while (i + n < beats.length && beats[i + n] - beats[i + n - 1] < 1.6 * L) n++;
      return n;
    };
    const afterGap = i => i === 0 || beats[i] - beats[i - 1] > 1.6 * beatLenAt(i);
    const felt = (x, i) => (song.meter && song.meter[i] === 3 && x > 150) ? x / 3 : x;
    function fresh(t) {
      state = {};
      for (const d of dancers) state[d] = { next: song.beatIndexAt(t + 0.05), names: [], facing: 0, lastCost: 0, fatigue: 0, offOne: 0, rnd: rng(seed ^ hash(d)) };
      pulseIdx = song.beatIndexAt(t);
      quietIdx = song.quiet.findIndex(q => q[1] > t); if (quietIdx < 0) quietIdx = song.quiet.length;
      lastT = t;
      if (stage.reset) stage.reset(t);
    }
    function choose(d, i) {
      const st = state[d], style = STYLE[d] || ANY, r = st.rnd;
      const all = (stage.moves && stage.moves[d]) || [];
      if (!all.length) return null;
      const e = song.energyAt(beats[i]), run = runFrom(i);
      if (dancers.length > 1 && afterGap(i) && unison[i] === undefined) {
        const shared = dancers.map(x => ((stage.moves && stage.moves[x]) || []).map(m => m.name));
        const common = shared.reduce((a, b) => a.filter(n => b.includes(n)));
        unison[i] = common.length ? common[Math.floor(rng(seed ^ i)() * common.length)] : null;
      }
      if (unison[i]) { const m = all.find(x => x.name === unison[i]); if (m && st.names[st.names.length - 1] !== m.name) return m; }
      const bpm = felt(60 / beatLenAt(i), i), fast = Math.min(bpm, felt(song.bpmAt(beats[i]), i)) > 180 && e >= 0.45;
      const slow = !fast && (bpm < 100 || (e < 0.3 && bpm < 130));
      const breathers = all.filter(m => m.tag === 'breather');
      if (fast && breathers.length) return breathers[Math.floor(st.rnd() * breathers.length)];
      const full = stage.full ? Math.max(0, Math.min(1, +stage.full(d) || 0)) : 0;
      const memory = all.length >= 5 ? 2 : 1;
      let pool = all.filter(m => !st.names.slice(-memory).includes(m.name));
      if (!pool.length) pool = all.filter(m => m.name !== st.names[st.names.length - 1]);
      if (!pool.length) pool = all;
      if (st.lastCost >= 3) { const rest = pool.filter(m => (m.cost || 1) < 3); if (rest.length) pool = rest; }
      const fits = pool.filter(m => (m.beats || 1) <= run); if (fits.length) pool = fits;
      const w = pool.map(m => {
        let x = style.size[m.size] != null ? style.size[m.size] : 1;
        const [lo, hi] = m.energy || [0, 1];
        if (e < lo - 0.15 || e > hi + 0.15) x *= 0.15;
        if (m.size === 'big') x *= 0.5 + e + strength[i];
        if (m.size === 'still') x *= 1.4 - e;
        const endI = i + Math.min(m.beats || 1, run);
        if (opts.landOnOne !== false && endI < beats.length) {
          const lands = bar[endI], k = Math.min(12, (st.offOne / 4) ** 2);
          if (lands === 0) x *= 1 + k;
          else if (st.offOne >= 8) {
            const reach = new Set(all.map(o => (lands + (o.beats || 1)) % ((song.meter && song.meter[endI]) || 4)));
            if (!reach.has(0)) x *= 0.3;
          }
        }
        x /= 1 + st.fatigue * ((m.cost || 1) - 1) * 0.5;
        x /= 1 + 4 * full * ((m.cost || 1) - 1);
        if (m.tag === 'breather') x *= 0.001;
        if (m.tag === 'slow') x *= slow ? 8 : bpm > 130 ? 0.001 : 0.2;
        if (typeof m.facing === 'number') {
          const apart = Math.abs(((m.facing - st.facing) % 360 + 540) % 360 - 180);
          if (60 / beatLenAt(i) > 140 && apart > 45) x *= 0.01;
        }
        const ago = st.names.length - st.names.lastIndexOf(m.name);
        if (st.names.includes(m.name)) x *= ago <= 2 ? 0.3 : ago <= 3 ? 0.6 : 1;
        return Math.max(0.001, x);
      });
      return pickWeighted(pool, w, r);
    }
    function face(d, m, L) {
      const st = state[d], style = STYLE[d] || ANY;
      if (m.size === 'still') return st.facing;
      let opts2 = style.facings.filter(f => f !== st.facing);
      if (L && 60 / L > 140) {
        const apart = f => Math.abs(((f - st.facing) % 360 + 540) % 360 - 180);
        const near = opts2.filter(f => apart(f) <= 45);
        if (near.length) opts2 = near;
        else { const least = Math.min(...opts2.map(apart)); opts2 = opts2.filter(f => apart(f) === least); }
      }
      const w = opts2.map(f => 1 / (1 + Math.abs(f) / 45));
      return pickWeighted(opts2, w, st.rnd);
    }
    function frame() {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      const t = audio.currentTime;
      if (seekedFlag || (!hearsSeeks && Math.abs(t - lastT) > 1.0)) { seekedFlag = false; fresh(t); }
      lastT = t;
      if (audio.paused) return;
      while (pulseIdx < beats.length && beats[pulseIdx] < t + 0.08) {
        if (beats[pulseIdx] > t - 0.2 && stage.pulse) stage.pulse(beats[pulseIdx], strength[pulseIdx]);
        pulseIdx++;
      }
      while (quietIdx < song.quiet.length && song.quiet[quietIdx][0] < t + 1.0) {
        const q = song.quiet[quietIdx];
        if (q[1] > t && stage.rest) {
          const from = Math.max(q[0], t); let e = 0, k = 0;
          for (let x = from; x < q[1]; x += 0.5) { e += song.energyAt(x); k++; }
          stage.rest(from, q[1], k ? e / k : 0);
        }
        quietIdx++;
      }
      for (const d of dancers) {
        const st = state[d];
        if (st.next < beats.length && beats[st.next] < t) st.next = song.beatIndexAt(t);
        if (st.next >= beats.length) continue;
        const i = st.next, L = beatLenAt(i);
        if (beats[i] - t > 1.5 * L) continue;
        const m = choose(d, i);
        if (!m) continue;
        const n = Math.max(1, Math.min(m.beats || 1, runFrom(i)));
        const fixed = typeof m.facing === 'number';
        const sat = m.tag === 'breather' && st.names[st.names.length - 1] === m.name;
        const facing = fixed ? m.facing : sat ? st.facing : face(d, m, L);
        const mirror = fixed ? false : sat ? !!st.mirror : st.rnd() < 0.5;
        const e = song.energyAt(beats[i]);
        const cue = { move: m.name, start: beats[i], beats: n, beatLen: L, energy: e, facing, mirror };
        if (stage.perform(d, cue) === false) { st.next = i + 1; continue; }
        log.push(Object.assign({ dancer: d, index: i }, cue));
        st.names.push(m.name); if (st.names.length > 8) st.names.shift();
        st.facing = facing; st.mirror = mirror;
        st.lastCost = m.cost || 1;
        st.fatigue = Math.max(0, st.fatigue * 0.8 + ((m.cost || 1) - 1.5) * 0.5);
        st.offOne = bar[i + n] === 0 ? 0 : st.offOne + n;
        st.next = i + n;
      }
    }
    return {
      log,
      start() { if (running) return; running = true; fresh(audio.currentTime); raf = requestAnimationFrame(frame); },
      stop() { running = false; cancelAnimationFrame(raf); },
      reset() { fresh(audio.currentTime); },
      heartRate() { const t = audio.currentTime; return song.isQuiet(t) ? 0 : Math.round(felt(song.bpmAt(t), Math.min(beats.length - 1, song.beatIndexAt(t)))); },
    };
  }
  root.Choreo = Choreo;
  if (typeof module !== 'undefined' && module.exports) module.exports = Choreo;
})(typeof window !== 'undefined' ? window : globalThis);
