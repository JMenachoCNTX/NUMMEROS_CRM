/************************************************************************
 *  NUMMEROS by CONTAX — Sincronizar contactos de Google (desde el Panel)
 *  ---------------------------------------------------------------------
 *  Mantiene los contactos de Google de info@contaxbolivia.com al día con:
 *   - Clientes: Base de Datos del Panel (Firebase crm-contax, "bdclientes").
 *   - Repartidores Yango que NO son clientes: BDYango («BOL Registro
 *     Activación» de Yango, la misma hoja que usa CONTROL; solo «Activado»).
 *
 *  Nombre del contacto:  "ESTADO/RUBRO- NOMBRE"
 *   ESTADO: C = activo de declaración · F = activo de facturación (Bs 20)
 *           E/C = cliente inactivo · C/I/S = inactivo solicitado · L/N = lista negra
 *   RUBRO («Brinda servicios a»): Y = Yango · P = PedidosYa · Tada = solo Tada
 *           varias plataformas = Y/P/T · otro rubro = el texto de la BD
 *   Ej.: "C/Y- JUAN PEREZ", "F/Y- ANA ROCA", "C/Y/P/T- …", "E/C/ALQUILER- …"
 *   Repartidor que no es cliente: "N/C/Y - Nombre"
 *
 *  Cuándo corre (hora de Bolivia):
 *   - 2 AM: revisión completa (lee toda la BD del Panel).
 *   - 9, 12, 15, 18 y 21 h: solo pide al Panel los clientes que cambiaron
 *     (altas, bajas, pagos de la pasarela, baja del día 1) → casi 0 lecturas.
 *   - Si hay muchos cambios y se acaba el tiempo, sigue sola a los 2 min
 *     usando la copia guardada (no vuelve a leer toda la BD).
 *  Busca el contacto por número: si no existe lo crea; si el nombre cambió
 *  lo corrige (en todas las copias de ese número). NUNCA borra contactos.
 *
 *  Instalación: ver contactos-google/LEEME.md
 ************************************************************************/

var CFG = {
  proyecto: "crm-contax",           // Firebase del Panel
  coleccion: "bdclientes",          // Base de Datos de clientes del Panel
  // BDYango = «BOL Registro Activación» (Yango). Solo se LEE.
  incluirRepartidores: true,
  bdyango: "18LUKvNl6FwiKap8j2HOpA8LsgCHuPXgqi5ZY6QALgBU",
  horaCompleta: 2,                  // revisión completa
  horasDia: [9, 12, 15, 18, 21],    // revisiones rápidas durante el día
  maxMs: 4.5 * 60 * 1000            // tiempo máximo por ejecución
};

// ======================= FUNCIONES PARA EJECUTAR =======================

// 1) NO cambia nada: muestra en el registro lo que haría (lee toda la BD).
function vistaPrevia() { sincronizar_({ soloVer: true, completa: true }); }

// 2) Revisión completa (la usa el horario de las 2 AM).
function sincronizarContactos() { sincronizar_({ completa: true }); }

// 3) Revisión rápida: solo los clientes que cambiaron (la usan los horarios del día).
function revisarCambios() { sincronizar_({ completa: false }); }

// 4) Ejecuta esta UNA vez para dejar los horarios (2 AM + 9, 12, 15, 18 y 21 h).
function activarHorarios() {
  borrarDisparadores_("sincronizarContactos");
  borrarDisparadores_("revisarCambios");
  ScriptApp.newTrigger("sincronizarContactos").timeBased().everyDays(1).atHour(CFG.horaCompleta).create();
  CFG.horasDia.forEach(function (h) { ScriptApp.newTrigger("revisarCambios").timeBased().everyDays(1).atHour(h).create(); });
  Logger.log("⏰ Listo: completa a las " + CFG.horaCompleta + ":00 y rápida a las " + CFG.horasDia.join(", ") + " h.");
}
// (nombre anterior, por si se ejecuta el viejo)
function activarHorarioDiario() { activarHorarios(); }

// Para apagarlo si alguna vez hace falta
function desactivarHorarioDiario() {
  ["sincronizarContactos", "revisarCambios", "continuarSincronizacion_"].forEach(borrarDisparadores_);
  Logger.log("⛔ Sincronización automática apagada.");
}

// La usa el script cuando se le acaba el tiempo (no hace falta ejecutarla a mano)
function continuarSincronizacion_() { sincronizar_({ completa: false }); }

// ============================ PROCESO ============================

function sincronizar_(op) {
  var inicio = Date.now(), soloVer = !!op.soloVer;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) { Logger.log("Ya hay una sincronización en curso."); return; }
  try {
    if (!soloVer) borrarDisparadores_("continuarSincronizacion_");

    // 1. Clientes del Panel (completa = toda la BD; rápida = copia guardada + lo que cambió)
    var clientes = op.completa ? panelCompleto_() : panelCambios_();
    if (!soloVer) guardarCopia_(clientes.porDoc, clientes.desde);
    var deseados = deseadosDeClientes_(clientes.porDoc);
    var nClientes = Object.keys(deseados).length;
    var nRep = CFG.incluirRepartidores ? agregarRepartidores_(deseados) : 0;
    Logger.log("📋 Clientes con celular: " + nClientes + " (" + clientes.lecturas + " lecturas de Firebase" +
      (op.completa ? "" : ", " + clientes.cambiados + " cambiaron") + "). Repartidores Yango no clientes: " + nRep + ".");

    // 2. Contactos que ya están en Google (un número puede estar repetido en varios contactos)
    var existentes = contactosDeGoogle_();
    var nTels = Object.keys(existentes).length, nRepetidos = 0;
    Object.keys(existentes).forEach(function (t) { if (existentes[t].length > 1) nRepetidos++; });
    Logger.log("📇 En Google Contacts: " + nTels + " números (" + nRepetidos + " guardados en más de un contacto).");

    // 3. Comparar: se corrigen TODOS los contactos que tienen ese número.
    var crear = [], cambiar = [], yaAsignado = {};
    Object.keys(deseados).forEach(function (tel) {
      var lista = existentes[tel], nombre = deseados[tel].nombre;
      if (!lista) { crear.push(tel); return; }
      lista.forEach(function (c) {
        if (yaAsignado[c.id]) return;
        yaAsignado[c.id] = true;
        if (c.nombre !== nombre) cambiar.push({ tel: tel, c: c });
      });
    });
    Logger.log("➕ Por crear: " + crear.length + " · ✏️ Contactos por actualizar nombre: " + cambiar.length);

    if (soloVer) {
      resumenRubros_(deseados);
      crear.slice(0, 20).forEach(function (t) { Logger.log("  ➕ " + deseados[t].mostrar + " → " + deseados[t].nombre); });
      cambiar.slice(0, 30).forEach(function (x) { Logger.log("  ✏️ " + deseados[x.tel].mostrar + ": «" + x.c.nombre + "» → «" + deseados[x.tel].nombre + "»"); });
      Logger.log("👀 Vista previa: no se cambió nada (se muestran algunos ejemplos).");
      return;
    }

    // 4. Aplicar cambios
    var creados = 0, actualizados = 0, errores = 0, cortado = false;
    var tareas = crear.map(function (t) { return ["crear", t, null]; }).concat(cambiar.map(function (x) { return ["cambiar", x.tel, x.c]; }));
    for (var i = 0; i < tareas.length; i++) {
      if (Date.now() - inicio > CFG.maxMs) { cortado = true; break; }
      var tipo = tareas[i][0], tel = tareas[i][1], c = tareas[i][2], d = deseados[tel];
      try {
        conReintento_(function () {
          if (tipo === "crear") {
            People.People.createContact({ names: [{ givenName: d.nombre }], phoneNumbers: [{ value: d.mostrar, type: "mobile" }] });
          } else {
            People.People.updateContact({ etag: c.etag, names: [{ givenName: d.nombre }] }, c.id, { updatePersonFields: "names" });
          }
        });
        if (tipo === "crear") creados++; else actualizados++;
      } catch (e) {
        errores++;
        Logger.log("⚠️ " + (tipo === "crear" ? "No se pudo crear " : "No se pudo actualizar ") + d.mostrar + ": " + e.message);
      }
      Utilities.sleep(200); // Google permite ~60 cambios por minuto (cada cambio ya tarda ~2 s)
    }

    if (cortado) {
      ScriptApp.newTrigger("continuarSincronizacion_").timeBased().after(2 * 60 * 1000).create();
      Logger.log("⏳ Se acabó el tiempo: sigue solo en 2 minutos.");
    }
    var resumen = "✅ " + creados + " creados, " + actualizados + " actualizados, " + errores + " con error" + (cortado ? " (continúa en 2 min)" : "") + ".";
    Logger.log(resumen);
    PropertiesService.getScriptProperties().setProperty("ultimaSincronizacion", new Date().toISOString() + " · " + resumen);
  } catch (e) {
    // Si Google frena por exceso de consultas, se reintenta solo en 15 minutos en vez de quedar parado
    if (!soloVer && /exhausted|quota|429|rate/i.test(e.message)) {
      ScriptApp.newTrigger("continuarSincronizacion_").timeBased().after(15 * 60 * 1000).create();
      Logger.log("⏸ Google pidió esperar (límite de consultas). Sigue solo en 15 minutos.");
      return;
    }
    throw e;
  } finally {
    lock.releaseLock();
  }
}

// ---------- Clientes de la Base de Datos del Panel ----------
// Cada cliente queda como { tel, nom: "C/Y- NOMBRE", p: prioridad } por id de documento.

function panelCompleto_() {
  var desde = Date.now(), porDoc = {}, docs = fsListar_(CFG.coleccion);
  docs.forEach(function (x) { var c = clienteDe_(x.doc); if (c) porDoc[x.id] = c; });
  return { porDoc: porDoc, desde: desde, lecturas: docs.length, cambiados: docs.length };
}

// Copia guardada + solo los clientes que cambiaron desde la última vez (campo _upd, como hace el Panel)
function panelCambios_() {
  var copia = leerCopia_();
  if (!copia) { Logger.log("ℹ️ No hay copia guardada: se lee toda la BD."); return panelCompleto_(); }
  var desde = Date.now(), porDoc = copia.porDoc;
  var docs = fsCambiados_(CFG.coleccion, copia.desde - 10 * 60 * 1000); // 10 min de margen
  docs.forEach(function (x) { var c = clienteDe_(x.doc); if (c) porDoc[x.id] = c; else delete porDoc[x.id]; });
  return { porDoc: porDoc, desde: desde, lecturas: Math.max(1, docs.length), cambiados: docs.length };
}

function clienteDe_(doc) {
  var nombre = campo_(doc, function (k) { return k === "nombre"; }) ||
               campo_(doc, function (k) { return k.indexOf("razon social") >= 0; });
  var tel = primerTelefono_(campo_(doc, function (k) { return k.indexOf("celular") >= 0; }));
  if (!nombre || !tel) return null;
  var estado = campo_(doc, function (k) { return k.indexOf("estado") >= 0 && k.indexOf("usuario") >= 0; });
  var tipo = campo_(doc, function (k) { return k.indexOf("tipo de suscriptor") >= 0; });
  var brinda = campo_(doc, function (k) { return k.indexOf("brinda") >= 0; });
  var cod = codigoEstado_(estado, tipo), rub = rubro_(brinda);
  return { tel: tel, nom: cod + (rub ? "/" + rub : "") + "- " + nombre.replace(/\s+/g, " ").trim(), p: PRIORIDAD_[cod] || 0 };
}

// Si dos clientes tienen el mismo celular, gana el de mejor estado (activo antes que inactivo)
function deseadosDeClientes_(porDoc) {
  var out = {};
  Object.keys(porDoc).forEach(function (id) {
    var c = porDoc[id];
    if (out[c.tel] && out[c.tel].prio >= c.p) return;
    out[c.tel] = { nombre: c.nom, mostrar: "+" + c.tel, prio: c.p };
  });
  return out;
}

// ---------- Repartidores Yango que no son clientes (BDYango, igual que CONTROL) ----------
function agregarRepartidores_(deseados) {
  var ss;
  try { ss = SpreadsheetApp.openById(CFG.bdyango); } catch (e) { Logger.log("⚠️ No pude abrir BDYango: " + e.message); return 0; }
  var porId = {};
  ss.getSheets().forEach(function (h) {
    if (!/ACTIV/i.test(h.getName()) || !/SCZ|CBBA|LPZ/i.test(h.getName())) return;
    var v = h.getDataRange().getValues();
    if (v.length < 2) return;
    var enc = v[0].map(norm_), col = function (re) { for (var i = 0; i < enc.length; i++) if (re.test(enc[i])) return i; return -1; };
    var k = { id: col(/^ID\b/), nom: col(/^NOMBRE \(COMPLETO\)|^NOMBRE$/), ape: col(/^APELLIDO/), tel: col(/^TELEFONO/), est: col(/^ESTADO$/) };
    if (k.id < 0 || k.tel < 0) { Logger.log("⚠️ BDYango «" + h.getName() + "»: no encontré las columnas ID o Teléfono."); return; }
    for (var r = 1; r < v.length; r++) {
      var f = v[r], id = String(f[k.id] == null ? "" : f[k.id]).trim().replace(/\.0+$/, "");
      if (!/^\d{4,}$/.test(id)) continue;
      // Solo cuentan las filas «Activado»; «Desactivado»/«Limitado» posteriores le quitan lo activo
      var est = k.est >= 0 ? norm_(f[k.est]) : "ACTIVADO";
      if (!/^ACTIVAD/.test(est)) { if (porId[id] && /^(DESACTIVAD|LIMITAD)/.test(est)) porId[id].activo = false; continue; }
      var x = porId[id] || (porId[id] = {});
      x.activo = true;
      var nom = [k.nom >= 0 ? f[k.nom] : "", k.ape >= 0 ? f[k.ape] : ""].join(" ").replace(/\s+/g, " ").trim();
      if (nom) x.nombre = nom;
      var tel = primerTelefono_(f[k.tel]);
      if (tel) x.tel = tel;
    }
  });
  var n = 0;
  Object.keys(porId).forEach(function (id) {
    var x = porId[id];
    if (!x.activo || !x.tel || !x.nombre || deseados[x.tel]) return; // si ya es cliente CONTAX, queda con su nombre de cliente
    deseados[x.tel] = { nombre: "N/C/Y - " + x.nombre, mostrar: "+" + x.tel };
    n++;
  });
  return n;
}

// ---------- Contactos actuales en Google (todas las páginas) ----------
function contactosDeGoogle_() {
  var mapa = {}, token = null;
  do {
    var r = People.People.Connections.list("people/me", { personFields: "names,phoneNumbers", pageSize: 1000, pageToken: token });
    (r.connections || []).forEach(function (p) {
      var nom = (p.names && p.names[0] && p.names[0].displayName) || "";
      (p.phoneNumbers || []).forEach(function (ph) {
        var t = normalizar_(ph.value);
        if (!t) return;
        var lista = mapa[t] || (mapa[t] = []);
        if (!lista.some(function (x) { return x.id === p.resourceName; })) lista.push({ id: p.resourceName, etag: p.etag, nombre: nom });
      });
    });
    token = r.nextPageToken;
  } while (token);
  return mapa;
}

// ---------- Copia de la BD en las propiedades del script (en trozos de 6.000 letras) ----------
function guardarCopia_(porDoc, desde) {
  var props = PropertiesService.getScriptProperties();
  var txt = JSON.stringify(porDoc), trozos = [];
  for (var i = 0; i < txt.length; i += 6000) trozos.push(txt.slice(i, i + 6000));
  var viejo = Number(props.getProperty("copia_n") || 0), nuevo = {};
  trozos.forEach(function (t, j) { nuevo["copia_" + j] = t; });
  nuevo.copia_n = String(trozos.length);
  nuevo.copia_desde = String(desde);
  props.setProperties(nuevo);
  for (var j = trozos.length; j < viejo; j++) props.deleteProperty("copia_" + j);
}
function leerCopia_() {
  var props = PropertiesService.getScriptProperties(), n = Number(props.getProperty("copia_n") || 0);
  if (!n) return null;
  var txt = "";
  for (var i = 0; i < n; i++) { var t = props.getProperty("copia_" + i); if (t == null) return null; txt += t; }
  try { return { porDoc: JSON.parse(txt), desde: Number(props.getProperty("copia_desde") || 0) }; } catch (e) { return null; }
}

// ---------- Ayudantes ----------
// Busca un dato del cliente por el nombre de su columna (sin número, mayúsculas ni tildes)
function campo_(doc, prueba) {
  for (var k in doc) {
    if (k.charAt(0) === "_") continue;
    var n = String(k).replace(/^\s*\d+\s*[.\-)]\s*/, "").toLowerCase()
      .normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
    if (prueba(n)) { var v = doc[k]; return v == null ? "" : String(v).trim(); }
  }
  return "";
}

function norm_(v) {
  return String(v == null ? "" : v).toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
}

// ACTIVO → C (de declaración) o F (de facturación); los demás estados igual que antes
function codigoEstado_(estado, tipo) {
  var e = norm_(estado);
  if (e === "ACTIVO") return /FACTURACION/.test(norm_(tipo)) ? "F" : "C";
  return { "CLIENTE INACTIVO": "E/C", "INACTIVO SOLICITADO": "C/I/S", "LISTA NEGRA": "L/N" }[e] || "0";
}

var PRIORIDAD_ = { "C": 5, "F": 4, "C/I/S": 3, "E/C": 2, "L/N": 1 };

// «Brinda servicios a» → Y (Yango), P (PedidosYa), Tada (solo Tada), varias = Y/P/T; otro rubro = su texto
function rubro_(brinda) {
  var b = norm_(brinda);
  if (!b) return "";
  var y = /YANGO|MTG|MILT?H?AGOR/.test(b), p = /PEDIDOS ?YA/.test(b), t = /TADA/.test(b);
  if (y || p || t) {
    if (t && !y && !p) return "Tada";
    return [y ? "Y" : "", p ? "P" : "", t ? "T" : ""].filter(String).join("/");
  }
  if (b === "OTROS") return "GRAL.";
  return String(brinda).replace(/\s+/g, " ").trim().toUpperCase();
}

// En la vista previa: cuántos contactos quedan con cada código
function resumenRubros_(deseados) {
  var cuenta = {};
  Object.keys(deseados).forEach(function (t) {
    var pre = deseados[t].nombre.split(/- /)[0].trim();
    cuenta[pre] = (cuenta[pre] || 0) + 1;
  });
  Logger.log("🏷 Códigos (ESTADO/RUBRO → cantidad): " + Object.keys(cuenta).sort(function (a, b) { return cuenta[b] - cuenta[a]; })
    .map(function (k) { return k + " " + cuenta[k]; }).join(" · "));
}

// Deja el número como 591XXXXXXXX (solo dígitos) para poder compararlo.
// Celular boliviano válido = 8 dígitos que empiezan con 6 o 7.
function normalizar_(v) {
  var d = String(v == null ? "" : v).replace(/\D/g, "");
  if (d.indexOf("00591") === 0) d = d.slice(2);
  if (d.length === 11 && d.indexOf("591") === 0) d = d.slice(3);
  if (/^[67]\d{7}$/.test(d)) return "591" + d;
  return "";
}

// Número para crear el contacto: acepta solo celulares bolivianos válidos.
// Si tiene varios ("7xxxxxxx / 6xxxxxxx" o dos pegados de 16 dígitos), usa el primero.
function primerTelefono_(v) {
  var partes = String(v == null ? "" : v).split(/[\/,;|\n]| y | - /);
  for (var i = 0; i < partes.length; i++) {
    var d = partes[i].replace(/\D/g, "");
    if (d.length === 16) d = d.slice(0, 8);
    var t = normalizar_(d); if (t) return t;
  }
  return "";
}

function conReintento_(fn) {
  try { return fn(); } catch (e) {
    if (/429|quota|rate/i.test(e.message)) { Utilities.sleep(20000); return fn(); }
    throw e;
  }
}

function borrarDisparadores_(funcion) {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === funcion) ScriptApp.deleteTrigger(t); });
}

// ---------- Firestore (con el permiso de la cuenta del script, igual que el PUENTE) ----------
function fsBase_() { return "https://firestore.googleapis.com/v1/projects/" + CFG.proyecto + "/databases/(default)/documents"; }
function fsReq_(url, cuerpo) {
  var o = { muteHttpExceptions: true, headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken(), "x-goog-user-project": CFG.proyecto } };
  if (cuerpo) { o.method = "post"; o.contentType = "application/json"; o.payload = JSON.stringify(cuerpo); }
  var r = UrlFetchApp.fetch(url, o);
  if (r.getResponseCode() >= 300) throw new Error("Firestore " + r.getResponseCode() + ": " + r.getContentText().slice(0, 300));
  return JSON.parse(r.getContentText() || "{}");
}
function fsListar_(coll) {
  var out = [], tk = "";
  do {
    var r = fsReq_(fsBase_() + "/" + coll + "?pageSize=300" + (tk ? "&pageToken=" + encodeURIComponent(tk) : ""));
    (r.documents || []).forEach(function (x) { out.push({ id: x.name.split("/").pop(), doc: fsDec_(x.fields || {}) }); });
    tk = r.nextPageToken || "";
  } while (tk);
  return out;
}
// Documentos con _upd mayor a «desde» (1 lectura si no cambió nada)
function fsCambiados_(coll, desde) {
  var r = fsReq_(fsBase_() + ":runQuery", { structuredQuery: { from: [{ collectionId: coll }],
    where: { fieldFilter: { field: { fieldPath: "_upd" }, op: "GREATER_THAN", value: { integerValue: String(Math.floor(desde)) } } } } });
  return (r || []).filter(function (x) { return x.document; })
    .map(function (x) { return { id: x.document.name.split("/").pop(), doc: fsDec_(x.document.fields || {}) }; });
}
function fsDec1_(x) {
  if (!x) return null;
  if ("stringValue" in x) return x.stringValue;
  if ("integerValue" in x) return Number(x.integerValue);
  if ("doubleValue" in x) return x.doubleValue;
  if ("booleanValue" in x) return x.booleanValue;
  if ("timestampValue" in x) return x.timestampValue;
  if ("arrayValue" in x) return (x.arrayValue.values || []).map(fsDec1_);
  if ("mapValue" in x) return fsDec_(x.mapValue.fields || {});
  return null;
}
function fsDec_(f) { var o = {}; for (var k in f) o[k] = fsDec1_(f[k]); return o; }
