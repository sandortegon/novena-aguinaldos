/* musica.js — Pistas para cantar de la Novena de Aguinaldos.
   Todo el sonido se genera en el propio teléfono (sin grabaciones):
   guitarra rasgueada, bajo, pandereta, palmas, melodía (flauta) y coro en «aah».
   Las melodías se escriben en notación ABC (subconjunto) en melodias.js. */
(function (G) {
  'use strict';
  const SR = 24000;
  const TAU = Math.PI * 2;

  // ---------- utilidades ----------
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  // Biquad (RBJ). tipo: 'bp' (ganancia 0 dB en el pico), 'hp', 'lp'
  function biquad(tipo, f, q) {
    const w = TAU * f / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q);
    let b0, b1, b2;
    if (tipo === 'bp') { b0 = al; b1 = 0; b2 = -al; }
    else if (tipo === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; }
    else { b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; }
    const a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
    const B0 = b0 / a0, B1 = b1 / a0, B2 = b2 / a0, A1 = a1 / a0, A2 = a2 / a0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    return function (x) {
      const y = B0 * x + B1 * x1 + B2 * x2 - A1 * y1 - A2 * y2;
      x2 = x1; x1 = x; y2 = y1; y1 = y;
      return y;
    };
  }

  // ---------- ABC (subconjunto) ----------
  // Tonalidad -> número de alteraciones (+ sostenidos, − bemoles)
  const KEYN = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5,
    Am: 0, Em: 1, Bm: 2, 'F#m': 3, 'C#m': 4, Dm: -1, Gm: -2, Cm: -3, Fm: -4 };
  const LET = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function firma(K) {
    const n = KEYN[K]; if (n === undefined) throw new Error('Tonalidad desconocida: ' + K);
    const f = {};
    if (n > 0) 'FCGDAEB'.slice(0, n).split('').forEach(l => f[l] = 1);
    if (n < 0) 'BEADGCF'.slice(0, -n).split('').forEach(l => f[l] = -1);
    return f;
  }
  // Devuelve {notas:[{t,d,m}], acordes:[{t,n}], len, pick} ; tiempos en negras
  function parseABC(src, L, K, compas) {
    const sig = firma(K), unidad = L * 4; // L=1/8 -> 0.5 negras
    const notas = [], acordes = [];
    let t = 0, i = 0, acc = {}, primeraBarra = null, ligar = false;
    const s = src.replace(/%[^\n]*/g, '');
    while (i < s.length) {
      const ch = s[i];
      if (ch === '"') { const j = s.indexOf('"', i + 1); acordes.push({ t, n: s.slice(i + 1, j) }); i = j + 1; continue; }
      if (ch === '|' || ch === ':' || ch === ']') {
        if (ch === '|' && primeraBarra === null) primeraBarra = t;
        acc = {}; i++; continue;
      }
      if (/\s/.test(ch)) { i++; continue; }
      let alt = null;
      while (s[i] === '^' || s[i] === '_' || s[i] === '=') { alt = (alt || 0) + (s[i] === '^' ? 1 : s[i] === '_' ? -1 : 0); if (s[i] === '=') alt = 0; i++; }
      const c = s[i];
      let m = null, silencio = false;
      if (c === 'z' || c === 'x') { silencio = true; i++; }
      else if (/[A-Ga-g]/.test(c)) {
        const U = c.toUpperCase();
        m = 60 + LET[U] + (c === U ? 0 : 12); i++;
        while (s[i] === "'" || s[i] === ',') { m += s[i] === "'" ? 12 : -12; i++; }
        const clave = U + m;
        if (alt !== null) acc[clave] = alt;
        m += (clave in acc) ? acc[clave] : (sig[U] || 0);
      } else throw new Error('ABC: símbolo inesperado «' + c + '» en ' + i);
      // duración
      let num = '', den = 1;
      while (/[0-9]/.test(s[i])) num += s[i++];
      let d = num ? +num : 1;
      if (s[i] === '/') {
        i++; let dn = '';
        while (/[0-9]/.test(s[i])) dn += s[i++];
        den = dn ? +dn : 2;
        while (s[i] === '/') { den *= 2; i++; }
      }
      d = d / den * unidad;
      const tie = s[i] === '-'; if (tie) i++;
      if (!silencio) {
        const prev = notas[notas.length - 1];
        if (ligar && prev && prev.m === m && Math.abs(prev.t + prev.d - t) < 1e-6) prev.d += d;
        else notas.push({ t, d, m });
      }
      ligar = tie && !silencio;
      t += d;
    }
    const pick = (primeraBarra !== null && primeraBarra > 1e-6 && primeraBarra < compas - 1e-6) ? primeraBarra : 0;
    return { notas, acordes, len: t, pick };
  }

  // Acordes: "F", "Gm", "C7", "Bb", "F#m", "Am7", "Cmaj7", "Bdim"
  function parseAcorde(n) {
    const r = /^([A-G])([#b]?)(maj7|m7|m|dim|7|6)?(?:\/([A-G][#b]?))?$/.exec(n.trim());
    if (!r) throw new Error('Acorde no reconocido: ' + n);
    const raiz = (LET[r[1]] + (r[2] === '#' ? 1 : r[2] === 'b' ? -1 : 0) + 12) % 12;
    const q = r[3] || '';
    let iv = [0, 4, 7];
    if (q === 'm') iv = [0, 3, 7];
    if (q === '7') iv = [0, 4, 7, 10];
    if (q === 'm7') iv = [0, 3, 7, 10];
    if (q === 'maj7') iv = [0, 4, 7, 11];
    if (q === 'dim') iv = [0, 3, 6];
    if (q === '6') iv = [0, 4, 7, 9];
    let bajo = raiz;
    if (r[4]) { const b = r[4]; bajo = (LET[b[0]] + (b[1] === '#' ? 1 : b[1] === 'b' ? -1 : 0) + 12) % 12; }
    return { raiz, iv, bajo };
  }
  function voicing(ac, tr) {
    const raiz = (ac.raiz + tr + 120) % 12, bajoPc = (ac.bajo + tr + 120) % 12;
    const pcs = ac.iv.map(x => (raiz + x) % 12);
    const bajo = 40 + ((bajoPc - 4 + 12) % 12);           // E2..D#3
    const quinta = bajo + 7 > 52 ? bajo - 5 : bajo + 7;   // bajo alterno
    const arriba = [];
    for (let m = 52; arriba.length < 4 && m < 80; m++) if (pcs.includes(m % 12)) arriba.push(m);
    // asegurar que estén 3ª y (si hay) 7ª
    return { bajo, quinta, arriba };
  }

  // ---------- instrumentos ----------
  // Cuerda pulsada (Karplus-Strong con retardo fraccional)
  function pulsar(out, n0, f, dur, amp, brillo, R) {
    const P = SR / f - 0.5, Pi = Math.floor(P);
    const N = Math.min(Math.ceil(dur * SR), out.length - n0);
    if (N <= Pi + 3) return;
    const y = new Float32Array(N);
    const T60 = 3.2 * Math.pow(110 / f, 0.45);
    const rho = Math.pow(0.001, 1 / (T60 * f));
    const ex = Pi + 2;
    let lp = 0, media = 0;
    for (let i = 0; i < ex; i++) { lp += brillo * ((R() * 2 - 1) - lp); y[i] = lp; media += lp; }
    media /= ex;
    for (let i = 0; i < ex; i++) y[i] -= media;
    for (let n = ex; n < N; n++) {
      const d = n - P, i = Math.floor(d), fr = d - i;
      const s0 = y[i] * (1 - fr) + y[i + 1] * fr;
      const s1 = y[i - 1] * (1 - fr) + y[i] * fr;
      y[n] = rho * 0.5 * (s0 + s1);
    }
    const fade = Math.min(N, Math.floor(0.03 * SR));
    for (let n = 0; n < N; n++) {
      let g = amp;
      if (n > N - fade) g *= (N - n) / fade;
      out[n0 + n] += g * y[n];
    }
  }

  // Bancos de sonidos de percusión (pre-calculados)
  function bancoPandereta(R) {
    const golpes = [], sacudidas = [];
    const mk = (len, envs, ring, piel) => {
      const N = Math.floor(len * SR), b = new Float32Array(N);
      const hp1 = biquad('hp', 4200, 0.7), hp2 = biquad('hp', 3000, 0.6);
      const parciales = [];
      for (let k = 0; k < 6; k++) parciales.push([5200 + R() * 5600, R() * TAU, 0.4 + R() * 0.6]);
      for (let n = 0; n < N; n++) {
        const t = n / SR;
        let e = 0;
        for (const [t0, a, tau] of envs) if (t >= t0) e += a * Math.exp(-(t - t0) / tau);
        let x = hp2(hp1(R() * 2 - 1)) * e;
        let r = 0;
        for (const [f, ph, a] of parciales) r += a * Math.sin(TAU * f * t + ph);
        x += ring * r * Math.exp(-t / 0.07) * (0.6 + 0.4 * R());
        if (piel) x += piel * Math.sin(TAU * 190 * t) * Math.exp(-t / 0.025);
        b[n] = x;
      }
      return b;
    };
    for (let v = 0; v < 5; v++) {
      const j = () => 0.003 + R() * 0.004;
      golpes.push(mk(0.22, [[0, 1, 0.022], [j(), 0.7, 0.03], [0.009 + R() * 0.004, 0.45, 0.04], [0.016, 0.3, 0.07]], 0.05, v < 2 ? 0.35 : 0.15));
    }
    for (let v = 0; v < 3; v++) {
      const envs = [];
      for (let k = 0; k < 9; k++) envs.push([k * 0.016 + R() * 0.006, 0.35 + 0.65 * Math.sin(Math.PI * (k + 0.5) / 9), 0.018]);
      envs.push([0.14, 0.4, 0.06]);
      sacudidas.push(mk(0.34, envs, 0.04, 0));
    }
    return { golpes, sacudidas };
  }
  function bancoPalmas(R) {
    const out = [];
    for (let v = 0; v < 6; v++) {
      const N = Math.floor(0.16 * SR), b = new Float32Array(N);
      const bp = biquad('bp', 1100 + R() * 700, 1.1), hp = biquad('hp', 500, 0.7);
      const onsets = [[0, 1], [0.005 + R() * 0.003, 0.8], [0.011 + R() * 0.004, 0.6]];
      for (let n = 0; n < N; n++) {
        const t = n / SR;
        let e = 0;
        for (const [t0, a] of onsets) if (t >= t0) e += a * Math.exp(-(t - t0) / 0.007);
        e += 0.25 * Math.exp(-t / 0.045);
        b[n] = bp(hp(R() * 2 - 1)) * e * 3;
      }
      out.push(b);
    }
    return out;
  }
  function pegar(out, n0, buf, g) {
    const N = Math.min(buf.length, out.length - n0);
    for (let n = 0; n < N; n++) out[n0 + n] += g * buf[n];
  }

  // Sierra sin aliasing (polyBLEP)
  function blep(t, dt) {
    if (t < dt) { t /= dt; return t + t - t * t - 1; }
    if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
    return 0;
  }

  // Voz de coro / flauta sobre una lista de notas [{n0, n1, f}]
  function cantar(out, notas, op, R) {
    const { voces, ataque, cola, vibr, tipo, amp } = op;
    for (const nt of notas) {
      const N = Math.min(nt.n1 - nt.n0 + Math.floor(cola * SR), out.length - nt.n0);
      const dur = (nt.n1 - nt.n0) / SR;
      for (const v of voces) {
        let fase = R(), vph = R() * TAU;
        const det = v.cents + (R() - 0.5) * 4;
        const vf = 4.8 + R() * 1.2;
        const g = amp * v.g;
        const atq = Math.max(1, Math.floor(ataque * SR)), nd = Math.floor(dur * SR), nc = Math.max(1, Math.floor(cola * SR));
        const f0 = nt.f * v.oct, w = TAU * vf / SR;
        let dt = f0 / SR;
        for (let n = 0; n < N; n++) {
          if ((n & 15) === 0) {           // actualizar afinación cada 16 muestras
            const t = n / SR;
            const ve = Math.min(1, Math.max(0, (t - 0.18) / 0.25));
            const cents = det + vibr * ve * Math.sin(w * n + vph);
            dt = f0 * (1 + 0.000577789 * cents) / SR;
          }
          fase += dt; if (fase >= 1) fase -= 1;
          let x;
          if (tipo === 'sierra') x = (2 * fase - 1) - blep(fase, dt);
          else { const a = TAU * fase; x = Math.sin(a) + 0.18 * Math.sin(2 * a) + 0.06 * Math.sin(3 * a); }
          let e = n < atq ? n / atq : 1;
          if (n > nd) e *= Math.max(0, 1 - (n - nd) / nc);
          out[nt.n0 + n] += g * e * x;
        }
      }
    }
  }
  function formantes(buf) {
    // vocal «a» de coro mixto
    const bancos = [[800, 5, 1], [1150, 7, 0.55], [2900, 11, 0.12], [3300, 12, 0.05]];
    const fs = bancos.map(([f, q, g]) => [biquad('bp', f, q), g]);
    const lp = biquad('lp', 2200, 0.7);
    const o = new Float32Array(buf.length);
    for (let n = 0; n < buf.length; n++) {
      const x = buf[n];
      let y = 0.12 * lp(x);
      for (const [f, g] of fs) y += g * f(x);
      o[n] = y;
    }
    return o;
  }
  function reverb(buf, mezcla) {
    const combs = [847, 880, 811, 774].map(d => ({ b: new Float32Array(d), i: 0, lp: 0 }));
    const aps = [122, 302].map(d => ({ b: new Float32Array(d), i: 0 }));
    const o = new Float32Array(buf.length);
    for (let n = 0; n < buf.length; n++) {
      const x = buf[n];
      let s = 0;
      for (const c of combs) {
        const y = c.b[c.i];
        c.lp = y * 0.7 + c.lp * 0.3;
        c.b[c.i] = x + c.lp * 0.8;
        c.i = (c.i + 1) % c.b.length;
        s += y;
      }
      s *= 0.25;
      for (const a of aps) {
        const y = a.b[a.i];
        const z = s + y * 0.5;
        a.b[a.i] = z;
        a.i = (a.i + 1) % a.b.length;
        s = y - z * 0.5;
      }
      o[n] = s * mezcla;
    }
    return o;
  }

  // ---------- arreglo ----------
  // modo: 'acomp' | 'melodia' | 'coro'
  function arreglar(cancion, op) {
    const [num, den] = cancion.M.split('/').map(Number);
    const compas = num * 4 / den;                // en negras
    const L = cancion.L ? (([a, b]) => a / b)(cancion.L.split('/').map(Number)) : 1 / 8; // "1/8"
    const tr = (cancion.tr || 0) + (op.transponer || 0);
    const Q = (cancion.Q || 120) * (op.velocidad || 1);
    const sq = 60 / Q;                           // segundos por negra
    const notas = [], acordes = [], secciones = [];
    let cur = 0;
    // introducción (solo acompañamiento)
    const intro = (cancion.intro || '').split('|').map(x => x.trim()).filter(Boolean);
    intro.forEach((a, k) => acordes.push({ t: k * compas, n: a }));
    cur = intro.length * compas;
    const forma = cancion.forma;
    let ultimoAcorde = intro.length ? intro[intro.length - 1] : null;
    forma.forEach((tipo, k) => {
      const clave = (k === forma.length - 1 && cancion.secciones[tipo + 'fin']) ? tipo + 'fin' : tipo;
      const p = parseABC(cancion.secciones[clave], L, cancion.K, compas);
      const base = cur - p.pick;
      secciones.push({ tipo, t: cur * sq });
      if (!p.acordes.length || p.acordes[0].t > p.pick + 1e-6) acordes.push({ t: cur, n: ultimoAcorde });
      for (const a of p.acordes) { acordes.push({ t: Math.max(base + a.t, cur), n: a.n }); ultimoAcorde = a.n; }
      for (const nt of p.notas) notas.push({ t: base + nt.t, d: nt.d, m: nt.m + tr });
      cur = base + p.len;
    });
    const fin = cur;
    acordes.sort((a, b) => a.t - b.t);
    notas.sort((a, b) => a.t - b.t);
    // recortar notas que se pisan
    for (let k = 0; k < notas.length - 1; k++) {
      const lim = notas[k + 1].t - notas[k].t;
      if (notas[k].d > lim) notas[k].d = lim;
    }
    return { notas, acordes, compas, num, den, sq, fin, tr, secciones, ultimoAcorde };
  }

  function acordeEn(acordes, t) {
    let n = acordes[0].n;
    for (const a of acordes) { if (a.t <= t + 1e-6) n = a.n; else break; }
    return n;
  }

  function render(cancion, op) {
    op = Object.assign({ modo: 'coro', transponer: 0, velocidad: 1 }, op || {});
    const R = rng(cancion.semilla || 7);
    const A = arreglar(cancion, op);
    const estilo = cancion.estilo || 'alegre';
    const suave = estilo === 'suave';
    const total = A.fin * A.sq + 3.0;
    const N = Math.ceil(total * SR);
    const gtr = new Float32Array(N), bajo = new Float32Array(N), perc = new Float32Array(N),
      voz = new Float32Array(N), fla = new Float32Array(N);
    const smp = t => Math.floor(t * A.sq * SR);

    // patrones por compás (tiempos en negras dentro del compás)
    let pat;
    if (A.num === 2 && A.den === 4) pat = {
      bajo: [[0, 'r'], [1, 'q']], rasg: [[0.5, 'd', 1], [0.75, 'u', 0.55], [1.5, 'd', 1], [1.75, 'u', 0.55]],
      pand: [[0, 'g', 0.55], [0.25, 'g', 0.3], [0.5, 's', 0.9], [0.75, 'g', 0.35], [1, 'g', 0.55], [1.25, 'g', 0.3], [1.5, 's', 0.9], [1.75, 'g', 0.35]],
      palm: [[1, 1]]
    };
    else if (A.num === 3 && A.den === 4) pat = {
      bajo: [[0, 'r']], rasg: [[1, 'd', 0.9], [2, 'd', 0.9], [2.5, 'u', 0.5]],
      pand: [[0, 's', 0.9], [0.5, 'g', 0.3], [1, 'g', 0.6], [1.5, 'g', 0.3], [2, 'g', 0.6], [2.5, 'g', 0.35]],
      palm: [[1, 0.8], [2, 1]]
    };
    else if (A.num === 6 && A.den === 8) pat = {
      bajo: [[0, 'r'], [1.5, 'q']], rasg: [[0.5, 'd', 0.8], [1, 'd', 0.8], [2, 'd', 0.8], [2.5, 'd', 0.8]],
      pand: [[0, 's', 0.9], [0.5, 'g', 0.3], [1, 'g', 0.4], [1.5, 's', 0.8], [2, 'g', 0.3], [2.5, 'g', 0.4]],
      palm: [[1.5, 1]]
    };
    else pat = { bajo: [[0, 'r']], rasg: [[1, 'd', 1]], pand: [[0, 's', 0.8]], palm: [] };
    if (suave) {
      pat = Object.assign({}, pat, {
        pand: pat.pand.filter(p => p[1] === 's').map(p => [p[0], 's', 0.35]),
        palm: [],
        rasg: pat.rasg.filter(p => p[1] === 'd').map(p => [p[0], 'a', p[2] * 0.8])
      });
    }
    const banco = bancoPandereta(R), palmas = bancoPalmas(R);
    const vcache = {};
    const voz_ = n => vcache[n] || (vcache[n] = voicing(parseAcorde(n), A.tr));

    // eventos de acompañamiento, desde 0 hasta el final (+ un acorde final)
    const compases = Math.ceil(A.fin / A.compas - 1e-6);
    const eventos = [];
    for (let c = 0; c < compases; c++) {
      const t0 = c * A.compas;
      for (const [x, k] of pat.bajo) eventos.push({ t: t0 + x, tipo: 'b', k });
      for (const [x, k, g] of pat.rasg) eventos.push({ t: t0 + x, tipo: 'r', k, g });
      for (const [x, k, g] of pat.pand) eventos.push({ t: t0 + x, tipo: 'p', k, g });
      for (const [x, g] of pat.palm) eventos.push({ t: t0 + x, tipo: 'c', g });
    }
    const rasgT = eventos.filter(e => e.tipo === 'r').map(e => e.t).concat([A.fin]);
    const bajoT = eventos.filter(e => e.tipo === 'b').map(e => e.t).concat([A.fin]);
    const sig = (lista, t) => { for (const x of lista) if (x > t + 1e-6) return x; return t + A.compas; };
    const swing = x => x + (R() - 0.5) * 0.012 / A.sq; // pequeña imprecisión humana

    for (const e of eventos) {
      const ac = voz_(acordeEn(A.acordes, e.t));
      const n0 = smp(swing(e.t));
      if (e.tipo === 'b') {
        const m = e.k === 'r' ? ac.bajo : ac.quinta;
        const dur = (sig(bajoT, e.t) - e.t) * A.sq + 0.04;
        pulsar(bajo, n0, hz(m), dur, 0.9, 0.35, R);
      } else if (e.tipo === 'r') {
        const dur = (sig(rasgT, e.t) - e.t) * A.sq + 0.06;
        let cuerdas = ac.arriba.slice();
        let sep = 0.011;
        if (e.k === 'u') { cuerdas = cuerdas.slice(1).reverse(); sep = 0.008; }
        if (e.k === 'a') sep = 0.06; // arpegio suave
        cuerdas.forEach((m, k) => {
          const g = e.g * (0.42 + R() * 0.12) * (e.k === 'u' ? 0.8 : 1);
          pulsar(gtr, n0 + Math.floor(k * sep * SR), hz(m), dur - k * sep, g, e.k === 'a' ? 0.45 : 0.6, R);
        });
      } else if (e.tipo === 'p') {
        const b = e.k === 's' ? banco.sacudidas[Math.floor(R() * banco.sacudidas.length)] : banco.golpes[Math.floor(R() * banco.golpes.length)];
        const n = e.k === 's' ? n0 - Math.floor(0.05 * SR) : n0;
        pegar(perc, Math.max(0, n), b, e.g * (0.85 + R() * 0.3));
      } else if (e.tipo === 'c') {
        for (let k = 0; k < 3; k++) pegar(perc, n0 + Math.floor(R() * 0.012 * SR), palmas[Math.floor(R() * palmas.length)], 0.5 * e.g * (0.7 + R() * 0.3));
      }
    }
    // acorde final
    {
      const ac = voz_(A.ultimoAcorde || acordeEn(A.acordes, A.fin));
      const n0 = smp(A.fin);
      pulsar(bajo, n0, hz(ac.bajo), 2.8, 1, 0.35, R);
      ac.arriba.forEach((m, k) => pulsar(gtr, n0 + Math.floor(k * 0.03 * SR), hz(m), 2.8 - k * 0.03, 0.55, 0.55, R));
      pegar(perc, Math.max(0, n0 - Math.floor(0.05 * SR)), banco.sacudidas[0], suave ? 0.3 : 0.8);
    }

    // melodía
    if (op.modo !== 'acomp') {
      const lista = A.notas.map(nt => ({
        n0: smp(nt.t), n1: smp(nt.t + nt.d) - Math.floor(0.03 * SR), f: hz(nt.m)
      }));
      if (op.modo === 'coro') {
        const vc = new Float32Array(N);
        cantar(vc, lista, {
          tipo: 'sierra', ataque: 0.07, cola: 0.14, vibr: 14, amp: 0.28,
          voces: [{ cents: -9, oct: 1, g: 1 }, { cents: -3, oct: 1, g: 1 }, { cents: 4, oct: 1, g: 1 }, { cents: 10, oct: 1, g: 0.9 },
            { cents: -6, oct: 0.5, g: 0.75 }, { cents: 6, oct: 0.5, g: 0.75 }]
        }, R);
        const f = formantes(vc);
        for (let n = 0; n < N; n++) voz[n] = f[n];
        cantar(fla, lista, { tipo: 'seno', ataque: 0.04, cola: 0.1, vibr: 8, amp: 0.10, voces: [{ cents: 0, oct: 1, g: 1 }] }, R);
      } else {
        cantar(fla, lista, { tipo: 'seno', ataque: 0.035, cola: 0.09, vibr: 9, amp: 0.22, voces: [{ cents: 0, oct: 1, g: 1 }] }, R);
      }
    }

    // mezcla
    const nivel = suave
      ? { gtr: 1.3, bajo: 0.85, perc: 0.5, voz: 1.0, fla: 1.0 }
      : { gtr: 1.05, bajo: 0.85, perc: 0.38, voz: 1.0, fla: 1.0 };
    { const lg = biquad('lp', 4200, 0.6), lb = biquad('lp', 1800, 0.6);
      for (let n = 0; n < N; n++) { gtr[n] = lg(gtr[n]); bajo[n] = lb(bajo[n]); } }
    if (op.debug) {
      const rms = b => { let s = 0; for (let n = 0; n < N; n++) s += b[n] * b[n]; return +(10 * Math.log10(s / N + 1e-12)).toFixed(1); };
      op.debug.rms = { gtr: rms(gtr) + 20 * Math.log10(nivel.gtr), bajo: rms(bajo) + 20 * Math.log10(nivel.bajo), perc: rms(perc) + 20 * Math.log10(nivel.perc), voz: rms(voz), fla: rms(fla) };
    }
    const envio = new Float32Array(N), mix = new Float32Array(N);
    for (let n = 0; n < N; n++) {
      const g = gtr[n] * nivel.gtr, b = bajo[n] * nivel.bajo, p = perc[n] * nivel.perc, v = voz[n] * nivel.voz, f = fla[n] * nivel.fla;
      mix[n] = g + b + p + v + f;
      envio[n] = 0.25 * g + 0.1 * b + 0.08 * p + 0.45 * v + 0.3 * f;
    }
    const rv = reverb(envio, suave ? 0.5 : 0.35);
    let pico = 0;
    for (let n = 0; n < N; n++) { mix[n] += rv[n]; const a = Math.abs(mix[n]); if (a > pico) pico = a; }
    const k = 0.89 / (pico || 1);
    for (let n = 0; n < N; n++) mix[n] *= k;
    return { muestras: mix, sr: SR, duracion: total, secciones: A.secciones };
  }

  function wav(muestras, sr) {
    const N = muestras.length, buf = new ArrayBuffer(44 + N * 2), v = new DataView(buf);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + N * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    w(36, 'data'); v.setUint32(40, N * 2, true);
    for (let i = 0; i < N; i++) { const x = Math.max(-1, Math.min(1, muestras[i])); v.setInt16(44 + i * 2, x * 32767, true); }
    return buf;
  }

  const API = { render, wav, parseABC, arreglar, SR, _int: { pulsar, cantar, rng, formantes } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  G.Musica = API;
})(typeof window !== 'undefined' ? window : globalThis);
