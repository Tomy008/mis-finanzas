/* Motor de cálculo de Mis Finanzas 2027. Puro: recibe datos, devuelve números. Sin DOM.
   Todo el dinero son pesos enteros. Las fechas son textos 'AAAA-MM-DD' y los meses 'AAAA-MM' en hora de Bogotá. */
(function (raiz) {
  const REGLAS = {
    contarEsperado: false, ingresoEsperado: 0,   // contar el ingreso fijo antes de recibirlo
    fijosDesdeInicio: true,                      // descontar los fijos desde el día 1
    tarjetaAlComprar: true,                      // la compra con tarjeta baja el disponible ese día
    arrastrarSobrante: false,                    // lo que sobra o falta pasa al mes siguiente
    inicio: '2026-12-26'                         // primer día que cuenta: lo anterior es de prueba
  };
  const dos = n => String(n).padStart(2, '0');
  const mesDe = f => f.slice(0, 7);
  const diaDe = f => +f.slice(8, 10);
  const diasMes = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate();
  const sumaMes = (m, n) => { const t = +m.slice(0, 4) * 12 + (+m.slice(5, 7) - 1) + n; return Math.floor(t / 12) + '-' + dos(t % 12 + 1); };
  const difMes = (a, b) => (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7));
  const fecha = (m, d) => m + '-' + dos(Math.min(d, diasMes(m)));
  const difDias = (a, b) => Math.round((Date.parse(b + 'T00:00Z') - Date.parse(a + 'T00:00Z')) / 864e5);
  const hoy = () => raiz.__HOY || new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const suma = (l, f) => l.reduce((s, x) => s + (f ? f(x) : x), 0);

  /* El porcentaje vigente en un mes: cambiarlo hoy no altera los meses pasados. */
  const pctEn = (hist, m) => { let p = null; for (const k of Object.keys(hist || {}).sort()) if (k <= m || p === null) p = hist[k]; return p || 0; };
  const activo = (x, m) => (x.desde || '0000-00') <= m && (!x.hasta || m <= x.hasta);

  const reglasDe = D => { const r = { ...REGLAS, ...((D.cfg && D.cfg.reglas) || {}) }; if (!/^\d{4}-\d{2}-\d{2}$/.test(r.inicio)) r.inicio = REGLAS.inicio; return r; }; // antes se guardaba solo el mes

  /* Lo registrado antes del día de inicio es de prueba: en los meses anteriores se ve y desde el inicio no existe.
     Si se empieza a mitad de mes, ese mes es parcial: las deudas por porcentaje cuentan desde ese día, las de plazo desde el mes siguiente,
     y no trae los fijos que ya habían pasado. */
  const mesIni = D => mesDe(reglasDe(D).inicio), enPrueba = (D, m) => m < mesIni(D), parcial = (D, m) => m === mesIni(D) && diaDe(reglasDe(D).inicio) > 1;
  const primerMes = D => parcial(D, mesIni(D)) ? sumaMes(mesIni(D), 1) : mesIni(D);
  const limpios = new WeakMap();
  const reales = (D, m) => {
    const i = reglasDe(D).inicio; if (m < mesDe(i) || !D.mov.some(x => x.fecha < i)) return D;
    let k = limpios.get(D.mov); if (!k || k.i !== i || k.n !== D.mov.length) limpios.set(D.mov, k = { i, n: D.mov.length, mov: D.mov.filter(x => x.fecha >= i) });
    return { ...D, mov: k.mov };
  };

  /* Un gasto es necesidad o gusto. 'impulso' era una tercera opción: cuenta como gusto. */
  const marcaDe = g => g.marca === 'gusto' || g.marca === 'impulso' ? 'gusto' : 'necesidad';
  const normal = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  /* los gastos se juntan por gasto fijo o por descripción; los viejos sin descripción, por su categoría de antes */
  const claveDe = g => g.fijoId ? 'f:' + g.fijoId : normal(g.nota) ? 'n:' + normal(g.nota) : g.cat ? 'c:' + g.cat : 's:';
  function grupos(D, m) {
    const o = {}; for (const g of reales(D, m).mov) if (g.tipo === 'gasto' && mesDe(g.fecha) === m) { const k = claveDe(g), x = o[k] ||= { k, nota: (g.nota || '').trim(), cat: g.cat, fijoId: g.fijoId, v: 0, n: 0 }; x.v += g.monto; x.n++; } return o;
  }

  /* ---------- deudas ---------- */
  function abonosDe(D, d, m) { return suma(D.mov.filter(x => x.tipo === 'abono' && x.deudaId === d.id && mesDe(x.fecha) === m), x => x.monto); }
  function saldoInicio(D, d, m) {
    const i = mesIni(D), r = (d.interes || 0) / 100; let s = d.saldo, k = m >= i && d.desde < i ? i : d.desde;
    while (k < m && s > 0) { s = Math.max(0, s - abonosDe(D, d, k)); s = Math.round(s * (1 + (m >= i && parcial(D, k) ? 0 : r))); k = sumaMes(k, 1); }
    return s;
  }
  function cuotaPlazo(s, r, n) { return r ? s * r / ((1 - Math.pow(1 + r, -n)) * (1 + r)) : s / n; }
  function cuotaDe(d, s, m, base) {
    if (s <= 0 || m < d.desde) return 0;
    const r = (d.interes || 0) / 100;
    if (d.modo === 'plazo') return Math.min(s, Math.ceil(cuotaPlazo(s, r, Math.max(1, difMes(m, mesDe(d.plazo)) + 1))));
    return Math.min(s, Math.round(base * pctEn(d.hist, m) / 100));
  }
  function ingresoPromedio(D, m) {
    const l = [];
    for (let i = 1; i <= 3; i++) { const v = ingresosDe(D, sumaMes(m, -i)); if (v > 0 && !parcial(D, sumaMes(m, -i))) l.push(v); }
    return l.length ? Math.round(suma(l) / l.length) : ingresosDe(D, m);
  }
  /* cj: la cajita donde se juntan los abonos. Sus rendimientos también bajan lo que falta. */
  function proyectar(D, d, m, base, prom, ini0, gano, cj) {
    const r = (d.interes || 0) / 100, puntos = [];
    const s0 = ini0 ?? saldoInicio(D, d, m), ab = abonosDe(D, d, m) + (gano || 0), cuota = cuotaDe(d, s0, m, base), rm = cj ? Math.pow(1 + cj.ea / 100, 1 / 12) - 1 : 0;
    puntos.push({ mes: m, saldo: Math.max(0, s0 - ab), pago: 0 });
    let s = Math.max(0, s0 - Math.max(ab, cuota)), k = m, fin = s <= 0 ? m : null, en = cj ? cj.exacto + Math.max(0, cuota - ab) : 0;
    for (let i = 1; i <= 360 && s > 0; i++) {
      k = sumaMes(k, 1); const ini = Math.round(s * (1 + r));
      const p = d.modo === 'plazo' ? cuotaDe(d, ini, k, 0) : Math.min(ini, Math.round(prom * pctEn(d.hist, k) / 100));
      const gana = Math.round(en * rm), s2 = Math.max(0, ini - p - gana); en += p + gana;
      if (p <= 0 || s2 >= s) return { puntos, fin: null, noBaja: prom > 0 || d.modo === 'plazo', sinBase: d.modo !== 'plazo' && !prom };
      if (puntos.length < 61) puntos.push({ mes: k, saldo: s2, pago: p });
      s = s2; if (s <= 0) fin = k;
    }
    if (puntos.length === 1 && fin) puntos.push({ mes: m, saldo: 0, pago: cuota });
    return { puntos, fin };
  }

  function ingresosDe(D, m) { return suma(D.mov.filter(x => x.tipo === 'ingreso' && mesDe(x.fecha) === m), x => x.monto); }

  /* ---------- ahorro que rinde ---------- */
  /* Interés diario compuesto, (1 + E.A.)^(1/365) - 1, sobre lo que había al cerrar el día anterior y redondeado a centavos.
     Lo que entra hoy rinde desde mañana. o.tasas: [{d, ea}] guarda cada cambio; o.ajustes: [{f, v}] corrige contra el saldo real. */
  const indice = f => Date.parse(f + 'T00:00Z') / 864e5, centavos = x => Math.round(x * 100) / 100;
  const ahorro = (D, o, H) => cajita(reales(D, mesDe(H)).mov.filter(x => x.tipo === 'aporte' && x.objId === o.id || x.tipo === 'gasto' && x.origen === o.id).map(x => [x.real || x.fecha, x.tipo === 'aporte' ? x.monto : -x.monto]), o, H);
  /* la cajita de una deuda recibe los abonos y se vacía al pagarle a la persona ('entrega') */
  const cajaDeuda = (D, d, H) => cajita(reales(D, mesDe(H)).mov.filter(x => (x.tipo === 'abono' || x.tipo === 'entrega') && x.deudaId === d.id).map(x => [x.real || x.fecha, x.tipo === 'abono' ? x.monto : -x.monto]), d, H);
  function cajita(fl, o, H) {
    fl = fl.filter(x => x[0] <= H);
    const aj = (o.ajustes || []).filter(a => a.f <= H), puesto = (o.inicial || 0) + suma(fl, x => x[1]), tasas = (o.tasas || []).filter(t => t.d <= H).sort((a, b) => a.d < b.d ? -1 : 1);
    if (!tasas.length) { const v = suma(aj, a => a.v); return { total: Math.round(puesto + v), exacto: puesto + v, puesto, rinde: Math.round(v), ganado: v, dia: 0, ea: 0 }; }
    const i0 = indice(tasas[0].d), n = indice(H), e = {}, c = {}, diaria = t => Math.pow(1 + t.ea / 100, 1 / 365) - 1; let s = o.inicial || 0, rinde = 0, k = 0;
    for (const [f, v] of fl) { const i = Math.max(i0, indice(f)); e[i] = (e[i] || 0) + v; }
    for (const a of aj) { const i = Math.max(i0, indice(a.f)); c[i] = (c[i] || 0) + a.v; }
    for (let i = i0; i <= n; i++) {
      while (k + 1 < tasas.length && indice(tasas[k + 1].d) <= i) k++;
      if (i > i0 && s > 0) { const x = centavos(s * diaria(tasas[k])); s = centavos(s + x); rinde += x; }
      s = centavos(s + (e[i] || 0) + (c[i] || 0)); rinde += c[i] || 0;
    }
    return { total: Math.round(s), exacto: s, puesto, rinde: Math.round(rinde), ganado: centavos(rinde), dia: centavos(Math.max(0, s) * diaria(tasas[k])), ea: tasas[k].ea };
  }

  /* Con cuánto se estima un mes: el promedio de los últimos completos. Mientras no haya ninguno, lo más alto entre lo de este mes,
     lo del mes parcial en que se empezó y el ingreso fijo: lo que va del mes, solo, daría fechas absurdas. */
  function ritmo(D, m) {
    const p = sumaMes(m, -1); for (let i = 1; i <= 3; i++) { const k = sumaMes(m, -i); if (ingresosDe(D, k) > 0 && !parcial(D, k)) return { v: ingresoPromedio(D, m), firme: true }; }
    return { v: Math.max(ingresosDe(D, m), parcial(D, p) ? ingresosDe(D, p) : 0, reglasDe(D).ingresoEsperado || 0), firme: false };
  }
  /* Cuándo llega a su meta total apartando pct de cada ingreso. Los rendimientos se componen cada mes. */
  function llegada(D, x, m, pct) {
    const o = x.o, meta = o.metaTotal || 0; if (!meta || o.tipo === 'bolsa') return null; const { v: prom, firme } = ritmo(D, m); if (x.exacto >= meta) return { listo: true, prom };
    const ap = Math.round(prom * pct / 100), rm = Math.pow(1 + (x.ea || 0) / 100, 1 / 12) - 1; let s = x.exacto + Math.max(0, Math.round(x.base * pct / 100) - x.apartado), k = m; if (s >= meta) return { fin: m, prom, ap, firme };
    for (let i = 1; i <= 600; i++) { k = sumaMes(k, 1); const s2 = s * (1 + rm) + ap; if (s2 <= s) return { fin: null, prom, ap }; s = s2; if (s >= meta) return { fin: k, prom, ap, firme }; }
    return { fin: null, lejos: true, prom, ap };
  }

  /* ---------- la plata de cada lugar ---------- */
  /* cfg.cuadre = {f, ts, ef, cu, hist:[{f, dif}]}: lo que había en efectivo y en la cuenta en el último cuadre. Desde ahí se suma y se resta lo que se
     anota después. Lo anotado tarde, con fecha anterior al cuadre, no mueve el saldo: el cuadre ya lo traía. Las cajitas van aparte. */
  const lugar = m => m === 'efectivo' ? 'ef' : 'cu';
  function mueve(x) {
    const l = lugar(x.medio);
    if (x.tipo === 'ingreso') return [l, x.monto];
    if (x.tipo === 'gasto') return x.origen || x.medio === 'tarjeta' ? null : [l, -x.monto];
    return x.tipo === 'aporte' || x.tipo === 'abono' || x.tipo === 'pagotarjeta' ? [l, -x.monto] : null;
  }
  /* Lo que el cuadre encontró de más y no se anotó como ingreso, en el mes en que se encontró. El primer cuadre trae además lo que había sin registrar. */
  function ajusteMes(D, m) {
    const q = D.cfg && D.cfg.cuadre; if (!q) return 0; const h = q.hist || [], mas = h.slice(1).filter(x => x.dif > 0), en = suma(mas.filter(x => mesDe(x.f) === m), x => x.dif); if (mesDe(h.length ? h[0].f : q.f) !== m) return en;
    let s = (q.ef || 0) + (q.cu || 0); for (const x of D.mov) { const e = (x.creado || 0) <= q.ts && mueve(x); if (e) s -= e[1]; } return en + s - suma(mas, x => x.dif);
  }
  function plata(D, H) {
    const q = D.cfg && D.cfg.cuadre; if (!q) return null; const v = { ef: q.ef || 0, cu: q.cu || 0 };
    for (const x of D.mov) {
      if ((x.creado || 0) <= q.ts || (x.real || x.fecha) < q.f) continue;
      if (x.tipo === 'traslado') { const l = lugar(x.medio); v[l] -= x.monto; v[l === 'ef' ? 'cu' : 'ef'] += x.monto; continue; }
      const e = mueve(x); if (e) v[e[0]] += e[1];
    }
    const k = tarjeta(D, H), dom = sumaDias(H, -new Date(H + 'T00:00Z').getUTCDay());
    return { ...v, total: v.ef + v.cu, tarjeta: k ? k.total : 0, f: q.f, toca: q.f < dom };
  }

  /* ---------- lo que sobra ---------- */
  /* Al cerrar el mes se reparte entre un ahorro y una deuda. Los movimientos llevan sobra: 'AAAA-MM' y la fecha del último día de ese mes; real es el día en que se movió la plata. */
  function reglaSobra(D) {
    const s = (D.cfg && D.cfg.sobra) || {}; if (s.activo === false) return null;
    const os = D.obj.filter(x => x.tipo !== 'bolsa' && !x.hasta), ds = D.deuda.filter(x => !x.hasta);
    const obj = s.obj === '' ? null : os.find(x => x.id === s.obj) || os.find(x => (x.tasas || []).length) || os.find(x => x.tipo === 'ahorro') || os[0] || null, deuda = s.deuda === '' ? null : ds.find(x => x.id === s.deuda) || ds.find(x => x.modo === 'pct') || ds[0] || null;
    return obj || deuda ? { obj, deuda, pct: !deuda ? 100 : !obj ? 0 : s.pct ?? 50, pasa: s.pasa || {} } : null;
  }
  function partir(D, monto, H) {
    const r = reglaSobra(D); if (!r) return null; const x = r.deuda && mes(D, mesDe(H), H, 1).deudas.find(z => z.d.id === r.deuda.id), b = Math.min(Math.round(monto * (100 - r.pct) / 100), x ? x.saldo : 0);
    return { ...r, ahorro: r.obj ? monto - b : 0, abono: b };
  }
  /* Solo se reparte lo que sobró en la cuenta; el efectivo queda para el mes siguiente. El efectivo con que cerró el mes es el de hoy sin lo que se movió
     después, así que consignar o retirar ya en el mes nuevo no cambia el reparto. Sin cuadre no se sabe dónde está la plata y se reparte todo. */
  function efectivoAl(D, f, H) {
    const p = plata(D, H); if (!p) return 0; let s = p.ef;
    for (const x of D.mov) if ((x.real || x.fecha) > f) { if (x.tipo === 'traslado') s += lugar(x.medio) === 'ef' ? x.monto : -x.monto; else { const e = mueve(x); if (e && e[0] === 'ef') s -= e[1]; } }
    return Math.max(0, s);
  }
  const porRepartir = (D, m, total, H) => { const v = total < 1000 ? 0 : Math.max(0, total - efectivoAl(D, fecha(m, 31), H)); return v < 1000 ? 0 : v; };
  function sobrantes(D, H) {
    const r = reglaSobra(D), l = []; if (!r) return l;
    for (let m = mesIni(D); m < mesDe(H); m = sumaMes(m, 1)) {
      if (r.pasa[m] || D.mov.some(x => x.sobra === m) || !D.mov.some(x => mesDe(x.fecha) === m)) continue;
      const total = cerrado(D, m).sobro, v = porRepartir(D, m, total, H); if (v) l.push({ m, total, monto: v, efectivo: total - v, ...partir(D, v, H) });
    }
    return l;
  }

  /* ---------- el mes ---------- */
  /* Un mes ya cerrado se calcula una sola vez mientras los datos no cambien: el arrastre y los sobrantes lo piden muchas veces. */
  const memo = new WeakMap();
  function cerrado(D, m) {
    const q = D.cfg || {}, clave = [D.mov.length, D.cfg, q.cuadre, q.sobra, q.reglas, D.obj, D.deuda, D.fijo]; let k = memo.get(D.mov);
    if (!k || k.clave.some((x, i) => x !== clave[i])) memo.set(D.mov, k = { clave, r: new Map() });
    if (!k.r.has(m)) k.r.set(m, mes(D, m, fecha(m, 31), 1)); return k.r.get(m);
  }
  /* La cuota de manejo solo cuenta si se usa la tarjeta: se activa con la primera compra del mes. Devuelve el día en que la cobran, o null si sigue dormida.
     Si esa compra fue después del corte, la cobran al mes siguiente: ese mes sigue apartada hasta que se anote el cobro. */
  const porUso = f => f.id === 'manejo' && !f.siempre;
  function cobroManejo(D, f, m) {
    const ant = sumaMes(m, -1), dia = f.dia || 1, G = D.mov.filter(x => x.tipo === 'gasto' && (x.medio === 'tarjeta' || x.fijoId === f.id) && (mesDe(x.fecha) === m || mesDe(x.fecha) === ant));
    const compra = z => G.reduce((a, x) => x.fijoId !== f.id && mesDe(x.fecha) === z && (!a || x.fecha < a) ? x.fecha : a, ''), a = activo(f, ant) ? compra(ant) : '', c = compra(m);
    if (a && diaDe(a) > dia && !G.some(x => x.fijoId === f.id && mesDe(x.fecha) === ant && x.fecha >= a)) return fecha(m, dia);
    return c ? fecha(diaDe(c) <= dia ? m : sumaMes(m, 1), dia) : G.some(x => x.fijoId === f.id && mesDe(x.fecha) === m) ? fecha(m, dia) : null;
  }
  function mes(D, m, hoyF, prof, trae) {
    D = reales(D, m); const prueba = enPrueba(D, m), corto = parcial(D, m);
    const R = reglasDe(D), H = hoyF || hoy(), act = mesDe(H);
    const M = D.mov.filter(x => mesDe(x.fecha) === m);
    const recibido = suma(M.filter(x => x.tipo === 'ingreso'), x => x.monto);
    let arrastre = 0;
    const p = sumaMes(m, -1), trasCorto = parcial(D, p); // lo que sobra del mes parcial siempre pasa: es la plata con la que se empezó
    const rs = reglaSobra(D), pasa = rs ? !!rs.pasa[p] : trasCorto; // con reparto activo pasa lo que no se reparte: el efectivo, o todo si se eligió dejarlo
    if (trae !== undefined) arrastre = trae;
    else if ((R.arrastrarSobrante || pasa || rs) && !enPrueba(D, p) && D.mov.some(x => mesDe(x.fecha) <= p)) {
      const v = cerrado(D, p);
      if (rs && v.sobro >= 0) arrastre = pasa ? v.sobro : Math.max(0, v.sobro - v.repartido - (D.mov.some(x => x.sobra === p) ? 0 : porRepartir(D, p, v.sobro, H)));
      else arrastre = rs ? R.arrastrarSobrante && !trasCorto ? v.libre : 0 : trasCorto ? Math.max(0, v.libre) : v.libre;
    }
    const base = R.contarEsperado && m >= act && !corto ? Math.max(recibido, R.ingresoEsperado || 0) : recibido;

    const gastosM = M.filter(x => x.tipo === 'gasto');
    const cuenta = g => !g.origen && (R.tarjetaAlComprar || g.medio !== 'tarjeta');

    /* objetivos: 'ahorro' y 'emergencia' se apartan; 'bolsa' se gasta desde su categoría */
    let deBolsas = 0;
    const objetivos = D.obj.filter(o => activo(o, m)).sort((a, b) => (a.orden || 0) - (b.orden || 0)).map(o => {
      const pct = pctEn(o.hist, m), meta = Math.round(base * pct / 100);
      if (o.tipo === 'bolsa') {
        const usado = suma(gastosM.filter(g => o.cat && g.cat === o.cat && cuenta(g) && !g.fijoId), g => g.monto);
        const cubierto = Math.min(usado, meta); deBolsas += cubierto;
        return { o, pct, meta, apartado: meta, falta: 0, reserva: meta, usado, queda: meta - usado, excede: Math.max(0, usado - meta) };
      }
      const apartado = suma(M.filter(x => x.tipo === 'aporte' && !x.sobra && x.objId === o.id), x => x.monto), a = prof ? {} : ahorro(D, o, m < act ? fecha(m, 31) : H);
      return { o, pct, meta, base, apartado, falta: Math.max(0, meta - apartado), reserva: Math.max(meta, apartado), ...a };
    });

    const prom = ritmo(D, m).v;
    const deudas = D.deuda.filter(d => activo(d, m)).map(d => {
      const caja = (d.tasas || []).length || (d.ajustes || []).length ? cajaDeuda(D, d, m < act ? fecha(m, 31) : H) : null, neto = c => Math.max(0, Math.round(c.ganado - (d.rBase || 0)));
      const bruto0 = saldoInicio(D, d, m), g1 = caja ? neto(caja) : 0, g0 = caja ? Math.min(g1, neto(cajaDeuda(D, d, fecha(sumaMes(m, -1), 31)))) : 0, ini = Math.max(0, bruto0 - g0), todo = abonosDe(D, d, m), abonado = todo - suma(M.filter(x => x.tipo === 'abono' && x.sobra && x.deudaId === d.id), x => x.monto), saldo = Math.max(0, bruto0 - g1 - todo), debes = caja ? Math.max(0, bruto0 - g1 - todo + caja.total) : saldo;
      const espera = corto && d.modo === 'plazo', cuota = prueba || espera ? 0 : cuotaDe(d, ini, m, base), falta = Math.max(0, Math.min(saldo, cuota - abonado));
      const vence = d.dia && !(corto && fecha(m, d.dia) < R.inicio) ? fecha(m, d.dia) : fecha(m, 31);
      const vencida = !prueba && d.modo === 'plazo' && d.plazo < H && saldo > 0;
      const atrasada = !vencida && m === act && !!d.dia && falta > 0 && H > vence;
      return { d, ini, abonado, todo, saldo, caja, debes, cuota, falta, reserva: Math.max(cuota, abonado), vence, vencida, atrasada, pct: d.modo === 'pct' ? pctEn(d.hist, m) : 0, prox: espera ? cuotaDe(d, saldo, sumaMes(m, 1), 0) : 0, proy: prof || prueba ? null : espera ? proyectar(D, d, sumaMes(m, 1), 0, prom) : proyectar(D, d, m, base, prom, ini, g1 - g0, caja) };
    }).filter(x => x.ini > 0 || x.abonado > 0 || x.caja && x.caja.total > 0);

    const mF = prueba ? mesDe(R.inicio) : m, dormidos = [], fijos = D.fijo.filter(f => activo(f, mF) && !(f.omitir && f.omitir[m]) && !(corto && fecha(m, f.dia || 1) < R.inicio && !gastosM.some(g => g.fijoId === f.id))).map(f => {
      const pagos = gastosM.filter(g => g.fijoId === f.id), vence = porUso(f) ? cobroManejo(D, f, mF) : fecha(mF, f.dia || 1); if (!vence) { dormidos.push(f); return null; }
      return { f, pagado: pagos.length > 0, pago: suma(pagos, g => g.monto), vence, vencido: !prueba && !pagos.length && m === act && vence < H };
    }).filter(Boolean).sort((a, b) => a.vence < b.vence ? -1 : 1);
    const fijosPend = prueba ? 0 : suma(fijos.filter(x => !x.pagado), x => x.f.monto);
    const fijosTotal = prueba ? 0 : suma(fijos, x => x.pagado ? x.pago : x.f.monto);

    const pagosTarjeta = R.tarjetaAlComprar ? 0 : suma(M.filter(x => x.tipo === 'pagotarjeta'), x => x.monto);
    const gastado = suma(gastosM.filter(cuenta), g => g.monto) - deBolsas + pagosTarjeta;
    /* lo apartado o abonado a una meta o deuda que ya se archivó sigue contando en su mes */
    const huerfano = (tipo, k, l) => suma(M.filter(x => x.tipo === tipo && !x.sobra && !l.includes(x[k])), x => x.monto);
    const rObj = suma(objetivos, x => x.reserva) + huerfano('aporte', 'objId', objetivos.map(x => x.o.id)), rDeu = suma(deudas, x => x.reserva) + huerfano('abono', 'deudaId', deudas.map(x => x.d.id));
    const bruto = base + arrastre - rObj - rDeu - (R.fijosDesdeInicio ? fijosPend : 0) - gastado, enBolsas = suma(objetivos.filter(x => x.o.tipo === 'bolsa'), x => Math.max(0, x.queda));
    const repartido = suma(M.filter(x => x.sobra), x => x.monto), delMes = bruto - Math.max(0, repartido - enBolsas);
    /* Con cuadre, lo libre de este mes sale de la plata real: efectivo más cuenta, menos lo que ya tiene dueño. En los meses pasados se suma lo que corrigió el cuadre. */
    const real = m === act && !prueba && !prof && plata(D, H), quita = real && {
      tarjeta: R.tarjetaAlComprar ? real.tarjeta : 0, apartar: suma(objetivos, x => x.falta), deudas: suma(deudas, x => x.falta), fijos: R.fijosDesdeInicio ? fijosPend : 0, bolsas: enBolsas,
      sobra: suma(sobrantes(D, H), x => x.monto), luego: suma(D.mov.filter(x => x.tipo === 'ingreso' && mesDe(x.fecha) > act), x => x.monto)
    };
    const ajuste = real ? real.total + base - recibido - suma(Object.values(quita)) - delMes : prueba ? 0 : ajusteMes(D, m), libre = delMes + ajuste, sobro = bruto + enBolsas + ajuste;


    const dias = m === act ? diasMes(m) - diaDe(H) + 1 : m > act ? diasMes(m) : 0;
    const diario = dias > 0 && libre > 0 ? Math.floor(libre / dias) : 0;
    const compromisos = suma(objetivos, x => x.meta) + suma(deudas, x => x.cuota) + fijosTotal;
    const pctComp = base > 0 ? compromisos / base * 100 : (compromisos > 0 ? Infinity : 0);
    const sumaPct = suma(objetivos, x => x.pct) + suma(deudas, x => x.pct);

    const porMarca = { necesidad: 0, gusto: 0 }; for (const g of gastosM) porMarca[marcaDe(g)] += g.monto;
    return {
      m, hoy: H, prueba, parcial: corto, actual: m === act, futuro: m > act, base, recibido, arrastre, objetivos, deudas, fijos, dormidos, fijosPend, fijosTotal,
      gastado, gastoTotal: suma(gastosM, g => g.monto), gastadoHoy: suma(gastosM.filter(g => g.fecha === H), g => g.monto),
      rObj, rDeu, rFij: R.fijosDesdeInicio ? fijosPend : 0, libre, repartido, sobro, ajuste, plata: real || null, quita: quita || null, diario, dias, exceso: libre < 0 ? -libre : 0,
      falta: libre < 0 && libre + suma(gastosM.filter(x => cuenta(x) && !x.fijoId), x => x.monto) < 0, // en rojo aun sin gastar: no alcanza para lo que ya tiene dueño
     
      compromisos, pctComp, sumaPct, porMarca, prom, nMov: M.length,
      aportado: suma(M.filter(x => x.tipo === 'aporte'), x => x.monto), abonado: suma(M.filter(x => x.tipo === 'abono'), x => x.monto),
      pctGastado: base > 0 ? gastado / base * 100 : 0
    };
  }

  /* saldo libre al cierre de cada día; los días futuros se proyectan gastando el diario */
  function serie(D, m, H) {
    const n = diasMes(m), act = mesDe(H), fin = m < act ? n : m > act ? 0 : diaDe(H), out = [];
    const M = { ...D, mov: D.mov.filter(x => mesDe(x.fecha) !== m) }, dm = D.mov.filter(x => mesDe(x.fecha) === m), trae = fin ? mes(D, m, H, 1).arrastre : 0;
    for (let i = 1; i <= fin; i++) { const f = fecha(m, i); out.push(mes({ ...M, mov: M.mov.concat(dm.filter(x => x.fecha <= f)) }, m, f, 1, trae).libre); }
    if (m === act && out.length && D.cfg && D.cfg.cuadre) { const d = mes(D, m, H).libre - out[out.length - 1]; for (let i = 0; i < out.length; i++) out[i] += d; }
    const ult = out.length ? out[out.length - 1] : 0;
    for (let i = fin + 1; i <= n; i++) out.push(Math.max(0, ult) * (n - i) / Math.max(1, n - fin));
    return { valores: out, hasta: fin, n };
  }
  function gastoDiario(D, m, filtro) {
    const v = Array(diasMes(m)).fill(0); D = reales(D, m);
    for (const x of D.mov) if (x.tipo === 'gasto' && mesDe(x.fecha) === m && (!filtro || filtro(x))) v[diaDe(x.fecha) - 1] += x.monto;
    return v;
  }

  /* ---------- tarjeta: control, no deuda ---------- */
  function tarjeta(D, H) {
    const t = D.cfg && D.cfg.tarjeta; if (!t || !t.activa) return null; D = reales(D, mesDe(H));
    const compras = D.mov.filter(x => x.tipo === 'gasto' && x.medio === 'tarjeta'), pagado = suma(D.mov.filter(x => x.tipo === 'pagotarjeta'), x => x.monto);
    const total = suma(compras, x => x.monto) - pagado, listo = !!(t.corte && t.pago);
    if (!listo) return { t, listo, total: Math.max(0, total), extracto: 0, ciclo: Math.max(0, total) };
    const corteDe = f => { const m = mesDe(f), c = fecha(m, t.corte); return f <= c ? c : fecha(sumaMes(m, 1), t.corte); };
    const pagoDe = c => { const m = mesDe(c), p = fecha(m, t.pago); return p > c ? p : fecha(sumaMes(m, 1), t.pago); };
    const prox = corteDe(H), ultimo = fecha(sumaMes(mesDe(prox), -1), t.corte);
    const cerradas = suma(compras.filter(x => x.fecha <= ultimo), x => x.monto);
    const extracto = Math.max(0, cerradas - pagado), limite = pagoDe(ultimo);
    return { t, listo, total: Math.max(0, total), extracto, ciclo: Math.max(0, total - extracto), corte: prox, ultimo, limite, dias: difDias(H, limite), vencida: extracto > 0 && H > limite, proxPago: pagoDe(prox) };
  }

  /* ---------- avisos ---------- */
  function avisos(D, c, H) {
    const l = [];
    if (c.actual) {
      if (c.base > 0 && c.pctComp > 100) l.push({ t: 'sobre', n: 3, exceso: c.compromisos - c.base });
      else if (c.sumaPct > 100) l.push({ t: 'sobrepct', n: 3 });
      for (const x of c.deudas) if (x.vencida) l.push({ t: 'vencida', n: 3, x }); else if (x.atrasada) l.push({ t: 'atrasada', n: 2, x });
      const k = c.prueba ? null : tarjeta(D, H);
      if (k && k.listo && k.extracto > 0 && (k.vencida || k.dias <= 5)) l.push({ t: 'tarjeta', n: k.vencida ? 3 : 2, k });
      for (const x of c.fijos) if (x.vencido) l.push({ t: 'fijo', n: 1, x });
    }
    return l.sort((a, b) => b.n - a.n);
  }

  /* ---------- cierre ---------- */
  function cierre(D, m, H) {
    const ant = sumaMes(m, -1), c = mes(D, m, H), a = mes(enPrueba(D, m) || !(enPrueba(D, ant) || parcial(D, ant)) ? D : { ...D, mov: [] }, ant, H);
    const ga = c.nMov ? grupos(D, m) : {}, gb = a.nMov ? grupos(D, ant) : {}, lista = Object.values(ga).map(x => ({ ...x, antes: gb[x.k] ? gb[x.k].v : 0 })).sort((x, y) => y.v - x.v);
    const mil = x => Math.max(1000, Math.round(x / 1000) * 1000);
    let ajuste = null;
    const cumplio = c.objetivos.every(o => o.falta <= 0), sube = lista.filter(x => !x.fijoId && x.antes > 0 && x.v > x.antes * 1.15 && x.v - x.antes >= 15000).sort((x, y) => (y.v - y.antes) - (x.v - x.antes))[0];
    const gusto = c.porMarca.gusto, nGusto = reales(D, m).mov.filter(g => g.tipo === 'gasto' && mesDe(g.fecha) === m && marcaDe(g) === 'gusto').length;
    const ahorro = c.objetivos.find(o => o.o.tipo !== 'bolsa');
    if (c.prueba || c.parcial) ajuste = null;
    else if (c.base > 0 && c.libre + c.repartido >= c.base * .04 && cumplio && ahorro && c.pctComp < 95) {
      const mas = Math.max(1, Math.min(5, Math.floor((c.libre + c.repartido) / c.base * 50)));
      ajuste = { tipo: 'pct', obj: ahorro.o, de: ahorro.pct, a: ahorro.pct + mas, sobra: c.libre + c.repartido };
    } else if (c.base > 0 && gusto >= c.base * .1) ajuste = { tipo: 'gusto', v: gusto, n: nGusto, tope: mil(gusto * .8) };
    else if (sube) ajuste = { tipo: 'sube', g: sube, v: sube.v, antes: sube.antes, tope: mil(sube.antes) };
    else { const x = lista.find(x => !x.fijoId); if (x) ajuste = { tipo: 'mayor', g: x, v: x.v, tope: mil(x.v * .85) }; }
    return { c, a, grupos: lista, ajuste, hayAntes: a.nMov > 0 };
  }

  /* ---------- trayectos ---------- */
  /* D.viaje guarda un documento por semana, con id = el lunes: {v: valor por trayecto, r: {persona: {'dt': 1 | id del ingreso}}}.
     d va de 0 a 4, lunes a viernes; t de 0 a 3: mañana ida, mañana vuelta, tarde ida, tarde vuelta.
     Al cobrar, la marca guarda el id del ingreso. Si ese ingreso se borra, el trayecto vuelve a quedar por cobrar. */
  const sumaDias = (f, n) => new Date(Date.parse(f + 'T00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const lunes = f => sumaDias(f, -((new Date(f + 'T00:00Z').getUTCDay() + 6) % 7));
  function trayectos(D, H) {
    const t = D.cfg && D.cfg.trayectos; if (!t || !(t.personas || []).length) return null;
    const pagos = new Set(D.mov.filter(x => x.tipo === 'ingreso').map(x => x.id)), L = lunes(H), pagado = z => typeof z === 'string' && pagos.has(z);
    const semanas = (D.viaje || []).map(w => {
      const por = {}; for (const p in w.r || {}) { const l = Object.entries(w.r[p]), f = l.filter(([, z]) => !pagado(z)), dias = [0, 0, 0, 0, 0]; for (const [k] of f) dias[+k[0]]++; por[p] = { n: l.length, faltan: f.length, debe: f.length * (w.v || 0), dias }; }
      return { id: w.id, viernes: sumaDias(w.id, 4), por, n: suma(Object.values(por), x => x.n) };
    }).sort((a, b) => a.id < b.id ? -1 : 1);
    /* cada persona lleva su cuenta: qué semanas debe y desde cuándo se le puede cobrar */
    const personas = t.personas.map(p => { const l = semanas.filter(w => w.por[p.id] && w.por[p.id].debe > 0).map(w => ({ id: w.id, viernes: w.viernes, ...w.por[p.id] })); return { ...p, semanas: l, debe: suma(l, w => w.debe), faltan: suma(l, w => w.faltan), listo: l.some(w => w.viernes <= H) }; });
    return { t, pagado, semanas, personas, semana: semanas.find(w => w.id === L) || { id: L, viernes: sumaDias(L, 4), por: {}, n: 0 }, debe: suma(personas, p => p.debe) };
  }
  /* el ingreso cuenta en el mes en que termina la semana: si se cobra antes de ese viernes y el viernes cae en otro mes, se guarda con esa fecha */
  const fechaCobro = (l, H) => { const v = l.map(w => w.viernes).sort().pop(); return v && mesDe(v) > mesDe(H) ? v : H; };

  /* ---------- inversión ---------- */
  /* D.inv guarda los bloques desde el mes ancla, uno por mes. La ganancia no es ingreso hasta que se registra un retiro. */
  function inversion(D, H) {
    const v = D.inv; if (!v || !v.url || !v.mes || !v.filas) return null; const R = reglasDe(D);
    const lista = v.filas.map((f, i) => {
      const m = sumaMes(v.mes, i), a = i ? v.filas[i - 1] : v.previa, copia = !!a && f.p !== 0 && a.p === f.p && a.u === f.u, vence = fecha(m, 30); // un bloque recién copiado trae los números del anterior
      const movs = D.mov.filter(x => x.tipo === 'ingreso' && x.inv === m), retiro = suma(movs, x => x.monto);
      return { m, deposito: f.d, usd: copia ? 0 : f.u, pesos: copia ? 0 : f.p, copia, vence, retiro, hecho: movs.length > 0 || !!(v.sinRetiro && v.sinRetiro[m]) };
    }).filter(x => x.m >= mesDe(R.inicio));
    return { lista, camino: lista.find(x => !x.hecho && x.vence > H) || null, listas: lista.filter(x => !x.hecho && x.vence <= H && x.pesos > 0), ts: v.ts || 0, error: v.error || '' };
  }

  raiz.Calc = { REGLAS, dos, mesDe, diaDe, diasMes, sumaMes, difMes, difDias, fecha, hoy, suma, pctEn, activo, reglasDe, enPrueba, parcial, mesIni, primerMes, saldoInicio, cuotaDe, proyectar, ingresosDe, ingresoPromedio, mes, serie, gastoDiario, tarjeta, avisos, cierre, inversion, ahorro, reglaSobra, partir, sobrantes, marcaDe, normal, sumaDias, lunes, trayectos, fechaCobro, cajaDeuda, llegada, ritmo, plata, ajusteMes, efectivoAl };
  if (typeof module !== 'undefined') module.exports = raiz.Calc;
})(typeof window !== 'undefined' ? window : globalThis);
