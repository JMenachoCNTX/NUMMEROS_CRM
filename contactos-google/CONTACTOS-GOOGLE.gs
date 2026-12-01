/************************************************************************
 *  NUMMEROS by CONTAX — Sincronizar contactos de Google (desde el Panel)
 *  ---------------------------------------------------------------------
 *  Reemplaza a "Sincronizar Contactos" del proyecto viejo "SGBD-Begins",
 *  que leía la hoja ContactosImportar (base de datos antigua BDCONTAX).
 *  Ahora lee los clientes directamente de la Base de Datos del Panel
 *  (Firebase crm-contax, colección "bdclientes").
 *
 *  Qué hace (igual que antes):
 *   - Arma cada contacto con el teléfono +591… y el nombre
 *     "ESTADO/RUBRO- NOMBRE"  (ej. "0/ALQUILER- SANDOVAL RUIZ NATHALIA")
 *   - Repartidores Yango (hojas RIDERSActivosMTG y RIDERSActivosMTGCbba):
 *     "N/C/Y - Nombre" (si no es cliente CONTAX)
 *   - Busca el contacto por número: si no existe lo crea; si el nombre
 *     cambió lo actualiza. NUNCA borra contactos.
 *   - Corre solo todos los días a las 2 AM.
 *
 *  Mejoras frente al viejo:
 *   - Lee TODOS los contactos (el viejo solo miraba los primeros 1.000 y
 *     por eso podía duplicar contactos).
 *   - Si se acaba el tiempo (6 min), sigue solo a los 2 minutos.
 *
 *  Instalación: ver contactos-google/LEEME.md
 ************************************************************************/

var CFG = {
  proyecto: "crm-contax",           // Firebase del Panel
  coleccion: "bdclientes",          // Base de Datos de clientes del Panel
  // true = el código del estado sale de "Estado Usuario" (C, E/C, C/I/S, L/N).
  // false = siempre "0", como venía saliendo en el sistema viejo.
  usarEstado: true,
  // Repartidores Yango que agregaba el sistema viejo (hojas de "02 Base de Datos GENERAL - CONTAX")
  incluirRepartidores: true,
  hojaRepartidores: "1XHTIwrZ8T4jN9HBQ1RwFTqR8GR3Aa15uz9sJFhzW3EM",
  rangosRepartidores: ["RIDERSActivosMTG!R2:S", "RIDERSActivosMTGCbba!R2:S"],
  hora: 2,                          // hora del día en que corre (Bolivia)
  maxMs: 4.5 * 60 * 1000            // tiempo máximo por ejecución
};

// ======================= FUNCIONES PARA EJECUTAR =======================

// 1) Ejecuta esta primero: NO cambia nada, solo muestra en el registro lo que haría.
function vistaPrevia() { sincronizar_(true); }

// 2) Ejecuta esta para sincronizar de verdad (también la usa el horario diario).
function sincronizarContactos() { sincronizar_(false); }

// 3) Ejecuta esta UNA vez para que corra sola todos los días a las 2 AM.
function activarHorarioDiario() {
  borrarDisparadores_("sincronizarContactos");
  ScriptApp.newTrigger("sincronizarContactos").timeBased().everyDays(1).atHour(CFG.hora).create();
  Logger.log("⏰ Listo: se sincroniza todos los días a las " + CFG.hora + ":00.");
}

// Para apagarlo si alguna vez hace falta
function desactivarHorarioDiario() {
  borrarDisparadores_("sincronizarContactos");
  borrarDisparadores_("continuarSincronizacion_");
  Logger.log("⛔ Sincronización automática apagada.");
}

// La usa el script cuando se le acaba el tiempo (no hace falta ejecutarla a mano)
function continuarSincronizacion_() { sincronizar_(false); }

// ============================ PROCESO ============================

function sincronizar_(soloVer) {
  var inicio = Date.now();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) { Logger.log("Ya hay una sincronización en curso."); return; }
  try {
    if (!soloVer) borrarDisparadores_("continuarSincronizacion_");

    // 1. Lista deseada: número → nombre
    var deseados = contactosDelPanel_();
    var nClientes = Object.keys(deseados).length;
    var nRep = CFG.incluirRepartidores ? agregarRepartidores_(deseados) : 0;
    Logger.log("📋 Del Panel: " + nClientes + " clientes con celular. Repartidores Yango: " + nRep + ".");

    // 2. Contactos que ya están en Google (un número puede estar repetido en varios contactos)
    var existentes = contactosDeGoogle_();
    var nTels = Object.keys(existentes).length, nRepetidos = 0;
    Object.keys(existentes).forEach(function (t) { if (existentes[t].length > 1) nRepetidos++; });
    Logger.log("📇 En Google Contacts: " + nTels + " números (" + nRepetidos + " guardados en más de un contacto).");

    // 3. Comparar: se corrigen TODOS los contactos que tienen ese número.
    // Si un contacto tiene dos números de la lista, manda el primero (clientes antes que repartidores).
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
      crear.slice(0, 20).forEach(function (t) { Logger.log("  ➕ " + deseados[t].mostrar + " → " + deseados[t].nombre); });
      cambiar.slice(0, 20).forEach(function (x) { Logger.log("  ✏️ " + deseados[x.tel].mostrar + ": «" + x.c.nombre + "» → «" + deseados[x.tel].nombre + "»"); });
      Logger.log("👀 Vista previa: no se cambió nada (se muestran hasta 20 de cada uno).");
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
function contactosDelPanel_() {
  var out = {};
  fsListar_(CFG.coleccion).forEach(function (doc) {
    var nombre = campo_(doc, function (k) { return k === "nombre"; }) ||
                 campo_(doc, function (k) { return k.indexOf("razon social") >= 0; });
    var cel = campo_(doc, function (k) { return k.indexOf("celular") >= 0; });
    if (!nombre || !cel) return;
    var tel = primerTelefono_(cel);
    if (!tel) return;
    var estado = campo_(doc, function (k) { return k.indexOf("estado") >= 0 && k.indexOf("usuario") >= 0; });
    var brinda = campo_(doc, function (k) { return k.indexOf("brinda") >= 0; });
    var cod = codigoEstado_(estado), prio = PRIORIDAD_[cod] || 0;
    // Si dos clientes tienen el mismo celular, gana el de mejor estado (activo antes que inactivo)
    if (out[tel] && out[tel].prio >= prio) return;
    out[tel] = { nombre: cod + "/" + rubro_(brinda) + "- " + nombre.trim(), mostrar: "+" + tel, prio: prio };
  });
  return out;
}

// Repartidores Yango (igual que la hoja "Contactos YG" del sistema viejo)
function agregarRepartidores_(deseados) {
  var ss = SpreadsheetApp.openById(CFG.hojaRepartidores), n = 0;
  CFG.rangosRepartidores.forEach(function (rango) {
    var r;
    try { r = ss.getRange(rango).getValues(); } catch (e) { Logger.log("⚠️ No pude leer " + rango + ": " + e.message); return; }
    r.forEach(function (fila) {
      var tel = primerTelefono_(fila[0]), nom = String(fila[1] || "").trim();
      if (!tel || !nom || deseados[tel]) return; // si ya es cliente CONTAX, queda con su nombre de cliente
      deseados[tel] = { nombre: "N/C/Y - " + nom, mostrar: "+" + tel };
      n++;
    });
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

function codigoEstado_(estado) {
  if (!CFG.usarEstado) return "0";
  var e = String(estado || "").toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
  return { "ACTIVO": "C", "CLIENTE INACTIVO": "E/C", "INACTIVO SOLICITADO": "C/I/S", "LISTA NEGRA": "L/N",
           "SUSCRIPCION FACTURACION": "S/F" }[e] || "0";
}

var PRIORIDAD_ = { "C": 5, "S/F": 4, "C/I/S": 3, "E/C": 2, "L/N": 1 };

function rubro_(brinda) {
  var b = String(brinda || "").trim();
  var m = { "OTROS": "GRAL.", "TADA": "T", "YANGO": "Y", "PEDIDOSYA": "P", "PEDIDOSYA / TADA / YANGO": "P/T/Y", "PEDIDOSYA / YANGO": "P/Y", "PEDIDOSYA / TADA": "P/T" };
  return m[b.toUpperCase()] || b;
}

// Deja el número como 591XXXXXXXX (solo dígitos) para poder compararlo.
// Celular boliviano válido = 8 dígitos que empiezan con 6 o 7. Otros números → se usan tal cual solo para comparar.
function normalizar_(v) {
  var d = String(v == null ? "" : v).replace(/\D/g, "");
  if (d.indexOf("00591") === 0) d = d.slice(2);
  if (d.length === 11 && d.indexOf("591") === 0) d = d.slice(3);
  if (/^[67]\d{7}$/.test(d)) return "591" + d;
  return "";
}

// Número del cliente para crear el contacto: acepta solo celulares bolivianos válidos.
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
function fsReq_(url) {
  var r = UrlFetchApp.fetch(url, { muteHttpExceptions: true,
    headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken(), "x-goog-user-project": CFG.proyecto } });
  if (r.getResponseCode() >= 300) throw new Error("Firestore " + r.getResponseCode() + ": " + r.getContentText().slice(0, 300));
  return JSON.parse(r.getContentText() || "{}");
}
function fsListar_(coll) {
  var base = "https://firestore.googleapis.com/v1/projects/" + CFG.proyecto + "/databases/(default)/documents/" + coll;
  var out = [], tk = "";
  do {
    var r = fsReq_(base + "?pageSize=300" + (tk ? "&pageToken=" + encodeURIComponent(tk) : ""));
    (r.documents || []).forEach(function (x) { out.push(fsDec_(x.fields || {})); });
    tk = r.nextPageToken || "";
  } while (tk);
  return out;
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
