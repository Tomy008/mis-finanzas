/* Lee una pestaña publicada de Google Sheets. Cada fila es un bloque mensual: depósito, ganancia en dólares y ganancia en pesos.
   El enlace lo pega la persona y se guarda en su teléfono: nunca va en este código. */
(function (raiz) {
  const falla = m => Object.assign(new Error(m), { m });
  /* acepta el enlace de Publicar en la web de una sola pestaña; explica cuál es el error si es otro */
  function enlace(t) {
    let u; try { u = new URL(String(t || '').trim()); } catch { throw falla('Pega el enlace completo, empieza por https'); }
    if (u.protocol !== 'https:' || u.hostname !== 'docs.google.com') throw falla('Ese enlace no es de Google Sheets');
    const p = u.pathname.match(/^\/spreadsheets\/(?:u\/\d+\/)?d\/e\/([\w-]+)\/pub(?:html)?$/);
    if (!p) throw falla('Ese es el enlace normal de la hoja. Necesito el de Publicar en la web');
    const g = u.searchParams.get('gid'); if (!/^\d+$/.test(g || '')) throw falla('Publicaste todo el documento. Publica solo la pestaña App');
    return `https://docs.google.com/spreadsheets/d/e/${p[1]}/pub?gid=${g}&single=true&output=csv`;
  }
  function celdas(t) {
    const f = []; let r = [], c = '', q = false;
    for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"') q = true; else if (x === ',') { r.push(c); c = ''; } else if (x === '\n') { r.push(c); f.push(r); r = []; c = ''; } else if (x !== '\r') c += x; }
    if (c || r.length) { r.push(c); f.push(r); } return f.filter(r => r.some(x => x.trim()));
  }
  /* "$1,348,568", "1.348.568", "-43750" o "405.4": un separador solo, sin tres cifras detrás, es decimal */
  function numero(s) {
    s = String(s).replace(/[\s$]/g, ''); if (!s) return 0; if (!/^[-(]?[\d.,]+\)?$/.test(s)) return NaN;
    const neg = /^[-(]/.test(s); s = s.replace(/[-()]/g, ''); const i = Math.max(s.lastIndexOf(','), s.lastIndexOf('.')), ds = s.includes(',') && s.includes('.'), dec = i >= 0 && (ds || s.split(s[i]).length === 2 && s.length - i - 1 !== 3);
    const n = dec ? +(s.slice(0, i).replace(/[.,]/g, '') + '.' + s.slice(i + 1)) : +s.replace(/[.,]/g, ''); return neg ? -n : n;
  }
  function leer(t) {
    if (/^\s*</.test(t)) throw falla('Google no devolvió datos. Revisa que la pestaña siga publicada como CSV');
    const f = celdas(t); if (!f.length) throw falla('La pestaña App está vacía');
    if (/^#/.test(f[0][0])) throw falla('La fórmula de la pestaña App tiene un error');
    const l = f.map(r => r.slice(0, 3).map(numero));
    if (f.some(r => r.slice(3).some(x => x.trim())) || l.some(r => r.length < 3 || r.some(Number.isNaN))) throw falla('Esa pestaña tiene más que tus números. Deja de publicarla y publica solo App');
    return l.map(([d, u, p]) => ({ d: Math.round(d), u, p: Math.round(p) }));
  }
  async function bajar(url) {
    let r; try { r = await fetch(url, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(15000) }); } catch { throw falla(navigator.onLine === false ? 'No tienes internet' : 'No pude conectarme con Google'); }
    if (!r.ok) throw falla('Google no encontró la pestaña. Revisa que siga publicada'); return leer(await r.text());
  }
  raiz.Hoja = { enlace, leer, bajar }; if (typeof module !== 'undefined') module.exports = raiz.Hoja;
})(typeof window !== 'undefined' ? window : globalThis);
