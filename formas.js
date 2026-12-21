/* Formas generativas de Mis Finanzas 2027. Todo es SVG calculado: sin fotos ni librerías.
   Cada forma sale de una semilla y de los datos, así que la misma meta siempre tiene la misma montaña. */
(function (raiz) {
  const f1 = n => Math.round(n * 10) / 10;
  const semilla = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const azar = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  function ruido(sem) {
    const r = azar(semilla(sem)), v = Array.from({ length: 256 }, r);
    return x => { const i = Math.floor(x), t = x - i, u = t * t * (3 - 2 * t); return v[i & 255] * (1 - u) + v[(i + 1) & 255] * u; };
  }
  /* cresta: unos pocos picos con laderas quebradas, no ruido suelto */
  function cresta(sem, w, cuantos) {
    const r = azar(semilla(sem)), n = ruido(sem), picos = Array.from({ length: cuantos }, (_, i) => ({ x: (i + .15 + r() * .7) / cuantos * w, h: .52 + r() * .48, a: w / cuantos * (.75 + r() * .75), q: .7 + r() * .6 }));
    picos[Math.floor(r() * cuantos)].h = 1;
    return x => { let m = 0; for (const p of picos) { const d = (x - p.x) / (x < p.x ? p.a * p.q : p.a), k = Math.max(0, 1 - Math.abs(d)); m = Math.max(m, p.h * Math.pow(k, 1.15)); } return Math.max(0, m + (n(x / 17) - .5) * .13 * (.3 + m) + (n(x / 6 + 90) - .5) * .05 * m + .05); };
  }
  const linea = p => 'M' + p.map(([x, y]) => f1(x) + ' ' + f1(y)).join('L');
  const cerrada = p => { const n = p.length; let d = 'M' + f1(p[0][0]) + ' ' + f1(p[0][1]); for (let i = 0; i < n; i++) { const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n]; d += 'C' + [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map(f1).join(' '); } return d + 'Z'; };

  /* ---------- paisaje del inicio ---------- */
  const H = 262, SUELO = 238;
  function perfil(valores, w, tope) {
    const n = valores.length, m = Math.max(tope || 0, ...valores, 1), alto = 92;
    return valores.map((v, i) => [n > 1 ? i * w / (n - 1) : 0, SUELO - Math.max(0, v) / m * alto]);
  }
  /* curva monótona: no inventa subidas entre dos días */
  function suave(p, hasta) {
    const q = p.slice(0, hasta); let d = '';
    q.forEach(([x, y], i) => { if (!i) d = 'M' + f1(x) + ' ' + f1(y); else { const a = q[i - 1], mx = (a[0] + x) / 2; d += 'C' + [mx, a[1], mx, y, x, y].map(f1).join(' '); } });
    return d;
  }
  function trazos(valores, w, hoy, tope) {
    const p = perfil(valores, w, tope), k = Math.max(1, Math.min(hoy, p.length)), c = p[k - 1];
    const todo = suave(p, p.length), pas = suave(p, k);
    return { todo: todo + 'L' + w + ' ' + H + 'L0 ' + H + 'Z', pasado: pas, futuro: suave(p, p.length), punto: c };
  }
  function paisaje(o) {
    const w = o.w, id = o.id || 'p', t = trazos(o.valores, w, o.hoy, o.tope), n = o.valores.length;
    const sx = 34 + (w - 68) * ((o.hoy - 1) / Math.max(1, n - 1)), sy = 132 - Math.sin(Math.PI * (.1 + .8 * (o.hoy - 1) / Math.max(1, n - 1))) * 44;
    let defs = '', g = '';
    o.capas.forEach((c, i) => {
      const fz = cresta(o.sem + c.k, w, 3 + i), alto = 44 + (112 - i * 14) * Math.min(1, c.peso), y0 = 206 + i * 10, pts = [], paso = 3;
      for (let x = -4; x <= w + 4; x += paso) pts.push([x, y0 - alto * fz(x)]);
      const d = linea(pts) + 'L' + (w + 4) + ' ' + H + 'L-4 ' + H + 'Z';
      let niv = ''; const nz = ruido('n' + o.sem + c.k); for (let j = 1; j <= 11; j++) niv += linea(pts.filter((_, z) => z % 2 === 0).map(([x, y]) => [x, y + (y0 + 20 - y) * (j / 12) + (nz(x / 26 + j * .45) - .5) * 9]));
      defs += `<clipPath id="${id}c${i}"><path d="${d}"/></clipPath><linearGradient id="${id}g${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--r-${c.k})"/><stop offset="1" style="stop-color:color-mix(in oklab,var(--r-${c.k}) 45%,var(--cielo))"/></linearGradient>`;
      g += `<g class="capa" style="--i:${i}"><path d="${d}" fill="url(#${id}g${i})"/><path d="${niv}" clip-path="url(#${id}c${i})" fill="none" stroke="var(--cielo)" stroke-opacity=".34"/></g>`;
    });
    return `<svg class="paisaje" viewBox="0 0 ${w} ${H}" width="${w}" height="${H}" role="img" aria-label="${o.alt || ''}"><defs>${defs}</defs>
<g class="sol"><circle cx="${f1(sx)}" cy="${f1(sy)}" r="50" fill="none" stroke="var(--sol)" stroke-opacity=".28"/><circle cx="${f1(sx)}" cy="${f1(sy)}" r="37" fill="none" stroke="var(--sol)" stroke-opacity=".5"/><circle cx="${f1(sx)}" cy="${f1(sy)}" r="25" fill="var(--sol)"/></g>
${g}<path class="f-suelo" d="${t.todo}" fill="var(--suelo)"/><path class="f-futuro" d="${t.futuro}" fill="none" stroke="var(--suelo-tinta)" stroke-opacity=".5" stroke-width="1.5" stroke-dasharray="3 5"/><path class="f-pasado" d="${t.pasado}" fill="none" stroke="var(--acento-v)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle class="f-punto" cx="${f1(t.punto[0])}" cy="${f1(t.punto[1])}" r="6.5" fill="var(--acento-v)" stroke="var(--suelo)" stroke-width="3"/></svg>`;
  }

  /* ---------- cumbre: una meta vista desde arriba, diez curvas de nivel ---------- */
  function cima(sem, avance, t) {
    const N = 10, R = 46, n = ruido('cima' + sem), giro = n(3.3) * 6.28, ex = Math.cos(giro) * 9, ey = Math.sin(giro) * 9, llenos = Math.min(N, Math.floor(avance * N + 1e-6)); let s = '';
    for (let i = 0; i < N; i++) {
      const u = 1 - i / N, r = R * Math.pow(u, .92), q = [];
      for (let a = 0; a < 18; a++) { const th = a / 18 * 6.2832, k = 1 + (.34 * n(5 + 1.6 * Math.cos(th) + i * .07) + .3 * n(40 + 2.4 * Math.sin(th) + i * .05) - .32) * (.5 + .5 * u); q.push([50 + ex * (1 - u) + Math.cos(th) * r * k, 50 + ey * (1 - u) + Math.sin(th) * r * k]); }
      const lleno = i < llenos;
      s += `<path class="nivel${lleno ? ' on' : ''}" style="--i:${i}" d="${cerrada(q)}" fill="${lleno ? `color-mix(in oklab,var(--s-obj) ${36 + i * 7}%,var(--sup))` : i === llenos ? 'var(--sup)' : 'none'}" stroke="var(--s-obj)" stroke-opacity="${lleno ? .9 : .38}" stroke-width="1"/>`;
    }
    const px = 50 + ex * .95, py = 50 + ey * .95;
    if (avance >= 1) s += `<path d="M${f1(px)} ${f1(py)}v-17l12 5-12 5" fill="var(--acento)" stroke="var(--tinta)" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>`;
    return `<svg class="cima" viewBox="-6 -6 112 112" width="${t || 104}" height="${t || 104}" aria-hidden="true">${s}</svg>`;
  }

  /* ---------- descenso: cómo baja la deuda mes a mes ---------- */
  function descenso(puntos, w, h, rot) {
    const n = Math.max(2, puntos.length), m = Math.max(1, ...puntos.map(p => p.v)), b = h - 24, x = i => i * (w - 26) / (n - 1), y = v => b - v / m * (b - 14);
    const p = puntos.map((q, i) => [x(i), y(q.v)]); if (p.length < 2) p.push([x(1), p[0][1]]);
    const d = suave(p, p.length), a = d + `L${f1(p[p.length - 1][0])} ${b}L${f1(p[0][0])} ${b}Z`; let niv = '';
    for (let j = 1; j < 9; j++) niv += suave(p.map(([X, Y]) => [X, Y + j * 11]), p.length);
    const u = p[p.length - 1];
    return `<svg class="descenso" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${rot.alt}"><defs><clipPath id="dsc"><path d="${a}"/></clipPath></defs><path d="${a}" fill="var(--r-deu)"/><path d="${niv}" clip-path="url(#dsc)" fill="none" stroke="var(--cielo)" stroke-opacity=".32"/><path d="${d}" fill="none" stroke="var(--cielo-tinta)" stroke-width="2.5" stroke-linecap="round"/><circle cx="${f1(u[0])}" cy="${f1(u[1])}" r="5.5" fill="var(--sol)" stroke="var(--cielo-tinta)" stroke-width="2"/>
<text x="20" y="${h - 6}" fill="var(--cielo-tinta)">${rot.ini}</text><text x="${w - 20}" y="${h - 6}" text-anchor="end" fill="var(--cielo-tinta)">${rot.fin}</text></svg>`;
  }

  /* ---------- cordillera: una cresta por fila ---------- */
  function crestas(filas, w, o) {
    const paso = o.paso || 34, alto = o.alto || 46, arriba = Math.round(alto * .7), h = arriba + filas.length * paso, izq = o.izq == null ? 0 : o.izq;
    const m = Math.max(1, ...filas.flatMap(f => amasar(f.v, o.sigma || .8))); let s = '';
    filas.forEach((f, i) => {
      const y0 = arriba + i * paso + (paso - 12), v = amasar(f.v, o.sigma || .8), nz = ruido('c' + f.n), W = w - izq, p = [];
      for (let k = 0; k <= 120; k++) { const t = k / 120 * (v.length - 1), a = Math.floor(t), z = v[a] + ((v[a + 1] ?? v[a]) - v[a]) * (t - a); p.push([izq + k / 120 * W, y0 - z / m * alto * (.93 + .14 * nz(k / 5))]); }
      const d = linea(p);
      s += `<path d="${d}L${w} ${y0 + 10}L${izq} ${y0 + 10}Z" fill="var(${o.fondo || '--fondo'})"/><path d="${d}L${w} ${y0}L${izq} ${y0}Z" fill="${f.color || 'var(--s-gas)'}" fill-opacity="${f.v.some(Boolean) ? .2 : 0}"/><path d="${d}" fill="none" stroke="${f.color || 'var(--s-gas)'}" stroke-width="${f.v.some(Boolean) ? 2 : 1}" stroke-opacity="${f.v.some(Boolean) ? 1 : .35}" stroke-linejoin="round"/>${izq ? `<text x="0" y="${y0}" fill="var(--suave)">${f.n}</text>` : ''}`;
    });
    return `<svg class="crestas" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${o.alt}">${s}</svg>`;
  }
  const amasar = (v, s) => v.map((_, i) => { let a = 0, b = 0; for (let k = -4; k <= 4; k++) { const g = Math.exp(-k * k / (2 * s * s)); if (v[i + k] != null) a += v[i + k] * g; b += g; } return a / b; });

  /* ---------- relieve de la tarjeta ---------- */
  function relieve(sem, w, h) {
    const a = ruido('t' + sem), b = ruido('u' + sem); let s = '';
    for (let j = 0; j < 17; j++) { const p = []; for (let x = -10; x <= w + 20; x += 14) p.push([x, h * .1 + j * 13 + 34 * a(x / 95 + j * .05) + 20 * b(x / 48 + j * .09) - 34]); s += linea(p); }
    return `<svg class="relieve" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="${s}" fill="none" stroke="var(--suelo-tinta)" stroke-opacity=".17" stroke-linejoin="round"/></svg>`;
  }

  raiz.Formas = { paisaje, trazos, cima, descenso, crestas, relieve, H };
})(window);
