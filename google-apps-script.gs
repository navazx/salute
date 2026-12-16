/**
 * Collega l'app "Salute · Palestra · Dieta" a questo foglio Google.
 * Da incollare in: Estensioni → Apps Script (sostituisci tutto il contenuto di Codice.gs).
 *
 * Scheda "Dati app": un documento per riga (allenamenti, spunte della spesa, riepilogo della salute) in formato JSON.
 *   Non modificarla a mano.
 * Scheda "Allenamenti": una riga per ogni allenamento finito, solo da leggere (la riscrive lo script).
 * Scheda "Collegamento": il link che collega l'app a questo foglio. Non condividerlo: contiene il codice segreto.
 */

// L'indirizzo dell'app installabile.
const APP_URL = "https://navazx.github.io/salute/";
// Il codice segreto lo genera la funzione prepara() e resta nelle proprietà dello script: non è scritto qui.
// Chi non lo conosce non può leggere né scrivere i tuoi dati.
function codiceSegreto() { return PropertiesService.getScriptProperties().getProperty("CODICE") || ""; }

const FOGLIO_DOC = "Dati app";
const FOGLIO_ALL = "Allenamenti";
const FOGLIO_LINK = "Collegamento";
const INTESTAZIONE_DOC = ["Percorso", "Dati (JSON)", "Aggiornato"];
const INTESTAZIONE_ALL = ["Data", "Allenamento", "Minuti", "Serie", "Esercizi"];

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (_) { return risposta({ok: false, errore: "richiesta non valida"}); }
  const codice = codiceSegreto();
  if (codice.length < 20) return risposta({ok: false, errore: "codice da impostare"});
  if (req.codice !== codice) return risposta({ok: false, errore: "codice errato"});
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (req.azione === "leggi") return risposta({ok: true, documenti: leggi(String(req.prefisso || ""))});
    if (req.azione === "scrivi") { scrivi(req.documenti || {}); return risposta({ok: true}); }
    if (req.azione === "cancella") { cancella(String(req.path || "")); return risposta({ok: true}); }
    return risposta({ok: false, errore: "azione sconosciuta"});
  } catch (err) {
    return risposta({ok: false, errore: String(err)});
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService.createTextOutput("Collegamento attivo. Apri l'app per usarlo.");
}

function risposta(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function foglio(nome, intestazione) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(nome);
  if (!sh) {
    sh = ss.insertSheet(nome);
    sh.getRange(1, 1, 1, intestazione.length).setValues([intestazione]).setFontWeight("bold");
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 190); sh.setColumnWidth(2, nome === FOGLIO_DOC ? 500 : 110);
  }
  return sh;
}

// Tutti i documenti il cui percorso comincia con il prefisso (vuoto = tutti): {percorso: dati}
function leggi(prefisso) {
  const sh = foglio(FOGLIO_DOC, INTESTAZIONE_DOC);
  const n = sh.getLastRow() - 1;
  const out = {};
  if (n < 1) return out;
  sh.getRange(2, 1, n, 2).getValues().forEach(([p, j]) => {
    p = String(p || "");
    if (!p || (prefisso && p.indexOf(prefisso) !== 0)) return;
    try { out[p] = JSON.parse(j); } catch (_) {}
  });
  return out;
}

// documenti = {percorso: dati}; un documento esistente viene sostituito
function scrivi(documenti) {
  const sh = foglio(FOGLIO_DOC, INTESTAZIONE_DOC);
  const n = sh.getLastRow() - 1;
  const righe = {};
  if (n > 0) sh.getRange(2, 1, n, 1).getValues().forEach(([p], i) => { if (p) righe[String(p)] = i + 2; });
  const ora = new Date();
  let allenamenti = false;
  Object.keys(documenti).forEach(p => {
    if (!/^[\w-]+(\/[\w.-]+)+$/.test(p)) return;
    const json = JSON.stringify(documenti[p]);
    if (json.length > 45000) throw new Error("documento troppo grande: " + p);
    if (righe[p]) sh.getRange(righe[p], 2, 1, 2).setValues([[json, ora]]);
    else { sh.appendRow([p, json, ora]); righe[p] = sh.getLastRow(); }
    if (p.indexOf("allenamenti/") === 0) allenamenti = true;
  });
  if (allenamenti) aggiornaAllenamenti();
}

function cancella(path) {
  const sh = foglio(FOGLIO_DOC, INTESTAZIONE_DOC);
  const n = sh.getLastRow() - 1;
  if (n < 1) return;
  const v = sh.getRange(2, 1, n, 1).getValues();
  for (let i = v.length - 1; i >= 0; i--) if (String(v[i][0]) === path) sh.deleteRow(i + 2);
}

// Scheda leggibile con gli allenamenti, dal più recente
function aggiornaAllenamenti() {
  const docs = leggi("allenamenti/");
  const righe = Object.keys(docs).map(k => docs[k]).filter(a => a && a.data)
    .sort((a, b) => (b.ts || 0) - (a.ts || 0))
    .map(a => [a.data, a.allenamento || "", a.minuti || "", a.serie || "",
      (a.esercizi || []).map(e => e.nome + ": " + (e.tempi_s ? e.tempi_s.join("/") + " s" : (e.pesi_kg ? e.pesi_kg[e.pesi_kg.length - 1] + " kg × " : "") + (e.ripetizioni || []).join("/"))).join(" · ") || "solo riepilogo"]);
  const sh = foglio(FOGLIO_ALL, INTESTAZIONE_ALL);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, INTESTAZIONE_ALL.length).clearContent();
  if (righe.length) sh.getRange(2, 1, righe.length, INTESTAZIONE_ALL.length).setValues(righe);
}

// Da eseguire una volta dall'editor: crea le schede e il codice segreto.
function prepara() {
  foglio(FOGLIO_DOC, INTESTAZIONE_DOC);
  foglio(FOGLIO_ALL, INTESTAZIONE_ALL);
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty("CODICE")) p.setProperty("CODICE", (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ""));
  const sh = foglioLink();
  if (!sh.getRange("B1").getValue()) sh.getRange("B3").setValue("Dopo il deployment, incolla in B1 l'URL dell'app web (finisce con /exec) e scegli App salute → Aggiorna il link.");
}

function foglioLink() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(FOGLIO_LINK);
  if (!sh) {
    sh = ss.insertSheet(FOGLIO_LINK);
    sh.getRange("A1:A5").setValues([["URL dell'app web (/exec)"], [""], ["Link per collegare l'app"], [""], ["Come si usa"]]).setFontWeight("bold");
    sh.getRange("B5").setValue("Apri il link sul telefono (in Chrome) e sul computer: l'app si collega da sola a questo foglio. Non condividerlo: contiene il codice segreto.");
    sh.setColumnWidth(1, 210); sh.setColumnWidth(2, 520);
  }
  return sh;
}

// Crea in B3 il link che apre l'app già collegata. Si riesegue da menu App salute → Aggiorna il link.
function creaLink() {
  const sh = foglioLink();
  const url = String(sh.getRange("B1").getValue() || "").trim();
  const codice = codiceSegreto();
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) { sh.getRange("B3").setValue("In B1 serve l'URL dell'app web che finisce con /exec."); return; }
  if (!codice) { sh.getRange("B3").setValue("Esegui prima la funzione prepara dall'editor dello script."); return; }
  const link = APP_URL + "#collega=" + encodeURIComponent(url) + "~" + codice;
  sh.getRange("B3").setRichTextValue(SpreadsheetApp.newRichTextValue().setText("Apri l'app collegata a questo foglio").setLinkUrl(link).build());
  sh.getRange("A4:B4").setValues([["Per il PC (da copiare)", link]]);
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu("App salute").addItem("Aggiorna il link", "creaLink").addToUi();
}
