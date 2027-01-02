'use strict';
const Director = (() => {
  const { lerp, clamp, ease } = Stage.kit, { sin, cos, min, max, abs, hypot, atan2, PI, random } = Math, D = PI / 180, K = Stage.puppets.pidgey;
  const rnd = (a, b) => a + (b - a) * random(), side = () => random() < .5 ? -1 : 1, near = a => ((a + 180) % 360 + 360) % 360 - 180;
  const faced = w => K.turned && abs(near(w.face)) > 110 ? 180 : 0, either = w => random() < .5 ? faced(w) : 0;
  const head = (w, up = 0) => ({ x: w.head[0], y: w.head[1] + up, z: w.head[2] }), body = w => ({ x: w.hips[0] * .7, y: .68, z: w.hips[2] * .7 }), spot = (p, y) => ({ x: p[0], y, z: p[1] });
  const seat = (i, yaw, dist, dx = 0, pitch = 7) => ({ cam: 7, size: dist, like: e => i < 1 || i > 2 ? .8 : .8 + .6 * e, can: w => w.players[i].on, make: () => { const y = yaw + rnd(-5, 5), s = side(); return (k, t, w) => { const p = w.players[i]; return { x: p.x + dx, y: .44, z: p.z, yaw: y + s * 7 * k, pitch, dist: dist - .22 * ease(k), hand: .5 }; }; } });
  const SHOTS = {
    'the bells': seat(0, 8, 2.8, -.26), 'the cello': seat(1, 2, 2.5, .04, 12), 'the violin': seat(2, -4, 2.4, .1), 'the triangle': seat(3, -12, 2.1, .05),
    'the whole orchestra': { cam: 1, size: 5.6, slow: true, like: () => 1.6, can: w => w.players[0].on, make: () => { const s = side(); return (k, t, w) => ({ x: 0, y: .66, z: -.3, yaw: s * lerp(-10, 10, k), pitch: 12, dist: 6 - .3 * k }); } },
    wide: { cam: 1, size: 5, like: () => 1.1, make: () => { const s = side(), a = rnd(8, 20); return (k, t, w) => ({ ...body(w), y: .74, yaw: s * lerp(-a, a, k), pitch: 8, dist: 5.1 }); } },
    medium: { cam: 1, size: 3.4, like: () => 1.2, make: w0 => { const y = rnd(-38, 38) + either(w0), s = side(); return (k, t, w) => ({ ...body(w), y: .78, yaw: y + s * 9 * k, pitch: 5, dist: 3.5 }); } },
    'close-up': { cam: 2, size: 1.8, like: e => 1 + .3 * (1 - e), make: w0 => { const y = rnd(-26, 26) + faced(w0), s = side(); return (k, t, w) => ({ ...head(w, -.05), yaw: y + s * 11 * k, pitch: 3, dist: 2.05 - .2 * k, hand: 1 }); } },
    'low angle': { cam: 3, size: 3, like: e => .5 + 1.3 * e, make: w0 => { const y = rnd(22, 42) * side(), b = either(w0); return (k, t, w) => ({ ...body(w), y: .86, yaw: b + y * (1 - .7 * k), pitch: -7, dist: 3.3 - .3 * k }); } },
    crane: { cam: 4, size: 4.6, slow: true, like: e => 1, make: () => { const y = rnd(-40, 40), up = random() < .4; return (k, t, w) => { const q = ease(up ? k : 1 - k); return { ...body(w), y: lerp(.7, .5, q), yaw: y * (1 - .6 * k), pitch: lerp(5, 40, q), dist: lerp(3.9, 6, q) }; }; } },
    overhead: { cam: 4, size: 4.4, like: e => .55, make: () => { const y = rnd(-60, 60), s = side(); return (k, t, w) => ({ ...body(w), y: .35, yaw: y + s * 34 * k, pitch: 64, dist: 4.9 }); } },
    orbit: { cam: 5, size: 3.6, slow: true, like: e => .5 + e, make: () => { const s = side(), y = rnd(30, 80); return (k, t, w) => ({ ...body(w), yaw: s * lerp(-y, y + 60, ease(k)), pitch: 6, dist: 3.8 }); } },
    footwork: { cam: 3, size: 1.9, like: e => .3 + .7 * e, make: () => { const y = rnd(-40, 40), s = side(); return (k, t, w) => ({ x: w.hips[0], y: .24, z: w.hips[2], yaw: y + s * 14 * k, pitch: 6, dist: 2.2, hand: .7 }); } },
    'over the decks': { cam: 6, size: 2.8, like: () => 1.2, can: () => K.wear.decks, make: () => { const s = side(); return (k, t, w) => ({ ...body(w), y: .78, yaw: 60 + s * lerp(-9, 9, k), pitch: 7, dist: 3.1 }); } },
    'from the orchestra': { cam: 6, size: 4.4, slow: true, like: () => 2, can: w => K.turned && w.players[0].on, make: () => { const s = side(); return (k, t, w) => ({ x: 0, y: .6, z: -.3, yaw: 180 + s * lerp(-10, 10, k), pitch: 11, dist: 5.1 }); } },
    'from behind': { cam: 6, size: 3.5, like: e => .45 + .4 * e, can: () => !K.turned, make: () => { const s = side(); return (k, t, w) => ({ ...body(w), y: .85, yaw: 180 + s * lerp(34, 12, k), pitch: 11, dist: 3.6 }); } },
    profile: { cam: 5, size: 2.9, like: () => .7, make: () => { const s = K.wear.decks ? -1 : side(); return (k, t, w) => ({ ...body(w), y: .82, yaw: s * (84 - 12 * k), pitch: 3, dist: 3 }); } },
    'push in': { cam: 2, size: 3.3, slow: true, like: e => .9, make: w0 => { const y = rnd(-14, 14), f0 = faced(w0); return (k, t, w) => { const q = ease(k), h = head(w), b = body(w); return { x: lerp(b.x, h.x, q), y: lerp(.74, h.y - .06, q), z: lerp(b.z, h.z, q), yaw: f0 + y * (1 - q), pitch: lerp(7, 2, q), dist: lerp(4.9, 2, q) }; }; } },
    'the backup': { cam: 7, size: 2.6, like: () => .9, can: w => w.small.filter(g => g.on).length > 1, make: w => { const g = w.small.findIndex(q => q.on && !q.wrong), y = rnd(-20, 20); return (k, t, v) => { const a = v.small[g < 0 ? 0 : g]; return { x: a.x + .25 * k, y: .32, z: a.z - .1 * k, yaw: y + 12 * k, pitch: 6, dist: 2.1, hand: .5 }; }; } },
    'the one who gets it wrong': { cam: 7, size: 1.6, like: () => 1.5, can: w => w.small[2].on, make: () => { const y = rnd(54, 66); return (k, t, w) => { const a = w.small[2]; return { x: a.x - .16, y: .36, z: a.z, yaw: y + 9 * k, pitch: 4, dist: 1.95 - .25 * ease(k), hand: .6 }; }; } },
    'the baton': { cam: 5, size: 2.7, like: e => .9, can: () => K.conducting, make: w0 => { const y = rnd(-44, -18) + either(w0); return (k, t, w) => ({ x: lerp(w.head[0], w.wing[0], .5), y: lerp(w.head[1], .9, .5), z: w.head[2], yaw: y + 12 * k, pitch: 2, dist: 2.9 }); } },
    'the case': { cam: 8, size: 1.5, never: true, make: () => (k, t, w) => ({ x: w.bag[0], y: .28, z: w.bag[2], yaw: -24 + 10 * k, pitch: 9, dist: 1.9 - .2 * ease(k), hand: .4 }) },
    'the egg': { cam: 8, size: 1.4, never: true, make: () => (k, t, w) => ({ x: .03, y: .2, z: .05, yaw: 14 - 14 * k, pitch: 5, dist: 1.95 - .3 * ease(k), hand: .4 }) },
    'the floor': { cam: 3, size: 2.2, never: true, make: () => (k, t, w) => ({ x: w.hips[0] * .5, y: .3, z: .4, yaw: 16 - 20 * k, pitch: 9, dist: 2.9, hand: .5 }) },
    'down there': { cam: 3, size: 1.8, never: true, make: () => (k, t, w) => ({ x: w.head[0] * .75, y: .24, z: w.head[2] * .75, yaw: 0, pitch: 4, dist: 2.3 - .3 * ease(k), hand: .5 }) },
    'the whole stage': { cam: 1, size: 5.5, never: true, make: () => (k, t, w) => ({ x: 0, y: .72, z: 0, yaw: 0, pitch: 6, dist: 5.4 }) },
  };
  const SCRIPT = {
    'fried chicken': [[0, 'close-up'], [4.4, 'medium']], 'the pidgey sandwich': [[0, 'the whole stage'], [3.1, 'push in'], [7.6, 'wide']], "vex's glasses": [[0, 'the floor'], [2.9, 'close-up'], [9.4, 'medium'], [14, 'push in'], [19, 'wide']],
    'the stage dive': [[0, 'the whole stage'], [6.1, 'down there'], [9.6, 'wide']], 'the briefcase opens': [[0, 'medium'], [3.1, 'the case'], [5.4, 'close-up'], [7.2, 'the case'], [12.6, 'close-up']],
    'the egg': [[0, 'medium'], [3, 'the egg'], [6.7, 'close-up'], [8.9, 'wide']], 'it hatched': [[0, 'wide'], [2.5, 'the egg'], [6, 'close-up'], [8.4, 'the whole stage'], [12.8, 'push in']], 'checking on it': [[.8, 'the egg']],
    'he noticed': [[.9, 'close-up'], [3, 'the one who gets it wrong'], [5.2, 'close-up']], 'the tears': [[.3, 'close-up']], 'the tea': [[2.9, 'close-up']], 'the champagne': [[0, 'medium'], [3.8, 'the whole stage']],
    'the grand finale': [[0, 'low angle'], [3.4, 'orbit'], [7.9, 'push in'], [9.7, 'the whole stage'], [14.6, 'crane'], [17.7, 'the case'], [20.4, 'wide'], [23.7, 'close-up']], eats: [[0, 'the floor']], 'the cellos': [[.9, 'the cello']], 'the violins': [[.9, 'the violin']], 'and the triangle': [[1, 'the triangle']],
  };
  const SMALL = new Set(['the tea', 'the tears', 'checking on it', 'the cellos', 'the violins', 'and the triangle']), worth = q => !SMALL.has(q.mv.name) || (sin(q.start * 12.9898) * 43758.5453 % 1 + 1) % 1 < .4;
  let on = false, shot = null, was = null, last = '', done = null, held = 0, smooth = null; const shown = [];
  function where() { const w = K.where(); return w; }
  function take(name, T, sec, glide) {
    const S = SHOTS[name], w = where(); shot = { name, S, at: S.make(w), t0: T, sec, glide: glide ? 1.5 : 0, from: glide ? { ...Stage.cam } : null }; last = name; shown.push(name); if (shown.length > 5) shown.shift(); smooth = null;
  }
  const looks = (name, w) => { const f = SHOTS[name].make(w)(0, 0, w); return f; };
  function pick(room, w) {
    const e = room.loud == null ? .3 : room.loud, now = Stage.cam, size = shot ? shot.S.size : 5; let sum = 0; const L = [];
    for (const n in SHOTS) { const S = SHOTS[n]; if (S.never || n === last || S.can && !S.can(w)) continue; const turn = abs(near(looks(n, w).yaw - now.yaw)), step = max(S.size / size, size / S.size); if (turn < 30 && step < 1.35) continue;
      let v = S.like(e) * (shown.includes(n) ? .25 : 1); if (S.slow && e > .75) v *= .5; if (K.conducting) v *= S.slow ? 1.8 : n === 'footwork' ? .2 : 1; L.push([n, v]); sum += v; }
    let x = random() * sum; for (const [n, v] of L) { x -= v; if (x <= 0) return n; } return last === 'wide' ? 'medium' : 'wide';
  }
  function length(name, room) { const e = room.loud == null ? .25 : room.loud, S = SHOTS[name]; return (S.slow ? 7.5 : lerp(7.5, 3.9, e)) * (K.conducting ? 1.35 : 1) * rnd(.85, 1.15); }
  function tick(T, dt, room) {
    if (!on) return; const c = Stage.cam, w = where(), n = performance.now(); if (!w || !Stage.dancers.pidgey) return;
    if (n - (c.held || -1e9) < 3500) { shot = null; return; }
    if (shot && (T < shot.t0 - .3 || T > shot.t0 + 40)) shot = null;
    const list = Stage.dancers.pidgey.list; let q = null; for (const x of list) if (x.start <= T) q = x; const plan = q && worth(q) && SCRIPT[q.mv.name], u = q ? (T - q.start) / q.beatLen : 0;
    if (plan && u < q.beats) { let i = -1; plan.forEach((p, j) => { if (u >= p[0]) i = j; }); const key = q.mv.name + q.start + '/' + i; if (i >= 0 && done !== key && !(SHOTS[plan[i][1]].can && !SHOTS[plan[i][1]].can(w)) && (!SMALL.has(q.mv.name) || !shot || T - shot.t0 > 2.6)) { done = key; const next = plan[i + 1] ? plan[i + 1][0] : q.beats; take(plan[i][1], T, max(1.2, (next - plan[i][0]) * q.beatLen)); shot.due = max(q.start + next * q.beatLen + .05, T + 2.8); } }
    else if (!shot || shot.due == null && T >= shot.t0 + shot.sec) { if (!shot) { const name = pick(room, w); take(name, T, length(name, room)); } else shot.due = room.playing ? room.downbeat(T) : T; }
    if (shot && shot.due != null && T >= shot.due && !(plan && u < q.beats)) { const name = pick(room, w), calm = (room.loud == null || room.loud < .35) && random() < .45; take(name, T, length(name, room), calm); }
    if (!shot) return; const t = T - shot.t0, k = clamp(t / shot.sec, 0, 1.25), a = shot.at(min(1, k), t, w), h = a.hand || 0;
    if (!smooth) smooth = { x: a.x, y: a.y, z: a.z }; const f = min(1, dt * 5); for (const d of ['x', 'y', 'z']) smooth[d] += (a[d] - smooth[d]) * f;
    const to = { x: smooth.x + h * .008 * sin(T * 1.7), y: max(.16, smooth.y + h * .008 * sin(T * 1.3 + 1)), z: smooth.z, yaw: a.yaw + h * .5 * sin(T * .9), pitch: a.pitch + h * .35 * sin(T * 1.15 + 2), dist: a.dist * fit() };
    if (shot.glide) { const g = ease(t / shot.glide); if (g < 1) { const o = shot.from; to.yaw = o.yaw + near(to.yaw - o.yaw) * g; for (const d of ['x', 'y', 'z', 'pitch', 'dist']) to[d] = lerp(o[d] || 0, to[d], g); } }
    Object.assign(c, to);
  }
  const fit = () => min(1.5, max(1, .95 / (innerWidth / innerHeight || 1)));
  return { tick, SHOTS, SCRIPT, get on() { return on; }, set on(v) { on = v; shot = null; done = null; if (v) Stage.goTo({ dist: Stage.cam.dist }, .001); }, get shot() { return shot && { name: shot.name, cam: shot.S.cam }; }, cut: () => { shot = null; } };
})();
