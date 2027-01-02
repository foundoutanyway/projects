'use strict';
const Stage = (() => {
  const D = Math.PI / 180, { sin, cos, min, max, abs, hypot, PI, round } = Math;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, ease = k => (k = clamp(k, 0, 1), k * k * (3 - 2 * k));
  const wave = (t, per, ph = 0) => sin(2 * PI * (t / per + ph));
  const seeded = i => { const s = sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => hypot(a[0], a[1], a[2]), norm = a => mul(a, 1 / (len(a) || 1));
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const M = (a, b) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(a[r * 3] * b[c] + a[r * 3 + 1] * b[c + 3] + a[r * 3 + 2] * b[c + 6]); return o; };
  const at = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  const RY = d => { const c = cos(d * D), s = sin(d * D); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
  const RX = d => { const c = cos(d * D), s = sin(d * D); return [1, 0, 0, 0, c, -s, 0, s, c]; };
  const RZ = d => { const c = cos(-d * D), s = sin(-d * D); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
  const turn3 = (y, x, z) => M(RY(y), M(RX(x), RZ(z)));
  function flow(keys) {
    const n = keys.length, h = [], d = [], m = [];
    for (let i = 0; i < n - 1; i++) { h[i] = keys[i + 1][0] - keys[i][0]; d[i] = (keys[i + 1][1] - keys[i][1]) / h[i]; }
    for (let i = 0; i < n; i++) m[i] = i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
    return u => {
      if (u <= keys[0][0]) return keys[0][1]; if (u >= keys[n - 1][0]) return keys[n - 1][1];
      let i = 0; while (u > keys[i + 1][0]) i++;
      const s = (u - keys[i][0]) / h[i], s2 = s * s, s3 = s2 * s;
      return (2 * s3 - 3 * s2 + 1) * keys[i][1] + (s3 - 2 * s2 + s) * h[i] * m[i] + (-2 * s3 + 3 * s2) * keys[i + 1][1] + (s3 - s2) * h[i] * m[i + 1];
    };
  }
  const REST = { px: 0, py: -.012, pz: 0, pt: 0, pl: 0, pf: 0, cf: 2, cl: 0, ct: 0, hn: 0, hl: 0, ht: 0, Lo: .17, Lu: -.97, Lf: .08, Lc: .3, Ro: .18, Ru: -.96, Rf: .12, Rc: .35, lx: .13, lz: .02, ll: 0, lt: 12, lh: 0, rx: -.13, rz: -.02, rl: 0, rt: 14, rh: 0, Lx: 0, Rx: 0, Ls: 0, Lq: 0, Lw: 10, Lv: 4, Lr: 0, Rs: 0, Rq: 0, Rw: 12, Rv: 3, Rr: 0, air: 0, spin: 0 };
  const CH = Object.keys(REST), FLIP = new Set(['px', 'pt', 'pl', 'cl', 'ct', 'hl', 'ht', 'spin', 'lx', 'rx']);
  const other = k => ({ L: 'R', R: 'L', l: 'r', r: 'l' })[k[0]] && k.length === 2 && 'oufcxyzlthsqwvr'.includes(k[1]) && !/^(pl|cl|hl)$/.test(k) ? ({ L: 'R', R: 'L', l: 'r', r: 'l' })[k[0]] + k[1] : k;
  const hop = (u, a, b, beatLen) => u <= a || u >= b ? 0 : 9.81 * (b - a) ** 2 * beatLen ** 2 / 8 * (1 - ((u - a) / (b - a) * 2 - 1) ** 2);
  const bounce = (u, depth, per = 1) => -depth * (.5 + .5 * cos(2 * PI * u / per));
  const EASY = norm([1, -.3, .8]), DOWN = norm(sub([.1, -1, -.1], mul(EASY, dot(EASY, [.1, -1, -.1]))));
  function elbow(o, u, f, sg, swing = 0) { const d = norm([o, u, f]), v = cross(EASY, d), c = dot(EASY, d), e = add(add(mul(DOWN, c), cross(v, DOWN)), mul(v, dot(v, DOWN) / max(.05, 1 + c))); const p = norm(sub([e[0] + .7, e[1], e[2]], mul(d, dot(d, [e[0] + .7, e[1], e[2]])))), a = swing * D, q = add(mul(p, cos(a)), mul(cross(d, p), sin(a))); return [sg * q[0], q[1], q[2]]; }
  const moves = { julian: [], vex: [], pidgey: [] };
  function move(who, name, beats, size, energy, cost, keys, more) { const f = {}; for (const k in keys) f[k] = flow(keys[k]); moves[who].push({ name, beats, size, energy, cost, f, more }); }
  const JULIAN = [];
  for (const m of JULIAN) { const k = { ...m.keys }; k.Lc = [[0, m.curl[0]], [1, m.curl[0]]]; k.Rc = [[0, m.curl[1]], [1, m.curl[1]]]; move('julian', m.name, m.beats, m.size, m.energy, m.cost, k); }
  const BODY = {
    julian: {
      shin: .482, thigh: .482, hip: .088, sh: .222, shY: .536, up: .345, fore: .3, neck: .655,
      torso: { h: [-.07, -.03, .033, .075, .117, .159, .201, .243, .286, .328, .37, .433, .497, .528, .56, .592, .623, .655, .687, .74], a: [.13, .172, .174, .168, .157, .144, .139, .135, .137, .148, .161, .172, .177, .176, .172, .165, .143, .088, .0625, .0605], b: [.09, .109, .119, .119, .1126, .105, .105, .109, .1116, .12, .126, .1326, .1316, .123, .11, .096, .075, .066, .063, .06], z: [.0, .006, 0, 0, 0, .006, .004, .002, 0, -.002, -.01, -.017, -.026, -.033, -.039, -.045, -.049, -.038, -.024, -.012] },
      arm: { s: [0, .35, .65, .86, 1, 1.15, 1.35, 1.6, 1.8, 2], a: [.0585, .0595, .0515, .046, .0445, .049, .047, .037, .0295, .0272] },
      leg: { s: [0, .1, .2, .37, .54, .72, .89, 1, 1.15, 1.33, 1.59, 1.76, 1.97], a: [.08, .086, .0875, .082, .0726, .064, .059, .0585, .062, .061, .0565, .055, .052], b: [.1, .104, .103, .099, .0895, .08, .077, .0765, .078, .0745, .066, .063, .063] },
      head: { front: [.100,.102,.102,.102,.104,.110,.113,.110,.111,.106,.111,.112,.114,.116,.122,.132,.135,.122,.119,.118,.119,.118,.136,.136,.137,.136,.132,.128,.125,.127,.136,.139,.141,.126,.127,.128,.130,.132,.135,.136,.140,.141,.134,.134,.134,.133,.134,.144,.144,.143,.140,.136,.135,.132,.130,.128,.131,.130,.130,.132,.139,.140,.130,.126,.127,.127,.125,.124,.122,.124,.125,.145,.141,.131,.121,.122,.123,.122,.123,.121,.117,.114,.113,.110,.108,.115,.118,.115,.108,.104,.104,.106,.106,.106,.106,.107,.106,.102,.101,.098,.097,.096,.095,.095,.096,.096,.098,.100,.102,.100,.102,.105,.106,.110,.112,.111,.111,.116,.122,.128,.136,.145,.153,.150,.148,.146,.144,.143,.142,.140,.140,.139,.138,.138,.138,.137,.138,.138,.138,.139,.140,.140,.142,.143,.144,.146,.148,.142,.132,.123,.116,.108,.105,.102,.102,.102,.102,.101,.100,.097,.095,.094,.095,.093,.093,.090,.088,.089,.090,.089,.090,.089,.090,.090,.096,.101,.100,.100,.100,.100],
        quarter: [.121,.113,.108,.108,.110,.122,.123,.124,.125,.124,.124,.125,.130,.126,.118,.115,.115,.115,.116,.118,.119,.120,.121,.121,.121,.122,.132,.134,.131,.128,.127,.127,.127,.127,.127,.124,.125,.134,.131,.130,.128,.131,.134,.138,.142,.141,.142,.142,.140,.141,.139,.136,.135,.137,.138,.140,.153,.153,.150,.146,.144,.144,.145,.152,.153,.152,.157,.156,.149,.148,.149,.148,.149,.167,.164,.152,.150,.148,.150,.154,.157,.158,.158,.157,.136,.135,.137,.142,.123,.123,.125,.123,.102,.104,.106,.107,.106,.107,.107,.106,.108,.110,.108,.111,.113,.113,.115,.115,.116,.118,.119,.123,.126,.132,.134,.133,.132,.131,.127,.125,.124,.124,.132,.142,.148,.146,.144,.143,.142,.140,.140,.139,.138,.138,.138,.137,.138,.138,.138,.139,.140,.140,.142,.143,.144,.146,.148,.150,.153,.156,.159,.117,.115,.116,.116,.116,.115,.113,.113,.112,.113,.107,.102,.103,.105,.106,.108,.108,.106,.100,.101,.100,.102,.104,.106,.110,.112,.111,.113,.119],
        side: [.104,.104,.106,.106,.124,.124,.125,.124,.125,.124,.124,.127,.135,.126,.123,.122,.121,.120,.119,.121,.122,.123,.122,.124,.137,.136,.135,.134,.133,.130,.130,.130,.127,.127,.125,.125,.138,.137,.131,.127,.128,.135,.138,.140,.130,.132,.132,.134,.136,.139,.142,.145,.146,.147,.148,.150,.143,.143,.146,.148,.161,.162,.160,.159,.159,.158,.165,.167,.167,.165,.163,.162,.162,.163,.164,.181,.180,.164,.164,.162,.160,.160,.164,.174,.158,.153,.149,.144,.125,.125,.130,.132,.138,.142,.143,.142,.136,.135,.134,.136,.140,.139,.141,.141,.141,.142,.147,.153,.156,.156,.155,.154,.149,.144,.137,.133,.130,.128,.130,.133,.141,.145,.150,.150,.148,.146,.144,.143,.142,.140,.140,.139,.138,.138,.138,.137,.138,.138,.138,.139,.140,.140,.142,.143,.144,.146,.148,.150,.141,.118,.113,.113,.115,.116,.114,.113,.112,.111,.110,.103,.099,.100,.101,.103,.105,.103,.099,.097,.098,.098,.101,.102,.102,.104,.106,.112,.114,.115,.115,.108] },
    },
  };
  const KIND = {}; function puppet(who, k) { k.CH = Object.keys(k.rest); k.FLIP = new Set(k.flip); const f = {}; for (const q in k.still) f[q] = flow(k.still[q]); k.STILL = { ...STILL, f }; KIND[who] = k; }
  const dancers = {};
  function perform(who, p) {
    const d = dancers[who]; if (!d) return; const mv = typeof p.move === 'string' ? moves[who].find(m => m.name === p.move) : p.move; if (!mv) return;
    if (d.busy && p.start < d.busy - .05 && !p.own) return false;
    const q = { energy: .6, facing: 0, mirror: false, beats: mv.beats, ...p, mv }; if (mv.facing != null) { q.facing = mv.facing; q.mirror = false; } d.list = d.list.filter(x => x.start < q.start - .01); d.list.push(q); if (d.list.length > 400) d.list.shift();
  }
  const STILL = { name: 'standing', beats: 4, size: 'still', f: { hn: flow([[-.5, 0], [2, 7], [4, 3]]), cf: flow([[-.5, 2], [2, 4]]), px: flow([[-.5, 0], [2, .035]]), pl: flow([[-.5, 0], [2, 2.5]]), rh: flow([[.5, 0], [2, 9]]) } };
  const rest = (from, to, loud) => { for (const w in dancers) { if (KIND[w] && KIND[w].quiet && to && KIND[w].quiet(from, to, loud)) continue; const L = dancers[w].list, q = L[L.length - 1], K = KIND[w]; if (q && q.start < from || K && !q) perform(w, { move: K ? K.STILL : STILL, start: from, beatLen: .5, energy: .5, facing: q ? q.facing : 0, mirror: q ? q.mirror : false });
    if (K && K.pastimes && to) for (let t = from + 2, i = Math.floor(from * 3), last = ''; t + 5 < to && t < from + 900; i++) { const m = moves[w].find(x => x.name === K.pastimes[Math.floor(seeded(i * 7 + 3) * K.pastimes.length)]); if (!m) { t++; continue; } if (m.name === last) continue; last = m.name; const face = m.facing != null ? m.facing : round(seeded(i * 5 + 1) * 4 - 2) * 20; perform(w, { move: m.name, start: t, beatLen: .5, energy: .4, facing: face, mirror: seeded(i * 11) < .5 }); t += m.beats * .56; perform(w, { move: K.STILL, start: t, beatLen: .5, energy: .4, facing: face }); t += 1.6 + 2.5 * seeded(i * 13 + 2); } } };
  let grid = null, count = null;
  function follow(times) {
    grid = times && times.length > 1 ? Float64Array.from(times) : null; if (!grid) return; const g = []; for (let i = 1; i < grid.length; i++) g.push(grid[i] - grid[i - 1]); const mid = [...g].sort((a, b) => a - b)[g.length >> 1]; count = new Float64Array(grid.length);
    for (let i = 1; i < grid.length; i++) { const last = g.slice(max(0, i - 9), i - 1).sort((a, b) => a - b), one = last.length ? last[last.length >> 1] : mid; count[i] = count[i - 1] + (g[i - 1] > 1.6 * one ? round(g[i - 1] / one) : 1); }
  }
  function beatOf(T) {
    const n = grid.length; if (T <= grid[0]) return (T - grid[0]) / (grid[1] - grid[0]); if (T >= grid[n - 1]) return count[n - 1] + (T - grid[n - 1]) / (grid[n - 1] - grid[n - 2]);
    let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (grid[m] <= T) a = m; else b = m; } return count[a] + (count[b] - count[a]) * (T - grid[a]) / (grid[b] - grid[a]);
  }
  function raw(q, T, who) {
    const Z = KIND[who], REST0 = Z ? Z.rest : REST, flips = Z ? Z.FLIP : FLIP, u = grid && !q.free ? beatOf(T) - beatOf(q.start) : (T - q.start) / q.beatLen, o = { ...REST0 }; for (const k in q.mv.f) o[k] = q.mv.f[k](u); if (q.mv.more) q.mv.more(o, u, q.beatLen, q.energy);
    const a = lerp(.92, 1.06, q.energy); for (const k of ['cf', 'cl', 'ct', 'pl', 'hl']) o[k] = lerp(REST0[k], o[k], a);
    if (!q.mirror) return o; const m = {}; for (const k in REST0) m[other(k)] = flips.has(k) ? -o[k] : o[k]; return m;
  }
  const near = (a, b) => b + ((a - b + 540) % 360 + 360) % 360 - 180;
  function poseAt(who, T) {
    const d = dancers[who], L = d.list, Z = KIND[who], REST0 = Z ? Z.rest : REST; let i = L.length - 1; while (i >= 0 && T < L[i].start - .5 * L[i].beatLen) i--;
    let o, face, fl, fr;
    if (i < 0) { o = { ...REST0 }; face = fl = fr = d.face || 0; }
    else {
      const q = L[i], p = L[i - 1], v = (T - q.start) / q.beatLen, now = raw(q, T, who); face = fl = fr = q.facing; o = now;
      if (v < 1) {
        const was = p ? raw(p, T, who) : { ...REST0 }, f0 = near(p ? p.facing : d.face || 0, q.facing); for (const k of ['spin', 'pt', 'lt', 'rt']) was[k] = near(was[k], now[k]);
        const kb = ease((v + .5) / (Z && Z.quick || 1)), first = q.mirror ? 'r' : 'l', k1 = ease((v + .5) / .5), k2 = ease(v / .5); o = {};
        for (const k in REST0) { const foot = /^[lr][xzlth]$/.test(k); o[k] = lerp(was[k], now[k], foot ? (k[0] === first ? k1 : k2) : kb); }
        for (const [s, k] of [[first, k1], [first === 'l' ? 'r' : 'l', k2]]) { const far = hypot(was[s + 'x'] - now[s + 'x'], was[s + 'z'] - now[s + 'z']) + abs(q.facing - f0) / 240; o[s + 'l'] += min(.09, far * .3) * 4 * k * (1 - k); o[s + 'h'] += min(30, far * 90) * 4 * k * (1 - k); }
        face = lerp(f0, q.facing, ease((v + .5) / 1.25)); const a = lerp(f0, q.facing, k1), b = lerp(f0, q.facing, k2); fl = first === 'l' ? a : b; fr = first === 'l' ? b : a;
      }
    }
    if (Z) { Z.idle(o, T); return { o, face, fl, fr }; }
    const br = wave(T, 2.7); o.cf += .9 * br; o.py += .003 * br; o.cl += .9 * wave(T, 4.6, .2); o.hl += 1.6 * wave(T, 4.3, .5); o.hn += 1.2 * wave(T, 3.1, .1); o.ht += 2.5 * wave(T, 5.3);
    o.Lo += .02 * wave(T, 3); o.Lu += .018 * wave(T, 1.9, .3); o.Ro += .02 * wave(T, 2.6, .4); o.Ru += .02 * wave(T, 2.2, .7);
    return { o, face, fl, fr };
  }
  function reach(a, b, l1, l2, pole) {
    let v = sub(b, a), d = len(v); const top = (l1 + l2) * .9985; if (d > top) { b = add(a, mul(v, top / d)); v = sub(b, a); d = top; } d = max(d, abs(l1 - l2) + .02);
    const n = norm(v), x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(max(0, l1 * l1 - x * x)), q = norm(sub(pole, mul(n, dot(pole, n)))); return [add(add(a, mul(n, x)), mul(q, h)), b];
  }
  function skeleton(who, T) {
    if (KIND[who]) return KIND[who].skeleton(t => poseAt(who, t), [dancers[who].at[0], 0, dancers[who].at[1]], T);
    const B = BODY[who], d = dancers[who], { o, face, fl, fr } = poseAt(who, T), late = poseAt(who, T - .11).o, lateH = poseAt(who, T - .035).o, S = {}, home = [d.at[0], 0, d.at[1]];
    const R = RY(face + o.spin), stand = B.shin + B.thigh + .1; S.home = home;
    const O0 = M(R, turn3(o.pt, o.pf, o.pl)), L = (B.shin + B.thigh) * .996, feet = [['l', 1, fl], ['r', -1, fr]].map(([s, sg, ff]) => {
      const yaw = ff + o.spin + sg * o[s + 't'], lift = max(0, o[s + 'l']) + o.air + .188 * sin(max(0, -o[s + 'h']) * D), ball = add(home, add([0, lift, 0], at(RY(ff + o.spin), [o[s + 'x'], 0, o[s + 'z'] + .1]))), Y = RY(yaw);
      return { sg, yaw, ball, heel: o[s + 'h'], ankle: h => { const F = M(Y, RX(h)); return [add(ball, at(F, [0, .081, -.12])), F]; } };
    });
    let hips = add(home, add([0, stand + o.py + o.air, 0], at(R, [o.px, 0, o.pz]))), down = 0;
    for (const f of feet) { const a = add(hips, at(O0, [f.sg * B.hip, -.01, 0])), [an] = f.ankle(max(f.heel, 30)), flat = hypot(a[0] - an[0], a[2] - an[2]); down = max(down, a[1] - an[1] - Math.sqrt(max(.01, L * L - flat * flat))); }
    hips = add(hips, [0, -down, 0]); const O2 = M(O0, turn3(o.ct, o.cf, o.cl));
    const spine = [], N = 30, h0 = -.07, h1 = B.neck; let sp = add(hips, at(O0, [0, h0, 0]));
    for (let i = 0; i <= N; i++) { const h = lerp(h0, h1, i / N), k = ease((h - .06) / .36), O = k <= 0 ? O0 : k >= 1 ? O2 : M(O0, turn3(o.ct * k, o.cf * k, o.cl * k)); if (i) sp = add(sp, at(O, [0, (h1 - h0) / N, 0])); spine.push({ h, p: sp, O }); }
    const nape = spine[N].p; Object.assign(S, { hips, O0, O2, spine, chest: y => add(nape, at(O2, [0, y - h1, 0])) });
    const Oh = M(O2, turn3(o.ht - .5 * late.ct, o.hn - .55 * late.cf, o.hl - .55 * late.cl)), On = M(O2, turn3((o.ht - .5 * late.ct) * .4, (o.hn - .55 * late.cf) * .5, (o.hl - .55 * late.cl) * .5));
    S.neck = S.chest(B.neck); S.On = On; S.skull = add(S.neck, at(On, [0, .085, .006])); S.head = add(S.skull, at(Oh, [0, .0676, .004])); S.Oh = Oh; S.arms = []; S.legs = [];
    const arm = B.up + B.fore;
    for (const [s, sg] of [['L', 1], ['R', -1]]) {
      const g = k => lerp(o[s + k], lateH[s + k], .3), rise = clamp(g('u') * .5 + .45, 0, 1), a = add(S.chest(B.shY), at(O2, [sg * (B.sh - .034 * rise * rise), .07 * rise * rise + o[s + 's'], -.03 + .012 * rise + o[s + 'q'] + .03 * max(0, g('f')) * (1 - rise)]));
      const t = add(a, at(O2, [sg * g('o') * arm, g('u') * arm, g('f') * arm])), pole = at(O2, elbow(g('o'), g('u'), g('f'), sg, o[s + 'x']));
      const [e, w] = reach(a, t, B.up, B.fore, pole); S.arms.push({ sg, a, e, w, c: clamp(o[s + 'c'], 0, 1), pole, bend: lerp(o[s + 'w'], lateH[s + 'w'], .6), tip: o[s + 'v'], roll: o[s + 'r'] });
    }
    for (const f of feet) {
      const a = add(hips, at(O0, [f.sg * B.hip, -.01, 0])), far = h => len(sub(f.ankle(h)[0], a)) - L; let heel = f.heel;
      if (far(heel) > 0) { let lo = heel, hi = max(heel, 30); for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (far(m) > 0) lo = m; else hi = m; } heel = hi; }
      const [an, F] = f.ankle(heel), fwd = norm(add(mul(at(RY(f.yaw), [0, 0, 1]), .75), mul(at(O0, [0, 0, 1]), .6))), [k, g] = reach(a, an, B.thigh, B.shin, fwd); S.legs.push({ sg: f.sg, a, k, f: g, F, fwd, toes: M(RY(f.yaw), RX(heel - clamp(heel, 0, 48) * (1 - .55 * clamp((f.ball[1] - .01) / .06, 0, 1)))) });
    }
    return S;
  }
  const RING = [...Array(18)].map((_, i) => { const a = i / 18 * 2 * PI, c = cos(a), s = sin(a), e = .84; return [Math.sign(c) * abs(c) ** e, Math.sign(s) * abs(s) ** e]; });
  const prof = {}; for (const w in BODY) { const B = BODY[w], f = (t, x, y) => flow(t[x].map((v, i) => [v, t[y][i]])); prof[w] = { ta: f(B.torso, 'h', 'a'), tb: f(B.torso, 'h', 'b'), tz: f(B.torso, 'h', 'z'), arm: f(B.arm, 's', 'a'), la: f(B.leg, 's', 'a'), lb: f(B.leg, 's', 'b') }; }
  function bow(a, m, b, r, n) {
    const o = [], k = [1 - r, 1 + r]; for (let i = 0; i <= n; i++) { const s = 2 * i / n; let p; if (s <= k[0]) p = mix3(a, m, s); else if (s >= k[1]) p = mix3(m, b, s - 1); else { const q = (s - k[0]) / (2 * r), x = mix3(a, m, k[0]), y = mix3(m, b, r); p = mix3(mix3(x, m, q), mix3(m, y, q), q); } o.push({ s, p }); } return o;
  }
  function flesh(who, T) {
    const B = BODY[who], F = prof[who], S = skeleton(who, T), P = []; let tag = '';
    const balls = (...b) => P.push({ tag, balls: b }), chain = b => { for (let i = 0; i < b.length - 1; i++) balls(b[i], b[i + 1]); }, pts = (...p) => P.push({ tag, pts: p.flat() }), rings = r => { for (let i = 0; i < r.length - 1; i++) pts(r[i], r[i + 1]); };
    const ring = (c, O, a, b, z = 0) => RING.map(([x, y]) => add(c, at(O, [x * a, 0, y * b + z]))), { O0, O2 } = S;
    tag = 'body'; rings(S.spine.map(q => ring(q.p, q.O, F.ta(q.h), F.tb(q.h), F.tz(q.h))));
    tag = 'head'; rings([0, .25, .5, .75, 1].map(k => { const h = B.neck + .085 * k; return ring(add(S.neck, at(S.On, [0, .085 * k, .006 * k])), S.On, F.ta(h), F.tb(h), F.tz(h)); })); P.push({ tag, head: S, lag: mul(sub(skeleton(who, T - .085).head, S.head), .3), T, B });
    for (const A of S.arms) {
      tag = A.sg > 0 ? 'armL' : 'armR'; const { a, e, w, sg } = A, L = bow(a, e, w, .16, 26); chain(L.map(q => [q.p, F.arm(q.s)]));
      const web = mix3(a, e, .34); balls([S.chest(.42).map((v, i) => v + at(O2, [sg * .125, 0, -.016])[i]), .035], [web, .04], [add(a, at(O2, [-sg * .05, -.01, 0])), .05]); balls([add(S.chest(.612), at(O2, [sg * .075, 0, -.045])), .042], [a, .05]);
      hand(A, balls, chain, pts);
    }
    for (const G of S.legs) {
      tag = G.sg > 0 ? 'legL' : 'legR'; const { a, k, f, fwd } = G, side = norm(cross(add(norm(sub(k, a)), mul(norm(sub(f, k)), .6)), fwd)), L = bow(a, k, f, .2, 28);
      const R = L.map((q, i) => { const t = norm(sub(L[min(28, i + 1)].p, L[max(0, i - 1)].p)), sd = norm(sub(side, mul(t, dot(side, t)))), up = cross(sd, t); return RING.map(([x, y]) => add(q.p, add(mul(sd, x * F.la(q.s)), mul(up, y * F.lb(q.s))))); }); rings(R);
      const g = (x, y, z) => add(f, at(G.F, [x, y, z])), pair = (x, y, z) => [g(-x, y, z), g(x, y, z)];
      pts([...pair(.033, -.081, -.066), ...pair(.036, -.05, -.072), ...pair(.045, .015, -.055), ...pair(.03, .02, -.064), ...pair(.045, .02, .05), ...pair(.03, .018, .07), ...pair(.05, -.081, .1), ...pair(.03, -.02, .1)]);
      pts([...pair(.03, .002, .09), ...pair(.048, -.05, .09), ...pair(.05, -.081, .08), ...pair(.051, -.081, .13), ...pair(.048, -.05, .13), ...pair(.034, -.022, .15), ...pair(.03, -.03, .188), ...pair(.036, -.06, .196), ...pair(.034, -.081, .19), ...pair(.016, -.078, .212), ...pair(.014, -.05, .212)]);
    }
    return { S, P };
  }
  const T3 = m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]], cols = (x, y, z) => [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
  const limb = (a, b, pole) => { const y = norm(sub(a, b)), z = norm(sub(pole, mul(y, dot(pole, y)))); return cols(cross(y, z), y, z); };
  const halfway = (A, B) => { const m = A.map((v, i) => v + B[i]), y = norm([m[1], m[4], m[7]]), z0 = [m[2], m[5], m[8]], z = norm(sub(z0, mul(y, dot(z0, y)))); return cols(cross(y, z), y, z); };
  const about = (v, n, deg) => { const c = cos(deg * D), s = sin(deg * D); return add(add(mul(v, c), mul(cross(n, v), s)), mul(n, dot(n, v) * (1 - c))); };
  function palm(n, K, sg, bend, tip) { const P = mul(cross(n, K), sg), b = bend * D, t = tip * D, n1 = norm(add(add(mul(n, cos(b) * cos(t)), mul(P, sin(b))), mul(K, sin(t)))), K1 = norm(sub(K, mul(n1, dot(K, n1)))); return { n: n1, K: K1, P: mul(cross(n1, K1), sg) }; }
  function bones(S, R, bind) {
    const B = [], put = (O, p) => B.push({ O, p }), I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    for (const h of R.spine) { if (bind) { put(I, [0, R.hip + h, 0]); continue; } const x = clamp((h - S.spine[0].h) / (S.spine[1].h - S.spine[0].h), 0, S.spine.length - 1.001), i = Math.floor(x); put(S.spine[i].O, mix3(S.spine[i].p, S.spine[i + 1].p, x - i)); }
    put(bind ? I : S.On, S.neck); put(bind ? I : S.Oh, S.skull);
    for (const A of S.arms) {
      const u = limb(A.a, A.e, A.pole), n = norm(sub(A.w, A.e)), K0 = mul(norm(sub(A.pole, mul(n, dot(A.pole, n)))), -1), K = about(K0, n, A.roll * A.sg), f = limb(A.e, A.w, mul(about(K0, n, A.roll * A.sg * .5), -1)), f0 = limb(A.e, A.w, A.pole);
      const U0 = R.armBind && R.armBind[A.sg > 0 ? 0 : 1]; put(bind || !U0 ? u : halfway(M(S.O2, U0), u), A.a); put(u, A.a); put(halfway(u, f0), A.e); put(f, A.e); const h = palm(n, K, A.sg, A.bend, A.tip); put(cols(h.n, h.K, h.P), A.w);
      const c1 = A.c * 82 - 8, c2 = A.c * 95 - 6, turn = (g, d) => ({ n: add(mul(g.n, cos(d * D)), mul(g.P, sin(d * D))), K: g.K, P: add(mul(g.P, cos(d * D)), mul(g.n, -sin(d * D))) }), a = bind ? h : turn(h, c1), b = bind ? a : turn(a, c2), k1 = add(A.w, mul(h.n, R.knuck)); put(cols(a.n, a.K, a.P), k1); put(cols(b.n, b.K, b.P), add(k1, mul(a.n, .034)));
    }
    for (const G of S.legs) { const t = limb(G.a, G.k, G.fwd), q = limb(G.k, G.f, G.fwd); put(t, G.a); put(halfway(t, q), G.k); put(q, G.k); put(bind ? I : G.F, G.f); put(bind ? I : G.toes, add(G.f, at(bind ? I : G.F, [0, -.062, .088]))); }
    return B;
  }
  const skins = {}; let gl = null, glc = null, prog = null, U = {};
  const VS = `attribute vec3 aP,aN,aQ,aO;uniform float uQ;attribute float aL;attribute vec4 aC;varying vec4 vC;attribute vec4 aI,aW;uniform vec4 uB[BONES3];uniform vec3 uE,uR,uU,uF,uG;uniform vec4 uS;uniform float uM;varying vec3 vN,vP;
    void row(float i,float w,inout vec4 a,inout vec4 b,inout vec4 c){int k=int(i+.5)*3;a+=uB[k]*w;b+=uB[k+1]*w;c+=uB[k+2]*w;}
    void main(){vC=aC;vec4 a=vec4(0.),b=vec4(0.),c=vec4(0.);row(aI.x,aW.x,a,b,c);row(aI.y,aW.y,a,b,c);row(aI.z,aW.z,a,b,c);row(aI.w,aW.w,a,b,c);vec4 p=vec4(mix(aP,aQ,uQ)*2.0479375,1.);vec3 nn=mix(aN,aO,uQ);vec3 q=vec3(dot(a,p),dot(b,p),dot(c,p))+uG*aL;vN=vec3(dot(a.xyz,nn),dot(b.xyz,nn),dot(c.xyz,nn));vP=q;if(uM>.5)q.y=-q.y;
    vec3 v=q-uE;float z=dot(v,uF);gl_Position=vec4(dot(v,uR)*uS.x,dot(v,uU)*uS.y,z*uS.z+uS.w,z);}`;
  const FS = `precision highp float;varying vec3 vN,vP;varying vec4 vC;uniform vec3 uE,uR,uU,uF;uniform float uM,uK,uDk,uL;uniform vec4 uD;
    void main(){if(uM>.5){if(vP.y<0.)discard;float a=.42*exp(-vP.y*1.5);gl_FragColor=vec4(mix(vec3(.02,.027,.036),vC.rgb*uK,vC.a*.8)*a,a);return;}
    vec3 n=normalize(vN),v=normalize(uE-vP);float e=1.-abs(dot(n,v)),f=e*e*e;float a=smoothstep(-.1,.9,dot(n,normalize(-uR*.9+uU*.45+uF*.35))),b=smoothstep(.0,.95,dot(n,normalize(uR*.95+uU*.3+uF*.4)));
    vec3 c=vec3(.021,.028,.037)+vec3(.62,.74,.86)*f*(a*.62+b*.44)*uK+vec3(.05,.062,.075)*smoothstep(.2,1.,dot(n,normalize(-uR*.6+uU*.8)))*.45;if(uDk>0.){vec3 d=normalize(vP-uD.xyz);float P=3.14159265,la=asin(clamp(d.y,-1.,1.)),r=floor((la/P+.5)*11.);la=((r+.5)/11.-.5)*P;float cs=floor(max(3.,22.*cos(la))),b=floor((atan(d.x,d.z)+uD.w)/(2.*P)*cs),lo=(b+.5)/cs*2.*P-uD.w;vec3 t=vec3(sin(lo)*cos(la),sin(la),cos(lo)*cos(la));float h=fract((mod(b,cs)*7.+r*3.)/5.);vec3 k=h<.3?vec3(1.,.3,.85):h<.7?vec3(.3,.8,1.):vec3(1.,.9,.7);c+=k*smoothstep(.9978,.9991,dot(d,t))*max(0.,dot(n,-d))*.55*uDk;}
     c=mix(c,vC.rgb*(.25+.95*uK)*(uL>.01?uL*(.45+.55*abs(dot(n,v)))+.5*max(a,b)+.4*f:mix(.3+1.5*max(a,b)+1.2*f,1.,step(vC.r*.6,vC.b))),vC.a);gl_FragColor=vec4(c,1.);}`;
  function start() {
    if (gl !== null) return gl; if (/[?&]flat\b/.test(location.search)) return gl = false;
    glc = document.createElement('canvas'); const o = { alpha: true, antialias: true, premultipliedAlpha: true }; gl = glc.getContext('webgl2', o) || glc.getContext('webgl', o) || false; if (!gl) return gl; if (!(window.WebGL2RenderingContext && gl instanceof window.WebGL2RenderingContext)) gl.getExtension('OES_element_index_uint');
    const sh = (t, src) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; }; prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS.replace('BONES3', '99'))); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
    for (const n of ['uB', 'uE', 'uR', 'uU', 'uF', 'uG', 'uS', 'uM', 'uK', 'uD', 'uDk', 'uQ', 'uL']) U[n] = gl.getUniformLocation(prog, n); return gl;
  }
  async function dress(who, base = '') {
    if (!start()) return false; const [R, buf] = await Promise.all([fetch(base + who + '-body.json').then(r => r.json()), fetch(base + who + '.bin').then(r => r.arrayBuffer())]), n = R.points, A = (t, d) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
    let o = 0; const cut = size => { const a = new Uint8Array(buf, o, size); o += size; return A(gl.ARRAY_BUFFER, a); }, K = { R, P: cut(n * 6), N: cut(n * 3), L: cut(n), I: cut(n * 4), W: cut(n * 4) }; o += (4 - o % 4) % 4; K.F = A(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(buf, o, R.tris * 12));
    const side = sg => v => [v[0] * sg, v[1], v[2]], S = { neck: R.neck, skull: R.skull, arms: [1, -1].map(sg => { const m = side(sg); return { sg, a: m(R.sh), e: m(R.el), w: m(R.wr), pole: mul(m(R.thumb), -1), c: 0, bend: 0, tip: 0, roll: 0 }; }), legs: [1, -1].map(sg => { const m = side(sg); return { sg, a: m(R.hj), k: m(R.kn), f: m(R.an), fwd: [0, 0, 1] }; }) };
    R.armBind = S.arms.map(A => limb(A.a, A.e, A.pole)); K.bind = bones(S, R, true); if (K.bind.length > 33) throw Error('more bones than the shader has room for'); skins[who] = K; return true;
  }
  function paint(ctx, w, h, c, cast, T) {
    const W = ctx.canvas.width, H = ctx.canvas.height; if (glc.width !== W || glc.height !== H) { glc.width = W; glc.height = H; } gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(prog);
    const see = eye(c, w, h); gl.uniform3fv(U.uE, see.pos); gl.uniform3fv(U.uR, see.r); gl.uniform3fv(U.uU, see.u); gl.uniform3fv(U.uF, see.f); gl.uniform4f(U.uS, 2 * see.F / w, 2 * see.F / h, 40.05 / 39.95, -2 * 40 * .05 / 39.95); gl.uniform1f(U.uK, .8 + .35 * glow(T));
    { const l = gl.getAttribLocation(prog, 'aC'); gl.disableVertexAttribArray(l); gl.vertexAttrib4f(l, 0, 0, 0, 0); } gl.uniform1f(U.uDk, 0); gl.uniform1f(U.uQ, 0); gl.uniform1f(U.uL, 0);
    for (const mirror of [1, 0]) {
      gl.uniform1f(U.uM, mirror); for (const { n: who, S, lag } of cast) {
        if (KIND[who]) { own(KIND[who], S, mirror); continue; }
        const K = skins[who], X = bones(S, K.R, false), m = new Float32Array(99 * 4); X.forEach((b, i) => { const O = M(b.O, T3(K.bind[i].O)), t = sub(b.p, at(O, K.bind[i].p)); for (let r = 0; r < 3; r++) m.set([O[r * 3], O[r * 3 + 1], O[r * 3 + 2], t[r]], i * 12 + r * 4); }); gl.uniform4fv(U.uB, m); gl.uniform3fv(U.uG, lag);
        const bindA = (name, b, size, type, nrm) => { const l = gl.getAttribLocation(prog, name); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, type, nrm, 0, 0); }; bindA('aP', K.P, 3, gl.SHORT, true); bindA('aN', K.N, 3, gl.BYTE, true); bindA('aL', K.L, 1, gl.BYTE, true); bindA('aI', K.I, 4, gl.UNSIGNED_BYTE, false); bindA('aW', K.W, 4, gl.UNSIGNED_BYTE, true);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, K.F); gl.depthFunc(gl.LEQUAL); if (mirror) { gl.colorMask(false, false, false, false); gl.drawElements(gl.TRIANGLES, K.R.tris * 3, gl.UNSIGNED_INT, 0); gl.colorMask(true, true, true, true); gl.depthFunc(gl.EQUAL); } gl.drawElements(gl.TRIANGLES, K.R.tris * 3, gl.UNSIGNED_INT, 0);
      }
      if (mirror) gl.clear(gl.DEPTH_BUFFER_BIT);
    }
    ctx.drawImage(glc, 0, 0, w, h);
  }
  const SAME = new Float32Array(99 * 4); SAME.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
  function own(K, S, mirror) {
    if (!K.buf) K.buf = { P: gl.createBuffer(), N: gl.createBuffer(), I: gl.createBuffer(), C: gl.createBuffer() }; const put = (b, size, name) => { const l = gl.getAttribLocation(prog, name); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); }, flat = (name, ...v) => { const l = gl.getAttribLocation(prog, name); gl.disableVertexAttribArray(l); gl.vertexAttrib4f(l, ...v); };
    if (K.drawn !== S) { const q = K.build(S); K.drawn = S; for (const c of ['P', 'N']) { gl.bindBuffer(gl.ARRAY_BUFFER, K.buf[c]); if (!K.count) gl.bufferData(gl.ARRAY_BUFFER, q[c], gl.DYNAMIC_DRAW); else for (const [f, m] of q.spans) gl.bufferSubData(gl.ARRAY_BUFFER, f * 12, q[c].subarray(f * 3, (f + m) * 3)); } if (!K.count) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, K.buf.I); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, q.I, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, K.buf.C); gl.bufferData(gl.ARRAY_BUFFER, q.C, gl.STATIC_DRAW); K.count = q.I.length; } K.runs = q.runs; if (q.live) { gl.bindBuffer(gl.ARRAY_BUFFER, K.buf.C); gl.bufferSubData(gl.ARRAY_BUFFER, q.live[0] * 16, q.C.subarray(q.live[0] * 4, (q.live[0] + q.live[1]) * 4)); } K.dots = q.dots; const more5 = K.extra ? K.extra(S) : []; K.also = more5.filter(e => !e.solid); K.solids = more5.filter(e => e.solid); for (const e of K.also) if (e.P) { K.buf2 = K.buf2 || { P: gl.createBuffer(), N: gl.createBuffer() }; for (const c of ['P', 'N']) { gl.bindBuffer(gl.ARRAY_BUFFER, K.buf2[c]); if (!K.buf2['had' + c]) { gl.bufferData(gl.ARRAY_BUFFER, e[c], gl.DYNAMIC_DRAW); K.buf2['had' + c] = true; } else for (const [f, m] of e.spans) gl.bufferSubData(gl.ARRAY_BUFFER, f * 12, e[c].subarray(f * 3, (f + m) * 3)); } } }
    gl.uniform1f(U.uDk, K.dots ? K.dots[4] : 0); if (K.dots) gl.uniform4f(U.uD, K.dots[0], K.dots[1], K.dots[2], K.dots[3]);
    gl.uniform1f(U.uL, K.lit || 0); gl.uniform4fv(U.uB, SAME); gl.uniform3fv(U.uG, [0, 0, 0]); put(K.buf.P, 3, 'aP'); put(K.buf.N, 3, 'aN'); put(K.buf.C, 4, 'aC'); flat('aL', 0, 0, 0, 0); flat('aI', 0, 0, 0, 0); flat('aW', 1, 0, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, K.buf.I); gl.depthFunc(gl.LEQUAL); const go = () => { for (const [a, n] of K.runs) gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, a * 4); };
    if (mirror) { gl.colorMask(false, false, false, false); go(); gl.colorMask(true, true, true, true); gl.depthFunc(gl.EQUAL); } go();
    for (const e of K.also) {
      const m = new Float32Array(SAME), b = e.P ? K.buf2 : K.buf; m.set(e.m); gl.uniform4fv(U.uB, m); put(b.P, 3, 'aP'); put(b.N, 3, 'aN'); gl.depthFunc(gl.LEQUAL); const some = L => { for (const [a, n] of L) gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, a * 4); }, both = () => { if (e.yellow) flat('aC', 1, .78, .2, .62); else put(K.buf.C, 4, 'aC'); some(e.runs); flat('aC', 0, 0, 0, 0); some(e.tie); if (e.gear.length) { put(K.buf.C, 4, 'aC'); some(e.gear); } };
      if (mirror) { gl.colorMask(false, false, false, false); both(); gl.colorMask(true, true, true, true); gl.depthFunc(gl.EQUAL); } both(); }
    for (const e of K.solids) {
      const s = e.solid, mk = (t, d) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; }; if (!s.gl) s.gl = { I: mk(gl.ELEMENT_ARRAY_BUFFER, s.I), C: mk(gl.ARRAY_BUFFER, s.C) }; for (const q of [e.A, e.B]) if (!q.gl) { q.gl = { P: mk(gl.ARRAY_BUFFER, q.P), N: mk(gl.ARRAY_BUFFER, q.N) }; q.P = q.N = null; }
      const m = new Float32Array(SAME); m.set(e.m); gl.uniform4fv(U.uB, m); gl.uniform1f(U.uQ, e.mix); put(e.A.gl.P, 3, 'aP'); put(e.A.gl.N, 3, 'aN'); put(e.B.gl.P, 3, 'aQ'); put(e.B.gl.N, 3, 'aO'); put(s.gl.C, 4, 'aC'); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, s.gl.I); gl.depthFunc(gl.LEQUAL); const go5 = () => gl.drawElements(gl.TRIANGLES, s.I.length, gl.UNSIGNED_INT, 0);
      if (mirror) { gl.colorMask(false, false, false, false); go5(); gl.colorMask(true, true, true, true); gl.depthFunc(gl.EQUAL); } go5(); }
    gl.uniform1f(U.uL, 0); gl.uniform1f(U.uQ, 0); flat('aQ', 0, 0, 0, 0); flat('aO', 0, 0, 0, 0);
    gl.uniform4fv(U.uB, SAME); gl.disableVertexAttribArray(gl.getAttribLocation(prog, 'aC')); gl.vertexAttrib4f(gl.getAttribLocation(prog, 'aC'), 0, 0, 0, 0); gl.uniform1f(U.uDk, 0);
  }
  function flat(ctx, see, { P, I, C, parts }, turned) {
    const n = P.length / 3, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), { pos, r, u, f, F, cx, cy } = see, k = 2.0479375; for (let i = 0; i < n; i++) { const a = P[i * 3] * k - pos[0], b = P[i * 3 + 1] * k - pos[1], d = P[i * 3 + 2] * k - pos[2], z = Z[i] = max(.05, a * f[0] + b * f[1] + d * f[2]); X[i] = cx + (a * r[0] + b * r[1] + d * r[2]) * F / z; Y[i] = cy - (a * u[0] + b * u[1] + d * u[2]) * F / z; }
    const L = parts.map(p => { let z = 0, m = 0, t = [0, 0, 0, 0]; for (let i = p.at; i < p.at + p.rows * p.cols; i += 3) { z += Z[i]; m++; for (let c = 0; c < 4; c++) t[c] += C[i * 4 + c]; } return { p, z: z / m + (p.name === 'ball' ? -.3 : p.kit === 'decks' && !t[3] ? .7 : p.kit === 'dj' || p.kit === 'shades' || p.kit === 'specs' ? -.06 : 0), t: t.map(v => v / m) }; }).sort((a, b) => b.z - a.z), rgb = (t, a) => { const v = [0, 1, 2].map(i => round(255 * min(1, lerp([.024, .031, .043][i], t[i], a)))); return `rgb(${v})`; };
    const way = turned ? -1 : 1, side = (a, b, c) => way * ((X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a])), tri = (a, b, c) => { ctx.moveTo(X[a], Y[a]); ctx.lineTo(X[b], Y[b]); ctx.lineTo(X[c], Y[c]); };
    for (const { p, t } of L) { const end = p.from + p.many; if (p.name === 'ball') { for (let i = p.from; i < end; i += 6) { const a = I[i], b = I[i + 1], c = I[i + 2], d = I[i + 5]; if (side(a, b, c) > 0) continue; ctx.fillStyle = rgb([C[a * 4], C[a * 4 + 1], C[a * 4 + 2]], 1); ctx.beginPath(); ctx.moveTo(X[a], Y[a]); ctx.lineTo(X[b], Y[b]); ctx.lineTo(X[c], Y[c]); ctx.lineTo(X[d], Y[d]); ctx.fill(); } continue; }
      ctx.beginPath(); for (let i = p.from; i < end; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2]; if (side(a, b, c) < 0) tri(a, b, c); } ctx.fillStyle = ctx.strokeStyle = rgb(t, min(1, t[3] * 1.15)); ctx.fill(); ctx.lineWidth = .6; if (p.many < 2400) ctx.stroke(); }
  }
  function face(part, see) {
    const S = part.head, O = S.Oh, v = sub(see.pos, S.head), x = O[0] * v[0] + O[3] * v[1] + O[6] * v[2], z = O[2] * v[0] + O[5] * v[1] + O[8] * v[2], az = Math.atan2(x, z) / D, m = az < 0, a = abs(az) > 90 ? 180 - abs(az) : abs(az), H = part.B.head;
    const c = see(S.head), t = see(add(S.head, at(O, [0, .1, 0]))), ul = hypot(t[0] - c[0], t[1] - c[1]) || 1, U = [(t[0] - c[0]) / ul, (t[1] - c[1]) / ul], fl = see.flip ? -1 : 1, R = [-U[1] * fl, U[0] * fl], g = see(add(S.head, part.lag)), G = [clamp(g[0] - c[0], -.045 * c[3], .045 * c[3]), clamp(g[1] - c[1], -.045 * c[3], .045 * c[3])], n = 180, o = [], k = a / 45, tall = lerp(.93, 1, min(1, ul / (.1 * c[3])));
    for (let i = 0; i < n; i++) {
      const f = H.front[m ? (n / 2 - i + n) % n : i], r = k < 1 ? lerp(f, H.quarter[i], k) : lerp(H.quarter[i], H.side[i], k - 1), q = i / n * 2 * PI, X = cos(q) * r * (m ? -1 : 1), Y = sin(q) * r * tall, loose = ease((Y + .035) / .11) * clamp((r - .085) / .03, .25, 1) * (.8 + .2 * sin(i * .31));
      o.push([c[0] + (R[0] * X + U[0] * Y) * c[3] + G[0] * loose, c[1] + (R[1] * X + U[1] * Y) * c[3] + G[1] * loose]);
    }
    return o;
  }
  function hand(A, balls, chain, pts) {
    const n = norm(sub(A.w, A.e)), side = norm(cross(n, norm(sub(A.pole, mul(n, dot(A.pole, n)))))), pal = norm(cross(side, n)), c = A.c, sg = A.sg, h = (x, y, z) => add(A.w, add(mul(n, x), add(mul(side, y), mul(pal, z * sg))));
    pts([h(-.005, -.022, .012), h(-.005, .022, .012), h(-.005, -.022, -.012), h(-.005, .022, -.012), h(.088, -.04, .012), h(.092, .038, .012), h(.088, -.04, -.012), h(.092, .038, -.012)]);
    for (let i = 0; i < 4; i++) { const y = -.033 + i * .022, sp = (i - 1.5) * .13 * (1 - c), l = [.066, .078, .073, .056][i], b = c * 1.45, x1 = .09 + l * .55 * cos(b), z1 = l * .55 * sin(b), x2 = x1 + l * .6 * cos(b * 2.1), z2 = z1 + l * .6 * sin(b * 2.1); chain([[h(.09, y, 0), .0105], [h(x1, y + sp * l * .55, z1), .0098], [h(x2, y + sp * l * 1.15, z2), .0082]]); }
    chain([[h(.022, -.03, .004), .0135], [h(.055, lerp(-.072, -.046, c), .012), .0115], [h(lerp(.095, .085, c), lerp(-.093, -.03, c), lerp(.012, .034, c)), .009]]);
  }
  const cam = { yaw: 12, pitch: 5, dist: 5.6, y: .98, x: 0 };
  function eye(c, w, h) {
    const a = c.yaw * D, b = c.pitch * D, T = [c.x || 0, c.y, c.z || 0], f = [-sin(a) * cos(b), -sin(b), -cos(a) * cos(b)], pos = sub(T, mul(f, c.dist)), r = [cos(a), 0, -sin(a)], u = cross(r, f), F = h * 1.72 * min(1, w / h / .8);
    const see = p => { const v = sub(p, pos), z = max(.05, dot(v, f)); return [w / 2 + dot(v, r) * F / z, h * .5 - dot(v, u) * F / z, z, F / z]; }; Object.assign(see, { pos, r, u, f, F, cx: w / 2, cy: h * .5 }); return see;
  }
  const OCT = [...Array(18)].map((_, i) => [cos(i / 18 * 2 * PI), sin(i / 18 * 2 * PI)]);
  function hull(p) {
    p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const o = [], x = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    for (const q of p) { while (o.length > 1 && x(o[o.length - 2], o[o.length - 1], q) <= 0) o.pop(); o.push(q); } const n = o.length + 1;
    for (let i = p.length - 2; i >= 0; i--) { while (o.length >= n && x(o[o.length - 2], o[o.length - 1], p[i]) <= 0) o.pop(); o.push(p[i]); } o.pop(); return o;
  }
  function trace(path, part, see) {
    if (part.head) { const o = face(part, see), n = o.length; let turn = 0; for (let i = 0; i < n; i++) { const b = o[(i + 1) % n]; turn += o[i][0] * b[1] - b[0] * o[i][1]; } if (turn < 0) o.reverse(); path.moveTo((o[n - 1][0] + o[0][0]) / 2, (o[n - 1][1] + o[0][1]) / 2); for (let i = 0; i < n; i++) { const b = o[(i + 1) % n]; path.quadraticCurveTo(o[i][0], o[i][1], (o[i][0] + b[0]) / 2, (o[i][1] + b[1]) / 2); } path.closePath(); return; }
    const q = []; if (part.pts) for (const p of part.pts) q.push(see(p)); else for (const [c, r] of part.balls) { const s = see(c), k = r * s[3]; for (const [x, y] of OCT) q.push([s[0] + x * k, s[1] + y * k]); }
    const g = hull(q); path.moveTo(g[0][0], g[0][1]); for (let i = 1; i < g.length; i++) path.lineTo(g[i][0], g[i][1]); path.closePath();
  }
  let beats = []; const pulse = (t, strength) => { beats.push([t, strength]); if (beats.length > 64) beats.shift(); };
  const glow = T => { let g = 0; for (const [t, s] of beats) { const d = T - t; if (d > -.12 && d < 1.2) g = max(g, s * (d < 0 ? ease(1 + d / .12) : Math.exp(-d * 3.2))); } return g; };
  function room(ctx, w, h, see, c, T) {
    const g = glow(T), mid = see([0, 1.05, 0]), foot = see([0, 0, 0]), far = h * .5 - h * 1.72 * min(1, w / h / .8) * Math.tan(-c.pitch * D) * -1, edge = lerp(foot[1], far, .62);
    ctx.fillStyle = '#05070a'; ctx.fillRect(0, 0, w, h);
    const R = max(h * .74, mid[3] * 1.55), b = ctx.createRadialGradient(mid[0], mid[1] - h * .03, 0, mid[0], mid[1], R), A = .8 + .16 * g;
    for (const [k, r, gg, bb, a] of [[0, 226, 233, 240, 1], [.3, 176, 191, 206, 1], [.58, 84, 101, 120, 1], [.82, 26, 34, 44, 1], [1, 5, 7, 10, 1]]) b.addColorStop(k, `rgba(${round(r * A)},${round(gg * A)},${round(bb * A)},${a})`);
    ctx.fillStyle = b; ctx.fillRect(0, 0, w, h);
    const fl = ctx.createLinearGradient(0, edge - h * .05, 0, h); fl.addColorStop(0, 'rgba(12,16,22,0)'); fl.addColorStop(.12, 'rgba(12,16,22,.42)'); fl.addColorStop(1, 'rgba(8,11,15,.86)'); ctx.fillStyle = fl; ctx.fillRect(0, edge - h * .05, w, h);
    const pr = foot[3] * 2.5, sq = max(.05, (see([0, 0, .5])[1] - see([0, 0, -.5])[1]) / foot[3]); ctx.save(); ctx.translate(foot[0], foot[1]); ctx.scale(1, abs(sin(c.pitch * D)) * 1.15 + .035 + sq * 0); const p = ctx.createRadialGradient(0, 0, 0, 0, 0, pr); p.addColorStop(0, `rgba(214,224,234,${.66 + .2 * g})`); p.addColorStop(.45, `rgba(150,168,186,${.34 + .12 * g})`); p.addColorStop(1, 'rgba(90,108,126,0)'); ctx.fillStyle = p; ctx.beginPath(); ctx.arc(0, 0, pr, 0, 7); ctx.fill(); ctx.restore();
  }
  function circle(ctx, see, r, T, h) {
    const g = glow(T), q = [...Array(97)].map((_, i) => see([r * cos(i / 96 * 2 * PI), .003, r * sin(i / 96 * 2 * PI)]));
    for (const [wd, a] of [[.1, .05], [.045, .12], [.014, .8]]) { ctx.strokeStyle = `rgba(240,247,255,${a * (.78 + .3 * g)})`; for (let i = 0; i < 96; i++) { if (q[i][2] < .25 || q[i + 1][2] < .25) continue; ctx.lineWidth = max(.6, wd * q[i][3]); ctx.beginPath(); ctx.moveTo(q[i][0], q[i][1]); ctx.lineTo(q[i + 1][0], q[i + 1][1]); ctx.stroke(); } }
  }
  function draw(ctx, w, h, T, c = cam) {
    if (c === cam) travel(); const see = eye(c, w, h), names = Object.keys(dancers), cast = names.map(n => { if (KIND[n]) return { n, S: skeleton(n, T), lag: [0, 0, 0] }; if (!skins[n]) return { n, ...flesh(n, T) }; const S = skeleton(n, T), g = mul(sub(skeleton(n, T - .085).head, S.head), .3), k = len(g); return { n, S, lag: mul(g, min(1, .04 / (k || 1))) }; }); room(ctx, w, h, see, c, T); for (const { n, S } of cast) if (KIND[n] && KIND[n].backdrop) KIND[n].backdrop(ctx, see, S, glow(T), w, h, c); for (const f of layers.behind) f(ctx, see, T, w, h, c);
    cast.sort((a, b) => see(b.S.hips)[2] - see(a.S.hips)[2]); circle(ctx, see, names.length > 1 ? 2.6 : KIND[names[0]] && KIND[names[0]].ring || 1.9, T, h);
    for (const { S, P } of cast) {
      for (const G of S.legs) { const f = at(G.F, [0, -.082, .05]), p = add(G.f, f), hi = max(0, p[1]), s = see([p[0], 0, p[2]]), r = s[3] * .2 / (1 + hi * 1.6), a = .5 / (1 + hi * 7); ctx.save(); ctx.translate(s[0], s[1]); ctx.scale(1, abs(sin(c.pitch * D)) + .06); const q = ctx.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, `rgba(4,6,9,${a})`); q.addColorStop(1, 'rgba(4,6,9,0)'); ctx.fillStyle = q; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.restore(); }
      if (!P) continue; const m = new Path2D(), low = p => see([p[0], -p[1], p[2]]); low.pos = see.pos; low.flip = true; for (const part of P) trace(m, part, low); const y = see(S.home)[1], f = ctx.createLinearGradient(0, y, 0, y + see(S.home)[3] * 1.15); f.addColorStop(0, 'rgba(5,7,10,.4)'); f.addColorStop(1, 'rgba(5,7,10,0)'); ctx.fillStyle = f; ctx.fill(m);
    }
    if (left === 'glasses') glasses(ctx, w, h, see, c); if (left === 'note') note(ctx, w, h, see);
    const worn = cast.filter(x => !x.P); if (worn.length && start()) paint(ctx, w, h, c, worn, T); else for (const { n, S } of worn) if (KIND[n]) { const K = KIND[n], q = K.build(S); for (const e of K.extra ? K.extra(S) : []) { const a = e.solid ? e.A.P : e.P || q.P, k = 2.0479375, m = e.m, o = e.solid ? e.solid.room = e.solid.room || new Float32Array(a.length) : K.small = K.small || new Float32Array(a.length); for (let i = 0; i < a.length; i += 3) for (let r = 0; r < 3; r++) o[i + r] = m[r * 4] * a[i] + m[r * 4 + 1] * a[i + 1] + m[r * 4 + 2] * a[i + 2] + m[r * 4 + 3] / k; if (e.solid) { flat(ctx, see, { P: o, I: e.solid.I, C: e.solid.C, parts: e.solid.plain }); continue; } if (e.yellow && !K.gold) { K.gold = new Float32Array(q.C); for (const s of e.skin) for (let i = s.at; i < s.at + s.rows * s.cols; i++) K.gold.set([1, .78, .2, .8], i * 4); } flat(ctx, see, { P: o, I: q.I, C: e.yellow ? K.gold : q.C, parts: e.parts }, e.flip < 0); } flat(ctx, see, q); } for (const { n, S } of worn) if (KIND[n] && KIND[n].shine) KIND[n].shine(ctx, see, S, glow(T)); for (const f of layers.front) f(ctx, see, T, w, h, c);
    shiver += (cold - shiver) * .05; if (shiver > .01) { const q = ctx.createRadialGradient(w / 2, h * .5, h * .1, w / 2, h * .5, h * .85); q.addColorStop(0, `rgba(70,130,200,${.1 * shiver})`); q.addColorStop(1, `rgba(8,26,58,${.75 * shiver})`); ctx.fillStyle = q; ctx.fillRect(0, 0, w, h); }
    const lit = performance.now() / 1000 - dimmed; if (lit < dimFor + .7) { ctx.fillStyle = `rgba(2,3,6,${.97 * ease(lit / .12) * (1 - ease((lit - dimFor) / .6))})`; ctx.fillRect(0, 0, w, h); }
    for (const { S, P } of cast) { if (!P) continue;
      const by = {}, deep = { body: see(mix3(S.hips, S.neck, .5))[2], head: see(S.head)[2] }; for (const p of P) (by[p.tag] = by[p.tag] || []).push(p);
      for (const A of S.arms) deep[A.sg > 0 ? 'armL' : 'armR'] = see(mix3(A.e, A.w, .5))[2]; for (const G of S.legs) deep[G.sg > 0 ? 'legL' : 'legR'] = see(G.k)[2];
      const done = new Path2D(); for (const t of Object.keys(by).sort((a, b) => deep[b] - deep[a])) {
        const path = new Path2D(); for (const p of by[t]) trace(path, p, see);
        if (/arm|leg/.test(t) && deep[t] < deep.body - .03) { const limb = t.startsWith('arm') ? S.arms[t === 'armL' ? 0 : 1] : S.legs[t === 'legL' ? 0 : 1], a = see(limb.a), b = see(limb.w || limb.f), gr = ctx.createLinearGradient(a[0], a[1], b[0], b[1] + .01); gr.addColorStop(0, 'rgba(150,172,196,0)'); gr.addColorStop(.35, 'rgba(150,172,196,0)'); gr.addColorStop(.8, 'rgba(150,172,196,.34)'); gr.addColorStop(1, 'rgba(150,172,196,.34)'); ctx.save(); ctx.clip(done); ctx.strokeStyle = gr; ctx.lineWidth = max(1, a[3] * .012); ctx.lineJoin = 'round'; ctx.stroke(path); ctx.restore(); }
        ctx.fillStyle = ctx.strokeStyle = '#06080b'; ctx.fill(path); ctx.lineWidth = .7; ctx.stroke(path); done.addPath(path);
      }
    }
  }
  let left = null, cold = 0, shiver = 0, dimmed = -9, dimFor = .5; const GLASSES = (() => {
    const R = RY(24), T = RX(-7), p = (x, y, z) => at(R, add(at(T, [x, y, z]), [0, .001, .05])), L = [], ringed = sg => [...Array(41)].map((_, i) => { const a = i / 40 * 2 * PI; return p(sg * .0325 + .0245 * cos(a), .0245 + .0245 * sin(a), 0); }), arc = (n, f) => [...Array(n + 1)].map((_, i) => p(...f(i / n)));
    for (const sg of [1, -1]) { L.push(ringed(sg)); L.push(arc(30, k => k < .12 ? [sg * (.057 + .0035 * k / .12), .033, 0 - .002 * k / .12] : [sg * (.0605 - .004 * k), .033 - .006 * k - .0235 * ease((k - .5) / .5) ** 1.3, -.002 - .136 * (k - .12) / .88])); }
    L.push(arc(10, k => [lerp(-.0085, .0085, k), .0285 + .0042 * sin(PI * k), .0015 * sin(PI * k)])); return { lines: L, lens: [ringed(1), ringed(-1)] };
  })();
  function glasses(ctx, w, h, see, c) {
    const mid = see([0, .02, 0]), R = clamp(.42 * mid[3], h * .2, h * .3), d = ctx.createRadialGradient(mid[0], mid[1], 0, mid[0], mid[1], R * 2.3); d.addColorStop(0, 'rgba(3,5,8,0)'); d.addColorStop(.38, 'rgba(3,5,8,.18)'); d.addColorStop(1, 'rgba(3,5,8,.86)'); ctx.fillStyle = d; ctx.fillRect(0, 0, w, h);
    const line = (pts, m) => { ctx.beginPath(); pts.forEach((q, i) => { const s = see(m ? [q[0], -q[1], q[2]] : q); i ? ctx.lineTo(s[0], s[1]) : ctx.moveTo(s[0], s[1]); }); }, k = mid[3]; ctx.save(); ctx.lineJoin = ctx.lineCap = 'round';
    ctx.save(); ctx.globalAlpha = .28; ctx.strokeStyle = '#04070a'; ctx.lineWidth = max(1, k * .0022); for (const l of GLASSES.lines) { line(l, true); ctx.stroke(); } ctx.globalAlpha = .5; ctx.filter = `blur(${max(1, k * .0025)}px)`; ctx.lineWidth = max(1.4, k * .004); for (const l of GLASSES.lines) { line(l.map(q => [q[0] + q[1] * .25, .0006, q[2] + q[1] * .55])); ctx.stroke(); } ctx.restore();
    for (const l of GLASSES.lens) { line(l); ctx.save(); ctx.clip(); const a = see(l[20]), b = see(l[0]), g = ctx.createLinearGradient(a[0], see(l[10])[1], b[0], see(l[30])[1]), s = clamp(.5 + sin((c.yaw - 24) * D) * .55, .12, .88); g.addColorStop(0, 'rgba(228,238,248,.10)'); g.addColorStop(max(0, s - .12), 'rgba(228,238,248,.12)'); g.addColorStop(s, 'rgba(246,251,255,.62)'); g.addColorStop(min(1, s + .05), 'rgba(246,251,255,.5)'); g.addColorStop(min(1, s + .14), 'rgba(228,238,248,.12)'); g.addColorStop(1, 'rgba(228,238,248,.06)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.restore(); }
    for (const [col, wd] of [['#0a0e13', .0021], ['#cfdbe6', .0009]]) { ctx.strokeStyle = col; ctx.lineWidth = max(wd > .001 ? 1.3 : .6, k * wd); for (const l of GLASSES.lines) { line(l); ctx.stroke(); } }
    ctx.restore();
  }
  const NOTE = { w: .3, h: .2, lean: .062, words: [['be back', 'in a minute']] }; let sheet = null;
  function written() { if (sheet) return sheet; sheet = document.createElement('canvas'); sheet.width = 900; sheet.height = 600; const x = sheet.getContext('2d'), g = x.createLinearGradient(0, 0, 500, 600); g.addColorStop(0, '#d9cfbc'); g.addColorStop(1, '#b9ae9b'); x.fillStyle = g; x.fillRect(0, 0, 900, 600); for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(${i % 2 ? '255,250,238' : '96,82,62'},.05)`; x.fillRect(seeded(i) * 900, seeded(i + 2000) * 600, 1 + 9 * seeded(i + 4000), 1.4); }
    const old = NOTE.words.slice(0, -1).slice(-3), [l1, l2] = NOTE.words[NOTE.words.length - 1], face = k => k + 'px "Segoe Print", "Bradley Hand", "Ink Free", "Comic Sans MS", cursive', top = old.length ? 92 + old.length * 66 : 0; x.fillStyle = x.strokeStyle = '#26303f'; x.textAlign = 'center'; x.lineCap = 'round';
    old.forEach((o, i) => { const t = o.join(' '), y = 88 + i * 66; x.save(); x.globalAlpha = .62; x.translate(450, y); x.rotate(-.02 + .012 * i); x.font = face(46); x.fillText(t, 0, 0); const wd = x.measureText(t).width / 2 + 14; x.lineWidth = 5; x.beginPath(); x.moveTo(-wd, -12); x.bezierCurveTo(-wd * .3, -24, wd * .3, -4, wd, -18); x.stroke(); x.restore(); });
    const big = old.length ? 118 - old.length * 15 : 118, mid = old.length ? top + (600 - top) * .36 : 276; x.translate(450, mid); x.rotate(-.035); x.font = face(big); { const wd = max(x.measureText(l1).width, x.measureText(l2).width); if (wd > 760) x.scale(760 / wd, 760 / wd); } x.fillText(l1, old.length ? -40 : -70, 0); x.fillText(l2, 10, big * 1.29); return sheet; }
  function note(ctx, w, h, see) {
    const mid = see([0, .09, 0]), R = clamp(.5 * mid[3], h * .2, h * .34), d = ctx.createRadialGradient(mid[0], mid[1], 0, mid[0], mid[1], R * 2.3); d.addColorStop(0, 'rgba(3,5,8,0)'); d.addColorStop(.4, 'rgba(3,5,8,.16)'); d.addColorStop(1, 'rgba(3,5,8,.84)'); ctx.fillStyle = d; ctx.fillRect(0, 0, w, h);
    const O = RY(-9), at3 = (u, v, back) => at(O, [(u - .5) * NOTE.w * (back ? -1 : 1), (1 - v) * NOTE.h, (back ? -1 : 1) * NOTE.lean * v + (back ? 0 : .006 * sin(PI * u) * v)]), side = back => { const n = at(O, [0, NOTE.lean, back ? -NOTE.h : NOTE.h]), p = at3(.5, .5, back); return dot(n, sub(see.pos, p)) > 0; };
    const poly = (L, fill) => { ctx.fillStyle = fill; ctx.beginPath(); L.forEach((p, i) => { const s = see(p); i ? ctx.lineTo(s[0], s[1]) : ctx.moveTo(s[0], s[1]); }); ctx.closePath(); ctx.fill(); }, edge = (back, n = 12) => [...Array(n + 1)].map((_, i) => at3(i / n, 1, back));
    ctx.save(); ctx.filter = `blur(${max(1, mid[3] * .006)}px)`; poly([...edge(false).map(p => [p[0] + .012, .001, p[2] + .02]), ...edge(true).map(p => [p[0] + .012, .001, p[2]])], 'rgba(2,3,5,.6)'); ctx.restore();
    ctx.save(); ctx.globalAlpha = .16; poly([at3(0, 0, false), at3(1, 0, false), at3(1, 1, false), at3(0, 1, false)].map(p => [p[0], -p[1], p[2]]), '#b9ae9b'); ctx.restore();
    const back = side(true); if (back) poly([at3(0, 0, true), at3(1, 0, true), ...edge(true).reverse()], '#7c7568'); else poly([at3(0, 0, true), at3(1, 0, true), ...edge(true).reverse()], '#3a3731');
    if (!side(false)) return; poly([at3(0, 0, false), at3(1, 0, false), ...edge(false).reverse()], '#c8bda9'); const img = written(), nx = 18, ny = 8; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u0 = i / nx, v0 = j / ny, du = 1 / nx, dv = 1 / ny, a = see(at3(u0, v0)), b = see(at3(u0 + du, v0)), e = see(at3(u0, v0 + dv)), f = see(at3(u0 + du, v0 + dv)); ctx.save(); ctx.beginPath(); const mx = (a[0] + f[0]) / 2, my = (a[1] + f[1]) / 2, gr = q => [q[0] + Math.sign(q[0] - mx) * 1.1, q[1] + Math.sign(q[1] - my) * 1.1]; [a, b, f, e].map(gr).forEach((q, k) => k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.clip(); const W = 900 * du, H = 600 * dv; ctx.transform((b[0] - a[0]) / W, (b[1] - a[1]) / W, (e[0] - a[0]) / H, (e[1] - a[1]) / H, a[0], a[1]); ctx.drawImage(img, -900 * u0, -600 * v0); ctx.restore(); }
    const s0 = see(at3(.5, 0)), s1 = see(at3(.5, 1)), sh = ctx.createLinearGradient(s0[0], s0[1], s1[0], s1[1]); sh.addColorStop(0, 'rgba(255,250,240,.16)'); sh.addColorStop(.12, 'rgba(20,16,10,0)'); sh.addColorStop(1, 'rgba(10,10,16,.34)'); poly([at3(0, 0, false), at3(1, 0, false), ...edge(false).reverse()], sh);
  }
  let trip = null; function goTo(to, sec) { const from = {}; for (const k in to) from[k] = cam[k]; trip = { from, to, t0: performance.now(), ms: sec * 1000 }; }
  function travel() { if (!trip) return; const n = performance.now(); if ((cam.held || 0) > trip.t0) { trip = null; return; } const k = ease((n - trip.t0) / trip.ms); for (const q in trip.to) cam[q] = lerp(trip.from[q], trip.to[q], k); if (k >= 1) trip = null; }
  function hold(el) {
    const on = new Map(); let gap = 0; el.style.touchAction = 'none';
    el.addEventListener('pointerdown', e => { on.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); cam.held = performance.now(); gap = 0; });
    el.addEventListener('pointermove', e => {
      const p = on.get(e.pointerId); if (!p) return; cam.held = performance.now(); const dx = e.clientX - p[0], dy = e.clientY - p[1]; on.set(e.pointerId, [e.clientX, e.clientY]);
      if (on.size === 1) { cam.yaw -= dx * .35; cam.pitch = clamp(cam.pitch + dy * .2, 1.5, 42); } else { const [a, b] = [...on.values()], g = hypot(a[0] - b[0], a[1] - b[1]); if (gap) cam.dist = clamp(cam.dist * gap / g, left ? .3 : 1.5, 11); gap = g; }
    });
    for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, e => { on.delete(e.pointerId); gap = 0; });
    el.addEventListener('wheel', e => { e.preventDefault(); cam.held = performance.now(); cam.dist = clamp(cam.dist * Math.exp(e.deltaY * .0011), left ? .3 : 1.5, 11); }, { passive: false });
  }
  const layers = { behind: [], front: [] };
  const kit = { D, add, sub, mul, dot, len, norm, cross, mix3, M, at, RY, RX, turn3, lerp, clamp, ease, wave, flow, hop, bounce };
  return { graphics: () => !!start(), layers, glow, kit, puppet, puppets: KIND, move, dress, goTo, leaveBehind: (what, words) => { left = what; if (words) { NOTE.words = words; sheet = null; } }, full: who => KIND[who] ? clamp(KIND[who].full || 0, 0, 1) : 0, chill: v => { cold = v; }, dark: sec => { const n = performance.now() / 1000; if (n - dimmed > 3) { dimmed = n; dimFor = sec; } }, moves, perform, follow, rest, reset: () => { for (const w in dancers) { const d = dancers[w], q = d.list[d.list.length - 1]; if (q) d.face = q.facing; d.list = []; d.busy = 0; if (KIND[w] && KIND[w].cut) KIND[w].cut(); } beats = []; }, pulse, draw, hold, cam, dancers, skeleton, enter: (who, at = [0, 0]) => { dancers[who] = { at, list: [] }; if (who === 'julian' && !skins[who]) dress(who).catch(e => console.warn('no skin for ' + who + ':', e.message)); }, leave: who => { delete dancers[who]; }, clear: who => { dancers[who].list = []; }, clock: () => 0 };
})();
