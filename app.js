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
const MEDIOS = [['debito', 'Débito', 'bank'], ['efectivo', 'Efectivo', 'money'], ['transferencia', 'Transferencia', 'device-mobile']].map(([id, n, i]) => ({ id, n, i }));
const ICONOS = 'fork-knife coffee bus barbell confetti game-controller book-open t-shirt heartbeat pill house gift shopping-bag arrows-clockwise device-mobile dots-three-circle'.split(' ');
const TEMAS = [['grafito', 'Grafito'], ['amanecer', 'Amanecer'], ['paramo', 'Páramo'], ['nevado', 'Nevado'], ['laguna', 'Laguna'], ['orquidea', 'Orquídea'], ['guayacan', 'Guayacán'], ['volcan', 'Volcán'], ['cafetal', 'Cafetal'], ['condor', 'Cóndor']];
const MARCAS = [['necesidad', 'Necesidad'], ['gusto', 'Gusto'], ['impulso', 'Impulso']];

const D = { mov: [], obj: [], deuda: [], fijo: [], limite: [], espera: [], cfg: {} };
const S = { vista: 'inicio', mes: C.mesDe(C.hoy()), filtro: 'todos', busca: '', dia: 0, orden: 'interes', avisos: false };
const listo = new Set(); let db = null, fase = 'cargando', ultimo = '', previo = null, borrar = null;
const cats = () => D.cfg.cats?.length ? D.cfg.cats : CATS, cat = id => cats().find(c => c.id === id) || CATS.find(c => c.id === id) || { id, n: id || 'Sin categoría', i: 'dots-three-circle' };
const tj = () => D.cfg.tarjeta?.activa ? D.cfg.tarjeta : null, nTj = () => D.cfg.tarjeta?.nombre || 'RappiCard';
const medios = () => [...(D.cfg.medios?.length ? D.cfg.medios : MEDIOS), ...(tj() ? [{ id: 'tarjeta', n: nTj(), i: 'credit-card' }] : [])], medio = id => id === 'tarjeta' ? nTj() : (medios().find(m => m.id === id) || {}).n || '';
const act = () => C.mesDe(C.hoy()), ancho = () => Math.min(innerWidth, 520);
const calculo = (m = S.mes, d = D) => C.mes(d, m, C.hoy());

/* ---------- guardado ---------- */
const COL = ['mov', 'obj', 'deuda', 'fijo', 'limite', 'espera', 'cfg'];
const leer = (c, id) => c === 'cfg' ? (Object.keys(D.cfg).length ? D.cfg : null) : D[c].find(x => x.id === id) || null;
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
  const c = x.tipo === 'gasto' ? cat(x.cat) : null, o = D.obj.find(z => z.id === (x.objId || x.origen)), d = D.deuda.find(z => z.id === x.deudaId), f = D.fijo.find(z => z.id === x.fijoId);
  const [ic, t, s] = x.tipo === 'gasto' ? [c.i, x.nota || f?.n || f?.nombre || c.n, [x.nota || f ? c.n : '', x.origen ? 'De ' + (o?.nombre || 'ahorro') : medio(x.medio), x.marca === 'impulso' ? 'Impulso' : ''].filter(Boolean).join(', ')]
    : x.tipo === 'ingreso' ? ['arrow-down-left', x.nota || 'Ingreso', 'Recibido'] : x.tipo === 'aporte' ? ['flag-pennant', o?.nombre || 'Ahorro', 'Apartado'] : x.tipo === 'abono' ? ['hand-coins', d?.nombre || 'Deuda', 'Abono a deuda'] : ['credit-card', 'Pago de ' + nTj(), 'No cuenta como gasto'];
  return `<li><button class="it toca" data-a="editar" data-id="${x.id}"><span class="ic">${I(ic)}</span><span><b>${esc(t)}</b><small>${esc(s)}</small></span><span class="n ${x.tipo === 'ingreso' ? 'mas' : ''}">${x.tipo === 'ingreso' ? '+' : ''}${P(x.monto)}</span></button></li>`;
}

/* ---------- inicio ---------- */
function cabecera(c) {
  const e = !c.actual ? 'pasadoMes' : c.libre < 0 && c.base > 0 ? 'pasado' : c.base <= 0 ? 'sin' : 'bien'; let q, v, p, b = '';
  const pide = bt('puedo', '¿Puedo comprarlo?', { c: 'c', i: 'calculator' });
  if (e === 'bien') { q = 'Puedes gastar hoy'; v = c.diario; p = `Quedan ${N(c.libre)} libres para ${pl(c.dias, 'día')}${c.gastadoHoy ? `. Hoy llevas ${P(c.gastadoHoy)}` : ''}.`; b = pide; }
  else if (e === 'pasado') { const k = Math.min(.95, c.sumaPct / 100), bolsa = C.suma(c.objetivos.filter(o => o.o.tipo === 'bolsa'), o => Math.max(0, o.queda)); q = 'Te pasaste este mes por'; v = c.exceso; p = `Para volver a cero te falta recibir ${N(Math.ceil(c.exceso / (1 - k) / 100) * 100)}${bolsa ? `. En tu bolsa aún hay ${P(bolsa)}` : ''}. Quedan ${pl(c.dias, 'día')}.`; b = bt('ingreso', 'Registrar ingreso', { c: 'c p' }) + bt('puedo', '¿Puedo comprarlo?', { c: 'c' }); }
  else if (e === 'sin') { q = 'Aún no recibes ingresos este mes'; v = 0; p = c.compromisos + c.gastado > 0 ? `Ya tienes ${N(c.compromisos + c.gastado)} entre fijos, cuotas y gastos de ${nMes(c.m)}.` : 'Registra lo primero que recibas y la app te dice cuánto apartar.'; b = bt('ingreso', 'Registrar ingreso', { c: 'c p' }); }
  else { q = c.futuro ? `${may(nMes(c.m))} aún no empieza` : c.libre < 0 ? `Te pasaste en ${nMes(c.m)} por` : `Te sobraron en ${nMes(c.m)}`; v = Math.abs(c.libre); p = `Recibiste ${N(c.recibido)} y gastaste ${N(c.gastoTotal)}.`; b = bt('ir', 'Ver el cierre', { c: 'c', v: 'cierre' }) + bt('mesActual', 'Volver a hoy', { c: 'c' }); }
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
    case 'tarjeta': return ['credit-card', a.k.vencida ? `El pago de ${esc(nTj())} venció el ${fLarga(a.k.limite)}` : `Paga ${esc(nTj())} antes del ${fLarga(a.k.limite)}`, `${P(a.k.extracto)} del extracto${a.k.vencida ? '' : a.k.dias ? `, ${pl(a.k.dias, 'día')}` : ', es hoy'}`, bt('pagarTarjeta', 'Pagar', { c: 'c' })];
    case 'fijo': return ['receipt', `¿Ya pagaste ${esc(x.f.nombre)}?`, `${P(x.f.monto)}, era el ${fLarga(x.vence)}`, bt('pagarFijo', 'Sí', { c: 'c', id: x.f.id })];
    case 'limite': return ['trend-down', x.usado > x.monto ? `${esc(cat(x.cat).n)} pasó su límite por ${P(x.usado - x.monto)}` : `${esc(cat(x.cat).n)} va en ${Math.floor(x.p)}% de su límite`, x.usado > x.monto ? `Llevas ${P(x.usado)} de ${P(x.monto)}` : `Quedan ${P(x.monto - x.usado)} para ${pl(C.diasMes(act()) - C.diaDe(C.hoy()) + 1, 'día')}`, bt('verCat', 'Ver', { c: 'c', v: x.cat })];
    case 'espera': return ['hourglass-medium', `${esc(a.e.nombre)}: ya pasó la espera`, `Cuesta ${P(a.e.precio)}`, bt('decidir', 'Decidir', { c: 'c', id: a.e.id })];
    case 'copia': return ['download-simple', a.hace ? `Tu última copia fue hace ${pl(a.hace, 'día')}` : 'Aún no tienes copia de seguridad', 'Si borras la app, los datos se pierden', bt('copia', 'Guardar', { c: 'c' })];
    case 'cierre': return ['mountains', `${may(nMes(a.m))} quedó cerrado`, 'Mira en qué se fue y qué ajustar', bt('verCierre', 'Ver', { c: 'c', v: a.m })];
  }
}
function bloqueAvisos(c) {
  if (!c.actual) return ''; const l = C.avisos(D, c, C.hoy(), Date.now()), ant = C.sumaMes(c.m, -1);
  if (D.cfg.cierreVisto !== ant && D.mov.some(x => C.mesDe(x.fecha) === ant)) l.push({ t: 'cierre', n: 0, m: ant });
  if (LOCAL && D.mov.length >= 8) { const h = D.cfg.copia ? C.difDias(D.cfg.copia, C.hoy()) : 0; if (!D.cfg.copia || h >= 14) l.push({ t: 'copia', n: 0, hace: h }); }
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
<li class="total"><span><i style="background:var(--acento-m)"></i><span>${c.libre < 0 ? 'Te pasaste' : 'Libre'}${c.arrastre ? `<small>Incluye ${P(c.arrastre)} del mes anterior</small>` : ''}</span>${N(c.libre)}</span></li></ul></section>`;
}
function tarjetaMeta(x) {
  const o = x.o, b = o.tipo === 'bolsa', av = b ? (x.meta ? Math.max(0, x.queda) / x.meta : 0) : x.meta ? x.apartado / x.meta : x.apartado ? 1 : 0;
  return `<li class="meta ${av >= 1 && !b ? 'cumbre' : ''}"><div class="fila">${F.cima(o.id, av, 96)}<span class="pc">${x.pct}%</span></div><b>${esc(o.nombre)}</b>${N(b ? Math.max(0, x.queda) : x.apartado)}<span class="suave">${b ? (x.excede ? `Agotada. ${P(x.excede)} salieron de tu disponible` : `para gastar de ${P(x.meta)}`) : !x.meta ? 'La meta aparece cuando recibas ingresos' : x.falta ? `Meta ${P(x.meta)}, faltan ${P(x.falta)}` : `Meta de ${P(x.meta)} cumplida`}</span>${b ? bt('gastoBolsa', 'Gastar de aquí', { c: 'c', v: o.cat }) : bt('apartar', x.falta || !x.meta ? 'Apartar' : 'Apartar más', { c: 'c', id: o.id })}</li>`;
}
function proximos(c) {
  if (!c.actual) return ''; const l = [];
  for (const x of c.fijos) if (!x.pagado) l.push([x.vence, cat(x.f.cat).i, x.f.nombre, x.f.monto, bt('pagarFijo', 'Pagar', { c: 'c', id: x.f.id })]);
  for (const x of c.deudas) if (x.falta > 0) l.push([x.vence, 'hand-coins', x.d.nombre, x.falta, bt('abonar', 'Abonar', { c: 'c', id: x.d.id })]);
  const k = C.tarjeta(D, C.hoy()); if (k?.extracto) l.push([k.limite, 'credit-card', nTj(), k.extracto, bt('pagarTarjeta', 'Pagar', { c: 'c' })]);
  if (!l.length) return ''; l.sort((a, b) => a[0] < b[0] ? -1 : 1);
  return `<section class="sec"><h2>Lo que viene</h2><ul class="lista">${l.slice(0, 5).map(([f, i, n, v, b]) => `<li class="it"><span class="ic">${I(i)}</span><span><b>${esc(n)}</b><small>${P(v)}, ${f < C.hoy() ? 'venció el ' + fLarga(f) : fDia(f).toLowerCase()}</small></span>${b}</li>`).join('')}</ul></section>`;
}
const primeraVez = () => !D.mov.length && !D.obj.length && !D.deuda.length && !D.fijo.length;
const V = {};
V.inicio = c => {
  const h = cabecera(c); borrar = h; let r = h.html + bloqueAvisos(c);
  if (primeraVez()) return r + `<section class="sec"><h2>Tres cosas y queda lista</h2><ul class="lista">
<li class="it"><span class="ic">${I('flag-pennant')}</span><span><b>Tus metas</b><small>10% ahorro, 5% emergencia y 10% recreación. Cambias todo después</small></span>${bt('plantilla', 'Usar', { c: 'c p' })}</li>
<li class="it"><span class="ic">${I('arrows-clockwise')}</span><span><b>Tus gastos fijos</b><small>La suscripción y los suplementos, con su día de cobro</small></span>${bt('nuevoFijo', 'Agregar', { c: 'c' })}</li>
<li class="it"><span class="ic">${I('hand-coins')}</span><span><b>Lo que debes</b><small>Por porcentaje de tus ingresos o con un plazo</small></span>${bt('nuevaDeuda', 'Agregar', { c: 'c' })}</li></ul></section>`;
  r += libro(c);
  r += `<section class="sec"><div class="fila"><h2>Metas de ${nMes(c.m)}</h2><button class="enlace" data-ir="plan">Ver plan</button></div>${c.objetivos.length ? `<ul class="carrusel">${c.objetivos.map(tarjetaMeta).join('')}</ul>` : vacio('Elige un porcentaje y la app lo aparta de cada ingreso.', bt('nuevaMeta', 'Crear una meta', { c: 'c p' }))}</section>`;
  r += proximos(c); const u = D.mov.filter(x => C.mesDe(x.fecha) === c.m).sort(orden).slice(0, 4);
  return r + (u.length ? `<section class="sec"><div class="fila"><h2>Últimos movimientos</h2><button class="enlace" data-ir="movimientos">Ver todos</button></div><ul class="lista">${u.map(filaMov).join('')}</ul></section>` : '');
};
const orden = (a, b) => a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : (b.creado || 0) - (a.creado || 0);

/* ---------- movimientos ---------- */
const FIL = [['todos', 'Todos'], ['gasto', 'Gastos'], ['ingreso', 'Ingresos'], ['impulso', 'Impulsos'], ['tarjeta', 'Tarjeta'], ['apartado', 'Apartado y abonos']];
function listaMov() {
  const q = S.busca.trim().toLowerCase(), l = D.mov.filter(x => C.mesDe(x.fecha) === S.mes && (!S.dia || C.diaDe(x.fecha) === S.dia) && (S.filtro === 'todos' || x.tipo === S.filtro || x.marca === S.filtro && x.tipo === 'gasto' || S.filtro === 'tarjeta' && (x.medio === 'tarjeta' || x.tipo === 'pagotarjeta') || S.filtro === 'apartado' && /aporte|abono/.test(x.tipo) || S.filtro === 'cat:' + x.cat && x.tipo === 'gasto') && (!q || [x.nota, x.tipo === 'gasto' ? cat(x.cat).n : '', D.fijo.find(f => f.id === x.fijoId)?.nombre, x.monto].join(' ').toLowerCase().includes(q))).sort(orden);
  if (!l.length) return vacio(q || S.filtro !== 'todos' || S.dia ? 'Nada con ese filtro.' : 'Aquí aparece cada gasto e ingreso del mes.', q || S.filtro !== 'todos' || S.dia ? bt('quitarFiltro', 'Quitar filtros', { c: 'c' }) : bt('nuevo', 'Registrar un gasto', { c: 'c p' }));
  let r = '', f = ''; for (const x of l) { if (x.fecha !== f) { if (f) r += '</ul>'; f = x.fecha; const g = C.suma(l.filter(y => y.fecha === f && y.tipo === 'gasto'), y => y.monto); r += `<p class="dia"><span>${fDia(f)}</span>${g ? `<span class="n" style="font-size:15px">${P(-g)}</span>` : ''}</p><ul class="lista">`; } r += filaMov(x); }
  return r + '</ul>';
}
V.movimientos = c => {
  const g = C.gastoDiario(D, S.mes), m = Math.max(1, ...g), hay = g.some(Boolean), fil = S.filtro.startsWith('cat:') ? [...FIL, [S.filtro, esc(cat(S.filtro.slice(4)).n)]] : FIL;
  return `<header class="titulo"><div class="fila"><button class="mes toca" data-a="meses">${mesLargo(S.mes)} ${I('caret-down', 's')}</button><button class="redondo" data-ir="ajustes" aria-label="Ajustes">${I('gear-six')}</button></div><h1>${hay ? `Gastaste ${P(c.gastoTotal)}` : 'Movimientos'}</h1></header>
<section class="sec" style="padding-top:18px">${hay ? `<div class="gd" role="group" aria-label="Gasto por día">${g.map((v, i) => `<button type="button" class="${v ? '' : 'no'}" data-a="dia" data-v="${i + 1}" aria-pressed="${S.dia === i + 1}" aria-label="${i + 1} de ${nMes(S.mes)}: ${P(v)}"><i style="height:${v ? Math.max(5, v / m * 100) : 2}%"></i></button>`).join('')}</div>${ejeMes(g.length)}` : ''}
<div style="display:grid;gap:10px;margin-top:16px"><div class="campo"><label class="vh" for="busca">Buscar</label><input id="busca" type="search" placeholder="Buscar por nota o categoría" value="${esc(S.busca)}" autocomplete="off"></div><div class="fichas">${fil.filter(x => x[0] !== 'tarjeta' || tj()).map(([k, t]) => `<button type="button" class="ficha" data-a="filtro" data-v="${k}" aria-pressed="${S.filtro === k}">${t}</button>`).join('')}</div></div><div id="lista">${listaMov()}</div></section>`;
};

/* ---------- plan ---------- */
V.plan = c => {
  const b = c.base || c.prom, com = c.compromisos, pc = b ? Math.round(com / b * 100) : c.sumaPct;
  const g = [['obj', C.suma(c.objetivos, x => x.meta)], ['fij', c.fijosTotal], ['deu', C.suma(c.deudas, x => x.cuota)]], tot = Math.max(c.base, com) || 1, esp = D.espera.filter(e => e.estado === 'esperando').sort((x, y) => x.creado - y.creado), no = C.suma(D.espera.filter(e => e.estado === 'descartado'), e => e.precio);
  return `<header class="titulo"><div class="fila"><button class="mes toca" data-a="meses">${mesLargo(S.mes)} ${I('caret-down', 's')}</button><button class="redondo" data-ir="ajustes" aria-label="Ajustes">${I('gear-six')}</button></div><h1>${c.base ? (pc > 100 ? `Comprometiste el ${pc}% de lo que recibes` : `Apartas ${pc}% antes de gastar`) : c.sumaPct ? `Apartarás ${c.sumaPct}% de cada ingreso` : 'Tu plan del mes'}</h1></header>
${c.base ? `<section class="sec" style="padding-top:18px"><div class="partes" aria-hidden="true">${g.filter(x => x[1]).map(([k, v]) => `<i style="flex:${v / tot * 100} 0 3px;background:var(--s-${k})"></i>`).join('')}${c.base > com ? `<i style="flex:${(c.base - com) / tot * 100} 0 3px;background:var(--sup2)"></i>` : ''}</div><p class="suave">${pc > 100 ? `Te faltan ${P(com - c.base)} para cumplirlo todo. Baja un porcentaje o amplía un plazo.` : `${P(com)} comprometidos de ${P(c.base)}.`}</p></section>` : ''}
<section class="sec"><div class="fila"><h2>Metas</h2><button class="enlace" data-a="nuevaMeta">${I('plus', 's')}Meta</button></div>${c.objetivos.length ? `<ul class="lista">${c.objetivos.map(x => { const o = x.o, bo = o.tipo === 'bolsa', av = bo ? (x.meta ? Math.max(0, x.queda) / x.meta : 0) : x.meta ? x.apartado / x.meta : 0; return `<li><button class="it toca" style="grid-template-columns:64px 1fr auto" data-a="editarMeta" data-id="${o.id}">${F.cima(o.id, av, 64)}<span><b>${esc(o.nombre)}</b><small>${bo ? `Bolsa de ${esc(cat(o.cat).n)}: quedan ${P(Math.max(0, x.queda))} de ${P(x.meta)}` : `Apartado ${P(x.apartado)} de ${P(x.meta)}${x.falta ? `, faltan ${P(x.falta)}` : ''}`}${!bo && (o.metaTotal || x.total) ? `<br>Llevas ${P(x.total)}${o.metaTotal ? ` de ${P(o.metaTotal)}` : ' en total'}` : ''}</small></span><span class="n" style="font-size:22px">${x.pct}%</span></button></li>`; }).join('')}</ul>` : vacio('Una meta es un porcentaje que sale de cada ingreso antes de gastar.', bt('nuevaMeta', 'Crear una meta', { c: 'c p' }))}</section>
<section class="sec"><div class="fila"><h2>Gastos fijos</h2><button class="enlace" data-a="nuevoFijo">${I('plus', 's')}Fijo</button></div>${c.fijos.length ? `<ul class="lista">${c.fijos.map(x => `<li class="it"><span class="ic">${I(x.pagado ? 'check' : cat(x.f.cat).i)}</span><button class="toca" data-a="editarFijo" data-id="${x.f.id}" style="min-height:44px"><b>${esc(x.f.nombre)}</b><small>${P(x.pagado ? x.pago : x.f.monto)}, ${x.pagado ? 'pagado' : `se cobra el ${x.f.dia}`}</small></button>${x.pagado ? '' : c.futuro ? '' : bt('pagarFijo', 'Pagar', { c: 'c', id: x.f.id })}</li>`).join('')}</ul>` : vacio('Suscripciones, suplementos o lo que pagas cada mes. Se descuentan desde el día 1.', bt('nuevoFijo', 'Agregar un gasto fijo', { c: 'c' }))}</section>
<section class="sec"><h2>Límites por categoría</h2><ul class="lista">${cats().map(k => { const l = c.limites.find(z => z.cat === k.id), u = c.porCat[k.id] || 0; return `<li><button class="it toca" data-a="limite" data-v="${k.id}"><span class="ic">${I(k.i)}</span><span><b>${esc(k.n)}</b><small>${l ? (l.usado > l.monto ? `Pasado por ${P(l.usado - l.monto)}` : `${P(l.usado)} de ${P(l.monto)}`) : u ? `${P(u)} sin límite` : 'Sin límite'}</small>${l ? `<div class="avance" style="--c:var(${l.nivel >= 2 ? '--acento-m' : '--s-gas'});margin:7px 0 2px"><i style="width:${Math.min(100, l.p)}%"></i></div>` : ''}</span>${I(l ? 'caret-right' : 'plus', 's')}</button></li>`; }).join('')}</ul></section>
<section class="sec"><div class="fila"><h2>Lista de espera</h2><button class="enlace" data-a="nuevoAntojo">${I('plus', 's')}Antojo</button></div>${esp.length ? `<ul class="lista">${esp.map(e => { const r = e.creado + C.reglasDe(D).esperaHoras * 36e5 - Date.now(), h = Math.ceil(r / 36e5); return `<li class="it"><span class="ic">${I('hourglass-medium')}</span><span><b>${esc(e.nombre)}</b><small>${P(e.precio)}, ${r <= 0 ? 'ya puedes decidir' : `decides en ${h > 48 ? pl(Math.ceil(h / 24), 'día') : pl(h, 'hora')}`}</small></span>${bt('decidir', r <= 0 ? 'Decidir' : 'Ver', { c: 'c' + (r <= 0 ? ' p' : ''), id: e.id })}</li>`; }).join('')}</ul>` : vacio(`Anota un antojo y decide ${C.reglasDe(D).esperaHoras} horas después.`, bt('nuevoAntojo', 'Anotar un antojo', { c: 'c' }))}${no ? `<p class="suave" style="margin-top:12px">Has dejado pasar ${P(no)} en antojos.</p>` : ''}</section>
<section class="sec"><ul class="lista"><li><button class="it toca" data-ir="cierre"><span class="ic">${I('mountains')}</span><b>Cierre de ${nMes(S.mes)}</b>${I('caret-right', 's')}</button></li><li><button class="it toca" data-ir="anio"><span class="ic">${I('calendar-blank')}</span><b>Resumen de ${anio()}</b>${I('caret-right', 's')}</button></li></ul></section>`;
};
const anio = () => Math.max(2027, +S.mes.slice(0, 4));

/* ---------- deudas ---------- */
V.deudas = c => {
  const ord = [...c.deudas].sort(S.orden === 'interes' ? (a, b) => (b.d.interes || 0) - (a.d.interes || 0) || a.saldo - b.saldo : (a, b) => a.saldo - b.saldo), vivas = ord.filter(x => x.saldo > 0), tot = C.suma(vivas, x => x.saldo), falta = C.suma(vivas, x => x.falta), k = C.tarjeta(D, C.hoy());
  const largo = Math.max(0, ...vivas.map(x => x.proy.puntos.length)), sinFin = vivas.some(x => !x.proy.fin), fin = vivas.map(x => x.proy.fin).sort().pop(), pts = [];
  for (let i = 0; i < Math.min(largo, 61); i++) pts.push({ v: C.suma(vivas, x => x.proy.puntos[i]?.saldo ?? (x.proy.fin ? 0 : x.proy.puntos.at(-1).saldo)) });
  const cab = tot ? `<p class="q">Debes en total</p><p class="cifra" data-max="58" data-cifra="${tot}">${P(tot)}</p>${F.descenso(pts, ancho(), 150, { ini: may(nMes(c.m)), fin: sinFin ? 'Sin fecha' : may(nMes(fin)) + ' ' + fin.slice(0, 4), alt: 'Cómo baja tu deuda mes a mes' })}` : `<p class="q">Deudas</p><p class="cifra" data-max="58">$0</p><p style="padding:4px 20px 24px;max-width:36ch">${D.deuda.length ? 'Pagaste todo lo que debías.' : 'Agrega lo que debes y elige cómo pagarlo.'}</p>`;
  return `<header class="cielo corto">${barraMes()}${cab}</header>${tot ? `<div class="suelo" style="padding-top:18px"><div class="datos"><p>${N(falta)}<span>${falta ? `faltan en ${nMes(c.m)}` : `cuotas de ${nMes(c.m)} al día`}</span></p><p><span class="n">${sinFin ? 'Sin fecha' : may(nMes(fin)) + ' ' + fin.slice(0, 4)}</span><span>${sinFin ? 'faltan ingresos o porcentaje' : 'quedas en cero'}</span></p></div></div>` : ''}
<section class="sec">${vivas.length > 1 ? `<div style="margin-bottom:6px">${seg(['orden', 'Ordenar deudas'], [['interes', 'Mayor interés'], ['saldo', 'Menor saldo']], S.orden)}</div>` : ''}<ul class="lista">${vivas.map(x => { const d = x.d, p = x.cuota ? Math.min(100, x.abonado / x.cuota * 100) : 0;
    return `<li class="deuda"><button class="fila toca" style="width:100%" data-a="editarDeuda" data-id="${d.id}"><b>${esc(d.nombre)}</b>${N(x.saldo)}</button><p class="suave" style="font-size:15px">${d.modo === 'plazo' ? `Hasta el ${fLarga(d.plazo)}` : `${x.pct}% de tus ingresos`}${d.interes ? `, ${String(d.interes).replace('.', ',')}% mensual` : ', sin interés'}</p><div class="avance"><i style="width:${p}%"></i></div><p class="fila"><span>Abonado ${P(x.abonado)}</span><b class="n" style="font-size:15px">Cuota ${P(x.cuota)}</b></p>
<p class="nota ${x.vencida || x.atrasada || x.proy.noBaja ? 'f' : ''}" style="margin-top:6px">${x.vencida ? I('warning-circle', 's') + 'El plazo ya pasó' : x.atrasada ? I('warning-circle', 's') + `La cuota venció el ${fLarga(x.vence)}` : x.proy.noBaja ? I('warning-circle', 's') + 'Así no cubres ni el interés. Sube el porcentaje' : x.proy.fin ? `Terminas en ${nMes(x.proy.fin)} de ${x.proy.fin.slice(0, 4)}` : 'Registra ingresos para estimar la fecha'}</p><div>${bt('abonar', 'Abonar', { c: 'c' + (x.falta ? ' p' : ''), id: d.id })}</div></li>`; }).join('')}</ul>${bt('nuevaDeuda', 'Agregar una deuda', { c: vivas.length ? '' : 'p', i: 'plus' })}</section>
<section class="sec"><div class="fila"><h2>Control de tarjeta</h2>${k ? `<button class="enlace" data-a="tarjeta">Editar</button>` : ''}</div>${k ? `<div class="plastico">${F.relieve(nTj(), 480, 260)}<div class="fila"><b>${esc(nTj())}</b>${I('credit-card')}</div><div>${k.listo && k.extracto ? `<span>${k.vencida ? 'Venció el' : 'Paga antes del'} ${fLarga(k.limite)}</span>${N(k.extracto)}` : `<span>Compras del ciclo</span>${N(k.ciclo)}`}${k.listo ? `<div class="ciclo" ${k.extracto ? '' : 'aria-label="Fechas del ciclo"'}><span>${k.extracto ? `Ciclo ${P(k.ciclo)}` : 'Hoy'}</span><i></i><span>Corte ${C.diaDe(k.corte)} ${nMes(k.corte).slice(0, 3)}</span><i></i><span>Pago ${C.diaDe(k.proxPago)} ${nMes(k.proxPago).slice(0, 3)}</span></div>` : ''}</div></div>
<p class="suave" style="margin:12px 0">${!k.listo ? 'Pon el día de corte y el de pago cuando te los asignen.' : k.t.cupo ? `Usas ${P(k.total)} de ${P(k.t.cupo)} de cupo, ${Math.round(k.total / k.t.cupo * 100)}%.` : ''} ${C.reglasDe(D).tarjetaAlComprar ? 'Cada compra ya bajó tu disponible: pagar la tarjeta no cuenta otra vez.' : 'Tu disponible baja cuando pagas la tarjeta.'}</p><div style="display:flex;gap:8px;flex-wrap:wrap">${k.total ? bt('pagarTarjeta', 'Registrar pago', { c: 'c' + (k.extracto ? ' p' : '') }) : ''}${bt('aviso', 'Pegar un aviso de compra', { c: 'c', i: 'clipboard-text' })}</div>` : vacio('Cuando tengas la RappiCard, aquí ves cuánto llevas, cuándo corta y cuándo pagar para no generar intereses.', bt('tarjeta', 'Configurar tarjeta', { c: 'c' }))}</section>`;
};

/* ---------- cierre ---------- */
V.cierre = () => {
  const { c, a, cats: l, ajuste: j, hayAntes } = C.cierre(D, S.mes, C.hoy()), w = ancho() - 40, top = l.filter(x => x.v > 0), m = Math.max(1, ...l.flatMap(x => [x.v, x.antes])), dif = c.gastoTotal - a.gastoTotal, tm = C.suma(MARCAS, ([k]) => c.porMarca[k]), col = { necesidad: 'var(--s-gas)', gusto: 'color-mix(in oklab,var(--s-gas) 48%,var(--fondo))', impulso: 'var(--acento-m)' };
  const cab = `<header class="titulo"><div class="fila"><button class="mes toca" data-a="meses">${mesLargo(S.mes)} ${I('caret-down', 's')}</button><button class="redondo" data-ir="plan" aria-label="Cerrar">${I('x')}</button></div>`;
  if (!c.nMov) return cab + `<h1>Sin movimientos en ${nMes(S.mes)}</h1></header><section class="sec">${vacio('Cuando registres gastos, aquí ves en qué se fue el dinero.')}</section>`;
  let t = '', b = '';
  if (j) {
    if (j.tipo === 'pct') { t = `Te sobraron ${P(j.sobra)}. Sube ${esc(j.obj.nombre)} de ${j.de}% a ${j.a}% para que no se vaya en gastos.`; b = bt('ajustePct', `Subir a ${j.a}%`, { c: 'p', id: j.obj.id, v: j.a }); }
    else if (j.tipo === 'impulso') { t = `${P(j.v)} fueron impulsos en ${esc(cat(j.cat).n)}, ${pl(j.n, 'compra')}. Con un límite de ${P(j.limite)} recuperas la mitad.`; b = bt('ajusteLim', `Poner límite de ${P(j.limite)}`, { c: 'p', v: j.cat + ':' + j.limite }); }
    else if (j.tipo === 'sube') { t = `${esc(cat(j.cat).n)} pasó de ${P(j.antes)} a ${P(j.v)}. Vuelve al nivel anterior y te quedan ${P(j.v - j.limite)} más.`; b = bt('ajusteLim', `Poner límite de ${P(j.limite)}`, { c: 'p', v: j.cat + ':' + j.limite }); }
    else { t = `${esc(cat(j.cat).n)} fue tu mayor gasto. Bájalo 15% y te quedan ${P(j.v - j.limite)} más al mes.`; b = bt('ajusteLim', `Poner límite de ${P(j.limite)}`, { c: 'p', v: j.cat + ':' + j.limite }); }
  }
  return cab + `<h1>${c.libre < 0 ? `Te pasaste por ${P(c.exceso)}` : `Recibiste ${corto(c.recibido)} y ${c.actual ? 'te quedan' : 'te quedaron'} ${corto(c.libre)}`}</h1></header>
<section class="sec" style="padding-top:16px"><p class="suave" style="font-size:17px">Gastaste ${P(c.gastoTotal)}${hayAntes && a.gastoTotal ? `, ${dif === 0 ? 'igual que' : `${P(Math.abs(dif))} ${dif > 0 ? 'más' : 'menos'} que`} en ${nMes(a.m)}` : ''}. Apartaste ${P(c.aportado)} y abonaste ${P(c.abonado)}.</p></section>
${top.length ? `<section class="sec"><h2>Cuándo gastaste</h2>${F.crestas(top.slice(0, 6).map(x => ({ n: esc(cat(x.cat).n.split(' ')[0]), v: C.gastoDiario(D, S.mes, g => g.cat === x.cat), color: 'var(--acento-m)' })), w, { izq: 104, alt: 'Gasto diario de tus categorías principales', paso: 36, alto: 50 })}<div style="padding-left:104px">${ejeMes(C.diasMes(S.mes))}</div></section>
<section class="sec"><h2>En qué se fue</h2><ul>${l.map(x => `<li class="cat"><div class="fila"><span>${esc(cat(x.cat).n)}</span>${N(x.v)}</div><i style="width:${x.v / m * 100}%"></i>${hayAntes ? `${x.antes ? `<i class="a" style="width:${x.antes / m * 100}%"></i>` : ''}<small>${x.antes ? `${P(x.antes)} en ${nMes(a.m)}` : `Nada en ${nMes(a.m)}`}</small>` : ''}</li>`).join('')}</ul></section>` : ''}
${tm ? `<section class="sec"><h2>Qué tanto lo necesitabas</h2><div class="partes" aria-hidden="true">${MARCAS.filter(([k]) => c.porMarca[k]).map(([k]) => `<i style="flex:${c.porMarca[k] / tm * 100} 0 3px;background:${col[k]}"></i>`).join('')}</div><ul class="libro">${MARCAS.map(([k, n]) => `<li><span><i style="background:${col[k]}"></i><span>${n}<small>${Math.round(c.porMarca[k] / tm * 100)}% de tus gastos</small></span>${N(c.porMarca[k])}</span></li>`).join('')}</ul></section>` : ''}
${t ? `<section class="sec"><div class="ajuste"><h2>Un ajuste para ${nMes(C.sumaMes(S.mes, 1))}</h2><p>${t}</p><div>${b}</div></div></section>` : ''}`;
};

/* ---------- año ---------- */
V.anio = () => {
  const y = anio(), ms = Array.from({ length: 12 }, (_, i) => y + '-' + C.dos(i + 1)), r = ms.map(m => calculo(m)), w = ancho() - 40, t = k => C.suma(r, x => x[k]), hay = r.some(x => x.nMov);
  return `<header class="titulo"><div class="fila"><span class="mes">Resumen anual</span><button class="redondo" data-ir="plan" aria-label="Cerrar">${I('x')}</button></div><h1>${hay ? `En ${y} apartaste ${corto(t('aportado'))}` : `Tu cordillera de ${y}`}</h1></header>
<section class="sec" style="padding-top:16px"><p class="suave" style="font-size:17px">${hay ? `Recibiste ${P(t('recibido'))}, gastaste ${P(t('gastoTotal'))} y abonaste ${P(t('abonado'))} a deudas.` : 'Cada mes será una cresta con tu gasto día a día. Empieza en enero.'}</p></section>
<section class="sec">${F.crestas(ms.map(m => ({ n: may(nMes(m)).slice(0, 3), v: C.gastoDiario(D, m), color: 'var(--acento-m)' })), w, { izq: 44, paso: 29, alto: 54, alt: 'Gasto diario de cada mes de ' + y })}<div style="padding-left:44px" class="ejes" aria-hidden="true"><span>Día 1</span><span>Día 31</span></div></section>
${hay ? `<section class="sec"><h2>Mes a mes</h2><table><thead><tr><th>Mes</th><th>Recibido</th><th>Gastado</th><th>Apartado</th><th>Libre</th></tr></thead><tbody>${r.map((x, i) => x.nMov ? `<tr><td>${may(nMes(ms[i])).slice(0, 3)}</td>${[x.recibido, x.gastoTotal, x.aportado, x.libre].map(v => `<td>${corto(v)}</td>`).join('')}</tr>` : '').join('')}</tbody></table></section>` : ''}
<section class="sec" style="display:grid;gap:8px">${bt('csvAnio', `Descargar resumen de ${y}`, { i: 'download-simple' })}${bt('csv', 'Descargar todos los movimientos', { i: 'download-simple' })}</section>`;
};

/* ---------- ajustes ---------- */
V.ajustes = () => {
  const R = C.reglasDe(D), it = (k, t, s) => `<li><label class="inter"><span><b>${t}</b><small>${s}</small></span><input type="checkbox" role="switch" data-regla="${k}" ${R[k] ? 'checked' : ''}></label></li>`, tema = D.cfg.tema || 'grafito';
  const mini = (k, n) => `<button type="button" data-tema="${k}" data-a="tema" data-v="${k}" aria-pressed="${tema === k}"><span>${n}<em aria-hidden="true">${I(tema === k ? 'check' : 'plus')}</em></span>${F.paisaje({ id: 't' + k, w: 200, valores: [40, 38, 60, 52, 44, 30, 22, 10], hoy: 5, sem: k, capas: [{ k: 'fij', peso: .5 }, { k: 'deu', peso: .4 }, { k: 'obj', peso: .5 }] })}</button>`;
  return `<header class="titulo"><div class="fila"><span class="mes">Ajustes</span><button class="redondo" data-ir="inicio" aria-label="Cerrar">${I('x')}</button></div><h1>Tus reglas, tus colores</h1></header>
<section class="sec"><h2>Reglas de cálculo</h2><ul class="lista">
${it('fijosDesdeInicio', 'Descontar los fijos desde el día 1', 'Si lo apagas, bajan tu disponible solo al pagarlos')}
${it('tarjetaAlComprar', 'La tarjeta baja tu disponible al comprar', 'Si lo apagas, baja cuando registras el pago')}
${it('arrastrarSobrante', 'Pasar lo que sobra al mes siguiente', 'También pasa lo que te excedas')}
${it('contarEsperado', 'Contar mi ingreso fijo antes de recibirlo', 'Úsalo solo si ese dinero es seguro')}
${R.contarEsperado ? `<li><button class="it toca" style="grid-template-columns:1fr auto" data-a="esperado"><span><b>Ingreso fijo mensual</b></span>${N(R.ingresoEsperado)}</button></li>` : ''}
<li><button class="it toca" style="grid-template-columns:1fr auto" data-a="avisosPct"><span><b>Avisos de límite</b></span><span class="n">${R.avisos.map(a => a + '%').join(', ')}</span></button></li>
<li><button class="it toca" style="grid-template-columns:1fr auto" data-a="horas"><span><b>Espera antes de un antojo</b></span><span class="n">${pl(R.esperaHoras, 'hora')}</span></button></li></ul><p class="suave" style="font-size:15px;margin-top:8px">Los porcentajes se cambian en Plan y Deudas. Un cambio vale desde este mes: los anteriores no se mueven.</p></section>
<section class="sec"><h2>Paisaje</h2><div class="temas">${TEMAS.map(t => mini(...t)).join('')}</div><div style="margin-top:14px">${seg(['modo', 'Modo de color'], [['auto', 'Automático'], ['claro', 'Claro'], ['oscuro', 'Oscuro']], D.cfg.modo || 'auto')}</div></section>
<section class="sec"><h2>Registrar más rápido</h2><ul class="lista"><li><button class="it toca" data-a="aviso"><span class="ic">${I('clipboard-text')}</span><span><b>Pegar un aviso de compra</b><small>La app saca el monto y el comercio</small></span>${I('caret-right', 's')}</button></li><li><button class="it toca" data-a="captura"><span class="ic">${I('device-mobile')}</span><span><b>Capturar pagos con Atajos</b><small>${LOCAL ? 'Copia el aviso de Rappi por ti' : 'Abre el registro cuando Rappi te notifique'}</small></span>${I('caret-right', 's')}</button></li></ul></section>
<section class="sec"><div class="fila"><h2>Categorías</h2><button class="enlace" data-a="nuevaCat">${I('plus', 's')}Categoría</button></div><div class="fichas" style="flex-wrap:wrap">${cats().map(k => `<button type="button" class="ficha" data-a="editarCat" data-v="${k.id}">${I(k.i, 's')}${esc(k.n)}</button>`).join('')}</div></section>
<section class="sec"><h2>Tus datos</h2><ul class="lista"><li><button class="it toca" data-a="tarjeta"><span class="ic">${I('credit-card')}</span><span><b>Tarjeta de crédito</b><small>${tj() ? esc(nTj()) : 'Sin configurar'}</small></span>${I('caret-right', 's')}</button></li><li><button class="it toca" data-a="csv"><span class="ic">${I('download-simple')}</span><span><b>Exportar movimientos</b><small>Archivo CSV para Excel o Numbers</small></span>${I('caret-right', 's')}</button></li>${LOCAL ? `<li><button class="it toca" data-a="copia"><span class="ic">${I('clipboard-text')}</span><span><b>Guardar copia de seguridad</b><small>${D.cfg.copia ? 'La última es del ' + fLarga(D.cfg.copia) : 'Guárdala en Archivos o iCloud Drive'}</small></span>${I('caret-right', 's')}</button></li><li><label class="it toca" style="cursor:pointer"><span class="ic">${I('arrow-counter-clockwise')}</span><span><b>Restaurar una copia</b><small>Reemplaza lo que hay en la app</small></span>${I('caret-right', 's')}<input type="file" id="restaurar" accept=".json,application/json" class="vh"></label></li>` : ''}</ul>${LOCAL ? '<p class="suave" style="font-size:15px;margin-top:8px">Tus datos viven solo en este teléfono.</p>' : ''}<button type="button" class="b g mantener" data-m="borrarTodo" data-t="Sigue presionando" style="margin-top:14px">Mantén para borrar todo</button></section>`;
};

/* ---------- hoja ---------- */
let volverFoco = null, alCerrar = null;
function abrir(t, cuerpo, pie = '', o = {}) {
  hoja.innerHTML = `<div class="asa"><div class="fila"><h2 id="hoja-t" tabindex="-1" autofocus>${t}</h2><button type="button" class="redondo" data-a="cerrar" aria-label="Cerrar">${I('x')}</button></div></div><div class="cuerpo">${cuerpo}</div>${pie ? `<div class="pie">${pie}</div>` : ''}`;
  hoja.classList.remove('sale', 'escribe'); alCerrar = o.alCerrar || null; if (!hoja.open) { volverFoco = document.activeElement; hoja.showModal(); } $('#aviso').classList.remove('ve'); hoja.style.transform = ''; ajustar(hoja);
}
function cerrar(y) {
  if (!hoja.open || hoja.classList.contains('sale')) return; hoja.style.transform = ''; if (typeof y === 'number') hoja.style.transform = ''; hoja.classList.add('sale');
  setTimeout(() => { if (hoja.classList.contains('sale')) { hoja.classList.remove('sale'); hoja.close(); hoja.innerHTML = ''; R = null; Fm = null; volverFoco?.isConnected && volverFoco.focus({ preventScroll: true }); if (alCerrar) { const f = alCerrar; alCerrar = null; f(); } } }, 210);
}
hoja.addEventListener('cancel', e => { e.preventDefault(); cerrar(); });
hoja.addEventListener('click', e => { if (e.target === hoja) cerrar(); });
{ let y0 = 0, t0 = 0, dy = 0, id = null; // arrastrar para cerrar, con velocidad y resistencia hacia arriba
  hoja.addEventListener('pointerdown', e => { if (id !== null || !e.target.closest('.asa') || e.target.closest('button')) return; id = e.pointerId; y0 = e.clientY; t0 = Date.now(); dy = 0; hoja.style.transition = 'none'; hoja.setPointerCapture(id); });
  hoja.addEventListener('pointermove', e => { if (e.pointerId !== id) return; dy = e.clientY - y0; hoja.style.transform = `translateY(${dy > 0 ? dy : -Math.sqrt(-dy) * 1.5}px)`; });
  const fin = e => { if (e.pointerId !== id) return; id = null; hoja.style.transition = ''; if (dy > 130 || dy / Math.max(1, Date.now() - t0) > .5 && dy > 24) cerrar(); else hoja.style.transform = ''; };
  hoja.addEventListener('pointerup', fin); hoja.addEventListener('pointercancel', fin); }

/* ---------- registro con teclado propio ---------- */
let R = null;
const usados = () => D.mov.filter(x => x.tipo === 'gasto' && !x.fijoId).sort(orden);
function registro(tipo, o = {}) {
  const u = usados(), c0 = o.cat || (R?.cat) || u[0]?.cat || cats()[0].id;
  R = { tipo, monto: 0, cat: c0, marca: u.find(x => x.cat === c0)?.marca || 'necesidad', medio: u[0]?.medio && (u[0].medio !== 'tarjeta' || tj()) ? u[0].medio : 'debito', fecha: S.mes === act() || !o.fecha ? C.hoy() : o.fecha, nota: '', ...o };
  pintarRegistro();
}
const tituloR = () => R.id ? 'Editar movimiento' : { aporte: `Apartar para ${esc(D.obj.find(o => o.id === R.objId)?.nombre)}`, abono: `Abonar a ${esc(D.deuda.find(d => d.id === R.deudaId)?.nombre)}`, pagotarjeta: `Pagar ${esc(nTj())}` }[R.tipo] || (R.fijoId ? esc(D.fijo.find(f => f.id === R.fijoId)?.nombre) : 'Registrar');
function pintarRegistro() {
  const libre = ['gasto', 'ingreso', 'puedo'].includes(R.tipo), g = R.tipo === 'gasto', p = R.tipo === 'puedo', frec = {}; for (const x of usados().slice(0, 60)) frec[x.cat] = (frec[x.cat] || 0) + 1;
  const cs = [...cats()].sort((a, b) => (b.id === R.cat) - (a.id === R.cat) || (frec[b.id] || 0) - (frec[a.id] || 0)), fondos = D.obj.filter(o => o.tipo !== 'bolsa' && !o.hasta);
  const sug = R.sugerencias?.filter(x => x[1] > 0) || [];
  const cuerpo = `${libre && !R.id && !R.fijoId ? seg(['tipoR', 'Qué registras'], [['gasto', 'Gasto'], ['ingreso', 'Ingreso'], ['puedo', '¿Puedo?']], R.tipo) : ''}
<div><p class="monto" data-max="60" id="r-monto" aria-live="polite"></p><p class="efecto" id="r-efecto"></p></div>
${sug.length ? `<div class="fichas">${sug.map(([t, v]) => `<button type="button" class="ficha" data-a="sugerido" data-v="${v}">${t} ${P(v)}</button>`).join('')}</div>` : ''}
${p ? `<div class="compara" id="r-compara"></div>` : ''}
${g && !R.fijoId ? `<div class="fichas" role="group" aria-label="Categoría">${cs.map(k => `<button type="button" class="ficha" data-a="catR" data-v="${k.id}" aria-pressed="${k.id === R.cat}">${I(k.i, 's')}${esc(k.n)}</button>`).join('')}</div>${seg(['marcaR', 'Qué tanto lo necesitabas'], MARCAS, R.marca)}` : ''}
${g ? `<div class="fichas" role="group" aria-label="Medio de pago">${medios().map(k => `<button type="button" class="ficha" data-a="medioR" data-v="${k.id}" aria-pressed="${!R.origen && k.id === R.medio}">${I(k.i, 's')}${esc(k.n)}</button>`).join('')}${fondos.map(o => `<button type="button" class="ficha" data-a="origenR" data-v="${o.id}" aria-pressed="${R.origen === o.id}">${I('flag-pennant', 's')}De ${esc(o.nombre)}</button>`).join('')}</div>` : ''}
${p ? '' : `<div style="display:flex;gap:8px"><label class="ficha" style="position:relative">${I('calendar-blank', 's')}<span id="r-fecha"></span><input type="date" id="r-f" aria-label="Fecha" value="${R.fecha}" style="position:absolute;inset:0;opacity:0;width:100%;height:100%;border:0"></label><div class="campo" style="flex:1"><label class="vh" for="r-nota">Nota</label><input id="r-nota" type="text" placeholder="${g ? 'Nota o comercio' : 'Nota'}" value="${esc(R.nota)}" maxlength="80" autocomplete="off" style="min-height:44px;border-radius:99px;font-size:16px"></div></div>`}`;
  const pie = `<div class="teclas" role="group" aria-label="Teclado">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0'].map(k => `<button type="button" class="tecla" data-a="tecla" data-v="${k}">${k}</button>`).join('')}<button type="button" class="tecla" data-a="tecla" data-v="x" aria-label="Borrar cifra">${I('backspace')}</button></div>
${p ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${bt('aEspera', 'Esperar', { c: 'g', i: 'hourglass-medium' })}${bt('aGasto', 'Registrarlo', { c: 'g p' })}</div>` : bt('guardarR', R.id ? 'Guardar cambios' : { gasto: 'Guardar gasto', ingreso: 'Guardar ingreso', aporte: 'Apartar', abono: 'Registrar abono', pagotarjeta: 'Registrar pago' }[R.tipo], { c: 'g p' })}${R.id ? bt('borrarMov', 'Borrar movimiento', { i: 'trash' }) : ''}`;
  abrir(tituloR(), cuerpo, pie); refrescarR();
}
const hipotesis = x => ({ ...D, mov: [...D.mov.filter(m => m.id !== R?.id), x] });
const deR = () => { const { sugerencias, esperaId, ...x } = R; if (x.tipo === 'puedo') x.tipo = 'gasto'; if (x.tipo !== 'gasto') { delete x.cat; delete x.marca; delete x.medio; } return { ...x, id: x.id || 'nuevo' }; };
function refrescarR() {
  if (!R) return; const m = $('#r-monto'), e = $('#r-efecto'), b = $('[data-a=guardarR],[data-a=aGasto]', hoja); m.textContent = P(R.monto); m.classList.toggle('cero', !R.monto); encajar(m);
  $$('[data-a=guardarR],[data-a=aGasto],[data-a=aEspera]', hoja).forEach(x => x.disabled = !R.monto);
  if ($('#r-fecha')) $('#r-fecha').textContent = R.fecha === C.hoy() ? 'Hoy' : C.difDias(R.fecha, C.hoy()) === 1 ? 'Ayer' : C.diaDe(R.fecha) + ' ' + nMes(R.fecha).slice(0, 3);
  let t = '', no = false; const M = C.mesDe(R.fecha), a = calculo(M), d = R.monto ? calculo(M, hipotesis(deR())) : a, hoyM = M === act();
  if (R.tipo === 'gasto' || R.tipo === 'puedo') {
    const l = d.limites.find(x => x.cat === R.cat), bo = d.objetivos.find(x => x.o.tipo === 'bolsa' && x.o.cat === R.cat);
    if (!hoyM) t = 'Queda en ' + mesLargo(M).toLowerCase(); else if (!a.base) t = 'Aún no registras ingresos este mes';
    else if (!R.monto) t = `Hoy puedes gastar ${P(a.diario)}`; else if (R.origen) t = 'Sale de tu ahorro: tu disponible no cambia';
    else if (d.libre < 0) { t = `Te pasarías por ${P(d.exceso)}`; no = true; } else if (d.libre === a.libre) t = bo ? `Sale de tu bolsa: quedarían ${P(Math.max(0, bo.queda))}` : 'Tu disponible no cambia: ya estaba contado';
    else t = `Tu diario pasa de ${P(a.diario)} a ${P(d.diario)}`;
    if (R.monto && l?.nivel && hoyM && d.libre >= 0 && !R.origen) { t = `${a.base && d.libre !== a.libre ? `Diario ${P(d.diario)}. ` : ''}${cat(R.cat).n.split(' ')[0]} al ${Math.floor(l.p)}% del límite`; no = l.nivel >= 2; }
  } else if (R.tipo === 'ingreso') t = R.monto ? `Apartarías ${P(Math.round(R.monto * d.sumaPct / 100))} y ${d.diario > a.diario ? `tu diario sube a ${P(d.diario)}` : 'el resto cubre lo comprometido'}` : 'Lo que recibes, no lo que esperas';
  else if (R.tipo === 'pagotarjeta') t = C.reglasDe(D).tarjetaAlComprar ? 'No baja tu disponible: ya lo descontaste al comprar' : 'Baja tu disponible';
  else if (R.monto) t = d.libre === a.libre ? 'Tu disponible no cambia: ya estaba contado' : `Pasa lo planeado: tu diario queda en ${P(d.diario)}`;
  e.textContent = t; e.classList.toggle('no', no);
  const k = $('#r-compara'); if (k) { const mx = Math.max(1, a.diario); if (!k.firstChild) k.innerHTML = `<div><span>Ahora</span><i></i>${N(0)}</div><div><span>Después</span><i></i>${N(0)}</div>`; const [x, y] = k.children; x.children[1].style.transform = `scaleX(${a.diario / mx})`; y.children[1].style.transform = `scaleX(${d.diario / mx})`; x.children[2].textContent = P(a.diario); y.children[2].textContent = P(d.diario); }
}
function guardarR() {
  if (!R?.monto) return; const s = R, x = { ...deR(), id: s.id || nuevoId(), creado: s.creado || Date.now(), nota: (s.nota || '').trim() }; if (x.origen) x.medio = ''; for (const k of ['fijoId', 'objId', 'deudaId', 'origen']) if (!x[k]) delete x[k];
  const d2 = { ...D, mov: [...D.mov.filter(m => m.id !== x.id), x] }, c = calculo(act(), d2), ops = [{ c: 'mov', id: x.id, d: x }]; if (s.esperaId) { const e = leer('espera', s.esperaId); if (e) ops.push({ c: 'espera', id: e.id, d: { ...e, estado: 'comprado' } }); }
  const l = x.tipo === 'gasto' && c.limites.find(z => z.cat === x.cat && z.nivel);
  const msg = s.id ? 'Cambios guardados' : x.tipo === 'gasto' ? (l ? `Guardado. ${cat(x.cat).n} va en ${Math.floor(l.p)}% del límite` : c.libre < 0 && c.base ? `Guardado. Te pasaste por ${P(c.exceso)}` : c.base ? `Guardado. Puedes gastar ${P(c.diario)} por día` : 'Gasto guardado') : { ingreso: 'Ingreso guardado', aporte: 'Apartado', abono: 'Abono registrado', pagotarjeta: 'Pago registrado' }[x.tipo];
  escribir(ops, msg); if (x.tipo === 'ingreso' && !s.id && C.mesDe(x.fecha) === act() && reparto(x, d2)) return; cerrar();
}

/* ---------- repartir un ingreso ---------- */
let Rp = null;
function reparto(x, d2) {
  const c = calculo(act(), d2), ob = c.objetivos.filter(o => o.o.tipo !== 'bolsa' && o.falta > 0), bo = c.objetivos.filter(o => o.o.tipo === 'bolsa' && o.meta), de = c.deudas.filter(d => d.falta > 0); if (!ob.length && !de.length && !bo.length) return false;
  Rp = { ing: x.id, l: [...ob.map(o => ({ t: 'aporte', id: o.o.id, n: o.o.nombre, v: o.falta, on: true })), ...de.map(d => ({ t: 'abono', id: d.d.id, n: d.d.nombre, v: d.falta, on: false }))] };
  const f = (r, i) => `<li><label class="inter"><span><b>${esc(r.n)}</b><small>${P(r.v)}${r.t === 'abono' ? '. Marca si ya lo pagaste' : ''}</small></span><input type="checkbox" role="switch" data-rep="${i}" ${r.on ? 'checked' : ''}></label></li>`;
  abrir(`Recibiste ${P(x.monto)}`, `<p style="font-size:17px">Reparte antes de gastar. ${c.libre >= 0 ? `Después quedan ${N(c.libre)} libres: ${P(c.diario)} por día.` : `Aún faltan ${P(c.exceso)} para cubrir el mes.`}</p>${partes(c)}${ob.length ? `<div><h2>Mueve a tu ahorro</h2><ul class="lista">${Rp.l.map((r, i) => r.t === 'aporte' ? f(r, i) : '').join('')}</ul></div>` : ''}${de.length ? `<div><h2>Reservado para deudas</h2><ul class="lista">${Rp.l.map((r, i) => r.t === 'abono' ? f(r, i) : '').join('')}</ul></div>` : ''}${bo.length ? `<p class="suave">${bo.map(o => `${esc(o.o.nombre)} tiene ${P(Math.max(0, o.queda))} para gastar`).join('. ')}.</p>` : ''}`, `<button type="button" class="b g p" data-a="repartir"></button>${bt('cerrar', 'Lo hago después')}`); textoRep(); return true;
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
    if (k.t === 'ic') return `<div class="campo"><span class="et">${k.n}</span><div class="fichas" style="flex-wrap:wrap" role="group" aria-label="${k.n}">${ICONOS.map(i => `<button type="button" class="ficha" data-a="iconoF" data-v="${i}" aria-pressed="${v[k.k] === i}" aria-label="${i.replaceAll('-', ' ')}">${I(i)}</button>`).join('')}</div></div>`;
    if (k.t === 'area') return `<div class="campo"><label for="${id}">${k.n}</label><textarea id="${id}" data-k="${k.k}" placeholder="${k.ph || ''}">${esc(v[k.k] || '')}</textarea>${ay}</div>`;
    const val = k.t === 'dinero' ? (v[k.k] ? P(v[k.k]) : '') : k.t === 'dec' ? String(v[k.k] || '').replace('.', ',') : v[k.k] ?? '';
    return `<div class="campo" data-c="${k.k}"><label for="${id}">${k.n}</label><input id="${id}" data-k="${k.k}" data-t="${k.t}" type="${k.t === 'fecha' ? 'date' : 'text'}" ${/dinero|num/.test(k.t) ? 'inputmode="numeric"' : k.t === 'dec' ? 'inputmode="decimal"' : ''} value="${esc(val)}" placeholder="${k.ph || (k.t === 'dinero' ? '$0' : '')}" autocomplete="off" ${k.t === 'texto' ? 'maxlength="40"' : ''}>${ay}</div>`;
  }).join('');
  abrir(Fm.titulo, `<form id="form" style="display:contents" novalidate>${cs}<p class="efecto" id="f-vivo" style="font-weight:500"></p></form>`, `${Fm.pegar && navigator.clipboard?.readText ? bt('pegar', 'Pegar', { i: 'clipboard-text' }) : ''}${bt('guardarF', Fm.boton || 'Guardar', { c: 'g p' })}${Fm.borrar ? `<button type="button" class="b mantener" data-m="borrarF" data-t="Sigue presionando">${Fm.textoBorrar || 'Mantén para borrar'}</button>` : ''}`); vivoF();
}
const vivoF = () => { const p = $('#f-vivo'); if (p) p.innerHTML = Fm.vivo ? Fm.vivo(Fm.v) || '' : ''; };
function guardarF() {
  let mal = null; $$('.campo.mal', hoja).forEach(e => { e.classList.remove('mal'); $('.err', e)?.remove(); });
  for (const k of visibles()) { const e = k.req && !Fm.v[k.k] ? k.req : k.val?.(Fm.v[k.k], Fm.v); if (e) { const c = $(`[data-c="${k.k}"]`, hoja); if (c) { c.classList.add('mal'); c.insertAdjacentHTML('beforeend', `<small class="err" role="alert">${e}</small>`); mal ||= $('input', c); } else mal ||= $('#f-' + k.k); } }
  if (mal) return mal.focus(); Fm.guardar(Fm.v) !== false && cerrar();
}
const diaOk = v => v && (v < 1 || v > 31) ? 'Escribe un día entre 1 y 31' : '';

function formMeta(o) {
  const n = !o, m = act(), v = o ? { ...o, pct: C.pctEn(o.hist, m) } : { tipo: 'ahorro', nombre: '', pct: 10, cat: 'recreacion' };
  formulario({ titulo: n ? 'Nueva meta' : 'Editar meta', v, campos: [
    { k: 'tipo', t: 'seg', n: 'Para qué es', ops: [['ahorro', 'Ahorrar'], ['emergencia', 'Emergencia'], ['bolsa', 'Gastar']], ayuda: { ahorro: 'Lo apartas y no lo tocas.', emergencia: 'Un fondo con meta total, para imprevistos.', bolsa: 'Una bolsa que puedes gastar sin bajar tu disponible.' }[v.tipo] },
    { k: 'nombre', t: 'texto', n: 'Nombre', ph: 'Ahorro', req: 'Ponle un nombre' }, { k: 'pct', t: 'pct', n: 'De cada ingreso' },
    { k: 'cat', t: 'opc', n: 'Categoría que sale de esta bolsa', ops: () => cats().map(c => [c.id, c.n]), si: x => x.tipo === 'bolsa' },
    { k: 'metaTotal', t: 'dinero', n: 'Meta total', ayuda: 'Opcional. Por ejemplo, tres meses de tus gastos.', si: x => x.tipo !== 'bolsa' }, { k: 'inicial', t: 'dinero', n: 'Ya tienes ahorrado', si: x => x.tipo !== 'bolsa' }],
    vivo: x => { const h = { ...D, obj: [...D.obj.filter(z => z.id !== o?.id), { ...x, id: o?.id || 'n', desde: o?.desde || m, hist: { ...(o?.hist || {}), [m]: x.pct } }] }, c = calculo(m, h), y = c.objetivos.find(z => z.o.id === (o?.id || 'n')), e = c.sumaPct > 100 || c.pctComp > 100 && c.base; return `${c.base ? `Son ${P(y?.meta || 0)} de lo recibido en ${nMes(m)}.` : ''} ${e ? `<b style="color:var(--alerta)">Con esto comprometes ${c.base ? Math.round(c.pctComp) : c.sumaPct}% de tus ingresos.</b>` : `Tus porcentajes suman ${c.sumaPct}%.`}`; },
    guardar: x => { const { pct, id, ...y } = x; escribir([{ c: 'obj', id: o?.id || nuevoId(), d: { ...y, nombre: y.nombre.trim(), hist: { ...(o?.hist || {}), [m]: pct }, desde: o?.desde || m, orden: o?.orden ?? D.obj.length } }], n ? 'Meta creada' : 'Meta actualizada'); },
    borrar: o && (() => archivar('obj', o, 'Meta borrada', D.mov.some(x => x.objId === o.id))) });
}
function archivar(c, o, msg, usado) { const a = C.sumaMes(act(), -1); escribir([usado && o.desde <= a || usado ? { c, id: o.id, d: { ...o, hasta: a } } : { c, id: o.id, d: null }], msg); }
function formDeuda(o) {
  const n = !o, m = act(), x0 = o && calculo(m).deudas.find(z => z.d.id === o.id), v = o ? { ...o, saldo: x0?.saldo ?? o.saldo, pct: C.pctEn(o.hist, m) || 10, plazo: o.plazo || C.fecha(C.sumaMes(m, 6), 31), dia: o.dia || '' } : { nombre: '', saldo: 0, interes: '', modo: 'pct', pct: 10, plazo: C.fecha(C.sumaMes(m, 6), 31), dia: '' };
  const arma = x => ({ id: o?.id || 'n', nombre: x.nombre.trim(), interes: +x.interes || 0, modo: x.modo, plazo: x.modo === 'plazo' ? x.plazo : '', dia: +x.dia || 0, hist: x.modo === 'pct' ? { ...(o?.hist || {}), [m]: x.pct } : o?.hist || {}, ...(o && x.saldo === x0?.saldo ? { saldo: o.saldo, desde: o.desde } : { saldo: x.saldo + (x0?.abonado || 0), desde: m }) });
  formulario({ titulo: n ? 'Nueva deuda' : 'Editar deuda', v, campos: [
    { k: 'nombre', t: 'texto', n: 'A quién le debes', ph: 'Familia', req: 'Escribe a quién le debes' }, { k: 'saldo', t: 'dinero', n: 'Cuánto debes hoy', req: 'Escribe el saldo' }, { k: 'interes', t: 'dec', n: 'Interés mensual en %', ph: 'Sin interés', ayuda: 'Déjalo vacío si no te cobran.' },
    { k: 'modo', t: 'seg', n: 'Cómo la pagas', ops: [['pct', 'Por porcentaje'], ['plazo', 'Con plazo']] }, { k: 'pct', t: 'pct', n: 'De cada ingreso', si: x => x.modo === 'pct' }, { k: 'plazo', t: 'fecha', n: 'Fecha límite', si: x => x.modo === 'plazo', req: 'Elige la fecha' }, { k: 'dia', t: 'num', n: 'Día de pago del mes', ph: 'Opcional', val: diaOk }],
    vivo: x => { if (!x.saldo) return ''; const y = arma(x), c = calculo(m, { ...D, deuda: [...D.deuda.filter(z => z.id !== y.id), y] }), z = c.deudas.find(q => q.d.id === y.id); if (!z) return ''; const e = c.base && c.pctComp > 100 ? ` <b style="color:var(--alerta)">Comprometes ${Math.round(c.pctComp)}% de tus ingresos.</b>` : ''; return (y.modo === 'plazo' ? `Cuota de ${P(z.cuota)} al mes${y.plazo < C.hoy() ? '. Esa fecha ya pasó' : ''}.` : z.proy.fin ? `Terminas en ${nMes(z.proy.fin)} de ${z.proy.fin.slice(0, 4)}, con ${P(z.cuota)} este mes.` : z.proy.noBaja ? '<b style="color:var(--alerta)">Así no cubres ni el interés.</b>' : 'La fecha aparece cuando registres ingresos.') + e; },
    guardar: x => { const y = arma(x); escribir([{ c: 'deuda', id: o?.id || nuevoId(), d: { ...y, id: undefined } }], n ? 'Deuda agregada' : 'Deuda actualizada'); }, borrar: o && (() => archivar('deuda', o, 'Deuda borrada', D.mov.some(x => x.deudaId === o.id))) });
}
function formFijo(o) {
  formulario({ titulo: o ? 'Editar gasto fijo' : 'Nuevo gasto fijo', v: o ? { ...o } : { nombre: '', monto: 0, dia: '', cat: 'suscripciones', medio: 'debito' }, campos: [
    { k: 'nombre', t: 'texto', n: 'Qué es', ph: 'Suplementos', req: 'Escribe qué es' }, { k: 'monto', t: 'dinero', n: 'Cuánto pagas al mes', req: 'Escribe el monto' }, { k: 'dia', t: 'num', n: 'Día de cobro', ph: '15', req: 'Escribe el día', val: diaOk }, { k: 'cat', t: 'opc', n: 'Categoría', ops: () => cats().map(c => [c.id, c.n]) }, { k: 'medio', t: 'opc', n: 'Con qué lo pagas', ops: () => medios().map(c => [c.id, c.n]) }],
    guardar: x => { escribir([{ c: 'fijo', id: o?.id || nuevoId(), d: { ...x, nombre: x.nombre.trim(), dia: +x.dia, desde: o?.desde || act() } }], o ? 'Gasto fijo actualizado' : 'Gasto fijo agregado'); }, borrar: o && (() => archivar('fijo', o, 'Gasto fijo borrado', D.mov.some(x => x.fijoId === o.id))) });
}
function formLimite(id) {
  const l = leer('limite', id), h = [1, 2, 3].map(i => calculo(C.sumaMes(act(), -i)).porCat[id] || 0).filter(Boolean), pr = h.length ? Math.round(C.suma(h) / h.length) : 0;
  formulario({ titulo: `Límite de ${esc(cat(id).n)}`, v: { monto: l?.monto || 0 }, campos: [{ k: 'monto', t: 'dinero', n: 'Máximo al mes', req: 'Escribe el límite', ayuda: pr ? `Tu promedio reciente es ${P(pr)}.` : `Te aviso al ${C.reglasDe(D).avisos.join('%, ')}%.` }], guardar: x => { escribir([{ c: 'limite', id, d: { monto: x.monto } }], 'Límite guardado'); }, borrar: l && (() => escribir([{ c: 'limite', id, d: null }], 'Límite quitado')), textoBorrar: 'Mantén para quitarlo' });
}
function formAntojo(p = 0) { formulario({ titulo: 'Lista de espera', v: { nombre: '', precio: p }, campos: [{ k: 'nombre', t: 'texto', n: 'Qué quieres', ph: 'Audífonos', req: 'Escribe qué es' }, { k: 'precio', t: 'dinero', n: 'Cuánto cuesta', req: 'Escribe el precio' }], boton: `Decidir en ${pl(C.reglasDe(D).esperaHoras, 'hora')}`, vivo: x => x.precio ? `Son ${pl(Math.ceil(x.precio / Math.max(1, calculo(act()).diario)), 'día')} de tu disponible actual.`.replace(/^.*\d{4,} días.*$/, '') : '', guardar: x => { escribir([{ c: 'espera', id: nuevoId(), d: { nombre: x.nombre.trim(), precio: x.precio, creado: Date.now(), estado: 'esperando' } }], 'Anotado. Decides después'); } }); }
function formTarjeta() {
  const t = D.cfg.tarjeta || {}; formulario({ titulo: 'Tarjeta de crédito', v: { nombre: t.nombre || 'RappiCard', corte: t.corte || '', pago: t.pago || '', cupo: t.cupo || 0 }, campos: [{ k: 'nombre', t: 'texto', n: 'Nombre', req: 'Ponle un nombre' }, { k: 'corte', t: 'num', n: 'Día de corte', ph: 'Lo ves en la app de Rappi', val: diaOk }, { k: 'pago', t: 'num', n: 'Día límite de pago', val: diaOk }, { k: 'cupo', t: 'dinero', n: 'Cupo', ayuda: 'Opcional. No escribas el número de la tarjeta.' }], vivo: x => +x.corte && +x.pago ? `Lo que compres hasta el ${x.corte} lo pagas antes del ${x.pago}${+x.pago <= +x.corte ? ' del mes siguiente' : ''}.` : '',
    guardar: x => { cfg({ tarjeta: { activa: true, nombre: x.nombre.trim(), corte: +x.corte || 0, pago: +x.pago || 0, cupo: x.cupo || 0 } }, 'Tarjeta guardada'); }, borrar: t.activa && (() => cfg({ tarjeta: { ...t, activa: false } }, 'Tarjeta quitada')), textoBorrar: 'Mantén para quitarla' });
}
function formCat(id) {
  const k = id && cats().find(c => c.id === id); formulario({ titulo: k ? 'Editar categoría' : 'Nueva categoría', v: k ? { ...k } : { n: '', i: 'shopping-bag' }, campos: [{ k: 'n', t: 'texto', n: 'Nombre', req: 'Ponle un nombre' }, { k: 'i', t: 'ic', n: 'Ícono' }], guardar: x => { cfg({ cats: k ? cats().map(c => c.id === id ? { id, n: x.n.trim(), i: x.i } : c) : [...cats(), { id: 'c' + nuevoId(), n: x.n.trim(), i: x.i }] }, 'Categoría guardada'); },
    borrar: k && cats().length > 1 && !D.mov.some(m => m.cat === id) && !D.fijo.some(f => f.cat === id) && (() => cfg({ cats: cats().filter(c => c.id !== id) }, 'Categoría borrada')) });
}
const formNum = (titulo, k, n, v, g, t = 'num', ay) => formulario({ titulo, v: { x: v }, campos: [{ k: 'x', t, n, req: 'Escribe un valor', ayuda: ay }], guardar: o => g(o.x) });

/* ---------- avisos de compra ---------- */
function leerAviso(t) {
  const m = t.match(/(?:\$|COP|valor(?: de)?|por)\s*\$?\s*(\d[\d.,]*)/i) || t.match(/(\d[\d.,]*)\s*(?:pesos|COP)/i) || t.match(/(\d{1,3}(?:[.,]\d{3})+)/); if (!m) return null;
  const monto = num(m[1].replace(/[.,]$/, '').replace(/[.,]\d{2}$/, '')); if (!monto) return null;
  const l = t.match(/\sen\s+(?:el comercio\s+)?([^\n.,;]{2,40}?)(?=\s+(?:con|el|a las|por|desde|usando|terminada)\b|[.,;\n]|$)/i), nota = l && !/^\d/.test(l[1]) ? l[1].trim() : '', f = t.match(/(\d{1,2})[/-](\d{1,2})[/-](20\d{2})/), an = nota && usados().find(x => x.nota?.toLowerCase() === nota.toLowerCase());
  const fecha = f && +f[2] <= 12 ? `${f[3]}-${C.dos(+f[2])}-${C.dos(+f[1])}` : C.hoy();
  return { monto, nota, fecha: fecha <= C.hoy() ? fecha : C.hoy(), medio: tj() ? 'tarjeta' : 'debito', ...(an ? { cat: an.cat, marca: an.marca } : {}) };
}
function formAviso() { formulario({ titulo: 'Pegar un aviso', pegar: LOCAL, v: { t: '' }, boton: 'Revisar y guardar', campos: [{ k: 't', t: 'area', n: 'Texto de la notificación, SMS o correo', ph: 'Compra por $24.500 en EXITO' }], vivo: v => { const x = v.t && leerAviso(v.t); return !v.t ? '' : x ? `${P(x.monto)}${x.nota ? ` en ${esc(x.nota)}` : ''}, ${fDia(x.fecha).toLowerCase()}.` : 'No encuentro el monto. Regístralo a mano.'; }, guardar: v => { const x = leerAviso(v.t || ''); if (!x) { $('#f-t').focus(); return false; } registro('gasto', x); return false; } }); }
function guiaCaptura() { if (LOCAL) return abrir('Capturar pagos con Atajos', `<p>Ninguna app puede leer las notificaciones de otra, pero Atajos sí puede reaccionar a ellas desde iOS 27.</p><ol class="pasos"><li>En Atajos crea uno nuevo y agrega la automatización Notificación. Elige la app Rappi y filtra por la palabra «compra».</li><li>Agrega la acción Copiar al portapapeles, con el mensaje de la notificación.</li><li>Cuando abras esta app, entra a Pegar un aviso y toca Pegar: el monto y el comercio salen solos.</li></ol><p class="suave">Con Apple Pay también sirve la automatización Transacción de Wallet. Pruébalo con una compra pequeña: el texto exacto depende de Rappi.</p>`, bt('aviso', 'Pegar un aviso', { c: 'g p' })); abrir('Capturar pagos con Atajos', `<p>iOS no deja que Claude lea tus notificaciones, pero la app Atajos sí puede reaccionar a ellas desde iOS 27.</p><ol class="pasos"><li>En Atajos crea uno nuevo y agrega la automatización Notificación. Elige la app Rappi y filtra por la palabra «compra».</li><li>Agrega la acción Copiar al portapapeles, con el mensaje de la notificación.</li><li><span>Agrega la acción Abrir URL con este enlace: <code>${ENLACE}#aviso</code></span></li><li>Cuando llegue una compra, se abre esta app: pegas el texto, revisas y guardas.</li></ol><p class="suave">Con Apple Pay también sirve la automatización Transacción de Wallet, que entrega el comercio y el monto. Pruébalo con una compra pequeña: el texto exacto depende de Rappi.</p>`, bt('copiarEnlace', 'Copiar el enlace', { c: 'g p' })); }

/* ---------- exportar ---------- */
const celda = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s) && isNaN(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
async function bajar(nombre, filas) {
  const t = '\uFEFF' + filas.map(f => f.map(celda).join(';')).join('\r\n');
  try { const d = await PL?.use?.('downloads'); if (d) { await d.save({ filename: nombre, data: t }); return avisar('Archivo listo'); } } catch (e) { if (/declin|cancel|denied/i.test(e?.code + e?.message)) return; }
  try { await navigator.clipboard.writeText(t); avisar('No pude descargar. Lo copié para que lo pegues'); } catch { avisar('Tu app no permite descargar aquí. Prueba desde claude.ai'); }
}
const TIPO = { gasto: 'Gasto', ingreso: 'Ingreso', aporte: 'Apartado', abono: 'Abono a deuda', pagotarjeta: 'Pago de tarjeta' };

/* ---------- acciones ---------- */
const meses = () => { const l = [], u = act(), p = D.mov.reduce((a, x) => x.fecha < a ? x.fecha : a, C.hoy()).slice(0, 7); for (let m = u; m >= p && l.length < 24; m = C.sumaMes(m, -1)) l.push(m); return l; };
const irA = v => { S.vista = v; S.dia = 0; if (v !== 'movimientos') { S.filtro = 'todos'; S.busca = ''; } if (v === 'cierre' && S.mes < act()) D.cfg.cierreVisto !== S.mes && db && escribir([{ c: 'cfg', id: 'ajustes', d: { ...D.cfg, cierreVisto: S.mes } }]); pintar(); scrollTo(0, 0); try { history.replaceState(null, '', '#' + v); } catch { } };
const abonar = id => { const x = calculo(act()).deudas.find(z => z.d.id === id); x && registro('abono', { deudaId: id, monto: x.falta, sugerencias: [['Cuota', x.falta], ['Todo', x.saldo]].filter((s, i, a) => !i || s[1] !== a[0][1]) }); };
const A = {
  cerrar: () => cerrar(), ir: e => irA(e.dataset.v), nuevo: () => registro('gasto'), ingreso: () => registro('ingreso'), puedo: () => registro('puedo'), gastoBolsa: e => registro('gasto', { cat: e.dataset.v, marca: 'gusto' }),
  mesActual: () => { S.mes = act(); pintar(); }, meses: () => abrir('Elige un mes', `<ul class="lista">${meses().map(m => { const c = calculo(m); return `<li><button class="it toca" style="grid-template-columns:1fr auto" data-a="mes" data-v="${m}"><span><b>${mesLargo(m)}</b><small>${c.nMov ? `Recibiste ${P(c.recibido)}` : 'Sin movimientos'}</small></span>${m === S.mes ? I('check') : N(c.libre)}</button></li>`; }).join('')}</ul>${bt('ir2', 'Cierre de ' + nMes(S.mes), { i: 'mountains', v: 'cierre' })}${bt('ir2', 'Resumen de ' + anio(), { i: 'calendar-blank', v: 'anio' })}`),
  mes: e => { S.mes = e.dataset.v; S.dia = 0; pintar(); cerrar(); }, ir2: e => { irA(e.dataset.v); cerrar(); }, verCierre: e => { S.mes = e.dataset.v; irA('cierre'); }, masAvisos: () => { S.avisos = true; pintar(); }, verCat: e => { S.vista = 'movimientos'; S.filtro = 'cat:' + e.dataset.v; pintar(); scrollTo(0, 0); },
  filtro: e => { S.filtro = e.dataset.v; pintar(); }, quitarFiltro: () => { S.filtro = 'todos'; S.busca = ''; S.dia = 0; pintar(); }, dia: e => { S.dia = S.dia === +e.dataset.v ? 0 : +e.dataset.v; pintar(); }, orden: e => { S.orden = e.dataset.v; moverSeg(e, S.orden); setTimeout(pintar, calmado.matches ? 0 : 200); },
  editar: e => { const x = leer('mov', e.dataset.id); x && registro(x.tipo, { ...x }); }, borrarMov: () => { const id = R.id; cerrar(); escribir([{ c: 'mov', id, d: null }], 'Movimiento borrado'); },
  tipoR: e => { const m = R.monto, n = R.nota, f = R.fecha; moverSeg(e, e.dataset.v); registro(e.dataset.v, { monto: m, nota: n, fecha: f, cat: R.cat }); }, catR: e => { R.cat = e.dataset.v; const u = usados().find(x => x.cat === R.cat); $$('[data-a=catR]', hoja).forEach(b => b.setAttribute('aria-pressed', b === e)); if (u) { R.marca = u.marca; moverSeg($(`[data-a=marcaR]`, hoja), R.marca); } refrescarR(); },
  marcaR: e => { R.marca = e.dataset.v; moverSeg(e, R.marca); }, medioR: e => { R.medio = e.dataset.v; R.origen = ''; $$('[data-a=medioR],[data-a=origenR]', hoja).forEach(b => b.setAttribute('aria-pressed', b === e)); refrescarR(); }, origenR: e => { R.origen = R.origen === e.dataset.v ? '' : e.dataset.v; $$('[data-a=medioR],[data-a=origenR]', hoja).forEach(b => b.setAttribute('aria-pressed', R.origen ? b === e : b.dataset.v === R.medio)); refrescarR(); },
  tecla: e => tecla(e.dataset.v), sugerido: e => { R.monto = +e.dataset.v; refrescarR(); }, guardarR, aGasto: () => registro('gasto', { monto: R.monto }), aEspera: () => formAntojo(R.monto),
  repartir: () => { const l = Rp.l.filter(r => r.on); escribir(l.map(r => { const id = nuevoId(); return { c: 'mov', id, d: { tipo: r.t, monto: r.v, fecha: C.hoy(), nota: '', creado: Date.now(), [r.t === 'aporte' ? 'objId' : 'deudaId']: r.id } }; }), `Apartaste ${P(C.suma(l, r => r.v))}`); cerrar(); },
  pagarFijo: e => { const f = leer('fijo', e.dataset.id); f && escribir([{ c: 'mov', id: nuevoId(), d: { tipo: 'gasto', monto: f.monto, fecha: C.hoy(), nota: '', creado: Date.now(), cat: f.cat, marca: 'necesidad', medio: f.medio === 'tarjeta' && !tj() ? 'debito' : f.medio, fijoId: f.id } }], `${f.nombre}: pagado`); }, pagarTarjeta: () => { const k = C.tarjeta(D, C.hoy()); registro('pagotarjeta', { monto: k.extracto || k.total, sugerencias: [['Extracto', k.extracto], ['Todo', k.total]] }); }, abonar: e => abonar(e.dataset.id),
  apartar: e => { const x = calculo(act()).objetivos.find(z => z.o.id === e.dataset.id); x && registro('aporte', { objId: x.o.id, monto: x.falta, sugerencias: [['Falta', x.falta]] }); },
  plantilla: () => { const d = act(), h = p => ({ [d]: p }); escribir([{ nombre: 'Ahorro', tipo: 'ahorro', hist: h(10), orden: 0 }, { nombre: 'Fondo de emergencia', tipo: 'emergencia', hist: h(5), orden: 1 }, { nombre: 'Recreación', tipo: 'bolsa', cat: 'recreacion', hist: h(10), orden: 2 }].map(o => ({ c: 'obj', id: nuevoId(), d: { ...o, desde: d } })), 'Metas creadas'); },
  nuevaMeta: () => formMeta(), editarMeta: e => formMeta(leer('obj', e.dataset.id)), nuevaDeuda: () => formDeuda(), editarDeuda: e => formDeuda(leer('deuda', e.dataset.id)), nuevoFijo: () => formFijo(), editarFijo: e => formFijo(leer('fijo', e.dataset.id)), limite: e => formLimite(e.dataset.v), nuevoAntojo: () => formAntojo(), tarjeta: formTarjeta, nuevaCat: () => formCat(), editarCat: e => formCat(e.dataset.v),
  decidir: e => { const x = leer('espera', e.dataset.id), c = calculo(act()), d = calculo(act(), { ...D, mov: [...D.mov, { id: '_', tipo: 'gasto', monto: x.precio, fecha: C.hoy(), cat: 'otros' }] }), r = x.creado + C.reglasDe(D).esperaHoras * 36e5 - Date.now(); abrir(esc(x.nombre), `<p class="monto" data-max="60">${P(x.precio)}</p><p style="font-size:17px">${c.base ? (d.libre < 0 ? `Si lo compras hoy te pasas por ${P(d.exceso)}.` : `Si lo compras hoy, tu diario pasa de ${P(c.diario)} a ${P(d.diario)}.`) : 'Aún no registras ingresos este mes.'}</p>${r > 0 ? `<p class="suave">La espera termina en ${pl(Math.ceil(r / 36e5), 'hora')}.</p>` : ''}`, `${bt('descartar', 'Ya no lo quiero', { c: 'g p', id: x.id })}${bt('comprar', r > 0 ? 'Comprarlo antes de tiempo' : 'Lo compro', { id: x.id })}`); },
  descartar: e => { const x = leer('espera', e.dataset.id); escribir([{ c: 'espera', id: x.id, d: { ...x, estado: 'descartado' } }], `Te quedas con ${P(x.precio)}`); cerrar(); }, comprar: e => { const x = leer('espera', e.dataset.id); registro('gasto', { monto: x.precio, nota: x.nombre, marca: 'gusto', esperaId: x.id }); },
  segF: e => { Fm.v[e.dataset.k] = e.dataset.v; moverSeg(e, e.dataset.v); if (Fm.v.tipo && e.dataset.k === 'tipo') { const a = Fm.campos.find(k => k.k === 'tipo'); a.ayuda = { ahorro: 'Lo apartas y no lo tocas.', emergencia: 'Un fondo con meta total, para imprevistos.', bolsa: 'Una bolsa que puedes gastar sin bajar tu disponible.' }[e.dataset.v]; } setTimeout(() => Fm && pintarForm(), calmado.matches ? 0 : 200); }, iconoF: e => { Fm.v.i = e.dataset.v; $$('[data-a=iconoF]', hoja).forEach(b => b.setAttribute('aria-pressed', b === e)); }, guardarF,
  tema: e => cfg({ tema: e.dataset.v }), modo: e => { moverSeg(e, e.dataset.v); cfg({ modo: e.dataset.v }); }, aviso: formAviso, captura: guiaCaptura, pegar: async () => { try { const t = await navigator.clipboard.readText(); if (!t.trim()) return; Fm.v.t = t; $('#f-t').value = t; vivoF(); } catch { $('#f-t').focus(); } },
  copia: async () => { try { const d = await PL.use('downloads'), h = C.hoy(); await d.save({ filename: `mis-finanzas-copia-${h}.json`, data: JSON.stringify({ app: 'mis-finanzas', version: 1, fecha: h, datos: { ...db.todo(), cfg: { ajustes: { ...D.cfg, copia: h } } } }) }); cfg({ copia: h }, 'Copia guardada'); } catch (e) { if (e?.code !== 'declined') avisar('No pude guardar la copia'); } },
  restaura: async () => { const x = Rs; Rs = null; if (!x) return; try { await db.reemplazar(x.datos); cerrar(); ultimo = ''; pedir(); avisar('Copia restaurada'); } catch { avisar('No pude restaurar. Tus datos siguen igual'); } },
  copiarEnlace: () => navigator.clipboard.writeText(ENLACE + '#aviso').then(() => { cerrar(); avisar('Enlace copiado'); }, () => avisar('Copia el enlace a mano')),
  esperado: () => formNum('Ingreso fijo mensual', 'x', 'Cuánto recibes seguro cada mes', C.reglasDe(D).ingresoEsperado, v => { regla('ingresoEsperado', v); }, 'dinero'), horas: () => formNum('Espera antes de un antojo', 'x', 'Horas', C.reglasDe(D).esperaHoras, v => { regla('esperaHoras', Math.max(1, Math.min(720, +v))); }),
  avisosPct: () => { const [a, b, c] = C.reglasDe(D).avisos; formulario({ titulo: 'Avisos de límite', v: { a, b, c }, campos: [['a', 'Primer aviso en %'], ['b', 'Segundo aviso en %'], ['c', 'Último aviso en %']].map(([k, n]) => ({ k, t: 'num', n, req: 'Escribe un porcentaje' })), guardar: v => { regla('avisos', [+v.a, +v.b, +v.c].sort((x, y) => x - y)); } }); },
  ajustePct: e => { const o = leer('obj', e.dataset.id); escribir([{ c: 'obj', id: o.id, d: { ...o, hist: { ...o.hist, [act()]: +e.dataset.v } } }], `${o.nombre} queda en ${e.dataset.v}%`); }, ajusteLim: e => { const [k, m] = e.dataset.v.split(':'); escribir([{ c: 'limite', id: k, d: { monto: +m } }], `Límite de ${cat(k).n}: ${P(+m)}`); },
  csv: () => bajar('mis-finanzas-movimientos.csv', [['Fecha', 'Tipo', 'Monto', 'Categoría', 'Marca', 'Medio de pago', 'Meta o deuda', 'Nota'], ...[...D.mov].sort(orden).reverse().map(x => [x.fecha, TIPO[x.tipo], x.monto, x.tipo === 'gasto' ? cat(x.cat).n : '', x.tipo === 'gasto' ? may(x.marca || '-') : '', medio(x.medio), D.obj.find(o => o.id === (x.objId || x.origen))?.nombre || D.deuda.find(d => d.id === x.deudaId)?.nombre || '', x.nota || D.fijo.find(f => f.id === x.fijoId)?.nombre || ''])]),
  csvAnio: () => { const y = anio(); bajar(`mis-finanzas-${y}.csv`, [['Mes', 'Recibido', 'Gastado', 'Apartado', 'Abonado a deudas', 'Libre'], ...Array.from({ length: 12 }, (_, i) => { const c = calculo(y + '-' + C.dos(i + 1)); return [may(MES[i]), c.recibido, c.gastoTotal, c.aportado, c.abonado, c.nMov ? c.libre : 0]; })]); }
};
const Mant = { borrarF: () => { const f = Fm.borrar; cerrar(); f(); }, borrarTodo: async () => { const l = COL.flatMap(c => c === 'cfg' ? [{ c, id: 'ajustes', d: null }] : D[c].map(x => ({ c, id: x.id, d: null }))); avisar('Borrando…'); for (let i = 0; i < l.length; i += 20) if (!await escribir(l.slice(i, i + 20))) return; avisar('Todo quedó en blanco'); irA('inicio'); } };
function tecla(k) { if (!R) return; const s = String(R.monto || ''); const n = k === 'x' ? +s.slice(0, -1) : +(s + k); if (n <= 999999999) R.monto = n || 0; refrescarR(); }

document.addEventListener('click', e => { const b = e.target.closest('[data-a],[data-ir]'); if (!b || b.disabled) return; if (b.dataset.ir) return irA(b.dataset.ir); A[b.dataset.a]?.(b); });
document.addEventListener('input', e => {
  const t = e.target; if (t.id === 'busca') { S.busca = t.value; $('#lista').innerHTML = listaMov(); return; } if (t.id === 'r-nota') { R.nota = t.value; return; } if (t.id === 'r-f') { if (t.value) { R.fecha = t.value; refrescarR(); } return; }
  const k = t.dataset.k; if (!k || !Fm) return; const ti = t.dataset.t;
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
document.addEventListener('change', e => { const t = e.target; if (t.id === 'restaurar') { const f = t.files[0]; t.value = ''; if (f) leerCopia(f); } else if (t.dataset.regla) regla(t.dataset.regla, t.checked); else if (t.dataset.rep) { Rp.l[+t.dataset.rep].on = t.checked; textoRep(); } });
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
let ultHoy = C.hoy(); const revisarDia = () => { if (C.hoy() !== ultHoy) { if (S.mes === ultHoy.slice(0, 7)) S.mes = act(); ultHoy = C.hoy(); ultimo = ''; } pedir(); }; document.addEventListener('visibilitychange', () => document.hidden || revisarDia()); setInterval(revisarDia, 60000);

/* enlaces directos para el widget y los atajos: #gasto, #gasto-comida, #ingreso, #puedo, #aviso */
function ruta() { const h = decodeURIComponent(location.hash.slice(1)); if (V[h]) { S.vista = h; pintar(); return; } const [a, k] = h.split('-'); if (['gasto', 'ingreso', 'puedo'].includes(a)) registro(a, k && cats().some(c => c.id === k) ? { cat: k } : {}); else if (a === 'aviso') formAviso(); else return; try { history.replaceState(null, '', '#' + S.vista); } catch { } }
addEventListener('hashchange', ruta);

async function iniciar(x) {
  x = x || {}; if (V[x.vista]) S.vista = x.vista; if (x.mes) S.mes = x.mes; const reloj = setTimeout(() => { if (fase === 'cargando') avisar('Tus datos están tardando. Sigo intentando'); }, 10000);
  const arranca = () => { clearTimeout(reloj); document.fonts?.ready.then(() => ajustar(app)); pintar(); if (x.R) { R = x.R; pintarRegistro(); } else ruta(); };
  try { db = await PL?.use?.('db') || null; } catch { db = null; }
  if (!db) { fase = 'sin'; return arranca(); }
  const conf = new Set(); const ve = (c, s) => { if (!s.metadata?.fromCache) conf.add(c); listo.add(c); const algo = COL.some(k => k !== 'cfg' && D[k].length); if (fase === 'cargando') { if (listo.size === COL.length && (algo || conf.size === COL.length)) { fase = 'lista'; arranca(); } } else pedir(); };
  for (const c of COL) db.collection(c).onSnapshot(s => { if (c === 'cfg') D.cfg = s.docs.find(d => d.id === 'ajustes')?.data() || {}; else D[c] = s.docs.map(d => ({ ...d.data(), id: d.id })); ve(c, s); }, e => { avisar('Se perdió la conexión con tus datos. Cierra y vuelve a abrir'); if (fase === 'cargando') { fase = 'sin'; arranca(); } });
}
window.claude?.hot?.snapshot?.(() => ({ vista: S.vista, mes: S.mes, R }));
window.claude?.hot?.ready ? window.claude.hot.ready(iniciar) : iniciar(window.claude?.hot?.data);
}
