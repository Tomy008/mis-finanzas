/* Almacén local: guarda todo en este dispositivo con IndexedDB. No hay servidor ni cuenta.
   Ofrece a app.js las dos piezas que necesita: 'db' (documentos por colección) y 'downloads' (guardar archivos). */
(function () {
  const NOMBRE = 'mis-finanzas', TIENDA = 'docs';
  const abrir = () => new Promise((ok, no) => {
    const p = indexedDB.open(NOMBRE, 1);
    p.onupgradeneeded = () => p.result.createObjectStore(TIENDA);
    p.onsuccess = () => ok(p.result); p.onerror = () => no(p.error); p.onblocked = () => no(new Error('bloqueado'));
  });
  let lista = null;
  function iniciar() {
    return lista ||= (async () => {
      const idb = await abrir(), mem = {}, oyentes = {};
      idb.onversionchange = () => idb.close();
      await new Promise((ok, no) => {
        const t = idb.transaction(TIENDA), c = t.objectStore(TIENDA).openCursor();
        c.onsuccess = () => { const k = c.result; if (!k) return; const [col, id] = k.key.split('/'); (mem[col] ??= {})[id] = k.value; k.continue(); };
        t.oncomplete = ok; t.onerror = () => no(t.error);
      });
      const foto = col => ({ docs: Object.entries(mem[col] || {}).map(([id, d]) => ({ id, exists: true, data: () => d })), metadata: { fromCache: false } });
      const avisar = col => (oyentes[col] || []).forEach(f => f(foto(col)));
      /* se confirma cuando el dato ya quedó en disco; solo entonces cambia lo que ves */
      const escribir = (col, id, d) => new Promise((ok, no) => {
        const t = idb.transaction(TIENDA, 'readwrite', { durability: 'strict' }), s = t.objectStore(TIENDA), k = col + '/' + id;
        d === null ? s.delete(k) : s.put(d, k);
        t.oncomplete = () => { if (d === null) delete (mem[col] || {})[id]; else (mem[col] ??= {})[id] = d; avisar(col); ok(); };
        t.onerror = t.onabort = () => no({ code: t.error?.name === 'QuotaExceededError' ? 'quota_exceeded' : 'local', message: String(t.error) });
      });
      navigator.storage?.persist?.().catch(() => { });
      return {
        doc: r => { const [c, id] = r.split('/'); return { set: d => escribir(c, id, d), delete: () => escribir(c, id, null) }; },
        collection: c => ({ onSnapshot: f => { (oyentes[c] ??= []).push(f); queueMicrotask(() => f(foto(c))); return () => { oyentes[c] = oyentes[c].filter(x => x !== f); }; } }),
        todo: () => structuredClone(mem),
        /* reemplaza todo en una sola transacción: o entra completa la copia o no cambia nada */
        reemplazar: datos => new Promise((ok, no) => {
          const t = idb.transaction(TIENDA, 'readwrite', { durability: 'strict' }), s = t.objectStore(TIENDA); s.clear();
          for (const c in datos) for (const id in datos[c]) s.put(datos[c][id], c + '/' + id);
          t.oncomplete = () => { const cs = new Set([...Object.keys(mem), ...Object.keys(datos)]); for (const c of cs) { mem[c] = structuredClone(datos[c] || {}); avisar(c); } ok(); };
          t.onerror = t.onabort = () => no(t.error);
        })
      };
    })().catch(e => { lista = null; throw e; });
  }
  async function guardarArchivo({ filename, data }) {
    const tipo = filename.endsWith('.json') ? 'application/json' : 'text/csv', f = new File([data], filename, { type: tipo });
    if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') throw { code: 'declined', message: '' }; } }
    const u = URL.createObjectURL(f), a = Object.assign(document.createElement('a'), { href: u, download: filename }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000);
  }
  window.Plataforma = { local: true, use: async n => n === 'db' ? iniciar() : n === 'downloads' ? { save: guardarArchivo } : null };
})();
