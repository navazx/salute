// Collegamento al foglio Google (tramite il suo Apps Script).
// Offre all'app la stessa interfaccia che usava su claude.ai: db.doc(path).get() / .set(dati).
// I dati non stanno nel codice né su GitHub: solo nel foglio e in una copia su questo dispositivo.
(function(){
  const CHIAVE = "salute-cloud", COPIA = "salute-cloud-copia";

  // link dal foglio: #collega=<url dello script>~<codice>. Si salva sul dispositivo e sparisce dalla barra degli indirizzi.
  (function(){
    const m = location.hash.match(/^#collega=([^~]+)~([A-Za-z0-9]{20,})$/);
    if (!m) return;
    try{
      const url = decodeURIComponent(m[1]);
      if (/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) localStorage.setItem(CHIAVE, JSON.stringify({url, codice: m[2]}));
    }catch(_){}
    history.replaceState(null, "", location.pathname);
  })();
  function cfg(){ try{ const c = JSON.parse(localStorage.getItem(CHIAVE) || "null"); return c && c.url && c.codice ? c : null; }catch(_){ return null; } }

  async function chiama(azione, extra){
    const c = cfg();
    if (!c) throw new Error("non collegato");
    let ultimo = null;
    for (let t = 0; t < 4; t++){
      if (t) await new Promise(r => setTimeout(r, 800 * t));
      const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
      let j = null;
      try{
        const corpo = JSON.stringify(Object.assign({codice: c.codice, azione}, extra));
        const r = await fetch(c.url, {
          method: "POST",
          headers: {"Content-Type": "text/plain;charset=utf-8"},   // richiesta semplice: Apps Script non gestisce il preflight
          body: corpo, redirect: "follow", signal: stop.signal,
          keepalive: azione === "scrivi" && !t && document.visibilityState === "hidden" && corpo.length < 60000
        });
        j = await r.json();
      }catch(e){ ultimo = new Error("rete"); continue; }
      finally{ clearTimeout(timer); }
      if (!j || !j.ok){
        ultimo = new Error((j && j.errore) || "errore");
        if (/codice/.test(ultimo.message)) throw ultimo;   // codice sbagliato: ripetere non serve
        continue;
      }
      return j;
    }
    throw ultimo;
  }

  // copia locale di ciò che si è letto o scritto, per aprire l'app anche senza rete
  function copia(){ try{ return JSON.parse(localStorage.getItem(COPIA) || "{}") || {}; }catch(_){ return {}; } }
  function salvaCopia(path, d){ const c = copia(); c[path] = d; try{ localStorage.setItem(COPIA, JSON.stringify(c)); }catch(_){} }
  const snap = (d, cache) => ({exists: d !== undefined && d !== null, data: () => d, metadata: {fromCache: !!cache}});

  const db = {
    doc(path){
      return {
        async get(){
          try{
            const j = await chiama("leggi", {prefisso: path});
            const d = j.documenti ? j.documenti[path] : undefined;
            if (d !== undefined) salvaCopia(path, d);
            return snap(d, false);
          }catch(e){
            const d = copia()[path];
            if (d !== undefined) return snap(d, true);
            throw e;
          }
        },
        async set(dati){
          await chiama("scrivi", {documenti: {[path]: dati}});
          salvaCopia(path, dati);
        }
      };
    },
    // tutti i documenti di una "collezione": [{id, data}]
    async lista(collezione){
      const j = await chiama("leggi", {prefisso: collezione + "/"});
      return Object.keys(j.documenti || {}).map(p => ({id: p.slice(collezione.length + 1), data: j.documenti[p]}));
    }
  };
  window.SaluteCloud = { collegato: () => !!cfg(), db: () => cfg() ? db : null };
})();
