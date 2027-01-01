/* Mis Finanzas 2027: vistas, hojas y guardado. El cálculo vive en calc.js y los dibujos en formas.js. */
{
const C = Calc, F = Formas, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app'), hoja = $('#hoja'), raiz = document.documentElement, calmado = matchMedia('(prefers-reduced-motion:reduce)');
/* La misma app corre como página en Claude o instalada en el teléfono (almacen.js define Plataforma). */
const PL = window.Plataforma || window.claude, LOCAL = !!PL?.local, ENLACE = '';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const I = (n, c = '') => `<svg class="i ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const miles = n => String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const P = n => (n < 0 ? '-$' : '$') + miles(n);
const N = (n, c = '') => `<span class="n ${c}">${P(n)}</span>`;
const corto = n => Math.abs(n) >= 1e6 ? (n < 0 ? '-' : '') + '$' + (Math.abs(n) / 1e6).toFixed(Math.abs(n) >= 1e7 ? 0 : 1).replace('.', ',').replace(',0', '') + ' M' : Math.abs(n) >= 1000 ? (n < 0 ? '-' : '') + '$' + miles(Math.abs(n) / 1000) + ' mil' : P(n);
const MES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' '), DIA = 'domingo lunes martes miércoles jueves viernes sábado'.split(' ');
const may = s => s[0].toUpperCase() + s.slice(1), nMes = m => MES[+m.slice(5, 7) - 1], mesLargo = m => may(nMes(m)) + ' ' + m.slice(0, 4);
const fLarga = f => C.diaDe(f) + ' de ' + nMes(f) + (f.slice(0, 4) !== C.hoy().slice(0, 4) ? ' de ' + f.slice(0, 4) : '');
const fDia = f => { const d = C.difDias(f, C.hoy()); return d === 0 ? 'Hoy' : d === 1 ? 'Ayer' : d === -1 ? 'Mañana' : may(DIA[new Date(f + 'T12:00Z').getUTCDay()]) + ' ' + fLarga(f); };
const pl = (n, u, v) => n + ' ' + (n === 1 ? u : v || u + 's');
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const num = s => +String(s ?? '').replace(/\D/g, '') || 0;

const CATS = [['comida', 'Comida', 'fork-knife'], ['transporte', 'Transporte', 'bus'], ['recreacion', 'Recreación', 'confetti'], ['gym', 'Gym y suplementos', 'barbell'], ['suscripciones', 'Suscripciones', 'arrows-clockwise'], ['estudio', 'Estudio', 'book-open'], ['ropa', 'Ropa', 't-shirt'], ['salud', 'Salud', 'heartbeat'], ['otros', 'Otros', 'dots-three-circle']].map(([id, n, i]) => ({ id, n, i }));
const MEDIOS = [['efectivo', 'Efectivo', 'money'], ['debito', 'Cuenta de ahorros', 'bank'], ['tarjeta', 'Tarjeta de crédito', 'credit-card']].map(([id, n, i]) => ({ id, n, i }));
const TEMAS = [['grafito', 'Grafito'], ['amanecer', 'Amanecer'], ['paramo', 'Páramo'], ['nevado', 'Nevado'], ['laguna', 'Laguna'], ['orquidea', 'Orquídea'], ['guayacan', 'Guayacán'], ['volcan', 'Volcán'], ['cafetal', 'Cafetal'], ['condor', 'Cóndor']];
const MARCAS = [['necesidad', 'Necesidad'], ['gusto', 'Gusto']];

const D = { mov: [], obj: [], deuda: [], fijo: [], viaje: [], cfg: {}, inv: {} };
const S = { vista: 'inicio', mes: C.mesDe(C.hoy()), filtro: 'todos', busca: '', dia: 0, orden: 'interes', avisos: false };
const listo = new Set(); let db = null, fase = 'cargando', ultimo = '', previo = null, borrar = null;
/* las categorías ya no se eligen: solo dan nombre a los gastos viejos sin descripción e ícono a los fijos que la tenían */
const cat = id => (D.cfg.cats || []).find(c => c.id === id) || CATS.find(c => c.id === id) || { id, n: 'Gasto', i: 'receipt' };
const tj = () => D.cfg.tarjeta?.activa ? D.cfg.tarjeta : null, nTj = () => D.cfg.tarjeta?.nombre || 'Nu';
const medios = () => MEDIOS.filter(m => m.id !== 'tarjeta' || tj()), medioId = id => id === 'efectivo' || id === 'tarjeta' && tj() ? id : 'debito', medio = id => id ? MEDIOS.find(m => m.id === (id === 'transferencia' ? 'debito' : id))?.n || '' : '';
const LUGARES = MEDIOS.slice(0, 2), lugarId = id => id === 'efectivo' ? id : 'debito', ultimoLugar = () => lugarId([...D.mov].filter(x => x.tipo === 'ingreso' && x.medio).sort(orden)[0]?.medio), conCaja = o => (o?.tasas || []).length > 0;
const iFijo = f => f.id === 'manejo' ? 'credit-card' : cat(f.cat).i, iMedio = id => MEDIOS.find(m => m.id === medioId(id)).i;
const act = () => C.mesDe(C.hoy()), ancho = () => Math.min(innerWidth, 520);
const calculo = (m = S.mes, d = D) => C.mes(d, m, C.hoy());
/* ini: primer día que cuenta. mesPlan: primer mes completo, desde donde corren cuotas y cuota de manejo */
const ini = () => C.reglasDe(D).inicio, mesPlan = () => { const p = C.primerMes(D); return act() < p ? p : act(); }, pruebas = () => D.mov.filter(x => x.fecha < ini());

/* ---------- guardado ---------- */
const COL = ['mov', 'obj', 'deuda', 'fijo', 'viaje', 'cfg'];
const leer = (c, id) => id === 'inversion' ? (D.inv.url ? D.inv : null) : c === 'cfg' ? (Object.keys(D.cfg).length ? D.cfg : null) : D[c].find(x => x.id === id) || null;
const limpio = o => JSON.parse(JSON.stringify(o, (k, v) => v === undefined ? undefined : v));
async function una(o, otra) {
  const r = db.doc(o.c + '/' + o.id);
  try { if (o.d) { const x = limpio(o.d); delete x.id; await r.set(x); } else await r.delete(); }
  catch (e) { if (e?.code === 'unavailable' && !otra) { await new Promise(z => setTimeout(z, 500 + Math.random() * 600)); return una(o, 1); } throw e; }
}
async function escribir(ops, msg, sinVuelta) {
  if (!db) { avisar(LOCAL ? 'No pude abrir el almacenamiento del teléfono. No se guardó.' : 'No hay conexión con tu base de datos. No se guardó.'); return false; }
  const antes = ops.map(o => ({ c: o.c, id: o.id, d: leer(o.c, o.id) }));
  if (msg) avisar(msg, sinVuelta ? null : ['Deshacer', () => escribir(antes, 'Listo, deshecho', true)]);
  try { await Promise.all(ops.map(o => una(o))); return true; }
  catch (e) { avisar(e?.code === 'quota_exceeded' ? LOCAL ? 'El teléfono no tiene espacio. Libera algo e inténtalo otra vez.' : 'La base está llena. Exporta y borra datos viejos.' : LOCAL ? 'No se guardó. Revisa el espacio del teléfono.' : 'No se guardó. Revisa tu conexión.', ['Reintentar', () => escribir(ops, msg, sinVuelta)]); return false; }
}
const cfg = (p, msg) => escribir([{ c: 'cfg', id: 'ajustes', d: { ...D.cfg, ...p } }], msg);
const guardaInv = (p, msg) => escribir([{ c: 'cfg', id: 'inversion', d: { ...D.inv, ...p } }], msg);
const regla = (k, v) => cfg({ reglas: { ...(D.cfg.reglas || {}), [k]: v } });

let tAviso; function avisar(t, acc) {
  const a = $('#aviso'); clearTimeout(tAviso);
  a.innerHTML = `<span>${esc(t)}</span>` + (acc ? `<button class="b c" type="button">${acc[0]}</button>` : ''); a.classList.add('ve');
  if (acc) $('button', a).onclick = () => { a.classList.remove('ve'); acc[1](); };
  tAviso = setTimeout(() => a.classList.remove('ve'), acc ? 6500 : 3800);
}

/* ---------- piezas ---------- */
const seg = (g, ops, v) => `<div class="seg" role="group" aria-label="${g[1]}" style="--k:${ops.length};--p:${Math.max(0, ops.findIndex(o => o[0] === v))}">${ops.map(([k, t]) => `<button type="button" data-a="${g[0]}" data-v="${k}" aria-pressed="${k === v}">${t}</button>`).join('')}</div>`;
const moverSeg = (el, v) => { const s = el.closest('.seg'), b = $$('button', s); s.style.setProperty('--p', b.findIndex(x => x.dataset.v === v)); b.forEach(x => x.setAttribute('aria-pressed', x.dataset.v === v)); };
const vacio = (t, b) => `<div class="vacio"><p>${t}</p>${b || ''}</div>`;
const bt = (a, t, o = {}) => `<button type="button" class="b ${o.c || ''}" data-a="${a}" ${o.id ? `data-id="${esc(o.id)}"` : ''} ${o.v ? `data-v="${esc(o.v)}"` : ''}>${o.i ? I(o.i, 's') : ''}${t}</button>`;
const barraMes = (extra = '') => `<div class="barra"><button class="mes toca" data-a="meses">${mesLargo(S.mes)} ${I('caret-down', 's')}</button><div style="display:flex">${extra}<button class="redondo" data-ir="ajustes" aria-label="Ajustes">${I('gear-six')}</button></div></div>`;
const ejeMes = n => `<div class="ejes" aria-hidden="true"><span>1</span><span>${Math.round(n / 2)}</span><span>${n}</span></div>`;

function filaMov(x) {
  const o = D.obj.find(z => z.id === (x.objId || x.origen)), d = D.deuda.find(z => z.id === x.deudaId), f = D.fijo.find(z => z.id === x.fijoId);
  const [ic, t, s] = x.tipo === 'gasto' ? [f ? iFijo(f) : x.origen ? 'flag-pennant' : iMedio(x.medio), x.nota || f?.nombre || cat(x.cat).n, [f ? 'Gasto fijo' : C.marcaDe(x) === 'gusto' ? 'Gusto' : 'Necesidad', x.origen ? 'De ' + (o?.nombre || 'ahorro') : medio(x.medio)].filter(Boolean).join(', ')]
    : x.tipo === 'ingreso' ? [x.viaje ? 'car' : 'arrow-down-left', x.nota || 'Ingreso', x.medio ? 'Recibido, ' + medio(x.medio) : 'Recibido'] : x.tipo === 'aporte' ? ['flag-pennant', o?.nombre || 'Ahorro', x.sobra ? x.nota : 'Apartado'] : x.tipo === 'abono' ? ['hand-coins', d?.nombre || 'Deuda', x.sobra ? x.nota : conCaja(d) ? 'A la cajita de la deuda' : 'Abono a deuda'] : x.tipo === 'entrega' ? ['hand-coins', 'Le pagaste a ' + (d?.nombre || 'tu deuda'), 'Salió de su cajita'] : x.tipo === 'traslado' ? ['arrows-clockwise', x.medio === 'efectivo' ? 'De efectivo a la cuenta' : 'De la cuenta a efectivo', 'Entre tus cuentas, no es gasto'] : ['credit-card', 'Pago de ' + nTj(), 'No cuenta como gasto'];
  return `<li><button class="it toca" data-a="editar" data-id="${x.id}"><span class="ic">${I(ic)}</span><span><b>${esc(t)}</b><small>${x.fecha < ini() ? 'De prueba, no cuenta' : esc(s)}</small></span><span class="n ${x.tipo === 'ingreso' ? 'mas' : ''}">${x.tipo === 'ingreso' ? '+' : ''}${P(x.monto)}</span></button></li>`;
}

/* ---------- inicio ---------- */
const pct2 = x => String(x).replace('.', ',') + '%';
const repartoTxt = r => r.obj && r.deuda && r.pct > 0 && r.pct < 100 ? `${r.pct}% a ${esc(r.obj.nombre)} y ${100 - r.pct}% a ${esc(r.deuda.nombre)}` : `todo a ${esc((r.pct ? r.obj : r.deuda).nombre)}`;
const destinoSobra = c => { const r = C.reglaSobra(D); return r ? c.plata ? `Lo que sobre en la cuenta va ${repartoTxt(r)}. El efectivo queda para ${nMes(C.sumaMes(c.m, 1))}.` : `Lo que sobre va ${repartoTxt(r)}.` : c.parcial || C.reglasDe(D).arrastrarSobrante ? `Lo que sobre pasa a ${nMes(C.sumaMes(c.m, 1))}.` : ''; };
function cabecera(c) {
  const hay = c.base > 0 || c.arrastre > 0 || !!c.plata && c.libre > 0, e = c.prueba && c.base <= 0 ? 'prueba' : !c.actual ? 'pasadoMes' : hay && c.libre < 0 ? 'pasado' : hay ? 'bien' : c.parcial ? 'arranque' : 'sin'; let q, v, p, b = '';
  const pide = bt('puedo', '¿Puedo comprarlo?', { c: 'c', i: 'calculator' });
  if (e === 'bien') { q = 'Puedes gastar hoy'; v = c.diario; p = `Quedan ${N(c.libre)} libres para ${pl(c.dias, 'día')}${c.gastadoHoy ? `. Hoy llevas ${P(c.gastadoHoy)}` : ''}.${c.parcial || c.dias <= 5 ? ` ${destinoSobra(c)}` : ''}`; b = pide; }
  else if (e === 'arranque') { q = 'Llevas gastado'; v = c.gastoTotal; p = `Cuentas desde el ${fLarga(ini())}. Pon la plata que tienes hoy y te digo cuánto puedes gastar por día.`; b = bt('saldo', 'Poner lo que tengo', { c: 'c p' }); }
  else if (e === 'pasado') { const k = Math.min(.95, c.sumaPct / 100), bolsa = C.suma(c.objetivos.filter(o => o.o.tipo === 'bolsa'), o => Math.max(0, o.queda)); q = c.falta ? 'Te faltan este mes' : 'Te pasaste este mes por'; v = c.exceso; p = `${c.falta ? 'Lo que tienes no cubre lo que ya está comprometido. ' : ''}Para volver a cero te falta recibir ${N(Math.ceil(c.exceso / (1 - k) / 100) * 100)}${bolsa ? `. En tu bolsa aún hay ${P(bolsa)}` : ''}. Quedan ${pl(c.dias, 'día')}.`; b = bt('ingreso', 'Registrar ingreso', { c: 'c p' }) + bt('puedo', '¿Puedo comprarlo?', { c: 'c' }); }
  else if (e === 'prueba') { q = 'Gastos de prueba'; v = c.gastoTotal; p = `${may(nMes(c.m))} es para probar. Tus cuentas empiezan de cero el ${fLarga(ini())}: nada de esto pasa a metas, deudas ni tarjeta.`; b = c.nMov ? bt('borrarPruebas', 'Borrar las pruebas', { c: 'c', i: 'trash' }) : bt('nuevo', 'Probar con un gasto', { c: 'c p' }); }
  else if (e === 'sin') { q = 'Aún no recibes ingresos este mes'; v = 0; p = c.compromisos + c.gastado > 0 ? `Ya tienes ${N(c.compromisos + c.gastado)} entre fijos, cuotas y gastos de ${nMes(c.m)}.` : 'Registra lo primero que recibas y la app te dice cuánto apartar.'; b = bt('ingreso', 'Registrar ingreso', { c: 'c p' }); }
  else { const so = c.repartido ? c.sobro : c.libre; q = c.futuro ? `${may(nMes(c.m))} aún no empieza` : so < 0 ? c.falta ? `Te faltaron en ${nMes(c.m)}` : `Te pasaste en ${nMes(c.m)} por` : `Te sobraron en ${nMes(c.m)}`; v = Math.abs(so); p = `Recibiste ${N(c.recibido)} y gastaste ${N(c.gastoTotal)}.${c.repartido ? ` Repartiste ${P(c.repartido)}${c.libre > 0 ? ` y ${P(c.libre)} pasaron a ${nMes(C.sumaMes(c.m, 1))}` : ''}.` : ''}`; b = bt('ir', 'Ver el cierre', { c: 'c', v: 'cierre' }) + bt('mesActual', 'Volver a hoy', { c: 'c' }); }
  const s = C.serie(D, c.m, C.hoy()), w = ancho(), x = z => c.base ? Math.min(1, z / c.base * 2.1) : .12;
  const alt = `Paisaje de ${nMes(c.m)}: el terreno es tu dinero libre día a día y las montañas, lo que ya apartaste`;
  const pa = { id: 'h', w, valores: s.valores, hoy: Math.max(1, s.hasta), tope: c.base * .55, sem: c.m, alt, capas: [{ k: 'fij', peso: x(c.fijosTotal) }, { k: 'deu', peso: x(c.rDeu) }, { k: 'obj', peso: x(c.rObj) }] };
  return { e, v, serie: s, pa, html: `<header class="cielo">${barraMes()}<p class="q">${q}</p><p class="cifra" data-max="76" data-cifra="${v}">${P(v)}</p>${F.paisaje(pa)}</header><div class="suelo"><p>${p}</p><div class="bs">${b}</div></div>` };
}

function textoAviso(a) {
  const x = a.x;
  switch (a.t) {
    case 'sobre': return ['warning-circle', 'Comprometiste más de lo que recibes', `Metas, deudas y fijos superan tus ingresos por ${P(a.exceso)}`, bt('ir', 'Ajustar', { c: 'c', v: 'plan' })];
    case 'sobrepct': return ['warning-circle', 'Tus porcentajes suman más de 100%', 'Baja alguno para que alcance', bt('ir', 'Ajustar', { c: 'c', v: 'plan' })];
    case 'vencida': return ['calendar-blank', `El plazo de ${esc(x.d.nombre)} ya pasó`, `Faltan ${P(x.saldo)}. Abona o cambia la fecha`, bt('abonar', 'Abonar', { c: 'c', id: x.d.id })];
    case 'atrasada': return ['calendar-blank', `La cuota de ${esc(x.d.nombre)} era el ${fLarga(x.vence)}`, `Faltan ${P(x.falta)}`, bt('abonar', 'Abonar', { c: 'c', id: x.d.id })];
    case 'tarjeta': return ['credit-card', a.k.vencida ? `El pago de ${esc(nTj())} venció el ${fLarga(a.k.limite)}` : `Paga ${esc(nTj())} hasta el ${fLarga(a.k.limite)}`, `${P(a.k.extracto)} del extracto${a.k.vencida ? '' : a.k.dias ? `, ${pl(a.k.dias, 'día')}` : ', es hoy'}`, bt('pagarTarjeta', 'Pagar', { c: 'c' })];
    case 'fijo': return ['receipt', x.f.medio === 'tarjeta' ? `¿Ya te cobraron ${esc(x.f.nombre)}?` : `¿Ya pagaste ${esc(x.f.nombre)}?`, `${P(x.f.monto)}, era el ${fLarga(x.vence)}`, bt('pagarFijo', 'Sí', { c: 'c', id: x.f.id })];
    case 'cuadre': return ['scales', x ? 'Toca el cuadre de la semana' : '¿Cuánto tienes hoy?', x ? 'Un minuto para ver si falta algo por anotar' : 'Efectivo y cuenta por separado', bt('cuadre', x ? 'Cuadrar' : 'Poner', { c: 'c' })];
    case 'caja': return ['coins', `¿Dónde guardas lo de ${esc(x.d.nombre)}?`, 'Si está en una cajita, también suma rendimientos', bt('preguntaCaja', 'Elegir', { c: 'c' })];
    case 'cobro': return ['car', `${esc(x.n)} te debe ${P(x.debe)}`, pl(x.faltan, 'trayecto'), bt('cobrar', 'Cobrar', { c: 'c', id: x.id })];
    case 'ganancia': return ['chart-line-up', `Tu ganancia de ${nMes(x.m)} ya está`, `${P(x.pesos)}. Dime cuánto retiras`, bt('retirar', 'Retirar', { c: 'c', v: x.m })];
    case 'sobra': return ['coins', `Te sobraron ${P(x.total)} en ${nMes(x.m)}`, (x.efectivo ? 'De la cuenta: ' : '') + [x.ahorro && `${P(x.ahorro)} para ${esc(x.obj.nombre)}`, x.abono && `${P(x.abono)} para ${esc(x.deuda.nombre)}`].filter(Boolean).join(' y ') + (x.efectivo ? `. Los ${P(x.efectivo)} en efectivo quedan para ${nMes(act())}` : ''), bt('repartirSobra', 'Repartir', { c: 'c', v: x.m })];
    case 'prueba': return ['flag-pennant', `${may(nMes(act()))} es de prueba`, `El ${fLarga(ini())} empiezas de cero`, bt('borrarPruebas', 'Borrar', { c: 'c' })];
    case 'limpiar': return ['trash', `Queda${a.k === 1 ? '' : 'n'} ${pl(a.k, 'movimiento')} de prueba`, a.k === 1 ? 'No cuenta. Bórralo cuando quieras' : 'No cuentan. Bórralos cuando quieras', bt('borrarPruebas', 'Borrar', { c: 'c' })];
    case 'copia': return ['download-simple', a.hace ? `Tu última copia fue hace ${pl(a.hace, 'día')}` : 'Aún no tienes copia de seguridad', 'Si borras la app, los datos se pierden', bt('copia', 'Guardar', { c: 'c' })];
    case 'cierre': return ['mountains', `${may(nMes(a.m))} quedó cerrado`, 'Mira en qué se fue y qué ajustar', bt('verCierre', 'Ver', { c: 'c', v: a.m })];
  }
}
function bloqueAvisos(c) {
  if (!c.actual) return ''; const l = C.avisos(D, c, C.hoy()), k = pruebas().length, ant = C.sumaMes(c.m, -1);
  if (c.prueba && c.base > 0) l.unshift({ t: 'prueba', n: 0 }); else if (!c.prueba && k) l.push({ t: 'limpiar', n: 0, k });
  if (ant >= C.mesDe(ini()) && D.cfg.cierreVisto !== ant && D.mov.some(x => C.mesDe(x.fecha) === ant && x.fecha >= ini())) l.push({ t: 'cierre', n: 0, m: ant });
  if (LOCAL && !c.prueba && D.mov.length >= 8) { const h = D.cfg.copia ? C.difDias(D.cfg.copia, C.hoy()) : 0; if (!D.cfg.copia || h >= 14) l.push({ t: 'copia', n: 0, hace: h }); }
  if (!c.prueba) for (const x of C.sobrantes(D, C.hoy()).slice(0, 1)) l.unshift({ t: 'sobra', n: 0, x });
  if (!c.prueba && !primeraVez()) { const p = C.plata(D, C.hoy()), k = sinCaja(); if (k) l.unshift({ t: 'caja', n: 0, x: k }); if (!p || p.toca) l.unshift({ t: 'cuadre', n: 0, x: p }); }
  for (const x of (C.trayectos(D, C.hoy())?.personas || []).filter(p => p.listo).reverse()) l.unshift({ t: 'cobro', n: 0, x });
  for (const x of C.inversion(D, C.hoy())?.listas || []) l.unshift({ t: 'ganancia', n: 0, x });
  if (!l.length) return ''; const v = S.avisos ? l : l.slice(0, 3);
  return `<section class="avisos" aria-label="Avisos">${v.map(a => { const [i, t, s, b] = textoAviso(a); return `<div class="aviso ${a.n >= 3 ? 'f' : ''}">${I(i)}<p><b>${t}</b><span>${s}</span></p>${b}</div>`; }).join('')}${l.length > 3 && !S.avisos ? `<button class="enlace" data-a="masAvisos">Ver ${pl(l.length - 3, 'aviso')} más</button>` : ''}</section>`;
}
function partes(c) {
  const l = [['obj', c.rObj], ['fij', c.rFij], ['deu', c.rDeu], ['gas', c.gastado], ['lib', Math.max(0, c.libre)]].filter(x => x[1] > 0), t = C.suma(l, x => x[1]) || 1;
  return `<div class="partes" aria-hidden="true">${l.map(([k, v]) => `<i style="flex:${v / t * 100} 0 3px;background:var(${k === 'lib' ? '--acento-m' : '--s-' + k})"></i>`).join('')}</div>`;
}
function libro(c) {
  const f = (k, t, s, v, ir) => `<li><button class="toca" data-ir="${ir}"><i style="background:var(--s-${k})"></i><span>${t}${s ? `<small>${s}</small>` : ''}</span>${N(v ? -v : 0)}</button></li>`;
  return `<section class="sec"><div class="fila"><h2>Recibiste ${P(c.recibido)}</h2><button class="enlace" data-a="ingreso">${I('plus', 's')}Ingreso</button></div>${partes(c)}<ul class="libro">
${f('obj', 'Metas', c.objetivos.length ? c.objetivos.map(o => esc(o.o.nombre)).join(', ') : 'Sin metas todavía', c.rObj, 'plan')}${f('fij', 'Fijos por pagar', c.fijosTotal && !c.fijosPend ? 'Todos pagados' : '', c.rFij, 'plan')}${f('deu', 'Deudas', '', c.rDeu, 'deudas')}${f('gas', 'Gastado', c.rObj && c.objetivos.some(o => o.usado) ? 'Sin contar lo que salió de tu bolsa' : '', c.gastado, 'movimientos')}
${c.ajuste ? `<li><span><i style="background:var(--suave)"></i><span>Ajuste con tu plata real<small>${c.ajuste > 0 ? 'La tienes y no venía de un ingreso' : 'Salió y no estaba en este mes'}</small></span><b class="n">${c.ajuste > 0 ? '+' : ''}${P(c.ajuste)}</b></span></li>` : ''}
<li class="total"><span><i style="background:var(--acento-m)"></i><span>${c.falta ? 'Te faltan' : c.libre < 0 ? 'Te pasaste' : 'Libre'}${c.arrastre ? `<small>Incluye ${P(c.arrastre)} del mes anterior</small>` : ''}</span>${N(c.libre)}</span></li></ul></section>`;
}
function tarjetaMeta(x) {
  const o = x.o, b = o.tipo === 'bolsa', av = b ? (x.meta ? Math.max(0, x.queda) / x.meta : 0) : x.meta ? x.apartado / x.meta : x.apartado ? 1 : 0;
  return `<li class="meta ${av >= 1 && !b ? 'cumbre' : ''}"><div class="fila">${F.cima(o.id, av, 96)}<span class="pc">${x.pct}%</span></div>${x.ea ? `<button class="toca" data-a="verAhorro" data-id="${o.id}"><span><b>${esc(o.nombre)}</b> ${N(x.total)}</span>${I('caret-right', 's')}</button>` : `<b>${esc(o.nombre)}</b>${N(b ? Math.max(0, x.queda) : x.apartado)}`}<span class="suave">${x.ea ? x.rinde > 0 ? `${P(x.rinde)} son rendimientos. ` : x.total > 0 ? 'Rinde desde mañana. ' : '' : ''}${b ? (x.excede ? `Agotada. ${P(x.excede)} salieron de tu disponible` : `para gastar de ${P(x.meta)}`) : !x.meta ? 'La meta aparece cuando recibas ingresos' : x.ea ? x.falta ? `Este mes faltan ${P(x.falta)}` : 'Meta del mes cumplida' : x.falta ? `Meta ${P(x.meta)}, faltan ${P(x.falta)}` : `Meta de ${P(x.meta)} cumplida`}</span>${b ? bt('gastoBolsa', 'Gastar de aquí', { c: 'c', v: o.cat }) : bt('apartar', x.falta || !x.meta ? 'Apartar' : 'Apartar más', { c: 'c', id: o.id })}</li>`;
}
function proximos(c) {
  if (!c.actual || c.prueba) return ''; const l = [];
  for (const x of c.fijos) if (!x.pagado) l.push([x.vence, iFijo(x.f), x.f.nombre, x.f.monto, bt('pagarFijo', x.f.medio === 'tarjeta' ? 'Cobrada' : 'Pagar', { c: 'c', id: x.f.id })]);
  for (const x of c.deudas) if (x.falta > 0) l.push([x.vence, 'hand-coins', x.d.nombre, x.falta, bt('abonar', 'Abonar', { c: 'c', id: x.d.id })]);
  const k = C.tarjeta(D, C.hoy()); if (k?.extracto) l.push([k.limite, 'credit-card', nTj(), k.extracto, bt('pagarTarjeta', 'Pagar', { c: 'c' })]);
  if (!l.length) return ''; l.sort((a, b) => a[0] < b[0] ? -1 : 1);
  return `<section class="sec"><h2>Lo que viene</h2><ul class="lista">${l.slice(0, 5).map(([f, i, n, v, b]) => `<li class="it"><span class="ic">${I(i)}</span><span><b>${esc(n)}</b><small>${P(v)}, ${f < C.hoy() ? 'venció el ' + fLarga(f) : fDia(f).toLowerCase()}</small></span>${b}</li>`).join('')}</ul></section>`;
}
const primeraVez = () => !D.mov.length && !D.obj.length && !D.deuda.length && !D.fijo.some(f => f.id !== 'manejo');
const V = {};
/* ganancia de la hoja de trading: se ve, pero no suma al disponible hasta retirarla */
const cuando = t => { const f = new Date(t - 5 * 36e5).toISOString(), h = +f.slice(11, 13); return `${fDia(f.slice(0, 10)).toLowerCase()} a las ${h % 12 || 12}:${f.slice(14, 16)} ${h < 12 ? 'a. m.' : 'p. m.'}`; };
const estadoInv = v => v.error ? `${v.error}. Último dato: ${cuando(v.ts)}` : `Actualizado ${cuando(v.ts)}`;
function camino(c) {
  const v = c.actual && C.inversion(D, C.hoy()), x = v?.camino; if (!x) return '';
  return `<section class="sec"><div class="fila"><h2>En camino</h2><button class="enlace" data-a="inversion">Ver</button></div><button class="it toca" data-a="inversion"><span class="ic">${I('chart-line-up')}</span><span><b>Trading de ${nMes(x.m)}</b><small>${x.copia ? 'El bloque aún tiene los números del mes anterior' : x.pesos < 0 ? 'Va en pérdida' : `Disponible el ${fLarga(x.vence)}. No suma a lo de hoy`}</small></span>${N(x.pesos)}</button>${v.error ? `<p class="nota f">${I('warning-circle', 's')}${esc(estadoInv(v))}</p>` : ''}</section>`;
}
const nombres = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l.at(-1) : l[0] || '';
function filaTrayectos(c) {
  if (!c.actual || c.prueba) return ''; const t = C.trayectos(D, C.hoy()), s = t?.semana;
  return `<section class="sec"><button class="it toca" data-a="trayectos"><span class="ic">${I('car')}</span><span><b>Trayectos</b><small>${!t ? 'Anota a quiénes llevas y cuánto te deben' : `${s.n || 'Nada'} esta semana${t.debe ? `. ${nombres(t.personas.filter(p => p.debe).map(p => `${esc(p.n)} debe ${P(p.debe)}`))}` : ''}`}</small></span>${I('caret-right', 's')}</button></section>`;
}
V.inicio = c => {
  const h = cabecera(c); borrar = h; let r = h.html + bloqueAvisos(c);
  if (primeraVez()) return r + camino(c) + `<section class="sec"><h2>Cuatro cosas y queda lista</h2><ul class="lista">
<li class="it"><span class="ic">${I('flag-pennant')}</span><span><b>Tus metas</b><small>10% ahorro, 5% emergencia y 10% recreación. Cambias todo después</small></span>${bt('plantilla', 'Usar', { c: 'c p' })}</li>
<li class="it"><span class="ic">${I('arrows-clockwise')}</span><span><b>Tus gastos fijos</b><small>La suscripción y los suplementos, con su día de cobro</small></span>${bt('nuevoFijo', 'Agregar', { c: 'c' })}</li>
<li class="it"><span class="ic">${I('hand-coins')}</span><span><b>Lo que debes</b><small>Por porcentaje de tus ingresos o con un plazo</small></span>${bt('nuevaDeuda', 'Agregar', { c: 'c' })}</li>
<li class="it"><span class="ic">${I(tj() ? 'check' : 'credit-card')}</span><span><b>Tu tarjeta</b><small>${tj() ? resumenTj() : 'Corte, pago, cupo y cuota de manejo'}</small></span>${bt('tarjeta', tj() ? 'Editar' : 'Agregar', { c: 'c' })}</li></ul></section>`;
  r += seccionPlata(c) + filaTrayectos(c);
  if (!(c.prueba || c.parcial) || c.base > 0) r += libro(c);
  r += camino(c);
  r += `<section class="sec"><div class="fila"><h2>Metas de ${nMes(c.m)}</h2><button class="enlace" data-ir="plan">Ver plan</button></div>${c.objetivos.length ? `<ul class="carrusel">${c.objetivos.map(tarjetaMeta).join('')}</ul>` : vacio('Elige un porcentaje y la app lo aparta de cada ingreso.', bt('nuevaMeta', 'Crear una meta', { c: 'c p' }))}</section>`;
  r += proximos(c); const u = D.mov.filter(x => C.mesDe(x.fecha) === c.m).sort(orden).slice(0, 4);
  return r + (u.length ? `<section class="sec"><div class="fila"><h2>Últimos movimientos</h2><button class="enlace" data-ir="movimientos">Ver todos</button></div><ul class="lista">${u.map(filaMov).join('')}</ul></section>` : '');
};
const orden = (a, b) => a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : (b.creado || 0) - (a.creado || 0);

/* ---------- movimientos ---------- */
const FIL = [['todos', 'Todos'], ['gasto', 'Gastos'], ['ingreso', 'Ingresos'], ['necesidad', 'Necesidad'], ['gusto', 'Gusto'], ['tarjeta', 'Tarjeta'], ['apartado', 'Apartado y abonos']];
function listaMov() {
  const q = C.normal(S.busca), l = D.mov.filter(x => C.mesDe(x.fecha) === S.mes && (!S.dia || C.diaDe(x.fecha) === S.dia) && (S.filtro === 'todos' || x.tipo === S.filtro || x.tipo === 'gasto' && C.marcaDe(x) === S.filtro || S.filtro === 'tarjeta' && (x.medio === 'tarjeta' || x.tipo === 'pagotarjeta') || S.filtro === 'apartado' && /aporte|abono|entrega/.test(x.tipo)) && (!q || C.normal([x.nota || (x.tipo === 'gasto' ? cat(x.cat).n : ''), D.fijo.find(f => f.id === x.fijoId)?.nombre, x.monto].join(' ')).includes(q))).sort(orden);
  if (!l.length) return vacio(q || S.filtro !== 'todos' || S.dia ? 'Nada con ese filtro.' : 'Aquí aparece cada gasto e ingreso del mes.', q || S.filtro !== 'todos' || S.dia ? bt('quitarFiltro', 'Quitar filtros', { c: 'c' }) : bt('nuevo', 'Registrar un gasto', { c: 'c p' }));
  let r = '', f = ''; for (const x of l) { if (x.fecha !== f) { if (f) r += '</ul>'; f = x.fecha; const g = C.suma(l.filter(y => y.fecha === f && y.tipo === 'gasto'), y => y.monto); r += `<p class="dia"><span>${fDia(f)}</span>${g ? `<span class="n" style="font-size:15px">${P(-g)}</span>` : ''}</p><ul class="lista">`; } r += filaMov(x); }
  return r + '</ul>';
}
V.movimientos = c => {
  const g = C.gastoDiario(D, S.mes), m = Math.max(1, ...g), hay = g.some(Boolean);
  return `<header class="titulo"><div class="fila"><button class="mes toca" data-a="meses">${mesLargo(S.mes)} ${I('caret-down', 's')}</button><button class="redondo" data-ir="ajustes" aria-label="Ajustes">${I('gear-six')}</button></div><h1>${hay ? `Gastaste ${P(c.gastoTotal)}` : 'Movimientos'}</h1></header>
<section class="sec" style="padding-top:18px">${hay ? `<div class="gd" role="group" aria-label="Gasto por día">${g.map((v, i) => `<button type="button" class="${v ? '' : 'no'}" data-a="dia" data-v="${i + 1}" aria-pressed="${S.dia === i + 1}" aria-label="${i + 1} de ${nMes(S.mes)}: ${P(v)}"><i style="height:${v ? Math.max(5, v / m * 100) : 2}%"></i></button>`).join('')}</div>${ejeMes(g.length)}` : ''}
<div style="display:grid;gap:10px;margin-top:16px"><div class="campo"><label class="vh" for="busca">Buscar</label><input id="busca" type="search" placeholder="Buscar por descripción o monto" value="${esc(S.busca)}" autocomplete="off"></div><div class="fichas">${FIL.filter(x => x[0] !== 'tarjeta' || tj()).map(([k, t]) => `<button type="button" class="ficha" data-a="filtro" data-v="${k}" aria-pressed="${S.filtro === k}">${t}</button>`).join('')}</div></div><div id="lista">${listaMov()}</div></section>`;
};

/* ---------- plan ---------- */
const filaInv = () => { const v = C.inversion(D, C.hoy()); if (!v) return vacio('Conecta tu hoja de trading y mira tu ganancia del mes mientras llega.', bt('conectaInv', 'Conectar mi hoja', { c: 'c' })); const x = v.camino || v.lista[v.lista.length - 1]; return `<button class="it toca" data-a="inversion"><span class="ic">${I('chart-line-up')}</span><span><b>Trading</b><small>${x ? `Depósito ${P(x.deposito)}. ` : ''}${esc(estadoInv(v))}</small></span>${x ? N(x.pesos) : I('caret-right', 's')}</button>`; };
V.plan = c => {
  const b = c.base || c.prom, com = c.compromisos, pc = b ? Math.round(com / b * 100) : c.sumaPct;
  const g = [['obj', C.suma(c.objetivos, x => x.meta)], ['fij', c.fijosTotal], ['deu', C.suma(c.deudas, x => x.cuota)]], tot = Math.max(c.base, com) || 1;
  return `<header class="titulo"><div class="fila"><button class="mes toca" data-a="meses">${mesLargo(S.mes)} ${I('caret-down', 's')}</button><button class="redondo" data-ir="ajustes" aria-label="Ajustes">${I('gear-six')}</button></div><h1>${c.base ? (pc > 100 ? `Comprometiste el ${pc}% de lo que recibes` : `Apartas ${pc}% antes de gastar`) : c.sumaPct ? `Apartarás ${c.sumaPct}% de cada ingreso` : 'Tu plan del mes'}</h1></header>
${c.base ? `<section class="sec" style="padding-top:18px"><div class="partes" aria-hidden="true">${g.filter(x => x[1]).map(([k, v]) => `<i style="flex:${v / tot * 100} 0 3px;background:var(--s-${k})"></i>`).join('')}${c.base > com ? `<i style="flex:${(c.base - com) / tot * 100} 0 3px;background:var(--sup2)"></i>` : ''}</div><p class="suave">${pc > 100 ? `Te faltan ${P(com - c.base)} para cumplirlo todo. Baja un porcentaje o amplía un plazo.` : `${P(com)} comprometidos de ${P(c.base)}.`}</p></section>` : ''}
<section class="sec"><div class="fila"><h2>Metas</h2><button class="enlace" data-a="nuevaMeta">${I('plus', 's')}Meta</button></div>${c.objetivos.length ? `<ul class="lista">${c.objetivos.map(x => { const o = x.o, bo = o.tipo === 'bolsa', av = bo ? (x.meta ? Math.max(0, x.queda) / x.meta : 0) : x.meta ? x.apartado / x.meta : 0; return `<li><button class="it toca" style="grid-template-columns:64px 1fr auto" data-a="${bo ? 'editarMeta' : 'verAhorro'}" data-id="${o.id}">${F.cima(o.id, av, 64)}<span><b>${esc(o.nombre)}</b><small>${bo ? `Para gastar: quedan ${P(Math.max(0, x.queda))} de ${P(x.meta)}` : `Apartado ${P(x.apartado)} de ${P(x.meta)}${x.falta ? `, faltan ${P(x.falta)}` : ''}`}${!bo && (o.metaTotal || x.total) ? `<br>Llevas ${P(x.total)}${o.metaTotal ? ` de ${P(o.metaTotal)}` : ' en total'}${x.ea ? `, rinde ${pct2(x.ea)} E.A.` : ''}${(z => z?.fin ? `<br>Llegas en ${mesAnio(z.fin)}` : '')(C.llegada(D, x, c.m, x.pct))}` : ''}</small></span><span class="n" style="font-size:22px">${x.pct}%</span></button></li>`; }).join('')}</ul>` : vacio('Una meta es un porcentaje que sale de cada ingreso antes de gastar.', bt('nuevaMeta', 'Crear una meta', { c: 'c p' }))}${D.obj.length || D.deuda.length ? `<button class="it toca" style="width:100%;margin-top:6px" data-a="sobra"><span class="ic">${I('coins')}</span><span><b>Lo que sobre del mes</b><small>${C.reglaSobra(D) ? may(repartoTxt(C.reglaSobra(D))) : C.reglasDe(D).arrastrarSobrante ? 'Pasa al mes siguiente' : 'Sin repartir'}</small></span>${I('caret-right', 's')}</button>` : ''}</section>
<section class="sec"><div class="fila"><h2>Gastos fijos</h2><button class="enlace" data-a="nuevoFijo">${I('plus', 's')}Fijo</button></div>${c.fijos.length + c.dormidos.length ? `<ul class="lista">${c.fijos.map(x => `<li class="it"><span class="ic">${I(x.pagado ? 'check' : iFijo(x.f))}</span><button class="toca" data-a="editarFijo" data-id="${x.f.id}" style="min-height:44px"><b>${esc(x.f.nombre)}</b><small>${P(x.pagado ? x.pago : x.f.monto)}, ${x.pagado ? 'pagado' : `se cobra el ${C.mesDe(x.vence) > c.m && !c.prueba ? fLarga(x.vence) : x.f.dia}${x.f.desde > act() || c.prueba ? ` desde ${nMes(x.f.desde > C.mesDe(ini()) ? x.f.desde : ini())}` : ''}`}</small></button>${x.pagado || c.futuro || c.prueba ? '' : bt('pagarFijo', x.f.medio === 'tarjeta' ? 'Cobrada' : 'Pagar', { c: 'c', id: x.f.id })}</li>`).join('')}${c.dormidos.map(f => `<li class="it"><span class="ic">${I(iFijo(f))}</span><button class="toca" data-a="editarFijo" data-id="${f.id}" style="min-height:44px"><b>${esc(f.nombre)}</b><small>${P(f.monto)}${f.desde > act() ? ` desde ${nMes(f.desde)}` : ''}, solo si compras con la tarjeta</small></button></li>`).join('')}</ul>` : vacio('Suscripciones, suplementos o lo que pagas cada mes. Se descuentan desde el día 1.', bt('nuevoFijo', 'Agregar un gasto fijo', { c: 'c' }))}</section>
${LOCAL ? `<section class="sec"><div class="fila"><h2>Inversión</h2>${D.inv.url ? `<button class="enlace" data-a="sincroniza">${I('arrows-clockwise', 's')}Actualizar</button>` : ''}</div>${filaInv()}</section>` : ''}
<section class="sec"><ul class="lista"><li><button class="it toca" data-ir="cierre"><span class="ic">${I('mountains')}</span><b>Cierre de ${nMes(S.mes)}</b>${I('caret-right', 's')}</button></li><li><button class="it toca" data-ir="anio"><span class="ic">${I('calendar-blank')}</span><b>Resumen de ${anio()}</b>${I('caret-right', 's')}</button></li></ul></section>`;
};
const anio = () => Math.max(2027, +S.mes.slice(0, 4));

/* ---------- deudas ---------- */
V.deudas = c => {
  const prueba = c.prueba; if (prueba) c = calculo(mesPlan()); // en el mes de prueba se ve el plan desde el inicio
  const ord = [...c.deudas].sort(S.orden === 'interes' ? (a, b) => (b.d.interes || 0) - (a.d.interes || 0) || a.saldo - b.saldo : (a, b) => a.saldo - b.saldo), vivas = ord.filter(x => x.saldo > 0 || x.caja?.total > 0), todas = vivas.length > 0 && vivas.every(x => x.caja), tot = C.suma(vivas, x => x.saldo), falta = C.suma(vivas, x => x.falta), k = C.tarjeta(D, C.hoy());
  const largo = Math.max(0, ...vivas.map(x => x.proy.puntos.length)), sinFin = vivas.some(x => !x.proy.fin), fin = vivas.map(x => x.proy.fin).sort().pop(), pts = [];
  for (let i = 0; i < Math.min(largo, 61); i++) pts.push({ v: C.suma(vivas, x => x.proy.puntos[i]?.saldo ?? (x.proy.fin ? 0 : x.proy.puntos.at(-1).saldo)) });
  const cab = tot ? `<p class="q">${todas ? 'Te falta juntar' : 'Debes en total'}</p><p class="cifra" data-max="58" data-cifra="${tot}">${P(tot)}</p>${F.descenso(pts, ancho(), 150, { ini: may(nMes(c.m)), fin: sinFin ? 'Sin fecha' : may(nMes(fin)) + ' ' + fin.slice(0, 4), alt: 'Cómo baja tu deuda mes a mes' })}` : `<p class="q">Deudas</p><p class="cifra" data-max="58">$0</p><p style="padding:4px 20px 24px;max-width:36ch">${vivas.length ? 'Ya tienes en la cajita todo lo que debes.' : D.deuda.length ? 'Pagaste todo lo que debías.' : 'Agrega lo que debes y elige cómo pagarlo.'}</p>`;
  return `<header class="cielo corto">${barraMes()}${cab}</header>${tot ? `<div class="suelo" style="padding-top:18px"><div class="datos"><p>${N(falta)}<span>${falta ? `faltan en ${nMes(c.m)}` : `cuotas de ${nMes(c.m)} al día`}</span></p><p><span class="n">${sinFin ? 'Sin fecha' : may(nMes(fin)) + ' ' + fin.slice(0, 4)}</span><span>${sinFin ? 'faltan ingresos o porcentaje' : 'quedas en cero'}</span></p></div></div>` : ''}
<section class="sec">${vivas.length > 1 ? `<div style="margin-bottom:6px">${seg(['orden', 'Ordenar deudas'], [['interes', 'Mayor interés'], ['saldo', 'Menor saldo']], S.orden)}</div>` : ''}<ul class="lista">${vivas.map(x => { const d = x.d, p = x.cuota ? Math.min(100, x.abonado / x.cuota * 100) : 0;
    return `<li class="deuda"><button class="fila toca" style="width:100%" data-a="${x.caja ? 'verCaja' : 'editarDeuda'}" data-id="${d.id}"><b>${esc(d.nombre)}</b>${N(x.saldo)}</button><p class="suave" style="font-size:15px">${d.modo === 'plazo' ? `Hasta el ${fLarga(d.plazo)}` : `${x.pct}% de tus ingresos`}${d.interes ? `, ${String(d.interes).replace('.', ',')}% mensual` : ', sin interés'}</p>${x.caja ? `<p style="font-size:15px">Le debes ${P(x.debes)} y en la cajita hay ${P(x.caja.total)}${x.caja.rinde > 0 ? `, ${P(x.caja.rinde)} de rendimientos` : ''}.</p>` : ''}<div class="avance"><i style="width:${p}%"></i></div><p class="fila"><span>Abonado ${P(x.abonado)}</span><b class="n" style="font-size:15px">Cuota ${P(x.prox || x.cuota)}</b></p>
<p class="nota ${x.vencida || x.atrasada || x.proy.noBaja ? 'f' : ''}" style="margin-top:6px">${x.vencida ? I('warning-circle', 's') + 'El plazo ya pasó' : x.atrasada ? I('warning-circle', 's') + `La cuota venció el ${fLarga(x.vence)}` : x.proy.noBaja ? I('warning-circle', 's') + 'Así no cubres ni el interés. Sube el porcentaje' : x.proy.fin ? `Terminas en ${nMes(x.proy.fin)} de ${x.proy.fin.slice(0, 4)}` : 'Registra ingresos para estimar la fecha'}</p>${prueba || x.prox ? `<p class="suave" style="font-size:15px">La primera cuota es en ${nMes(prueba ? c.m : C.sumaMes(c.m, 1))}.</p>` : ''}${prueba ? '' : `<div style="display:flex;gap:8px;flex-wrap:wrap">${x.saldo ? bt('abonar', x.falta ? `Abonar ${P(x.falta)}` : 'Abonar', { c: 'c' + (x.falta ? ' p' : ''), id: d.id }) : bt('entrega', 'Ya le pagué', { c: 'c p', id: d.id })}${x.caja ? bt('verCaja', 'Ver la cajita', { c: 'c', id: d.id }) : ''}</div>`}</li>`; }).join('')}</ul>${bt('nuevaDeuda', 'Agregar una deuda', { c: vivas.length ? '' : 'p', i: 'plus' })}</section>
<section class="sec"><div class="fila"><h2>Control de tarjeta</h2>${k ? `<button class="enlace" data-a="tarjeta">Editar</button>` : ''}</div>${k ? `<div class="plastico">${F.relieve(nTj(), 480, 260)}<div class="fila"><b>${esc(nTj())}</b>${I('credit-card')}</div><div>${k.listo && k.extracto ? `<span>${k.vencida ? 'Venció el' : 'Paga hasta el'} ${fLarga(k.limite)}</span>${N(k.extracto)}` : `<span>Compras del ciclo</span>${N(k.ciclo)}`}${k.listo ? `<div class="ciclo" ${k.extracto ? '' : 'aria-label="Fechas del ciclo"'}><span>${k.extracto ? `Ciclo ${P(k.ciclo)}` : 'Hoy'}</span><i></i><span>Corte ${C.diaDe(k.corte)} ${nMes(k.corte).slice(0, 3)}</span><i></i><span>Pago ${C.diaDe(k.proxPago)} ${nMes(k.proxPago).slice(0, 3)}</span></div>` : ''}</div></div>
<p class="suave" style="margin:12px 0">${!k.listo ? 'Pon el día de corte y el de pago cuando te los asignen.' : k.t.cupo ? `Usas ${P(k.total)} de ${P(k.t.cupo)} de cupo, ${Math.round(k.total / k.t.cupo * 100)}%. ${k.total > k.t.cupo ? 'Pasaste el cupo.' : `Te quedan ${P(k.t.cupo - k.total)}.`}` : ''} ${C.reglasDe(D).tarjetaAlComprar ? 'Cada compra ya bajó tu disponible: pagar la tarjeta no cuenta otra vez.' : 'Tu disponible baja cuando pagas la tarjeta.'}</p><div style="display:flex;gap:8px;flex-wrap:wrap">${k.total ? bt('pagarTarjeta', 'Registrar pago', { c: 'c' + (k.extracto ? ' p' : '') }) : ''}${bt('aviso', 'Pegar un aviso de compra', { c: 'c', i: 'clipboard-text' })}</div>` : vacio('Agrega tu tarjeta y aquí ves cuánto llevas, cuándo corta y hasta cuándo pagar sin intereses.', bt('tarjeta', 'Agregar tarjeta', { c: 'c p' }))}</section>`;
};

/* ---------- cierre ---------- */
V.cierre = () => {
  const { c, a, grupos: l, ajuste: j, hayAntes } = C.cierre(D, S.mes, C.hoy()), w = ancho() - 40, top = l.slice(0, 8), resto = l.slice(8), m = Math.max(1, ...top.flatMap(x => [x.v, x.antes])), deG = x => esc(x.fijoId ? D.fijo.find(f => f.id === x.fijoId)?.nombre || 'Gasto fijo' : x.nota || (x.cat ? cat(x.cat).n : 'Sin descripción')), dif = c.gastoTotal - a.gastoTotal, tm = C.suma(MARCAS, ([k]) => c.porMarca[k]), col = { necesidad: 'var(--s-gas)', gusto: 'var(--acento-m)' };
  const cab = `<header class="titulo"><div class="fila"><button class="mes toca" data-a="meses">${mesLargo(S.mes)} ${I('caret-down', 's')}</button><button class="redondo" data-ir="plan" aria-label="Cerrar">${I('x')}</button></div>`;
  if (!c.nMov) return cab + `<h1>Sin movimientos en ${nMes(S.mes)}</h1></header><section class="sec">${vacio('Cuando registres gastos, aquí ves en qué se fue el dinero.')}</section>`;
  let t = '', b = ''; const sig = nMes(C.sumaMes(S.mes, 1));
  if (j) {
    if (j.tipo === 'pct') { t = `Te sobraron ${P(j.sobra)}. Sube ${esc(j.obj.nombre)} de ${j.de}% a ${j.a}% para que no se vaya en gastos.`; b = bt('ajustePct', `Subir a ${j.a}%`, { c: 'p', id: j.obj.id, v: j.a }); }
    else if (j.tipo === 'gusto') { t = `${P(j.v)} fueron gustos, ${pl(j.n, 'compra')}. Si en ${sig} no pasas de ${P(j.tope)}, te quedan ${P(j.v - j.tope)} más.`; b = bt('verGustos', 'Ver esos gastos', { c: 'p' }); }
    else { t = j.tipo === 'sube' ? `${deG(j.g)} pasó de ${P(j.antes)} a ${P(j.v)}. Vuelve al nivel anterior y te quedan ${P(j.v - j.tope)} más.` : `Tu mayor gasto fue ${deG(j.g)}. Si en ${sig} no pasas de ${P(j.tope)}, te quedan ${P(j.v - j.tope)} más.`; b = bt('verGrupo', 'Ver esos gastos', { c: 'p', v: j.g.nota || (j.g.cat ? cat(j.g.cat).n : '') }); }
  }
  return cab + `<h1>${c.prueba && c.base <= 0 ? `Gastaste ${P(c.gastoTotal)} en la prueba` : c.parcial && c.base <= 0 ? `Gastaste ${P(c.gastoTotal)} desde el ${fLarga(ini())}` : c.falta ? `Te ${c.actual ? 'faltan' : 'faltaron'} ${P(c.exceso)}` : c.libre < 0 ? `Te pasaste por ${P(c.exceso)}` : `Recibiste ${corto(c.recibido)} y ${c.actual ? 'te quedan' : 'te sobraron'} ${corto(c.repartido ? c.sobro : c.libre)}`}</h1></header>
<section class="sec" style="padding-top:16px"><p class="suave" style="font-size:17px">Gastaste ${P(c.gastoTotal)}${hayAntes && a.gastoTotal ? `, ${dif === 0 ? 'igual que' : `${P(Math.abs(dif))} ${dif > 0 ? 'más' : 'menos'} que`} en ${nMes(a.m)}` : ''}. Apartaste ${P(c.aportado)} y abonaste ${P(c.abonado)}.${c.repartido ? ` De eso, ${P(c.repartido)} salieron de lo que te sobró.` : ''}</p></section>
${tm ? `<section class="sec"><h2>Necesidad o gusto</h2><div class="partes" aria-hidden="true">${MARCAS.filter(([k]) => c.porMarca[k]).map(([k]) => `<i style="flex:${c.porMarca[k] / tm * 100} 0 3px;background:${col[k]}"></i>`).join('')}</div><ul class="libro">${MARCAS.map(([k, n]) => `<li><span><i style="background:${col[k]}"></i><span>${n}<small>${Math.round(c.porMarca[k] / tm * 100)}% de tus gastos</small></span>${N(c.porMarca[k])}</span></li>`).join('')}</ul></section>
<section class="sec"><h2>En qué se fue</h2><ul>${top.map(x => `<li class="cat"><div class="fila"><span>${deG(x)}${x.n > 1 ? ` <span class="suave">${x.n} veces</span>` : ''}</span>${N(x.v)}</div><i style="width:${x.v / m * 100}%"></i>${x.antes ? `<i class="a" style="width:${x.antes / m * 100}%"></i><small>${P(x.antes)} en ${nMes(a.m)}</small>` : ''}</li>`).join('')}</ul>${resto.length ? `<p class="fila suave" style="padding-top:8px"><span>${pl(resto.length, 'gasto')} más</span>${N(C.suma(resto, x => x.v))}</p>` : ''}</section>
<section class="sec"><h2>Cuándo gastaste</h2>${F.crestas(MARCAS.filter(([k]) => c.porMarca[k]).map(([k, n]) => ({ n, v: C.gastoDiario(D, S.mes, g => C.marcaDe(g) === k), color: col[k] })), w, { izq: 92, alt: 'Gasto diario en necesidades y en gustos', paso: 44, alto: 58 })}<div style="padding-left:92px">${ejeMes(C.diasMes(S.mes))}</div></section>` : ''}
${t ? `<section class="sec"><div class="ajuste"><h2>Un ajuste para ${nMes(C.sumaMes(S.mes, 1))}</h2><p>${t}</p><div>${b}</div></div></section>` : ''}`;
};

/* ---------- año ---------- */
V.anio = () => {
  const y = anio(), ms = Array.from({ length: 12 }, (_, i) => y + '-' + C.dos(i + 1)), r = ms.map(m => calculo(m)), w = ancho() - 40, t = k => C.suma(r, x => x[k]), hay = r.some(x => x.nMov);
  return `<header class="titulo"><div class="fila"><span class="mes">Resumen anual</span><button class="redondo" data-ir="plan" aria-label="Cerrar">${I('x')}</button></div><h1>${hay ? `En ${y} apartaste ${corto(t('aportado'))}` : `Tu cordillera de ${y}`}</h1></header>
<section class="sec" style="padding-top:16px"><p class="suave" style="font-size:17px">${hay ? `Recibiste ${P(t('recibido'))}, gastaste ${P(t('gastoTotal'))} y abonaste ${P(t('abonado'))} a deudas.` : 'Cada mes será una cresta con tu gasto día a día. Empieza en enero.'}</p></section>
<section class="sec">${F.crestas(ms.map(m => ({ n: may(nMes(m)).slice(0, 3), v: C.gastoDiario(D, m), color: 'var(--acento-m)' })), w, { izq: 44, paso: 29, alto: 54, alt: 'Gasto diario de cada mes de ' + y })}<div style="padding-left:44px" class="ejes" aria-hidden="true"><span>Día 1</span><span>Día 31</span></div></section>
${hay ? `<section class="sec"><h2>Mes a mes</h2><table><thead><tr><th>Mes</th><th>Recibido</th><th>Gastado</th><th>Apartado</th><th>Sobró</th></tr></thead><tbody>${r.map((x, i) => x.nMov ? `<tr><td>${may(nMes(ms[i])).slice(0, 3)}</td>${[x.recibido, x.gastoTotal, x.aportado, x.repartido ? x.sobro : x.libre].map(v => `<td>${corto(v)}</td>`).join('')}</tr>` : '').join('')}</tbody></table></section>` : ''}
<section class="sec" style="display:grid;gap:8px">${bt('csvAnio', `Descargar resumen de ${y}`, { i: 'download-simple' })}${bt('csv', 'Descargar todos los movimientos', { i: 'download-simple' })}</section>`;
};

const resumenTj = () => { const t = tj(); return esc(t.nombre) + (t.corte && t.pago ? `, corta el ${t.corte} y se paga el ${t.pago}` : ', faltan las fechas'); };

/* ---------- ajustes ---------- */
V.ajustes = () => {
  const R = C.reglasDe(D), it = (k, t, s) => `<li><label class="inter"><span><b>${t}</b><small>${s}</small></span><input type="checkbox" role="switch" data-regla="${k}" ${R[k] ? 'checked' : ''}></label></li>`, tema = D.cfg.tema || 'grafito';
  const mini = (k, n) => `<button type="button" data-tema="${k}" data-a="tema" data-v="${k}" aria-pressed="${tema === k}"><span>${n}<em aria-hidden="true">${I(tema === k ? 'check' : 'plus')}</em></span>${F.paisaje({ id: 't' + k, w: 200, valores: [40, 38, 60, 52, 44, 30, 22, 10], hoy: 5, sem: k, capas: [{ k: 'fij', peso: .5 }, { k: 'deu', peso: .4 }, { k: 'obj', peso: .5 }] })}</button>`;
  return `<header class="titulo"><div class="fila"><span class="mes">Ajustes</span><button class="redondo" data-ir="inicio" aria-label="Cerrar">${I('x')}</button></div><h1>Tus reglas, tus colores</h1></header>
<section class="sec"><h2>Reglas de cálculo</h2><ul class="lista">
${it('fijosDesdeInicio', 'Descontar los fijos desde el día 1', 'Si lo apagas, bajan tu disponible solo al pagarlos')}
${it('tarjetaAlComprar', 'La tarjeta baja tu disponible al comprar', 'Si lo apagas, baja cuando registras el pago')}
${C.reglaSobra(D) ? `<li><button class="it toca" style="grid-template-columns:1fr auto" data-a="sobra"><span><b>Lo que sobre del mes</b><small>${may(repartoTxt(C.reglaSobra(D)))}</small></span>${I('caret-right', 's')}</button></li>${it('arrastrarSobrante', 'Si me paso, descontarlo del mes siguiente', 'Lo que falte sale de lo que recibas el otro mes')}` : it('arrastrarSobrante', 'Pasar lo que sobra al mes siguiente', 'También pasa lo que te excedas')}
${it('contarEsperado', 'Contar mi ingreso fijo antes de recibirlo', 'Úsalo solo si ese dinero es seguro')}
${R.contarEsperado ? `<li><button class="it toca" style="grid-template-columns:1fr auto" data-a="esperado"><span><b>Ingreso fijo mensual</b></span>${N(R.ingresoEsperado)}</button></li>` : ''}
<li><button class="it toca" style="grid-template-columns:1fr auto" data-a="inicioPlan"><span><b>Empezar a contar el</b><small>Lo anterior queda como prueba</small></span><span class="n">${fLarga(R.inicio)}</span></button></li></ul><p class="suave" style="font-size:15px;margin-top:8px">Los porcentajes se cambian en Plan y Deudas. Un cambio vale desde este mes: los anteriores no se mueven.</p></section>
<section class="sec"><h2>Paisaje</h2><div class="temas">${TEMAS.map(t => mini(...t)).join('')}</div><div style="margin-top:14px">${seg(['modo', 'Modo de color'], [['auto', 'Automático'], ['claro', 'Claro'], ['oscuro', 'Oscuro']], D.cfg.modo || 'auto')}</div></section>
<section class="sec"><h2>Registrar más rápido</h2><ul class="lista"><li><button class="it toca" data-a="aviso"><span class="ic">${I('clipboard-text')}</span><span><b>Pegar un aviso de compra</b><small>La app saca el monto y el comercio</small></span>${I('caret-right', 's')}</button></li><li><button class="it toca" data-a="captura"><span class="ic">${I('device-mobile')}</span><span><b>Capturar pagos con Atajos</b><small>${LOCAL ? 'Copia el aviso de Nu por ti' : 'Abre el registro cuando Nu te notifique'}</small></span>${I('caret-right', 's')}</button></li></ul></section>
<section class="sec"><h2>Tus datos</h2><ul class="lista"><li><button class="it toca" data-a="editarT"><span class="ic">${I('car')}</span><span><b>Trayectos</b><small>${D.cfg.trayectos ? `${esc(nombres(D.cfg.trayectos.personas.filter(p => !p.fuera).map(p => p.n)))}, ${P(D.cfg.trayectos.tarifa)} cada uno` : 'Sin configurar'}</small></span>${I('caret-right', 's')}</button></li><li><button class="it toca" data-a="tarjeta"><span class="ic">${I('credit-card')}</span><span><b>Tarjeta de crédito</b><small>${tj() ? resumenTj() : 'Sin configurar'}</small></span>${I('caret-right', 's')}</button></li><li><button class="it toca" data-a="csv"><span class="ic">${I('download-simple')}</span><span><b>Exportar movimientos</b><small>Archivo CSV para Excel o Numbers</small></span>${I('caret-right', 's')}</button></li>${LOCAL ? `<li><button class="it toca" data-a="inversion"><span class="ic">${I('chart-line-up')}</span><span><b>Hoja de trading</b><small>${D.inv.url ? esc(estadoInv(D.inv)) : 'Sin conectar'}</small></span>${I('caret-right', 's')}</button></li><li><button class="it toca" data-a="copia"><span class="ic">${I('clipboard-text')}</span><span><b>Guardar copia de seguridad</b><small>${D.cfg.copia ? 'La última es del ' + fLarga(D.cfg.copia) : 'Guárdala en Archivos o iCloud Drive'}</small></span>${I('caret-right', 's')}</button></li><li><label class="it toca" style="cursor:pointer"><span class="ic">${I('arrow-counter-clockwise')}</span><span><b>Restaurar una copia</b><small>Reemplaza lo que hay en la app</small></span>${I('caret-right', 's')}<input type="file" id="restaurar" accept=".json,application/json" class="vh"></label></li>` : ''}</ul>${LOCAL ? `<p class="suave" style="font-size:15px;margin-top:8px">Tus datos viven solo en este teléfono.${D.inv.url ? ' De tu hoja solo se lee: la app no le escribe ni le manda nada.' : ''}</p>` : ''}<button type="button" class="b g mantener" data-m="borrarTodo" data-t="Sigue presionando" style="margin-top:14px">Mantén para borrar todo</button></section>`;
};

/* ---------- hoja ---------- */
let volverFoco = null, alCerrar = null;
function abrir(t, cuerpo, pie = '', o = {}) {
  hoja.innerHTML = `<div class="asa"><div class="fila"><h2 id="hoja-t" tabindex="-1" autofocus>${t}</h2><button type="button" class="redondo" data-a="cerrar" aria-label="Cerrar">${I('x')}</button></div></div><div class="cuerpo">${cuerpo}</div>${pie ? `<div class="pie">${pie}</div>` : ''}`;
  hoja.classList.remove('sale', 'escribe'); alCerrar = o.alCerrar || null; if (!hoja.open) { volverFoco = document.activeElement; hoja.showModal(); } $('#aviso').classList.remove('ve'); hoja.style.transform = ''; ajustar(hoja);
}
function cerrar(y) {
  if (!hoja.open || hoja.classList.contains('sale')) return; hoja.style.transform = ''; if (typeof y === 'number') hoja.style.transform = ''; hoja.classList.add('sale');
  setTimeout(() => { if (hoja.classList.contains('sale')) { hoja.classList.remove('sale'); hoja.close(); hoja.innerHTML = ''; R = null; Fm = null; T = null; Q = null; volverFoco?.isConnected && volverFoco.focus({ preventScroll: true }); if (alCerrar) { const f = alCerrar; alCerrar = null; f(); } } }, 210);
}
hoja.addEventListener('cancel', e => { e.preventDefault(); cerrar(); });
let fuera = false; // solo cierra si el toque empezó fuera: al enfocar la nota la hoja se encoge y ese mismo toque termina afuera
hoja.addEventListener('pointerdown', e => { fuera = e.target === hoja; }); hoja.addEventListener('click', e => { if (e.target === hoja && fuera) cerrar(); fuera = false; });
{ let y0 = 0, t0 = 0, dy = 0, id = null; // arrastrar para cerrar, con velocidad y resistencia hacia arriba
  hoja.addEventListener('pointerdown', e => { if (id !== null || !e.target.closest('.asa') || e.target.closest('button')) return; id = e.pointerId; y0 = e.clientY; t0 = Date.now(); dy = 0; hoja.style.transition = 'none'; hoja.setPointerCapture(id); });
  hoja.addEventListener('pointermove', e => { if (e.pointerId !== id) return; dy = e.clientY - y0; hoja.style.transform = `translateY(${dy > 0 ? dy : -Math.sqrt(-dy) * 1.5}px)`; });
  const fin = e => { if (e.pointerId !== id) return; id = null; hoja.style.transition = ''; if (dy > 130 || dy / Math.max(1, Date.now() - t0) > .5 && dy > 24) cerrar(); else hoja.style.transform = ''; };
  hoja.addEventListener('pointerup', fin); hoja.addEventListener('pointercancel', fin); }

/* ---------- registro con teclado propio ---------- */
let R = null;
const usados = () => D.mov.filter(x => x.tipo === 'gasto' && !x.fijoId).sort(orden);
function registro(tipo, o = {}) {
  R = { tipo, monto: 0, marca: 'necesidad', fecha: S.mes === act() || !o.fecha ? C.hoy() : o.fecha, nota: '', ...o }; R.medio = tipo === 'gasto' || tipo === 'puedo' ? medioId(o.medio || usados().find(x => x.medio)?.medio) : lugarId(o.medio || (tipo === 'ingreso' ? ultimoLugar() : 'debito')); if (tipo === 'gasto') R.marca = C.marcaDe(R);
  pintarRegistro();
}
const tituloR = () => R.id ? 'Editar movimiento' : { aporte: `Apartar para ${esc(D.obj.find(o => o.id === R.objId)?.nombre)}`, abono: `Abonar a ${esc(D.deuda.find(d => d.id === R.deudaId)?.nombre)}`, pagotarjeta: `Pagar ${esc(nTj())}` }[R.tipo] || (R.fijoId ? esc(D.fijo.find(f => f.id === R.fijoId)?.nombre) : R.origen ? `Usar ${esc(D.obj.find(o => o.id === R.origen)?.nombre || 'tu ahorro')}` : R.cat && D.obj.some(o => o.tipo === 'bolsa' && !o.hasta && o.cat === R.cat) ? `Gastar de ${esc(D.obj.find(o => o.tipo === 'bolsa' && !o.hasta && o.cat === R.cat).nombre)}` : 'Registrar');
function pintarRegistro() {
  const libre = ['gasto', 'ingreso', 'puedo'].includes(R.tipo), g = R.tipo === 'gasto', p = R.tipo === 'puedo', i = R.tipo === 'ingreso', dest = R.objId ? leer('obj', R.objId) : R.deudaId ? leer('deuda', R.deudaId) : null, ml = g && !R.origen ? medios() : i || dest && !conCaja(dest) ? LUGARES : null; // a una cajita se le pasa desde la cuenta
  const sug = R.sugerencias?.filter(x => x[1] > 0) || [];
  const cuerpo = `${libre && !R.id && !R.fijoId && !R.origen && !R.cat ? seg(['tipoR', 'Qué registras'], [['gasto', 'Gasto'], ['ingreso', 'Ingreso'], ['puedo', '¿Puedo?']], R.tipo) : ''}
<div><p class="monto" data-max="60" id="r-monto" aria-live="polite"></p><p class="efecto" id="r-efecto"></p></div>
${sug.length ? `<div class="fichas">${sug.map(([t, v]) => `<button type="button" class="ficha" data-a="sugerido" data-v="${v}">${t} ${P(v)}</button>`).join('')}</div>` : ''}
${p ? `<div class="compara" id="r-compara"></div>` : ''}
${p ? '' : `<div style="display:flex;gap:8px"><label class="ficha" style="position:relative">${I('calendar-blank', 's')}<span id="r-fecha"></span><input type="date" id="r-f" aria-label="Fecha" value="${R.fecha}" style="position:absolute;inset:0;opacity:0;width:100%;height:100%;border:0"></label><div class="campo" style="flex:1"><label class="vh" for="r-nota">Descripción</label><input id="r-nota" type="text" placeholder="${g ? 'Qué compraste' : R.tipo === 'ingreso' ? 'De qué es' : 'Nota'}" value="${esc(R.nota)}" maxlength="80" autocomplete="off" style="min-height:44px;border-radius:99px;font-size:16px"></div></div>`}
${g && !R.fijoId ? seg(['marcaR', 'Para qué'], MARCAS, R.marca) : ''}
${ml ? `<div class="medios" role="group" aria-label="${g ? 'Medio de pago' : i ? 'A dónde llegó' : 'De dónde sale'}">${ml.map(k => `<button type="button" data-a="medioR" data-v="${k.id}" aria-pressed="${k.id === R.medio}">${I(k.i)}<span>${k.n}</span></button>`).join('')}</div>` : ''}`;
  const pie = `<div class="teclas" role="group" aria-label="Teclado">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0'].map(k => `<button type="button" class="tecla" data-a="tecla" data-v="${k}">${k}</button>`).join('')}<button type="button" class="tecla" data-a="tecla" data-v="x" aria-label="Borrar cifra">${I('backspace')}</button></div>
${p ? bt('aGasto', 'Registrarlo', { c: 'g p' }) : bt('guardarR', R.id ? 'Guardar cambios' : { gasto: 'Guardar gasto', ingreso: 'Guardar ingreso', aporte: 'Apartar', abono: 'Registrar abono', pagotarjeta: 'Registrar pago' }[R.tipo], { c: 'g p' })}${R.id ? bt('borrarMov', 'Borrar movimiento', { i: 'trash' }) : ''}`;
  abrir(tituloR(), cuerpo, pie); refrescarR();
}
const hipotesis = x => ({ ...D, mov: [...D.mov.filter(m => m.id !== R?.id), x] });
const deR = () => { const { sugerencias, ...x } = R; if (x.tipo === 'puedo') x.tipo = 'gasto'; if (x.tipo !== 'gasto') { delete x.cat; delete x.marca; } if (!x.cat) delete x.cat; return { ...x, id: x.id || 'nuevo', creado: x.creado || Date.now() }; };
function refrescarR() {
  if (!R) return; const m = $('#r-monto'), e = $('#r-efecto'), b = $('[data-a=guardarR],[data-a=aGasto]', hoja); m.textContent = P(R.monto); m.classList.toggle('cero', !R.monto); encajar(m);
  $$('[data-a=guardarR],[data-a=aGasto]', hoja).forEach(x => x.disabled = !R.monto);
  if ($('#r-fecha')) $('#r-fecha').textContent = R.fecha === C.hoy() ? 'Hoy' : C.difDias(R.fecha, C.hoy()) === 1 ? 'Ayer' : C.diaDe(R.fecha) + ' ' + nMes(R.fecha).slice(0, 3);
  let t = '', no = false; const M = C.mesDe(R.fecha), a = calculo(M), d = R.monto ? calculo(M, hipotesis(deR())) : a, hoyM = M === act();
  if (R.tipo === 'gasto' || R.tipo === 'puedo') {
    const k = R.tipo === 'gasto' && R.monto && R.medio === 'tarjeta' && !R.origen && C.tarjeta(hipotesis(deR()), C.hoy()), bo = d.objetivos.find(x => x.o.tipo === 'bolsa' && x.o.cat === R.cat);
    if (R.fecha < ini()) t = `No cuenta: empiezas el ${fLarga(ini())}`; else if (!hoyM) t = 'Queda en ' + mesLargo(M).toLowerCase(); else if (!a.base && !a.arrastre) t = a.parcial ? 'Pon lo que tienes hoy para ver tu disponible' : 'Aún no registras ingresos este mes';
    else if (!R.monto) t = `Hoy puedes gastar ${P(a.diario)}`; else if (R.origen) t = 'Sale de tu ahorro: tu disponible no cambia';
    else if (d.libre < 0) { t = d.falta ? `Te faltarían ${P(d.exceso)} este mes` : `Te pasarías por ${P(d.exceso)}`; no = true; } else if (d.libre === a.libre) t = bo ? `Sale de tu bolsa: quedarían ${P(Math.max(0, bo.queda))}` : 'Tu disponible no cambia: ya estaba contado';
    else t = `Tu diario pasa de ${P(a.diario)} a ${P(d.diario)}`;
    const mj = R.monto && hoyM && R.fecha >= ini() && d.fijos.find(x => x.f.id === 'manejo' && !x.pagado); if (mj && a.dormidos.some(f => f.id === 'manejo')) t = `Activa la cuota de manejo, ${P(mj.f.monto)}. ${t}`;
    if (k && k.t.cupo && k.total > k.t.cupo) { t = `Pasa el cupo de ${nTj()} por ${P(k.total - k.t.cupo)}`; no = true; }
  } else if (R.tipo === 'ingreso') t = R.monto ? `Apartarías ${P(Math.round(R.monto * d.sumaPct / 100))} y ${d.diario > a.diario ? `tu diario sube a ${P(d.diario)}` : 'el resto cubre lo comprometido'}` : 'Lo que recibes, no lo que esperas';
  else if (R.tipo === 'pagotarjeta') t = C.reglasDe(D).tarjetaAlComprar ? 'No baja tu disponible: ya lo descontaste al comprar' : 'Baja tu disponible';
  else if (R.monto) t = d.libre === a.libre ? 'Tu disponible no cambia: ya estaba contado' : `Pasa lo planeado: tu diario queda en ${P(d.diario)}`;
  e.textContent = t; e.classList.toggle('no', no);
  const k = $('#r-compara'); if (k) { const mx = Math.max(1, a.diario); if (!k.firstChild) k.innerHTML = `<div><span>Ahora</span><i></i>${N(0)}</div><div><span>Después</span><i></i>${N(0)}</div>`; const [x, y] = k.children; x.children[1].style.transform = `scaleX(${a.diario / mx})`; y.children[1].style.transform = `scaleX(${d.diario / mx})`; x.children[2].textContent = P(a.diario); y.children[2].textContent = P(d.diario); }
}
function guardarR() {
  if (!R?.monto) return; const s = R, x = { ...deR(), id: s.id || nuevoId(), creado: s.creado || Date.now(), nota: (s.nota || '').trim() }; if (x.origen) x.medio = ''; for (const k of ['fijoId', 'objId', 'deudaId', 'origen']) if (!x[k]) delete x[k];
  const d2 = { ...D, mov: [...D.mov.filter(m => m.id !== x.id), x] }, c = calculo(act(), d2), ops = [{ c: 'mov', id: x.id, d: x }];
  const msg = s.id ? 'Cambios guardados' : x.tipo === 'gasto' ? (c.libre < 0 && c.base ? `Guardado. ${c.falta ? 'Te faltan' : 'Te pasaste por'} ${P(c.exceso)}` : c.base ? `Guardado. Puedes gastar ${P(c.diario)} por día` : 'Gasto guardado') : { ingreso: 'Ingreso guardado', aporte: 'Apartado', abono: 'Abono registrado', pagotarjeta: 'Pago registrado' }[x.tipo];
  if (Q) return sigueCuadre(x, ops, d2);
  escribir(ops, msg); if (x.tipo === 'ingreso' && !s.id && C.mesDe(x.fecha) === act() && reparto(x, d2)) return; cerrar();
}

/* ---------- repartir un ingreso ---------- */
let Rp = null;
function reparto(x, d2) {
  const c = calculo(act(), d2), ob = c.objetivos.filter(o => o.o.tipo !== 'bolsa' && o.falta > 0), bo = c.objetivos.filter(o => o.o.tipo === 'bolsa' && o.meta), de = c.deudas.filter(d => d.falta > 0); if (!ob.length && !de.length && !bo.length) return false;
  const desde = o => conCaja(o) ? 'debito' : lugarId(x.medio);
  Rp = { ing: x.id, l: [...ob.map(o => ({ t: 'aporte', id: o.o.id, n: o.o.nombre, v: o.falta, on: true, m: desde(o.o) })), ...de.map(d => ({ t: 'abono', id: d.d.id, n: d.d.nombre, v: d.falta, on: d.d.modo === 'pct', m: desde(d.d), cj: conCaja(d.d) }))] };
  const f = (r, i) => `<li><label class="inter"><span><b>${esc(r.n)}</b><small>${P(r.v)}${r.t !== 'abono' ? '' : r.cj ? '. Va a su cajita' : '. Baja la deuda. Apágalo si aún no lo pagas'}</small></span><input type="checkbox" role="switch" data-rep="${i}" ${r.on ? 'checked' : ''}></label></li>`;
  abrir(`Recibiste ${P(x.monto)}`, `<p style="font-size:17px">Reparte antes de gastar. ${c.libre >= 0 ? `Después quedan ${N(c.libre)} libres: ${P(c.diario)} por día.` : `Aún faltan ${P(c.exceso)} para cubrir el mes.`}</p>${partes(c)}${ob.length ? `<div><h2>Mueve a tu ahorro</h2><ul class="lista">${Rp.l.map((r, i) => r.t === 'aporte' ? f(r, i) : '').join('')}</ul></div>` : ''}${de.length ? `<div><h2>Abona a tus deudas</h2><ul class="lista">${Rp.l.map((r, i) => r.t === 'abono' ? f(r, i) : '').join('')}</ul></div>` : ''}${bo.length ? `<p class="suave">${bo.map(o => `${esc(o.o.nombre)} tiene ${P(Math.max(0, o.queda))} para gastar`).join('. ')}.</p>` : ''}${x.medio === 'efectivo' && Rp.l.some(r => r.m === 'debito') ? '<p class="suave">Lo de las cajitas sale de tu cuenta de ahorros, no del efectivo.</p>' : ''}`, `<button type="button" class="b g p" data-a="repartir"></button>${bt('cerrar', 'Lo hago después')}`); textoRep(); return true;
}
const textoRep = () => { const s = C.suma(Rp.l.filter(r => r.on), r => r.v), b = $('[data-a=repartir]'); b.textContent = s ? `Apartar ${P(s)}` : 'Elige al menos uno'; b.disabled = !s; };

/* ---------- formularios ---------- */
let Fm = null;
function formulario(o) { Fm = { ...o, v: { ...o.v } }; pintarForm(); }
const visibles = () => Fm.campos.filter(k => !k.si || k.si(Fm.v));
function pintarForm() {
  const v = Fm.v, cs = visibles().map(k => {
    const id = 'f-' + k.k, ay = k.ayuda ? `<small>${k.ayuda}</small>` : '';
    if (k.t === 'seg') return `<div class="campo"><span class="et">${k.n}</span>${seg(['segF', k.n], k.ops, v[k.k]).replaceAll('data-a="segF"', `data-a="segF" data-k="${k.k}"`)}${ay}</div>`;
    if (k.t === 'pct') return `<div class="campo"><div class="fila"><label for="${id}">${k.n}</label><output class="pctv" id="${id}-o">${v[k.k]}%</output></div><input type="range" id="${id}" data-k="${k.k}" min="0" max="${k.max || 60}" step="1" value="${v[k.k]}" style="--v:${v[k.k] / (k.max || 60) * 100}%">${ay}</div>`;
    if (k.t === 'opc') return `<div class="campo"><label for="${id}">${k.n}</label><select id="${id}" data-k="${k.k}">${k.ops().map(([a, b]) => `<option value="${esc(a)}" ${a === v[k.k] ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>${ay}</div>`;
    if (k.t === 'area') return `<div class="campo"><label for="${id}">${k.n}</label><textarea id="${id}" data-k="${k.k}" placeholder="${k.ph || ''}">${esc(v[k.k] || '')}</textarea>${ay}</div>`;
    const val = k.t === 'dinero' ? (v[k.k] ? P(v[k.k]) : '') : k.t === 'dec' ? String(v[k.k] || '').replace('.', ',') : v[k.k] ?? '';
    return `<div class="campo" data-c="${k.k}" ${k.ver && !k.ver(v) ? 'hidden' : ''}><label for="${id}">${k.n}</label><input id="${id}" data-k="${k.k}" data-t="${k.t}" type="${k.t === 'fecha' ? 'date' : 'text'}" ${/dinero|num/.test(k.t) ? 'inputmode="numeric"' : k.t === 'dec' ? 'inputmode="decimal"' : ''} value="${esc(val)}" placeholder="${k.ph || (k.t === 'dinero' ? '$0' : '')}" autocomplete="off" ${k.t === 'texto' ? `maxlength="${k.largo || 40}"` : ''}>${ay}</div>`;
  }).join('');
  abrir(Fm.titulo, `<form id="form" style="display:contents" novalidate>${cs}<p class="efecto" id="f-vivo" style="font-weight:500"></p></form>`, `${Fm.pegar && navigator.clipboard?.readText ? bt('pegar', 'Pegar', { i: 'clipboard-text' }) : ''}${bt('guardarF', Fm.boton || 'Guardar', { c: 'g p' })}${Fm.extra || ''}${Fm.borrar ? `<button type="button" class="b mantener" data-m="borrarF" data-t="Sigue presionando">${Fm.textoBorrar || 'Mantén para borrar'}</button>` : ''}`); vivoF();
}
const vivoF = () => { const p = $('#f-vivo'); if (p) p.innerHTML = Fm.vivo ? Fm.vivo(Fm.v) || '' : ''; for (const k of Fm.campos) if (k.ver) { const e = $(`[data-c="${k.k}"]`, hoja); if (e) e.hidden = !k.ver(Fm.v); } };
function guardarF() {
  let mal = null; $$('.campo.mal', hoja).forEach(e => { e.classList.remove('mal'); $('.err', e)?.remove(); });
  for (const k of visibles().filter(k => !k.ver || k.ver(Fm.v))) { const e = k.req && !Fm.v[k.k] ? k.req : k.val?.(Fm.v[k.k], Fm.v); if (e) { const c = $(`[data-c="${k.k}"]`, hoja); if (c) { c.classList.add('mal'); c.insertAdjacentHTML('beforeend', `<small class="err" role="alert">${e}</small>`); mal ||= $('input', c); } else mal ||= $('#f-' + k.k); } }
  if (mal) return mal.focus(); Fm.guardar(Fm.v) !== false && cerrar();
}
const diaOk = v => v && (v < 1 || v > 31) ? 'Escribe un día entre 1 y 31' : '';

/* la tasa guarda su historia; si dos cajitas tenían la misma, cambian juntas */
const tasaDe = o => { const t = [...(o?.tasas || [])].sort((a, b) => a.d < b.d ? -1 : 1).at(-1); return t ? t.ea : 0; };
const conTasa = (o, ea, desde) => (o?.tasas || []).length ? [...o.tasas.filter(z => z.d !== C.hoy()), { d: C.hoy(), ea }] : [{ d: desde, ea }];
const otrasCajitas = (o, ea) => { const v = tasaDe(o); return !o || !v || !ea ? [] : ['obj', 'deuda'].flatMap(c => D[c].filter(x => x.id !== o.id && !x.hasta && tasaDe(x) === v).map(({ id, ...x }) => ({ c, id, d: { ...x, tasas: conTasa(x, ea) } }))); };
function formMeta(o) {
  const n = !o, m = act(), ts = o?.tasas || [], ea0 = tasaDe(o), pri = o && D.mov.filter(x => x.tipo === 'aporte' && x.objId === o.id && x.fecha >= ini()).map(x => x.fecha).sort()[0], v = { ea: ea0 || '', eaDesde: pri || C.hoy(), ...(o ? { ...o, pct: C.pctEn(o.hist, m) } : { tipo: 'ahorro', nombre: '', pct: 10 }) };
  formulario({ titulo: n ? 'Nueva meta' : 'Editar meta', v, campos: [
    { k: 'tipo', t: 'seg', n: 'Para qué es', ops: [['ahorro', 'Ahorrar'], ['emergencia', 'Emergencia'], ['bolsa', 'Gastar']], ayuda: { ahorro: 'Lo apartas y no lo tocas.', emergencia: 'Un fondo con meta total, para imprevistos.', bolsa: 'Una bolsa que gastas desde su tarjeta, sin bajar tu disponible.' }[v.tipo] },
    { k: 'nombre', t: 'texto', n: 'Nombre', ph: 'Ahorro', req: 'Ponle un nombre' }, { k: 'pct', t: 'pct', n: 'De cada ingreso' },
    { k: 'metaTotal', t: 'dinero', n: 'Meta total', ayuda: 'Cuánto necesitas en total. Con esto la app calcula cuándo llegas.', si: x => x.tipo !== 'bolsa' }, { k: 'inicial', t: 'dinero', n: 'Ya tienes ahorrado', ayuda: 'Lo que había antes de empezar con la app.', si: x => x.tipo !== 'bolsa' },
    { k: 'ea', t: 'dec', n: 'Rinde al año en % E.A.', ph: 'No rinde', ayuda: 'Copia la tasa exacta de tu cajita. Los rendimientos se suman cada día.', val: x => +x > 60 ? 'Revisa la tasa' : '', si: x => x.tipo !== 'bolsa' }, { k: 'eaDesde', t: 'fecha', n: 'Rinde desde', req: 'Elige la fecha', si: x => x.tipo !== 'bolsa' && !ts.length, ver: x => +x.ea > 0 }],
    vivo: x => { const h = { ...D, obj: [...D.obj.filter(z => z.id !== o?.id), { ...x, id: o?.id || 'n', desde: o?.desde || m, hist: { ...(o?.hist || {}), [m]: x.pct } }] }, c = calculo(m, h), y = c.objetivos.find(z => z.o.id === (o?.id || 'n')), e = c.sumaPct > 100 || c.pctComp > 100 && c.base; return `${c.base ? `Son ${P(y?.meta || 0)} de lo recibido en ${nMes(m)}.` : ''} ${e ? `<b style="color:var(--alerta)">Con esto comprometes ${c.base ? Math.round(c.pctComp) : c.sumaPct}% de tus ingresos.</b>` : `Tus porcentajes suman ${c.sumaPct}%.`}`; },
    guardar: x => { const { pct, id, ea, eaDesde, ...y } = x, t = y.tipo === 'bolsa' ? 0 : +ea || 0, mi = o?.id || nuevoId(); if (y.tipo === 'bolsa') y.cat ||= mi; const ot = t !== ea0 ? otrasCajitas(o, t) : []; if (t !== ea0) y.tasas = conTasa(o, t, eaDesde); escribir([...ot, { c: 'obj', id: mi, d: { ...y, nombre: y.nombre.trim(), hist: { ...(o?.hist || {}), [m]: pct }, desde: o?.desde || m, orden: o?.orden ?? D.obj.length } }], n ? 'Meta creada' : ot.length ? `Tasa cambiada en ${ot.length + 1} cajitas` : 'Meta actualizada'); },
    borrar: o && (() => archivar('obj', o, 'Meta borrada', D.mov.some(x => x.objId === o.id))) });
}
function archivar(c, o, msg, usado) { const a = C.sumaMes(act(), -1); escribir([usado && o.desde <= a || usado ? { c, id: o.id, d: { ...o, hasta: a } } : { c, id: o.id, d: null }], msg); }
/* ---------- ahorro que rinde y reparto de lo que sobra ---------- */
const metaDe = id => calculo(act()).objetivos.find(z => z.o.id === id);
function verAhorro(id) {
  R = Fm = null; const x = metaDe(id); if (!x) return; const o = x.o, a = C.ahorro(D, o, C.hoy()), mes30 = Math.round(a.exacto * (Math.pow(1 + a.ea / 100, 30 / 365) - 1));
  abrir(esc(o.nombre), `<p class="suave" style="font-size:17px">Tienes hoy</p><p class="monto" data-max="60">${P(a.total)}</p><ul class="lista"><li class="it" style="grid-template-columns:1fr auto"><span><b>Lo que has puesto</b></span>${N(a.puesto)}</li>${a.ea || a.rinde ? `<li class="it" style="grid-template-columns:1fr auto"><span><b>Rendimientos</b><small>${a.ea ? pct2(a.ea) + ' E.A., se suman cada día' : 'Ya no suma'}</small></span>${N(a.rinde)}</li>` : ''}</ul><p class="suave">${!a.ea ? 'Si lo guardas donde rinde, pon la tasa en Editar meta.' : a.dia >= 1 ? `Mañana suma cerca de ${P(Math.round(a.dia))} y en 30 días, ${P(mes30)}.` : 'Lo que apartes hoy empieza a rendir mañana.'}${o.metaTotal ? ` Llevas ${Math.min(100, Math.floor(a.total / o.metaTotal * 100))}% de ${P(o.metaTotal)}.` : ''}</p>${llega(x)}`, bt('apartar', 'Apartar más', { c: 'g p', id }) + `<div class="tres">${a.ea ? bt('cuadrar', 'Cuadrar', { id }) : ''}${bt('usarAhorro', 'Gastar', { id })}${bt('editarMeta', 'Editar', { id })}</div>`);
}
/* cuándo llega a la meta, y cuánto cambia con otro porcentaje */
const mesAnio = m => `${nMes(m)} de ${m.slice(0, 4)}`;
const textoLlega = (x, pct) => {
  const y = C.llegada(D, x, act(), pct); if (!y) return ''; if (y.listo) return 'Ya tienes la meta completa.'; if (!y.prom) return 'Cuando registres ingresos te digo la fecha.'; if (!y.fin) return y.lejos ? 'A ese ritmo tardas más de 50 años.' : 'Así no llegas. Sube el porcentaje.';
  const z = pct !== x.pct && C.llegada(D, x, act(), x.pct), n = z?.fin ? C.difMes(y.fin, z.fin) : 0;
  return `Llegas en <b>${mesAnio(y.fin)}</b>${n ? `, ${pl(Math.abs(n), 'mes', 'meses')} ${n > 0 ? 'antes' : 'después'}` : z?.fin ? ', el mismo mes' : ''}.`;
};
function llega(x) {
  const o = x.o; if (!o.metaTotal) return '<p class="suave">Pon la meta total en Editar meta y te digo cuándo llegas.</p>'; const y = C.llegada(D, x, act(), x.pct); if (y.listo || !y.prom) return `<p>${textoLlega(x, x.pct)}</p>`;
  return `<div class="campo"><div class="fila"><label for="ll">Si apartas de cada ingreso</label><output class="pctv" id="ll-o">${x.pct}%</output></div><input type="range" id="ll" data-id="${o.id}" min="1" max="60" step="1" value="${x.pct}" style="--v:${(x.pct - 1) / 59 * 100}%"><p id="ll-t" aria-live="polite" style="font-size:17px;padding-top:6px">${textoLlega(x, x.pct)}</p><button type="button" class="b" id="ll-b" data-a="ajustePct" data-id="${o.id}" style="margin:8px 0" hidden></button><small>Con ${P(y.prom)} de ingresos al mes${o.tasas ? ' y los rendimientos' : ''}${y.firme ? '' : '. Se afina cuando completes un mes'}.</small></div>`;
}
function formCuadre(o, c = 'obj') {
  const a = c === 'deuda' ? C.cajaDeuda(D, o, C.hoy()) : C.ahorro(D, o, C.hoy()), { id, ...z } = o;
  formulario({ titulo: 'Cuadrar con mi banco', v: { saldo: a.total }, campos: [{ k: 'saldo', t: 'dinero', n: `Cuánto hay hoy en ${esc(o.nombre)}`, req: 'Escribe el saldo', ayuda: 'Mira el saldo de tu cajita y escríbelo sin centavos.' }], vivo: x => { const d = x.saldo - a.total; return d ? `La app calcula ${P(a.total)}. ${d > 0 ? 'Sumo' : 'Resto'} ${P(Math.abs(d))} a los rendimientos.` : 'Coincide con la app.'; },
    guardar: x => { if (x.saldo === a.total) return avisar('Ya coincide con la app'); escribir([{ c, id: o.id, d: { ...z, ajustes: [...(o.ajustes || []), { f: C.hoy(), v: Math.round((x.saldo - a.exacto) * 100) / 100 }] } }], 'Saldo cuadrado'); } });
}
function formSobra() {
  const s = D.cfg.sobra || {}, r = C.reglaSobra(D), os = D.obj.filter(x => x.tipo !== 'bolsa' && !x.hasta), ds = D.deuda.filter(x => !x.hasta), lista = l => [...l.map(x => [x.id, x.nombre]), ['', 'Ninguno']], q = x => ({ ...D, cfg: { ...D.cfg, sobra: { ...s, activo: x.activo === 'si', obj: x.obj, deuda: x.deuda, pct: x.pct } } });
  formulario({ titulo: 'Lo que sobre del mes', v: { activo: s.activo === false ? 'no' : 'si', obj: r ? r.obj?.id || '' : os[0]?.id || '', deuda: r ? r.deuda?.id || '' : ds[0]?.id || '', pct: s.pct ?? 50 }, campos: [
    { k: 'activo', t: 'seg', n: 'Cuando termine el mes', ops: [['si', 'Repartirlo'], ['no', 'No repartir']] }, { k: 'obj', t: 'opc', n: 'Ahorro', ops: () => lista(os), si: x => x.activo === 'si' }, { k: 'deuda', t: 'opc', n: 'Deuda', ops: () => lista(ds), si: x => x.activo === 'si' }, { k: 'pct', t: 'pct', max: 100, n: 'Parte para el ahorro', si: x => x.activo === 'si' && x.obj && x.deuda }],
    vivo: x => { if (x.activo !== 'si') return 'La app no te propone nada al cerrar el mes.'; const z = C.reglaSobra(q(x)); return z ? `${may(repartoTxt(z))}. ${C.plata(D, C.hoy()) ? 'Solo lo que quede en la cuenta; el efectivo pasa al otro mes. ' : ''}El día 1 te muestro cuánto fue y confirmas.` : 'Elige un ahorro o una deuda.'; },
    guardar: x => { cfg({ sobra: q(x).cfg.sobra }, 'Guardado'); } });
}
/* la plata se mueve por fuera de la app, así que el reparto se confirma */
function formRepartir(m) {
  const x = C.sobrantes(D, C.hoy()).find(z => z.m === m); if (!x) return; const fin = C.fecha(m, 31);
  formulario({ titulo: `Lo que sobró en ${nMes(m)}`, boton: 'Ya lo repartí', extra: bt('dejarSobra', `Dejarlo para gastar en ${nMes(act())}`, { v: m }), v: { total: x.monto }, campos: [{ k: 'total', t: 'dinero', n: 'Cuánto repartes', req: 'Escribe el monto', ayuda: x.efectivo ? `Es lo que sobró en la cuenta. Los ${P(x.efectivo)} en efectivo quedan para ${nMes(act())}.` : 'Es lo que calcula la app. Cámbialo si en tu cuenta quedó otra cosa.' }],
    vivo: v => { const p = C.partir(D, v.total, C.hoy()); return [p.ahorro && `Pasa ${P(p.ahorro)} a ${esc(p.obj.nombre)}`, p.abono && `${p.ahorro ? 'abona' : 'Abona'} ${P(p.abono)} a ${esc(p.deuda.nombre)}`].filter(Boolean).join(' y ') + '.'; },
    guardar: v => { const p = C.partir(D, v.total, C.hoy()), b = { fecha: fin, real: C.hoy(), sobra: m, nota: 'Lo que sobró de ' + nMes(m), medio: 'debito', creado: Date.now() }; escribir([p.ahorro && { c: 'mov', id: nuevoId(), d: { tipo: 'aporte', monto: p.ahorro, objId: p.obj.id, ...b } }, p.abono && { c: 'mov', id: nuevoId(), d: { tipo: 'abono', monto: p.abono, deudaId: p.deuda.id, ...b } }].filter(Boolean), `Repartiste ${P(p.ahorro + p.abono)}`); } });
}
function formDeuda(o) {
  const n = !o, m = act(), mp = mesPlan(), x0 = o && (C.enPrueba(D, m) ? { saldo: o.saldo, abonado: 0 } : calculo(m).deudas.find(z => z.d.id === o.id)), cj = conCaja(o) && x0?.caja, ea0 = tasaDe(o), pri = o && D.mov.filter(x => x.tipo === 'abono' && x.deudaId === o.id && x.fecha >= ini()).map(x => x.fecha).sort()[0], v = o ? { ...o, ea: ea0 || '', eaDesde: pri || C.hoy(), saldo: cj ? x0.debes : x0?.saldo ?? o.saldo, pct: C.pctEn(o.hist, m) || 10, plazo: o.plazo || C.fecha(C.sumaMes(m, 6), 31), dia: o.dia || '' } : { nombre: '', saldo: 0, interes: '', modo: 'pct', pct: 10, plazo: C.fecha(C.sumaMes(m, 6), 31), dia: '', ea: '', eaDesde: C.hoy() };
  const arma = x => ({ id: o?.id || 'n', nombre: x.nombre.trim(), interes: +x.interes || 0, modo: x.modo, plazo: x.modo === 'plazo' ? x.plazo : '', dia: +x.dia || 0, hist: x.modo === 'pct' ? { ...(o?.hist || {}), [m]: x.pct } : o?.hist || {}, ajustes: o?.ajustes, tasas: (+x.ea || 0) !== ea0 ? conTasa(o, +x.ea || 0, x.eaDesde) : o?.tasas,
    ...(o && x.saldo === v.saldo ? { saldo: o.saldo, desde: o.desde, rBase: o.rBase } : cj ? { saldo: Math.max(0, x.saldo - cj.total) + x0.todo, desde: m, rBase: cj.ganado } : { saldo: x.saldo + (x0?.todo || 0), desde: m }) });
  formulario({ titulo: n ? 'Nueva deuda' : 'Editar deuda', v, campos: [
    { k: 'nombre', t: 'texto', n: 'A quién le debes', ph: 'Familia', req: 'Escribe a quién le debes' }, { k: 'saldo', t: 'dinero', n: cj ? 'Cuánto le debes, sin restar la cajita' : 'Cuánto debes hoy', req: 'Escribe el saldo' }, { k: 'interes', t: 'dec', n: 'Interés mensual en %', ph: 'Sin interés', ayuda: 'Déjalo vacío si no te cobran.' },
    { k: 'modo', t: 'seg', n: 'Cómo la pagas', ops: [['pct', 'Por porcentaje'], ['plazo', 'Con plazo']] }, { k: 'pct', t: 'pct', n: 'De cada ingreso', si: x => x.modo === 'pct' }, { k: 'plazo', t: 'fecha', n: 'Fecha límite', si: x => x.modo === 'plazo', req: 'Elige la fecha' }, { k: 'dia', t: 'num', n: 'Día de pago del mes', ph: 'Opcional', val: diaOk },
    { k: 'ea', t: 'dec', n: 'La cajita donde la juntas rinde % E.A.', ph: 'No uso cajita', ayuda: 'Para cuando guardas los abonos y le pagas después. Los rendimientos también cuentan para la deuda.', val: x => +x > 60 ? 'Revisa la tasa' : '' }, { k: 'eaDesde', t: 'fecha', n: 'Rinde desde', req: 'Elige la fecha', si: () => !conCaja(o), ver: x => +x.ea > 0 }],
    vivo: x => { if (!x.saldo) return ''; const y = arma(x), mq = y.modo === 'pct' && !C.enPrueba(D, m) ? m : mp, c = calculo(mq, { ...D, deuda: [...D.deuda.filter(z => z.id !== y.id), y] }), z = c.deudas.find(q => q.d.id === y.id); if (!z) return ''; const e = c.base && c.pctComp > 100 ? ` <b style="color:var(--alerta)">Comprometes ${Math.round(c.pctComp)}% de tus ingresos.</b>` : ''; return (y.modo === 'plazo' ? `Cuota de ${P(z.cuota)} al mes${y.plazo < C.hoy() ? '. Esa fecha ya pasó' : ''}.` : z.proy.fin ? `Terminas en ${nMes(z.proy.fin)} de ${z.proy.fin.slice(0, 4)}, con ${P(z.cuota)} ${mq === m ? 'este mes' : 'en ' + nMes(mq)}.` : z.proy.noBaja ? '<b style="color:var(--alerta)">Así no cubres ni el interés.</b>' : 'La fecha aparece cuando registres ingresos.') + e; },
    guardar: x => { const { id, ...y } = arma(x), ot = (+x.ea || 0) !== ea0 ? otrasCajitas(o, +x.ea || 0) : []; escribir([...ot, { c: 'deuda', id: o?.id || nuevoId(), d: y }], n ? 'Deuda agregada' : ot.length ? `Tasa cambiada en ${ot.length + 1} cajitas` : 'Deuda actualizada'); }, borrar: o && (() => archivar('deuda', o, 'Deuda borrada', D.mov.some(x => x.deudaId === o.id))) });
}
/* ---------- la cajita de una deuda ---------- */
const deudaDe = id => calculo(act()).deudas.find(z => z.d.id === id);
function verCaja(id) {
  R = Fm = null; const x = deudaDe(id); if (!x?.caja) return; const d = x.d, a = x.caja, li = (t, s, v) => `<li class="it" style="grid-template-columns:1fr auto"><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span>${N(v)}</li>`;
  abrir(esc(d.nombre), `<div><p class="suave" style="font-size:17px">En la cajita tienes</p><p class="monto" data-max="60">${P(a.total)}</p></div><ul class="lista">${li('Lo que has puesto', '', a.puesto)}${li('Rendimientos', a.ea ? pct2(a.ea) + ' E.A., se suman cada día' : 'Ya no suma', a.rinde)}${li('Le debes', '', x.debes)}${li('Te falta juntar', 'Lo que debes menos la cajita', x.saldo)}</ul><p class="suave">${!x.saldo ? 'Ya tienes todo. Págale cuando quieras.' : `${a.dia >= 1 ? `Mañana suma cerca de ${P(Math.round(a.dia))}. ` : ''}${x.proy?.fin ? `La completas en ${mesAnio(x.proy.fin)}.` : ''}`}</p>`, (x.saldo ? bt('abonar', 'Abonar', { c: 'g p', id }) : bt('entrega', 'Ya le pagué', { c: 'g p', id })) + `<div class="tres">${bt('cuadrar', 'Cuadrar', { id, v: 'deuda' })}${x.saldo ? bt('entrega', 'Ya le pagué', { id }) : ''}${bt('editarDeuda', 'Editar', { id })}</div>`);
}
function formEntrega(id) {
  const x = deudaDe(id); if (!x?.caja) return; const a = x.caja, tope = Math.min(a.total, x.debes);
  formulario({ titulo: `Pagarle a ${esc(x.d.nombre)}`, boton: 'Registrar pago', v: { monto: tope }, campos: [{ k: 'monto', t: 'dinero', n: 'Cuánto le entregaste', req: 'Escribe el monto', ayuda: `Sale de la cajita, que tiene ${P(a.total)}.`, val: v => v > a.total ? `En la cajita hay ${P(a.total)}` : '' }], vivo: v => v.monto > a.total ? '' : x.debes - v.monto > 0 ? `Le sigues debiendo ${P(x.debes - v.monto)} y en la cajita quedan ${P(a.total - v.monto)}.` : 'Quedas a paz y salvo.',
    guardar: v => { escribir([{ c: 'mov', id: nuevoId(), d: { tipo: 'entrega', deudaId: id, monto: v.monto, fecha: C.hoy(), nota: '', creado: Date.now() } }], v.monto >= x.debes ? 'Pagaste toda la deuda' : `Le pagaste ${P(v.monto)}`); } });
}
/* si una meta ya rinde y los abonos de una deuda no dicen dónde están, se pregunta una vez */
const sinCaja = () => { const o = D.obj.find(o => !o.hasta && tasaDe(o) > 0), d = o && D.deuda.find(d => !d.hasta && d.modo === 'pct' && !d.tasas && D.mov.some(x => x.tipo === 'abono' && x.deudaId === d.id && x.fecha >= ini())); return d ? { o, d } : null; };
function preguntaCaja() {
  const x = sinCaja(); if (!x) return; const { o, d } = x, a = C.ahorro(D, o, C.hoy()), b = C.cajaDeuda(D, { ...d, tasas: o.tasas }, C.hoy());
  abrir(`¿Dónde guardas lo de ${esc(d.nombre)}?`, `<p style="font-size:17px">Si los abonos están en una cajita como la de ${esc(o.nombre)}, la app les suma ${pct2(tasaDe(o))} E.A. cada día y eso también baja lo que te falta.</p><ul class="lista"><li class="it" style="grid-template-columns:1fr auto"><span><b>${esc(d.nombre)}</b><small>Con los rendimientos hasta hoy</small></span>${N(b.total)}</li><li class="it" style="grid-template-columns:1fr auto"><span><b>${esc(o.nombre)}</b></span>${N(a.total)}</li></ul>`, bt('cajaSi', 'Está en una cajita igual', { c: 'g p' }) + bt('editarDeuda', 'En una con otra tasa', { id: d.id }) + bt('cajaNo', 'No, le pago directo'));
}
function cajaSi() {
  const x = sinCaja(); if (!x) return; const { o, d: { id, ...d } } = x, a = C.ahorro(D, o, C.hoy()), b = C.cajaDeuda(D, { ...d, id, tasas: o.tasas }, C.hoy()), y = { ...d, tasas: o.tasas, ...(a.puesto === b.puesto && o.ajustes ? { ajustes: o.ajustes } : {}) };
  escribir([{ c: 'deuda', id, d: y }], 'La deuda ya suma rendimientos'); D.deuda = D.deuda.map(z => z.id === id ? { id, ...y } : z); verCaja(id);
}

/* ---------- la plata: efectivo, cuenta y cuadre de la semana ---------- */
let Q = null; // lo que dijo tener mientras busca lo que falta por anotar
const nLugar = { ef: 'efectivo', cu: 'debito' };
function seccionPlata(c) {
  const p = c.plata; if (!p) return ''; const q = c.quita, l = [[q.tarjeta, 'de ' + esc(nTj())], [q.apartar + q.deudas, 'por apartar'], [q.fijos, 'de fijos por pagar'], [q.bolsas, 'de tu bolsa'], [q.sobra, 'por repartir'], [q.luego, 'que son del otro mes']].filter(x => x[0] > 0).map(([v, t]) => `${P(v)} ${t}`);
  const son = `Suman ${P(p.total)}${l.length ? `. Menos ${nombres(l)}, ${c.libre < 0 ? `te faltan ${P(-c.libre)}` : `te quedan ${P(c.libre)} libres`}.` : c.libre === p.total ? ', lo mismo que tienes libre.' : '.'}`;
  const t = (n, v, s) => `<button class="toca" data-a="plata"><span>${n}</span>${N(v)}${s ? `<small>${s}</small>` : ''}</button>`;
  return `<section class="sec"><div class="fila"><h2>Tu plata</h2><button class="enlace" data-a="cuadre">Cuadrar</button></div><div class="plata">${t('Efectivo', p.ef, '')}${t('Cuenta de ahorros', p.cu, '')}</div><p class="suave" style="padding:8px 0 10px">${son}</p>${bt('traslado', 'Consignar o retirar', { c: 'c', i: 'arrows-clockwise' })}</section>`;
}
function verPlata() {
  R = Fm = null; const p = C.plata(D, C.hoy()); if (!p) return formCuadrar(); const c = calculo(act()), li = (i, t, s, v) => `<li class="it"><span class="ic">${I(i)}</span><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span>${N(v)}</li>`;
  const cj = [...c.objetivos.filter(x => x.ea).map(x => [x.o.nombre, x.total]), ...c.deudas.filter(x => x.caja?.total).map(x => [x.d.nombre, x.caja.total])];
  abrir('Tu plata', `<ul class="lista">${li('money', 'Efectivo', '', p.ef)}${li('bank', 'Cuenta de ahorros', p.tarjeta ? `${P(p.tarjeta)} ya los gastaste con ${esc(nTj())}` : '', p.cu)}${cj.map(([n, v]) => li('coins', 'Cajita de ' + esc(n), '', v)).join('')}</ul><p class="suave">Último cuadre: ${fDia(p.f).toLowerCase()}. ${p.ef < 0 || p.cu < 0 ? 'Un saldo en negativo dice que falta anotar algo o pasar plata de un lado al otro.' : ''}</p>`, bt('cuadre', 'Hacer el cuadre', { c: 'g p' }) + bt('traslado', 'Consignar o retirar'));
}
function formTraslado() {
  const p = C.plata(D, C.hoy()); if (!p) return formCuadrar();
  formulario({ titulo: 'Consignar o retirar', v: { de: p.ef > 0 ? 'efectivo' : 'debito', monto: 0 }, campos: [{ k: 'de', t: 'seg', n: 'Qué hiciste', ops: [['efectivo', 'Consigné'], ['debito', 'Retiré']] }, { k: 'monto', t: 'dinero', n: 'Cuánto', req: 'Escribe el monto', ayuda: `Tienes ${P(p.ef)} en efectivo y ${P(p.cu)} en la cuenta.` }],
    vivo: x => { const s = x.monto * (x.de === 'efectivo' ? -1 : 1), a = p.ef + s, b = p.cu - s; return !x.monto ? 'Solo cambia de lugar: tu disponible queda igual.' : a < 0 || b < 0 ? `Es más de lo que tienes anotado ${a < 0 ? 'en efectivo' : 'en la cuenta'}. Si está bien, haz un cuadre después.` : `Quedan ${P(a)} en efectivo y ${P(b)} en la cuenta.`; },
    guardar: x => { escribir([traslado(x.de, x.monto)], x.de === 'efectivo' ? `Consignaste ${P(x.monto)}` : `Retiraste ${P(x.monto)}`); } });
}
const traslado = (medio, monto) => ({ c: 'mov', id: nuevoId(), d: { tipo: 'traslado', medio, monto, fecha: C.hoy(), nota: '', creado: Date.now() } });
/* si el total cuadra pero la plata cambió de lado, queda anotado el paso: m es cuánto más hay en efectivo */
const paso = m => m ? [traslado(m > 0 ? 'debito' : 'efectivo', Math.abs(m))] : [];
const opCuadre = (q, dif) => ({ c: 'cfg', id: 'ajustes', d: { ...D.cfg, cuadre: { f: C.hoy(), ts: Date.now() + 1, ef: q.ef, cu: q.cu, hist: [...(D.cfg.cuadre?.hist || []).slice(0, 1), ...(D.cfg.cuadre?.hist || []).slice(1).slice(-150), { f: C.hoy(), dif }] } } });
function formCuadrar() {
  const p = C.plata(D, C.hoy()), dif = x => (x.ef || 0) + (x.cu || 0) - (p ? p.total : 0), ay = v => p ? `Según lo anotado: ${P(v)}.` : '';
  formulario({ titulo: p ? 'Cuadre de la semana' : '¿Cuánto tienes hoy?', boton: p ? 'Revisar' : 'Guardar', v: { ef: '', cu: '' }, campos: [{ k: 'ef', t: 'dinero', n: 'En efectivo', ayuda: ay(p?.ef) || 'Billetera, alcancía, lo que tengas en la mano.' }, { k: 'cu', t: 'dinero', n: 'En la cuenta de ahorros', ayuda: `Sin contar las cajitas. ${ay(p?.cu)}`, val: (v, x) => !v && !x.ef && !p ? 'Escribe cuánto tienes' : '' }],
    vivo: x => { if (!x.ef && !x.cu) return ''; if (!p) return `Son ${P((x.ef || 0) + (x.cu || 0))}. Desde ahora la app lleva la cuenta de cada uno.`; const d = dif(x), m = (x.ef || 0) - p.ef; return !d ? m ? `Cuadra. Pasaste ${P(Math.abs(m))} ${m > 0 ? 'de la cuenta a efectivo' : 'de efectivo a la cuenta'}.` : 'Todo cuadra.' : d < 0 ? `Te faltan ${P(-d)} por anotar.` : `Tienes ${P(d)} más de lo anotado.`; },
    guardar: x => { const q = { ef: x.ef || 0, cu: x.cu || 0 }, d = p ? dif(x) : 0; if (!d) { escribir([...(p ? paso(q.ef - p.ef) : []), opCuadre(q, 0)], p ? 'Cuadre listo: todo está anotado' : 'Listo. Ya sé cuánto tienes en cada lado'); return; } Q = q; pasoCuadre(D); return false; } });
}
/* la diferencia se busca antes de cerrar el cuadre: se anota lo que recuerde y el resto queda como sin identificar */
function pasoCuadre(d2) {
  const p = C.plata(d2, C.hoy()), d = Q.ef + Q.cu - p.total, falta = d < 0; R = Fm = null; Q.d = d; Q.p = p.ef; Q.medio = nLugar[(falta ? Q.ef - p.ef < Q.cu - p.cu : Q.ef - p.ef > Q.cu - p.cu) ? 'ef' : 'cu'];
  const u = d2.mov.filter(x => (x.tipo === 'gasto' || x.tipo === 'ingreso') && (x.creado || 0) > D.cfg.cuadre.ts && C.mesDe(x.fecha) >= C.mesDe(D.cfg.cuadre.f)).sort(orden).slice(0, 5), f = (t, a, b) => `<li class="it" style="grid-template-columns:1fr auto"><span><b>${t}</b><small>Según lo anotado: ${P(a)}</small></span>${N(b)}</li>`;
  abrir(falta ? `Te faltan ${P(-d)}` : `Tienes ${P(d)} de más`, `<p style="font-size:17px">${falta ? 'Hay algún gasto sin anotar. Mira lo último que registraste, a ver qué falta.' : 'Puede ser un ingreso sin anotar o un gasto que registraste dos veces.'}</p><ul class="lista">${f('Efectivo', p.ef, Q.ef)}${f('Cuenta de ahorros', p.cu, Q.cu)}</ul>${u.length ? `<div><h2>Lo último que anotaste</h2><ul class="lista">${u.map(x => filaMov(x).replace('data-a="editar"', 'disabled')).join('')}</ul></div>` : ''}`,
    bt('cuadreAnota', falta ? 'Anotar un gasto' : 'Anotar un ingreso', { c: 'g p' }) + bt('cuadreResto', falta ? `Dejar ${P(-d)} sin identificar` : `Sumar ${P(d)} a lo disponible`));
}
function sigueCuadre(x, ops, d2) {
  const p = C.plata(d2, C.hoy()), q = Q, d = q.ef + q.cu - p.total; if (d) { escribir(ops); return pasoCuadre(d2); }
  escribir([...ops, ...paso(q.ef - p.ef), opCuadre(q, 0)], 'Cuadre listo: todo está anotado'); if (x.tipo === 'ingreso' && C.mesDe(x.fecha) === act() && reparto(x, d2)) return; cerrar();
}
function cuadreResto() {
  const q = Q, d = q.d, ops = d < 0 ? [{ c: 'mov', id: nuevoId(), d: { tipo: 'gasto', monto: -d, marca: 'gusto', medio: q.medio, fecha: C.hoy(), nota: 'Sin identificar', creado: Date.now() } }] : [];
  escribir([...ops, ...paso(q.ef - q.p - (q.medio === 'efectivo' ? d : 0)), opCuadre(q, d)], d < 0 ? `Cuadre listo. ${P(-d)} quedan como gasto sin identificar` : `Cuadre listo. ${P(d)} más disponibles`); cerrar();
}
function formFijo(o) {
  formulario({ titulo: o ? 'Editar gasto fijo' : 'Nuevo gasto fijo', v: o ? { ...o, medio: medioId(o.medio) } : { nombre: '', monto: 0, dia: '', medio: 'debito' }, campos: [
    { k: 'nombre', t: 'texto', n: 'Qué es', ph: 'Suplementos', req: 'Escribe qué es' }, { k: 'monto', t: 'dinero', n: 'Cuánto pagas al mes', req: 'Escribe el monto' }, { k: 'dia', t: 'num', n: 'Día de cobro', ph: '15', req: 'Escribe el día', val: diaOk }, { k: 'medio', t: 'opc', n: 'Con qué lo pagas', ops: () => medios().map(c => [c.id, c.n]) }],
    guardar: x => { escribir([{ c: 'fijo', id: o?.id || nuevoId(), d: { ...x, nombre: x.nombre.trim(), dia: +x.dia, desde: o?.desde || act() } }], o ? 'Gasto fijo actualizado' : 'Gasto fijo agregado'); }, borrar: o && (() => archivar('fijo', o, 'Gasto fijo borrado', D.mov.some(x => x.fijoId === o.id))) });
}
/* la cuota de manejo es un gasto fijo pagado con la misma tarjeta: así también entra en el extracto */
function formTarjeta() {
  const t = D.cfg.tarjeta || {}, f = leer('fijo', 'manejo'), viva = f && !f.hasta, quita = () => viva ? [D.mov.some(x => x.fijoId === 'manejo') ? { c: 'fijo', id: 'manejo', d: { ...f, hasta: C.sumaMes(act(), -1) } } : { c: 'fijo', id: 'manejo', d: null }] : [], ajustes = tarjeta => ({ c: 'cfg', id: 'ajustes', d: { ...D.cfg, tarjeta } });
  formulario({ titulo: 'Tarjeta de crédito', v: { nombre: t.nombre || 'Nu', corte: t.corte || '', pago: t.pago || '', cupo: t.cupo || 0, manejo: viva ? f.monto : 0, cobro: f?.siempre ? 'siempre' : 'uso' }, campos: [{ k: 'nombre', t: 'texto', n: 'Nombre', req: 'Ponle un nombre', ayuda: 'No escribas el número de la tarjeta.' }, { k: 'cupo', t: 'dinero', n: 'Cupo' }, { k: 'corte', t: 'num', n: 'Día de corte', ph: 'Lo ves en la app de Nu', val: diaOk }, { k: 'pago', t: 'num', n: 'Día límite de pago', val: diaOk }, { k: 'manejo', t: 'dinero', n: 'Cuota de manejo al mes', ayuda: `Cuenta desde ${nMes(viva ? f.desde : mesPlan())}. Déjala vacía si no te cobran.` }, { k: 'cobro', t: 'seg', n: 'Cuándo cuenta', ops: [['uso', 'Solo si compro'], ['siempre', 'Siempre']], ayuda: '“Solo si compro” la activa con tu primera compra del mes con la tarjeta.' }], vivo: x => +x.corte && +x.pago ? `Lo que compres hasta el ${x.corte} lo pagas a más tardar el ${x.pago}${+x.pago <= +x.corte ? ' del mes siguiente' : ''}.` : '',
    guardar: x => { const n = x.nombre.trim(), m = x.manejo ? [{ c: 'fijo', id: 'manejo', d: { cat: 'otros', medio: 'tarjeta', ...(f || {}), hasta: undefined, siempre: x.cobro === 'siempre', nombre: 'Cuota de manejo ' + n, monto: x.manejo, dia: viva ? f.dia : +x.corte || 1, desde: viva ? f.desde : mesPlan() } }] : quita(); escribir([ajustes({ activa: true, nombre: n, corte: +x.corte || 0, pago: +x.pago || 0, cupo: x.cupo || 0 }), ...m], 'Tarjeta guardada'); }, borrar: t.activa && (() => escribir([ajustes({ ...t, activa: false }), ...quita()], 'Tarjeta quitada')), textoBorrar: 'Mantén para quitarla' });
}
const formNum = (titulo, k, n, v, g, t = 'num', ay) => formulario({ titulo, v: { x: v }, campos: [{ k: 'x', t, n, req: 'Escribe un valor', ayuda: ay }], guardar: o => g(o.x) });

/* ---------- trayectos ---------- */
const TRAMOS = [['Mañana', 'ida'], ['Mañana', 'vuelta'], ['Tarde', 'ida'], ['Tarde', 'vuelta']], DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
let T = null; // la semana abierta: manda sobre lo guardado mientras la hoja está abierta
const conT = () => ({ ...D, viaje: [...D.viaje.filter(w => w.id !== T.id), { id: T.id, v: T.v, r: T.r }] });
const rangoT = l => { const v = C.sumaDias(l, 4), a = nMes(l).slice(0, 3), b = nMes(v).slice(0, 3); return a === b ? `${C.diaDe(l)} al ${C.diaDe(v)} ${b}` : `${C.diaDe(l)} ${a} al ${C.diaDe(v)} ${b}`; };
function abrirT(l, sigue) {
  const c = D.cfg.trayectos; if (!c?.personas?.length) return formTrayectos(); R = Fm = null; const L = C.lunes(C.hoy()), w = D.viaje.find(x => x.id === (l || L)); T = { id: l || L, v: w?.v || c.tarifa, r: structuredClone(w?.r || {}) };
  const ps = C.trayectos(conT(), C.hoy()).personas.filter(p => !p.fuera || T.r[p.id] || p.debe), dias = DIAS.map((n, d) => [n, C.sumaDias(T.id, d)]), h = C.hoy();
  const cuerpo = `<div class="fila"><button type="button" class="redondo" data-a="semanaT" data-v="-1" aria-label="Semana anterior">${I('caret-left')}</button><b aria-live="polite">${T.id === L ? 'Esta semana, ' : ''}${rangoT(T.id)}</b><button type="button" class="redondo" data-a="semanaT" data-v="1" aria-label="Semana siguiente" ${T.id >= L ? 'disabled' : ''}>${I('caret-right')}</button></div>
<div class="viajes dias" aria-hidden="true"><span></span>${dias.map(([n, f]) => `<span class="${f === h ? 'hoy' : ''}">${n === 'Miércoles' ? 'X' : n[0]}<small>${C.diaDe(f)}</small></span>`).join('')}</div>
${ps.map(p => `<div class="viajes" role="group" aria-label="${esc(p.n)}"><div class="p"><p><b>${esc(p.n)}</b><small id="t-${p.id}"></small></p>${bt('cobrar', '', { c: 'c', id: p.id })}</div>${TRAMOS.map(([a, b], t) => `<span class="tr" aria-hidden="true">${a}<small>${b}</small></span>${dias.map(([n, f], d) => `<button type="button" class="v" data-a="marcaT" data-p="${p.id}" data-k="${d}${t}" aria-label="${esc(p.n)}, ${n.toLowerCase()} ${C.diaDe(f)}, ${a.toLowerCase()} ${b}" ${f > h ? 'disabled' : ''}></button>`).join('')}`).join('')}</div>`).join('')}`;
  if (sigue && $('.viajes', hoja)) { $('.cuerpo', hoja).innerHTML = cuerpo; } else abrir('Trayectos', cuerpo, `<p class="suave" id="t-nota" aria-live="polite"></p>${bt('editarT', 'Cambiar personas o valor')}`); refrescarT();
}
function refrescarT() {
  const x = C.trayectos(conT(), C.hoy()), w = x.semanas.find(w => w.id === T.id), hay = Object.values(T.r).some(o => Object.values(o).some(x.pagado));
  $$('.v', hoja).forEach(b => { const z = T.r[b.dataset.p]?.[b.dataset.k], pago = !!z && x.pagado(z); b.setAttribute('aria-pressed', !!z); b.classList.toggle('pago', pago); b.innerHTML = z ? I('check', 's') + (pago ? '<span class="vh">pagado</span>' : '') : ''; });
  for (const p of x.personas) {
    const e = $('#t-' + p.id), b = $(`[data-a=cobrar][data-id="${p.id}"]`, hoja); if (!e) continue; const y = w?.por[p.id], otras = p.debe - (y?.debe || 0);
    e.textContent = `${y?.n ? pl(y.n, 'trayecto') : 'Sin trayectos'}${otras ? `. Debe ${P(otras)} de otras semanas` : ''}`; b.textContent = p.debe ? `Cobrar ${P(p.debe)}` : 'Al día'; b.disabled = !p.debe;
  }
  $('#t-nota').textContent = hay ? 'Con borde: ya te lo pagaron.' : '';
}
async function marcaT(e) {
  const { p, k } = e.dataset, z = T.r[p]?.[k]; if (z && C.trayectos(conT(), C.hoy()).pagado(z)) { $('#t-nota').textContent = 'Ese ya te lo pagaron. Para cambiarlo, borra antes ese ingreso en Movimientos.'; return; }
  const era = T, antes = structuredClone(T.r), o = T.r[p] ||= {}; z ? delete o[k] : o[k] = 1; if (!Object.keys(o).length) delete T.r[p];
  const d = Object.keys(T.r).length ? { v: T.v, r: structuredClone(T.r) } : null, va = escribir([{ c: 'viaje', id: T.id, d }]); refrescarT(); if (!await va && T === era) { T.r = antes; hoja.open && $('.viajes', hoja) && refrescarT(); }
}
function formTrayectos() {
  const c = D.cfg.trayectos, viva = c?.personas.filter(p => !p.fuera) || [], lista = t => [...new Set(t.split(/,|\sy\s/).map(x => x.trim()).filter(Boolean))].slice(0, 6);
  formulario({ titulo: 'Trayectos', v: { quien: viva.map(p => p.n).join(', '), tarifa: c?.tarifa || 0 }, campos: [{ k: 'quien', t: 'texto', n: 'A quiénes llevas', ph: 'Nombres separados por coma', req: 'Escribe al menos un nombre', largo: 90 }, { k: 'tarifa', t: 'dinero', n: 'Cuánto cobras por trayecto a cada uno', req: 'Escribe el valor', ayuda: c ? 'El cambio vale desde esta semana.' : '' }],
    vivo: x => { const l = lista(x.quien || ''); return l.length && x.tarifa ? `Un trayecto con ${l.length > 1 ? 'todos' : esc(l[0])} suma ${P(l.length * x.tarifa)}.` : ''; },
    guardar: x => {
      const l = lista(x.quien), igual = n => viva.find(p => C.normal(p.n) === C.normal(n)), libres = viva.filter(p => !l.some(n => C.normal(n) === C.normal(p.n))), debe = C.trayectos(D, C.hoy())?.personas || [];
      const personas = l.map(n => ({ id: igual(n)?.id || (l.length === viva.length ? libres.shift()?.id : 0) || 'p' + nuevoId(), n })); // un nombre corregido conserva sus trayectos
      for (const p of c?.personas || []) if (!personas.some(q => q.id === p.id) && debe.find(q => q.id === p.id)?.debe) personas.push({ ...p, fuera: true });
      const t = { tarifa: x.tarifa, personas }, w = D.viaje.find(w => w.id === C.lunes(C.hoy())), ops = [{ c: 'cfg', id: 'ajustes', d: { ...D.cfg, trayectos: t } }]; if (w && w.v !== x.tarifa) { const { id, ...d } = w; ops.push({ c: 'viaje', id, d: { ...d, v: x.tarifa } }); }
      escribir(ops); D.cfg = { ...D.cfg, trayectos: t }; if (w) w.v = x.tarifa; abrirT(); return false;
    } });
}
/* cada persona se cobra aparte y puede pagar solo algunas semanas; las marcas guardan el id del ingreso para saber qué quedó pagado */
let Cb = null;
function formCobro(id) {
  const d = T ? conT() : D, x = C.trayectos(d, C.hoy()), p = x?.personas.find(p => p.id === id); if (!p?.debe) return; T = null; R = Fm = null; const L = C.lunes(C.hoy()), varias = p.semanas.length > 1; Cb = { p, viaje: d.viaje, pagado: x.pagado, on: Object.fromEntries(p.semanas.map(w => [w.id, true])), medio: ultimoLugar() };
  const fila = w => `<span><b>${w.id === L ? 'Esta semana, ' : ''}${rangoT(w.id)}</b><small>${w.dias.map((n, i) => n ? `${DIAS[i].toLowerCase()} ${n}` : '').filter(Boolean).join(', ')}${varias ? `. ${P(w.debe)}` : ''}</small></span>`;
  abrir(`Cobrar a ${esc(p.n)}`, `<div><p class="suave" style="font-size:17px" id="c-et">Te debe</p><p class="monto" data-max="60" id="c-total"></p><p class="suave" id="c-det"></p></div><ul class="lista">${p.semanas.map(w => varias ? `<li><label class="inter">${fila(w)}<input type="checkbox" role="switch" data-cob="${w.id}" checked></label></li>` : `<li class="it" style="grid-template-columns:1fr auto">${fila(w)}${N(w.debe)}</li>`).join('')}</ul>${varias ? '<p class="suave">Apaga la semana que todavía no te pague.</p>' : ''}${seg(['cobM', 'Cómo te pagó'], [['efectivo', 'En efectivo'], ['debito', 'A la cuenta']], Cb.medio)}`, `<button type="button" class="b g p" data-a="cobrado"></button>${bt('trayectos', 'Ver la planilla')}`); textoCobro();
}
function textoCobro() {
  const l = Cb.p.semanas.filter(w => Cb.on[w.id]), s = C.suma(l, w => w.debe), m = $('#c-total'), b = $('[data-a=cobrado]', hoja); queda = Cb.p.debe - s; m.textContent = P(s); encajar(m); $('#c-et').textContent = queda ? 'Te paga ahora' : 'Te debe';
  $('#c-det').textContent = l.length ? `${pl(C.suma(l, w => w.faltan), 'trayecto')}. ${queda ? `Queda debiendo ${P(queda)}. ` : ''}Entra como ingreso de ${nMes(C.fechaCobro(l, C.hoy()))}.` : 'Elige al menos una semana.'; b.textContent = s ? `Ya me pagó ${P(s)}` : 'Ya me pagó'; b.disabled = !s;
}
function cobrado() {
  const { p, viaje, pagado, on, medio } = Cb, l = p.semanas.filter(w => on[w.id]); if (!l.length) return; const id = nuevoId(), monto = C.suma(l, w => w.debe), fecha = C.fechaCobro(l, C.hoy()), ya = C.mesDe(fecha) === act(), y = { id, tipo: 'ingreso', monto, fecha, nota: 'Trayectos de ' + p.n, medio, creado: Date.now(), viaje: p.id };
  const ws = viaje.filter(w => on[w.id]).map(({ id: w, ...d }) => ({ c: 'viaje', id: w, d: { ...d, r: { ...d.r, [p.id]: Object.fromEntries(Object.entries(d.r[p.id]).map(([k, z]) => [k, pagado(z) ? z : id])) } } }));
  Cb = null; escribir([{ c: 'mov', id, d: y }, ...ws], `${p.n} pagó ${P(monto)}${ya ? '' : `. Cuenta en ${nMes(fecha)}`}`); if (ya && reparto(y, { ...D, mov: [...D.mov, y] })) return; cerrar();
}

/* ---------- inversión ---------- */
function verInversion() {
  R = Fm = null;
  const v = C.inversion(D, C.hoy()); if (!v) return formInversion(); const l = [...v.lista].reverse(), x = v.camino || l[0];
  abrir('Trading', `${x ? `<p class="suave" style="font-size:17px">Tu ganancia de ${nMes(x.m)}${x.vence > C.hoy() ? ', hasta ahora' : ''}</p><p class="monto" data-max="60">${P(x.pesos)}</p><p class="suave">${x.copia ? 'El bloque todavía tiene los números del mes anterior. Cámbialos en tu hoja.' : `Son US$${miles(x.usd)}. ${x.hecho ? '' : `Disponible el ${fLarga(x.vence)}. `}Tu depósito de ${P(x.deposito)} no cuenta como dinero para gastar.`}</p>` : ''}
<ul class="lista">${l.map(y => `<li class="it" style="grid-template-columns:1fr auto"><span><b>${mesLargo(y.m)}</b><small>${y.hecho ? y.retiro ? `Retiraste ${P(y.retiro)}` : 'Reinvertiste todo' : y.vence > C.hoy() ? 'En camino' : y.pesos > 0 ? 'Falta decir cuánto retiras' : 'Sin ganancia'}</small></span>${!y.hecho && y.vence <= C.hoy() && y.pesos > 0 ? bt('retirar', 'Retirar', { c: 'c', v: y.m }) : N(y.pesos)}</li>`).join('')}</ul><p class="nota ${v.error ? 'f' : ''}">${v.error ? I('warning-circle', 's') : ''}${esc(estadoInv(v))}</p>`, bt('sincroniza', 'Actualizar ahora', { c: 'g p', i: 'arrows-clockwise' }) + bt('conectaInv', 'Cambiar la conexión'));
}
function formInversion() {
  const v = D.inv, a = act(), n = v.filas?.length;
  formulario({ titulo: 'Conectar tu hoja', pegar: true, boton: 'Conectar', v: { t: v.url || '', mes: n ? C.sumaMes(v.mes, n - 1) : mesPlan() }, campos: [
    { k: 't', t: 'area', n: 'Enlace publicado de la pestaña App', ph: 'https://docs.google.com/spreadsheets/d/e/…', ayuda: 'En Google Sheets: Archivo, Compartir, Publicar en la web. Elige la pestaña App y formato CSV.' },
    { k: 'mes', t: 'opc', n: 'El último bloque es de', ops: () => [-2, -1, 0, 1].map(k => C.sumaMes(a, k)).map(m => [m, mesLargo(m)]), ayuda: 'Desde ahí, cada bloque nuevo es el mes siguiente.' }],
    vivo: () => Fm.error ? `<b style="color:var(--alerta)">${esc(Fm.error)}</b>` : '',
    guardar: x => { conecta(Fm, x); return false; }, borrar: v.url && (() => escribir([{ c: 'cfg', id: 'inversion', d: null }], 'Hoja desconectada')), textoBorrar: 'Mantén para desconectar' });
}
/* solo guarda el enlace si ya pudo leer la hoja */
async function conecta(f, x) {
  const ver = t => { if (Fm === f) { f.error = t; vivoF(); } }, b = $('[data-a=guardarF]', hoja); ver(''); if (b) b.disabled = true;
  try {
    const url = Hoja.enlace(x.t), l = await Hoja.bajar(url); if (Fm !== f) return; const n = l.length;
    if (await guardaInv({ url, n, mes: x.mes, filas: l.slice(n - 1), previa: l[n - 2] || null, ts: Date.now(), error: '' })) verInversion();
  } catch (e) { ver(e.m || 'No pude leer la hoja'); } finally { if (b) b.disabled = false; }
}
let trayendo = false;
async function sincroniza(mano) {
  const v = D.inv; if (!LOCAL || !db || !v.url || trayendo || !mano && (navigator.onLine === false || Date.now() - (v.ts || 0) < 6e5)) return; trayendo = true; if (mano) avisar('Leyendo tu hoja…');
  try {
    const l = await Hoja.bajar(v.url); if (D.inv.url !== v.url) return; if (l.length < v.n) throw { m: 'Tu hoja tiene menos bloques que antes. Conéctala otra vez' };
    await guardaInv({ filas: l.slice(v.n - 1), previa: l[v.n - 2] || null, ts: Date.now(), error: '' }); if (mano) { avisar('Hoja actualizada'); hoja.open && !R && !Fm && verInversion(); }
  } catch (e) { const t = e.m || 'No pude leer tu hoja'; if (mano) avisar(t); if (navigator.onLine !== false && D.inv.url === v.url && D.inv.error !== t) guardaInv({ error: t }); } finally { trayendo = false; }
}
/* desde el 30: lo retirado entra como ingreso y, si el mes se acaba, cuenta para el siguiente */
function formRetiro(m) {
  const x = C.inversion(D, C.hoy())?.listas.find(z => z.m === m); if (!x) return; const a = act(), s = C.sumaMes(a, 1), nota = 'Trading de ' + nMes(m);
  formulario({ titulo: `Ganancia de ${nMes(m)}`, boton: 'Registrar', v: { retiro: x.pesos, para: a === m ? s : a }, campos: [
    { k: 'retiro', t: 'dinero', n: 'Cuánto retiras', ayuda: 'Déjalo vacío si reinviertes todo.', val: v => v > x.pesos ? `Tu ganancia es ${P(x.pesos)}` : '' },
    { k: 'para', t: 'seg', n: 'Para usar en', ops: [[a, may(nMes(a))], [s, may(nMes(s))]], si: v => v.retiro > 0 }],
    vivo: v => v.retiro > x.pesos ? '' : v.retiro ? `${P(v.retiro)} entran como ingreso de ${nMes(v.para)}${x.pesos - v.retiro ? ` y ${P(x.pesos - v.retiro)} quedan invertidos` : ''}.` : `Los ${P(x.pesos)} quedan invertidos.`,
    guardar: v => {
      if (!v.retiro) { guardaInv({ sinRetiro: { ...(D.inv.sinRetiro || {}), [m]: true } }, 'Reinvertiste todo'); return; }
      const y = { id: nuevoId(), tipo: 'ingreso', monto: v.retiro, fecha: v.para === a ? C.hoy() : s + '-01', nota, medio: 'debito', creado: Date.now(), inv: m }; escribir([{ c: 'mov', id: y.id, d: y }], `Ingreso guardado para ${nMes(v.para)}`);
      if (v.para === a && reparto(y, { ...D, mov: [...D.mov, y] })) return false;
    } });
}

/* ---------- avisos de compra ---------- */
function leerAviso(t) {
  const m = t.match(/(?:\$|COP|valor(?: de)?|por)\s*\$?\s*(\d[\d.,]*)/i) || t.match(/(\d[\d.,]*)\s*(?:pesos|COP)/i) || t.match(/(\d{1,3}(?:[.,]\d{3})+)/); if (!m) return null;
  const monto = num(m[1].replace(/[.,]$/, '').replace(/[.,]\d{2}$/, '')); if (!monto) return null;
  const l = t.match(/\sen\s+(?:el comercio\s+)?([^\n.,;]{2,40}?)(?=\s+(?:con|el|a las|por|desde|usando|terminada|fue|ha sido|quedó)(?![\wáéíóú])|[.,;\n]|$)/i), nota = l && !/^\d/.test(l[1]) ? l[1].trim() : '', f = t.match(/(\d{1,2})[/-](\d{1,2})[/-](20\d{2})/), an = nota && usados().find(x => x.nota?.toLowerCase() === nota.toLowerCase());
  const fecha = f && +f[2] <= 12 ? `${f[3]}-${C.dos(+f[2])}-${C.dos(+f[1])}` : C.hoy();
  return { monto, nota, fecha: fecha <= C.hoy() ? fecha : C.hoy(), medio: medioId('tarjeta'), ...(an ? { marca: an.marca } : {}) };
}
function formAviso() { formulario({ titulo: 'Pegar un aviso', pegar: LOCAL, v: { t: '' }, boton: 'Revisar y guardar', campos: [{ k: 't', t: 'area', n: 'Texto de la notificación, SMS o correo', ph: 'Compra por $24.500 en EXITO' }], vivo: v => { const x = v.t && leerAviso(v.t); return !v.t ? '' : x ? `${P(x.monto)}${x.nota ? ` en ${esc(x.nota)}` : ''}, ${fDia(x.fecha).toLowerCase()}.` : 'No encuentro el monto. Regístralo a mano.'; }, guardar: v => { const x = leerAviso(v.t || ''); if (!x) { $('#f-t').focus(); return false; } registro('gasto', x); return false; } }); }
function guiaCaptura() { if (LOCAL) return abrir('Capturar pagos con Atajos', `<p>Ninguna app puede leer las notificaciones de otra, pero Atajos sí puede reaccionar a ellas desde iOS 27.</p><ol class="pasos"><li>En Atajos crea uno nuevo y agrega la automatización Notificación. Elige la app Nu y filtra por la palabra «compra».</li><li>Agrega la acción Copiar al portapapeles, con el mensaje de la notificación.</li><li>Cuando abras esta app, entra a Pegar un aviso y toca Pegar: el monto y el comercio salen solos.</li></ol><p class="suave">Con Apple Pay también sirve la automatización Transacción de Wallet. Pruébalo con una compra pequeña: el texto exacto depende de Nu.</p>`, bt('aviso', 'Pegar un aviso', { c: 'g p' })); abrir('Capturar pagos con Atajos', `<p>iOS no deja que Claude lea tus notificaciones, pero la app Atajos sí puede reaccionar a ellas desde iOS 27.</p><ol class="pasos"><li>En Atajos crea uno nuevo y agrega la automatización Notificación. Elige la app Nu y filtra por la palabra «compra».</li><li>Agrega la acción Copiar al portapapeles, con el mensaje de la notificación.</li><li><span>Agrega la acción Abrir URL con este enlace: <code>${ENLACE}#aviso</code></span></li><li>Cuando llegue una compra, se abre esta app: pegas el texto, revisas y guardas.</li></ol><p class="suave">Con Apple Pay también sirve la automatización Transacción de Wallet, que entrega el comercio y el monto. Pruébalo con una compra pequeña: el texto exacto depende de Nu.</p>`, bt('copiarEnlace', 'Copiar el enlace', { c: 'g p' })); }

/* ---------- exportar ---------- */
const celda = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s) && isNaN(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
async function bajar(nombre, filas) {
  const t = '\uFEFF' + filas.map(f => f.map(celda).join(';')).join('\r\n');
  try { const d = await PL?.use?.('downloads'); if (d) { await d.save({ filename: nombre, data: t }); return avisar('Archivo listo'); } } catch (e) { if (/declin|cancel|denied/i.test(e?.code + e?.message)) return; }
  try { await navigator.clipboard.writeText(t); avisar('No pude descargar. Lo copié para que lo pegues'); } catch { avisar('Tu app no permite descargar aquí. Prueba desde claude.ai'); }
}
const TIPO = { gasto: 'Gasto', ingreso: 'Ingreso', aporte: 'Apartado', abono: 'Abono a deuda', pagotarjeta: 'Pago de tarjeta', entrega: 'Pago desde la cajita', traslado: 'Entre cuentas' };

/* ---------- acciones ---------- */
const meses = () => { const l = [], u = act(), p = D.mov.reduce((a, x) => x.fecha < a ? x.fecha : a, C.hoy()).slice(0, 7); for (let m = u; m >= p && l.length < 24; m = C.sumaMes(m, -1)) l.push(m); return l; };
const irA = v => { S.vista = v; S.dia = 0; if (v !== 'movimientos') { S.filtro = 'todos'; S.busca = ''; } if (v === 'cierre' && S.mes < act()) D.cfg.cierreVisto !== S.mes && db && escribir([{ c: 'cfg', id: 'ajustes', d: { ...D.cfg, cierreVisto: S.mes } }]); pintar(); scrollTo(0, 0); try { history.replaceState(null, '', '#' + v); } catch { } };
const abonar = id => { const x = calculo(act()).deudas.find(z => z.d.id === id); x && registro('abono', { deudaId: id, monto: x.falta, sugerencias: [['Cuota', x.falta], ['Todo', x.saldo]].filter((s, i, a) => !i || s[1] !== a[0][1]) }); };
const A = {
  cerrar: () => cerrar(), ir: e => irA(e.dataset.v), nuevo: () => registro('gasto'), ingreso: () => registro('ingreso'), puedo: () => registro('puedo'), gastoBolsa: e => registro('gasto', { cat: e.dataset.v, marca: 'gusto' }), usarAhorro: e => registro('gasto', { origen: e.dataset.id }),
  mesActual: () => { S.mes = act(); pintar(); }, meses: () => abrir('Elige un mes', `<ul class="lista">${meses().map(m => { const c = calculo(m); return `<li><button class="it toca" style="grid-template-columns:1fr auto" data-a="mes" data-v="${m}"><span><b>${mesLargo(m)}</b><small>${c.prueba ? 'De prueba, no cuenta' : c.nMov ? `Recibiste ${P(c.recibido)}` : 'Sin movimientos'}</small></span>${m === S.mes ? I('check') : N(c.libre)}</button></li>`; }).join('')}</ul>${bt('ir2', 'Cierre de ' + nMes(S.mes), { i: 'mountains', v: 'cierre' })}${bt('ir2', 'Resumen de ' + anio(), { i: 'calendar-blank', v: 'anio' })}`),
  mes: e => { S.mes = e.dataset.v; S.dia = 0; pintar(); cerrar(); }, ir2: e => { irA(e.dataset.v); cerrar(); }, verCierre: e => { S.mes = e.dataset.v; irA('cierre'); }, masAvisos: () => { S.avisos = true; pintar(); }, verGustos: () => { S.vista = 'movimientos'; S.filtro = 'gusto'; pintar(); scrollTo(0, 0); }, verGrupo: e => { S.vista = 'movimientos'; S.filtro = 'gasto'; S.busca = e.dataset.v || ''; pintar(); scrollTo(0, 0); },
  filtro: e => { S.filtro = e.dataset.v; pintar(); }, quitarFiltro: () => { S.filtro = 'todos'; S.busca = ''; S.dia = 0; pintar(); }, dia: e => { S.dia = S.dia === +e.dataset.v ? 0 : +e.dataset.v; pintar(); }, orden: e => { S.orden = e.dataset.v; moverSeg(e, S.orden); setTimeout(pintar, calmado.matches ? 0 : 200); },
  editar: e => { const x = leer('mov', e.dataset.id); if (x?.tipo === 'entrega' || x?.tipo === 'traslado') return abrir(TIPO[x.tipo], `<ul class="lista">${filaMov(x).replace('data-a="editar"', 'disabled')}</ul><p class="suave">${fDia(x.fecha)}. Si quedó mal, bórralo y hazlo otra vez.</p>`, bt('borrarId', 'Borrar movimiento', { i: 'trash', id: x.id })); x && registro(x.tipo, { ...x }); }, borrarId: e => { const id = e.dataset.id; cerrar(); escribir([{ c: 'mov', id, d: null }], 'Movimiento borrado'); }, borrarMov: () => { const id = R.id; cerrar(); escribir([{ c: 'mov', id, d: null }], 'Movimiento borrado'); },
  tipoR: e => { const m = R.monto, n = R.nota, f = R.fecha; moverSeg(e, e.dataset.v); registro(e.dataset.v, { monto: m, nota: n, fecha: f }); },
  marcaR: e => { R.marca = e.dataset.v; moverSeg(e, R.marca); }, medioR: e => { R.medio = e.dataset.v; $$('[data-a=medioR]', hoja).forEach(b => b.setAttribute('aria-pressed', b === e)); refrescarR(); },
  tecla: e => tecla(e.dataset.v), sugerido: e => { R.monto = +e.dataset.v; refrescarR(); }, guardarR, aGasto: () => registro('gasto', { monto: R.monto }),
  repartir: () => { const l = Rp.l.filter(r => r.on); escribir(l.map(r => { const id = nuevoId(); return { c: 'mov', id, d: { tipo: r.t, monto: r.v, medio: r.m, fecha: C.hoy(), nota: '', creado: Date.now(), [r.t === 'aporte' ? 'objId' : 'deudaId']: r.id } }; }), `Apartaste ${P(C.suma(l, r => r.v))}`); cerrar(); },
  pagarFijo: e => { const f = leer('fijo', e.dataset.id); f && escribir([{ c: 'mov', id: nuevoId(), d: { tipo: 'gasto', monto: f.monto, fecha: f.medio === 'tarjeta' ? [calculo(act()).fijos.find(x => x.f.id === f.id)?.vence || C.hoy(), C.hoy()].sort()[0] : C.hoy(), nota: '', creado: Date.now(), cat: f.cat, marca: 'necesidad', medio: medioId(f.medio), fijoId: f.id } }], f.medio === 'tarjeta' ? `${f.nombre}: va en la tarjeta` : `${f.nombre}: pagado`); }, pagarTarjeta: () => { const k = C.tarjeta(D, C.hoy()); registro('pagotarjeta', { monto: k.extracto || k.total, sugerencias: [['Extracto', k.extracto], ['Todo', k.total]] }); }, abonar: e => abonar(e.dataset.id),
  apartar: e => { const x = calculo(act()).objetivos.find(z => z.o.id === e.dataset.id); x && registro('aporte', { objId: x.o.id, monto: x.falta, sugerencias: [['Falta', x.falta]] }); },
  plantilla: () => { const d = act(), h = p => ({ [d]: p }); escribir([{ nombre: 'Ahorro', tipo: 'ahorro', hist: h(10), orden: 0 }, { nombre: 'Fondo de emergencia', tipo: 'emergencia', hist: h(5), orden: 1 }, { nombre: 'Recreación', tipo: 'bolsa', cat: 'recreacion', hist: h(10), orden: 2 }].map(o => ({ c: 'obj', id: nuevoId(), d: { ...o, desde: d } })), 'Metas creadas'); },
  nuevaMeta: () => formMeta(), editarMeta: e => formMeta(leer('obj', e.dataset.id)), nuevaDeuda: () => formDeuda(), editarDeuda: e => formDeuda(leer('deuda', e.dataset.id)), nuevoFijo: () => formFijo(), editarFijo: e => e.dataset.id === 'manejo' ? formTarjeta() : formFijo(leer('fijo', e.dataset.id)), tarjeta: formTarjeta,
  segF: e => { Fm.v[e.dataset.k] = e.dataset.v; moverSeg(e, e.dataset.v); if (Fm.v.tipo && e.dataset.k === 'tipo') { const a = Fm.campos.find(k => k.k === 'tipo'); a.ayuda = { ahorro: 'Lo apartas y no lo tocas.', emergencia: 'Un fondo con meta total, para imprevistos.', bolsa: 'Una bolsa que gastas desde su tarjeta, sin bajar tu disponible.' }[e.dataset.v]; } setTimeout(() => { if (!Fm || hoja.classList.contains('sale')) return; const y = $('.cuerpo', hoja).scrollTop; pintarForm(); $('.cuerpo', hoja).scrollTop = y; }, calmado.matches ? 0 : 200); }, guardarF,
  verAhorro: e => verAhorro(e.dataset.id), cuadrar: e => formCuadre(leer(e.dataset.v || 'obj', e.dataset.id), e.dataset.v || 'obj'), sobra: () => formSobra(), repartirSobra: e => formRepartir(e.dataset.v), dejarSobra: e => { const s = D.cfg.sobra || {}; cfg({ sobra: { ...s, pasa: { ...(s.pasa || {}), [e.dataset.v]: true } } }, `Queda para gastar en ${nMes(act())}`); cerrar(); },
  trayectos: () => abrirT(), semanaT: e => abrirT(C.sumaDias(T.id, 7 * +e.dataset.v), true), marcaT: e => marcaT(e), cobrar: e => formCobro(e.dataset.id), cobrado: () => cobrado(), cobM: e => { Cb.medio = e.dataset.v; moverSeg(e, Cb.medio); }, editarT: () => formTrayectos(),
  plata: () => verPlata(), cuadre: () => formCuadrar(), traslado: () => formTraslado(), cuadreAnota: () => { const q = Q; registro(q.d < 0 ? 'gasto' : 'ingreso', { monto: Math.abs(q.d), medio: q.medio }); }, cuadreResto: () => cuadreResto(),
  verCaja: e => verCaja(e.dataset.id), entrega: e => formEntrega(e.dataset.id), preguntaCaja: () => preguntaCaja(), cajaSi: () => cajaSi(), cajaNo: () => { const x = sinCaja(); if (x) { const { id, ...d } = x.d; escribir([{ c: 'deuda', id, d: { ...d, tasas: [] } }], 'Anotado'); } cerrar(); },
  inversion: () => verInversion(), conectaInv: () => formInversion(), sincroniza: () => sincroniza(true), retirar: e => formRetiro(e.dataset.v),
  tema: e => cfg({ tema: e.dataset.v }), modo: e => { moverSeg(e, e.dataset.v); cfg({ modo: e.dataset.v }); }, aviso: formAviso, captura: guiaCaptura, pegar: async () => { try { const t = await navigator.clipboard.readText(); if (!t.trim()) return; Fm.v.t = t; $('#f-t').value = t; vivoF(); } catch { $('#f-t').focus(); } },
  copia: async () => { try { const d = await PL.use('downloads'), h = C.hoy(); await d.save({ filename: `mis-finanzas-copia-${h}.json`, data: JSON.stringify({ app: 'mis-finanzas', version: 1, fecha: h, datos: { ...db.todo(), cfg: { ajustes: { ...D.cfg, copia: h }, ...(D.inv.url ? { inversion: D.inv } : {}) } } }) }); cfg({ copia: h }, 'Copia guardada'); } catch (e) { if (e?.code !== 'declined') avisar('No pude guardar la copia'); } },
  restaura: async () => { const x = Rs; Rs = null; if (!x) return; try { await db.reemplazar(x.datos); cerrar(); ultimo = ''; pedir(); avisar('Copia restaurada'); } catch { avisar('No pude restaurar. Tus datos siguen igual'); } },
  copiarEnlace: () => navigator.clipboard.writeText(ENLACE + '#aviso').then(() => { cerrar(); avisar('Enlace copiado'); }, () => avisar('Copia el enlace a mano')),
  esperado: () => formNum('Ingreso fijo mensual', 'x', 'Cuánto recibes seguro cada mes', C.reglasDe(D).ingresoEsperado, v => { regla('ingresoEsperado', v); }, 'dinero'),
  inicioPlan: () => formulario({ titulo: 'Empezar a contar', v: { x: ini() }, campos: [{ k: 'x', t: 'fecha', n: 'Primer día que cuenta', req: 'Elige la fecha', ayuda: 'Lo anterior queda como prueba: no suma a metas, deudas ni tarjeta. Las deudas por porcentaje corren desde ese día y las de plazo desde el primer mes completo.' }], guardar: o => { regla('inicio', o.x); } }),
  saldo: () => registro('ingreso', { nota: 'Lo que tenía' }),
  borrarPruebas: () => { const l = pruebas(); l.length && escribir(l.map(x => ({ c: 'mov', id: x.id, d: null })), `Borraste ${pl(l.length, 'movimiento')} de prueba`); },
  ajustePct: e => { const o = leer('obj', e.dataset.id); escribir([{ c: 'obj', id: o.id, d: { ...o, hist: { ...o.hist, [act()]: +e.dataset.v } } }], `${o.nombre} queda en ${e.dataset.v}%`); hoja.open && cerrar(); },
  csv: () => bajar('mis-finanzas-movimientos.csv', [['Fecha', 'Tipo', 'Monto', 'Para qué', 'Medio de pago', 'Meta o deuda', 'Descripción'], ...[...D.mov].sort(orden).reverse().map(x => [x.fecha, TIPO[x.tipo], x.monto, x.tipo === 'gasto' ? may(C.marcaDe(x)) : '', medio(x.medio), D.obj.find(o => o.id === (x.objId || x.origen))?.nombre || D.deuda.find(d => d.id === x.deudaId)?.nombre || '', x.nota || D.fijo.find(f => f.id === x.fijoId)?.nombre || (x.cat ? cat(x.cat).n : '')])]),
  csvAnio: () => { const y = anio(); bajar(`mis-finanzas-${y}.csv`, [['Mes', 'Recibido', 'Gastado', 'Apartado', 'Abonado a deudas', 'Libre'], ...Array.from({ length: 12 }, (_, i) => { const c = calculo(y + '-' + C.dos(i + 1)); return [may(MES[i]), c.recibido, c.gastoTotal, c.aportado, c.abonado, c.nMov ? c.libre : 0]; })]); }
};
const Mant = { borrarF: () => { const f = Fm.borrar; cerrar(); f(); }, borrarTodo: async () => { if (LOCAL && db.reemplazar) { try { await db.reemplazar({}); avisar('Todo quedó en blanco'); } catch { avisar('No pude borrar. Tus datos siguen igual'); } return irA('inicio'); } const l = COL.flatMap(c => c === 'cfg' ? [{ c, id: 'ajustes', d: null }] : D[c].map(x => ({ c, id: x.id, d: null }))); avisar('Borrando…'); for (let i = 0; i < l.length; i += 20) if (!await escribir(l.slice(i, i + 20))) return; avisar('Todo quedó en blanco'); irA('inicio'); } };
function tecla(k) { if (!R) return; const s = String(R.monto || ''); const n = k === 'x' ? +s.slice(0, -1) : +(s + k); if (n <= 999999999) R.monto = n || 0; refrescarR(); }

document.addEventListener('click', e => { const b = e.target.closest('[data-a],[data-ir]'); if (!b || b.disabled) return; if (b.dataset.ir) return irA(b.dataset.ir); A[b.dataset.a]?.(b); });
document.addEventListener('input', e => {
  const t = e.target; if (t.id === 'busca') { S.busca = t.value; $('#lista').innerHTML = listaMov(); return; } if (t.id === 'r-nota') { R.nota = t.value; return; } if (t.id === 'll') { const x = metaDe(t.dataset.id), v = +t.value, b = $('#ll-b'); t.style.setProperty('--v', (v - 1) / 59 * 100 + '%'); $('#ll-o').textContent = v + '%'; $('#ll-t').innerHTML = textoLlega(x, v); b.hidden = v === x.pct; b.dataset.v = v; b.textContent = `Cambiar a ${v}%`; return; } if (t.id === 'r-f') { if (t.value) { R.fecha = t.value; refrescarR(); } return; }
  const k = t.dataset.k; if (!k || !Fm) return; const ti = t.dataset.t;
  const ma = t.closest('.campo.mal'); if (ma) { ma.classList.remove('mal'); $('.err', ma)?.remove(); }
  if (ti === 'dinero') { Fm.v[k] = Math.min(999999999999, num(t.value)); t.value = Fm.v[k] ? P(Fm.v[k]) : ''; } else if (ti === 'num') { t.value = t.value.replace(/\D/g, '').slice(0, 3); Fm.v[k] = +t.value || ''; } else if (ti === 'dec') { t.value = t.value.replace('.', ',').replace(/[^\d,]/g, ''); Fm.v[k] = +t.value.replace(',', '.') || 0; } else if (t.type === 'range') { Fm.v[k] = +t.value; t.style.setProperty('--v', t.value / t.max * 100 + '%'); $('#' + t.id + '-o').textContent = t.value + '%'; } else Fm.v[k] = t.value;
  vivoF();
});
let Rs = null;
/* una copia se revisa antes de tocar nada: formato, colecciones y tipos */
async function leerCopia(f) {
  let j; try { j = JSON.parse(await f.text()); } catch { return avisar('Ese archivo no es una copia de esta app'); }
  const ok = j?.app === 'mis-finanzas' && j.datos && typeof j.datos === 'object', o = {}; if (!ok) return avisar('Ese archivo no es una copia de esta app');
  for (const c of COL) { o[c] = {}; for (const [id, d] of Object.entries(j.datos[c] || {})) if (/^[\w-]{1,60}$/.test(id) && d && typeof d === 'object' && !Array.isArray(d)) o[c][id] = d; }
  for (const [id, m] of Object.entries(o.mov)) if (!TIPO[m.tipo] || !Number.isFinite(m.monto) || m.monto <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(m.fecha)) delete o.mov[id];
  Rs = { datos: o }; const n = Object.keys(o.mov).length; abrir('Restaurar copia', `<p style="font-size:17px">Copia del ${esc(/^\d{4}-\d{2}-\d{2}$/.test(j.fecha) ? fLarga(j.fecha) : 'día no indicado')} con ${pl(n, 'movimiento')} y ${pl(Object.keys(o.obj).length, 'meta')}.</p><p class="suave">Reemplaza lo que tienes ahora: ${pl(D.mov.length, 'movimiento')} y ${pl(D.obj.length, 'meta')}. No se puede deshacer.</p>`, bt('restaura', 'Restaurar esta copia', { c: 'g p' }) + bt('cerrar', 'Dejar todo como está'));
}
document.addEventListener('change', e => { const t = e.target; if (t.id === 'restaurar') { const f = t.files[0]; t.value = ''; if (f) leerCopia(f); } else if (t.dataset.regla) regla(t.dataset.regla, t.checked); else if (t.dataset.rep) { Rp.l[+t.dataset.rep].on = t.checked; textoRep(); } else if (t.dataset.cob) { Cb.on[t.dataset.cob] = t.checked; textoCobro(); } });
document.addEventListener('submit', e => { e.preventDefault(); guardarF(); });
document.addEventListener('focusin', e => { if (e.target.id === 'r-nota') hoja.classList.add('escribe'); }); document.addEventListener('focusout', e => { if (e.target.id === 'r-nota') hoja.classList.remove('escribe'); });
document.addEventListener('keydown', e => { if (!R || !hoja.open || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return; if (/^\d$/.test(e.key)) tecla(e.key); else if (e.key === 'Backspace') tecla('x'); else if (e.key === 'Enter' && document.activeElement.tagName !== 'BUTTON') guardarR(); });
{ let t = null, el = null; const suelta = () => { clearTimeout(t); el?.classList.remove('va'); el = null; }; // borrar pide mantener; con teclado, dos pulsaciones
  document.addEventListener('pointerdown', e => { const b = e.target.closest('.mantener'); if (!b) return; el = b; b.classList.add('va'); t = setTimeout(() => { suelta(); Mant[b.dataset.m](); }, 900); });
  for (const x of ['pointerup', 'pointercancel', 'pointerleave']) document.addEventListener(x, suelta); document.addEventListener('contextmenu', e => e.target.closest('.mantener') && e.preventDefault());
  document.addEventListener('click', e => { const b = e.target.closest('.mantener'); if (!b || e.detail) return; if (b.dataset.ok) Mant[b.dataset.m](); else { b.dataset.ok = 1; b.textContent = 'Pulsa otra vez para confirmar'; } }); }

/* ---------- pintar ---------- */
function encajar(e) { const m = +e.dataset.max || 60; e.style.setProperty('--fs', m + 'px'); const w = e.clientWidth - parseFloat(getComputedStyle(e).paddingLeft) * 2 - 4, r = document.createRange(); r.selectNodeContents(e); const a = r.getBoundingClientRect().width; if (a > w && w > 0) e.style.setProperty('--fs', Math.floor(m * w / a) + 'px'); }
const ajustar = r => $$('[data-max]', r).forEach(encajar);
function animar(antes, h) {
  const n = $('.cielo .cifra'), sv = $('.paisaje', app); if (!antes || antes.m !== S.mes || calmado.matches || !sv) return; const a = antes.v, b = h.v, va = antes.serie.valores, vb = h.serie.valores; if (a === b && JSON.stringify(va) === JSON.stringify(vb)) return;
  if (antes.base !== h.base) sv.classList.add('sube'); const t0 = performance.now(), dur = 620, w = h.pa.w, ta = antes.pa.tope, tb = h.pa.tope, el = s => $(s, sv), S1 = el('.f-suelo'), F1 = el('.f-futuro'), P1 = el('.f-pasado'), C1 = el('.f-punto');
  const paso = t => { if (!sv.isConnected) return; const u = Math.min(1, (t - t0) / dur), k = 1 - Math.pow(1 - u, 4), z = F.trazos(vb.map((x, i) => (va[i] ?? 0) + (x - (va[i] ?? 0)) * k), w, h.pa.hoy, ta + (tb - ta) * k); S1.setAttribute('d', z.todo); F1.setAttribute('d', z.futuro); P1.setAttribute('d', z.pasado); C1.setAttribute('cx', z.punto[0]); C1.setAttribute('cy', z.punto[1]); n.textContent = P(u < 1 ? Math.round(a + (b - a) * k) : b); if (u < 1) requestAnimationFrame(paso); }; requestAnimationFrame(paso);
}
let pend = false; const pedir = () => { if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; pintar(); }); } };
function pintar() {
  if (fase === 'cargando') return; raiz.dataset.tema = D.cfg.tema || 'grafito'; if (D.cfg.modo && D.cfg.modo !== 'auto') raiz.dataset.modo = D.cfg.modo; else delete raiz.dataset.modo;
  $$('.nav [data-ir]').forEach(b => { const on = b.dataset.ir === S.vista, u = $('use', b), k = u.getAttribute('href').replace(/-f$/, ''); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); u.setAttribute('href', on ? k + '-f' : k); });
  const c = calculo(); borrar = null; const h = (fase === 'sin' ? `<div class="avisos" style="padding-top:calc(env(safe-area-inset-top) + 12px)"><div class="aviso f">${I('warning-circle')}<p><b>${LOCAL ? 'No pude abrir tus datos' : 'Sin conexión con tus datos'}</b><span>${LOCAL ? 'Cierra la app y vuelve a abrirla. En navegación privada no se guarda nada.' : 'Ábrela con tu cuenta de Claude. Por ahora no se guarda nada.'}</span></p><span></span></div></div>` : '') + V[S.vista](c), foco = document.activeElement?.id === 'busca';
  raiz.dataset.estado = S.vista === 'inicio' && borrar?.e === 'pasado' ? 'pasado' : '';
  if (h !== ultimo) { if (foco && S.vista === 'movimientos') $('#lista').innerHTML = listaMov(); else app.innerHTML = h; ultimo = h; ajustar(app); if (borrar) animar(previo, borrar); }
  const tc = document.querySelector('meta[name=theme-color]'); if (tc) tc.content = getComputedStyle($('.cielo', app) || document.body).backgroundColor;
  if (borrar) previo = { m: S.mes, v: borrar.v, serie: borrar.serie, pa: borrar.pa, base: c.base };
}
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { ultimo = ''; previo = null; pintar(); }, 150); });
let ultHoy = C.hoy(); const revisarDia = () => { if (C.hoy() !== ultHoy) { if (S.mes === ultHoy.slice(0, 7)) S.mes = act(); ultHoy = C.hoy(); ultimo = ''; } pedir(); }; document.addEventListener('visibilitychange', () => { if (!document.hidden) { revisarDia(); sincroniza(); } }); setInterval(revisarDia, 60000);

/* enlaces directos para el widget y los atajos: #gasto, #gasto-gusto, #ingreso, #puedo, #aviso. #gasto-comida, de antes, abre el registro */
function ruta() { const h = decodeURIComponent(location.hash.slice(1)); if (V[h]) { S.vista = h; pintar(); return; } const [a, k] = h.split('-'); if (['gasto', 'ingreso', 'puedo'].includes(a)) registro(a, a === 'gasto' && k === 'gusto' ? { marca: k } : {}); else if (a === 'aviso') formAviso(); else return; try { history.replaceState(null, '', '#' + S.vista); } catch { } }
addEventListener('hashchange', ruta);

async function iniciar(x) {
  x = x || {}; if (V[x.vista]) S.vista = x.vista; if (x.mes) S.mes = x.mes; const reloj = setTimeout(() => { if (fase === 'cargando') avisar('Tus datos están tardando. Sigo intentando'); }, 10000);
  const arranca = () => { clearTimeout(reloj); document.fonts?.ready.then(() => ajustar(app)); pintar(); if (x.R) { R = x.R; pintarRegistro(); } else ruta(); sincroniza(); };
  try { db = await PL?.use?.('db') || null; } catch { db = null; }
  if (!db) { fase = 'sin'; return arranca(); }
  const conf = new Set(); const ve = (c, s) => { if (!s.metadata?.fromCache) conf.add(c); listo.add(c); const algo = COL.some(k => k !== 'cfg' && D[k].length); if (fase === 'cargando') { if (listo.size === COL.length && (algo || conf.size === COL.length)) { fase = 'lista'; arranca(); } } else pedir(); };
  for (const c of COL) db.collection(c).onSnapshot(s => { if (c === 'cfg') { D.cfg = s.docs.find(d => d.id === 'ajustes')?.data() || {}; D.inv = s.docs.find(d => d.id === 'inversion')?.data() || {}; } else D[c] = s.docs.map(d => ({ ...d.data(), id: d.id })); ve(c, s); }, e => { avisar('Se perdió la conexión con tus datos. Cierra y vuelve a abrir'); if (fase === 'cargando') { fase = 'sin'; arranca(); } });
}
window.claude?.hot?.snapshot?.(() => ({ vista: S.vista, mes: S.mes, R }));
window.claude?.hot?.ready ? window.claude.hot.ready(iniciar) : iniciar(window.claude?.hot?.data);
}
