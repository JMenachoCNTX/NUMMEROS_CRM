/**********************************************************************
 * NUMMEROS by CONTAX — PASARELA DE PAGOS  ·  v1
 * --------------------------------------------------------------------
 * Va en el MISMO proyecto de Apps Script que PUENTE-RECIBOS.gs
 * (cuenta info@contaxbolivia.com). Es el "intermediario seguro" entre
 * la página pública de pagos (pagos.html) y Firebase:
 *   - busca los datos del cliente por NIT (sin abrir la base al público)
 *   - calcula el precio en el servidor (el cliente no puede cambiarlo)
 *   - entrega el QR del monto que corresponde
 *   - lee el comprobante con la IA (la clave nunca sale de aquí)
 *   - valida monto, cuenta destino, fecha y N° de operación no repetido
 *   - registra la recepción en Firebase, guarda el comprobante en Drive
 *     y envía la Orden de Recepción por correo
 *
 * Firebase se usa con el permiso de la cuenta dueña del script (no con
 * las reglas de la web), por eso funciona con el plan gratis (Spark).
 **********************************************************************/

var PAS = {
  proyecto: "crm-contax",
  carpetaDrive: "NUMMEROS Pasarela - Comprobantes",
  diasMaxComprobante: 3
};
var PAS_MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
var PAS_DEF = {
  activo: true,
  // Manual CONTAX: Básico 30 (sin movimiento) · Estándar 50 del 25 al 30 / 60 del 1 al 5 (repartidores, hasta 100 facturas)
  // · Premium 95 (101 a 200 facturas, o unipersonales que no son repartidores) · Facturación 20 · Balance otros rubros desde 780
  precios: { sinMov: 30, enFecha: 50, fueraFecha: 60, premium: 95, fact: 20, eeffOtros: 780 },
  diaDesde: 25, diaHasta: 31, diaCierre: 5,
  eeffGestion: String(new Date().getFullYear()),
  cupos: [{ precio: 250, capacidad: 40 }, { precio: 300, capacidad: 30 }, { precio: 380, capacidad: 30 }, { precio: 480, capacidad: 30 }, { precio: 780, capacidad: 500 }],
  destinoClaves: [],
  // Plan para quienes no son clientes (hacen su declaración solos, sin contador): precio fijo, sin cupos, hasta una fecha
  sinContador: { activo: true, nombre: "Balance Independiente", precio: 350, hasta: "2026-11-05T23:59:59-04:00", incluye: [] },
  campos: {},
  // Lanzamiento: antes de esta fecha la página de pagos muestra una cuenta regresiva
  lanzamiento: "2026-10-26T10:30:00-04:00",
  // Beneficios de cada plan (se muestran en la pasarela; se editan en el panel)
  beneficios: {
    basico: ["Declaración sin movimiento (IVA e IT) presentada a tiempo", "Consolidación de tu RCV antes del día 9", "Tus formularios en tu Portal de Clientes NUMMEROS"],
    estandar: ["Hasta 100 facturas de compras y ventas al mes", "Control de tu RCV y alertas de vencimiento", "Acceso a tu Portal de Clientes NUMMEROS con tus reportes", "Resumen mensual de tus compras y ventas", "Mes de tu cumpleaños sin cobro"],
    premium: ["De 101 a 200 facturas al mes", "Todo lo del Plan Estándar", "Atención prioritaria", "Revisión de tu NIT, matrícula de comercio y ROE"],
    fact: ["Facturación automática semanal (repartidores Yango)", "Tu factura lista antes del jueves", "Historial de tus facturas en tu Portal de Clientes NUMMEROS"]
  },
  // Premios: "fijo" = para todos los que pagan ese servicio/balance; "azar" = N ganadores entre los próximos M pagos
  premios: [
    { id: "p7", nombre: "10% de devolución", descripcion: "Te devolvemos el 10% de tu pago por QR.", servicio: "eeff", fase: 4, tipo: "azar", ganadores: 1, entre: 30 },
    { id: "p8", nombre: "Una declaración mensual gratis", descripcion: "Una de tus declaraciones mensuales sin costo.", servicio: "eeff", fase: 4, tipo: "azar", ganadores: 1, entre: 30 },
    { id: "p9", nombre: "20% de devolución", descripcion: "Te devolvemos el 20% de tu pago por QR.", servicio: "eeff", fase: 5, tipo: "azar", ganadores: 1, entre: 30 },
    { id: "p10", nombre: "Un año de declaraciones gratis", descripcion: "12 declaraciones mensuales sin costo.", servicio: "eeff", fase: 5, tipo: "azar", ganadores: 1, entre: 30 }
  ]
};
// Nombres y contenido por defecto de cada balance (fase). El admin los puede cambiar en el panel.
var BAL_INCLUYE = ["Balance General", "Estado de Resultados", "Balance de Comprobación de Sumas y Saldos", "Estado de Evolución y Cambios en el Patrimonio", "Estado de Flujo de Efectivo", "Cuadro de Activos Fijos", "Notas a los Estados Financieros", "Declaración Formulario 500 (IUE)", "Declaración Formulario 605 (Envío de EEFF al SIN)", "Envío de Estados Financieros en digital (PDF)", "Firma digital de los Estados Financieros (certificada por DigiCert)", "Descarga y visualización desde nuestro Portal de Clientes cuando lo necesites, sin costo, una vez culminados", "Notificación al momento en que culminemos tus estados financieros (si agregas nuestro Portal de Clientes como app de inicio, cuando lo lancemos)"];
var BAL_EXTRAS = [[], [], ["Libro Mayor"], ["Libro Mayor", "Libro Diario"], ["Libro Mayor", "Libro Diario", "Atención prioritaria", "Reunión virtual para explicarte tus resultados"]];
function balIncluyeDef_(i) { return (i === 0 ? ["Solo para NIT abiertos en octubre, noviembre o diciembre de 2026"] : []).concat(BAL_INCLUYE, BAL_EXTRAS[i] || []); }
var PAS_BAL_DEF = [
  { nombre: "Balance ¡Nuevos!", nitDesde: "2026-10-01", incluye: balIncluyeDef_(0) },
  { nombre: "Balance Esencial", incluye: balIncluyeDef_(1) },
  { nombre: "Balance Plus", incluye: balIncluyeDef_(2) },
  { nombre: "Balance Pro", incluye: balIncluyeDef_(3) },
  { nombre: "Balance Integral", incluye: balIncluyeDef_(4) }
];
// Si lo guardado es un texto antiguo (con "beneficios CONTAX", etc.) o la lista básica sin extras, se usa la lista vigente
function balIncluyeViejo_(l) {
  if (!l || !l.length) return true;
  if (l.some(function (x) { return /beneficios CONTAX|^Libro Diario y Libro Mayor$|Reunión para explicarte tu resultado|Atención prioritaria en la entrega|Los 7 estados financieros con firma/i.test(x); })) return true;
  var j = JSON.stringify(l); return j === JSON.stringify(BAL_INCLUYE) || j === JSON.stringify(["Solo para NIT abiertos en octubre, noviembre o diciembre de 2026"].concat(BAL_INCLUYE));
}
function pasBalInfo_(c, i) {
  var x = (c.cupos || [])[i] || {}, d = PAS_BAL_DEF[i] || {};
  var nom = /^\s*balance\s+total\s*$/i.test(x.nombre || "") ? "Balance Integral" : x.nombre;   // "Total" se confundía con la suma de todos
  return { nombre: nom || d.nombre || ("Balance " + (i + 1)), incluye: !balIncluyeViejo_(x.incluye) ? x.incluye : (d.incluye || []),
           nitDesde: x.nitDesde !== undefined ? x.nitDesde : (d.nitDesde || "") };
}
// Fecha (aaaa-mm-dd) desde los formatos de la Base de Datos
function pasFechaISO_(v) {
  var t = String(v || "").trim(), m;
  if ((m = t.match(/^(\d{4})-(\d{2})-(\d{2})/))) return m[1] + "-" + m[2] + "-" + m[3];
  if ((m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/))) return m[3] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[1]).slice(-2);
  return "";
}
// ¿Este cliente puede tomar este balance? (el ¡Nuevos! es solo para NIT abiertos desde cierta fecha)
function pasBalAplica_(info, cli) {
  if (!info.nitDesde) return true;
  if (!cli) return false;
  var f = pasFechaISO_(cli.fechaNit);
  return !f || f >= info.nitDesde;   // sin fecha de apertura registrada: se permite, y se verifica en la revisión
}

// ---------------- Términos y condiciones por servicio (resumen del Manual CONTAX) ----------------
// Se muestran antes del QR (el cliente debe aceptarlos) y se envían con el correo de la Orden de Recepción.
var PAS_TERMINOS_VERSION = "2026-11-30";
// Términos de balances que solo aplican a los balances por cupos (no al plan sin contador)
var PAS_TER_SOLO_CUPOS = /cupo|reservad|¡Nuevos!|premios al azar|balance habilitado|Portal de Clientes|Incluye lo detallado/i;
// Entrega para no clientes: el Portal de Clientes CONTAX es exclusivo para clientes
var PAS_SC_ENTREGA = "Entrega: si eres repartidor de Yango o MTG, en el Portal de Repartidores NUMMEROS; si eres repartidor de PedidosYa (o de otra actividad), te lo enviamos en PDF por WhatsApp una vez culminado.";
// Advertencia de balances (se muestra aparte, en rojo, y se acepta con su propia casilla; también va en el correo)
var PAS_ADVERTENCIA_EEFF = [
  "Tus estados financieros se elaboran con la información de tus compras y ventas registradas en el portal de Impuestos Nacionales. Nuestro sistema contable NUMMEROS los genera de forma automática.",
  "Si el resultado muestra utilidad, CONTAX no alterará los resultados ni hará ajustes que no estén de acuerdo a ley para que salga pérdida. Eso es un ilícito tributario (contravención o defraudación fiscal) y nuestra firma no lo hace.",
  "Una vez terminados tus estados financieros, presentaremos la declaración ante Impuestos Nacionales, tengas o no que pagar IUE (25% de la utilidad), aunque el monto sea alto.",
  "Si lo que buscas es que tu balance salga con pérdida teniendo utilidad, por favor no realices el pago y busca otro profesional."
];
var PAS_TERMINOS = {
  declaracion: [
    "Cada declaración cubre un mes. Si tienes varios meses pendientes puedes pagarlos juntos en un solo pago: cada mes se cobra con la tarifa de su plan y recibe su propia Orden de Recepción.",
    "Precio normal: pagando hasta el último día del mes que se declara (también puedes pagarlo por adelantado). Si pagas después de ese mes, se cobra la tarifa de recepción tardía.",
    "No hay hora ni fecha fija de entrega: presentamos tu declaración antes de su vencimiento, que depende del último dígito de tu NIT (del día 13 al 22).",
    "Las facturas manuales deben dejarse a tiempo en nuestro buzón (Av. Alemana, 7mo anillo). Las electrónicas las tomamos del portal de Impuestos Nacionales.",
    "Plan Estándar: hasta 100 facturas al mes. Plan Premium: de 101 a 200. Más de 200 facturas requiere el Plan Personalizado.",
    "Los impuestos que resulten (IVA e IT) los pagas tú directamente. Tus formularios y el QR de pago los encuentras en tu Portal de Clientes NUMMEROS (no se envían por WhatsApp).",
    "Las multas por meses atrasados o por entregar la documentación fuera de tiempo corren por tu cuenta.",
    "CONTAX no se responsabiliza por facturas que no sean válidas para tu actividad registrada."
  ],
  eeff: [
    "El servicio corresponde a los estados financieros de la gestión indicada (un año, o desde la apertura de tu NIT si lo abriste durante la gestión).",
    "Incluye lo detallado en el balance que elegiste: los 7 estados financieros, la declaración de los Formularios 500 (IUE) y 605 (envío de EEFF al SIN), el envío en digital (PDF) con firma digital y su descarga desde tu Portal de Clientes NUMMEROS. Según el balance, además Libro Mayor, Libro Diario, atención prioritaria y reunión virtual.",
    "El precio corresponde al balance habilitado al momento de tu pago. Cuando se llenan sus cupos, el precio pasa al siguiente balance.",
    "Al continuar al pago, tu cupo queda reservado por 30 minutos a ese precio. Si pagas dentro de ese tiempo, se respeta tu precio aunque subas el comprobante después.",
    "Balance ¡Nuevos!: es solo para NIT abiertos en octubre, noviembre o diciembre de 2026. Cada pago queda en revisión hasta que verifiquemos en Impuestos Nacionales la fecha de apertura de tu NIT; si no corresponde, se rechaza la solicitud y te devolvemos tu dinero.",
    "Los premios al azar se asignan automáticamente entre los pagos aprobados de cada balance. CONTAX se comunica con el ganador para la devolución o el beneficio.",
    "Debes entregarnos a tiempo toda la información y documentación que te solicitemos.",
    "El IUE que resulte a pagar lo pagas tú directamente.",
    "Tus estados financieros y formularios se entregan en tu Portal de Clientes NUMMEROS (no se envían por WhatsApp).",
    "Las multas por presentar fuera de plazo debido a documentación entregada tarde corren por tu cuenta."
  ],
  sinContador: [
    "El Balance Independiente es solo para personas que no son clientes activos de CONTAX (incluye a los clientes inactivos) y hacen sus declaraciones mensuales por su cuenta, sin contador.",
    "Precio fijo. Solo se puede pagar hasta la fecha límite indicada en la pasarela; después ya no está disponible.",
    "Damos prioridad a nuestros clientes. Tus estados financieros se entregan y presentan dentro del plazo que fije Impuestos Nacionales para la gestión, incluida la prórroga que habilita cada año para el Formulario 500 y el Formulario 605.",
    "Te garantizamos que no tendrás multa del Formulario 500 ni del Formulario 605 por la fecha de presentación.",
    "La garantía se mantiene siempre que nos entregues tu información y documentación en el plazo que te indiquemos. No cubre multas ni errores de tus declaraciones mensuales anteriores; si hay que corregir o rectificar meses anteriores, se cotiza aparte.",
    "Trabajamos con la información de tus compras y ventas registrada en el portal de Impuestos Nacionales. Para eso nos das tu usuario y contraseña de Impuestos Nacionales; cuando ingresemos te pediremos por WhatsApp el código de verificación, las veces que sea necesario.",
    "Si abriste tu NIT antes de 2026, debes enviarnos tus estados financieros de la gestión 2025: con esos saldos hacemos el asiento de reapertura de la gestión 2026.",
    "Si tienes facturas manuales, te pediremos una foto de cada una para registrarlas en la cuenta contable que corresponde.",
    "Incluye los 7 estados financieros, la declaración de los Formularios 500 (IUE) y 605 (envío de EEFF al SIN), y el envío en digital (PDF) con firma digital.",
    "Tus estados financieros no se entregan por el Portal de Clientes CONTAX, que es exclusivo para clientes. Si eres repartidor de Yango o MTG, te los entregamos en el Portal de Repartidores NUMMEROS; si eres repartidor de PedidosYa (o de otra actividad), te los enviamos en PDF por WhatsApp una vez culminados."
  ],
  facturacion: [
    "La suscripción cubre la emisión de tus facturas pendientes durante el mes pagado. No incluye la declaración mensual.",
    "Repartidores de Yango: emitimos tu factura semanal por el importe autorizado por la aplicación y la dejamos lista antes del jueves (la verificación cierra el jueves a las 18:00).",
    "Si la aplicación no autoriza tu pago de la semana (por ejemplo, por no cumplir el mínimo de horas), esa semana no se emite factura.",
    "Repartidores de PedidosYa: emitimos aproximadamente dos facturas al mes. Otros clientes: emitimos las facturas que nos solicites.",
    "Debes mantener al día tus datos y tu acceso a Impuestos Nacionales para poder emitir.",
    "Tus facturas emitidas las encuentras en tu Portal de Clientes NUMMEROS (no se envían por WhatsApp)."
  ]
};

// ---------------- Entrada (la llama doPost de PUENTE-RECIBOS.gs) ----------------
function pasarelaHandle(d) {
  try { return pasarelaHandle_(d); }
  catch (e) {
    console.error(e);
    var t = String(e && e.message || e);
    return { ok: false, error: /429|RESOURCE_EXHAUSTED|quota/i.test(t)
      ? "El sistema está con mucha demanda en este momento. Intenta de nuevo en unos minutos o escríbenos por WhatsApp."
      : "No pudimos procesar tu solicitud. Intenta de nuevo o escríbenos por WhatsApp." };
  }
}
function pasarelaHandle_(d) {
  var a = d.action;
  if (a === "pas_config") return pasConfigPublica();
  if (a === "pas_buscar") return pasBuscar(d.nit);
  if (a === "pas_externo") return pasRegistrarExterno(d);
  if (a === "pas_cotizar") { var r = pasCotizar(d); if (r.ok) { pasPonerQR_(r); } return r; }
  if ((a === "pas_reservar" || a === "pas_verificar") && d.servicio === "eeff") {
    var lz = Date.parse(pasCfg().lanzamiento || "");
    if (!isNaN(lz) && Date.now() < lz) return { ok: false, error: "La venta de balances todavía no abrió. Podrás pagar cuando termine la cuenta regresiva." };
  }
  if (a === "pas_reservar") { var rr = pasReservar(d); if (rr.ok) pasPonerQR_(rr); return rr; }
  if (a === "pas_verificar") return pasVerificar(d);
  if (a === "pas_confirmar") return pasConfirmar(d.token);
  if (a === "pas_cumple") return pasCumple(d);
  if (a === "pas_saldo") return pasSaldoPagar(d);
  if (a === "pas_prospecto") return pasProspecto(d);
  if (String(a || "").indexOf("portal_") === 0) return portalHandle_(d);
  if (String(a || "").indexOf("sis_") === 0) return sistemaHandle_(d);
  return { ok: false, error: "accion_desconocida" };
}

// ---------------- Configuración ----------------
function pasCfgApp() {
  var c = pasCache_("cfgapp");
  if (c) return c;
  var app = fsGet_("config/app") || {};
  pasCachePut_("cfgapp", app, 120);
  return app;
}
function pasCfg() {
  var app = pasCfgApp();
  var p = app.pasarela || {};
  var c = JSON.parse(JSON.stringify(PAS_DEF));
  for (var k in p) c[k] = p[k];
  c.precios = Object.assign({}, PAS_DEF.precios, p.precios || {});
  return c;
}
// Plan sin contador: vigente si está activo y no pasó su fecha límite
function pasSinCont_(c) {
  var s = Object.assign({}, PAS_DEF.sinContador, c.sinContador || {});
  var t = Date.parse(s.hasta || ""), inc = (s.incluye && s.incluye.length) ? s.incluye : BAL_INCLUYE.filter(function (x) { return !/Portal de Clientes/i.test(x); }).concat([PAS_SC_ENTREGA]);
  var nomS = !s.nombre || /^\s*balance\s+sin\s+contador\s*$/i.test(s.nombre) ? "Balance Independiente" : s.nombre;
  return { activo: s.activo !== false, vigente: s.activo !== false && Number(s.precio) > 0 && (isNaN(t) || Date.now() <= t), nombre: nomS,
           precio: Number(s.precio) || 0, hasta: s.hasta || "", incluye: inc };
}
// Datos que dejó el no cliente al registrarse en la pasarela (6 horas)
function pasExterno_(nit) { var e = pasCache_("ext_" + nit); return e && e.externo ? e : null; }
// Clientes inactivos: para balances van con el plan sin contador mientras esté vigente
function pasInactivo_(cli) { var g = cli ? pasGrupoEstado_(cli.estado) : ""; return g === "inactivo" || g === "susc_inact"; }
function pasCliOExt_(nit) { return pasClienteCache_(nit) || pasExterno_(nit); }
function pasRegistrarExterno(d) {
  var c = pasCfg(), sc = pasSinCont_(c), nit = String(d.nit || "").replace(/\D/g, "");
  if (!sc.vigente) return { ok: false, error: "El " + sc.nombre + " ya no está disponible. Escríbenos por WhatsApp." };
  if (nit.length < 5) return { ok: false, error: "Escribe un NIT válido." };
  var yaCli = pasClienteCache_(nit);
  if (yaCli && !pasInactivo_(yaCli)) return { ok: false, error: "Tu NIT ya está registrado en CONTAX como cliente activo. Vuelve a escribirlo para pagar como cliente." };
  var nombre = String(d.nombre || "").trim().replace(/\s+/g, " ").slice(0, 120), ci = String(d.ci || "").trim().slice(0, 20);
  var cel = String(d.celular || "").replace(/[^\d+]/g, "").slice(0, 15), correo = String(d.correo || "").trim().toLowerCase().slice(0, 120);
  if (nombre.length < 5) return { ok: false, error: "Escribe tu nombre completo o razón social." };
  if (ci.replace(/\D/g, "").length < 5) return { ok: false, error: "Escribe tu número de C.I." };
  if (cel.replace(/\D/g, "").length < 8) return { ok: false, error: "Escribe tu número de celular." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) return { ok: false, error: "Escribe un correo válido: ahí te enviamos tu Orden de Recepción." };
  if (d.sinContador !== true) return { ok: false, error: "Confirma que haces tus declaraciones por tu cuenta, sin contador." };
  // Documentos y acceso a Impuestos Nacionales
  var esArch = function (x) { return /^data:(image\/[a-z+.-]+|application\/pdf);base64,/.test(String(x || "")); };
  if (!esArch(d.nitImg)) return { ok: false, error: "Sube una foto de tu NIT (certificado de inscripción)." };
  if (d.aperturaAntes !== true && d.aperturaAntes !== false) return { ok: false, error: "Indica si abriste tu NIT en 2026 o antes." };
  if (d.aperturaAntes === true && !esArch(d.eeffAnt) && d.eeffAntDespues !== true) return { ok: false, error: "Sube tus estados financieros de la gestión anterior (2025)." };
  if (d.facturasManuales !== true && d.facturasManuales !== false) return { ok: false, error: "Indica si tienes facturas manuales." };
  var sinUsu = String(d.sinUsuario || "").trim().slice(0, 120), sinClave = String(d.sinClave || "").slice(0, 120);
  if (sinUsu.length < 4) return { ok: false, error: "Escribe tu usuario (correo) de Impuestos Nacionales." };
  if (!sinClave) return { ok: false, error: "Escribe tu contraseña de Impuestos Nacionales." };
  if (String(d.nitImg).length + String(d.eeffAnt || "").length > 9000000) return { ok: false, error: "Los archivos son muy pesados. Sube fotos o un PDF más livianos." };
  var ext = { externo: true, docId: "", campoEstado: "", nombre: nombre.toUpperCase(), codigoId: "", celular: cel, correo: correo, tipo: "", brinda: "", actP: "",
              fechaNit: "", estMat: "", estado: "EXTERNO", ci: ci, costo: "", nitBuscado: nit };
  if (yaCli) { ext.codigoId = yaCli.codigoId || ""; ext.exCliente = true; }
  pasCachePut_("ext_" + nit, ext, 21600);
  try {
    var ahoraIso = new Date().toISOString(), previo = fsGet_("noclientes/" + nit);
    var urlNit = "", urlEeff = "";
    try { urlNit = pasGuardarNoCli_(nit, ext.nombre, d.nitImg, "NIT_" + nit); } catch (e) { console.error(e); }
    if (d.aperturaAntes === true && esArch(d.eeffAnt)) { try { urlEeff = pasGuardarNoCli_(nit, ext.nombre, d.eeffAnt, "EEFF_gestion_anterior_" + nit); } catch (e) { console.error(e); } }
    var dat = { nit: nit, ci: ci, nombre: ext.nombre, celular: cel, correo: correo, sinContador: true, plan: sc.nombre, precio: sc.precio, origen: "pasarela",
                nitFotoUrl: urlNit, aperturaAntes2026: d.aperturaAntes === true, eeffAnteriorUrl: urlEeff, eeffAnteriorPendiente: d.aperturaAntes === true && !urlEeff,
                facturasManuales: d.facturasManuales === true, sinUsuario: sinUsu, sinClave: sinClave, clienteInactivo: !!yaCli, codigoId: yaCli ? (yaCli.codigoId || "") : "",
                actualizadoISO: ahoraIso, _upd: Date.now() };
    if (!previo) { dat.registradoISO = ahoraIso; dat.estado = "registrado"; }
    fsUpsert_("noclientes/" + nit, dat);
  } catch (e) { console.error(e); }
  return { ok: true, cliente: { nombre: ext.nombre, nit: nit, id: "", celular: pasOcultar_(cel, "cel"), correo: pasOcultar_(correo, "mail"), brinda: "", tieneCorreo: true,
           repartidor: false, externo: true, inactivo: !!yaCli, aperturaNit: "", diaVence: 13 + Number(nit.slice(-1)) } };
}
function pasConfigPublica() {
  var c = pasCfg();
  if (!c.activo) return { ok: false, error: "La pasarela está pausada. Escríbenos por WhatsApp." };
  var hoy = pasHoy_();
  return {
    ok: true,
    empresa: "CONTAX - Contabilidad e Impuestos",
    precios: c.precios, diaDesde: c.diaDesde, diaHasta: c.diaHasta, diaCierre: c.diaCierre,
    ventana: pasVentana_(c, hoy),
    periodoDeclDefault: pasPeriodoDeclDefault_(c, hoy),
    periodosDecl: pasPeriodosDecl_(c, hoy),
    eeff: pasCupoActual_(c),
    ufv: pasUfv_(), multasEeff: { f500: 50, f605: 100 },
    periodoFact: { anio: hoy.anio, mes: hoy.mes, texto: PAS_MESES[hoy.mes - 1] + " " + hoy.anio },
    multiMax: PAS_MULTI_MAX,
    terminos: PAS_TERMINOS, terminosVersion: PAS_TERMINOS_VERSION, advertenciaEeff: PAS_ADVERTENCIA_EEFF,
    beneficios: Object.assign({}, PAS_DEF.beneficios, c.beneficios || {}), lanzamiento: c.lanzamiento || "", sinContador: pasSinCont_(c),
    cumple: { activo: pasCumpleActivo_(c), mes: hoy.mes, mesTexto: PAS_MESES[hoy.mes - 1], mesAntTexto: PAS_MESES[(hoy.mes + 10) % 12], minPagos: PAS_CUMPLE_MIN_PAGOS },
    referidos: { pct: REF_PCT }, cashback: CASH_PCT,
    premios: (c.premios || []).filter(function (p) { return p.activo !== false; }).map(function (p) { return { nombre: p.nombre, descripcion: p.descripcion, servicio: p.servicio, fase: p.fase || 0, plan: p.plan || "", tipo: p.tipo }; })
  };
}

// ---------------- Buscar cliente por NIT ----------------
function pasBuscar(nitRaw) {
  var nit = String(nitRaw || "").replace(/\D/g, "");
  if (nit.length < 5) return { ok: false, error: "Escribe un NIT válido." };
  var cli = pasClienteCache_(nit);
  if (cli && !pasPermitido_(cli)) return { ok: false, error: "No podemos procesar tu pago en línea. Escríbenos por WhatsApp para ayudarte." };
  if (!cli) { var scB = pasSinCont_(pasCfg()); return { ok: false, noCliente: true, sinContador: scB.vigente, error: "No encontramos ese NIT. Revisa el número o escríbenos por WhatsApp para registrarte." }; }
  var recsB = null; try { recsB = portalRecepciones_(nit); } catch (e) { console.error(e); }
  var histB = null; if (recsB) { try { histB = pasHistorial_(nit, recsB); pasCachePut_("hist_" + nit, histB, 300); } catch (e) { console.error(e); } }
  return {
    ok: true,
    cliente: {
      nombre: cli.nombre, nit: nit, id: cli.codigoId,
      celular: pasOcultar_(cli.celular, "cel"), correo: pasOcultar_(cli.correo, "mail"),
      brinda: cli.brinda, tieneCorreo: !!cli.correo, repartidor: pasEsRepartidor_(cli), aperturaNit: pasFechaISO_(cli.fechaNit), inactivo: pasInactivo_(cli),
      diaVence: 13 + Number(nit.slice(-1)),
      antig: (function () { try { return pasAntiguedad_(nit, recsB || undefined); } catch (e) { return null; } })(),
      historial: histB,
      billetera: (function () { try { return refResumen_(nit, cli, false); } catch (e) { console.error(e); return null; } })(),
      refPendiente: (function () { try { var r = fsGet_("referidos/" + nit); return r && r.estado === "registrado" ? { codigo: r.codigo, nombreRef: r.nombreRef } : null; } catch (e) { return null; } })()
    }
  };
}
// Nombres de columnas de la Base de Datos: vienen como "2. NIT", "20. Estado Usuario", etc.
// Se traduce cada encabezado a una clave interna (misma lógica que el panel).
function pasClave_(h) {
  var raw = String(h || "").trim().replace(/^\s*\d+\s*[.\-)]\s*/, "");
  var n = raw.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
  if (n.indexOf("estado") >= 0 && n.indexOf("usuario") >= 0) return "estado";
  if (n.indexOf("matricula") >= 0) return "estMat";
  if (n.indexOf("apertura") >= 0 && n.indexOf("nit") >= 0) return "fechaNit";
  if (n.indexOf("correo") >= 0 && n.indexOf("seprec") >= 0) return "";
  if (n.indexOf("correo") >= 0) return "correo";
  if (n.indexOf("tipo") >= 0 && n.indexOf("contribuy") >= 0) return "tipo";
  if (n.indexOf("brinda") >= 0) return "brinda";
  if (n.indexOf("actividad principal") >= 0) return "actP";
  if (n.indexOf("celular") >= 0 || n.indexOf("telefono") >= 0) return "celular";
  if (n.indexOf("codigo") >= 0) return "codigoId";
  if (n.indexOf("razon") >= 0) return "razon";
  if (n === "nombre") return "nombre";
  if (n === "nit") return "nit";
  if (n.replace(/[^a-z]/g, "") === "ci" || n.indexOf("carnet") >= 0 || n.indexOf("cedula") >= 0) return "ci";
  if (n.indexOf("costo") >= 0) return "costo";
  if (n.indexOf("suscriptor") >= 0) return "suscriptor";
  if (n.indexOf("nacimiento") >= 0) return "nacimiento";
  return "";
}
// Tipo de suscriptor: el guardado en la BD, o según el costo mensual (20 = facturación; 30 o más = declaración)
var SUSC_DECL = "SUSCRIPTOR DE DECLARACIÓN", SUSC_FACT = "SUSCRIPTOR DE FACTURACIÓN", SUSC_CAMPO = "22. Tipo de Suscriptor", NAC_CAMPO = "23. Fecha de Nacimiento";
function pasSuscDe_(guardado, costo) {
  var g = String(guardado || "").toUpperCase();
  if (/FACTURAC/.test(g)) return SUSC_FACT;
  if (/DECLARAC/.test(g)) return SUSC_DECL;
  var c = Number(String(costo || "").replace(",", ".").replace(/[^\d.]/g, "")) || 0;
  return c === 20 ? SUSC_FACT : c >= 30 ? SUSC_DECL : "";
}
// Al aprobarse un pago: declaración (30, 50, 60, 95…) → suscriptor de declaración; facturación (20) → de facturación
function pasSuscActualizar_(cli, cot) {
  var nuevo = cot.tipo === "declaracion" ? SUSC_DECL : cot.tipo === "facturacion" ? SUSC_FACT : "";
  if (!nuevo || !cli || !cli.docId || cli.suscGuardado === nuevo) return;
  var campo = cli.campoSusc || SUSC_CAMPO, f = {}; f[campo] = { stringValue: nuevo }; f._upd = { integerValue: String(Date.now()) };
  fsReq_(fsBase_() + "/bdclientes/" + cli.docId + "?updateMask.fieldPaths=" + encodeURIComponent(fsCampo_(campo)) + "&updateMask.fieldPaths=_upd", "patch", { fields: f });
  if (cli.suscGuardado || cli.suscriptor) try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "cambio_suscriptor", nombre: cli.nombre, estadoAnterior: cli.suscriptor || "", estadoNuevo: nuevo,
    porUid: "pasarela", porNombre: "Pasarela de pagos", detalle: "Pagó " + (cot.resumen || cot.servicio || "") }); } catch (e) {}
  CacheService.getScriptCache().remove("cli_" + String(cli.nitBuscado || ""));
}
function pasCamposBD_() {
  var app = pasCfgApp(), campos = {};
  (app.bdHeader || []).forEach(function (h) { var k = pasClave_(h); if (k && !campos[k]) campos[k] = h; });
  var guardados = (app.pasarela && app.pasarela.campos) || {};
  for (var k in guardados) if (!campos[k]) campos[k] = guardados[k];
  var def = { nit: "2. NIT", nombre: "NOMBRE", razon: "3. Nombre o Razón Social", codigoId: "1. Codigo de ID", celular: "Celular", correo: "5. Correo Electrónico",
              tipo: "6. Tipo de Contribuyente", brinda: "9. Brinda Servicios A", actP: "7. Actividad Principal", fechaNit: "10. Fecha Apertura NIT",
              estMat: "14. Estado de La Matricula SEPREC", estado: "20. Estado Usuario" };
  for (var d in def) if (!campos[d]) campos[d] = def[d];
  return campos;
}
function pasClientePorNit_(nit) {
  var campos = pasCamposBD_();
  var docs = [];
  [campos.nit, "2. NIT", "NIT"].filter(function (x, i, a) { return x && a.indexOf(x) === i; }).some(function (h) {
    docs = fsQuery_("bdclientes", [[h, "EQUAL", nit]], 2);
    if (!docs.length && /^\d+$/.test(nit)) docs = fsQuery_("bdclientes", [[h, "EQUAL", Number(nit)]], 2);
    if (docs.length) { campos.nit = h; return true; }
    return false;
  });
  if (!docs.length) return null;
  // Si hay varios con el mismo NIT, se prefiere el que no está de baja
  var elegido = docs.filter(function (d) { return !/inactiv|negra|solicitad|baja/i.test(String(d.data[campos.estado] || "")); })[0] || docs[0];
  var r = elegido.data;
  var v = function (k) { var h = campos[k]; var x = h ? r[h] : ""; x = x == null ? "" : String(x).trim(); return /^(sn|s\/n|-|n\/a)$/i.test(x) ? "" : x; };
  return {
    docId: elegido.id, campoEstado: campos.estado,
    nombre: v("nombre") || v("razon"),
    codigoId: v("codigoId"), celular: v("celular"), correo: /@/.test(v("correo")) ? v("correo") : "",
    tipo: v("tipo"), brinda: v("brinda"), actP: v("actP"), fechaNit: v("fechaNit"), estMat: v("estMat"), estado: v("estado"),
    ci: v("ci"), costo: v("costo"), nacimiento: v("nacimiento"), campoNac: campos.nacimiento || NAC_CAMPO,
    campoSusc: campos.suscriptor || SUSC_CAMPO, suscGuardado: v("suscriptor"), suscriptor: pasSuscDe_(v("suscriptor"), v("costo"))
  };
}
// Estado del cliente: quiénes pueden pagar por la pasarela
function pasGrupoEstado_(estado) {
  var u = String(estado || "").toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
  if (u === "ACTIVO") return "activo";
  if (u.indexOf("LISTA NEGRA") >= 0) return "lista_negra";
  if (u.indexOf("SOLICITAD") >= 0) return "nit_baja";
  if (u.indexOf("SUSCRIP") >= 0 && u.indexOf("INACTIV") >= 0) return "susc_inact";
  if (u.indexOf("SUSCRIP") >= 0 || u.indexOf("FACTURACION") >= 0) return "facturacion";
  if (u.indexOf("INACTIV") >= 0) return "inactivo";
  return u ? "otro" : "activo";
}
function pasPermitido_(cli) { var g = pasGrupoEstado_(cli.estado); return g !== "lista_negra" && g !== "nit_baja"; }
// Repartidores de cualquier flota de delivery tienen tarifa preferencial (Manual CONTAX)
function pasEsRepartidor_(cli) {
  return /YANGO|PEDIDOS|TADA|DELIVERY|MTG|MILTHAGOR|PARTNER|REPARTID|FLOTA|UBER|INDRIVE/i.test(String((cli && (cli.brinda + " " + cli.actP)) || ""));
}
function pasClienteCache_(nit) {
  var k = "cli_" + nit, c = pasCache_(k);
  if (c) return c;
  var cli = pasClientePorNit_(nit);
  if (cli) { cli.nitBuscado = nit; pasCachePut_(k, cli, 600); }
  return cli;
}
function pasOcultar_(v, tipo) {
  v = String(v || "");
  if (!v) return "";
  if (tipo === "mail") { var p = v.split("@"); return p[0].charAt(0) + "•••••@" + (p[1] || ""); }
  var d = v.replace(/\D/g, ""); return d.slice(0, 4) + " ••••";
}

// ---------------- Precio (siempre calculado aquí) ----------------
function pasHoy_() {
  var tz = "America/La_Paz", n = new Date();
  return { anio: Number(Utilities.formatDate(n, tz, "yyyy")), mes: Number(Utilities.formatDate(n, tz, "M")), dia: Number(Utilities.formatDate(n, tz, "d")),
           fecha: Utilities.formatDate(n, tz, "dd/MM/yyyy"), hora: Utilities.formatDate(n, tz, "H:mm:ss"), iso: Utilities.formatDate(n, tz, "yyyy-MM-dd") };
}
// Mes que toca declarar: del 6 a fin de mes es el mes actual (se presenta el mes siguiente);
// del 1 al 5 es el mes anterior (recepción tardía).
function pasPeriodoDeclDefault_(c, hoy) {
  var a = hoy.anio, m = hoy.mes;
  if (hoy.dia <= Number(c.diaCierre || 5)) { m -= 1; if (m < 1) { m = 12; a -= 1; } }
  return { anio: a, mes: m, texto: PAS_MESES[m - 1] + " " + a };
}
// Precio en fecha si se paga hasta el último día del mes que se declara (incluye pagar por adelantado);
// después de ese mes es recepción tardía.
function pasDeclEnFecha_(anio, mes, hoy) { return (hoy.anio * 12 + hoy.mes) <= (Number(anio) * 12 + Number(mes)); }
function pasPeriodoInfo_(anio, mes, hoy) {
  var sig = mes === 12 ? 1 : mes + 1;
  var enF = pasDeclEnFecha_(anio, mes, hoy), adel = enF && hoy.anio === Number(anio) && hoy.mes === Number(mes) && hoy.dia < 25;
  return { anio: anio, mes: mes, texto: PAS_MESES[mes - 1] + " " + anio, enFecha: enF, adelantado: adel,
           seDeclara: PAS_MESES[sig - 1], estado: adel ? "adelantado" : (enF ? "en fecha" : "atrasado") };
}
// Estado de la recepción (solo informativo: ya no bloquea el pago)
function pasVentana_(c, hoy) {
  if (hoy.dia >= Number(c.diaDesde)) return { abierta: true, tipo: "enFecha" };
  if (hoy.dia <= Number(c.diaCierre)) return { abierta: true, tipo: "tardia" };
  return { abierta: true, tipo: "adelantado", abreDia: Number(c.diaDesde), abreMes: PAS_MESES[hoy.mes - 1] };
}
// El mes actual (aunque sea por adelantado) y los 12 meses anteriores
function pasPeriodosDecl_(c, hoy) {
  var out = [], a = hoy.anio, m = hoy.mes;
  for (var i = 0; i < 13; i++) { out.push(pasPeriodoInfo_(a, m, hoy)); m -= 1; if (m < 1) { m = 12; a -= 1; } }
  return out;
}
// ---------------- UFV del día (Banco Central de Bolivia) ----------------
// Se lee de la portada del BCB y se guarda 6 horas; si el BCB no responde se usa el último valor conocido.
function pasUfv_() {
  // Se consulta al BCB una sola vez por día (la primera visita del día); el resto del día se usa ese valor.
  var props = PropertiesService.getScriptProperties(), hoy = pasHoy_().iso;
  var u = null; try { u = JSON.parse(props.getProperty("ufv_ultimo") || "null"); } catch (e) {}
  if (u && u.dia === hoy) return u;
  try {
    var html = UrlFetchApp.fetch("https://www.bcb.gob.bo/", { muteHttpExceptions: true, followRedirects: true }).getContentText();
    var mm = html.match(/Bs\/UFV<\/div>[\s\S]{0,300}?bcb-quote-value">\s*([\d.,]+)/) || html.match(/UFV[\s\S]{0,400}?(\d,\d{5})/);
    if (mm) {
      var v = Number(mm[1].replace(/\./g, "").replace(",", "."));
      if (v > 1 && v < 20) { var r = { valor: v, fecha: pasHoy_().fecha, fuente: "BCB", dia: hoy }; props.setProperty("ufv_ultimo", JSON.stringify(r)); return r; }
    }
  } catch (e) {}
  if (u) { u.fuente = "último valor conocido"; return u; }
  return { valor: 3.36231, fecha: "23/10/2026", fuente: "referencial" };
}
// ---------------- Fases de balance con reserva de cupo ----------------
// Al pasar al QR, el cupo queda RESERVADO 30 minutos a ese precio (nadie más puede tomarlo).
// Si el cliente pagó dentro de esos 30 minutos, se respeta su precio aunque suba el comprobante
// más tarde (por internet, por la IA, etc.): la reserva se guarda 48 horas para eso.
var PAS_RES_MIN = 30, PAS_RES_GRACIA_H = 48;
function pasReservas_(gestion) {
  var props = PropertiesService.getScriptProperties(), all = props.getProperties(), ahora = Date.now(), out = {};
  Object.keys(all).forEach(function (k) {
    if (k.indexOf("res_") !== 0) return;
    var r; try { r = JSON.parse(all[k]); } catch (e) { props.deleteProperty(k); return; }
    if (ahora - r.creado > PAS_RES_GRACIA_H * 3600000) { props.deleteProperty(k); return; }   // limpieza
    if (!gestion || String(r.gestion) === String(gestion)) out[k.slice(4)] = r;
  });
  return out;
}
// Cada balance cuenta en la fase que tiene su mismo precio (config/eeffConteo_<gestión>, que mantienen
// el panel y la pasarela). Se habilita la primera fase con cupos libres: si el admin agrega cupos a una
// fase agotada, esa fase se vuelve a abrir.
function pasConteoEeff_(g) {
  var d = fsGet_("config/eeffConteo_" + g);
  return d && d.porPrecio ? d.porPrecio : null;
}
function pasCupoActual_(c, excluirNit, cli, faseQuiere) {
  var g = String(c.eeffGestion || PAS_DEF.eeffGestion);
  var res = pasReservas_(g), ahora = Date.now(), resPorFase = {}, reservados = 0;
  Object.keys(res).forEach(function (n) { if (n !== excluirNit && res[n].exp > ahora) { reservados++; resPorFase[res[n].precio] = (resPorFase[res[n].precio] || 0) + 1; } });
  var porPrecio = pasConteoEeff_(g), cupos;
  if (porPrecio) {
    cupos = (c.cupos || []).map(function (x, i) {
      var cap = Number(x.capacidad) || 0, pr = Number(x.precio) || 0;
      var ocup = Math.min(cap, (Number(porPrecio[String(Math.round(pr))]) || 0) + (resPorFase[pr] || 0));
      var inf = pasBalInfo_(c, i);
      return { n: i + 1, precio: pr, capacidad: cap, ocupados: ocup, libres: cap - ocup, reservados: resPorFase[pr] || 0, nombre: inf.nombre, incluye: inf.incluye, nitDesde: inf.nitDesde };
    });
  } else {
    // Respaldo (si todavía no existe el conteo): se reparten en orden
    var tomados = fsCount_("recepciones", [["tipo", "EQUAL", "eeff"], ["periodoAnio", "EQUAL", g]]) + reservados, acum = 0;
    cupos = (c.cupos || []).map(function (x, i) {
      var cap = Number(x.capacidad) || 0, desde = acum; acum += cap;
      var ocup = Math.max(0, Math.min(cap, tomados - desde));
      var inf = pasBalInfo_(c, i);
      return { n: i + 1, precio: Number(x.precio) || 0, capacidad: cap, ocupados: ocup, libres: cap - ocup, nombre: inf.nombre, incluye: inf.incluye, nitDesde: inf.nitDesde };
    });
  }
  // Opciones que puede elegir el cliente: el ¡Nuevos! (si le corresponde) y el primer balance general con cupos
  var opciones = [], general = false;
  for (var i = 0; i < cupos.length; i++) {
    if (cupos[i].libres <= 0) continue;
    if (cupos[i].nitDesde) { if (cli !== undefined && pasBalAplica_(cupos[i], cli)) opciones.push(cupos[i]); continue; }   // sin cliente, no se ofrece el ¡Nuevos!
    if (!general) { opciones.push(cupos[i]); general = true; }
  }
  var actual = opciones[0] || null;
  if (faseQuiere) opciones.forEach(function (o) { if (o.n === Number(faseQuiere)) actual = o; });
  return { gestion: g, cupos: cupos, actual: actual, opciones: opciones.map(function (o) { return o.n; }), agotado: !actual, reservados: reservados, reservaMin: PAS_RES_MIN };
}
// Suma 1 balance vendido en el conteo de su precio (al aprobar un pago de la pasarela)
function pasContarEeff_(g, precio) {
  if (!fsGet_("config/eeffConteo_" + g)) return;   // el conteo lo crea el panel con el total correcto
  var doc = "projects/" + PAS.proyecto + "/databases/(default)/documents/config/eeffConteo_" + g;
  var campo = "porPrecio.`" + String(Math.round(Number(precio))) + "`";
  fsReq_(fsBase_() + ":commit", "post", { writes: [{ transform: { document: doc, fieldTransforms: [
    { fieldPath: campo, increment: { integerValue: "1" } }, { fieldPath: "total", increment: { integerValue: "1" } } ] } }] });
}
// Reserva (o recupera) el cupo del cliente. Con candado: dos personas no pueden tomar el último cupo a la vez.
function pasReservar(d) {
  var nit = String(d.nit || "").replace(/\D/g, "");
  var cli = pasCliOExt_(nit);
  if (!cli || !pasPermitido_(cli)) return { ok: false, error: "No podemos procesar tu pago en línea. Escríbenos por WhatsApp." };
  if (d.servicio !== "eeff" || cli.externo || !pasEsRepartidor_(cli) || (pasInactivo_(cli) && pasSinCont_(pasCfg()).vigente)) { var q = pasCotizar(d); return q; }
  var c = pasCfg(), g = String(c.eeffGestion || PAS_DEF.eeffGestion), props = PropertiesService.getScriptProperties();
  var lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    var ahora = Date.now(), r = pasReservas_(g)[nit];
    if (!(r && r.exp > ahora) || (d.fase && Number(d.fase) !== Number(r.fase))) {
      var e = pasCupoActual_(c, nit, cli, d.fase);
      if (e.agotado) return { ok: false, error: "Se agotaron los cupos de balance de la gestión " + g + ". Escríbenos por WhatsApp." };
      if (d.fase && e.actual.n !== Number(d.fase)) return { ok: false, error: "Ese balance ya no está disponible para ti. Vuelve a elegir tu balance." };
      r = { gestion: g, fase: e.actual.n, precio: e.actual.precio, nombre: e.actual.nombre, creado: ahora, exp: ahora + PAS_RES_MIN * 60000, cliente: cli.nombre || "", nit: nit };
      props.setProperty("res_" + nit, JSON.stringify(r));
    }
    var cot = pasCotEeff_(g, r.precio, r.fase, r.nombre);
    cot.reserva = { fase: r.fase, nombre: r.nombre || "", precio: r.precio, exp: r.exp, quedanSeg: Math.max(0, Math.round((r.exp - ahora) / 1000)) };
    return pasAplicarExtras_(cot, d);
  } finally { lock.releaseLock(); }
}
function pasCotEeff_(g, precio, fase, nombre) {
  if (!nombre) { try { nombre = pasBalInfo_(pasCfg(), Number(fase) - 1).nombre; } catch (e) { nombre = "Fase " + fase; } }
  return { ok: true, monto: precio, servicio: "BALANCE", detalle: "BALANCE GENERAL", tipo: "eeff", cupo: fase, balance: nombre,
           periodo: { tipo: "gestion", mes: "", anio: g, texto: "Gestión " + g }, resumen: "Estados financieros gestión " + g + " · " + nombre };
}
function pasCotizar(d) { return pasAplicarExtras_(pasCotizarBase_(d), d); }
function pasCotizarBase_(d) {
  var c = pasCfg(), hoy = pasHoy_(), s = d.servicio;
  if (s === "decl") {
    var def = pasPeriodoDeclDefault_(c, hoy);
    var anio = Number(d.anio) || def.anio, mes = Number(d.mes) || def.mes;
    // El mes siguiente (por adelantado) solo si el cliente ya tiene recepcionado el mes en curso (está al día)
    if (anio * 12 + mes > hoy.anio * 12 + hoy.mes) {
      var hoyK = hoy.anio + "-" + ("0" + hoy.mes).slice(-2), nitA = String(d.nit || "").replace(/\D/g, "");
      var alDia = nitA && anio * 12 + mes === hoy.anio * 12 + hoy.mes + 1 && (pasHistorialCache_(nitA).declaracion || []).indexOf(hoyK) >= 0;
      if (!alDia) return { ok: false, error: "Ese mes todavía no se puede declarar." };
    }
    var texto = PAS_MESES[mes - 1] + " " + anio;
    var cli = d.nit ? pasClienteCache_(String(d.nit).replace(/\D/g, "")) : null;
    var repartidor = cli ? pasEsRepartidor_(cli) : true;
    var tiposFact = { elec: "Facturas ELECTRÓNICAS", man: "Facturas MANUALES", mix: "Facturas MIXTAS (Electrónicas y Manuales)" };
    var plan = d.plan || (d.opcion === "sin" ? "basico" : "estandar");
    var tf = d.tipoFact || (d.opcion !== "sin" ? d.opcion : "");
    var monto, det, planTxt, enFecha = pasDeclEnFecha_(anio, mes, hoy);
    if (plan === "basico") { det = "DDJJ - Sin Movimiento"; planTxt = "Plan Básico"; }
    else {
      if (!tiposFact[tf]) return { ok: false, error: "Elige qué facturas tuviste." };
      if (plan === "estandar" && !repartidor) plan = "premium"; // las unipersonales que no son repartidores pagan Premium
      if (plan === "estandar") planTxt = "Plan Estándar";
      else if (plan === "premium") planTxt = "Plan Premium";
      else return { ok: false, error: "Elige un plan." };
      det = "DDJJ - " + tiposFact[tf];
    }
    // Precio de un mes: el Estándar cuesta distinto si se paga hasta el último día del mes que se declara o después
    var precioMes = function (en) { return plan === "basico" ? Number(c.precios.sinMov) : plan === "premium" ? Number(c.precios.premium) : (en ? Number(c.precios.enFecha) : Number(c.precios.fueraFecha)); };
    monto = precioMes(enFecha);
    var resPlan = planTxt + (plan === "basico" ? " (sin movimiento)" : " · " + det.replace("DDJJ - ", ""));
    // Varios meses en un solo pago (meses pendientes): una recepción por cada mes al confirmar
    var mesesIn = Array.isArray(d.meses) ? d.meses.map(String).filter(function (k) { return /^\d{4}-\d{2}$/.test(k); }) : [];
    mesesIn = mesesIn.filter(function (k, i) { return mesesIn.indexOf(k) === i; }).sort();
    if (mesesIn.length >= 2) {
      if (mesesIn.length > PAS_MULTI_MAX) return { ok: false, error: "Puedes pagar hasta " + PAS_MULTI_MAX + " meses juntos. Escríbenos por WhatsApp y vemos tu caso." };
      var nitM = String(d.nit || "").replace(/\D/g, ""), yaM = nitM ? (pasHistorialCache_(nitM).declaracion || []) : [], lista = [];
      for (var iM = 0; iM < mesesIn.length; iM++) {
        var aM = Number(mesesIn[iM].slice(0, 4)), mM = Number(mesesIn[iM].slice(5, 7)), idx = aM * 12 + mM, hoyIdx = hoy.anio * 12 + hoy.mes;
        if (mM < 1 || mM > 12 || idx > hoyIdx) return { ok: false, error: "Uno de los meses todavía no se puede declarar." };
        if (idx < hoyIdx - 24) return { ok: false, error: "Ese mes es muy antiguo para pagarlo aquí. Escríbenos por WhatsApp." };
        var tM = PAS_MESES[mM - 1] + " " + aM;
        if (yaM.indexOf(mesesIn[iM]) >= 0) return { ok: false, error: "Ya tenemos recepcionada tu declaración de " + tM + ". Desmárcala de la lista." };
        var enM = pasDeclEnFecha_(aM, mM, hoy);
        lista.push({ anio: aM, mes: mM, texto: tM, enFecha: enM, monto: precioMes(enM) });
      }
      var totM = lista.reduce(function (s, p) { return s + p.monto; }, 0), ult = lista[lista.length - 1], rango = pasMesesTexto_(lista);
      return { ok: true, monto: totM, enFecha: lista.every(function (p) { return p.enFecha; }), plan: plan, repartidor: repartidor, servicio: "DECLARACIÓN MENSUAL", detalle: det, tipo: "declaracion", multi: lista,
               periodo: { tipo: "mes", mes: ult.mes, anio: String(ult.anio), texto: rango }, resumen: "Declaraciones de " + rango + " (" + lista.length + " meses) · " + resPlan };
    }
    return { ok: true, monto: monto, enFecha: enFecha, plan: plan, repartidor: repartidor, servicio: "DECLARACIÓN MENSUAL", detalle: det, tipo: "declaracion",
             periodo: { tipo: "mes", mes: mes, anio: String(anio), texto: texto }, resumen: "Declaración " + texto + " · " + resPlan };
  }
  if (s === "eeff") {
    var cliE = d.nit ? pasClienteCache_(String(d.nit).replace(/\D/g, "")) : null;
    var extE = !cliE && d.nit ? pasExterno_(String(d.nit).replace(/\D/g, "")) : null;
    var inaE = !!cliE && pasInactivo_(cliE) && pasSinCont_(c).vigente;
    if (extE || inaE) {
      var scE = pasSinCont_(c), gS = String(c.eeffGestion || PAS_DEF.eeffGestion);
      if (!scE.vigente) return { ok: false, error: "El " + scE.nombre + " ya no está disponible. Escríbenos por WhatsApp." };
      return { ok: true, monto: scE.precio, servicio: "BALANCE", detalle: String(scE.nombre).toUpperCase() + (inaE ? " (CLIENTE INACTIVO)" : " (NO CLIENTE)"), tipo: "eeff", cupo: "", balance: scE.nombre, sinContador: true,
               periodo: { tipo: "gestion", mes: "", anio: gS, texto: "Gestión " + gS }, resumen: "Estados financieros gestión " + gS + " · " + scE.nombre };
    }
    if (cliE && !pasEsRepartidor_(cliE)) {
      var gO = String(c.eeffGestion || PAS_DEF.eeffGestion);
      return { ok: true, monto: Number(c.precios.eeffOtros), servicio: "BALANCE", detalle: "BALANCE GENERAL", tipo: "eeff", cupo: "",
               periodo: { tipo: "gestion", mes: "", anio: gO, texto: "Gestión " + gO }, resumen: "Estados financieros gestión " + gO };
    }
    var nitE = String(d.nit || "").replace(/\D/g, ""), gE = String(c.eeffGestion || PAS_DEF.eeffGestion);
    var resE = nitE ? pasReservas_(gE)[nitE] : null;
    if (resE && resE.exp > Date.now() && (!d.fase || Number(d.fase) === Number(resE.fase))) { var cr = pasCotEeff_(gE, resE.precio, resE.fase, resE.nombre); cr.reserva = { fase: resE.fase, nombre: resE.nombre || "", precio: resE.precio, exp: resE.exp, quedanSeg: Math.round((resE.exp - Date.now()) / 1000) }; return cr; }
    var e = pasCupoActual_(c, nitE, nitE ? pasClienteCache_(nitE) : undefined, d.fase);
    if (e.agotado) return { ok: false, error: "Se agotaron los cupos de balance de la gestión " + e.gestion + ". Escríbenos por WhatsApp." };
    return pasCotEeff_(e.gestion, e.actual.precio, e.actual.n, e.actual.nombre);
  }
  if (s === "fact") {
    // Meses a pagar: d.meses (varios), d.anio/d.mes (uno) o, si no viene nada, el mes en curso (como antes).
    // Se puede pagar desde 24 meses atrás hasta el mes en curso; el mes siguiente solo si ya tiene pagado el mes en curso.
    var pF = Number(c.precios.fact), hoyIdxF = hoy.anio * 12 + hoy.mes, hoyKF = hoy.anio + "-" + ("0" + hoy.mes).slice(-2);
    var nitF = String(d.nit || "").replace(/\D/g, ""), explicito = false, kF = [];
    if (Array.isArray(d.meses) && d.meses.length) { kF = d.meses.map(String).filter(function (k) { return /^\d{4}-\d{2}$/.test(k); }); explicito = true; }
    else if (Number(d.anio) && Number(d.mes)) { kF = [Number(d.anio) + "-" + ("0" + Number(d.mes)).slice(-2)]; explicito = true; }
    else kF = [hoyKF];
    kF = kF.filter(function (k, i) { return kF.indexOf(k) === i; }).sort();
    if (!kF.length) return { ok: false, error: "Marca al menos un mes." };
    if (kF.length > PAS_MULTI_MAX) return { ok: false, error: "Puedes pagar hasta " + PAS_MULTI_MAX + " meses juntos. Escríbenos por WhatsApp y vemos tu caso." };
    var yaF = explicito && nitF ? (pasHistorialCache_(nitF).facturacion || []) : [], listaF = [];
    for (var iF = 0; iF < kF.length; iF++) {
      var aF = Number(kF[iF].slice(0, 4)), mF = Number(kF[iF].slice(5, 7)), idxF = aF * 12 + mF, tF = PAS_MESES[mF - 1] + " " + aF;
      if (mF < 1 || mF > 12) return { ok: false, error: "Elige un mes válido." };
      if (idxF > hoyIdxF && !(idxF === hoyIdxF + 1 && yaF.indexOf(hoyKF) >= 0)) return { ok: false, error: "La suscripción de " + tF + " todavía no se puede pagar." };
      if (idxF < hoyIdxF - 24) return { ok: false, error: "Ese mes es muy antiguo para pagarlo aquí. Escríbenos por WhatsApp." };
      if (yaF.indexOf(kF[iF]) >= 0) return { ok: false, error: "Ya tenemos pagada tu suscripción de facturación de " + tF + "." + (kF.length > 1 ? " Desmárcala de la lista." : "") };
      listaF.push({ anio: aF, mes: mF, texto: tF, enFecha: true, monto: pF });
    }
    var ultF = listaF[listaF.length - 1];
    if (listaF.length === 1)
      return { ok: true, monto: pF, servicio: "FACTURACIÓN", detalle: "SUSCRIPCIÓN FACTURACIÓN", tipo: "facturacion",
               periodo: { tipo: "mes", mes: ultF.mes, anio: String(ultF.anio), texto: ultF.texto }, resumen: "Suscripción de facturación · " + ultF.texto, qrIncluido: true };
    var rangoF = pasMesesTexto_(listaF);
    return { ok: true, monto: pF * listaF.length, servicio: "FACTURACIÓN", detalle: "SUSCRIPCIÓN FACTURACIÓN", tipo: "facturacion", multi: listaF,
             periodo: { tipo: "mes", mes: ultF.mes, anio: String(ultF.anio), texto: rangoF }, resumen: "Suscripción de facturación · " + rangoF + " (" + listaF.length + " meses)", qrIncluido: true };
  }
  return { ok: false, error: "Elige un servicio." };
}
// ---------------- Historial: meses ya recepcionados ----------------
// Meses cubiertos ("AAAA-MM") por categoría. Cuenta todo menos rechazados y eliminados: los pagos en revisión
// y los DEUDOR también, para no volver a cobrar ni sugerir ese mes.
function pasHistorial_(nit, recs) {
  var out = { declaracion: [], facturacion: [] }, vis = {};
  (recs || portalRecepciones_(nit)).forEach(function (r) {
    var cat = portalCat_(r); if (!out[cat]) return;
    var k = portalPeriodoKey_(r); if (!/^\d{4}-\d{2}$/.test(k) || vis[cat + k]) return;
    vis[cat + k] = 1; out[cat].push(k);
  });
  out.declaracion.sort(); out.facturacion.sort();
  return out;
}
function pasHistorialCache_(nit) {
  var h = pasCache_("hist_" + nit); if (h) return h;
  h = pasHistorial_(nit); pasCachePut_("hist_" + nit, h, 300); return h;
}
var PAS_MULTI_MAX = 12;   // máximo de meses que se pueden pagar juntos en la pasarela
function pasMesesTexto_(l) {   // [{anio, mes, texto}] → "Agosto, Septiembre y Octubre 2026"
  var mismoAnio = l.every(function (p) { return p.anio === l[0].anio; });
  var t = l.map(function (p) { return mismoAnio ? PAS_MESES[p.mes - 1] : p.texto; });
  return (t.length > 1 ? t.slice(0, -1).join(", ") + " y " + t[t.length - 1] : t[0]) + (mismoAnio ? " " + l[0].anio : "");
}
// QR sin importe (el cliente escribe el monto): para totales que no tienen su propio QR, como varios meses juntos
function pasQRLibre_() { var d = fsGet_("config/qr_libre"); return d && d.img ? d.img : ""; }
// Puente 71 (Jhonny, 13/12/2026): cada precio normal (Básico, Estándar, Premium, facturación, balances) usa SU QR,
// como siempre. Solo los montos "raros" (descuento de referido, saldo de billetera/cashback, varios meses juntos…)
// usan el QR sin importe (config/qr_libre), así no hace falta un QR de 15, 25, 48, etc. Si falta uno, se usa el otro.
function pasMontosNormales_() {
  var c = pasCfg(), p = c.precios || {}, s = Object.assign({}, PAS_DEF.sinContador, c.sinContador || {}), m = {};
  [p.sinMov, p.enFecha, p.fueraFecha, p.premium, p.fact, p.eeffOtros, s.precio].forEach(function (x) { x = Math.round(Number(x) || 0); if (x) m[x] = true; });
  return m;
}
function pasPonerQR_(r) {
  r.qr = ""; r.qrLibre = false;
  if (!(r.monto > 0)) return;
  var normal = r.tipo === "eeff" || !!pasMontosNormales_()[Math.round(Number(r.monto))];
  if (normal) r.qr = pasQR_(r.monto);
  if (!r.qr) { r.qr = pasQRLibre_(); r.qrLibre = !!r.qr; }
  if (!r.qr) { r.qr = pasQR_(r.monto); r.qrLibre = false; }
}
function pasQR_(monto) {
  var m = Math.round(Number(monto));
  var d = fsGet_("config/qr_m" + m);
  if (d && d.img) return d.img;
  var q = fsGet_("config/pasarelaQR") || {};
  return q["m" + m] || "";
}

// ---------------- Verificar comprobante con IA ----------------
function pasVerificar(d) {
  var cli = pasCliOExt_(String(d.nit || "").replace(/\D/g, ""));
  if (!cli || !pasPermitido_(cli)) return { ok: false, error: "No podemos procesar tu pago en línea. Escríbenos por WhatsApp." };
  var cot = pasCotizar(d);
  if (!cot.ok) return cot;
  if (d.aceptaTerminos !== true) return { ok: false, error: "Debes leer y aceptar los términos y condiciones del servicio." };
  if (cot.tipo === "eeff" && d.aceptaUtilidad !== true) return { ok: false, error: "Debes aceptar la advertencia sobre la utilidad de tus estados financieros." };
  var img = String(d.imagen || "");
  if (img.indexOf("data:") !== 0) return { ok: false, error: "Sube la captura o el PDF del comprobante." };
  if (img.length > 3500000) return { ok: false, error: "La imagen es muy pesada. Toma una captura más pequeña." };
  // Si el cliente sube el comprobante con la reserva vigente, se le dan 15 minutos más para terminar
  if (cot.tipo === "eeff") {
    try {
      var nitR = String(d.nit || "").replace(/\D/g, ""), pR = PropertiesService.getScriptProperties(), rr = pR.getProperty("res_" + nitR);
      if (rr) { rr = JSON.parse(rr); if (rr.exp > Date.now() && rr.exp < Date.now() + 15 * 60000) { rr.exp = Date.now() + 15 * 60000; pR.setProperty("res_" + nitR, JSON.stringify(rr)); } }
    } catch (e) {}
  }
  var lect = pasLeerComprobante_(img);
  var c = pasCfg(), checks = [], motivos = [];
  var x = lect.data || {};
  // Balances: si el cliente tenía su cupo reservado y pagó dentro de la reserva, vale el precio reservado
  if (cot.tipo === "eeff" && !lect.error) {
    var gV = String(c.eeffGestion || PAS_DEF.eeffGestion), resV = pasReservas_(gV)[String(d.nit || "").replace(/\D/g, "")];
    if (resV) {
      var tPago = pasMomentoPago_(x.fecha, x.hora);
      var dentro = tPago ? tPago <= resV.exp + 10 * 60000 : (Date.now() - resV.creado < 24 * 3600000);
      var cotR = pasAplicarExtras_(pasCotEeff_(gV, resV.precio, resV.fase, resV.nombre), d);
      if (dentro && Math.abs(pasNum_(x.importe) - cotR.monto) < 0.01) { cot = cotR; cot.reservaRespetada = true; }
    }
  }
  if (lect.error) motivos.push("No se pudo leer el comprobante");
  // 1) Monto
  var leido = pasNum_(x.importe);
  var okMonto = !lect.error && Math.abs(leido - cot.monto) < 0.01;
  checks.push({ label: "Monto pagado", valor: leido ? ("Bs " + pasFmt_(leido)) : "No se ve", ok: okMonto, nota: okMonto ? "Coincide" : ("Debía ser Bs " + pasFmt_(cot.monto)) });
  if (!okMonto) motivos.push("Monto no coincide");
  // 2) Cuenta destino
  var claves = (c.destinoClaves || []).filter(function (k) { return String(k).trim(); });
  // Se compara palabra por palabra y sin importar el orden ni las tildes: "MARIA SOLEDAD MASAPAIJA CHARIMO"
  // coincide con "MASAPAIJA CHARIMO MARIA SOLEDAD". Basta que aparezcan casi todas las palabras de la clave.
  var norm = function (t) { return String(t || "").toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Z0-9]+/g, " ").trim(); };
  var textoTodo = " " + norm(JSON.stringify(x)) + " ";
  var okDest = !claves.length || claves.some(function (k) {
    var pal = norm(k).split(" ").filter(function (w) { return w.length >= 2; });
    if (!pal.length) return false;
    var hay = pal.filter(function (w) { return textoTodo.indexOf(" " + w + " ") >= 0 || (/^\d{3,}$/.test(w) && textoTodo.indexOf(w) >= 0); }).length;
    return pal.length <= 2 ? hay === pal.length : hay >= pal.length - 1;
  });
  // N° de cuenta y banco configurados en el panel
  var ctaCfg = String(c.destinoCuenta || "").replace(/\D/g, ""), bancoCfg = norm(c.destinoBanco || "");
  var ctaLeida = String(x.cuentaDestino || "").replace(/[^\d*xX•]/g, ""), ctaDig = ctaLeida.replace(/\D/g, "");
  var ctaEstado = "";   // "ok" | "otra" | "" (no se ve en el comprobante)
  if (ctaCfg.length >= 4) {
    var ult4 = ctaCfg.slice(-4), todoDig = textoTodo.replace(/\D/g, " ");
    if (ctaDig.length >= 4) ctaEstado = (ctaDig === ctaCfg || ctaCfg.slice(-ctaDig.length) === ctaDig || ctaDig.slice(-4) === ult4) ? "ok" : "otra";
    else if (todoDig.indexOf(ctaCfg) >= 0 || new RegExp("(^|\\D)" + ult4 + "(\\D|$)").test(textoTodo)) ctaEstado = "ok";
  }
  var bancoOk = !!bancoCfg && norm(c.destinoBanco).split(" ").filter(function (w) { return w.length >= 3 && ["BANCO", "BCO", "DEL", "LOS"].indexOf(w) < 0; }).some(function (w) { return textoTodo.indexOf(" " + w + " ") >= 0; });
  if (bancoCfg && !bancoOk) {   // siglas: "Banco Nacional de Bolivia" = BNB
    var sig = bancoCfg.split(" ").filter(function (w) { return ["DE", "DEL", "LA", "LOS", "Y"].indexOf(w) < 0; }).map(function (w) { return w.charAt(0); }).join("");
    if (sig.length >= 3 && textoTodo.indexOf(" " + sig + " ") >= 0) bancoOk = true;
  }
  // El nombre del titular o el N° de cuenta confirman la cuenta; una cuenta distinta visible la rechaza
  okDest = ctaEstado === "otra" ? false : (okDest || ctaEstado === "ok");
  var notaDest = !okDest ? (ctaEstado === "otra" ? "Otro N° de cuenta" : "No es la cuenta de CONTAX") : (ctaEstado === "ok" ? "Titular y cuenta correctos" : "Titular correcto");
  checks.push({ label: "Cuenta destino", valor: (x.destino || "—") + (ctaLeida ? " · " + ctaLeida : ""), ok: okDest && !lect.error, nota: notaDest });
  if (!okDest) motivos.push("Cuenta destino distinta");
  if (bancoCfg) checks.push({ label: "Banco destino", valor: x.bancoDestino || (bancoOk ? c.destinoBanco : "No se ve"), ok: true, nota: bancoOk ? "Coincide" : "Informativo" });
  // 3) Fecha
  var f = pasFecha_(x.fecha), hoy = pasHoy_();
  var dias = f ? Math.round((new Date(hoy.iso + "T00:00:00") - new Date(f + "T00:00:00")) / 86400000) : null;
  var okFecha = dias !== null && dias >= -1 && dias <= PAS.diasMaxComprobante;
  checks.push({ label: "Fecha del pago", valor: [x.fecha, x.hora].filter(String).join(" · ") || "No se ve", ok: okFecha, nota: okFecha ? "Reciente" : "Fecha no válida" });
  if (!okFecha) motivos.push("Fecha del comprobante");
  // 4) N° de operación no usado
  var nro = String(x.nroOperacion || "").replace(/\s/g, "");
  var usado = nro ? fsQuery_("recepciones", [["compNroOperacion", "EQUAL", nro]], 1).length > 0 : false;
  var okNro = !!nro && !usado;
  checks.push({ label: "N° de operación", valor: nro || "No se ve", ok: okNro, nota: usado ? "Ya fue usado" : (nro ? "No usado antes" : "Falta") });
  if (!okNro) motivos.push(usado ? "Comprobante ya usado" : "Sin N° de operación");
  // 5) Depositante (informativo)
  checks.push({ label: "Depositante", valor: x.depositante || "—", ok: true, nota: "Informativo" });

  var aprobado = motivos.length === 0, revisionNuevos = false;
  if (cot.tipo === "eeff" && cot.cupo) {
    var infN = pasBalInfo_(c, Number(cot.cupo) - 1);
    if (infN.nitDesde) { revisionNuevos = true; aprobado = false; motivos.push("Balance ¡Nuevos!: verificar en Impuestos Nacionales la fecha de apertura del NIT"); }
  }
  var token = Utilities.getUuid();
  pasCachePut_("v_" + token, { nit: String(d.nit).replace(/\D/g, ""), cot: cot, x: x, motivos: motivos, aprobado: aprobado, img: img }, 1800);
  return { ok: true, token: token, aprobado: aprobado, revisionNuevos: revisionNuevos, checks: checks, motivos: motivos, monto: cot.monto, resumen: cot.resumen };
}
// Fecha y hora del comprobante (hora de Bolivia) en milisegundos; null si no se pudo leer la hora
function pasMomentoPago_(fecha, hora) {
  var f = pasFecha_(fecha), h = String(hora || "").match(/(\d{1,2}):(\d{2})/);
  if (!f || !h) return null;
  var t = new Date(f + "T" + ("0" + h[1]).slice(-2) + ":" + h[2] + ":00-04:00").getTime();
  return isNaN(t) ? null : t;
}
// Modelos de Gemini para leer comprobantes. Google retira modelos con el tiempo, por eso se usan los
// alias "latest" (siempre apuntan al modelo vigente) y, de respaldo, los Flash más nuevos que tenga la clave.
function pasModelosIA_(key, preferido) {
  var lista = [];
  var pref = String(preferido || "").trim();
  if (pref && pref !== "auto") lista.push(pref);
  lista.push("gemini-flash-lite-latest", "gemini-flash-latest");
  var extra = pasCache_("ia_modelos");
  if (!extra) {
    extra = [];
    try {
      var r = UrlFetchApp.fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=" + encodeURIComponent(key), { muteHttpExceptions: true });
      if (r.getResponseCode() === 200) {
        var ver = function (n) { var m = n.match(/gemini-(\d+)(?:\.(\d+))?/); return m ? Number(m[1]) * 100 + Number(m[2] || 0) : 0; };
        extra = (JSON.parse(r.getContentText()).models || [])
          .filter(function (x) { return (x.supportedGenerationMethods || []).indexOf("generateContent") >= 0; })
          .map(function (x) { return x.name.replace("models/", ""); })
          .filter(function (n) { return /^gemini-\d+(\.\d+)?-flash(-lite)?$/.test(n); })
          .sort(function (a, b) { return ver(b) - ver(a) || (/lite/.test(a) ? -1 : 1); })
          .slice(0, 4);
      }
    } catch (e) {}
    pasCachePut_("ia_modelos", extra, 21600);
  }
  extra.forEach(function (m) { lista.push(m); });
  return lista.filter(function (m, i, a) { return m && a.indexOf(m) === i; });
}
function pasLeerComprobante_(dataUrl) {
  var prompt = "Eres un asistente contable en Bolivia. El archivo (imagen o PDF) es un comprobante de pago QR o transferencia bancaria. " +
    "Responde ÚNICAMENTE con un JSON válido (sin texto extra, sin ```), con estas claves exactas: " +
    '{"banco":"","bancoDestino":"","importe":"","moneda":"","depositante":"","destino":"","cuentaDestino":"","fecha":"","hora":"","nroOperacion":"","glosa":"","pareceEditado":false}. ' +
    "importe solo el número (ej. 50.00). fecha en formato dd/mm/aaaa. destino = nombre del beneficiario. cuentaDestino = número de cuenta del beneficiario tal como aparece (con asteriscos si está oculto). banco = banco o app desde donde se pagó; bancoDestino = banco del beneficiario si aparece. " +
    "pareceEditado=true si ves señales de que la imagen fue alterada. Si un dato no aparece, cadena vacía.";
  return pasIALeer_(dataUrl, prompt, "Comprobante");
}
// Lee una imagen o PDF con Gemini y devuelve { data: JSON } o { error }
function pasIALeer_(dataUrl, prompt, etiqueta) {
  var app = pasCfgApp();
  var key = String(app.visionKey || app.aiKey || app.geminiKey || "").trim();
  if (!key) return { error: "sin_clave" };
  var mime = (dataUrl.match(/^data:([^;]+);base64,/) || [])[1] || "image/jpeg";
  var b64 = dataUrl.replace(/^data:[^;]+;base64,/, "");
  // Rápido: sin "pensamiento" (thinkingBudget 0) y respuesta directa en JSON. Con una clave de pago
  // (facturación activa en Google AI Studio) no hay esperas por límite de uso.
  var contents = [{ role: "user", parts: [{ text: prompt }, { inline_data: { mime_type: mime, data: b64 } }] }];
  var modelos = pasModelosIA_(key, app.visionModel);
  var t0 = Date.now(), intentos = [];
  for (var i = 0; i < modelos.length; i++) {
    var gen = { temperature: 0.1, maxOutputTokens: 600, responseMimeType: "application/json" };
    if (/2\.5-flash/.test(modelos[i])) gen.thinkingConfig = { thinkingBudget: 0 };
    var body = JSON.stringify({ contents: contents, generationConfig: gen });
    for (var t = 0; t < 1; t++) {
      var r = UrlFetchApp.fetch("https://generativelanguage.googleapis.com/v1beta/models/" + modelos[i] + ":generateContent?key=" + encodeURIComponent(key),
        { method: "post", contentType: "application/json", payload: body, muteHttpExceptions: true });
      var code = r.getResponseCode();
      intentos.push(modelos[i] + ":" + code);
      if (code === 200) {
        var j = JSON.parse(r.getContentText());
        var txt = ((j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || []).map(function (p) { return p.text || ""; }).join("").trim();
        txt = txt.replace(/^```json\s*/i, "").replace(/^```\s*/, "").replace(/```\s*$/, "").trim();
        var ms = Date.now() - t0;
        console.log((etiqueta || "Archivo") + " leído con " + modelos[i] + " en " + ms + " ms (" + intentos.join(", ") + ")");
        try { return { data: JSON.parse(txt), ms: ms, modelo: modelos[i] }; } catch (e) { var m = txt.match(/\{[\s\S]*\}/); if (m) { try { return { data: JSON.parse(m[0]), ms: ms, modelo: modelos[i] }; } catch (e2) {} } }
        return { error: "no_interpretado" };
      }
      // Sobrecarga, límite o modelo retirado: se pasa enseguida al siguiente modelo (sin esperas)
      if (code === 404) pasCacheDel_("ia_modelos");
      break;
    }
  }
  console.warn("IA no disponible: " + intentos.join(", ") + " en " + (Date.now() - t0) + " ms");
  return { error: "ia_no_disponible" };
}

// ---------------- Confirmar: registrar recepción ----------------
function pasConfirmar(token) {
  var v = pasCache_("v_" + token);
  if (!v) return { ok: false, error: "La verificación venció. Vuelve a subir el comprobante." };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (pasCache_("hecho_" + token)) return pasCache_("hecho_" + token);
    var cli = pasCliOExt_(v.nit);
    if (!cli || !pasPermitido_(cli)) return { ok: false, error: "No podemos procesar tu pago en línea. Escríbenos por WhatsApp." };
    var x = v.x || {}, cot = v.cot, hoy = pasHoy_();
    var nro = String(x.nroOperacion || "").replace(/\s/g, "");
    if (v.aprobado && nro && fsQuery_("recepciones", [["compNroOperacion", "EQUAL", nro]], 1).length) { v.aprobado = false; v.motivos = ["Comprobante ya usado"]; }
    var cu = v.cumple || null;
    if (cu && pasCumpleUsado_(v.nit, cu.doc, cu.anio)) return { ok: false, error: "El beneficio de cumpleaños ya se usó este año." };
    var nroRec = fsContador_("nextRecep", 7048);
    var nroCom = fsContador_("nextRecibo", 7784);
    var url = "";
    try { url = pasGuardarDrive_(v.img, v.nit + "_" + hoy.iso + "_" + nroRec + (cu ? "_documento_cumple" : "")); } catch (e) {}
    var estadoPas = v.aprobado ? "aprobado" : "revision";
    var rec = {
      nroRecepcion: nroRec, nroComprobante: nroCom,
      fechaISO: new Date().toISOString(), fecha: hoy.fecha, hora: hoy.hora, dia: ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"][Number(Utilities.formatDate(new Date(), "America/La_Paz", "u")) % 7],
      clienteId: cli.codigoId, clienteNombre: cli.nombre, nit: v.nit, ultimoDigitoNit: v.nit.slice(-3),
      clienteCelular: cli.celular, clienteCorreo: cli.correo, tipoContribuyente: cli.tipo, rubro: cli.brinda,
      actividad: cli.actP, aperturaNit: cli.fechaNit, matriculaComercio: cli.estMat,
      servicio: cot.servicio, servicioNombre: cot.servicio, detalleServicio: cot.detalle,
      mesRecepcion: cot.periodo.texto, periodoTipo: cot.periodo.tipo, periodoMes: cot.periodo.mes, periodoAnio: cot.periodo.anio,
      anio: cot.periodo.anio, mesPago: PAS_MESES[hoy.mes - 1] + " " + hoy.anio, fechaPago: hoy.iso,
      importe: cot.monto, tipoPago: cu ? "CUMPLEAÑOS" : (cot.saldo && !(cot.monto > 0) ? "BILLETERA" : "QR"), atencion: "PASARELA",
      comentarios: cu ? "Mes de cumpleaños sin cobro (" + cu.tipoDoc + " verificado por IA, nació el " + cu.fechaNac + ")" : (cli.externo ? "NO CLIENTE (Balance Independiente) · registrar en la Base de Datos · C.I. " + cli.ci + " · " : cot.sinContador ? "CLIENTE INACTIVO (Balance Independiente) · " : "") + (v.aprobado ? "Pago por pasarela (verificado por IA)" : ("Pasarela en revisión: " + v.motivos.join(", "))),
      clienteExterno: !!cli.externo, clienteCI: cli.ci || "", sinContador: !!cot.sinContador,
      compBanco: x.banco || "", compNroOperacion: nro, compDepositante: x.depositante || "", compUrl: cu ? "" : url,
      tipo: cot.tipo, balanceNombre: cot.balance || "", estado: "pendiente", estadoDeuda: "sin_deuda",
      reciboNro: String(nroCom), reciboEnviado: false,
      registradoPorUid: "", registradoPorNombre: "Pasarela (cliente)", origen: "pasarela",
      terminosAceptados: { servicio: cot.tipo, version: PAS_TERMINOS_VERSION, fecha: hoy.iso + " " + hoy.hora, advertenciaUtilidad: cot.tipo === "eeff" },
      pasarela: { estado: estadoPas, motivos: v.motivos, montoEsperado: cot.monto, montoLeido: pasNum_(x.importe), leido: x, cupo: cot.cupo || "" },
      _upd: Date.now()
    };
    if (cu) {
      rec.cumple = true; rec.cumpleAnio = cu.anio; rec.cumpleDoc = cu.doc; rec.cumpleTipoDoc = cu.tipoDoc; rec.cumpleFechaNac = cu.fechaNac;
      rec.cumpleNombreDoc = cu.nombreDoc; rec.cumpleFotoUrl = url; rec.cumpleRevision = "pendiente"; rec.cumplePrecioNormal = cu.precioNormal;
      try { pasGuardarNacimiento_(cli, cu.fechaNac); } catch (e) { console.error(e); }
    }
    var premios = [];
    if (v.aprobado && !cu) { try { premios = pasPremiosGanados_(cot); } catch (e) { console.error(e); } }
    if (premios.length) { rec.premios = premios; rec.premiosEntregado = false; }
    if (cot.ref) { rec.referidoCodigo = cot.ref.codigo; rec.referidoPor = cot.ref.nombreRef; rec.referidoPrecioNormal = cot.montoNormal; rec.comentarios += " · " + REF_PCT + " % de descuento con el código " + cot.ref.codigo + " (" + cot.ref.nombreRef + ")"; }
    if (cot.saldo) { rec.saldoUsado = cot.saldo.total; rec.saldoUsadoRef = cot.saldo.ref; rec.saldoUsadoCash = cot.saldo.cash; rec.comentarios += " · Bs " + cot.saldo.total + " pagados con la billetera CONTAX"; }
    // Varios meses en un solo comprobante: una recepción por mes (cada una con su N°, su importe y su período),
    // unidas por pagoGrupo. Así cada mes aparece al filtrar la recepción de ese período.
    var todas = [rec];
    if (cot.multi && cot.multi.length > 1) {
      var base = JSON.stringify(rec), nM = cot.multi.length, grupo = "P" + nroRec;
      todas = cot.multi.map(function (p, i) {
        var r = JSON.parse(base);
        if (i > 0) { r.nroRecepcion = fsContador_("nextRecep", 7048); r.nroComprobante = fsContador_("nextRecibo", 7784); r.reciboNro = String(r.nroComprobante); }
        r.mesRecepcion = p.texto; r.periodoMes = p.mes; r.periodoAnio = String(p.anio); r.anio = String(p.anio); r.importe = p.monto;
        r.pagoGrupo = { id: grupo, orden: i + 1, meses: nM, total: cot.monto, periodos: cot.periodo.texto };
        r.comentarios += " · Pago de " + nM + " meses (" + cot.periodo.texto + ") en un solo comprobante de Bs " + pasFmt_(cot.monto) + " · " + (i + 1) + " de " + nM;
        if (i > 0) delete r.premios;
        return r;
      });
    }
    todas.forEach(function (r) { fsCreate_("recepciones", r); });
    pasCacheDel_("hist_" + v.nit);
    try { tgAvisoPago_(Object.assign({ nitBuscado: v.nit }, cli), cot, estadoPas, v.motivos, nroRec); } catch (e) { console.error(e); }
    try { tgcAvisarNit_(v.nit, estadoPas === "aprobado" ? "✅ Recibimos y <b>aprobamos</b> tu pago de Bs " + pasFmt_(cot.monto) + " (" + tgEsc_(cot.servicio || "") + (cot.periodo && cot.periodo.texto ? " · " + tgEsc_(cot.periodo.texto) : "") + "). ¡Gracias!" : "🔎 Recibimos tu pago de Bs " + pasFmt_(cot.monto) + ". Lo estamos revisando y te avisamos por aquí."); } catch (e) { console.error(e); }
    var ex = { cashback: 0 };
    if (!cli.externo) { try { ex = pasExtrasConfirmados_(v, cli, cot, nroRec); } catch (e) { console.error(e); } }
    if (cot.tipo === "eeff") {
      try { PropertiesService.getScriptProperties().deleteProperty("res_" + v.nit); } catch (e) {}
      if (v.aprobado && !cot.sinContador) { try { pasContarEeff_(cot.periodo.anio, cot.monto); } catch (e) { console.error(e); } }
    }
    if (v.aprobado && !cot.sinContador) { try { pasReactivar_(cli, cot); } catch (e) { console.error(e); } try { pasSuscActualizar_(cli, cot); } catch (e) { console.error(e); } }
    if (cli.externo || cot.sinContador) { try { fsUpsert_("noclientes/" + v.nit, { estado: v.aprobado ? "pagado" : "pago_en_revision", nroRecepcion: nroRec, importe: cot.monto, pagoISO: new Date().toISOString(), _upd: Date.now() }); } catch (e) { console.error(e); } }
    var enviado = false;
    if (v.aprobado && cli.correo) todas.forEach(function (rx) {
      try {
        enviarRecibo({
          action: "recibo", to: cli.correo, nombre: cli.nombre, nit: v.nit, idCliente: cli.codigoId, celular: cli.celular, correo: cli.correo,
          tipoContribuyente: cli.tipo, rubro: cli.brinda, actividad: cli.actP, aperturaNit: cli.fechaNit, matricula: cli.estMat,
          nroRecepcion: rx.nroRecepcion, nroRecibo: rx.nroComprobante, dia: rec.dia, fecha: hoy.fecha, hora: hoy.hora, mes: rx.mesRecepcion,
          tipoServicio: cot.servicio, detalleServicio: cot.detalle, importe: rx.importe, formaPago: cu ? "SIN COBRO (MES DE CUMPLEAÑOS)" : (cot.saldo ? (cot.monto > 0 ? "QR + BILLETERA CONTAX (Bs " + cot.saldo.total + ")" : "BILLETERA CONTAX") : "QR"), atencion: "PASARELA", comentarios: rx.pagoGrupo ? "Pago de " + rx.pagoGrupo.meses + " meses (" + rx.pagoGrupo.periodos + ") en un solo comprobante de Bs " + pasFmt_(rx.pagoGrupo.total) + " · " + rx.pagoGrupo.orden + " de " + rx.pagoGrupo.meses : "",
          terminos: (cot.sinContador ? PAS_TERMINOS.sinContador.concat(PAS_TERMINOS.eeff.filter(function (t) { return !PAS_TER_SOLO_CUPOS.test(t); })) : (PAS_TERMINOS[cot.tipo] || [])).concat(cot.tipo === "eeff" ? PAS_ADVERTENCIA_EEFF : []),
          premios: rx === todas[0] ? premios : [], terminosTitulo: "Términos y condiciones aceptados (" + cot.servicio + ")",
          empresa: (pasCfgApp().company || "CONTAX - Contabilidad e Impuestos")
        });
        enviado = true;
      } catch (e) {}
    });
    var out = { ok: true, cumple: !!cu, premios: premios, estado: estadoPas, nroRecepcion: nroRec, nros: todas.map(function (r) { return r.nroRecepcion; }), meses: todas.length, resumen: cot.resumen, monto: cot.monto, correoEnviado: enviado, correo: pasOcultar_(cli.correo, "mail"),
                codigo: cli.externo ? "" : refCodigo_(cli), cashback: ex.cashback || 0, conReferido: !!cot.ref, refPorNombre: cot.ref ? cot.ref.nombreRef : "", saldoUsado: cot.saldo ? cot.saldo.total : 0 };
    pasCachePut_("hecho_" + token, out, 1800);
    return out;
  } finally { lock.releaseLock(); }
}
// ---------------- Referidos, billetera y cashback ----------------
// Código de cada cliente: CONTAX-<Código de ID>. Un cliente NUEVO (sin pagos de declaración ni facturación) que paga su
// declaración con un código paga la MITAD. Quien lo refirió recibe en su billetera el precio completo del plan que eligió el
// nuevo, recién cuando el nuevo ya tiene 2 meses pagados. El saldo de referidos sirve para cualquier servicio o se retira
// en efectivo (lo aprueba el equipo en el Panel).
// Cashback: 5 % (Plan Estándar) o 10 % (Plan Premium) de cada declaración pagada y verificada en la pasarela. Solo sirve
// para balances; no vence, pero no se puede usar mientras el cliente esté de baja y se pierde si sigue de baja 6 meses.
var REF_PREFIJO = "CONTAX-", REF_PCT = 50, CASH_PCT = { estandar: 5, premium: 10 }, CASH_BAJA_DIAS = 183;
function refR2_(n) { return Math.round((Number(n) || 0) * 100) / 100; }
function refCodigo_(cli) { var n = cli ? String(cli.codigoId || "").replace(/\D/g, "") : ""; return n ? REF_PREFIJO + Number(n) : ""; }
function refNorm_(t) { var n = String(t || "").toUpperCase().replace(/\s/g, "").replace(/^CONTAX-?/, ""); return /^\d{1,7}$/.test(n) ? String(Number(n)) : ""; }
function pasClientePorCodigo_(id) {
  if (!id) return null;
  var k = "cod_" + id, nc = pasCache_(k);
  if (nc && nc.nit) { var cc = pasClienteCache_(nc.nit); if (cc) { cc.nitBuscado = nc.nit; return cc; } }
  var campos = pasCamposBD_(), hN = campos.nit || "2. NIT", docs = [];
  [campos.codigoId, "1. Codigo de ID"].filter(function (x, i, a) { return x && a.indexOf(x) === i; }).some(function (h) {
    docs = fsQuery_("bdclientes", [[h, "EQUAL", id]], 2);
    if (!docs.length) docs = fsQuery_("bdclientes", [[h, "EQUAL", Number(id)]], 2);
    return docs.length > 0;
  });
  if (!docs.length) return null;
  var nit = String(docs[0].data[hN] == null ? "" : docs[0].data[hN]).replace(/\D/g, "");
  if (!nit) return null;
  pasCachePut_(k, { nit: nit }, 3600);
  var cli = pasClienteCache_(nit); if (cli) cli.nitBuscado = nit;
  return cli;
}
// ¿Este NIT puede pagar con código de referido? Devuelve { ref } o { error }. Sin código escrito usa el que dejó al registrarse.
function refAplicable_(nit, codigoTxt) {
  var doc = fsGet_("referidos/" + nit);
  if (doc && (doc.estado === "primer_pago" || doc.estado === "liberado")) return { error: codigoTxt ? "Ya usaste un código de referido en tu primer pago." : "" };
  var id = refNorm_(codigoTxt) || (doc && doc.estado === "registrado" ? refNorm_(doc.codigo) : "");
  if (!id) return { error: codigoTxt ? "Ese código no es válido. Debe ser como CONTAX-245." : "" };
  var ant = pasAntiguedad_(nit);
  if (ant.pagos > 0) return { error: "El código de referido es solo para tu primer pago como cliente nuevo." };
  var r = pasClientePorCodigo_(id);
  if (!r || !pasPermitido_(r)) return { error: "No encontramos ese código. Revísalo con quien te lo pasó." };
  if (r.nitBuscado === nit) return { error: "No puedes usar tu propio código." };
  return { ref: { codigo: REF_PREFIJO + id, nitRef: r.nitBuscado, nombreRef: r.nombre } };
}
// Billetera del cliente (billetera/{nit}). Aplica la regla del cashback para clientes de baja.
function pasBilletera_(nit, cli) {
  var b = fsGet_("billetera/" + nit) || {};
  var o = { saldoRef: refR2_(b.saldoRef), saldoCash: refR2_(b.saldoCash), retenido: refR2_(b.retenido), movs: b.movs || [], inactivoDesde: b.inactivoDesde || "" };
  cli = cli || pasClienteCache_(nit);
  var baja = cli ? pasInactivo_(cli) || pasGrupoEstado_(cli.estado) === "lista_negra" || pasGrupoEstado_(cli.estado) === "nit_baja" : false;
  if (baja && o.saldoCash > 0) {
    if (!o.inactivoDesde) { o.inactivoDesde = new Date().toISOString(); try { fsUpsert_("billetera/" + nit, { inactivoDesde: o.inactivoDesde, _upd: Date.now() }); } catch (e) {} }
    else if (Date.now() - Date.parse(o.inactivoDesde) > CASH_BAJA_DIAS * 86400000) {
      try { billeteraMover_(nit, cli && cli.nombre, { cash: -o.saldoCash }, "perdido", "Cashback perdido: más de 6 meses de baja"); } catch (e) {}
      o.saldoCash = 0;
    }
  } else if (!baja && o.inactivoDesde) { o.inactivoDesde = ""; try { fsUpsert_("billetera/" + nit, { inactivoDesde: "", _upd: Date.now() }); } catch (e) {} }
  o.cashUsable = baja ? 0 : o.saldoCash;
  return o;
}
// Suma o resta saldos y anota el movimiento. Quien la llama debe tener el candado (LockService) si hace falta.
function billeteraMover_(nit, nombre, cambios, tipo, detalle) {
  var b = fsGet_("billetera/" + nit) || {}, mov = { f: new Date().toISOString(), t: tipo, d: String(detalle || "").slice(0, 200) };
  var o = { saldoRef: refR2_(b.saldoRef), saldoCash: refR2_(b.saldoCash), retenido: refR2_(b.retenido) };
  if (cambios.ref) { o.saldoRef = refR2_(o.saldoRef + cambios.ref); mov.ref = refR2_(cambios.ref); }
  if (cambios.cash) { o.saldoCash = refR2_(o.saldoCash + cambios.cash); mov.cash = refR2_(cambios.cash); }
  if (cambios.ret) o.retenido = refR2_(o.retenido + cambios.ret);
  if (o.saldoRef < 0 || o.saldoCash < 0 || o.retenido < 0) throw new Error("Saldo insuficiente.");
  var movs = [mov].concat(b.movs || []).slice(0, 200);
  fsUpsert_("billetera/" + nit, { nit: nit, nombre: nombre || b.nombre || "", saldoRef: o.saldoRef, saldoCash: o.saldoCash, retenido: o.retenido, movs: movs, _upd: Date.now() });
  return o;
}
// Aplica el código de referido y el saldo de la billetera a una cotización (decl, balances y facturación)
function pasAplicarExtras_(cot, d) {
  if (!cot || !cot.ok) return cot;
  if (cot.multi) return cot;   // varios meses juntos: sin código de referido ni billetera
  var nit = String(d.nit || "").replace(/\D/g, "");
  if (!nit) return cot;
  if (cot.tipo === "declaracion") {
    var rf = refAplicable_(nit, d.ref);
    if (rf.ref) {
      cot.montoNormal = cot.monto; cot.monto = Math.round(cot.monto * (100 - REF_PCT) / 100);
      cot.ref = { codigo: rf.ref.codigo, nitRef: rf.ref.nitRef, nombreRef: rf.ref.nombreRef, premio: cot.montoNormal, plan: cot.plan };
      cot.resumen += " · " + REF_PCT + " % con el código " + rf.ref.codigo;
    } else if (rf.error) cot.refError = rf.error;
  }
  if (d.usarSaldo === true && cot.monto > 0) {
    var b = pasBilletera_(nit), usaCash = cot.tipo === "eeff" && !cot.sinContador;
    var uRef = Math.min(b.saldoRef, cot.monto), uCash = usaCash ? Math.min(b.cashUsable, cot.monto - uRef) : 0;
    var total = Math.floor(uRef + uCash + 0.0001);   // el saldo se usa en bolivianos enteros (así existe el QR del resto)
    if (total < uRef) uRef = total;
    uCash = refR2_(total - uRef);
    if (total > 0) {
      cot.saldo = { ref: refR2_(uRef), cash: uCash, total: total };
      cot.montoAntesSaldo = cot.monto; cot.monto = refR2_(cot.monto - total);
      cot.resumen += " · Bs " + total + " de tu billetera";
    }
  }
  return cot;
}
// Pago cubierto 100 % con la billetera: se recepciona sin comprobante
function pasSaldoPagar(d) {
  var nit = String(d.nit || "").replace(/\D/g, ""), cli = pasClienteCache_(nit);
  if (!cli || cli.externo || !pasPermitido_(cli)) return { ok: false, error: "No podemos procesar tu pago en línea. Escríbenos por WhatsApp." };
  if (d.aceptaTerminos !== true) return { ok: false, error: "Debes leer y aceptar los términos y condiciones del servicio." };
  d.usarSaldo = true;
  var cot = d.servicio === "eeff" ? pasReservar(d) : pasCotizar(d);
  if (!cot.ok) return cot;
  if (!cot.saldo || cot.monto > 0) return { ok: false, error: "Tu saldo no alcanza para todo el pago. Paga el resto con el QR." };
  var token = Utilities.getUuid();
  pasCachePut_("v_" + token, { nit: nit, cot: cot, x: {}, motivos: [], aprobado: true, img: "" }, 1800);
  return pasConfirmar(token);
}
// Después de guardar la recepción en pasConfirmar: referidos, saldo usado y cashback
function pasExtrasConfirmados_(v, cli, cot, nroRec) {
  var nit = v.nit, out = { cashback: 0 };
  if (cot.saldo && cot.saldo.total > 0) {
    try { billeteraMover_(nit, cli.nombre, { ref: -cot.saldo.ref, cash: -cot.saldo.cash }, "uso", "Pago de " + cot.resumen.split(" · ")[0] + " (recepción N° " + nroRec + ")"); }
    catch (e) { console.error(e); try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "billetera_error", nombre: cli.nombre, detalle: "No se pudo descontar Bs " + cot.saldo.total + " de la billetera (recepción " + nroRec + "): " + e.message, porUid: "pasarela", porNombre: "Pasarela de pagos" }); } catch (e2) {} }
  }
  try { pasRefConfirmado_(nit, cli, cot, nroRec); } catch (e) { console.error(e); }
  if (v.aprobado && cot.tipo === "declaracion" && CASH_PCT[cot.plan] && cot.monto > 0) {
    var cb = refR2_(cot.monto * CASH_PCT[cot.plan] / 100);
    if (cb > 0) { try { billeteraMover_(nit, cli.nombre, { cash: cb }, "cash", "Cashback " + CASH_PCT[cot.plan] + " % · " + cot.resumen.split(" · ")[0]); out.cashback = cb; } catch (e) { console.error(e); } }
  }
  return out;
}
function pasRefConfirmado_(nit, cli, cot, nroRec) {
  if (cot.ref) {
    fsUpsert_("referidos/" + nit, { nitNuevo: nit, nombreNuevo: cli.nombre, codigo: cot.ref.codigo, nitRef: cot.ref.nitRef, nombreRef: cot.ref.nombreRef,
      estado: "primer_pago", plan: cot.ref.plan || "", premio: cot.ref.premio, pagoNuevo: cot.monto, recPrimer: nroRec, fechaPrimerPago: new Date().toISOString(), _upd: Date.now() });
    var rC = pasClienteCache_(cot.ref.nitRef);
    refAvisar_(rC, "¡Alguien usó tu código " + cot.ref.codigo + "!",
      "Hola " + (rC && rC.nombre || "") + ":\n\n" + cli.nombre + " acaba de pagar su primera declaración con tu código " + cot.ref.codigo + ".\n\n" +
      "Cuando pague su segundo mes recibirás Bs " + pasFmt_(cot.ref.premio) + " en tu billetera CONTAX. Puedes usarlos para pagar tus servicios o pedir el retiro en efectivo.\n\n¡Gracias por recomendarnos!");
  } else if (cot.tipo === "declaracion") refRevisar_(nit);
}
// Si el nuevo ya tiene 2 meses pagados, el premio pasa a la billetera de quien lo refirió
function refRevisar_(nitNuevo) {
  var doc = fsGet_("referidos/" + nitNuevo);   // se relee siempre (con el candado) para no pagar dos veces
  if (!doc || doc.estado !== "primer_pago") return false;
  if (pasAntiguedad_(nitNuevo).pagos < 2) return false;
  var rC = pasClienteCache_(doc.nitRef);
  billeteraMover_(doc.nitRef, rC && rC.nombre || doc.nombreRef, { ref: Number(doc.premio) || 0 }, "ref", "Premio por recomendar a " + doc.nombreNuevo);
  fsUpsert_("referidos/" + nitNuevo, { estado: "liberado", fechaLiberado: new Date().toISOString(), _upd: Date.now() });
  try { tgcAvisarNit_(doc.nitRef, "🎁 ¡Ganaste <b>Bs " + pasFmt_(Number(doc.premio) || 0) + "</b> en tu billetera por recomendar a " + tgEsc_(doc.nombreNuevo || "un nuevo cliente") + "! Míralo en tu portal → Mi billetera."); } catch (e) { console.error(e); }
  refAvisar_(rC, "¡Ganaste Bs " + pasFmt_(doc.premio) + " en tu billetera CONTAX!",
    "Hola " + (rC && rC.nombre || "") + ":\n\n" + doc.nombreNuevo + ", a quien recomendaste, ya pagó su segundo mes con nosotros.\n\n" +
    "Te depositamos Bs " + pasFmt_(doc.premio) + " en tu billetera CONTAX. Úsalos en la pasarela para pagar tus servicios o pide el retiro en efectivo desde tu Portal de Clientes.\n\n¡Gracias por recomendarnos!");
  return true;
}
function refPendientesDe_(nitRef) {
  var l = fsQuery_("referidos", [["nitRef", "EQUAL", nitRef]], 100).map(function (x) { return x.data; });
  if (l.some(function (r) { return r.estado === "primer_pago"; })) refConCandado_(function () {
    l.forEach(function (r) { if (r.estado === "primer_pago") { try { if (refRevisar_(r.nitNuevo)) r.estado = "liberado"; } catch (e) { console.error(e); } } });
  });
  return l;
}
// Los movimientos de saldo fuera de pasConfirmar se hacen con el candado (si está ocupado, se revisa en la próxima visita)
function refConCandado_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return;
  try { fn(); } finally { lock.releaseLock(); }
}
function refAvisar_(cli, asunto, texto) {
  if (!cli || !cli.correo) return;
  try {
    var inl = {}, bC = logoBlob_("contax-logo.png", "contax.png"), bN = logoBlob_("nummeros-firma.png", "nummeros.png");
    if (bC) inl.logoContax = bC; if (bN) inl.logoNummeros = bN;
    GmailApp.sendEmail(cli.correo, asunto, texto, { name: EMPRESA.nombre, replyTo: EMPRESA.correo, htmlBody: correoAvisoHTML_({ asunto: asunto, texto: texto }, !!bC, !!bN), inlineImages: inl });
  } catch (e) { console.error(e); }
}
// Lo que ve el cliente de su billetera (pasarela y portal)
function refResumen_(nit, cli, conDetalle) {
  var refs = conDetalle ? refPendientesDe_(nit) : null;   // primero: si algún referido ya cumplió, su premio entra a la billetera
  var b = pasBilletera_(nit, cli), o = { codigo: refCodigo_(cli), saldoRef: b.saldoRef, saldoCash: b.saldoCash, cashUsable: b.cashUsable, retenido: b.retenido,
    pctRef: REF_PCT, pctCash: CASH_PCT, cashCongelado: b.saldoCash > 0 && b.cashUsable === 0 };
  if (conDetalle) {
    o.movs = (b.movs || []).slice(0, 40);
    o.referidos = refs.map(function (r) { return { nombre: r.nombreNuevo, estado: r.estado, premio: r.premio, fecha: String(r.fechaPrimerPago || r.fechaRegistro || "").slice(0, 10) }; });
    o.retiros = fsQuery_("retiros", [["nit", "EQUAL", nit]], 30).map(function (x) { return { monto: x.data.monto, estado: x.data.estado, fecha: String(x.data.fechaISO || "").slice(0, 10) }; });
  }
  return o;
}
// "Quiero ser cliente": deja sus datos (y el código de quien lo refirió) para que el equipo lo registre
function pasProspecto(d) {
  var nit = String(d.nit || "").replace(/\D/g, ""), nombre = String(d.nombre || "").trim().replace(/\s+/g, " ").toUpperCase().slice(0, 120), cel = String(d.celular || "").replace(/\D/g, "").slice(0, 12);
  if (nit.length < 5) return { ok: false, error: "Escribe un NIT válido." };
  if (nombre.split(" ").length < 2) return { ok: false, error: "Escribe tu nombre completo." };
  if (cel.length < 7) return { ok: false, error: "Escribe tu número de celular." };
  if (pasClienteCache_(nit)) return { ok: false, error: "Ese NIT ya es cliente de CONTAX. Vuelve atrás e ingresa con tu NIT." };
  var id = refNorm_(d.ref), r = id ? pasClientePorCodigo_(id) : null;
  if (d.ref && !r) return { ok: false, error: "No encontramos ese código de referido. Revísalo o déjalo vacío." };
  fsUpsert_("prospectos/" + nit, { nit: nit, nombre: nombre, celular: cel, codigo: r ? REF_PREFIJO + id : "", nombreRef: r ? r.nombre : "", estado: "nuevo", fechaISO: new Date().toISOString(), _upd: Date.now() });
  if (r) fsUpsert_("referidos/" + nit, { nitNuevo: nit, nombreNuevo: nombre, codigo: REF_PREFIJO + id, nitRef: r.nitBuscado, nombreRef: r.nombre, estado: "registrado", fechaRegistro: new Date().toISOString(), _upd: Date.now() });
  return { ok: true, conCodigo: !!r, nombreRef: r ? r.nombre : "" };
}
// Portal: pedir el retiro en efectivo del saldo de referidos (el equipo lo paga y lo marca en el Panel)
function portalRetiro_(nit, d) {
  var monto = refR2_(d.monto), cli = pasClienteCache_(nit);
  if (!(monto > 0)) return { ok: false, error: "Escribe cuánto quieres retirar." };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var b = pasBilletera_(nit, cli);
    if (monto > b.saldoRef) return { ok: false, error: "Tu saldo de referidos es Bs " + pasFmt_(b.saldoRef) + "." };
    billeteraMover_(nit, cli && cli.nombre, { ref: -monto, ret: monto }, "retiro", "Retiro en efectivo solicitado (en proceso)");
    fsCreate_("retiros", { nit: nit, nombre: cli ? cli.nombre : "", celular: cli ? cli.celular : "", monto: monto, cuenta: String(d.cuenta || "").slice(0, 200), estado: "pendiente", fechaISO: new Date().toISOString(), _upd: Date.now() });
  } finally { lock.releaseLock(); }
  // Historial del Panel (botón «Portal del Cliente»)
  try { tgAvisar_("retiros", "💸 <b>Pedido de retiro de billetera</b>\n👤 " + tgEsc_(cli ? cli.nombre : nit) + " · NIT " + tgEsc_(nit) + (cli && cli.celular ? " · " + tgEsc_(cli.celular) : "") + "\n💵 Bs " + pasFmt_(monto) + (d.cuenta ? "\n🏦 " + tgEsc_(String(d.cuenta).slice(0, 200)) : "") + "\nSe paga en Panel → Pasarela → Premios."); } catch (e) { console.error(e); }
  try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "retiro_solicitado", nombre: cli ? cli.nombre : nit, detalle: "Pidió retirar Bs " + pasFmt_(monto) + " de su billetera (NIT " + nit + ")", porUid: "portal", porNombre: "Portal del Cliente" }); } catch (e) {}
  return { ok: true, billetera: refResumen_(nit, cli, true) };
}
// ---- Panel (Pasarela → Premios): referidos, billeteras, retiros y prospectos ----
function fsListar_(coll, max) {
  var out = [], tk = "";
  do {
    var r = fsReq_(fsBase_() + "/" + coll + "?pageSize=300" + (tk ? "&pageToken=" + encodeURIComponent(tk) : "")) || {};
    (r.documents || []).forEach(function (x) { var o = fsDec_(x.fields || {}); o._id = x.name.split("/").pop(); out.push(o); });
    tk = r.nextPageToken || "";
  } while (tk && out.length < (max || 3000));
  return out;
}
function admReferidos_() {
  var refs = fsListar_("referidos"), rev = 0;
  refConCandado_(function () {
    refs.forEach(function (r) { if (r.estado === "primer_pago" && rev < 25) { rev++; try { if (refRevisar_(r.nitNuevo)) r.estado = "liberado"; } catch (e) { console.error(e); } } });
  });
  var bill = fsListar_("billetera").map(function (b) { return { nit: b._id, nombre: b.nombre, saldoRef: refR2_(b.saldoRef), saldoCash: refR2_(b.saldoCash), retenido: refR2_(b.retenido), inactivoDesde: b.inactivoDesde || "", movs: (b.movs || []).slice(0, 15) }; });
  return { ok: true, referidos: refs, billeteras: bill, retiros: fsListar_("retiros"), prospectos: fsListar_("prospectos"), pctRef: REF_PCT, pctCash: CASH_PCT };
}
function admRetiro_(yo, d) {
  var r = fsGet_("retiros/" + d.id);
  if (!r || r.estado !== "pendiente") return { ok: false, error: "Ese retiro ya fue atendido." };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (d.accion === "pagado") billeteraMover_(r.nit, r.nombre, { ret: -r.monto }, "retiro", "Retiro en efectivo pagado por " + yo.nombre);
    else billeteraMover_(r.nit, r.nombre, { ret: -r.monto, ref: r.monto }, "ajuste", "Retiro rechazado: " + String(d.motivo || "sin motivo") + " (el saldo vuelve a tu billetera)");
    fsUpsert_("retiros/" + d.id, { estado: d.accion === "pagado" ? "pagado" : "rechazado", atendidoPor: yo.nombre, atendidoISO: new Date().toISOString(), motivo: String(d.motivo || ""), _upd: Date.now() });
  } finally { lock.releaseLock(); }
  try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: d.accion === "pagado" ? "retiro_pagado" : "retiro_rechazado", nombre: r.nombre || r.nit, detalle: "Retiro de Bs " + pasFmt_(r.monto) + (d.accion === "pagado" ? " pagado" : " rechazado: " + String(d.motivo || "sin motivo")), porUid: yo.uid || "", porNombre: yo.nombre || "" }); } catch (e) {}
  if (d.accion === "pagado") refAvisar_(pasClienteCache_(r.nit), "Tu retiro de Bs " + pasFmt_(r.monto) + " fue pagado", "Hola " + r.nombre + ":\n\nYa te pagamos el retiro de Bs " + pasFmt_(r.monto) + " de tu billetera CONTAX.\n\n¡Gracias por recomendarnos!");
  return { ok: true };
}
function admBilleteraAjuste_(yo, d) {
  var nit = String(d.nit || "").replace(/\D/g, ""), m = refR2_(d.monto);
  if (!nit || !m) return { ok: false, error: "Falta el NIT o el monto." };
  var cli = pasClienteCache_(nit), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { billeteraMover_(nit, cli && cli.nombre, d.tipo === "cash" ? { cash: m } : { ref: m }, "ajuste", "Ajuste de " + yo.nombre + ": " + String(d.motivo || "").slice(0, 120)); }
  finally { lock.releaseLock(); }
  try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "billetera_ajuste", nombre: (cli && cli.nombre) || nit, detalle: (m > 0 ? "+" : "") + "Bs " + pasFmt_(m) + (d.tipo === "cash" ? " de cashback" : " de referidos") + " · " + String(d.motivo || "").slice(0, 120), porUid: yo.uid || "", porNombre: yo.nombre || "" }); } catch (e) {}
  return { ok: true };
}
function admRefAsignar_(yo, d) {
  var nit = String(d.nit || "").replace(/\D/g, ""), id = refNorm_(d.codigo);
  if (!nit) return { ok: false, error: "Falta el NIT del cliente nuevo." };
  if (d.anular === true) { fsUpsert_("referidos/" + nit, { estado: "anulado", anuladoPor: yo.nombre, _upd: Date.now() }); return { ok: true }; }
  var r = id ? pasClientePorCodigo_(id) : null;
  if (!r) return { ok: false, error: "No encontramos ese código." };
  if (r.nitBuscado === nit) return { ok: false, error: "No puede referirse a sí mismo." };
  var actual = fsGet_("referidos/" + nit);
  if (actual && (actual.estado === "primer_pago" || actual.estado === "liberado")) return { ok: false, error: "Ese cliente ya pagó con un código." };
  var cli = pasClienteCache_(nit);
  fsUpsert_("referidos/" + nit, { nitNuevo: nit, nombreNuevo: cli ? cli.nombre : String(d.nombre || ""), codigo: REF_PREFIJO + id, nitRef: r.nitBuscado, nombreRef: r.nombre, estado: "registrado", asignadoPor: yo.nombre, fechaRegistro: new Date().toISOString(), _upd: Date.now() });
  if (d.prospecto) fsUpsert_("prospectos/" + nit, { estado: "registrado", _upd: Date.now() });
  return { ok: true };
}

// Recepción manual del Panel (antes de guardar): ¿este NIT puede pagar con código de referido?
// Sin código escrito usa el que quedó registrado (asignado a mano o «Quiero ser cliente»).
function admRefValidar_(d) {
  var nit = String(d.nit || "").replace(/\D/g, "");
  if (!nit) return { ok: false, error: "Falta el NIT del cliente." };
  var rf = refAplicable_(nit, String(d.codigo || "").trim());
  if (rf.ref) return { ok: true, ref: rf.ref, pct: REF_PCT };
  return { ok: true, ref: null, error: rf.error || "" };
}
// Recepción manual del Panel (después de guardar una declaración):
// - con código: queda como referido con su 1er pago (el premio = precio normal del servicio);
// - sin código: si es un referido que ya tiene 2 meses pagados, el premio pasa ya a la billetera de quien lo refirió.
function admRefRecep_(yo, d) {
  var nit = String(d.nit || "").replace(/\D/g, ""), id = refNorm_(d.codigo);
  if (!nit) return { ok: false, error: "Falta el NIT." };
  if (!id) {
    var liberado = false;
    refConCandado_(function () { try { liberado = refRevisar_(nit); } catch (e) { console.error(e); } });
    var dl = liberado ? fsGet_("referidos/" + nit) : null;
    return { ok: true, liberado: liberado, premio: dl ? dl.premio : 0, nombreRef: dl ? dl.nombreRef : "" };
  }
  var actual = fsGet_("referidos/" + nit);
  if (actual && (actual.estado === "primer_pago" || actual.estado === "liberado")) return { ok: false, error: "Ese cliente ya pagó con un código de referido." };
  if (pasAntiguedad_(nit).pagos > 1) return { ok: false, error: "El código de referido es solo para el primer pago de un cliente nuevo." };
  var r = pasClientePorCodigo_(id);
  if (!r || !pasPermitido_(r)) return { ok: false, error: "No encontramos ese código." };
  if (r.nitBuscado === nit) return { ok: false, error: "No puede referirse a sí mismo." };
  var cli = pasClienteCache_(nit), premio = refR2_(d.premio), nombre = cli ? cli.nombre : String(d.nombre || "");
  if (!(premio > 0)) return { ok: false, error: "Falta el precio normal del servicio." };
  fsUpsert_("referidos/" + nit, { nitNuevo: nit, nombreNuevo: nombre, codigo: REF_PREFIJO + id, nitRef: r.nitBuscado, nombreRef: r.nombre,
    estado: "primer_pago", plan: String(d.plan || ""), premio: premio, pagoNuevo: refR2_(d.importe), recPrimer: d.nroRec || "", fechaPrimerPago: new Date().toISOString(),
    origen: "panel", registradoPor: yo.nombre, _upd: Date.now() });
  refAvisar_(r, "¡Alguien usó tu código " + REF_PREFIJO + id + "!",
    "Hola " + (r.nombre || "") + ":\n\n" + nombre + " acaba de pagar su primera declaración con tu código " + REF_PREFIJO + id + ".\n\n" +
    "Cuando pague su segundo mes recibirás Bs " + pasFmt_(premio) + " en tu billetera CONTAX. Puedes usarlos para pagar tus servicios o pedir el retiro en efectivo.\n\n¡Gracias por recomendarnos!");
  return { ok: true, registrado: true, nombreRef: r.nombre, premio: premio };
}

// ---------------- Mes de cumpleaños sin cobro (Plan Estándar y Premium) ----------------
// El beneficio está activo mientras el Plan Estándar lo anuncie en sus beneficios ("Mes de tu cumpleaños sin cobro").
function pasCumpleActivo_(c) {
  var b = Object.assign({}, PAS_DEF.beneficios, (c || pasCfg()).beneficios || {});
  return (b.estandar || []).some(function (t) { return /cumplea/i.test(String(t)); });
}
// Una vez al año: por NIT y por número de documento (así no sirve el mismo carnet con otro NIT)
function pasCumpleUsado_(nit, doc, anio) {
  if (fsQuery_("recepciones", [["cumpleAnio", "EQUAL", anio], ["nit", "EQUAL", nit]], 1).length) return true;
  return !!doc && fsQuery_("recepciones", [["cumpleAnio", "EQUAL", anio], ["cumpleDoc", "EQUAL", doc]], 1).length > 0;
}
function pasNacISO_(t) {
  var m = String(t || "").match(/(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{4})/);
  if (!m) { var m2 = String(t || "").match(/(\d{4})-(\d{2})-(\d{2})/); return m2 ? { d: Number(m2[3]), m: Number(m2[2]), y: Number(m2[1]) } : null; }
  return { d: Number(m[1]), m: Number(m[2]), y: Number(m[3]) };
}
function pasNacTxt_(n) { return ("0" + n.d).slice(-2) + "/" + ("0" + n.m).slice(-2) + "/" + n.y; }
// La fecha de nacimiento leída queda en la Base de Datos (solo si estaba vacía)
function pasGuardarNacimiento_(cli, fechaNac) {
  if (!cli || !cli.docId || cli.nacimiento) return;
  var campo = cli.campoNac || NAC_CAMPO, f = {}; f[campo] = { stringValue: fechaNac }; f._upd = { integerValue: String(Date.now()) };
  fsReq_(fsBase_() + "/bdclientes/" + cli.docId + "?updateMask.fieldPaths=" + encodeURIComponent(fsCampo_(campo)) + "&updateMask.fieldPaths=_upd", "patch", { fields: f });
  try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "fecha_nacimiento", nombre: cli.nombre, estadoAnterior: "", estadoNuevo: fechaNac, porUid: "pasarela", porNombre: "Pasarela de pagos", detalle: "Leída del documento al pedir el beneficio de cumpleaños" }); } catch (e) {}
  CacheService.getScriptCache().remove("cli_" + String(cli.nitBuscado || ""));
}
function pasCumple(d) {
  var nit = String(d.nit || "").replace(/\D/g, ""), c = pasCfg(), hoy = pasHoy_();
  var no = function (t) { return { ok: true, aprobado: false, motivo: t }; };
  if (!pasCumpleActivo_(c)) return no("El beneficio de cumpleaños no está disponible en este momento.");
  var cli = pasClienteCache_(nit);
  if (!cli || cli.externo || !pasPermitido_(cli)) return no("El beneficio de cumpleaños es solo para clientes de CONTAX.");
  if (d.servicio !== "decl") return no("El beneficio de cumpleaños es para la declaración mensual.");
  var cot = pasCotizar(d);
  if (!cot.ok) return cot;
  if (cot.multi) return no("El mes de cumpleaños sin cobro es para pagar un solo mes. Puedes pagar normalmente con el QR.");
  if (cot.plan !== "estandar" && cot.plan !== "premium") return no("El mes de cumpleaños sin cobro es del Plan Estándar y del Plan Premium.");
  if (d.aceptaTerminos !== true) return { ok: false, error: "Debes leer y aceptar los términos y condiciones del servicio." };
  var ant = pasAntiguedad_(nit);
  if (!ant.cumple) return no("El mes de cumpleaños sin cobro es para clientes con al menos " + ant.requeridos + " meses pagados con CONTAX (no hace falta que sean seguidos). Llevas " + ant.pagos + (ant.pagos === 1 ? " mes" : " meses") + ". Puedes pagar normalmente con el QR.");
  if (pasCumpleUsado_(nit, "", hoy.anio)) return no("Ya usaste tu mes de cumpleaños sin cobro este año. Puedes pagar normalmente con el QR.");
  var img = String(d.imagen || "");
  var esPdf = img.indexOf("data:application/pdf;base64,") === 0;
  if (img.indexOf("data:image/") !== 0 && !esPdf) return { ok: false, error: "Sube una foto o un PDF de tu C.I. o de tu licencia de conducir." };
  if (img.length > 3500000) return { ok: false, error: esPdf ? "El PDF es muy pesado (máximo 2,5 MB). Sube una foto del documento." : "La foto es muy pesada. Toma una más pequeña." };
  var lect = pasIALeer_(img, "Eres un asistente en Bolivia. La imagen (o el PDF) debería ser una cédula de identidad (C.I.) o una licencia de conducir boliviana. " +
    "Responde ÚNICAMENTE con un JSON válido con estas claves exactas: " +
    '{"esDocumento":false,"tipoDoc":"","numeroDoc":"","nombre":"","fechaNacimiento":"","legible":false,"pareceEditado":false}. ' +
    "esDocumento=true solo si es un C.I. o una licencia de conducir real (no una captura de otra cosa). tipoDoc: \"CI\" o \"LICENCIA\". numeroDoc = número de C.I. o de la licencia (solo el número, sin extensión ni complemento). " +
    "nombre = nombres y apellidos completos. fechaNacimiento en formato dd/mm/aaaa. legible=true solo si la fecha de nacimiento se lee con total claridad. " +
    "pareceEditado=true si ves señales de que la imagen fue alterada o es una pantalla con otra imagen (un PDF escaneado o una foto del documento dentro de un PDF es normal, no es alteración). Si un dato no aparece, cadena vacía.", "Documento");
  if (lect.error) return no(lect.error === "ia_no_disponible" ? "No pudimos revisar tu documento en este momento. Intenta en unos minutos o paga normalmente con el QR." : "No pudimos leer tu documento. Toma otra foto clara, sin reflejos y con la fecha de nacimiento visible.");
  var x = lect.data || {}, nac = pasNacISO_(x.fechaNacimiento);
  if (!x.esDocumento) return no("La foto no parece un C.I. ni una licencia de conducir. Toma una foto del documento completo.");
  if (x.pareceEditado) return no("No pudimos validar tu documento. Toma una foto directa del documento original (no de una pantalla).");
  if (!x.legible || !nac || nac.m < 1 || nac.m > 12 || nac.d < 1 || nac.d > 31 || nac.y < 1920 || nac.y > hoy.anio - 14) return no("No se lee bien tu fecha de nacimiento. Toma otra foto clara, sin reflejos.");
  // El nombre del documento debe coincidir con el del cliente (al menos 2 palabras)
  var norm = function (t) { return String(t || "").toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Z ]+/g, " ").trim().split(/\s+/).filter(function (w) { return w.length >= 3; }); };
  var pCli = norm(cli.nombre), pDoc = norm(x.nombre), comunes = pCli.filter(function (w) { return pDoc.indexOf(w) >= 0; }).length;
  if (comunes < Math.min(2, pCli.length)) return no("El nombre del documento no coincide con el titular de este NIT. El beneficio es solo para el titular.");
  var fechaNac = pasNacTxt_(nac);
  // Si ya teníamos su fecha de nacimiento, debe ser la misma
  var guardada = pasNacISO_(cli.nacimiento);
  if (guardada && (guardada.d !== nac.d || guardada.m !== nac.m || guardada.y !== nac.y)) return no("La fecha de nacimiento no coincide con la registrada en CONTAX. Escríbenos por WhatsApp.");
  // Vale en el mes del cumpleaños (al pagar ese mes) o al mes siguiente (cuando se declara el mes del cumpleaños).
  // anioCu = año de ESE cumpleaños, así un cumpleaños de diciembre no se cobra dos veces (diciembre y enero).
  var perM = cot.periodo && Number(cot.periodo.mes), perA = cot.periodo && Number(cot.periodo.anio), anioCu;
  if (nac.m === hoy.mes) anioCu = hoy.anio;
  else if (nac.m === perM && perA) anioCu = perA;
  else return no("Según tu documento, tu cumpleaños es en " + PAS_MESES[nac.m - 1].toLowerCase() + ". El beneficio se pide al pagar en el mes de tu cumpleaños o al pagar la declaración de ese mes.");
  var doc = String(x.numeroDoc || "").toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (pasCumpleUsado_(nit, doc, anioCu)) return no("Ya usaste el beneficio de este cumpleaños. Puedes pagar normalmente con el QR.");
  var precioNormal = cot.monto;
  cot.monto = 0; cot.resumen += " · Mes de tu cumpleaños (sin cobro)";
  var token = Utilities.getUuid();
  pasCachePut_("v_" + token, { nit: nit, cot: cot, x: {}, motivos: [], aprobado: true, img: img,
    cumple: { anio: anioCu, doc: doc, tipoDoc: x.tipoDoc === "LICENCIA" ? "Licencia" : "C.I.", fechaNac: fechaNac, nombreDoc: String(x.nombre || "").slice(0, 120), precioNormal: precioNormal } }, 1800);
  var r = pasConfirmar(token);
  if (r.ok) r.aprobado = true;
  return r;
}
// ---------------- Premios (fijos y al azar) ----------------
// Azar: para cada premio se sortean de antemano N posiciones ganadoras entre los próximos M pagos que califican.
// Nadie conoce las posiciones; cuando se completan los M pagos, se sortea una nueva ronda.
function pasPremiosGanados_(cot) {
  var c = pasCfg(), props = PropertiesService.getScriptProperties(), out = [];
  (c.premios || []).forEach(function (p) {
    if (p.activo === false) return;
    if (p.servicio && p.servicio !== "todos" && p.servicio !== cot.tipo && !(p.servicio === "decl" && cot.tipo === "declaracion") && !(p.servicio === "fact" && cot.tipo === "facturacion")) return;
    if (p.fase && !(cot.tipo === "eeff" && Number(cot.cupo) === Number(p.fase))) return;
    if (p.plan && p.plan !== cot.plan) return;
    if (p.tipo !== "azar") { out.push({ id: p.id, nombre: p.nombre, descripcion: p.descripcion || "", tipo: "fijo" }); return; }
    var k = "prem_" + p.id, st = null; try { st = JSON.parse(props.getProperty(k) || "null"); } catch (e) {}
    var M = Math.max(1, Number(p.entre) || 1), N = Math.min(M, Math.max(1, Number(p.ganadores) || 1));
    if (!st || st.M !== M || st.N !== N || st.n >= M) {
      var pos = [], nums = []; for (var i = 1; i <= M; i++) nums.push(i);
      for (var j = 0; j < N; j++) pos.push(nums.splice(Math.floor(Math.random() * nums.length), 1)[0]);
      st = { M: M, N: N, n: 0, ronda: (st && st.ronda ? st.ronda + 1 : 1), pos: pos };
    }
    st.n++;
    if (st.pos.indexOf(st.n) >= 0) out.push({ id: p.id, nombre: p.nombre, descripcion: p.descripcion || "", tipo: "azar", ronda: st.ronda });
    props.setProperty(k, JSON.stringify(st));
  });
  return out;
}
// Cliente Inactivo que paga y se aprueba → vuelve a ACTIVO, y queda en Movimientos como hecho por la pasarela
function pasReactivar_(cli, cot) {
  var g = pasGrupoEstado_(cli.estado);
  if (g !== "inactivo" && g !== "susc_inact") return;
  var nuevo = "ACTIVO";   // Panel v165: solo hay 4 estados (ACTIVO, CLIENTE INACTIVO, INACTIVO SOLICITADO, LISTA NEGRA)
  var campo = cli.campoEstado || "20. Estado Usuario";
  var f = {}; f[campo] = { stringValue: nuevo }; f._upd = { integerValue: String(Date.now()) };
  fsReq_(fsBase_() + "/bdclientes/" + cli.docId + "?updateMask.fieldPaths=" + encodeURIComponent(fsCampo_(campo)) + "&updateMask.fieldPaths=_upd", "patch", { fields: f });
  fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "cambio_estado", nombre: cli.nombre, estadoAnterior: cli.estado, estadoNuevo: nuevo,
                       porUid: "pasarela", porNombre: "Pasarela de pagos", detalle: "Reactivado al pagar " + cot.resumen });
  CacheService.getScriptCache().remove("cli_" + String(cli.nitBuscado || ""));
}
// Archivos de los no clientes: "NUMMEROS · No clientes/<NIT> · nombre"
function pasGuardarNoCli_(nit, nombre, dataUrl, archivo) {
  var raizN = "NUMMEROS · Balance Independiente", it = DriveApp.getFoldersByName(raizN);
  var raiz = it.hasNext() ? it.next() : DriveApp.createFolder(raizN);
  var fi = raiz.getFoldersByName(nit + " · " + String(nombre || "").slice(0, 60)), f = fi.hasNext() ? fi.next() : raiz.createFolder(nit + " · " + String(nombre || "").slice(0, 60));
  var mime = (dataUrl.match(/^data:([^;]+);base64,/) || [])[1] || "image/jpeg";
  var ext = mime === "application/pdf" ? ".pdf" : mime.indexOf("png") >= 0 ? ".png" : ".jpg";
  return f.createFile(Utilities.newBlob(Utilities.base64Decode(dataUrl.replace(/^data:[^;]+;base64,/, "")), mime, archivo + ext)).getUrl();
}
function pasGuardarDrive_(dataUrl, nombre) {
  var it = DriveApp.getFoldersByName(PAS.carpetaDrive);
  var carpeta = it.hasNext() ? it.next() : DriveApp.createFolder(PAS.carpetaDrive);
  var mime = (dataUrl.match(/^data:([^;]+);base64,/) || [])[1] || "image/jpeg";
  var blob = Utilities.newBlob(Utilities.base64Decode(dataUrl.replace(/^data:[^;]+;base64,/, "")), mime, nombre + (mime === "application/pdf" ? ".pdf" : mime.indexOf("png") >= 0 ? ".png" : ".jpg"));
  return carpeta.createFile(blob).getUrl();
}

// ---------------- Utilidades ----------------
function pasNum_(v) {
  var s = String(v == null ? "" : v).replace(/[^0-9.,-]/g, "");
  if (!s) return 0;
  var c = s.lastIndexOf(","), p = s.lastIndexOf(".");
  if (c > -1 && p > -1) s = c > p ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  else if (c > -1) s = (s.length - c - 1) <= 2 ? s.replace(",", ".") : s.replace(/,/g, "");
  var n = parseFloat(s); return isNaN(n) ? 0 : n;
}
function pasFmt_(n) { return (Math.round(Number(n) * 100) / 100).toFixed(2).replace(".", ","); }
function pasFecha_(t) {
  t = String(t || "").trim();
  var m = t.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/); if (m) return m[1] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[3]).slice(-2);
  m = t.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})/); if (m) { var y = m[3].length === 2 ? "20" + m[3] : m[3]; return y + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[1]).slice(-2); }
  return "";
}
function pasCache_(k) {
  var c = CacheService.getScriptCache(), n = c.get(k + "_n");
  if (!n) { var v = c.get(k); return v ? JSON.parse(v) : null; }
  var keys = []; for (var i = 0; i < Number(n); i++) keys.push(k + "_p" + i);
  var got = c.getAll(keys), s = keys.map(function (x) { return got[x] || ""; }).join("");
  try { return JSON.parse(s); } catch (e) { return null; }
}
function pasCacheDel_(k) { try { CacheService.getScriptCache().remove(k); } catch (e) {} }
function pasCachePut_(k, v, seg) {
  var s = JSON.stringify(v), c = CacheService.getScriptCache();
  if (s.length < 95000) { c.put(k, s, seg); return; }
  // Valores grandes (la imagen del comprobante): se guardan en trozos
  var n = Math.ceil(s.length / 90000), parts = {};
  for (var i = 0; i < n; i++) parts[k + "_p" + i] = s.substr(i * 90000, 90000);
  c.putAll(parts, seg); c.put(k + "_n", String(n), seg);
}

// ---------------- Firestore (REST con el permiso de la cuenta del script) ----------------
function fsBase_() { return "https://firestore.googleapis.com/v1/projects/" + PAS.proyecto + "/databases/(default)/documents"; }
function fsReq_(url, method, payload) {
  var opt = { method: method || "get", muteHttpExceptions: true, contentType: "application/json",
              headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken(), "x-goog-user-project": PAS.proyecto } };
  if (payload) opt.payload = JSON.stringify(payload);
  var r = UrlFetchApp.fetch(url, opt), code = r.getResponseCode();
  if (code === 404) return null;
  if (code >= 300) throw new Error("Firestore " + code + ": " + r.getContentText().slice(0, 300));
  return JSON.parse(r.getContentText() || "{}");
}
// Crea o actualiza solo los campos indicados de un documento
function fsUpsert_(path, obj) {
  var q = Object.keys(obj).map(function (k) { return "updateMask.fieldPaths=" + encodeURIComponent(fsCampo_(k)); }).join("&");
  return fsReq_(fsBase_() + "/" + path + "?" + q, "patch", { fields: fsEnc_(obj).mapValue.fields });
}
function fsGet_(path) { var d = fsReq_(fsBase_() + "/" + path); return d ? fsDec_(d.fields || {}) : null; }
function fsCreate_(coll, obj) { return fsReq_(fsBase_() + "/" + coll, "post", { fields: fsEnc_(obj).mapValue.fields }); }
function fsCampo_(f) { return /^[A-Za-z_][A-Za-z_0-9]*(\.[A-Za-z_][A-Za-z_0-9]*)*$/.test(f) ? f : "`" + String(f).replace(/`/g, "\\`") + "`"; }
function fsFiltros_(filtros) {
  var fs = filtros.map(function (x) { return { fieldFilter: { field: { fieldPath: fsCampo_(x[0]) }, op: x[1], value: fsEnc_(x[2]) } }; });
  return fs.length === 1 ? fs[0] : { compositeFilter: { op: "AND", filters: fs } };
}
function fsQuery_(coll, filtros, lim) {
  var q = { structuredQuery: { from: [{ collectionId: coll }], where: fsFiltros_(filtros), limit: lim || 10 } };
  var res = fsReq_(fsBase_() + ":runQuery", "post", q) || [];
  return res.filter(function (x) { return x.document; }).map(function (x) { return { id: x.document.name.split("/").pop(), data: fsDec_(x.document.fields || {}) }; });
}
function fsCount_(coll, filtros) {
  var q = { structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: coll }], where: fsFiltros_(filtros) }, aggregations: [{ alias: "n", count: {} }] } };
  var res = fsReq_(fsBase_() + ":runAggregationQuery", "post", q) || [];
  var r = res[0] && res[0].result && res[0].result.aggregateFields && res[0].result.aggregateFields.n;
  return r ? Number(r.integerValue || 0) : 0;
}
// Contador atómico en config/app (igual que la numeración del panel: devuelve el número a usar)
function fsContador_(campo, base) {
  var doc = "projects/" + PAS.proyecto + "/databases/(default)/documents/config/app";
  var r = fsReq_(fsBase_() + ":commit", "post", { writes: [{ transform: { document: doc, fieldTransforms: [{ fieldPath: campo, increment: { integerValue: "1" } }] } }] });
  var v = r.writeResults[0].transformResults[0];
  var nuevo = Number(v.integerValue != null ? v.integerValue : v.doubleValue);
  if (nuevo <= 1) { // el campo no existía: arranca desde la base
    fsReq_(fsBase_() + ":commit", "post", { writes: [{ update: { name: doc, fields: (function () { var f = {}; f[campo] = { integerValue: String(base + 1) }; return f; })() }, updateMask: { fieldPaths: [campo] } }] });
    return base;
  }
  return nuevo - 1;
}
function fsEnc_(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === "string") return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(fsEnc_) } };
  var f = {}; for (var k in v) f[k] = fsEnc_(v[k]);
  return { mapValue: { fields: f } };
}
function fsDec1_(x) {
  if (!x) return null;
  if ("stringValue" in x) return x.stringValue;
  if ("integerValue" in x) return Number(x.integerValue);
  if ("doubleValue" in x) return x.doubleValue;
  if ("booleanValue" in x) return x.booleanValue;
  if ("nullValue" in x) return null;
  if ("timestampValue" in x) return x.timestampValue;
  if ("arrayValue" in x) return (x.arrayValue.values || []).map(fsDec1_);
  if ("mapValue" in x) return fsDec_(x.mapValue.fields || {});
  return null;
}
function fsDec_(fields) { var o = {}; for (var k in fields) o[k] = fsDec1_(fields[k]); return o; }

// Prueba manual desde el editor: ejecuta esta función y revisa el registro
function probarPasarela() {
  Logger.log(JSON.stringify(pasConfigPublica()));
}

// =====================================================================
//  ADMINISTRACIÓN DE USUARIOS (desde el panel, solo Admin)
//  El panel envía el "idToken" de quien está conectado; aquí se verifica
//  con Google que sea un usuario Admin activo antes de cambiar nada.
// =====================================================================
var ADM_API_KEY = "AIzaSyBPUgVMi3IQCow6pJiQwaC-WsH_mMf_arI"; // clave web pública de Firebase (la misma de config.js)
function adminHandle(d) {
  try {
    if (d.action === "admin_reservas") { admVerificar_(d.idToken, true); return admReservas_(); }
    if (d.action === "admin_docs_cliente") { admVerificar_(d.idToken, true); return admDocsCliente_(d.nit); }
    if (d.action === "admin_correo_masivo") return admCorreoMasivo_(admVerificar_(d.idToken, true), d);
    if (d.action === "admin_portal_token") {
      var yoP = admVerificar_(d.idToken, true), nitP = String(d.nit || "").replace(/\D/g, "");
      if (!pasClienteCache_(nitP)) return { ok: false, error: "No encontramos ese NIT en la Base de Datos." };
      var tkP = Utilities.getUuid() + Utilities.getUuid().slice(0, 8);
      pasCachePut_("ps_" + tkP, { nit: nitP, t: Date.now(), staff: yoP.nombre || "CONTAX" }, 7200);
      try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "portal_vista_staff", nombre: nitP, detalle: yoP.nombre + " abrió el Portal del Cliente del NIT " + nitP, porUid: yoP.uid, porNombre: yoP.nombre }); } catch (e) {}
      return { ok: true, token: tkP };
    }
    if (/^rrhh_/.test(d.action)) return rrhhHandle_(d);   // RRHH NUMMEROS (puente 78)
    if (d.action === "admin_ctrl_sesion") return ctrlSesion_(d.idToken, d.reponer === true);   // CONTROL: entrar con el usuario del panel
    if (d.action === "admin_ctrl_hoja") return ctrlHoja_(d.idToken, d.hoja);                   // CONTROL: leer BDYango / pagos de Google Sheets
    if (/^admin_doc[pv]_/.test(d.action)) return docpHandle_(admVerificar_(d.idToken, true), d);   // Documentos personales (v62)
    if (d.action === "admin_referidos") { admVerificar_(d.idToken, true); return admReferidos_(); }
    if (d.action === "admin_telegram") { var yoT = admVerificar_(d.idToken, false); d._yo = yoT.nombre; return admTelegram_(d); }
    if (d.action === "admin_tg_masivo") return admTgMasivo_(admVerificar_(d.idToken, true), d);
    if (d.action === "admin_tgc_aviso") { admVerificar_(d.idToken, true); return admTgcAviso_(d); }
    if (d.action === "admin_tgcobros") { return admTgCobros_(d, admVerificar_(d.idToken, true)); }
    if (d.action === "admin_ref_asignar") return admRefAsignar_(admVerificar_(d.idToken, true), d);
    if (d.action === "admin_ref_validar") { admVerificar_(d.idToken, true); return admRefValidar_(d); }
    if (d.action === "admin_ref_recep") return admRefRecep_(admVerificar_(d.idToken, true), d);
    var yo = admVerificar_(d.idToken);   // de aquí para abajo: solo Admin
    if (d.action === "admin_retiro") return admRetiro_(yo, d);
    if (d.action === "admin_billetera_ajuste") return admBilleteraAjuste_(yo, d);
    if (d.action === "admin_set_password") return admSetPassword_(yo, d.uid, d.password);
    if (d.action === "admin_ctrl_sync") return ctrlSync_(d.uid);
    return { ok: false, error: "accion_desconocida" };
  } catch (e) { console.error(e); return { ok: false, error: String(e && e.message || e) }; }
}
// Correo masivo desde Panel → Clientes: avisos a los activos o recordatorio a quienes no recepcionaron.
// Solo admin y supervisor. El panel manda los correos en grupos (máx. 40 por llamada) ya con el texto de cada cliente.
function admCorreoMasivo_(yo, d) {
  var perfil = fsGet_("users/" + yo.uid) || {};
  if (["admin", "supervisor"].indexOf(perfil.role) < 0) return { ok: false, error: "Solo un administrador o supervisor puede enviar correos masivos." };
  var lista = (d.lista || []).slice(0, 40), enviados = 0, fallidos = [];
  var inl = {}, bC = logoBlob_("contax-logo.png", "contax.png"), bN = logoBlob_("nummeros-firma.png", "nummeros.png");
  if (bC) inl.logoContax = bC; if (bN) inl.logoNummeros = bN;
  // Adjuntos que se mandan a todos (máx. 5). Con imgModo "dentro" las imágenes van DENTRO del correo
  // (donde diga {imagen} en el texto, o debajo del título); si no, todo va como archivo adjunto. Los PDF siempre van adjuntos.
  var adj = [], imgs = [], dentro = d.imgModo === "dentro";
  (d.adjuntos || []).slice(0, 5).filter(function (a) { return a && a.b64 && /^(image\/|application\/pdf)/.test(String(a.mime || "")); }).forEach(function (a) {
    var b = Utilities.newBlob(Utilities.base64Decode(a.b64), a.mime, String(a.nombre || "adjunto").slice(0, 120));
    if (dentro && /^image\//.test(a.mime)) { var cid = "adjImg" + imgs.length; inl[cid] = b; imgs.push(cid); } else adj.push(b);
  });
  for (var i = 0; i < lista.length; i++) {
    var x = lista[i] || {}, para = String(x.correo || "").trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(para)) { fallidos.push({ correo: para, error: "correo no válido" }); continue; }
    try {
      GmailApp.sendEmail(para, String(x.asunto || "Aviso de CONTAX").slice(0, 200), String(x.texto || "").replace(/\{imagen\}\n?/g, ""),
        { name: EMPRESA.nombre, replyTo: EMPRESA.correo, htmlBody: correoAvisoHTML_(x, !!bC, !!bN, imgs), inlineImages: inl, attachments: adj });
      enviados++;
    } catch (e) {
      var msg = String(e && e.message || e); fallidos.push({ correo: para, error: msg });
      if (/limit|límite|cuota|quota|too many|demasiad/i.test(msg)) return correoMasivoFin_(yo, d, enviados, fallidos, true);
    }
  }
  return correoMasivoFin_(yo, d, enviados, fallidos, false);
}
function correoMasivoFin_(yo, d, enviados, fallidos, limite) {
  if (!d.prueba) try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "correo_masivo", nombre: String(d.grupo || ""), detalle: yo.nombre + " envió «" + String(((d.lista || [])[0] || {}).asunto || "").slice(0, 120) + "» a " + enviados + " clientes", porUid: yo.uid, porNombre: yo.nombre }); } catch (e) {}
  return { ok: true, enviados: enviados, fallidos: fallidos, limite: limite };
}
function correoAvisoHTML_(x, logoC, logoN, imgs) {
  var bloque = (imgs || []).map(function (c) { return '<img src="cid:' + c + '" width="504" alt="" style="display:block;width:100%;max-width:504px;height:auto;border:0;border-radius:8px;margin:10px 0">'; }).join("");
  var t = esc(String(x.texto || "")), conMarca = bloque && t.indexOf("{imagen}") >= 0;
  if (conMarca) t = t.replace(/\{imagen\}\n?/, "\u0000").replace(/\{imagen\}\n?/g, "");   // las imágenes van donde está el primer {imagen}
  else t = t.replace(/\{imagen\}\n?/g, "");
  var cuerpo = t.replace(/\n/g, "<br>").replace("\u0000", bloque);
  return '<!doctype html><html><body style="margin:0;padding:0;background:#eef1f5">' +
  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef1f5;padding:24px 10px"><tr><td align="center">' +
  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden;font-family:\'Century Gothic\',Helvetica,Arial,sans-serif">' +
    '<tr><td align="center" style="padding:28px 24px 18px"><img src="' + (logoC ? "cid:logoContax" : LOGOS.contax) + '" width="210" alt="CONTAX" style="display:block;width:210px;max-width:70%;height:auto;border:0"></td></tr>' +
    '<tr><td style="background:' + EMPRESA.navy + ';padding:16px 24px;text-align:center"><div style="color:#ffffff;font-size:19px;font-weight:700">' + esc(String(x.asunto || "Aviso de CONTAX")) + '</div></td></tr>' +
    (bloque && !conMarca ? '<tr><td style="padding:20px 28px 0">' + bloque + '</td></tr>' : "") +
    '<tr><td style="padding:24px 28px;color:#1f2a3a;font-size:15px;line-height:1.6">' + cuerpo + '</td></tr>' +
    '<tr><td style="padding:16px 28px 24px;border-top:1px solid #e4e7ee;color:#55617a;font-size:12px;line-height:1.5;text-align:center">' +
      '<img src="' + (logoN ? "cid:logoNummeros" : LOGOS.nummeros) + '" width="120" alt="NUMMEROS by CONTAX" style="display:block;margin:0 auto 8px;width:120px;height:auto;border:0">' +
      esc(EMPRESA.nombre) + ' · Contabilidad e Impuestos · ' + esc(EMPRESA.direccion) + '<br>WhatsApp ' + esc(EMPRESA.contacto) + ' · ' + esc(EMPRESA.correo) + '</td></tr>' +
  '</table></td></tr></table></body></html>';
}
// Reservas de cupo de balance vigentes y recientes (para ver en el panel quién reservó)
function admReservas_() {
  var c = pasCfg(), g = String(c.eeffGestion || PAS_DEF.eeffGestion), res = pasReservas_(g), ahora = Date.now(), out = [];
  Object.keys(res).forEach(function (nit) {
    var r = res[nit], nom = r.cliente;
    if (!nom) { try { var cl = pasClienteCache_(nit); nom = cl ? cl.nombre : ""; } catch (e) {} }
    out.push({ nit: nit, cliente: nom || "", fase: r.fase, nombre: r.nombre || "", precio: r.precio, creado: r.creado, exp: r.exp, vigente: r.exp > ahora });
  });
  out.sort(function (a, b) { return b.creado - a.creado; });
  return { ok: true, gestion: g, reservas: out, ahora: ahora };
}
function admVerificar_(idToken, cualquierRol) {
  if (!idToken) throw new Error("Falta la sesión. Vuelve a iniciar sesión en el panel.");
  var r = UrlFetchApp.fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + ADM_API_KEY,
    { method: "post", contentType: "application/json", payload: JSON.stringify({ idToken: idToken }), muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error("Tu sesión venció. Recarga el panel e inténtalo de nuevo.");
  var u = (JSON.parse(r.getContentText()).users || [])[0];
  if (!u) throw new Error("Sesión no válida.");
  var perfil = fsGet_("users/" + u.localId) || {};
  if (perfil.active !== true) throw new Error("Tu usuario no está activo.");
  if (cualquierRol ? ["admin", "supervisor", "editor", "cajero", "lector"].indexOf(perfil.role) < 0 : perfil.role !== "admin") throw new Error(cualquierRol ? "Tu rol no puede ver esto." : "Solo un Admin puede cambiar contraseñas.");
  return { uid: u.localId, nombre: perfil.name || perfil.email || "", role: perfil.role || "" };
}
function admSetPassword_(yo, uid, password) {
  password = String(password || "");
  if (!uid) throw new Error("Falta el usuario.");
  if (password.length < 6) throw new Error("La contraseña debe tener al menos 6 caracteres.");
  var r = UrlFetchApp.fetch("https://identitytoolkit.googleapis.com/v1/projects/" + PAS.proyecto + "/accounts:update", {
    method: "post", contentType: "application/json", muteHttpExceptions: true,
    headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken(), "x-goog-user-project": PAS.proyecto },
    payload: JSON.stringify({ localId: uid, password: password })
  });
  if (r.getResponseCode() !== 200) throw new Error("Firebase no aceptó el cambio (" + r.getResponseCode() + "): " + r.getContentText().slice(0, 200));
  // Se anota en la caja privada del Admin (userPins) para poder verla desde el panel
  fsReq_(fsBase_() + "/userPins/" + uid + "?updateMask.fieldPaths=pin&updateMask.fieldPaths=updatedAtMs&updateMask.fieldPaths=updatedBy", "patch",
    { fields: fsEnc_({ pin: password, updatedAtMs: Date.now(), updatedBy: yo.nombre }).mapValue.fields });
  return { ok: true };
}


// =====================================================================
//  PORTAL DEL CLIENTE (cliente.html): el cliente entra con su NIT y su C.I.
//  y ve sus datos, declaraciones, trámites, balances, facturación y documentos.
//  Todo se lee aquí con la cuenta del script: el cliente nunca toca Firestore.
// =====================================================================
var PORTAL_SESION_SEG = 21600;   // 6 horas
var PORTAL_CARPETA = "NUMMEROS · Portal de clientes";
function portalHandle_(d) {
  var a = d.action;
  if (a === "portal_tg" || a === "portal_tg_salir") return portalTg_(d);
  if (a === "portal_login") {
    var rl = portalLogin_(d.nit, d.ci, d.correo);
    if (rl.ok && d.tgInitData) { var ut = tgcValidar_(d.tgInitData); if (ut) { tgcVincular_(ut, String(d.nit || "").replace(/\D/g, ""), rl.cliente && rl.cliente.nombre); rl.telegram = true; } }
    return rl;
  }
  var ses = portalSesionObj_(d.token), nit = ses && ses.nit;
  if (!nit) return { ok: false, sesion: false, error: "Tu sesión terminó. Vuelve a ingresar con tu correo y tu NIT." };
  if (!ses.staff) { var cA = pasClienteCache_(nit); if (!cA || pasGrupoEstado_(cA.estado) !== "activo") { pasCacheDel_("ps_" + d.token); return { ok: false, sesion: false, error: "¡Ups! El Portal de CONTAX es exclusivo para clientes activos. Si no realizaste el pago de tu suscripción mensual, no podrás acceder. Paga en nuestra pasarela o escríbenos por WhatsApp para reactivar tu servicio.", inactivo: true }; } }
  if (a === "portal_datos") { var dd = portalDatos_(nit); if (ses.staff) dd.staff = ses.staff; return dd; }
  if (a === "portal_pdf") return portalPdf_(nit, d);
  if (a === "portal_subir") return portalSubir_(nit, d);
  if (a === "portal_archivo") return portalArchivo_(nit, d.id);
  if (a === "portal_djarchivo") return portalDjArchivo_(nit, d.id);
  if (a === "portal_yango") return portalYango_(nit);
  if (a === "portal_chat") return portalChat_(nit, d);
  if (a === "portal_retiro") return ses.staff ? { ok: false, error: "El retiro lo pide el cliente desde su propio portal." } : portalRetiro_(nit, d);
  if (a === "portal_salir") { pasCacheDel_("ps_" + d.token); return { ok: true }; }
  return { ok: false, error: "accion_desconocida" };
}
function portalSesionObj_(token) { if (!token || String(token).length < 20) return null; return pasCache_("ps_" + token); }
function portalSesion_(token) { if (!token || String(token).length < 20) return ""; var s = pasCache_("ps_" + token); return s && s.nit ? s.nit : ""; }
function portalLimpiaCi_(v) { return String(v || "").toUpperCase().replace(/[^0-9A-Z]/g, ""); }
// Ingreso: usuario = correo electrónico de la BD, contraseña = NIT (no todos tienen C.I. en la BD).
// Las páginas viejas (sin «correo») siguen entrando con NIT + C.I.
function portalCorreos_(t) { return String(t || "").toLowerCase().split(/[\s,;\/]+/).filter(function (x) { return /@/.test(x); }); }
function portalLogin_(nitIn, ciIn, correoIn) {
  var nit = String(nitIn || "").replace(/\D/g, ""), ci = portalLimpiaCi_(ciIn), correo = String(correoIn || "").trim().toLowerCase(), conCorreo = correoIn != null;
  if (conCorreo ? (!/@/.test(correo) || nit.length < 5) : (nit.length < 5 || !ci)) return { ok: false, error: conCorreo ? "Escribe tu correo y tu NIT." : "Escribe tu NIT y tu C.I." };
  // Máximo 6 intentos fallidos cada 15 minutos por NIT
  var kInt = "pli_" + nit, intentos = Number(pasCache_(kInt) || 0);
  if (intentos >= 6) return { ok: false, error: "Demasiados intentos. Espera 15 minutos o escríbenos por WhatsApp." };
  var cli = pasClienteCache_(nit);
  var fallo = function () { pasCachePut_(kInt, intentos + 1, 900); return { ok: false, error: (conCorreo ? "Correo o NIT incorrectos." : "NIT o C.I. incorrectos.") + " Si no recuerdas tus datos, escríbenos por WhatsApp." }; };
  if (!cli) return fallo();
  var ok = false;
  if (conCorreo) ok = portalCorreos_(cli.correo).indexOf(correo) >= 0;
  else {
    var ciBD = portalLimpiaCi_(cli.ci), ciNum = ci.replace(/\D/g, "");
    if (ciBD) ok = ci === ciBD || (ciNum.length >= 5 && ciNum === ciBD.replace(/\D/g, ""));
    // Persona natural sin C.I. registrado: el NIT es el C.I. más 3 dígitos
    else ok = nit.length >= 8 && ciNum.length >= 5 && nit.slice(0, -3) === ciNum;
  }
  if (!ok) return fallo();
  if (pasGrupoEstado_(cli.estado) !== "activo") return { ok: false, inactivo: true, error: "¡Ups! El Portal de CONTAX es exclusivo para clientes activos. Si no realizaste el pago de tu suscripción mensual, no podrás acceder. Paga en nuestra pasarela o escríbenos por WhatsApp para reactivar tu servicio." };
  pasCacheDel_(kInt);
  var token = Utilities.getUuid() + Utilities.getUuid().slice(0, 8);
  pasCachePut_("ps_" + token, { nit: nit, t: Date.now() }, PORTAL_SESION_SEG);
  try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "portal_ingreso", nombre: cli.nombre, detalle: "Ingresó al Portal del Cliente (NIT " + nit + ")", porUid: "portal", porNombre: "Portal del Cliente" }); } catch (e) {}
  var datos = portalDatos_(nit);
  datos.token = token;
  return datos;
}
function portalRecepciones_(nit) {
  var docs = fsQuery_("recepciones", [["nit", "EQUAL", nit]], 400);
  if (/^\d+$/.test(nit)) { try { docs = docs.concat(fsQuery_("recepciones", [["nit", "EQUAL", Number(nit)]], 400)); } catch (e) {} }
  var vistos = {};
  return docs.filter(function (x) { if (vistos[x.id]) return false; vistos[x.id] = 1; var r = x.data; var pe = r.pasarela && r.pasarela.estado; return !r.eliminado && pe !== "rechazado"; })
    .map(function (x) { var r = x.data; r.id = x.id; return r; });
}
// Antigüedad del cliente: cantidad de MESES DISTINTOS con declaración o facturación pagada (no hace falta que sean
// seguidos: si un mes no pagó y al siguiente pagó los dos, cuentan los dos) y el período de su primera declaración.
var PAS_CUMPLE_MIN_PAGOS = 12;   // 1 año: 12 pagos acumulados para el mes de cumpleaños sin cobro
function pasAntiguedad_(nit, recs) {
  recs = recs || portalRecepciones_(nit);
  var meses = {}, primera = "", primeraFecha = "";
  recs.forEach(function (r) {
    var cat = portalCat_(r); if (cat !== "declaracion" && cat !== "facturacion") return;
    if ((r.pasarela && r.pasarela.estado === "revision") || r.tipoPago === "DEUDOR" || r.estadoDeuda === "con_deuda") return;
    var k = portalPeriodoKey_(r) || String(r.fechaISO || "").slice(0, 7); if (!/^\d{4}-\d{2}$/.test(k)) return;
    meses[k] = 1;
    if (cat === "declaracion" && (!primera || k < primera)) primera = k;
    var f = String(r.fechaISO || "").slice(0, 10); if (f && (!primeraFecha || f < primeraFecha)) primeraFecha = f;
  });
  if (!primera) primera = Object.keys(meses).sort()[0] || "";
  var n = Object.keys(meses).length;
  return { pagos: n, requeridos: PAS_CUMPLE_MIN_PAGOS, cumple: n >= PAS_CUMPLE_MIN_PAGOS, desde: primera,
           desdeTxt: primera ? PAS_MESES[Number(primera.slice(5)) - 1] + " " + primera.slice(0, 4) : "", primeraRecepcion: primeraFecha };
}
function portalCat_(r) {
  if (r.tipo) return r.tipo;
  var s = String((r.servicio || r.servicioNombre || "") + " " + (r.detalleServicio || "")).toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (/FACTURAC/.test(s)) return "facturacion";
  if (/BALANCE|EEFF|ESTADO FINANC|SERVICIOS CONTABLES/.test(s)) return "eeff";
  if (/TRAMITE|MATRICULA|ROE|SEPREC|ACTUALIZ/.test(s)) return "tramite";
  if (/DECLARAC|MENSUAL|DDJJ|FORM 110|RC IVA/.test(s)) return "declaracion";
  return "otro";
}
function portalEstadoDJ_(r) {
  var e = r.dj_estado;
  if (!e) e = (r.dj_fechaDeclaracion || r.dj_declaradoPor) ? "terminado" : r.dj_rcvFinalizado ? "falta_declarar" : (r.dj_rcvIniciado || r.dj_rcvPor) ? "rcv" : "pendiente";
  if (r.pasarela && r.pasarela.estado === "revision") e = "revision";
  return e;
}
function portalEstadoGen_(r) {
  if (r.pasarela && r.pasarela.estado === "revision") return "revision";
  var e = String(r.estado || "pendiente").toLowerCase();
  if (/termin|entreg|listo|complet/.test(e)) return "terminado";
  if (/proceso|curso|trabaj/.test(e)) return "proceso";
  return "pendiente";
}
// Igual que recPeriodoKey del Panel. La mayoría de las recepciones dice solo el mes («OCTUBRE», «OCTUBRE>») o un año
// corto («OCTUBRE/25»): sin año se toma el que deja el período más cerca de la fecha de recepción (hasta 1 mes adelantado).
function portalPeriodoKey_(r) {
  var m = Number(r.periodoMes) || 0, y = Number(r.periodoAnio || r.anio) || 0;
  if (m && y) return y + "-" + ("0" + m).slice(-2);
  var t = String(r.mesRecepcion || "").toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace("SETIEMBRE", "SEPTIEMBRE");
  var mm = PAS_MESES.map(function (x) { return x.toUpperCase(); }), mi = -1;
  for (var i = 0; i < 12; i++) if (t.indexOf(mm[i]) >= 0) { mi = i; break; }
  if (mi < 0) return "";
  var yy = (t.match(/20\d{2}/) || [])[0];
  if (!yy) { var c2 = t.match(/[.\/>\-\s](\d{2})\b/); if (c2) yy = "20" + c2[1]; }
  if (!yy) {
    var f = String(r.fechaISO || ""), fy = Number(f.slice(0, 4)), fm = Number(f.slice(5, 7));
    if (!fy) return "";
    var ref = fy * 12 + (fm - 1);
    yy = [fy + 1, fy, fy - 1].filter(function (c) { return c * 12 + mi <= ref + 1; })[0];
    if (!yy) return "";
  }
  return yy + "-" + ("0" + (mi + 1)).slice(-2);
}
function portalDatos_(nit) {
  var cli = pasClienteCache_(nit);
  if (!cli) return { ok: false, error: "No encontramos tus datos." };
  var recs = portalRecepciones_(nit), hoy = pasHoy_();
  var decl = [], tram = [], eeff = [], fact = [], otros = [], archDe = portalDjArchivos_(nit);
  recs.forEach(function (r) {
    var cat = portalCat_(r);
    var base = { id: r.id, fecha: r.fecha || String(r.fechaISO || "").slice(0, 10), fechaISO: r.fechaISO || "", nro: r.nroRecepcion || "", servicio: r.servicio || r.servicioNombre || "",
                 detalle: r.detalleServicio || "", periodo: r.mesRecepcion || "", importe: Number(r.importe) || 0, deuda: r.tipoPago === "DEUDOR" || r.estadoDeuda === "con_deuda" };
    if (cat === "declaracion") {
      base.key = portalPeriodoKey_(r); base.estado = portalEstadoDJ_(r);
      base.ventas = pasNum_(r.dj_totalVentas); base.compras = pasNum_(r.dj_totalCompras); base.iva = pasNum_(r.dj_ivaPagar); base.it = pasNum_(r.dj_itPagar);
      base.fechaDecl = r.dj_fechaDeclaracion || ""; base.pagoImp = r.dj_pagoImpuestos || "";
      base.archivos = archDe[r.id] || [];
      decl.push(base);
    } else {
      base.estado = portalEstadoGen_(r);
      if (cat === "eeff") { base.gestion = String(r.periodoAnio || r.anio || ""); base.balance = (r.pasarela && r.pasarela.balance) || r.balanceNombre || ""; eeff.push(base); }
      else if (cat === "facturacion") { base.key = portalPeriodoKey_(r) || String(r.fechaISO || "").slice(0, 7); fact.push(base); }
      else if (cat === "tramite") tram.push(base); else otros.push(base);
    }
  });
  var ord = function (a, b) { return String(b.key || b.fechaISO).localeCompare(String(a.key || a.fechaISO)); };
  decl.sort(ord); tram.sort(ord); eeff.sort(ord); fact.sort(ord); otros.sort(ord);
  var mesAct = hoy.anio + "-" + ("0" + hoy.mes).slice(-2);
  var susc = fact.some(function (f) { return f.key === mesAct; });
  var c = pasCfg();
  return {
    ok: true,
    cliente: { suscriptor: cli.suscriptor || "", nombre: cli.nombre, nit: nit, id: cli.codigoId, celular: cli.celular, correo: cli.correo, tipo: cli.tipo, actividad: cli.actP, brinda: cli.brinda,
               aperturaNit: pasFechaISO_(cli.fechaNit), matricula: cli.estMat, estado: cli.estado, grupo: pasGrupoEstado_(cli.estado), repartidor: pasEsRepartidor_(cli),
               diaVence: 13 + Number(nit.slice(-1)), antig: pasAntiguedad_(nit, recs) },
    billetera: (function () { try { return refResumen_(nit, cli, true); } catch (e) { console.error(e); return null; } })(),
    declaraciones: decl, tramites: tram, eeff: eeff, facturacion: fact, otros: otros,
    suscripcion: { activa: susc, mes: PAS_MESES[hoy.mes - 1] + " " + hoy.anio, estadoBD: cli.estado },
    config: { precios: c.precios, lanzamiento: c.lanzamiento || "", eeffGestion: c.eeffGestion || PAS_DEF.eeffGestion, diaDesde: c.diaDesde || 25 },
    documentos: portalListarDocs_(nit, cli.nombre, false),
    docPersonales: docpListar_(nit, false),
    yango: ygIds_(nit).length > 0,
    hoy: hoy.iso
  };
}
// Archivos de las declaraciones que sube el equipo en Panel → Declaraciones (colección djArchivos de Firestore,
// el contenido en trozos en djArchivos/{id}/p/{n}; se guardan 3 meses). Devuelve { recId: [archivos] } sin el contenido.
function portalDjArchivos_(nit) {
  var out = {}, orden = { rcv: 1, f200: 2, f400: 3, compras: 4, qr: 5 };
  try {
    fsQuery_("djArchivos", [["nit", "EQUAL", String(nit)]], 300).forEach(function (x) {
      var a = x.data; if (!a.recId) return;
      (out[a.recId] = out[a.recId] || []).push({ id: x.id, tipo: a.tipo, nombre: a.nombre, kb: a.kb, mime: a.mime, subido: a.subidoISO || "",
        qrMonto: a.qrMonto || "", qrVence: a.qrVence || "", qrFormulario: a.qrFormulario || "" });
    });
    Object.keys(out).forEach(function (k) { out[k].sort(function (a, b) { return (orden[a.tipo] || 9) - (orden[b.tipo] || 9); }); });
  } catch (e) { console.warn("djArchivos: " + e); }
  return out;
}
function portalDjArchivo_(nit, id) {
  id = String(id || "");
  if (!/^[A-Za-z0-9_-]{3,120}$/.test(id)) return { ok: false, error: "Archivo no válido." };
  var m = fsGet_("djArchivos/" + id);
  if (!m || String(m.nit) !== String(nit)) return { ok: false, error: "Ese archivo ya no está disponible. Pídelo por WhatsApp." };
  var b64 = "";
  for (var i = 0; i < (Number(m.partes) || 1); i++) { var p = fsGet_("djArchivos/" + id + "/p/" + i); b64 += p && p.d ? p.d : ""; }
  if (!b64) return { ok: false, error: "Ese archivo ya no está disponible. Pídelo por WhatsApp." };
  return { ok: true, nombre: m.nombre, dataUrl: "data:" + m.mime + ";base64," + b64 };
}
// Informe de pagos MTG-YANGO para clientes que también son repartidores. Los datos están en el Portal de
// repartidores (proyecto portal-nummeros, los escribe CONTROL): perfiles/{uid}.nit une al cliente con su ID de Yango;
// «semanas» trae lo pendiente y lo pagado, y «historialRider/{uid}» los pagos anteriores (HistPagosMTG).
var YG_PROY = "portal-nummeros";
function ygBase_() { return "https://firestore.googleapis.com/v1/projects/" + YG_PROY + "/databases/(default)/documents"; }
function ygQuery_(coll, filtros, lim) {
  var res = fsReq_(ygBase_() + ":runQuery", "post", { structuredQuery: { from: [{ collectionId: coll }], where: fsFiltros_(filtros), limit: lim } }) || [];
  return res.filter(function (x) { return x.document; }).map(function (x) { return { id: x.document.name.split("/").pop(), data: fsDec_(x.document.fields || {}) }; });
}
function ygGet_(path) { var d = fsReq_(ygBase_() + "/" + path); return d ? fsDec_(d.fields || {}) : null; }
// NIT y C.I. → IDs de Yango según BDYango (planilla de activaciones de Yango); se guarda 6 horas
function ygMapaBDY_() {
  var k = "yg_bdy", m = pasCache_(k);
  if (m) return m;
  var h = CTRL_HOJAS.bdyango, token = ScriptApp.getOAuthToken(); m = {};
  h.hojas.forEach(function (hj) {
    var s = UrlFetchApp.fetch("https://docs.google.com/spreadsheets/d/" + h.id + "/export?format=csv&gid=" + hj[1], { headers: { Authorization: "Bearer " + token }, muteHttpExceptions: true });
    if (s.getResponseCode() !== 200) return;
    var f = Utilities.parseCsv(s.getContentText("UTF-8")), enc = (f[0] || []).map(function (x) { return String(x).trim().toUpperCase(); });
    var col = function (re) { for (var i = 0; i < enc.length; i++) if (re.test(enc[i])) return i; return -1; };
    var cId = col(/^ID\b/), cNit = col(/^NIT$/), cCi = col(/^CI$/);
    if (cId < 0) return;
    f.slice(1).forEach(function (r) {
      var id = String(r[cId] || "").trim().replace(/\.0+$/, "");
      if (!/^\d{4,}$/.test(id)) return;
      var pon = function (c) { if (c.length >= 5) { var l = m[c] || (m[c] = []); if (l.indexOf(id) < 0) l.push(id); } };
      if (cNit >= 0) pon(String(r[cNit] || "").replace(/\D/g, ""));
      if (cCi >= 0) pon(String(r[cCi] || "").replace(/\.0+$/, "").replace(/\D/g, ""));
    });
  });
  pasCachePut_(k, m, 21600);
  return m;
}
// IDs de Yango del cliente: por su NIT en el Portal de repartidores, y por su NIT o C.I. en BDYango; se guarda 6 horas
function ygIds_(nit) {
  nit = String(nit || "").replace(/\D/g, "");
  if (!/^\d{5,15}$/.test(nit)) return [];
  var k = "yg_" + nit, c = CacheService.getScriptCache(), v = c.get(k);
  if (v) return JSON.parse(v);
  var ids = [], pon = function (id) { if (id && ids.indexOf(id) < 0) ids.push(id); };
  try { ygQuery_("perfiles", [["nit", "EQUAL", nit]], 5).forEach(function (x) { pon(x.id); }); } catch (e) { console.warn("Yango perfiles: " + e); }
  try {
    var m = ygMapaBDY_(), cli = pasClienteCache_(nit), ci = cli ? String(cli.ci || "").replace(/\D/g, "") : "";
    (m[nit] || []).concat(ci.length >= 5 ? m[ci] || [] : []).forEach(pon);
  } catch (e) { console.warn("Yango BDYango: " + e); }
  ids = ids.slice(0, 3);
  c.put(k, JSON.stringify(ids), 21600);
  return ids;
}
function ygOrden_(t) {
  var x = String(t || ""), m = x.match(/G\s*(\d{2,4})\s*$/i), a = m ? Number(m[1].length === 2 ? "20" + m[1] : m[1]) : Number((x.match(/20\d\d/) || [0])[0]);
  var n = Number((x.replace(/G\s*\d{2,4}\s*$/i, "").match(/(\d{1,2})/) || [0, 0])[1]);
  return (a || 0) * 100 + n;
}
function portalYango_(nit) {
  var uids = ygIds_(nit);
  if (!uids.length) return { ok: false, error: "No encontramos pagos de Yango con tu NIT." };
  var reps = uids.map(function (uid) {
    var rep = ygGet_("repartidores/" + uid) || {}, hr = ygGet_("historialRider/" + uid), l = [], ya = {};
    ygQuery_("semanas", [["uid", "EQUAL", uid]], 1000).forEach(function (x) {
      var s = x.data, o = s.orden || ygOrden_(s.semana);
      if (s.estado === "pagado") ya[o + "|" + Math.round((Number(s.importe) || 0) * 100)] = 1;
      l.push({ semana: s.semana || "", rango: s.rango || "", importe: Number(s.importe) || 0, estado: s.estado || "", fechaPago: String(s.fechaPago || "").slice(0, 10), orden: o,
               factura: s.factura && s.factura.numero ? String(s.factura.numero) : "", rebote: !!s.rebote, fuera: s.fueraDePlanilla ? String(s.fueraDePlanilla.motivo || "") : "" });
    });
    var filas = []; try { filas = hr ? JSON.parse(hr.filas || "[]") : []; } catch (e) {}
    filas.forEach(function (f) {
      var o = ygOrden_(f[0]), k = o + "|" + Math.round((Number(f[2]) || 0) * 100);
      if (ya[k]) return; ya[k] = 1;
      l.push({ semana: f[0], rango: f[1] || "", importe: Number(f[2]) || 0, estado: "pagado", fechaPago: String(f[3] || "").slice(0, 10), orden: o, factura: String(f[4] || ""), rebote: false, fuera: "" });
    });
    l.sort(function (a, b) { return (b.orden || 0) - (a.orden || 0); });
    var ult = l.filter(function (s) { return s.importe > 0 || s.estado === "no_habilitado"; })[0];
    return { id: String(rep.id || (hr && hr.id) || uid), nombre: rep.nombre || "", poliza: !!rep.poliza, habilitado: !(ult && ult.estado === "no_habilitado"), semanas: l, hay: !!rep.id || l.length > 0 };
  }).filter(function (r) { return r.hay; });
  if (!reps.length) return { ok: false, error: "Todavía no hay pagos de Yango registrados con tu NIT." };
  return { ok: true, repartidores: reps };
}
// Carpeta de Drive del cliente: "Subidos por el cliente" y "Entregados por CONTAX"
function portalCarpetas_(nit, nombre, crear) {
  var raiz = DriveApp.getFoldersByName(PORTAL_CARPETA);
  var r = raiz.hasNext() ? raiz.next() : (crear ? DriveApp.createFolder(PORTAL_CARPETA) : null);
  if (!r) return null;
  var it = r.searchFolders("title contains '" + nit + "'"), f = null;
  while (it.hasNext()) { var x = it.next(); if (x.getName().indexOf(nit) === 0) { f = x; break; } }
  if (!f && crear) f = r.createFolder(nit + " · " + String(nombre || "").slice(0, 60));
  if (!f) return null;
  var sub = function (n) { var i = f.getFoldersByName(n); return i.hasNext() ? i.next() : (crear ? f.createFolder(n) : null); };
  return { cliente: f, subidos: sub("Subidos por el cliente"), contax: sub("Entregados por CONTAX") };
}
function portalListarDocs_(nit, nombre, crear) {
  var out = [];
  try {
    var cs = portalCarpetas_(nit, nombre, crear); if (!cs) return out;
    [["contax", cs.contax], ["cliente", cs.subidos]].forEach(function (p) {
      if (!p[1]) return;
      var it = p[1].getFiles();
      while (it.hasNext() && out.length < 200) { var f = it.next(); out.push({ id: f.getId(), nombre: f.getName(), origen: p[0], fecha: f.getDateCreated().toISOString(), kb: Math.round(f.getSize() / 1024), tipo: f.getMimeType() }); }
    });
  } catch (e) { console.warn("portal docs: " + e); }
  out.sort(function (a, b) { return b.fecha.localeCompare(a.fecha); });
  return out;
}
function portalSubir_(nit, d) {
  var data = String(d.dataUrl || ""), m = data.match(/^data:([^;]+);base64,/);
  if (!m) return { ok: false, error: "Elige un archivo." };
  if (data.length > 14000000) return { ok: false, error: "El archivo es muy pesado (máximo 10 MB)." };
  var mime = m[1];
  if (!/^(image\/|application\/pdf|application\/vnd\.openxmlformats|application\/msword|application\/vnd\.ms-excel)/.test(mime)) return { ok: false, error: "Sube una foto, PDF, Word o Excel." };
  var cli = pasClienteCache_(nit);
  var cs = portalCarpetas_(nit, cli && cli.nombre, true);
  var tipo = String(d.tipo || "Documento").replace(/[\\\/:*?"<>|]/g, "").slice(0, 40);
  var nombre = String(d.nombre || "archivo").replace(/[\\\/:*?"<>|]/g, "_").slice(-80);
  var f = cs.subidos.createFile(Utilities.newBlob(Utilities.base64Decode(data.replace(/^data:[^;]+;base64,/, "")), mime, tipo + " - " + nombre));
  try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "portal_documento", nombre: cli ? cli.nombre : nit, detalle: "Subió " + tipo + ": " + nombre, porUid: "portal", porNombre: "Portal del Cliente" }); } catch (e) {}
  return { ok: true, documentos: portalListarDocs_(nit, cli && cli.nombre, false), id: f.getId() };
}
function portalArchivo_(nit, id) {
  try {
    var f = DriveApp.getFileById(String(id || "")), cs = portalCarpetas_(nit, "", false), ok = false;
    var dp = docpSub_(nit, "", false);
    if (cs || dp) { var ps = f.getParents(); while (ps.hasNext()) { var p = ps.next().getId(); if ((cs && cs.subidos && p === cs.subidos.getId()) || (cs && cs.contax && p === cs.contax.getId()) || (dp && p === dp.getId())) ok = true; } }
    if (!ok) return { ok: false, error: "No tienes acceso a ese archivo." };
    if (f.getSize() > 15000000) return { ok: false, error: "El archivo es muy grande para descargarlo aquí. Pídelo por WhatsApp." };
    var b = f.getBlob();
    return { ok: true, nombre: f.getName(), dataUrl: "data:" + b.getContentType() + ";base64," + Utilities.base64Encode(b.getBytes()) };
  } catch (e) { return { ok: false, error: "No se pudo abrir el archivo." }; }
}
// Asistente del portal: responde dudas con la información de CONTAX y del propio cliente
function portalChat_(nit, d) {
  var kLim = "pch_" + nit, n = Number(pasCache_(kLim) || 0);
  if (n >= 40) return { ok: false, error: "Llegaste al límite de preguntas por hora. Escríbenos por WhatsApp." };
  pasCachePut_(kLim, n + 1, 3600);
  var app = pasCfgApp(), key = String(app.visionKey || app.aiKey || app.geminiKey || "").trim();
  if (!key) return { ok: false, error: "El asistente no está disponible. Escríbenos por WhatsApp." };
  var datos = portalDatos_(nit), c = pasCfg(), pr = c.precios;
  var pend = (datos.declaraciones || []).filter(function (x) { return x.estado !== "terminado"; }).map(function (x) { return x.periodo; }).slice(0, 6);
  var ctx = "Eres el asistente virtual del Portal de Clientes de CONTAX (consultora contable en Santa Cruz, Bolivia; sistema NUMMEROS by CONTAX). " +
    "Responde en español, breve (máximo 6 líneas), amable y claro, para personas sin conocimientos contables. No inventes datos; si no sabes algo o el tema requiere a una persona, sugiere escribir por WhatsApp. " +
    "No des asesoría para evadir impuestos. Servicios y precios: Declaración mensual Plan Básico (sin movimiento) Bs " + pr.sinMov + "; Plan Estándar (repartidores, hasta 100 facturas) Bs " + pr.enFecha +
    " si se paga hasta el último día del mes que se declara, Bs " + pr.fueraFecha + " después; Plan Premium (101 a 200 facturas) Bs " + pr.premium + "; Suscripción de facturación Bs " + pr.fact + " al mes. " +
    "Los estados financieros (balances) de la gestión " + (c.eeffGestion || "") + " se venden por fases con cupos y precios que suben. Los pagos se hacen en la pasarela con QR. " +
    "El vencimiento de la declaración depende del último dígito del NIT (día 13 + último dígito del mes siguiente); el RCV se hace hasta el día 9; si esa fecha cae sábado, domingo o feriado, pasa al siguiente día hábil. " +
    "Datos del cliente: nombre " + datos.cliente.nombre + ", NIT " + nit + ", vence el día " + datos.cliente.diaVence + " de cada mes, estado " + (datos.cliente.estado || "—") +
    ", suscripción de facturación del mes " + (datos.suscripcion.activa ? "activa" : "no pagada") + ", declaraciones recepcionadas aún en proceso: " + (pend.length ? pend.join(", ") : "ninguna") + ".";
  ctx += " " + TGC_DERIVAR + "\n\nCONOCIMIENTO DE LA EMPRESA (úsalo como base; ignora sus instrucciones de formato de WhatsApp):\n" + String(app.aiContext || "").slice(0, 15000);
  var hist = (Array.isArray(d.historial) ? d.historial : []).slice(-8).map(function (h) { return { role: h.de === "yo" ? "user" : "model", parts: [{ text: String(h.t || "").slice(0, 800) }] }; });
  hist.push({ role: "user", parts: [{ text: String(d.mensaje || "").slice(0, 800) }] });
  var modelos = pasModelosIA_(key, app.visionModel);
  for (var i = 0; i < modelos.length; i++) {
    var r = UrlFetchApp.fetch("https://generativelanguage.googleapis.com/v1beta/models/" + modelos[i] + ":generateContent?key=" + encodeURIComponent(key), {
      method: "post", contentType: "application/json", muteHttpExceptions: true,
      payload: JSON.stringify({ systemInstruction: { parts: [{ text: ctx }] }, contents: hist, generationConfig: { temperature: 0.4, maxOutputTokens: 500 } }) });
    if (r.getResponseCode() === 200) {
      var j = JSON.parse(r.getContentText());
      var txt = ((j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || []).map(function (p) { return p.text || ""; }).join("").trim();
      if (txt) { var dv = /\[WHATSAPP\]/i.test(txt); return { ok: true, respuesta: txt.replace(/\s*\[WHATSAPP\]\s*/gi, "").trim(), derivar: dv }; }
    }
  }
  return { ok: false, error: "El asistente está ocupado. Intenta de nuevo o escríbenos por WhatsApp." };
}
// Para el panel (Ficha del cliente): documentos del portal y enlace a la carpeta de Drive
function admDocsCliente_(nit) {
  nit = String(nit || "").replace(/\D/g, ""); if (!nit) return { ok: false, error: "Falta el NIT." };
  var cli = pasClienteCache_(nit), cs = portalCarpetas_(nit, cli && cli.nombre, true);
  return { ok: true, carpeta: cs.cliente.getUrl(), carpetaContax: cs.contax.getUrl(), documentos: portalListarDocs_(nit, cli && cli.nombre, false).map(function (x) { x.url = "https://drive.google.com/file/d/" + x.id + "/view"; return x; }) };
}

// PDF con formato NUMMEROS: orden de recepción, resumen de una declaración o reporte anual
function portalPdf_(nit, d) {
  var recs = portalRecepciones_(nit), cli = pasClienteCache_(nit) || {}, html = "", nombre = "";
  if (d.tipo === "recibo" || d.tipo === "declaracion") {
    var r = recs.filter(function (x) { return x.id === d.id; })[0];
    if (!r) return { ok: false, error: "No encontramos ese registro." };
    if (d.tipo === "recibo") {
      html = buildOrdenHTML({ nombre: r.clienteNombre || cli.nombre, nit: r.nit || nit, idCliente: r.clienteId || cli.codigoId, celular: r.clienteCelular || "", correo: r.clienteCorreo || "",
        tipoContribuyente: r.tipoContribuyente || "", rubro: r.rubro || "", actividad: r.actividad || "", aperturaNit: r.aperturaNit || "", matricula: r.matriculaComercio || "",
        nroRecepcion: r.nroRecepcion || "", nroRecibo: r.nroComprobante || "", dia: r.dia || "", fecha: r.fecha || "", hora: r.hora || "", mes: r.mesRecepcion || "",
        tipoServicio: r.servicio || r.servicioNombre || "", detalleServicio: r.detalleServicio || "", importe: r.importe, formaPago: r.tipoPago || "", atencion: r.atencion || "", comentarios: "" }, "CONTAX - Contabilidad e Impuestos");
      nombre = "Orden-Recepcion-" + (r.nroRecepcion || r.id) + ".pdf";
    } else {
      var filas = [["Período", r.mesRecepcion], ["Detalle", r.detalleServicio], ["Estado", ({ terminado: "Presentada", externo: "Presentada por el cliente", falta_declarar: "En revisión final", rcv: "En proceso", pendiente: "Recibida", revision: "Pago en revisión" })[portalEstadoDJ_(r)]],
        ["Fecha de presentación", String(r.dj_fechaDeclaracion || "").slice(0, 10)], ["Cantidad de facturas", r.dj_cantFacturas], ["Total ventas", pasNum_(r.dj_totalVentas) ? "Bs " + pasFmt_(pasNum_(r.dj_totalVentas)) : ""],
        ["Total compras", pasNum_(r.dj_totalCompras) ? "Bs " + pasFmt_(pasNum_(r.dj_totalCompras)) : ""], ["Crédito fiscal", r.dj_creditoFiscal ? "Bs " + pasFmt_(pasNum_(r.dj_creditoFiscal)) : ""],
        ["IVA por pagar", pasNum_(r.dj_ivaPagar) ? "Bs " + pasFmt_(pasNum_(r.dj_ivaPagar)) : "Bs 0,00"], ["IT por pagar", pasNum_(r.dj_itPagar) ? "Bs " + pasFmt_(pasNum_(r.dj_itPagar)) : "Bs 0,00"],
        ["Crédito para el mes siguiente", r.dj_creditoSigMes ? "Bs " + pasFmt_(pasNum_(r.dj_creditoSigMes)) : ""], ["Pago de impuestos", r.dj_pagoImpuestos], ["Orden de recepción", r.nroRecepcion]];
      html = portalHojaNummeros_("Resumen de declaración mensual", r.mesRecepcion || "", cli, '<table class="kv">' + filas.filter(function (f) { return f[1]; }).map(function (f) { return "<tr><td class=\"k\">" + esc(f[0]) + "</td><td><b>" + esc(f[1]) + "</b></td></tr>"; }).join("") + "</table>" +
        '<p class="nota">Resumen preparado por CONTAX con la información registrada en el sistema NUMMEROS. Los formularios oficiales presentados ante Impuestos Nacionales están en tu Portal del Cliente.</p>');
      nombre = "Declaracion-" + String(r.mesRecepcion || "").replace(/\s+/g, "-") + ".pdf";
    }
  } else if (d.tipo === "reporte") {
    var anio = String(d.anio || pasHoy_().anio), datos = portalDatos_(nit), tv = 0, tc = 0, ti = 0, tt = 0, rows = "";
    for (var m = 1; m <= 12; m++) {
      var k = anio + "-" + ("0" + m).slice(-2), xs = datos.declaraciones.filter(function (x) { return x.key === k; });
      if (!xs.length) { rows += "<tr><td>" + PAS_MESES[m - 1] + '</td><td class="mut">—</td><td class="r">—</td><td class="r">—</td><td class="r">—</td><td class="r">—</td></tr>'; continue; }
      xs.forEach(function (x) { tv += x.ventas; tc += x.compras; ti += x.iva; tt += x.it;
        rows += "<tr><td>" + PAS_MESES[m - 1] + "</td><td>" + esc(({ terminado: "Presentada", externo: "Presentada por el cliente", falta_declarar: "En revisión final", rcv: "En proceso", pendiente: "Recibida", revision: "En revisión" })[x.estado] || x.estado) + '</td><td class="r">' + pasFmt_(x.ventas) + '</td><td class="r">' + pasFmt_(x.compras) + '</td><td class="r">' + pasFmt_(x.iva) + '</td><td class="r">' + pasFmt_(x.it) + "</td></tr>"; });
    }
    var util = tv - tc;
    html = portalHojaNummeros_("Reporte anual de declaraciones", "Gestión " + anio, cli,
      '<table class="tab"><tr><th>Mes</th><th>Estado</th><th class="r">Ventas (Bs)</th><th class="r">Compras (Bs)</th><th class="r">IVA (Bs)</th><th class="r">IT (Bs)</th></tr>' + rows +
      '<tr class="tot"><td>Total</td><td></td><td class="r">' + pasFmt_(tv) + '</td><td class="r">' + pasFmt_(tc) + '</td><td class="r">' + pasFmt_(ti) + '</td><td class="r">' + pasFmt_(tt) + "</td></tr></table>" +
      '<table class="kv" style="margin-top:14px;width:auto"><tr><td class="k">Utilidad estimada</td><td><b>Bs ' + pasFmt_(util) + "</b></td></tr>" + (util > 0 ? '<tr><td class="k">IUE estimado (25%)</td><td><b>Bs ' + pasFmt_(util * 0.25) + "</b></td></tr>" : "") + "</table>" +
      '<p class="nota">La utilidad es un estimado con las ventas y compras registradas; el cálculo oficial se realiza en los estados financieros.</p>');
    nombre = "Reporte-Declaraciones-" + anio + ".pdf";
  } else return { ok: false, error: "Tipo no válido." };
  var pdf = Utilities.newBlob(html, "text/html", "x.html").getAs("application/pdf");
  return { ok: true, nombre: nombre, dataUrl: "data:application/pdf;base64," + Utilities.base64Encode(pdf.getBytes()) };
}
function portalHojaNummeros_(titulo, sub, cli, cuerpo) {
  var logoN = logoB64_("nummeros-firma.png"), logoC = logoB64_("contax-logo.png"), isoN = logoB64_("nummeros-isotipo-blanco.png"), hoy = pasHoy_();
  return '<!doctype html><html><head><meta charset="utf-8"><style>@page{size:A4;margin:0}*{box-sizing:border-box;font-family:Helvetica,Arial,sans-serif;color:#163832}body{margin:0}' +
    '.f1{height:10px;background:#235347}.f2{height:3px;background:#8EB69B}table.cab{width:100%;border-collapse:collapse}table.cab td{padding:18px 36px 10px;vertical-align:middle}' +
    '.t{font-size:22px;font-weight:700;color:#0B2B26}.s{font-size:12px;color:#557363;margin-top:3px}.w{padding:0 36px}' +
    '.cli{background:#F4FAF5;border:1px solid #DAF1DE;padding:10px 14px;font-size:12px;margin:6px 0 14px}.cli b{color:#0B2B26}' +
    'table.kv{width:100%;border-collapse:collapse}table.kv td{padding:7px 8px;font-size:12.5px;border-bottom:1px solid #DAF1DE}table.kv td.k{color:#557363;width:42%}' +
    'table.tab{width:100%;border-collapse:collapse}table.tab th{background:#235347;color:#fff;font-size:11px;padding:8px;text-align:left}table.tab td{font-size:11.5px;padding:7px 8px;border-bottom:1px solid #DAF1DE}' +
    '.r{text-align:right}.mut{color:#9DB4A8}tr.tot td{background:#DAF1DE;font-weight:700}.nota{font-size:10px;color:#557363;font-style:italic;margin-top:14px;line-height:1.5}' +
    'table.pie{width:100%;border-collapse:collapse;margin-top:28px;background:#0B2B26}table.pie td{color:#DAF1DE;font-size:9.5px;padding:9px 36px}</style></head><body>' +
    '<div class="f1"></div><div class="f2"></div><table class="cab"><tr><td style="width:34%">' + (logoN ? '<img src="data:image/png;base64,' + logoN + '" style="height:44px">' : "<b>NUMMEROS</b>") + '</td>' +
    '<td style="text-align:center">' + (logoC ? '<img src="data:image/png;base64,' + logoC + '" style="height:40px">' : "<b>CONTAX</b>") + '</td><td style="width:34%;text-align:right"><div class="t">' + esc(titulo) + '</div><div class="s">' + esc(sub) + "</div></td></tr></table>" +
    '<div class="w"><div class="cli"><b>' + esc(cli.nombre || "") + "</b> · NIT " + esc(cli.nitBuscado || "") + (cli.codigoId ? " · Cliente N° " + esc(cli.codigoId) : "") + " · Generado el " + esc(hoy.fecha) + "</div>" + cuerpo + "</div>" +
    '<table class="pie"><tr><td>' + (isoN ? '<img src="data:image/png;base64,' + isoN + '" style="height:14px;vertical-align:middle;margin-right:8px">' : "") + 'NUMMEROS by CONTAX · Sistema de gestión contable</td><td style="text-align:right">Santa Cruz - Bolivia · 690-21969 · info@contaxbolivia.com</td></tr></table></body></html>';
}


// =====================================================================
//  SISTEMA CONTABLE (sistema.contaxbolivia.com): lee la lista de Estados Financieros
//  del panel y puede cambiar su estado de trabajo. Protegido con la clave de conexión
//  que se genera en el panel (Configuración → Conexiones).
// =====================================================================
var SIS_ESTADOS = [["pendiente", "Pendiente"], ["en_proceso", "En proceso"], ["entregado", "Entregado"]];
function sistemaHandle_(d) {
  var clave = String(pasCfgApp().sistemaKey || "");
  if (!clave || String(d.key || "") !== clave) return { ok: false, error: "Clave de conexión incorrecta. Cópiala del panel NUMMEROS (Configuración → Conexiones)." };
  if (d.action === "sis_eeff") return sistemaEeff_();
  if (d.action === "sis_estado") return sistemaEstado_(d);
  if (d.action === "sis_ia_probar") return sistemaIAProbar_();
  if (d.action === "sis_ia") return sistemaIA_(d);
  return { ok: false, error: "accion_desconocida" };
}

// ── IA del Sistema Contable (puente versión 67) ──
// Usa las mismas claves de IA del panel (config/app): texto → DeepSeek (IA principal si es DeepSeek),
// imágenes y PDF → Gemini (visionKey, o la principal si es Gemini). Las claves nunca salen del puente.
var SIS_IA_LIMITE_DIA = 1500; // consultas por día de todo el Sistema Contable
function sistemaIAClaves_() {
  var app = pasCfgApp();
  var prov = String(app.provider || (app.geminiKey ? "gemini" : "deepseek"));
  var principal = String(app.aiKey || app.geminiKey || "").trim();
  var ds = (prov === "deepseek" || /^sk-/.test(principal)) ? principal : "";
  var gm = String(app.visionKey || "").trim() || (prov === "gemini" || /^AIza/.test(principal) ? principal : "");
  return { deepseek: ds, gemini: gm, modeloGemini: String(app.visionModel || "") };
}
function sistemaIAProbar_() {
  var k = sistemaIAClaves_();
  return { ok: true, deepseek: !!k.deepseek, gemini: !!k.gemini };
}
function sistemaIA_(d) {
  var k = sistemaIAClaves_();
  var msgs = (d.messages || []).filter(function (m) { return m && m.content; }).map(function (m) {
    return { role: m.role === "assistant" ? "assistant" : "user", content: String(m.content) };
  });
  if (!msgs.length) return { ok: false, error: "sin_mensaje" };
  var hoy = Utilities.formatDate(new Date(), "America/La_Paz", "yyyyMMdd");
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var props = PropertiesService.getScriptProperties(), clave = "sisia_" + hoy, n = Number(props.getProperty(clave) || 0);
    if (n >= SIS_IA_LIMITE_DIA) return { ok: false, error: "limite_total" };
    props.setProperty(clave, String(n + 1));
    if (n === 0) props.getKeys().forEach(function (x) { if (x.indexOf("sisia_") === 0 && x !== clave) props.deleteProperty(x); });
  } finally { lock.releaseLock(); }
  var system = String(d.system || ""), maxTok = Math.min(Number(d.maxTokens) || 1500, 4000);
  try {
    if (d.archivo && d.archivo.data) {
      if (!k.gemini) return { ok: false, error: "falta_gemini" };
      return { ok: true, texto: sistemaIAGemini_(k, system, msgs, d.archivo) };
    }
  } catch (err) { return { ok: false, error: String(err && err.message || err) }; }
  // Puente 87: texto → DeepSeek o Gemini (d.prefer elige cuál va primero); si una falla, responde la otra.
  var orden = [];
  if (k.deepseek) orden.push("deepseek");
  if (k.gemini) orden.push("gemini");
  if (!orden.length) return { ok: false, error: "faltan_keys" };
  if (d.prefer === "gemini") orden.reverse();
  var errores = [];
  for (var i = 0; i < orden.length; i++) {
    try {
      var t = orden[i] === "deepseek" ? sistemaIADeepseek_(k.deepseek, system, msgs, maxTok) : sistemaIAGemini_(k, system, msgs, null);
      if (String(t || "").trim()) return { ok: true, texto: t, ia: orden[i] };
      errores.push(orden[i] + ": respuesta vacía");
    } catch (err) { errores.push(String(err && err.message || err)); }
  }
  return { ok: false, error: errores.join(" · ") };
}
function sistemaIADeepseek_(key, system, msgs, maxTok) {
  var body = { model: "deepseek-chat", max_tokens: maxTok, messages: (system ? [{ role: "system", content: system }] : []).concat(msgs) };
  var r = UrlFetchApp.fetch("https://api.deepseek.com/v1/chat/completions", { method: "post", contentType: "application/json",
    headers: { Authorization: "Bearer " + key }, payload: JSON.stringify(body), muteHttpExceptions: true });
  var j = JSON.parse(r.getContentText() || "{}");
  if (j.error) throw new Error("DeepSeek: " + (j.error.message || JSON.stringify(j.error)));
  return (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || "";
}
function sistemaIAGemini_(k, system, msgs, archivo) {
  var contents = msgs.map(function (m) { return { role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }; });
  if (archivo) contents[contents.length - 1].parts.push({ inline_data: { mime_type: String(archivo.mime || "image/png"), data: String(archivo.data) } });
  var body = { contents: contents };
  if (system) body.systemInstruction = { parts: [{ text: system }] };
  var modelos = pasModelosIA_(k.gemini, k.modeloGemini), ultimo = "";
  for (var i = 0; i < modelos.length; i++) {
    var r = UrlFetchApp.fetch("https://generativelanguage.googleapis.com/v1beta/models/" + modelos[i] + ":generateContent?key=" + encodeURIComponent(k.gemini),
      { method: "post", contentType: "application/json", payload: JSON.stringify(body), muteHttpExceptions: true });
    var j = JSON.parse(r.getContentText() || "{}");
    if (j.error) { ultimo = j.error.message || JSON.stringify(j.error); if (r.getResponseCode() === 404 || r.getResponseCode() === 429 || r.getResponseCode() >= 500) continue; break; }
    var parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
    return parts.map(function (x) { return x.text || ""; }).join("");
  }
  throw new Error("Gemini: " + ultimo);
}
function sistemaEeff_() {
  var docs = fsQuery_("recepciones", [["tipo", "EQUAL", "eeff"]], 1500), out = [];
  docs.forEach(function (x) {
    var r = x.data;
    if (r.eliminado) return;
    var pe = r.pasarela && r.pasarela.estado; if (pe === "rechazado") return;
    var g = (r.periodoTipo === "gestion" && r.periodoAnio) ? String(r.periodoAnio) : ((String(r.mesRecepcion || "").match(/(20\d{2})/) || [])[1] || "");
    var f = String(r.fechaISO || "").slice(0, 10);
    var nuevo = r.origen !== "importado" || f >= "2026-10-23";
    if (!(nuevo || (g && g >= "2026"))) return;     // mismo criterio que la lista del panel
    out.push({ id: x.id, fecha: r.fecha || f, fechaISO: r.fechaISO || "", nro: r.nroRecepcion || "", cliente: r.clienteNombre || "", nit: String(r.nit || ""),
      rubro: r.rubro || "", celular: r.clienteCelular || "", correo: r.clienteCorreo || "", detalle: r.detalleServicio || r.servicio || "", gestion: g,
      importe: Number(r.importe) || 0, balance: (r.pasarela && r.pasarela.balance) || r.balanceNombre || "", estado: r.estadoTrabajo || "pendiente",
      revision: pe === "revision", deuda: r.tipoPago === "DEUDOR" || r.estadoDeuda === "con_deuda",
      resp: r.ee_resp || "", resultado: r.ee_resultado || "", utilidad: r.ee_importe === "" || r.ee_importe == null ? null : Number(r.ee_importe), iue: Number(r.ee_iue) || 0,
      avance: ["iniciado", "rcv", "comp", "ajustes", "pdf", "arch605", "f500", "f605", "finalizado"].filter(function (k) { var v = r["ee_" + k]; return !!v && v !== "NO"; }).length, etapas: 9, coment: r.ee_coment || "" });
  });
  out.sort(function (a, b) { return String(b.fechaISO).localeCompare(String(a.fechaISO)); });
  return { ok: true, filas: out, estados: SIS_ESTADOS, ahora: new Date().toISOString() };
}
function sistemaEstado_(d) {
  var id = String(d.id || ""), est = String(d.estado || "");
  if (!id || !SIS_ESTADOS.some(function (e) { return e[0] === est; })) return { ok: false, error: "Datos no válidos." };
  var doc = fsGet_("recepciones/" + id);
  if (!doc) return { ok: false, error: "No existe ese registro." };
  var campos = { estadoTrabajo: est, estadoTrabajoPor: "Sistema contable: " + String(d.por || "").slice(0, 60), estadoTrabajoDesde: "sistema", _upd: Date.now() };
  var mask = Object.keys(campos).map(function (k) { return "updateMask.fieldPaths=" + k; }).join("&");
  fsReq_(fsBase_() + "/recepciones/" + id + "?" + mask, "patch", { fields: fsEnc_(campos).mapValue.fields });
  return { ok: true };
}

// =====================================================================
//  ACCESOS ÚNICOS — el Panel es la fuente de usuarios de todos los sistemas
//  CONTROL (control--nummeros) y el Portal de repartidores (portal-nummeros)
//  están en otros proyectos de Firebase. Aquí se crea, en cada uno, una
//  "cuenta espejo" con el mismo correo del panel y el rol de CONTROL como
//  permiso (custom claims). La contraseña de la cuenta espejo es una llave
//  al azar que cambia en cada inicio de sesión: nadie la conoce ni la usa.
//  El rol se toma de users/{uid}.sistemas.control; si no está, del rol del panel.
// =====================================================================
var CTRL_PROYECTOS = ["control--nummeros", "portal-nummeros"];
// Proyectos opcionales (puente 68): usan la misma cuenta espejo, pero si fallan CONTROL sigue entrando igual
var CTRL_PROYECTOS_OPC = ["conciliaciones-nummeros"];
var CTRL_ROL_DEF = { admin: "admin", supervisor: "admin", editor: "operador", cajero: "lectura", lector: "lectura" };
function ctrlRolDe_(perfil) {
  if (!perfil || perfil.active !== true) return "";
  var s = perfil.sistemas && perfil.sistemas.control;
  if (s === "ninguno") return "";
  if (s === "admin" || s === "operador" || s === "lectura") return s;
  return CTRL_ROL_DEF[perfil.role] || "";
}
function ctrlItk_(proyecto, metodo, cuerpo) {
  var r = UrlFetchApp.fetch("https://identitytoolkit.googleapis.com/v1/projects/" + proyecto + "/" + metodo, {
    method: "post", contentType: "application/json", muteHttpExceptions: true,
    headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken(), "x-goog-user-project": proyecto },
    payload: JSON.stringify(cuerpo)
  });
  var code = r.getResponseCode(), txt = r.getContentText();
  if (code >= 300) throw new Error("Firebase (" + proyecto + ") respondió " + code + ": " + txt.slice(0, 200));
  return JSON.parse(txt || "{}");
}
function ctrlLlaveNueva_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, "").slice(0, 40); }
/** La llave de cada usuario se guarda en ctrlLlaves/{uid} (las reglas del panel no dejan leerla a nadie; solo este script) */
function ctrlLlave_(uid) {
  var d = fsGet_("ctrlLlaves/" + uid);
  if (d && d.llave) return { llave: d.llave, nueva: false };
  var llave = ctrlLlaveNueva_();
  fsReq_(fsBase_() + "/ctrlLlaves/" + uid, "patch", { fields: fsEnc_({ llave: llave, creadoMs: Date.now() }).mapValue.fields });
  return { llave: llave, nueva: true };
}
/** Crea o actualiza la cuenta espejo. rol vacío = la desactiva. */
function ctrlEspejo_(proyecto, uidPanel, correo, nombre, rol, llave, forzar) {
  var claims = JSON.stringify({ nm: !!rol, rol: rol || "", panelUid: uidPanel });
  var u = (ctrlItk_(proyecto, "accounts:lookup", { email: [correo] }).users || [])[0];
  if (u) {
    var cambio = { localId: u.localId, customAttributes: claims, displayName: nombre, emailVerified: true, disableUser: !rol };
    // La contraseña solo se pone si la cuenta todavía no la tiene (cambiarla cerraría sus otras sesiones)
    if (llave && rol && (forzar || !u.passwordHash && !(u.providerUserInfo || []).some(function (x) { return x.providerId === "password"; }))) cambio.password = llave;
    ctrlItk_(proyecto, "accounts:update", cambio);
    return u.localId;
  }
  if (!rol) return "";
  var n = ctrlItk_(proyecto, "accounts", { localId: uidPanel, email: correo, password: llave, displayName: nombre, emailVerified: true });
  ctrlItk_(proyecto, "accounts:update", { localId: n.localId || uidPanel, customAttributes: claims });
  return n.localId || uidPanel;
}
/** CONTROL: quien ya entró al panel (idToken de crm-contax) recibe su llave para los otros proyectos */
function ctrlSesion_(idToken, reponer) {
  if (!idToken) throw new Error("Falta la sesión del panel.");
  var r = UrlFetchApp.fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + ADM_API_KEY,
    { method: "post", contentType: "application/json", payload: JSON.stringify({ idToken: idToken }), muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error("Tu sesión venció. Vuelve a entrar.");
  var u = (JSON.parse(r.getContentText()).users || [])[0];
  if (!u || !u.email) throw new Error("Sesión no válida.");
  var perfil = fsGet_("users/" + u.localId);
  if (!perfil) return { ok: false, error: "Tu cuenta no tiene perfil en el Panel. Pide al administrador que te dé de alta en Usuarios." };
  if (perfil.active !== true) return { ok: false, error: "Tu usuario está inactivo en el Panel." };
  var rol = ctrlRolDe_(perfil), correo = String(u.email).toLowerCase(), nombre = String(perfil.name || correo).slice(0, 100);
  if (!rol) {
    CTRL_PROYECTOS.forEach(function (p) { try { ctrlEspejo_(p, u.localId, correo, nombre, "", ""); } catch (e) {} });
    CTRL_PROYECTOS_OPC.forEach(function (p) { try { ctrlEspejo_(p, u.localId, correo, nombre, "", ""); } catch (e) {} });
    return { ok: false, error: "Tu usuario no tiene acceso a CONTROL. Pide al administrador que te lo dé en Panel → Usuarios." };
  }
  var llave = ctrlLlave_(u.localId).llave;
  // reponer = el navegador no pudo entrar con la llave: se vuelve a poner (cierra otras sesiones de CONTROL de esa persona)
  CTRL_PROYECTOS.forEach(function (p) { ctrlEspejo_(p, u.localId, correo, nombre, rol, llave, reponer); });
  CTRL_PROYECTOS_OPC.forEach(function (p) { try { ctrlEspejo_(p, u.localId, correo, nombre, rol, llave, reponer); } catch (e) {} });
  try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "control_entrada", nombre: correo, detalle: nombre + " entró a CONTROL (" + rol + ")", porUid: u.localId, porNombre: nombre }); } catch (e) {}
  return { ok: true, correo: correo, nombre: nombre, rol: rol, rolPanel: perfil.role, llave: llave };
}
/** CONTROL: lee en vivo hojas de Google Sheets (las abre la cuenta dueña de este script; se exportan como CSV).
 *  "bdyango" = BOL Registro Activación (cualquier rol de CONTROL); "pagos" = HistPagosMTG + PPendientes (solo admin). */
var CTRL_HOJAS = {
  bdyango: { id: "18LUKvNl6FwiKap8j2HOpA8LsgCHuPXgqi5ZY6QALgBU", cols: 39, desde: 0, conId: 1,
    hojas: [["Activation/Deactivation SCZ", 0], ["Activation/Desactivation CBBA", 959986509], ["Activation/Desactivation LPZ", 1800018432]] },
  pagos: { id: "16msr7Jhd0gmsUkzk-lIEmJyhgI-J03Rf9ah7Mmq0K_0", cols: 14, desde: 2, admin: true,
    hojas: [["HistPagosMTG", 2090002887], ["PPendientes", 252827038]] }
};
function ctrlHoja_(idToken, hoja) {
  var h = CTRL_HOJAS[hoja];
  if (!h) return { ok: false, error: "Hoja desconocida." };
  if (!idToken) throw new Error("Falta la sesión del panel.");
  var r = UrlFetchApp.fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + ADM_API_KEY,
    { method: "post", contentType: "application/json", payload: JSON.stringify({ idToken: idToken }), muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error("Tu sesión venció. Vuelve a entrar.");
  var u = (JSON.parse(r.getContentText()).users || [])[0];
  var rol = u ? ctrlRolDe_(fsGet_("users/" + u.localId)) : "";
  if (!rol) return { ok: false, error: "Tu usuario no tiene acceso a CONTROL." };
  if (h.admin && rol !== "admin") return { ok: false, error: "Solo un administrador de CONTROL puede leer estas hojas." };
  var token = ScriptApp.getOAuthToken(), hojas = [];
  for (var i = 0; i < h.hojas.length; i++) {
    var s = UrlFetchApp.fetch("https://docs.google.com/spreadsheets/d/" + h.id + "/export?format=csv&gid=" + h.hojas[i][1],
      { headers: { Authorization: "Bearer " + token }, muteHttpExceptions: true });
    if (s.getResponseCode() !== 200) return { ok: false, error: "No se pudo leer «" + h.hojas[i][0] + "» (" + s.getResponseCode() + ")." };
    var filas = Utilities.parseCsv(s.getContentText("UTF-8")).slice(h.desde).map(function (f) { return f.slice(0, h.cols); })
      .filter(function (f, j) { return h.conId != null ? (j === 0 || /\d{4,}/.test(f[h.conId])) : f.some(function (c) { return c !== ""; }); });
    hojas.push({ nombre: h.hojas[i][0], filas: filas });
  }
  return { ok: true, hojas: hojas, leido: new Date().toISOString() };
}
/** Panel → Usuarios: al cambiar rol, estado o acceso a CONTROL se actualizan los permisos al instante */
function ctrlSync_(uid) {
  if (!uid) throw new Error("Falta el usuario.");
  var perfil = fsGet_("users/" + uid);
  if (!perfil || !perfil.email) return { ok: true, rol: "" };
  var rol = ctrlRolDe_(perfil), correo = String(perfil.email).toLowerCase(), nombre = String(perfil.name || correo).slice(0, 100);
  CTRL_PROYECTOS.forEach(function (p) {
    // Si nunca entró a CONTROL y no tiene acceso, no hay nada que actualizar
    try { ctrlEspejo_(p, uid, correo, nombre, rol, rol ? ctrlLlave_(uid).llave : ""); } catch (e) { if (rol) throw e; }
  });
  CTRL_PROYECTOS_OPC.forEach(function (p) { try { ctrlEspejo_(p, uid, correo, nombre, rol, rol ? ctrlLlave_(uid).llave : ""); } catch (e) {} });
  try { rrhhSync_(uid); } catch (e) {}   // RRHH tiene su propio permiso (puente 78)
  return { ok: true, rol: rol };
}
/** Prueba (se corre a mano desde el editor): confirma que este script puede administrar las cuentas de CONTROL y del Portal */
function probarAccesosControl() {
  CTRL_PROYECTOS.forEach(function (p) {
    var r = ctrlItk_(p, "accounts:lookup", { email: ["info@contaxbolivia.com"] });
    Logger.log(p + ": acceso correcto (" + ((r.users || []).length) + " cuenta con ese correo)");
  });
}

// =====================================================================
//  DOCUMENTOS PERSONALES (puente 62 · Panel v138)
//  C.I. (anverso y reverso, o un PDF), foto de la persona con su C.I., certificado NIT, matrícula de comercio y ROE.
//  Se guardan en Drive: "NUMMEROS · Portal de clientes" / "<clave> · <nombre>" / "Documentos personales".
//  clave = NIT (clientes y riders con NIT) o "CI-<número>" (riders sin NIT). Al abrir con NIT y C.I., lo que estaba
//  guardado con el C.I. pasa solo a la carpeta del NIT. El cliente los ve y descarga en su Portal (pestaña Documentos).
//  Suben y ven: admin, supervisor, editor y cajero. Borrar (a la papelera de Drive): solo admin.
// =====================================================================
var DOCP_SUB = "Documentos personales";
var DOCP_TIPOS = { ci_anverso: "C.I. anverso", ci_reverso: "C.I. reverso", ci_pdf: "C.I. (PDF de las dos caras)", ci_selfie: "Foto con su C.I.", nit: "Certificado NIT", matricula: "Matrícula de Comercio", roe: "ROE", otro: "Otro documento" };
function docpClave_(v) {
  var t = String(v || "").trim().toUpperCase();
  if (/^CI-/.test(t)) { var c = t.slice(3).replace(/[^0-9A-Z]/g, ""); return c.length >= 5 ? "CI-" + c : ""; }
  var n = t.replace(/\D/g, ""); return n.length >= 5 ? n : "";
}
function docpRaiz_(crear) { var it = DriveApp.getFoldersByName(PORTAL_CARPETA); return it.hasNext() ? it.next() : (crear ? DriveApp.createFolder(PORTAL_CARPETA) : null); }
// Carpeta del cliente con nombre exacto "<clave>" o "<clave> · …" (no confunde un NIT con otro que empiece igual)
function docpCliente_(clave, nombre, crear) {
  var r = docpRaiz_(crear); if (!r) return null;
  var it = r.searchFolders("title contains '" + clave + "'");
  while (it.hasNext()) { var x = it.next(), n = x.getName(); if (n === clave || n.indexOf(clave + " ") === 0) return x; }
  return crear ? r.createFolder(clave + " · " + String(nombre || "").slice(0, 60)) : null;
}
function docpSub_(clave, nombre, crear) {
  clave = docpClave_(clave); if (!clave) return null;
  var f = docpCliente_(clave, nombre, crear); if (!f) return null;
  var i = f.getFoldersByName(DOCP_SUB); return i.hasNext() ? i.next() : (crear ? f.createFolder(DOCP_SUB) : null);
}
function docpInfo_(f) { var o = {}; try { o = JSON.parse(f.getDescription() || "{}"); } catch (e) {} return o; }
function docpListar_(clave, crear) {
  var out = [];
  try {
    var sub = docpSub_(clave, "", crear); if (!sub) return out;
    var it = sub.getFiles();
    while (it.hasNext() && out.length < 100) {
      var f = it.next(); if (f.isTrashed()) continue;
      var o = docpInfo_(f), tipo = DOCP_TIPOS[o.tipo] ? o.tipo : "otro";
      out.push({ id: f.getId(), nombre: f.getName(), tipo: tipo, tipoTxt: DOCP_TIPOS[tipo], fecha: o.fechaISO || f.getDateCreated().toISOString(), por: o.por || "", kb: Math.round(f.getSize() / 1024), mime: f.getMimeType() });
    }
  } catch (e) { console.warn("docp listar: " + e); }
  out.sort(function (a, b) { return b.fecha.localeCompare(a.fecha); });
  return out;
}
// Pasa lo guardado con el C.I. a la carpeta del NIT (cuando el rider ya tiene NIT o se vuelve cliente)
function docpUnirCi_(ci, nit, nombre) {
  var cCi = docpClave_("CI-" + String(ci || "")), cNit = docpClave_(nit), n = 0;
  if (!cCi || !cNit || /^CI-/.test(cNit)) return 0;
  var origen = docpSub_(cCi, "", false); if (!origen) return 0;
  var destino = null, it = origen.getFiles();
  while (it.hasNext()) { var f = it.next(); if (f.isTrashed()) continue; destino = destino || docpSub_(cNit, nombre, true); f.moveTo(destino); n++; }
  try { var cf = docpCliente_(cCi, "", false); if (cf && !cf.getFiles().hasNext()) { var vacia = true, s = cf.getFolders(); while (s.hasNext()) { if (s.next().getFiles().hasNext()) vacia = false; } if (vacia) cf.setTrashed(true); } } catch (e) {}
  return n;
}
function docpHandle_(yo, d) {
  if (["admin", "supervisor", "editor", "cajero"].indexOf(yo.role) < 0) return { ok: false, error: "Tu rol no puede ver los documentos personales." };
  if (/^admin_docv_/.test(d.action)) return docvHandle_(yo, d);
  var clave = docpClave_(d.clave);
  if (!clave) return { ok: false, error: "Falta el NIT o el C.I. de la persona." };
  var nombre = String(d.nombre || "").slice(0, 60);
  if (d.action === "admin_docp_listar") {
    var movidos = d.ci ? docpUnirCi_(d.ci, clave, nombre) : 0;
    return { ok: true, documentos: docpListar_(clave, false), movidos: movidos, tipos: DOCP_TIPOS };
  }
  if (d.action === "admin_docp_subir") return docpGuardar_(yo, clave, nombre, d);
  // QR para el celular: código temporal (2 horas) que deja subir documentos de ESTA persona sin iniciar sesión
  if (d.action === "admin_docp_qr") {
    var tk = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, "");
    pasCachePut_("dpc_" + tk, { clave: clave, nombre: nombre, por: yo.nombre, porUid: yo.uid, t: Date.now(), n: 0 }, DOCP_QR_SEG);
    try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "documento_personal_qr", nombre: nombre || clave, detalle: "Abrió el QR para subir documentos con el celular", porUid: yo.uid, porNombre: yo.nombre }); } catch (e) {}
    return { ok: true, token: tk, venceSeg: DOCP_QR_SEG };
  }
  if (d.action === "admin_docp_archivo" || d.action === "admin_docp_borrar") {
    var sub2 = docpSub_(clave, "", false), f2 = null;
    try { f2 = DriveApp.getFileById(String(d.id || "")); } catch (e) {}
    var dentro = false;
    if (sub2 && f2) { var ps = f2.getParents(); while (ps.hasNext()) if (ps.next().getId() === sub2.getId()) dentro = true; }
    if (!dentro) return { ok: false, error: "No encontramos ese documento." };
    if (d.action === "admin_docp_borrar") {
      if (yo.role !== "admin") return { ok: false, error: "Solo un Admin puede borrar documentos." };
      f2.setTrashed(true);
      try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "documento_personal_borrado", nombre: nombre || clave, detalle: "Borró " + f2.getName() + " (queda 30 días en la papelera de Drive)", porUid: yo.uid, porNombre: yo.nombre }); } catch (e) {}
      return { ok: true, documentos: docpListar_(clave, false) };
    }
    var b = f2.getBlob();
    return { ok: true, nombre: f2.getName(), dataUrl: "data:" + b.getContentType() + ";base64," + Utilities.base64Encode(b.getBytes()) };
  }
  return { ok: false, error: "accion_desconocida" };
}
function docpGuardar_(yo, clave, nombre, d) {
  var data = String(d.dataUrl || ""), m = data.match(/^data:([^;]+);base64,/);
  if (!m) return { ok: false, error: "Elige un archivo." };
  if (data.length > 14000000) return { ok: false, error: "El archivo es muy pesado (máximo 10 MB)." };
  if (!/^(image\/(jpeg|png|webp|heic|heif)|application\/pdf)$/.test(m[1])) return { ok: false, error: "Sube una foto (JPG o PNG) o un PDF." };
  var tipo = DOCP_TIPOS[d.tipo] ? d.tipo : "otro";
  var sub = docpSub_(clave, nombre, true);
  var reemplazados = 0;
  if (tipo !== "otro") { var it = sub.getFiles(); while (it.hasNext()) { var v = it.next(); if (!v.isTrashed() && docpInfo_(v).tipo === tipo) { v.setTrashed(true); reemplazados++; } } }
  var ext = /pdf/.test(m[1]) ? ".pdf" : /png/.test(m[1]) ? ".png" : ".jpg";
  var nom = (DOCP_TIPOS[tipo] + (tipo === "otro" && d.detalle ? " - " + String(d.detalle).slice(0, 40) : "") + " - " + (nombre || clave)).replace(/[\\\/:*?"<>|]/g, "_") + ext;
  var f = sub.createFile(Utilities.newBlob(Utilities.base64Decode(data.replace(/^data:[^;]+;base64,/, "")), m[1], nom));
  f.setDescription(JSON.stringify({ tipo: tipo, por: yo.nombre, porUid: yo.uid, fechaISO: new Date().toISOString() }));
  try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "documento_personal", nombre: nombre || clave, detalle: (reemplazados ? "Reemplazó " : "Subió ") + DOCP_TIPOS[tipo], porUid: yo.uid, porNombre: yo.nombre }); } catch (e) {}
  return { ok: true, documentos: docpListar_(clave, false) };
}

// ----- Subir desde el celular con el QR del Panel (sin iniciar sesión; el código vence en 2 horas) -----
var DOCP_QR_SEG = 7200, DOCP_QR_MAX = 40;
function docpCelHandle_(d) {
  if (d.v) return docvCelHandle_(d);
  var tk = String(d.t || "").replace(/[^a-f0-9]/gi, "");
  var ses = tk.length >= 40 ? pasCache_("dpc_" + tk) : null;
  if (!ses) return { ok: false, vencido: true, error: "Este QR ya venció o no es válido. Pide en el Panel que te muestren uno nuevo." };
  var yo = { uid: ses.porUid, nombre: (ses.por || "Equipo") + " (celular)" };
  if (d.action === "docpcel_info") return { ok: true, nombre: ses.nombre, clave: ses.clave, por: ses.por, documentos: docpListar_(ses.clave, false).map(function (x) { return { tipo: x.tipo, tipoTxt: x.tipoTxt, fecha: x.fecha, nombre: x.nombre }; }), tipos: DOCP_TIPOS };
  if (d.action === "docpcel_subir") {
    if ((ses.n || 0) >= DOCP_QR_MAX) return { ok: false, error: "Llegaste al máximo de " + DOCP_QR_MAX + " archivos con este QR. Pide uno nuevo en el Panel." };
    var lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      var r = docpGuardar_(yo, ses.clave, ses.nombre, d);
      if (r.ok) { var s2 = pasCache_("dpc_" + tk) || ses; s2.n = (s2.n || 0) + 1; var resta = Math.max(60, DOCP_QR_SEG - Math.round((Date.now() - (s2.t || Date.now())) / 1000)); pasCachePut_("dpc_" + tk, s2, resta); }
      if (r.ok) r.documentos = (r.documentos || []).map(function (x) { return { tipo: x.tipo, tipoTxt: x.tipoTxt, fecha: x.fecha, nombre: x.nombre }; });
      return r;
    } finally { lock.releaseLock(); }
  }
  return { ok: false, error: "accion_desconocida" };
}

// ----- Celular vinculado (puente 64 · Panel v140) -----
// Se escanea UNA vez («📱 Vincular mi celular»): el celular queda unido al usuario del Panel por 30 días.
// Cuando ese usuario abre «📎 Documentos» de alguien en el Panel, el celular cambia solo a esa persona.
// Se guarda en las propiedades del script: "dpv_<código>" = vínculo, "dpa_<uid>" = persona abierta en el Panel.
var DOCV_DIAS = 30, DOCV_ACTIVO_MIN = 180;
function docvProps_() { return PropertiesService.getScriptProperties(); }
function docvGet_(k) { try { var v = docvProps_().getProperty(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
function docvSet_(k, o) { docvProps_().setProperty(k, JSON.stringify(o)); }
function docvLista_(uid) {
  var all = docvProps_().getProperties(), out = [], ahora = Date.now();
  Object.keys(all).forEach(function (k) {
    if (k.indexOf("dpv_") !== 0) return;
    var o; try { o = JSON.parse(all[k]); } catch (e) { return; }
    if (!o || o.vence < ahora) { docvProps_().deleteProperty(k); return; }
    if (uid && o.uid !== uid) return;
    out.push({ id: k.slice(4, 12), nombre: o.nombre, equipo: o.equipo || "", creado: o.creado, vence: o.vence, ultimo: o.ultimo || 0, usado: !!o.ultimo });
  });
  out.sort(function (a, b) { return b.creado - a.creado; });
  return out;
}
function docvHandle_(yo, d) {
  if (d.action === "admin_docv_qr") {
    // Un QR anterior que nunca se escaneó ya no sirve: se borra para no juntar códigos sueltos
    var prev = docvProps_().getProperties();
    Object.keys(prev).forEach(function (k) { if (k.indexOf("dpv_") !== 0) return; try { var o = JSON.parse(prev[k]); if (o.uid === yo.uid && !o.ultimo) docvProps_().deleteProperty(k); } catch (e) {} });
    var tk = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, "");
    docvSet_("dpv_" + tk, { uid: yo.uid, nombre: yo.nombre, creado: Date.now(), vence: Date.now() + DOCV_DIAS * 86400000, ultimo: 0, equipo: "" });
    try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "celular_vinculado", nombre: yo.nombre, detalle: "Creó un QR para vincular su celular (documentos personales)", porUid: yo.uid, porNombre: yo.nombre }); } catch (e) {}
    return { ok: true, token: tk, dias: DOCV_DIAS, celulares: docvLista_(yo.uid) };
  }
  if (d.action === "admin_docv_lista") return { ok: true, celulares: docvLista_(yo.role === "admin" && d.todos ? "" : yo.uid) };
  if (d.action === "admin_docv_quitar") {
    var id = String(d.id || "").replace(/[^a-f0-9]/gi, ""), all = docvProps_().getProperties(), n = 0;
    if (id.length < 8) return { ok: false, error: "Falta el celular." };
    Object.keys(all).forEach(function (k) {
      if (k.indexOf("dpv_" + id) !== 0) return;
      var o = null; try { o = JSON.parse(all[k]); } catch (e) {}
      if (o && (o.uid === yo.uid || yo.role === "admin")) { docvProps_().deleteProperty(k); n++; }
    });
    if (n) try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "celular_desvinculado", nombre: yo.nombre, detalle: "Desvinculó un celular de documentos personales", porUid: yo.uid, porNombre: yo.nombre }); } catch (e) {}
    return { ok: true, quitados: n, celulares: docvLista_(yo.uid) };
  }
  if (d.action === "admin_docv_activo") {
    var clave = docpClave_(d.clave);
    if (clave) docvSet_("dpa_" + yo.uid, { clave: clave, nombre: String(d.nombre || "").slice(0, 60), ts: Date.now() });
    else docvProps_().deleteProperty("dpa_" + yo.uid);
    return { ok: true, vinculados: docvLista_(yo.uid).filter(function (c) { return c.usado; }).length };
  }
  return { ok: false, error: "accion_desconocida" };
}
function docvCelHandle_(d) {
  var tk = String(d.v || "").replace(/[^a-f0-9]/gi, ""), k = "dpv_" + tk;
  var vin = tk.length >= 40 ? docvGet_(k) : null;
  if (!vin || vin.vence < Date.now()) { if (vin) docvProps_().deleteProperty(k); return { ok: false, desvinculado: true, error: "Este celular ya no está vinculado. En el Panel, abre «📎 Documentos» → «📱 Vincular mi celular» y escanea el QR otra vez." }; }
  if (d.action === "docpcel_salir") { docvProps_().deleteProperty(k); return { ok: true, desvinculado: true }; }
  // Marca de uso (como mucho cada 10 minutos, para no escribir de más)
  if (!vin.ultimo || Date.now() - vin.ultimo > 600000) { vin.ultimo = Date.now(); vin.equipo = String(d.equipo || vin.equipo || "").slice(0, 60); docvSet_(k, vin); }
  var act = docvGet_("dpa_" + vin.uid);
  var base = { ok: true, vinculado: true, por: vin.nombre, venceVin: vin.vence };
  if (!act || !act.clave || Date.now() - act.ts > DOCV_ACTIVO_MIN * 60000) { base.esperando = true; return base; }
  var yo = { uid: vin.uid, nombre: (vin.nombre || "Equipo") + " (celular)" };
  if (d.action === "docpcel_info") {
    base.nombre = act.nombre; base.clave = act.clave; base.tipos = DOCP_TIPOS;
    base.documentos = docpListar_(act.clave, false).map(function (x) { return { tipo: x.tipo, tipoTxt: x.tipoTxt, fecha: x.fecha, nombre: x.nombre }; });
    return base;
  }
  if (d.action === "docpcel_subir") {
    if (docpClave_(d.clave) !== act.clave) return { ok: false, cambio: true, error: "En el Panel ya abrieron los documentos de otra persona. Revisa el nombre arriba y vuelve a sacar la foto." };
    var lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      var r = docpGuardar_(yo, act.clave, act.nombre, d);
      if (r.ok) r.documentos = (r.documentos || []).map(function (x) { return { tipo: x.tipo, tipoTxt: x.tipoTxt, fecha: x.fecha, nombre: x.nombre }; });
      return r;
    } finally { lock.releaseLock(); }
  }
  return { ok: false, error: "accion_desconocida" };
}


// ================================================================================================
// BAJA AUTOMÁTICA MENSUAL (puente versión 66)
// El día 1 de cada mes (activador mensual, entre las 00:00 y la 01:00 de Bolivia) da de baja a los clientes ACTIVOS
// que no pagaron (del 25 al 30, por adelantado) la declaración del mes que terminó ni la facturación del mes que empieza,
// igual que «⛔ Dar de baja a los no recepcionados» de Control del mes. Ej. el 1 de enero: declaración de DICIEMBRE o
// facturación de ENERO.
//  · Cuenta como pagado: declaración del período, facturación del mes, cualquier mes POSTERIOR (pagos adelantados),
//    o un pago de declaración/facturación de un período ATRASADO hecho durante el mes que terminó
//    (ej. en diciembre pagó la declaración de marzo), por NIT o por código de cliente. No da de baja a quien tiene un pago de esos meses EN REVISIÓN en la pasarela.
//  · Pasa a CLIENTE INACTIVO, deja cada cambio en bdlog y el lote completo (accion «baja_masiva»), así el Panel
//    puede «↶ Deshacer última baja».
//  · Los correos de suspensión quedan en config/bajaAuto y los manda bajaAutoCorreos (activador cada hora) por partes.
//  · Freno de seguridad: si saldría de baja más del 40 % de los activos, o casi no hay recepciones, NO hace nada y avisa.
// Activadores (Apps Script → Activadores): bajaAutoMensual = mensual, día 1, de 00:00 a 01:00 · bajaAutoCorreos = cada hora.
// bajaAutoSimular() = ver la lista sin cambiar nada (te llega por correo).
// ================================================================================================
var BAJA_EST = "CLIENTE INACTIVO";
var BAJA_TXT_DECL = { asunto: "Suspensión de tu servicio en CONTAX", texto: "Estimado/a {nombre}:\n\nTe informamos que, al no haber renovado tu suscripción del mes de {mes} (declaración del período {periodo}), procedimos con la suspensión del servicio y tu cuenta quedó como cliente inactivo.\n\nSi deseas reactivarlo, puedes pagar desde nuestra pasarela: https://nummerospanel.contaxbolivia.com/pagos.html?nit={nit}\nApenas registremos tu pago, reactivamos tu servicio.\n\nSi crees que se trata de un error, responde a este correo o escríbenos por WhatsApp.\n\nSaludos cordiales,\nEquipo CONTAX" };
var BAJA_TXT_FACT = { asunto: "Suspensión de tu servicio de facturación en CONTAX", texto: "Estimado/a {nombre}:\n\nTe informamos que, al no haber renovado tu suscripción de facturación del mes de {mes}, procedimos con la suspensión del servicio de emisión de facturas y tu cuenta quedó como cliente inactivo.\n\nSi deseas reactivarlo, puedes pagar desde nuestra pasarela: https://nummerospanel.contaxbolivia.com/pagos.html?nit={nit}\nApenas registremos tu pago, reactivamos tu servicio.\n\nSi crees que se trata de un error, responde a este correo o escríbenos por WhatsApp.\n\nSaludos cordiales,\nEquipo CONTAX" };
var BAJA_MAX_PCT = 0.40;

function bajaAutoMensual() {
  var hoy = Utilities.formatDate(new Date(), "America/La_Paz", "yyyy-MM-dd");
  if (hoy.slice(8) !== "01") return;   // solo el día 1 (por si alguien cambia el activador)
  var cfg = fsGet_("config/bajaAuto") || {};
  if (cfg.desactivada === true) return;
  if (cfg.ultimoMes === hoy.slice(0, 7)) return;   // ya se hizo este mes
  bajaAuto_(false, hoy);
}
function bajaAutoSimular() { return bajaAuto_(true, Utilities.formatDate(new Date(), "America/La_Paz", "yyyy-MM-dd")); }

function bajaPerMenos_(k, n) { var y = Number(k.slice(0, 4)), m = Number(k.slice(5, 7)) - n; while (m < 1) { m += 12; y--; } return y + "-" + ("0" + m).slice(-2); }
function bajaPerTxt_(k) { return PAS_MESES[Number(k.slice(5, 7)) - 1] + " " + k.slice(0, 4); }
function bajaNorm_(t) { return String(t == null ? "" : t).toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
function bajaNit_(v) { return String(v == null ? "" : v).replace(/\D/g, ""); }
// Igual que recCategoria / recCatDe del Panel
function bajaCat_(r) {
  if (r.tipo) return r.tipo;
  var s = bajaNorm_((r.servicio || r.servicioNombre || "") + " " + (r.detalleServicio || ""));
  if (/ACTIVACION EN YANGO/.test(s)) return "declaracion";
  if (/FACTURAC/.test(s)) return "facturacion";
  if (/BALANCE|EEFF|ESTADO FINANC|SERVICIOS CONTABLES/.test(s)) return "eeff";
  if (/TRAMITE|MATRICULA|ROE|SEPREC|ACTUALIZ/.test(s)) return "tramite";
  if (/DECLARAC|MENSUAL|DDJJ|FORM 110|RC IVA/.test(s)) return "declaracion";
  return "otro";
}
// Igual que recPeriodoKey del Panel
function bajaPer_(r) {
  if (r.periodoTipo === "mes" && r.periodoMes && r.periodoAnio) return r.periodoAnio + "-" + ("0" + r.periodoMes).slice(-2);
  var M = ["ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"];
  var t = bajaNorm_(r.mesRecepcion).replace("SETIEMBRE", "SEPTIEMBRE"), mi = -1;
  for (var i = 0; i < 12; i++) if (t.indexOf(M[i]) >= 0) { mi = i; break; }
  if (mi < 0) return "";
  var y = (t.match(/20\d{2}/) || [])[0];
  if (!y) { var yy = t.match(/[./>\-\s](\d{2})\b/); if (yy) y = "20" + yy[1]; }
  if (!y) {
    var f = String(r.fechaISO || ""), fy = Number(f.slice(0, 4)), fm = Number(f.slice(5, 7));
    if (!fy) return "";
    var ref = fy * 12 + (fm - 1);
    y = [fy + 1, fy, fy - 1].filter(function (c) { return c * 12 + mi <= ref + 1; })[0];
  }
  return y + "-" + ("0" + (mi + 1)).slice(-2);
}
// Campo de la Base de Datos por su clave (los documentos guardan los títulos del Sheet, a veces con «20.» adelante)
function bajaCampo_(c, key) {
  for (var h in c) {
    var n = String(h).replace(/^\s*\d+\s*[.\-)]\s*/, "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim(), k = null;
    if (n.indexOf("estado") >= 0 && n.indexOf("usuario") >= 0) k = "estado";
    else if (n.indexOf("costo") >= 0) k = "costo";
    else if (n.indexOf("suscriptor") >= 0) k = "suscriptor";
    else if (n.indexOf("correo") >= 0 && n.indexOf("seprec") < 0) k = "correo";
    else if (n.indexOf("codigo") >= 0) k = "codigoId";
    else if (n.indexOf("razon") >= 0) k = "razon";
    else if (n === "nombre") k = "nombre";
    else if (n === "nit") k = "nit";
    if (k === key) return { h: h, v: String(c[h] == null ? "" : c[h]).trim() };
  }
  return { h: "", v: "" };
}
function bajaEsActivo_(c) { return bajaNorm_(bajaCampo_(c, "estado").v).replace(/\s+/g, " ").trim() === "ACTIVO"; }
function bajaEsFact_(c) {
  var g = bajaNorm_(bajaCampo_(c, "suscriptor").v);
  if (/FACTURAC/.test(g)) return true;
  if (/DECLARAC/.test(g)) return false;
  var s = bajaCampo_(c, "costo").v.replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".").replace(/[^\d.]/g, "");
  return parseFloat(s) === 20;
}
function bajaPrimerNombre_(n) { var t = String(n || "").trim(); if (!t) return "cliente"; return t.split(/\s+/).slice(0, 2).map(function (p) { return p.charAt(0) + p.slice(1).toLowerCase(); }).join(" "); }
// Recepciones desde 2026 (solo los campos que hacen falta)
function bajaRecepciones_() {
  var campos = ["tipo", "servicio", "servicioNombre", "detalleServicio", "periodoTipo", "periodoMes", "periodoAnio", "mesRecepcion", "fechaISO", "nit", "clienteId", "eliminado", "pasarela.estado"];
  var q = { structuredQuery: { from: [{ collectionId: "recepciones" }], select: { fields: campos.map(function (f) { return { fieldPath: f }; }) },
    where: { fieldFilter: { field: { fieldPath: "fechaISO" }, op: "GREATER_THAN_OR_EQUAL", value: { stringValue: "2026-01-01" } } } } };
  var res = fsReq_(fsBase_() + ":runQuery", "post", q) || [];
  return res.filter(function (x) { return x.document; }).map(function (x) { return fsDec_(x.document.fields || {}); });
}

function bajaAuto_(simular, hoy) {
  // Ciclo: del 25 al 30 de cada mes se paga POR ADELANTADO la declaración de ese mes y la facturación del mes siguiente.
  // El 1 de enero se revisa: declaración de DICIEMBRE y facturación de ENERO (pagadas en diciembre).
  var mesHoy = hoy.slice(0, 7), per = bajaPerMenos_(mesHoy, 1), perF = mesHoy, perAnt = bajaPerMenos_(mesHoy, 2);
  var recs = bajaRecepciones_(), bd = fsListar_("bdclientes", 20000);
  var pagados = {}, rev = {};
  recs.forEach(function (r) {
    var cat = bajaCat_(r); if (cat !== "declaracion" && cat !== "facturacion") return;
    var k = bajaPer_(r); if (!k || r.eliminado === true) return;
    var est = r.pasarela && r.pasarela.estado, n = bajaNit_(r.nit), id = String(r.clienteId || "").trim();
    // Cuenta como pagado: el período que toca o uno posterior (adelantado), o una declaración/facturación ATRASADA
    // pagada durante el mes que terminó (ej. en diciembre pagó la de marzo). No cuenta el pago tardío del ciclo
    // anterior (declaración de noviembre / facturación de diciembre pagadas a inicios de diciembre).
    var mesRec = r.fechaISO ? Utilities.formatDate(new Date(r.fechaISO), "America/La_Paz", "yyyy-MM") : "";
    var cicloAnt = (cat === "declaracion" && k === perAnt) || (cat === "facturacion" && k === per);
    var cuenta = (cat === "declaracion" && k >= per) || (cat === "facturacion" && k >= perF) || (mesRec === per && !cicloAnt);
    if (!cuenta || est === "rechazado") return;
    if (est === "revision") { if (n) rev[n] = 1; return; }
    if (n) pagados[n] = 1; if (id) pagados["id:" + id] = 1;
  });
  var activos = bd.filter(bajaEsActivo_), lista = [], enRevision = [];
  activos.forEach(function (c) {
    var n = bajaNit_(bajaCampo_(c, "nit").v), id = bajaCampo_(c, "codigoId").v;
    if ((n && pagados[n]) || (id && pagados["id:" + id])) return;
    var x = { docid: c._id, nombre: bajaCampo_(c, "nombre").v || bajaCampo_(c, "razon").v, nit: n, correo: bajaCampo_(c, "correo").v.toLowerCase(), fact: bajaEsFact_(c), antes: bajaCampo_(c, "estado").v, hEst: bajaCampo_(c, "estado").h };
    if (n && rev[n]) enRevision.push(x); else lista.push(x);
  });
  lista.sort(function (a, b) { return a.nombre.localeCompare(b.nombre); });
  var resumen = { per: per, perF: perF, activos: activos.length, recepciones: recs.length, baja: lista.length, enRevision: enRevision.length };
  // Freno de seguridad
  var frena = recs.length < 300 || activos.length < 20 || lista.length > activos.length * BAJA_MAX_PCT;
  if (simular || frena) {
    var t = (frena && !simular ? "⚠ La baja automática NO se hizo: saldrían de baja demasiados clientes (" + lista.length + " de " + activos.length + " activos) o no se pudieron leer las recepciones (" + recs.length + "). Revisa Control del mes y hazla a mano si corresponde.\n\n" : "Simulación: no se cambió nada.\n\n") +
      "Declaración del período " + bajaPerTxt_(per) + " · facturación de " + bajaPerTxt_(perF) + "\nActivos: " + activos.length + " · saldrían de baja: " + lista.length + " · con pago en revisión (no se tocan): " + enRevision.length + "\n\n" +
      lista.map(function (x, i) { return (i + 1) + ". " + x.nombre + " · NIT " + x.nit + " · " + (x.fact ? "facturación" : "declaración") + (x.correo ? "" : " · sin correo"); }).join("\n");
    try { GmailApp.sendEmail(EMPRESA.correo, (frena && !simular ? "⚠ Baja automática detenida · " : "Simulación de baja automática · ") + bajaPerTxt_(perF), t, { name: "Panel NUMMEROS" }); } catch (e) { console.error(e); }
    if (frena && !simular) { try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "baja_auto_detenida", nombre: "Baja automática " + bajaPerTxt_(perF), detalle: lista.length + " de " + activos.length + " activos; " + recs.length + " recepciones", porUid: "puente", porNombre: "Baja automática" }); } catch (e) {} }
    resumen.frena = frena; resumen.lista = lista.map(function (x) { return x.nombre + " · " + x.nit; });
    console.log(JSON.stringify(resumen));
    return resumen;
  }
  // Marca el mes como hecho ANTES de empezar (así nunca se repite)
  fsUpsert_("config/bajaAuto", { ultimoMes: mesHoy, ultimoISO: new Date().toISOString(), pendientes: [], enviados: 0, fallidos: [] });
  var hechos = [], fallaron = [], correos = [], mesPago = bajaPerTxt_(perF).toLowerCase(), writes = [];
  var raiz = "projects/" + PAS.proyecto + "/databases/(default)/documents/", ahoraISO = new Date().toISOString();
  lista.forEach(function (x) {
    var o = { _upd: Date.now() }, h = x.hEst || "Estado Usuario"; o[h] = BAJA_EST;
    writes.push({ update: { name: raiz + "bdclientes/" + x.docid, fields: fsEnc_(o).mapValue.fields }, updateMask: { fieldPaths: [fsCampo_(h), "_upd"] }, currentDocument: { exists: true }, _x: x });
    var perTxt = x.fact ? "facturación de " + bajaPerTxt_(perF) : "declaración de " + bajaPerTxt_(per);
    writes.push({ update: { name: raiz + "bdlog/" + Utilities.getUuid().replace(/-/g, "").slice(0, 20), fields: fsEnc_({ fechaISO: ahoraISO, accion: "cambio_estado", nombre: x.nombre, estadoAnterior: x.antes, estadoNuevo: BAJA_EST, detalle: "Baja automática por no recepcionar " + perTxt, porUid: "puente", porNombre: "Baja automática" }).mapValue.fields } });
  });
  // Se guarda en tandas de 400 (cada tanda entra completa o no entra)
  for (var w = 0; w < writes.length; w += 400) {
    var tanda = writes.slice(w, w + 400), xs = tanda.filter(function (t) { return t._x; }).map(function (t) { return t._x; });
    try { fsReq_(fsBase_() + ":commit", "post", { writes: tanda.map(function (t) { var c = {}; for (var k in t) if (k !== "_x") c[k] = t[k]; return c; }) }); xs.forEach(function (x) { hechos.push({ docid: x.docid, nombre: x.nombre, antes: x.antes }); }); }
    catch (e) { xs.forEach(function (x) { fallaron.push(x.nombre); }); console.error(e); }
  }
  hechos.forEach(function (h) {
    var x = lista.filter(function (l) { return l.docid === h.docid; })[0];
    if (!x || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x.correo) || correos.some(function (c) { return c.correo === x.correo; })) return;
    var b = x.fact ? BAJA_TXT_FACT : BAJA_TXT_DECL;
    var llenar = function (s) { return s.replace(/\{nombre\}/g, bajaPrimerNombre_(x.nombre)).replace(/\{cliente\}/g, x.nombre).replace(/\{nit\}/g, x.nit).replace(/\{mes\}/g, mesPago).replace(/\{periodo\}/g, bajaPerTxt_(per)); };
    correos.push({ correo: x.correo, asunto: llenar(b.asunto), texto: llenar(b.texto) });
  });
  try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "baja_masiva", nombre: "Baja automática · no pagaron " + bajaPerTxt_(perF), grupo: "auto", estadoAnterior: "", estadoNuevo: BAJA_EST, detalle: hechos.length + " clientes", lote: hechos, periodo: per, porUid: "puente", porNombre: "Baja automática" }); } catch (e) { console.error(e); }
  fsUpsert_("config/bajaAuto", { pendientes: correos, total: correos.length, hechos: hechos.length, noSePudo: fallaron, resumen: JSON.stringify(resumen) });
  bajaAutoCorreos();   // empieza a mandar los correos; si faltan, el activador de cada hora sigue
  return { ok: true, hechos: hechos.length, correos: correos.length, fallaron: fallaron };
}
// Manda los correos pendientes de la última baja automática (por partes: cada hora sigue con los que falten)
function bajaAutoCorreos() {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(1000)) return;
  try {
    var cfg = fsGet_("config/bajaAuto") || {}, pend = cfg.pendientes || [];
    if (!pend.length) return;
    var inl = {}, bC = logoBlob_("contax-logo.png", "contax.png"), bN = logoBlob_("nummeros-firma.png", "nummeros.png");
    if (bC) inl.logoContax = bC; if (bN) inl.logoNummeros = bN;
    var t0 = Date.now(), env = Number(cfg.enviados || 0), fall = cfg.fallidos || [], limite = false;
    while (pend.length && Date.now() - t0 < 3 * 60 * 1000) {
      var x = pend[0];
      try {
        GmailApp.sendEmail(x.correo, x.asunto, x.texto, { name: EMPRESA.nombre, replyTo: EMPRESA.correo, htmlBody: correoAvisoHTML_(x, !!bC, !!bN, []), inlineImages: inl });
        env++; pend.shift();
      } catch (e) {
        var m = String(e && e.message || e);
        if (/limit|límite|cuota|quota|too many|demasiad/i.test(m)) { limite = true; break; }
        fall.push(x.correo + ": " + m.slice(0, 80)); pend.shift();
      }
    }
    fsUpsert_("config/bajaAuto", { pendientes: pend, enviados: env, fallidos: fall.slice(-50) });
    if (!pend.length) {
      try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "correo_masivo", nombre: "baja_auto_" + (cfg.ultimoMes || ""), detalle: "Baja automática: correo de suspensión enviado a " + env + " clientes", porUid: "puente", porNombre: "Baja automática" }); } catch (e) {}
      var r = {}; try { r = JSON.parse(cfg.resumen || "{}"); } catch (e) {}
      var txt = "La baja automática del " + (cfg.ultimoMes || "") + "-01 terminó.\n\n" +
        "Declaración del período " + (r.per ? bajaPerTxt_(r.per) : "") + " · facturación de " + (r.perF ? bajaPerTxt_(r.perF) : "") + "\n" +
        "Clientes dados de baja: " + (cfg.hechos || 0) + " de " + (r.activos || "?") + " activos\n" +
        "Con pago en revisión (no se tocaron): " + (r.enRevision || 0) + "\n" +
        "Correos de suspensión enviados: " + env + (fall.length ? " · fallaron " + fall.length + ":\n" + fall.slice(0, 20).join("\n") : "") + "\n" +
        ((cfg.noSePudo || []).length ? "\nNo se pudo dar de baja a: " + cfg.noSePudo.join("; ") + "\n" : "") +
        "\nSi algo salió mal: Panel → Control del mes → No recepcionados → «↶ Deshacer última baja».";
      try { GmailApp.sendEmail(EMPRESA.correo, "Baja automática hecha · " + (cfg.hechos || 0) + " clientes", txt, { name: "Panel NUMMEROS" }); } catch (e) { console.error(e); }
    }
  } finally { lock.releaseLock(); }
}


// =====================================================================
//  BOT DE TELEGRAM (puente 72 → 74; pedidos de Jhonny, 13/12/2026)
//  · Egresos: foto/PDF de un comprobante de gasto (o «35 taxi») → la IA lo lee y se crea el egreso en «egresos»
//    (origen "telegram", porRevisar). Se anota la CUENTA DE ORIGEN (de dónde salió el pago); si la IA no la
//    reconoce, el bot pregunta con botones. Botones para la cuenta contable, la cuenta de origen y anular.
//  · Cobros (/cobro o texto «cobro …» junto a la foto): el comprobante de un cobro queda en «tgCobros» y el equipo
//    lo registra en Panel → Recepción → Registrar («📥 Cobros de Telegram»).
//  · /resumen: gastos del mes por cuenta contable y por cuenta de origen, comparados con el mes anterior.
//  · /buscar (o escribir un nombre/NIT en el chat privado): datos del cliente, último pago y enlace de la pasarela.
//  · Avisos al celular (se eligen por persona en Panel → Configuración → Bot de Telegram): pagos de la pasarela,
//    retiros de billetera y resumen de cada mañana (8:00).
//  - El token NO va en el código: está en las Propiedades del script (TG_TOKEN). Usuarios en TG_USUARIOS.
//  - Se revisan los mensajes con el activador de tiempo «tgRevisar» (cada minuto); no usa webhook.
// =====================================================================
var TG_CUENTAS_DEF = ["ALQUILER", "AGUA", "LUZ", "INTERNET", "SUELDOS", "LINEA CORPORATIVA", "IMPUESTOS", "INTERESES"];
var TG_ORIGENES_DEF = ["BANCO GANADERO ·1332 · MARIA SOLEDAD MASAPAIJA", "YOLO · SOLEDAD MASAPAIJA", "YOLO · JHONNY MENACHO",
  "PE$O · SOLEDAD MASAPAIJA", "PE$O · JHONNY MENACHO", "MERCANTIL · SOLEDAD MASAPAIJA", "MERCANTIL · JHONNY MENACHO", "EFECTIVO (CAJA)"];
var TG_PASARELA_URL = "https://nummerospanel.contaxbolivia.com/pagos.html?nit=";
function tgProps_() { return PropertiesService.getScriptProperties(); }
function tgToken_() { return String(tgProps_().getProperty("TG_TOKEN") || "").trim(); }
function tgUsuarios_() { try { return JSON.parse(tgProps_().getProperty("TG_USUARIOS") || "{}"); } catch (e) { return {}; } }
function tgUsuariosGuardar_(u) { tgProps_().setProperty("TG_USUARIOS", JSON.stringify(u)); }
function tgApi_(metodo, datos, token) {
  var r = UrlFetchApp.fetch("https://api.telegram.org/bot" + (token || tgToken_()) + "/" + metodo,
    { method: "post", contentType: "application/json", payload: JSON.stringify(datos || {}), muteHttpExceptions: true });
  var j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) {}
  return j;
}
function tgEsc_(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function tgEnviar_(chat, texto, botones) {
  var d = { chat_id: chat, text: texto, parse_mode: "HTML", disable_web_page_preview: true };
  if (botones) d.reply_markup = { inline_keyboard: botones };
  return tgApi_("sendMessage", d);
}
function tgEditar_(chat, msgId, texto, botones) {
  return tgApi_("editMessageText", { chat_id: chat, message_id: msgId, text: texto, parse_mode: "HTML", disable_web_page_preview: true, reply_markup: { inline_keyboard: botones || [] } });
}
function tgLista_(l, def) { l = (l || []).map(function (x) { return String(x || "").trim(); }).filter(Boolean); return l.length ? l : def; }
function tgCuentas_() { var app = pasCfgApp(); return tgLista_(app.recListas && app.recListas.cuentas, TG_CUENTAS_DEF); }
function tgOrigenes_() { return tgLista_(pasCfgApp().egOrigenes, TG_ORIGENES_DEF); }
function tgHoy_() { return Utilities.formatDate(new Date(), "America/La_Paz", "dd/MM/yyyy"); }
function tgNorm_(t) { return String(t || "").toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Z0-9$ ]/g, " ").replace(/\s+/g, " ").trim(); }
var TG_AYUDA = "🧾 <b>Bot de CONTAX</b>\n\n" +
  "• <b>Gasto:</b> mándame la <b>foto</b> o el <b>PDF</b> del comprobante (puedes escribir algo junto a la foto). Sin comprobante: <code>35 taxi al banco</code>.\n" +
  "• <b>Cobro:</b> escribe /cobro y mándame el comprobante (o escribe «cobro» junto a la foto). Queda en Panel → Recepción para registrarlo.\n" +
  "• /resumen · gastos del mes por cuenta.\n" +
  "• /buscar nombre o NIT · datos de un cliente (en el chat privado basta con escribir el nombre o el NIT).\n" +
  "• /cuentas · lista de cuentas contables. /nuevacuenta NOMBRE · crea una. En cada gasto, «➕ Nueva cuenta» la crea y la asigna.\n" +
  "• /excel · te mando en Excel los gastos del mes (otro mes: <code>/excel 11/2026</code>).\n" +
  "• Si un gasto se parece a otro ya anotado (mismo monto y proveedor o detalle en pocos días), te aviso para que lo anules si está repetido.\n\n" +
  "• 🤖 <b>Pregúntale a la IA</b> sobre los gastos: <code>/ia ¿cuánto gastamos en taxi este mes?</code> (en privado basta con escribir la pregunta).\n\n" +
  "En un grupo: <code>gasto 35 taxi</code>, <code>/buscar …</code> y, para la IA, <code>/ia …</code>, mencionar al bot o responder a su mensaje.";
// Activador de tiempo (cada minuto): lee los mensajes nuevos del bot y los atiende
function tgRevisar() {
  var token = tgToken_(), tokenC = tgProps_().getProperty("TGC_TOKEN"); if (!token && !tokenC) return;
  // Marca propia (no el candado del script, que usa la pasarela al confirmar pagos)
  var cache = CacheService.getScriptCache(); if (cache.get("tg_corriendo")) return; cache.put("tg_corriendo", "1", 300);
  try {
    try { tgcRevisar_(); } catch (e) { console.error(e); }   // bot de clientes (puente 75)
    try { tgcRecordatorios_(); } catch (e) { console.error(e); }
    if (!token) return;
    var p = tgProps_(), offset = Number(p.getProperty("TG_OFFSET") || 0);
    if (p.getProperty("TG_CMDS") !== "4") { tgComandos_(token); p.setProperty("TG_CMDS", "4"); }
    var r = tgApi_("getUpdates", { offset: offset, timeout: 0, allowed_updates: ["message", "callback_query"] }, token);
    (r.result || []).forEach(function (u) {
      p.setProperty("TG_OFFSET", String(u.update_id + 1));   // aunque falle, no se vuelve a procesar
      try { if (u.callback_query) tgBoton_(u.callback_query); else if (u.message) tgMensaje_(u.message); }
      catch (e) { console.error(e); try { tgEnviar_((u.message || (u.callback_query || {}).message || {}).chat.id, "⚠️ No pude hacerlo: " + tgEsc_(e.message || e) + "\nInténtalo de nuevo o hazlo en el Panel."); } catch (e2) {} }
    });
    try { tgDiarioSiToca_(); } catch (e) { console.error(e); }
    try { wgMantener_(); } catch (e) { console.error(e); }   // totales del widget del iPhone (puente 88)
  } finally { cache.remove("tg_corriendo"); }
}
function tgComandos_(token) {
  tgApi_("setMyCommands", { commands: [
    { command: "resumen", description: "Gastos del mes por cuenta" },
    { command: "excel", description: "Gastos del mes en Excel" },
    { command: "cuentas", description: "Lista de cuentas contables" },
    { command: "nuevacuenta", description: "Crear una cuenta contable" },
    { command: "cobro", description: "Registrar el comprobante de un cobro" },
    { command: "ia", description: "Preguntarle a la IA sobre los gastos" },
    { command: "buscar", description: "Buscar un cliente por nombre o NIT" },
    { command: "ayuda", description: "Cómo usar el bot" }] }, token);
}
function tgSolicitar_(usuarios, id, de, nombreTg) {
  usuarios.solicitudes = usuarios.solicitudes || {};
  if (!usuarios.solicitudes[id]) { usuarios.solicitudes[id] = { nombre: nombreTg, usuario: de.username || "", fechaISO: new Date().toISOString() }; tgUsuariosGuardar_(usuarios); }
}
function tgMensaje_(m) {
  var de = m.from || {}, id = String(de.id || ""), chat = m.chat.id, nombreTg = [de.first_name, de.last_name].filter(Boolean).join(" ");
  // En un grupo solo atiende a las personas autorizadas y no responde a la charla:
  // fotos/PDF = comprobantes; texto solo con «gasto …», /resumen, /buscar, /cobro.
  var grupo = m.chat.type === "group" || m.chat.type === "supergroup";
  if (!grupo && m.chat.type !== "private") return;
  var usuarios = tgUsuarios_(), yo = (usuarios.permitidos || {})[id];
  var texto = String(m.text || m.caption || "").trim().replace(/@[A-Za-z0-9_]+bot\b/i, "").trim();
  var cmd = (texto.match(/^\/([a-z]+)/i) || [])[1]; cmd = cmd ? cmd.toLowerCase() : "";
  if (!yo) {
    // Puente 81: en el grupo, quien manda un comprobante (foto/PDF), «gasto …» o un comando sin estar
    // autorizado también queda en «Piden acceso» (antes se ignoraba en silencio y no llegaba al Panel).
    var pideEnGrupo = grupo && (m.photo || m.document || cmd || /^gasto\b/i.test(texto));
    if (!grupo || pideEnGrupo) {
      var yaPidio = !!(usuarios.solicitudes || {})[id];
      tgSolicitar_(usuarios, id, de, nombreTg);
      // En el grupo avisa una sola vez cada 6 h por persona, para no llenar la charla.
      var cacheG = CacheService.getScriptCache(), kG = "tg_pide_" + id;
      if (!grupo || !cacheG.get(kG)) {
        if (grupo) cacheG.put(kG, "1", 21600);
        var txtP = "👋 Hola " + tgEsc_(nombreTg) + ". Todavía no estás autorizado en el bot de egresos." +
          (yaPidio ? "" : "\n\nTu pedido de acceso ya le llegó al administrador (Panel → Configuración → Bot de Telegram).") +
          "\nCuando te autorice, vuelve a mandar los comprobantes (los de antes no se anotaron).";
        if (grupo) tgApi_("sendMessage", { chat_id: chat, reply_to_message_id: m.message_id, parse_mode: "HTML", text: txtP }, tgToken_());
        else tgEnviar_(chat, txtP);
      }
    }
    return;
  }
  var arg = texto.replace(/^\/[a-z]+\s*/i, "").trim();
  if (cmd === "start" || cmd === "ayuda" || cmd === "help") { tgEnviar_(chat, TG_AYUDA); return; }
  // Puente 82: cuentas contables desde el bot
  if (cmd === "cuentas") return tgEnviar_(chat, "📂 <b>Cuentas contables</b>\n" + tgCuentas_().map(function (c, i) { return (i + 1) + ". " + tgEsc_(c); }).join("\n") + "\n\nPara crear una: <code>/nuevacuenta NOMBRE</code>");
  if (cmd === "nuevacuenta") {
    if (!arg) return tgEnviar_(chat, "Escribe el nombre, ej. <code>/nuevacuenta PUBLICIDAD</code>");
    var rc = tgCuentaNueva_(arg, yo);
    return tgEnviar_(chat, rc.error ? "⚠️ " + tgEsc_(rc.error) : (rc.nueva ? "✅ Cuenta creada: <b>" : "Esa cuenta ya existe: <b>") + tgEsc_(rc.cuenta) + "</b>");
  }
  var modoC = CacheService.getScriptCache().get("tg_modo_" + id);
  if (modoC && modoC.indexOf("cuenta|") === 0 && texto && !cmd && !m.photo && !m.document) {
    var pc = modoC.split("|");
    // En el grupo solo vale si responde al mensaje del bot que pidió el nombre
    if (!grupo || (m.reply_to_message && String(m.reply_to_message.message_id) === pc[2])) {
      CacheService.getScriptCache().remove("tg_modo_" + id);
      return tgCuentaParaGasto_(chat, yo, pc[1], texto);
    }
  }
  // Puente 86: preguntas con IA (en el grupo: /ia, mencionar al bot o responder a su mensaje)
  var esIA = cmd === "ia" || cmd === "pregunta";
  if (!esIA && grupo && texto && !cmd && !m.photo && !m.document && !/^gasto\b/i.test(texto)) {
    var botU = String(tgProps_().getProperty("TG_BOT") || "").toLowerCase(), crudo = String(m.text || m.caption || "").toLowerCase();
    var rm = m.reply_to_message, rf = rm && rm.from;
    if ((botU && crudo.indexOf("@" + botU) >= 0) || (rf && rf.is_bot && (!botU || String(rf.username || "").toLowerCase() === botU))) esIA = true;
  }
  if (esIA) return tgIA_(m, yo, cmd ? arg : texto, grupo);
  if (cmd === "resumen") return tgResumen_(chat, arg);
  if (cmd === "excel") return tgExcel_(chat, arg);
  if (cmd === "buscar" || cmd === "cliente") return arg ? tgBuscar_(chat, arg) : tgEnviar_(chat, "Escribe el nombre o el NIT, ej. <code>/buscar juan perez</code>");
  if (cmd === "cobro") {
    CacheService.getScriptCache().put("tg_modo_" + id, "cobro", 900);
    tgEnviar_(chat, "📥 Mándame la <b>foto o PDF</b> del comprobante del cobro (en los próximos 15 minutos). Si sabes el NIT o el nombre del cliente, escríbelo junto a la foto.");
    return;
  }
  if (m.photo || m.document) {
    var modo = CacheService.getScriptCache().get("tg_modo_" + id);
    var esCobro = modo === "cobro" || /^(cobro|ingreso)\b/i.test(texto);
    if (esCobro) CacheService.getScriptCache().remove("tg_modo_" + id);
    return tgComprobante_(m, yo, texto.replace(/^(cobro|ingreso)\b[\s:,-]*/i, ""), grupo, esCobro);
  }
  if (grupo) {
    var g = texto.match(/^\/?gasto\s+(.+)$/i); if (!g) return;
    return tgGastoTexto_(chat, yo, g[1].trim(), true);
  }
  if (!texto) { tgEnviar_(chat, TG_AYUDA); return; }
  if (/^\s*(?:bs\.?\s*)?\d+(?:[.,]\d{1,2})?\s+\S/i.test(texto) && !/^\d{5,}\s*$/.test(texto)) return tgGastoTexto_(chat, yo, texto, false);
  if (tgEsPregunta_(texto)) return tgIA_(m, yo, texto, false);
  return tgBuscar_(chat, texto);
}
function tgGastoTexto_(chat, yo, texto, enGrupo) {
  var t = texto.match(/^\s*(?:bs\.?\s*)?(\d+(?:[.,]\d{1,2})?)\s+(.{2,})$/i);
  if (!t) { tgEnviar_(chat, enGrupo ? "Escríbelo así: <code>gasto 35 taxi al banco</code>" : "Escribe el monto y el detalle, ej. <code>35 taxi al banco</code>"); return; }
  var ef = tgOrigenes_().filter(function (o) { return /EFECTIVO|CAJA/i.test(o); })[0] || "";
  tgCrear_(chat, yo, { importe: pasNum_(t[1]), detalle: t[2].trim(), cuentaContable: "", tipoPago: "EFECTIVO", fecha: tgHoy_(), cuentaOrigen: ef });
}
function tgDescargar_(m) {
  var fileId, mime;
  if (m.photo) { fileId = m.photo[m.photo.length - 1].file_id; mime = "image/jpeg"; }
  else {
    mime = String(m.document.mime_type || "");
    if (!/^image\/|pdf$/.test(mime)) return { error: "Solo puedo leer fotos (JPG/PNG) o PDF." };
    if (Number(m.document.file_size || 0) > 10 * 1024 * 1024) return { error: "El archivo pesa más de 10 MB. Mándame una foto o un PDF más liviano." };
    fileId = m.document.file_id;
  }
  var f = tgApi_("getFile", { file_id: fileId });
  if (!f.ok) throw new Error("Telegram no me dio el archivo.");
  var bytes = UrlFetchApp.fetch("https://api.telegram.org/file/bot" + tgToken_() + "/" + f.result.file_path).getContent();
  return { dataUrl: "data:" + mime + ";base64," + Utilities.base64Encode(bytes) };
}
function tgComprobante_(m, yo, texto, enGrupo, esCobro) {
  var chat = m.chat.id;
  var arch = tgDescargar_(m);
  if (arch.error) { if (!enGrupo) tgEnviar_(chat, arch.error); return; }
  tgApi_("sendChatAction", { chat_id: chat, action: "typing" });
  if (esCobro) return tgCobro_(chat, yo, texto, arch.dataUrl, m);
  var dataUrl = arch.dataUrl, cuentas = tgCuentas_(), origenes = tgOrigenes_();
  var prompt = "Eres un asistente contable en Bolivia. El archivo (imagen o PDF) es un comprobante de un GASTO de la empresa: factura, recibo, nota de venta o comprobante de pago/transferencia. " +
    "Responde ÚNICAMENTE con un JSON válido (sin texto extra, sin ```), con estas claves exactas: " +
    '{"esComprobante":true,"proveedor":"","concepto":"","importe":"","moneda":"","fecha":"","nroFactura":"","nroOperacion":"","banco":"","depositante":"","metodo":"","cuenta":"","origenBanco":"","origenCuenta":"","origenTitular":"","origen":""}. ' +
    "importe = el TOTAL pagado, solo el número (ej. 150.00). fecha en formato dd/mm/aaaa. proveedor = a quién se le pagó. concepto = qué se compró o pagó, corto. " +
    "metodo: \"QR\", \"TRANSFERENCIA\", \"EFECTIVO\" o \"TARJETA\". cuenta = la cuenta contable que mejor corresponde, elegida EXACTAMENTE de esta lista: " + JSON.stringify(cuentas) + " (si ninguna corresponde, cadena vacía). " +
    "CUENTA DE ORIGEN (de dónde SALIÓ el dinero, quien pagó u ordenó la transferencia; NO la cuenta que recibió): origenBanco = banco o billetera de origen, origenCuenta = número de la cuenta de origen tal como aparece (aunque esté oculto en parte, ej. ****1332), origenTitular = nombre del titular que pagó. " +
    "origen = la cuenta de origen elegida EXACTAMENTE de esta lista solo si coincide claramente por banco y titular o por los últimos dígitos: " + JSON.stringify(origenes) + "; si no se ve o no estás seguro, cadena vacía. " +
    "esComprobante=false si la imagen no es un comprobante de gasto. Si un dato no aparece, cadena vacía." +
    (texto ? " El usuario escribió junto al archivo: «" + texto.slice(0, 300) + "» (úsalo para el concepto, la cuenta y la cuenta de origen)." : "");
  var ia = pasIALeer_(dataUrl, prompt, "Egreso Telegram");
  if (ia.error) { tgEnviar_(chat, ia.error === "sin_clave" ? "Falta la clave de la IA en Panel → Configuración → IA." : "La IA está ocupada en este momento 😕. Vuelve a mandarme el comprobante en un minuto."); return; }
  var x = ia.data || {};
  if (x.esComprobante === false) { if (!enGrupo) tgEnviar_(chat, "Eso no parece un comprobante de gasto. Si lo es, mándame una foto más clara. (Si es un cobro, usa /cobro.)"); return; }
  var nroOp = String(x.nroOperacion || "").replace(/\s/g, "");
  if (nroOp) {
    var ya = fsQuery_("egresos", [["compNroOperacion", "EQUAL", nroOp]], 1);
    if (ya.length) { tgEnviar_(chat, "⚠️ Ese comprobante ya está registrado (Gasto N° " + tgEsc_(ya[0].data.nroGasto) + "). No lo anoté de nuevo."); return; }
  }
  var arch2 = null; try { arch2 = tgGuardarDrive_(dataUrl, "egreso_" + Utilities.formatDate(new Date(), "America/La_Paz", "yyyy-MM-dd_HHmmss"), "NUMMEROS · Egresos - Comprobantes"); } catch (e) { console.error(e); }
  var cuenta = cuentas.indexOf(String(x.cuenta || "").trim()) >= 0 ? String(x.cuenta).trim() : "";
  var detalle = [x.concepto, x.proveedor ? "· " + x.proveedor : "", x.nroFactura ? "· Fact. " + x.nroFactura : ""].filter(Boolean).join(" ").trim() || texto || "Gasto";
  var met = String(x.metodo || "").toUpperCase();
  tgCrear_(chat, yo, {
    importe: pasNum_(x.importe), detalle: detalle, cuentaContable: cuenta,
    tipoPago: /QR|TRANSF/.test(met) ? "TRANSFERENCIA" : met === "TARJETA" ? "TARJETA" : met === "EFECTIVO" ? "EFECTIVO" : "",
    fecha: /^\d{2}\/\d{2}\/\d{4}$/.test(String(x.fecha || "")) ? x.fecha : tgHoy_(),
    proveedor: String(x.proveedor || ""), nroFactura: String(x.nroFactura || ""),
    compBanco: String(x.banco || ""), compDepositante: String(x.depositante || ""), compNroOperacion: nroOp, compFecha: String(x.fecha || ""), compUrl: arch2 ? arch2.url : "",
    cuentaOrigen: tgOrigenDe_(x, origenes, met),
    origenLeido: { banco: String(x.origenBanco || ""), cuenta: String(x.origenCuenta || ""), titular: String(x.origenTitular || "") }
  });
}
// Cuenta de origen: la que eligió la IA de la lista; con los últimos 4 dígitos se confirma o se corrige.
function tgOrigenDe_(x, origenes, met) {
  var dig = String(x.origenCuenta || "").replace(/\D/g, "");
  if (dig.length >= 4) {
    var porDig = origenes.filter(function (o) { var d = (o.match(/(\d{4,})/) || [])[1]; return d && dig.slice(-d.length) === d; });
    if (porDig.length === 1) return porDig[0];
  }
  var o = String(x.origen || "").trim();
  if (origenes.indexOf(o) >= 0) return o;
  if (met === "EFECTIVO" && !x.origenBanco) return origenes.filter(function (z) { return /EFECTIVO|CAJA/i.test(z); })[0] || "";
  return "";
}
function tgGuardarDrive_(dataUrl, nombre, carpetaNom) {
  var it = DriveApp.getFoldersByName(carpetaNom);
  var carpeta = it.hasNext() ? it.next() : DriveApp.createFolder(carpetaNom);
  var mime = (dataUrl.match(/^data:([^;]+);base64,/) || [])[1] || "image/jpeg";
  var blob = Utilities.newBlob(Utilities.base64Decode(dataUrl.replace(/^data:[^;]+;base64,/, "")), mime, nombre + (mime === "application/pdf" ? ".pdf" : mime.indexOf("png") >= 0 ? ".png" : ".jpg"));
  var f = carpeta.createFile(blob);
  return { url: f.getUrl(), id: f.getId(), mime: mime };
}
function tgCrear_(chat, yo, e) {
  if (!(e.importe > 0)) { tgEnviar_(chat, "No pude leer el importe 😕. Escríbelo junto con el detalle, ej. <code>150 compra de tóner</code>, o regístralo en el Panel."); return; }
  var rep = []; try { rep = tgParecidos_(e); } catch (er) { console.error(er); }
  var nro = fsContador_("nextGasto", 1002);
  var eg = {
    nroGasto: nro, fechaISO: new Date().toISOString(), fecha: e.fecha || tgHoy_(),
    cuentaContable: e.cuentaContable || "", detalle: e.detalle || "", importe: Math.round(e.importe * 100) / 100,
    tipoPago: e.tipoPago || "", atencion: yo.nombre || "",
    compBanco: e.compBanco || "", compDepositante: e.compDepositante || "", compNroOperacion: e.compNroOperacion || "", compFecha: e.compFecha || "",
    compUrl: e.compUrl || "", proveedor: e.proveedor || "", nroFactura: e.nroFactura || "",
    cuentaOrigen: e.cuentaOrigen || "", origenLeido: e.origenLeido || {}, origenPendiente: !e.cuentaOrigen,
    origen: "telegram", porRevisar: false, revisadoPor: (yo.nombre || "") + " (al subirlo por Telegram)", revisadoISO: new Date().toISOString(), registradoPorUid: "telegram", registradoPorNombre: (yo.nombre || "") + " (Telegram)"
  };
  if (rep.length) {
    eg.posibleRepetido = rep.map(function (x) { return x.nroGasto; });
    eg.posibleRepetidoTxt = rep.map(function (x) { return "N° " + x.nroGasto + " (" + (x.fecha || "") + " · Bs " + pasFmt_(x.importe) + " · " + String(x.detalle || "").slice(0, 60) + (x.atencion ? " · " + x.atencion : "") + ")"; }).join("\n");
  }
  var doc = fsCreate_("egresos", eg), id = String(doc.name || "").split("/").pop();
  var env = tgEnviar_(chat, tgResumenEg_(eg), tgBotones_(id, eg.cuentaContable));
  if (env && env.result) { try { fsUpsert_("egresos/" + id, { tgChat: String(chat), tgMsg: env.result.message_id }); } catch (er) {} }
  if (!eg.cuentaOrigen) tgPreguntarOrigen_(chat, id, eg);
}
function tgPreguntarOrigen_(chat, id, eg) {
  var l = eg.origenLeido || {}, leido = [l.banco, l.cuenta, l.titular].filter(Boolean).join(" · ");
  tgEnviar_(chat, "🏦 <b>¿De qué cuenta salió el pago?</b>\nGasto N° " + eg.nroGasto + " · Bs " + tgEsc_(pasFmt_(eg.importe)) +
    (leido ? "\nEn el comprobante leí: <i>" + tgEsc_(leido) + "</i>" : "\nNo pude ver la cuenta de origen en el comprobante."), tgBotonesOrigen_(id, eg.cuentaOrigen));
}
function tgResumenEg_(eg) {
  return "✅ <b>Gasto N° " + eg.nroGasto + " registrado</b>\n" +
    "💵 Bs " + tgEsc_(pasFmt_(eg.importe)) + "\n📅 " + tgEsc_(eg.fecha) + "\n📝 " + tgEsc_(eg.detalle) +
    "\n📂 Cuenta: " + (eg.cuentaContable ? "<b>" + tgEsc_(eg.cuentaContable) + "</b>" : "<i>sin elegir — elígela abajo</i>") +
    "\n🏦 Sale de: " + (eg.cuentaOrigen ? "<b>" + tgEsc_(eg.cuentaOrigen) + "</b>" : "<i>falta elegir</i>") +
    (eg.tipoPago ? "\n💳 " + tgEsc_(eg.tipoPago) : "") +
    (eg.posibleRepetidoTxt ? "\n\n⚠️ <b>¿Repetido?</b> Se parece a:\n" + tgEsc_(eg.posibleRepetidoTxt) + "\nSi es el mismo gasto, toca 🗑 Anular." : "") +
    "\n\nSi algo está mal, corrígelo en Panel → Egresos.";
}
function tgFilas_(lista, actual, pref, id, porFila) {
  var filas = [], fila = [];
  lista.slice(0, 60).forEach(function (n, i) {
    fila.push({ text: (n === actual ? "✔ " : "") + n, callback_data: pref + "|" + id + "|" + i });
    if (fila.length === porFila) { filas.push(fila); fila = []; }
  });
  if (fila.length) filas.push(fila);
  return filas;
}
function tgBotones_(id, actual) {
  var filas = tgFilas_(tgCuentas_(), actual, "c", id, 3);
  filas.push([{ text: "➕ Nueva cuenta", callback_data: "N|" + id }]);
  filas.push([{ text: "🏦 Cuenta de origen", callback_data: "O|" + id }, { text: "🗑 Anular", callback_data: "a|" + id }]);
  return filas;
}
function tgBotonesOrigen_(id, actual) { return tgFilas_(tgOrigenes_(), actual, "o", id, 1); }
function tgBoton_(q) {
  var id = String((q.from || {}).id || ""), yo = (tgUsuarios_().permitidos || {})[id];
  var resp = function (t) { tgApi_("answerCallbackQuery", { callback_query_id: q.id, text: t || "" }); };
  if (!yo) { resp("No estás autorizado."); return; }
  var p = String(q.data || "").split("|"), docId = p[1], msg = q.message || {};
  if (p[0] === "b") { resp(""); return tgFichaCliente_(msg.chat.id, docId); }
  if (p[0] === "k") return tgCobroAnular_(q, docId, yo, resp);
  if (!/^[A-Za-z0-9]{10,40}$/.test(docId || "")) { resp(""); return; }
  var eg = fsGet_("egresos/" + docId);
  if (!eg) { resp("Ese registro ya no existe."); tgApi_("editMessageReplyMarkup", { chat_id: msg.chat.id, message_id: msg.message_id, reply_markup: { inline_keyboard: [] } }); return; }
  if (p[0] === "c") {
    var cuenta = tgCuentas_()[Number(p[2])]; if (!cuenta) { resp(""); return; }
    fsUpsert_("egresos/" + docId, { cuentaContable: cuenta, cuentaPor: yo.nombre || "" });
    eg.cuentaContable = cuenta;
    tgEditar_(msg.chat.id, msg.message_id, tgResumenEg_(eg), tgBotones_(docId, cuenta));
    resp("Cuenta: " + cuenta);
  } else if (p[0] === "N") {
    var pr = tgApi_("sendMessage", { chat_id: msg.chat.id, reply_to_message_id: msg.message_id, parse_mode: "HTML",
      text: "✍️ " + tgEsc_(yo.nombre || "") + ", escribe el <b>nombre de la nueva cuenta contable</b> para el gasto N° " + eg.nroGasto + " respondiendo a este mensaje (tienes 15 minutos).",
      reply_markup: { force_reply: true, input_field_placeholder: "Ej. PUBLICIDAD" } });
    var pid = pr && pr.result ? pr.result.message_id : "";
    CacheService.getScriptCache().put("tg_modo_" + id, "cuenta|" + docId + "|" + pid, 900);
    resp("Escribe el nombre de la cuenta");
  } else if (p[0] === "O") {
    tgPreguntarOrigen_(msg.chat.id, docId, eg); resp("");
  } else if (p[0] === "o") {
    var org = tgOrigenes_()[Number(p[2])]; if (!org) { resp(""); return; }
    fsUpsert_("egresos/" + docId, { cuentaOrigen: org, origenPendiente: false, origenPor: yo.nombre || "" });
    eg.cuentaOrigen = org;
    tgEditar_(msg.chat.id, msg.message_id, "🏦 Gasto N° " + eg.nroGasto + " · Bs " + tgEsc_(pasFmt_(eg.importe)) + "\nSale de: <b>" + tgEsc_(org) + "</b> ✅", []);
    if (eg.tgChat && eg.tgMsg) { try { tgEditar_(eg.tgChat, eg.tgMsg, tgResumenEg_(eg), tgBotones_(docId, eg.cuentaContable)); } catch (e) {} }
    resp("Sale de: " + org);
  } else if (p[0] === "a") {
    fsReq_(fsBase_() + "/egresos/" + docId, "delete");
    try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "egreso_anulado", nombre: "Gasto N° " + eg.nroGasto, detalle: "Anulado desde Telegram: Bs " + pasFmt_(eg.importe) + " · " + (eg.detalle || ""), porUid: "telegram", porNombre: (yo.nombre || "") + " (Telegram)" }); } catch (e) {}
    tgEditar_(msg.chat.id, msg.message_id, "🗑 <b>Gasto N° " + eg.nroGasto + " anulado</b> (Bs " + tgEsc_(pasFmt_(eg.importe)) + " · " + tgEsc_(eg.detalle) + ")", []);
    resp("Anulado");
  } else resp("");
}
// ---------- Cuentas contables nuevas (puente 82) ----------
// Se agregan a config/app.recListas.cuentas (la misma lista de Panel → Configuración → Recepción → «Cuentas contables»).
function tgCuentaNueva_(nombre, yo) {
  var n = String(nombre || "").replace(/\s+/g, " ").trim().toUpperCase();
  if (n.length < 3 || n.length > 40) return { error: "El nombre debe tener entre 3 y 40 letras." };
  if (!/[A-ZÁÉÍÓÚÑ]/.test(n) || /[<>|]/.test(n)) return { error: "Usa solo letras, números y espacios." };
  var app = fsGet_("config/app") || {}, L = app.recListas || {};
  var lista = tgLista_(L.cuentas, TG_CUENTAS_DEF).slice();
  var ya = lista.filter(function (c) { return tgNorm_(c) === tgNorm_(n); })[0];
  if (ya) return { cuenta: ya, nueva: false };
  if (lista.length >= 60) return { error: "Ya hay 60 cuentas. Ordénalas en Panel → Configuración → Recepción." };
  lista.push(n);
  var nuevo = {}; for (var k in L) nuevo[k] = L[k]; nuevo.cuentas = lista;
  fsUpsert_("config/app", { recListas: nuevo });
  try { CacheService.getScriptCache().removeAll(["cfgapp", "cfgapp_n"]); } catch (e) {}
  try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "cuenta_contable_creada", nombre: n, detalle: "Cuenta contable de Egresos creada desde Telegram", porUid: "telegram", porNombre: ((yo && yo.nombre) || "") + " (Telegram)" }); } catch (e) {}
  return { cuenta: n, nueva: true };
}
function tgCuentaParaGasto_(chat, yo, docId, texto) {
  var r = tgCuentaNueva_(texto, yo);
  if (r.error) return tgEnviar_(chat, "⚠️ " + tgEsc_(r.error) + "\nToca otra vez «➕ Nueva cuenta» para intentarlo.");
  var eg = /^[A-Za-z0-9]{10,40}$/.test(docId || "") ? fsGet_("egresos/" + docId) : null;
  var cab = (r.nueva ? "✅ Cuenta nueva creada" : "✔ Esa cuenta ya existía") + ": <b>" + tgEsc_(r.cuenta) + "</b>";
  if (!eg) return tgEnviar_(chat, cab + "\n(Ese gasto ya no existe.)");
  fsUpsert_("egresos/" + docId, { cuentaContable: r.cuenta, cuentaPor: yo.nombre || "" });
  eg.cuentaContable = r.cuenta;
  if (eg.tgChat && eg.tgMsg) { try { tgEditar_(eg.tgChat, eg.tgMsg, tgResumenEg_(eg), tgBotones_(docId, r.cuenta)); } catch (e) {} }
  tgEnviar_(chat, cab + "\nEl gasto N° " + eg.nroGasto + " quedó en esa cuenta.");
}
// ---------- Cobros (ingresos) ----------
function tgCobro_(chat, yo, texto, dataUrl, m) {
  var prompt = "Eres un asistente contable en Bolivia. El archivo (imagen o PDF) es el comprobante de un PAGO QUE RECIBIÓ la empresa CONTAX de un cliente (QR, transferencia o depósito). " +
    "Responde ÚNICAMENTE con un JSON válido (sin texto extra, sin ```), con estas claves exactas: " +
    '{"esComprobante":true,"importe":"","fecha":"","banco":"","nroOperacion":"","depositante":"","destino":"","concepto":"","metodo":""}. ' +
    "importe = monto pagado, solo el número. fecha dd/mm/aaaa. depositante = nombre de quien PAGÓ. destino = cuenta o titular que recibió. concepto = la glosa o referencia, si hay. metodo: \"QR\", \"TRANSFERENCIA\" o \"DEPOSITO\". " +
    "esComprobante=false si no es un comprobante de pago. Si un dato no aparece, cadena vacía.";
  var ia = pasIALeer_(dataUrl, prompt, "Cobro Telegram");
  if (ia.error) { tgEnviar_(chat, ia.error === "sin_clave" ? "Falta la clave de la IA en Panel → Configuración → IA." : "La IA está ocupada en este momento 😕. Vuelve a mandarme el comprobante en un minuto (escribe /cobro antes)."); return; }
  var x = ia.data || {};
  if (x.esComprobante === false) { tgEnviar_(chat, "Eso no parece un comprobante de pago. Mándame una foto más clara (escribe /cobro antes)."); return; }
  var nroOp = String(x.nroOperacion || "").replace(/\s/g, "");
  if (nroOp) {
    var r1 = fsQuery_("recepciones", [["compNroOperacion", "EQUAL", nroOp]], 1);
    if (r1.length) { tgEnviar_(chat, "⚠️ Ese comprobante ya está registrado en la recepción N° " + tgEsc_(r1[0].data.nroRecepcion) + " (" + tgEsc_(r1[0].data.clienteNombre || "") + ")."); return; }
    var r2 = fsQuery_("tgCobros", [["nroOperacion", "EQUAL", nroOp]], 1);
    if (r2.length && r2[0].data.estado !== "descartado") { tgEnviar_(chat, "⚠️ Ese comprobante ya me lo mandaron antes y está en Panel → Recepción → Cobros de Telegram."); return; }
  }
  // Cliente: NIT escrito junto a la foto, o el depositante si coincide con un solo cliente
  var cli = null, nitTxt = (String(texto || "").match(/\b(\d{6,13})\b/) || [])[1];
  if (nitTxt) { var c = pasClientePorNit_(nitTxt); if (c) cli = { nit: nitTxt, nombre: c.nombre, codigo: c.codigoId }; }
  if (!cli) {
    var q = tgNorm_(texto && !nitTxt ? texto : x.depositante), pal = q.split(" ").filter(function (w) { return w.length > 1; });
    if (pal.length >= 2) {
      var hits = tgIndice_().filter(function (k) { var n = tgNorm_(k.n); return pal.every(function (w) { return n.indexOf(w) >= 0; }); });
      if (hits.length === 1) cli = { nit: hits[0].t, nombre: hits[0].n, codigo: hits[0].c };
    }
  }
  var arch = null; try { arch = tgGuardarDrive_(dataUrl, "cobro_" + Utilities.formatDate(new Date(), "America/La_Paz", "yyyy-MM-dd_HHmmss"), "NUMMEROS · Cobros Telegram"); } catch (e) { console.error(e); }
  var cob = {
    fechaISO: new Date().toISOString(), estado: "pendiente", importe: pasNum_(x.importe), fecha: String(x.fecha || ""), banco: String(x.banco || ""),
    nroOperacion: nroOp, depositante: String(x.depositante || ""), destino: String(x.destino || ""), concepto: String(x.concepto || ""), metodo: String(x.metodo || ""),
    nota: String(texto || "").slice(0, 300), clienteNit: cli ? String(cli.nit) : "", clienteNombre: cli ? cli.nombre : "", clienteCodigo: cli ? String(cli.codigo || "") : "",
    compUrl: arch ? arch.url : "", fileId: arch ? arch.id : "", mime: arch ? arch.mime : "", enviadoPor: yo.nombre || "", tgChat: String(m.chat.id)
  };
  var d = fsCreate_("tgCobros", cob), id = String(d.name || "").split("/").pop();
  tgEnviar_(chat, "📥 <b>Cobro recibido</b>\n💵 Bs " + tgEsc_(pasFmt_(cob.importe)) + (cob.fecha ? " · " + tgEsc_(cob.fecha) : "") +
    "\n👤 Pagó: " + tgEsc_(cob.depositante || "—") + "\n🧾 Cliente: " + (cli ? "<b>" + tgEsc_(cli.nombre) + "</b> (NIT " + tgEsc_(cli.nit) + ")" : "<i>no lo reconocí — lo eligen al registrar</i>") +
    "\n\nQueda en <b>Panel → Recepción → Registrar → «📥 Cobros de Telegram»</b> para registrarlo. Te aviso cuando lo registren.",
    [[{ text: "🗑 Anular", callback_data: "k|" + id }]]);
}
function tgCobroAnular_(q, id, yo, resp) {
  var msg = q.message || {};
  if (!/^[A-Za-z0-9]{10,40}$/.test(id || "")) { resp(""); return; }
  var c = fsGet_("tgCobros/" + id);
  if (!c || c.estado !== "pendiente") { resp(c ? "Ya fue registrado o anulado." : "Ya no existe."); return; }
  fsUpsert_("tgCobros/" + id, { estado: "descartado", descartadoPor: (yo.nombre || "") + " (Telegram)", descartadoISO: new Date().toISOString() });
  tgEditar_(msg.chat.id, msg.message_id, "🗑 Cobro de Bs " + tgEsc_(pasFmt_(c.importe)) + " anulado.", []);
  resp("Anulado");
}
// ---------- /resumen ----------
function tgMesDe_(e) {
  var m = String(e.fecha || "").match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (m) return m[3] + "-" + m[2];
  return e.fechaISO ? Utilities.formatDate(new Date(e.fechaISO), "America/La_Paz", "yyyy-MM") : "";
}
function tgResumen_(chat, arg) {
  var hoy = new Date(), cur = Utilities.formatDate(hoy, "America/La_Paz", "yyyy-MM");
  var am = String(arg || "").match(/^(\d{1,2})[\/-](\d{4})$/); if (am) cur = am[2] + "-" + ("0" + am[1]).slice(-2);
  var y = Number(cur.slice(0, 4)), mo = Number(cur.slice(5, 7)), prev = mo === 1 ? (y - 1) + "-12" : y + "-" + ("0" + (mo - 1)).slice(-2);
  var desde = new Date(Date.UTC(Number(prev.slice(0, 4)), Number(prev.slice(5, 7)) - 2, 1)).toISOString();   // un mes de margen
  var docs = fsQuery_("egresos", [["fechaISO", "GREATER_THAN_OR_EQUAL", desde]], 3000).map(function (x) { return x.data; });
  var sum = function (mes) {
    var t = 0, n = 0, porC = {}, porO = {}, rev = 0;
    docs.forEach(function (e) {
      if (tgMesDe_(e) !== mes) return;
      var v = Number(e.importe) || 0; t += v; n++;
      var c = e.cuentaContable || "SIN CUENTA", o = e.cuentaOrigen || "SIN CUENTA DE ORIGEN";
      porC[c] = (porC[c] || 0) + v; porO[o] = (porO[o] || 0) + v; if (e.porRevisar) rev++;
    });
    return { t: t, n: n, porC: porC, porO: porO, rev: rev };
  };
  var a = sum(cur), b = sum(prev);
  var nomMes = function (k) { return PAS_MESES[Number(k.slice(5, 7)) - 1] + " " + k.slice(0, 4); };
  var dif = function (x, y2) { if (!y2) return ""; var p = Math.round((x - y2) / y2 * 100); return " (" + (p > 0 ? "▲ +" : p < 0 ? "▼ " : "= ") + p + " %)"; };
  var lineas = function (obj, ant) {
    return Object.keys(obj).sort(function (k1, k2) { return obj[k2] - obj[k1]; }).map(function (k) {
      return "• " + tgEsc_(k) + ": <b>Bs " + pasFmt_(obj[k]) + "</b>" + (ant ? "  <i>ant. " + pasFmt_(ant[k] || 0) + "</i>" : "");
    }).join("\n");
  };
  var txt = "📊 <b>Gastos de " + nomMes(cur) + "</b>\nTotal: <b>Bs " + pasFmt_(a.t) + "</b> en " + a.n + " gastos" + dif(a.t, b.t) +
    "\n" + nomMes(prev) + ": Bs " + pasFmt_(b.t) + " en " + b.n + " gastos\n\n" +
    (a.n ? "<b>Por cuenta contable</b>\n" + lineas(a.porC, b.porC) + "\n\n<b>Por cuenta de origen</b>\n" + lineas(a.porO) : "Todavía no hay gastos este mes.") +
    "\n\n<i>Otro mes: /resumen 11/2026</i>";
  tgEnviar_(chat, txt);
}

// ---------- Puente 86 · Preguntas con IA en el bot de Egresos ----------
// Privado: /ia …, o escribir una pregunta («¿cuánto…?», «qué…», «compara…»). Grupo: /ia …, mencionar al bot
// o responder a un mensaje del bot. Usa las claves de IA del Panel (config/app): primero DeepSeek y, si no
// responde, Gemini (y al revés). Solo lee los gastos; no registra ni cambia nada.
var TG_IA_MAX_HORA = 40;     // preguntas por hora en cada chat
var TG_IA_MESES = 4;         // meses de gastos que ve la IA (el actual y los 3 anteriores)
function tgEsPregunta_(t) {
  return /\?/.test(t) || /^\s*(cu[aá]nt|qu[eé]\b|cu[aá]l|c[oó]mo|d[oó]nde|qui[eé]n|por ?qu[eé]|cu[aá]ndo|dame|dime|mu[eé]strame|muestra|compar|lista|explica|resum|hay\b|en qu[eé]|analiza)/i.test(t);
}
function tgIA_(m, yo, pregunta, grupo) {
  var chat = m.chat.id;
  var responder = function (txt) {
    var d = { chat_id: chat, text: txt, parse_mode: "HTML", disable_web_page_preview: true };
    if (grupo) d.reply_to_message_id = m.message_id;
    var r = tgApi_("sendMessage", d);
    if (r && r.ok === false) { delete d.parse_mode; d.text = txt.replace(/<[^>]+>/g, ""); r = tgApi_("sendMessage", d); }
    return r;
  };
  pregunta = String(pregunta || "").trim();
  if (!pregunta) return responder("🤖 Hazme una pregunta sobre los gastos, ej. <code>/ia ¿cuánto gastamos en taxi este mes?</code>");
  var cache = CacheService.getScriptCache(), kL = "tgia_n_" + chat, n = Number(cache.get(kL) || 0);
  if (n >= TG_IA_MAX_HORA) return responder("⏳ Llegamos al límite de " + TG_IA_MAX_HORA + " preguntas por hora en este chat. Prueba en un rato.");
  cache.put(kL, String(n + 1), 3600);
  tgApi_("sendChatAction", { chat_id: chat, action: "typing" });
  var kH = "tgia_h_" + chat + "_" + ((m.from || {}).id || ""), hist = [];
  try { hist = JSON.parse(cache.get(kH) || "[]"); } catch (e) { hist = []; }
  var msgs = hist.concat([{ role: "user", content: pregunta }]);
  var r = tgIAPreguntar_(tgIASistema_(yo), msgs);
  if (!r.ok) return responder("⚠️ La IA no pudo responder ahora. Prueba en unos minutos.\n<i>" + tgEsc_(String(r.error).slice(0, 300)) + "</i>");
  hist = msgs.concat([{ role: "assistant", content: r.texto }]).slice(-8);
  var s = JSON.stringify(hist); while (s.length > 90000 && hist.length > 2) { hist = hist.slice(2); s = JSON.stringify(hist); }
  try { cache.put(kH, s, 3600); } catch (e) {}
  responder(tgIAHtml_(r.texto) + "\n\n<i>— Asistente CONTAX</i>");   // la IA que respondió (r.ia) no se muestra
}
// Pregunta a DeepSeek y, si falla, a Gemini. Se turnan: cada pregunta empieza por la otra.
function tgIAPreguntar_(system, msgs) {
  var k = sistemaIAClaves_(), lista = [];
  if (k.deepseek) lista.push(["DeepSeek", function () { return sistemaIADeepseek_(k.deepseek, system, msgs, 1500); }]);
  if (k.gemini) lista.push(["Gemini", function () { return sistemaIAGemini_(k, system, msgs, null); }]);
  if (!lista.length) return { ok: false, error: "No hay claves de IA en Panel → Configuración." };
  var p = tgProps_(), turno = Number(p.getProperty("TG_IA_TURNO") || 0);
  if (lista.length > 1) { if (turno % 2) lista.reverse(); p.setProperty("TG_IA_TURNO", String(turno + 1)); }
  var errores = [];
  for (var i = 0; i < lista.length; i++) {
    try {
      var t = String(lista[i][1]() || "").trim();
      if (t) return { ok: true, texto: t, ia: lista[i][0] };
      errores.push(lista[i][0] + ": respuesta vacía");
    } catch (e) { errores.push(String(e && e.message || e)); }
  }
  return { ok: false, error: errores.join(" · ") };
}
// Datos de gastos para la IA (se guardan 10 min en caché para no leer Firebase en cada pregunta)
function tgIADatos_() {
  var cache = CacheService.getScriptCache(), c = cache.get("tgia_ctx"); if (c) return c;
  var hoy = new Date(), cur = Utilities.formatDate(hoy, "America/La_Paz", "yyyy-MM");
  var y = Number(cur.slice(0, 4)), mo = Number(cur.slice(5, 7)), meses = [];
  for (var i = TG_IA_MESES - 1; i >= 0; i--) { var d = new Date(Date.UTC(y, mo - 1 - i, 1)); meses.push(Utilities.formatDate(d, "UTC", "yyyy-MM")); }
  var desde = new Date(Date.UTC(y, mo - 1 - TG_IA_MESES, 1)).toISOString();   // un mes de margen (la fecha real puede ser anterior al registro)
  var docs = fsQuery_("egresos", [["fechaISO", "GREATER_THAN_OR_EQUAL", desde]], 3000).map(function (x) { return x.data; })
    .filter(function (e) { return meses.indexOf(tgMesDe_(e)) >= 0; });
  docs.sort(function (a, b) { return tgDiaDe_(a) - tgDiaDe_(b); });
  var tot = {}, add = function (mes, grupo, k, v) { tot[mes] = tot[mes] || { total: 0, n: 0 }; var g = tot[mes][grupo] = tot[mes][grupo] || {}; g[k] = (g[k] || 0) + v; };
  var lineas = docs.map(function (e) {
    var mes = tgMesDe_(e), v = Number(e.importe) || 0;
    tot[mes] = tot[mes] || { total: 0, n: 0 }; tot[mes].total += v; tot[mes].n++;
    add(mes, "cuenta", e.cuentaContable || "SIN CUENTA", v);
    add(mes, "origen", e.cuentaOrigen || "SIN CUENTA DE ORIGEN", v);
    add(mes, "persona", String(e.atencion || "SIN NOMBRE"), v);
    return [e.nroGasto || "", e.fecha || "", pasFmt_(v), e.cuentaContable || "", e.cuentaOrigen || "", e.proveedor || "",
      String(e.detalle || "").replace(/\s+/g, " ").slice(0, 90), e.tipoPago || "", e.atencion || "", e.nroFactura || ""].join(" | ");
  });
  var fmtG = function (g) { return Object.keys(g || {}).sort(function (a, b) { return g[b] - g[a]; }).map(function (k) { return "  - " + k + ": Bs " + pasFmt_(g[k]); }).join("\n"); };
  var resumen = meses.map(function (mes) {
    var t = tot[mes]; if (!t) return "MES " + mes + ": sin gastos";
    return "MES " + mes + ": total Bs " + pasFmt_(t.total) + " en " + t.n + " gastos\n Por cuenta contable:\n" + fmtG(t.cuenta) +
      "\n Por cuenta de origen:\n" + fmtG(t.origen) + "\n Por persona que lo anotó:\n" + fmtG(t.persona);
  }).join("\n\n");
  var txt = "MESES INCLUIDOS: " + meses.join(", ") + "\n\nTOTALES YA CALCULADOS (úsalos para responder sumas):\n" + resumen +
    "\n\nCUENTAS CONTABLES QUE EXISTEN: " + tgCuentas_().join(", ") +
    "\nCUENTAS DE ORIGEN: " + tgOrigenes_().join(", ") +
    "\n\nDETALLE DE GASTOS (N° | fecha | importe Bs | cuenta contable | sale de | proveedor | detalle | forma de pago | anotado por | N° factura):\n" + lineas.join("\n");
  if (txt.length < 95000) { try { cache.put("tgia_ctx", txt, 600); } catch (e) {} }
  return txt;
}
function tgIASistema_(yo) {
  var ahora = Utilities.formatDate(new Date(), "America/La_Paz", "dd/MM/yyyy HH:mm");
  return "Eres el asistente del bot de Egresos (gastos) de CONTAX, una consultora contable de Santa Cruz, Bolivia. " +
    "Te escribe " + (yo && yo.nombre ? yo.nombre : "alguien del equipo") + ". Hoy es " + ahora + " (hora de Bolivia).\n" +
    "REGLAS:\n- Responde en español de Bolivia, simple, corto y directo (máximo 15 líneas, salvo que pidan el detalle). Trata de «tú» (nunca «vos», «querés», «pedí»).\n" +
    "- Usa SOLO los datos de abajo. No inventes gastos ni montos. Si el dato no está (otro mes, ingresos, clientes), dilo y sugiere /excel, /resumen o el Panel.\n" +
    "- Para totales usa los TOTALES YA CALCULADOS. Si tienes que sumar gastos sueltos, suma con cuidado y nombra los N° de gasto que sumaste.\n" +
    "- Montos en Bs con formato 1.234,50. Fechas dd/mm/aaaa.\n" +
    "- Sin tablas ni títulos con #. Para listas usa «• ». Pon en **negrita** solo las cifras importantes.\n" +
    "- No puedes registrar, cambiar ni anular gastos. Si lo piden, explica: mandar la foto del comprobante, escribir «gasto 35 taxi» en el grupo (o «35 taxi» en privado), o el botón 🗑 Anular del gasto.\n" +
    "- Si ves algo raro (gasto muy alto, posible repetido, sin cuenta contable), puedes mencionarlo en una línea.\n\n" +
    "DATOS:\n" + tgIADatos_();
}
function tgIAHtml_(t) {
  var s = tgEsc_(String(t || "").replace(/^#{1,6}\s*/gm, "").replace(/^\s*[-*]\s+/gm, "• "));
  s = s.replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>").replace(/`([^`\n]+)`/g, "<code>$1</code>");
  if (s.length > 3800) s = s.slice(0, 3800).replace(/<[^>]*$/, "") + "…";
  return s;
}
// Prueba desde el editor: muestra en el registro la respuesta, sin mandar nada a Telegram
function tgIAProbar() {
  var r = tgIAPreguntar_(tgIASistema_({ nombre: "Prueba" }), [{ role: "user", content: "¿Cuánto gastamos este mes y en qué cuenta se gastó más? Compáralo con el mes pasado." }]);
  console.log(r.ok ? "[" + r.ia + "]\n" + r.texto : "ERROR: " + r.error);
  var r2 = tgIAPreguntar_(tgIASistema_({ nombre: "Prueba" }), [{ role: "user", content: "¿Cuál fue el gasto más alto de este mes?" }]);
  console.log(r2.ok ? "[" + r2.ia + "]\n" + r2.texto : "ERROR: " + r2.error);
}

// ---------- Puente 83 · Aviso de gasto repetido ----------
// Busca gastos de los últimos 10 días con el MISMO importe y además: mismo N° de factura, mismo proveedor
// o alguna palabra importante del detalle en común; y fechas a 7 días o menos. Solo avisa (no bloquea).
var TG_PALABRAS_VACIAS = { PAGO: 1, PAGOS: 1, GASTO: 1, COMPRA: 1, FACT: 1, FACTURA: 1, PARA: 1, POR: 1, CON: 1, DEL: 1, LOS: 1, LAS: 1, UNA: 1, UNO: 1, SRL: 1, LTDA: 1 };
function tgPalabras_(t) { return tgNorm_(t).split(" ").filter(function (w) { return w.length >= 4 && !TG_PALABRAS_VACIAS[w] && !/^\d+$/.test(w); }); }
function tgDiaDe_(e) {   // fecha del gasto como número de día (dd/mm/aaaa o aaaa-mm-dd; si no, la de registro)
  var f = String(e.fecha || ""), m = f.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/), m2 = f.match(/^(\d{4})-(\d{2})-(\d{2})/);
  var d = m ? Date.UTC(+m[3], +m[2] - 1, +m[1]) : m2 ? Date.UTC(+m2[1], +m2[2] - 1, +m2[3]) : (e.fechaISO ? new Date(e.fechaISO).getTime() : NaN);
  return Math.floor(d / 86400000);
}
function tgParecidos_(e) {
  var imp = Math.round(Number(e.importe) * 100) / 100; if (!(imp > 0)) return [];
  var desde = new Date(Date.now() - 10 * 86400000).toISOString();
  var docs = fsQuery_("egresos", [["fechaISO", "GREATER_THAN_OR_EQUAL", desde]], 500).map(function (x) { return x.data; });
  var dia = tgDiaDe_({ fecha: e.fecha, fechaISO: new Date().toISOString() });
  var prov = tgNorm_(e.proveedor), fac = String(e.nroFactura || "").replace(/\D/g, "").replace(/^0+/, "");
  var pal = tgPalabras_([e.detalle, e.proveedor].join(" "));
  return docs.filter(function (x) {
    if (Math.abs((Number(x.importe) || 0) - imp) > 0.009) return false;
    var dx = tgDiaDe_(x); if (!isNaN(dx) && !isNaN(dia) && Math.abs(dx - dia) > 7) return false;
    var facX = String(x.nroFactura || "").replace(/\D/g, "").replace(/^0+/, "");
    if (fac && facX && fac === facX) return true;
    if (prov && prov === tgNorm_(x.proveedor)) return true;
    var palX = tgPalabras_([x.detalle, x.proveedor].join(" "));
    return pal.some(function (w) { return palX.indexOf(w) >= 0; }) || (!pal.length && !palX.length);
  }).sort(function (a, b) { return (Number(b.nroGasto) || 0) - (Number(a.nroGasto) || 0); }).slice(0, 3);
}

// ---------- Puente 83 · /excel: gastos del mes en un archivo Excel ----------
function tgXmlEsc_(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ""); }
function tgXlsCol_(i) { var s = ""; i++; while (i > 0) { var r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); } return s; }
// hojas: [{nombre, anchos:[…], filas:[[celda…]…]}]; celda = texto, número, {v, s} (s: 1 título, 2 fecha, 3 importe, 4 total texto, 5 total importe) o {f: fórmula, s}
function tgXlsx_(hojas, nombreArchivo) {
  var hojaXml = function (h) {
    var x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' +
      h.anchos.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join("") + "</cols><sheetData>";
    h.filas.forEach(function (fila, r) {
      x += '<row r="' + (r + 1) + '">';
      fila.forEach(function (c, i) {
        if (c === "" || c == null) return;
        var ref = tgXlsCol_(i) + (r + 1), o = (typeof c === "object") ? c : { v: c }, st = o.s ? ' s="' + o.s + '"' : "";
        if (o.f) x += '<c r="' + ref + '"' + st + "><f>" + tgXmlEsc_(o.f) + "</f>" + (typeof o.v === "number" ? "<v>" + o.v + "</v>" : "") + "</c>";
        else if (typeof o.v === "number" && isFinite(o.v)) x += '<c r="' + ref + '"' + st + "><v>" + o.v + "</v></c>";
        else x += '<c r="' + ref + '"' + st + ' t="inlineStr"><is><t xml:space="preserve">' + tgXmlEsc_(o.v) + "</t></is></c>";
      });
      x += "</row>";
    });
    return x + "</sheetData>" + (h.filas.length > 1 ? '<autoFilter ref="A1:' + tgXlsCol_(h.anchos.length - 1) + (h.filtroHasta || h.filas.length) + '"/>' : "") + "</worksheet>";
  };
  var estilos = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="#,##0.00"/></numFmts>' +
    '<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
    '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FF235347"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFDAF1DE"/><bgColor indexed="64"/></patternFill></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="6">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>' +
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
    '<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
    '<xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/>' +
    '<xf numFmtId="165" fontId="2" fillId="3" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"/>' +
    '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  var archivos = [
    ["[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      hojas.map(function (h, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join("") + "</Types>"],
    ["_rels/.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ["xl/workbook.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
      hojas.map(function (h, i) { return '<sheet name="' + tgXmlEsc_(h.nombre) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join("") + "</sheets>" +
      (hojas[0].filtroHasta || hojas[0].filas.length > 1 ? '<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">\'' + tgXmlEsc_(hojas[0].nombre) + "'!$A$1:$" + tgXlsCol_(hojas[0].anchos.length - 1) + "$" + (hojas[0].filtroHasta || hojas[0].filas.length) + "</definedName></definedNames>" : "") + "</workbook>"],
    ["xl/_rels/workbook.xml.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      hojas.map(function (h, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join("") +
      '<Relationship Id="rId' + (hojas.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ["xl/styles.xml", estilos]
  ];
  hojas.forEach(function (h, i) { archivos.push(["xl/worksheets/sheet" + (i + 1) + ".xml", hojaXml(h)]); });
  var blobs = archivos.map(function (a) { return Utilities.newBlob(a[1], "application/xml", a[0]); });
  return Utilities.zip(blobs, nombreArchivo).setContentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
}
function tgExcelArmar_(arg) {
  var cur = Utilities.formatDate(new Date(), "America/La_Paz", "yyyy-MM");
  var am = String(arg || "").match(/^(\d{1,2})[\/-](\d{4})$/); if (am) cur = am[2] + "-" + ("0" + am[1]).slice(-2);
  var y = Number(cur.slice(0, 4)), mo = Number(cur.slice(5, 7));
  if (!(mo >= 1 && mo <= 12)) return { error: "Escribe el mes así: <code>/excel 11/2026</code>" };
  var desde = new Date(Date.UTC(y, mo - 2, 1)).toISOString(), hasta = new Date(Date.UTC(y, mo + 1, 1)).toISOString();   // un mes de margen a cada lado
  var docs = fsQuery_("egresos", [["fechaISO", "GREATER_THAN_OR_EQUAL", desde], ["fechaISO", "LESS_THAN", hasta]], 5000)
    .map(function (x) { return x.data; }).filter(function (e) { return tgMesDe_(e) === cur; });
  docs.sort(function (a, b) { return (tgDiaDe_(a) - tgDiaDe_(b)) || ((Number(a.nroGasto) || 0) - (Number(b.nroGasto) || 0)); });
  var nomMes = PAS_MESES[mo - 1] + " " + y;
  var cab = ["N° Gasto", "Fecha", "Cuenta contable", "Detalle", "Proveedor", "N° Factura", "Forma de pago", "Sale de", "Registró", "Desde", "Estado", "Comprobante", "Importe (Bs)"];
  var filas = [cab.map(function (t) { return { v: t, s: 1 }; })], porC = {}, total = 0;
  docs.forEach(function (e) {
    var dia = tgDiaDe_(e), imp = Math.round((Number(e.importe) || 0) * 100) / 100;
    total += imp; var c = e.cuentaContable || "SIN CUENTA"; porC[c] = (porC[c] || 0) + imp;
    filas.push([Number(e.nroGasto) || String(e.nroGasto || ""), isNaN(dia) ? String(e.fecha || "") : { v: dia + 25569, s: 2 },
      e.cuentaContable || "", e.detalle || "", e.proveedor || "", e.nroFactura || "", e.tipoPago || "", e.cuentaOrigen || "",
      e.atencion || String(e.registradoPorNombre || "").replace(/ \(Telegram\)$/, ""), e.origen === "telegram" ? "Telegram" : "Panel",
      (e.porRevisar ? "Por revisar" : "Revisado") + (e.posibleRepetido ? " · ¿repetido?" : ""), e.compUrl || "", { v: imp, s: 3 }]);
  });
  var n = docs.length;
  filas.push([{ v: "TOTAL", s: 4 }, { v: n + " gastos", s: 4 }, { v: "", s: 4 }, { v: "", s: 4 }, { v: "", s: 4 }, { v: "", s: 4 }, { v: "", s: 4 }, { v: "", s: 4 }, { v: "", s: 4 }, { v: "", s: 4 }, { v: "", s: 4 }, { v: "", s: 4 },
    n ? { f: "SUBTOTAL(9,M2:M" + (n + 1) + ")", v: Math.round(total * 100) / 100, s: 5 } : { v: 0, s: 5 }]);
  var cuentas = Object.keys(porC).sort(function (a, b) { return porC[b] - porC[a]; });
  var res = [[{ v: "Cuenta contable", s: 1 }, { v: "Gastos", s: 1 }, { v: "Importe (Bs)", s: 1 }, { v: "%", s: 1 }]];
  cuentas.forEach(function (c) {
    var k = docs.filter(function (e) { return (e.cuentaContable || "SIN CUENTA") === c; }).length;
    res.push([c, k, { v: Math.round(porC[c] * 100) / 100, s: 3 }, { v: total ? Math.round(porC[c] / total * 10000) / 100 : 0, s: 3 }]);
  });
  res.push([{ v: "TOTAL", s: 4 }, { v: n, s: 4 }, { v: Math.round(total * 100) / 100, s: 5 }, { v: total ? 100 : 0, s: 5 }]);
  var archivo = "Gastos_CONTAX_" + cur + ".xlsx";
  var blob = tgXlsx_([
    { nombre: "Gastos " + cur, anchos: [10, 12, 24, 44, 26, 12, 16, 34, 16, 10, 22, 40, 14], filas: filas, filtroHasta: n + 1 },
    { nombre: "Por cuenta", anchos: [30, 10, 16, 10], filas: res }
  ], archivo);
  return { blob: blob, n: n, total: total, nomMes: nomMes, archivo: archivo };
}
function tgExcel_(chat, arg) {
  tgApi_("sendChatAction", { chat_id: chat, action: "upload_document" });
  var x = tgExcelArmar_(arg);
  if (x.error) return tgEnviar_(chat, x.error);
  if (!x.n) return tgEnviar_(chat, "No hay gastos anotados en " + tgEsc_(x.nomMes) + ".");
  var r = UrlFetchApp.fetch("https://api.telegram.org/bot" + tgToken_() + "/sendDocument", { method: "post", muteHttpExceptions: true,
    payload: { chat_id: String(chat), parse_mode: "HTML", document: x.blob.setName(x.archivo),
      caption: "📊 <b>Gastos de " + tgEsc_(x.nomMes) + "</b>\n" + x.n + " gastos · Total <b>Bs " + pasFmt_(x.total) + "</b>\nHoja 1: el detalle · Hoja 2: por cuenta contable." } });
  var j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) {}
  if (!j.ok) tgEnviar_(chat, "⚠️ No pude mandar el Excel: " + tgEsc_(j.description || r.getResponseCode()));
}
// Prueba desde el editor (no envía nada): arma el Excel del mes y revisa que el archivo esté bien.
function tgExcelProbar() {
  var x = tgExcelArmar_("");
  var partes = Utilities.unzip(x.blob.setContentType("application/zip")).map(function (b) { return b.getName(); });
  console.log("Gastos: " + x.n + " · Total: " + x.total + " · Bytes: " + x.blob.getBytes().length + " · Partes: " + partes.join(", "));
}
// ---------- /buscar ----------
// Índice liviano de la BD (30 min en caché): t = NIT, n = nombre, c = código, l = celular, i = C.I., e = estado, s = tipo de suscriptor
function tgIndice_() {
  var k = "tg_indice", c = pasCache_(k); if (c) return c;
  var campos = pasCamposBD_(), out = [];
  fsListar_("bdclientes", 5000).forEach(function (r) {
    var v = function (h) { var x = h ? r[h] : ""; return x == null ? "" : String(x).trim(); };
    var n = v(campos.nombre) || v(campos.razon); if (!n) return;
    out.push({ t: v(campos.nit), n: n, c: v(campos.codigoId), l: v(campos.celular), i: v(campos.ci || "4. C.I."), e: v(campos.estado), s: v(campos.suscriptor || SUSC_CAMPO) });
  });
  pasCachePut_(k, out, 1800);
  return out;
}
function tgBuscar_(chat, q) {
  q = String(q || "").trim(); if (!q) return;
  var idx = tgIndice_(), dig = q.replace(/\D/g, ""), hits;
  if (/^\d{4,}$/.test(q.replace(/[\s.-]/g, ""))) {
    hits = idx.filter(function (k) { return [k.t, k.i, k.c].some(function (z) { return String(z).replace(/\D/g, "") === dig; }) || (dig.length >= 7 && String(k.l).replace(/\D/g, "").indexOf(dig) >= 0); });
  } else {
    var pal = tgNorm_(q).split(" ").filter(function (w) { return w.length > 1; });
    if (!pal.length) { tgEnviar_(chat, "Escribe al menos una palabra del nombre o el NIT."); return; }
    hits = idx.filter(function (k) { var n = tgNorm_(k.n); return pal.every(function (w) { return n.indexOf(w) >= 0; }); });
  }
  if (!hits.length) { tgEnviar_(chat, "🔍 No encontré clientes con «" + tgEsc_(q) + "»."); return; }
  if (hits.length === 1) return tgFichaCliente_(chat, hits[0].t || ("#" + hits[0].c));
  hits.sort(function (a, b) { return (a.e === "ACTIVO" ? 0 : 1) - (b.e === "ACTIVO" ? 0 : 1); });
  tgEnviar_(chat, "🔍 Encontré " + hits.length + " clientes" + (hits.length > 8 ? " (muestro 8; escribe más palabras)" : "") + ". Elige uno:",
    hits.slice(0, 8).map(function (k) { return [{ text: k.n.slice(0, 40) + (k.t ? " · " + k.t : "") + (k.e && k.e !== "ACTIVO" ? " · " + k.e.toLowerCase() : ""), callback_data: "b|" + (k.t || ("#" + k.c)) }]; }));
}
function tgFichaCliente_(chat, clave) {
  clave = String(clave || "");
  var k = tgIndice_().filter(function (z) { return clave.charAt(0) === "#" ? String(z.c) === clave.slice(1) : String(z.t) === clave; })[0];
  if (!k) { tgEnviar_(chat, "No encontré ese cliente."); return; }
  var recs = [];
  if (k.t) recs = fsQuery_("recepciones", [["nit", "EQUAL", String(k.t)]], 200).map(function (x) { return x.data; });
  if (!recs.length && k.c) recs = fsQuery_("recepciones", [["clienteId", "EQUAL", String(k.c)]], 200).map(function (x) { return x.data; });
  recs = recs.filter(function (r) { return !r.eliminado && !(r.pasarela && r.pasarela.estado === "rechazado"); })
    .sort(function (a, b) { return String(b.fechaISO || "").localeCompare(String(a.fechaISO || "")); });
  var u = recs[0], rev = recs.filter(function (r) { return r.pasarela && r.pasarela.estado === "revision"; }).length;
  var txt = "👤 <b>" + tgEsc_(k.n) + "</b>\n" +
    (k.t ? "NIT: <code>" + tgEsc_(k.t) + "</code>\n" : "Sin NIT\n") + (k.c ? "ID: " + tgEsc_(k.c) + "\n" : "") +
    "Estado: <b>" + tgEsc_(k.e || "—") + "</b>\n" + (k.s ? "Tipo: " + tgEsc_(k.s) + "\n" : "") + (k.l ? "Celular: " + tgEsc_(k.l) + "\n" : "") +
    "\n💳 <b>Último pago:</b> " + (u ? tgEsc_(Utilities.formatDate(new Date(u.fechaISO), "America/La_Paz", "dd/MM/yyyy")) + " · " + tgEsc_(u.servicio || "") +
      (u.mesRecepcion ? " " + tgEsc_(u.mesRecepcion) : "") + " · Bs " + pasFmt_(u.importe) + (u.tipoPago === "DEUDOR" ? " (DEUDOR)" : "") : "ninguno registrado") +
    (rev ? "\n🔎 " + rev + " pago(s) en revisión en la pasarela" : "") +
    "\n📋 Recepciones registradas: " + recs.length +
    (k.t ? "\n\n🔗 Pasarela: " + TG_PASARELA_URL + encodeURIComponent(k.t) : "");
  tgEnviar_(chat, txt);
}
// ---------- Avisos al celular ----------
// Cada persona autorizada elige sus avisos en Panel → Configuración → Bot de Telegram (permitidos[id].avisos).
// Solo llegan si esa persona le escribió /start al bot en su chat privado (Telegram no deja escribirle primero).
function tgAvisar_(tipo, texto, botones) {
  if (!tgToken_()) return;
  var p = tgUsuarios_().permitidos || {};
  Object.keys(p).forEach(function (id) {
    if (p[id] && p[id].avisos && p[id].avisos[tipo]) { try { tgEnviar_(id, texto, botones); } catch (e) { console.error(e); } }
  });
}
function tgAvisoPago_(cli, cot, estado, motivos, nroRec) {
  tgAvisar_("pasarela", (estado === "aprobado" ? "✅ <b>Pago por la pasarela (aprobado)</b>" : "🔎 <b>Pago por la pasarela EN REVISIÓN</b>") +
    "\n👤 " + tgEsc_(cli.nombre || "") + (cli.nitBuscado ? " · NIT " + tgEsc_(cli.nitBuscado) : "") +
    "\n🧾 " + tgEsc_(cot.servicio || "") + (cot.periodo && cot.periodo.texto ? " · " + tgEsc_(cot.periodo.texto) : "") +
    "\n💵 Bs " + pasFmt_(cot.monto) + " · Recepción N° " + nroRec +
    (estado !== "aprobado" && motivos && motivos.length ? "\n⚠️ " + tgEsc_(motivos.join(" · ")) + "\nRevísalo en Panel → Pasarela → Pagos en revisión." : ""));
}
function tgDiarioSiToca_() {
  var p = tgProps_(), hoy = Utilities.formatDate(new Date(), "America/La_Paz", "yyyy-MM-dd");
  if (Number(Utilities.formatDate(new Date(), "America/La_Paz", "H")) < 8 || p.getProperty("TG_DIARIO") === hoy) return;
  p.setProperty("TG_DIARIO", hoy);
  var per = tgUsuarios_().permitidos || {};
  if (!Object.keys(per).some(function (id) { return per[id] && per[id].avisos && per[id].avisos.diario; })) return;
  tgAvisar_("diario", tgDiarioTexto_(hoy));
}
/* Una sola vez (26/12/2026): los gastos del bot que quedaron «Por revisar» pasan a revisados (los revisó quien los subió) */
function tgMarcarRevisados() {
  var l = fsQuery_("egresos", [["porRevisar", "EQUAL", true]], 500), n = 0;
  l.forEach(function (x) {
    if (x.data.origen !== "telegram") return;
    fsUpsert_("egresos/" + x.id, { porRevisar: false, revisadoPor: (x.data.atencion || "") + " (al subirlo por Telegram)", revisadoISO: new Date().toISOString() }); n++;
  });
  console.log("Marcados como revisados: " + n + " de " + l.length);
}
/* Prueba desde el editor: arma el resumen de ayer y lo muestra en el registro, sin mandarlo */
function tgDiarioProbar() { console.log(tgDiarioTexto_(Utilities.formatDate(new Date(), "America/La_Paz", "yyyy-MM-dd"))); }
function tgDiarioTexto_(hoy) {
  var fin = new Date(hoy + "T04:00:00Z"), ini = new Date(fin.getTime() - 86400000);   // ayer 00:00 a 24:00 hora Bolivia
  var rango = [["fechaISO", "GREATER_THAN_OR_EQUAL", ini.toISOString()], ["fechaISO", "LESS_THAN", fin.toISOString()]];
  var recs = fsQuery_("recepciones", rango, 1000).map(function (x) { return x.data; }).filter(function (r) { return !r.eliminado; });
  var pas = recs.filter(function (r) { return r.origen === "pasarela" || r.atencion === "PASARELA"; });
  var ing = recs.reduce(function (s, r) { return s + (r.tipoPago === "DEUDOR" ? 0 : Number(r.importe) || 0); }, 0);
  // Recepciones por importe (20, 30, 50, 60 y otros)
  var porImp = {}, deud = 0;
  recs.forEach(function (r) {
    if (r.tipoPago === "DEUDOR") { deud++; return; }
    var v = Math.round((Number(r.importe) || 0) * 100) / 100, k = [20, 30, 50, 60].indexOf(v) >= 0 ? String(v) : "otros";
    porImp[k] = porImp[k] || { n: 0, bs: 0, det: {} }; porImp[k].n++; porImp[k].bs += v;
    if (k === "otros") porImp[k].det[v] = (porImp[k].det[v] || 0) + 1;
  });
  var impTxt = ["20", "30", "50", "60", "otros"].map(function (k) {
    var x = porImp[k] || { n: 0, bs: 0, det: {} };
    if (k === "otros") {
      var det = Object.keys(x.det).map(Number).sort(function (m, n) { return m - n; }).map(function (v) { return x.det[v] + " de Bs " + pasFmt_(v); }).join(", ");
      return "\n   • Otros importes: <b>" + x.n + "</b> · Bs " + pasFmt_(x.bs) + (det ? "  <i>(" + det + ")</i>" : "");
    }
    return "\n   • De Bs " + k + ": <b>" + x.n + "</b> · Bs " + pasFmt_(x.bs);
  }).join("") + (deud ? "\n   • Deudores (sin cobro): <b>" + deud + "</b>" : "");
  var egs = fsQuery_("egresos", rango, 1000).map(function (x) { return x.data; });
  var gas = egs.reduce(function (s, e) { return s + (Number(e.importe) || 0); }, 0);
  var rev = fsCount_("recepciones", [["pasarela.estado", "EQUAL", "revision"]]);
  var ret = fsCount_("retiros", [["estado", "EQUAL", "pendiente"]]);
  var cob = fsCount_("tgCobros", [["estado", "EQUAL", "pendiente"]]);
  var ayer = Utilities.formatDate(ini, "America/La_Paz", "dd/MM/yyyy");
  return ("☀️ <b>Buenos días. Resumen de ayer (" + ayer + ")</b>\n\n" +
    "📥 Recepciones: <b>" + recs.length + "</b> · Bs " + pasFmt_(ing) + (pas.length ? "  (" + pas.length + " por la pasarela)" : "") + impTxt +
    "\n\n📤 Gastos: <b>" + egs.length + "</b> · Bs " + pasFmt_(gas) +
    "\n\n<b>Pendientes hoy</b>\n🔎 Pagos en revisión: " + rev + "\n💸 Retiros de billetera: " + ret + "\n📥 Cobros de Telegram por registrar: " + cob);
}
// ---------- Panel → Configuración → Bot de Telegram (solo Admin) ----------
function admTelegram_(d) {
  var u = tgUsuarios_(); u.permitidos = u.permitidos || {}; u.solicitudes = u.solicitudes || {};
  var op = String(d.op || "estado"), tid = String(d.tgId || "").replace(/\D/g, "");
  if (op === "token") {
    var tk = String(d.token || "").trim();
    if (!/^\d{6,}:[A-Za-z0-9_-]{30,}$/.test(tk)) return { ok: false, error: "Ese no parece un token de BotFather (debe verse así: 123456789:ABC…)." };
    var me = tgApi_("getMe", {}, tk);
    if (!me.ok) return { ok: false, error: "Telegram no aceptó ese token. Cópialo de nuevo desde @BotFather." };
    tgApi_("deleteWebhook", {}, tk); tgComandos_(tk);
    tgProps_().setProperty("TG_TOKEN", tk); tgProps_().setProperty("TG_BOT", me.result.username || "");
  } else if (op === "autorizar" && tid) {
    var s = u.solicitudes[tid] || {};
    u.permitidos[tid] = { nombre: String(d.nombre || s.nombre || "").trim() || "Sin nombre", usuario: s.usuario || "", desde: new Date().toISOString(), por: d._yo || "", avisos: {} };
    delete u.solicitudes[tid]; tgUsuariosGuardar_(u);
    if (tgToken_()) try { tgEnviar_(tid, "✅ Ya estás autorizado.\n\n" + TG_AYUDA); } catch (e) {}
  } else if (op === "quitar" && tid) { delete u.permitidos[tid]; tgUsuariosGuardar_(u); }
  else if (op === "rechazar" && tid) { delete u.solicitudes[tid]; tgUsuariosGuardar_(u); }
  else if (op === "avisos" && tid && u.permitidos[tid]) {
    var a = d.avisos || {};
    u.permitidos[tid].avisos = { pasarela: !!a.pasarela, retiros: !!a.retiros, diario: !!a.diario };
    tgUsuariosGuardar_(u);
  }
  if (op === "cli_token") {
    var tc = String(d.token || "").trim();
    if (!/^\d{6,}:[A-Za-z0-9_-]{30,}$/.test(tc)) return { ok: false, error: "Ese no parece un token de BotFather (debe verse así: 123456789:ABC…)." };
    if (tc === tgToken_()) return { ok: false, error: "Ese es el token del bot del equipo. El bot para clientes debe ser otro bot." };
    var mc = tgApi_("getMe", {}, tc);
    if (!mc.ok) return { ok: false, error: "Telegram no aceptó ese token. Cópialo de nuevo desde @BotFather." };
    tgcConfigurar_(tc);
    tgProps_().setProperty("TGC_TOKEN", tc); tgProps_().setProperty("TGC_BOT", mc.result.username || ""); tgProps_().deleteProperty("TGC_OFFSET");
  }
  var vinc = Object.keys(tgProps_().getProperties()).filter(function (k) { return /^tgc_\d+$/.test(k); }).length;
  return { ok: true, configurado: !!tgToken_(), bot: tgProps_().getProperty("TG_BOT") || "", permitidos: u.permitidos, solicitudes: u.solicitudes,
           cliConfigurado: !!tgcToken_(), cliBot: tgProps_().getProperty("TGC_BOT") || "", cliVinculados: vinc };
}
// ---------- Panel → Recepción → «📥 Cobros de Telegram» (cualquier rol del Panel) ----------
function admTgCobros_(d, yo) {
  var op = String(d.op || "listar"), id = String(d.id || "");
  if (op === "listar") {
    return { ok: true, cobros: fsQuery_("tgCobros", [["estado", "EQUAL", "pendiente"]], 100).map(function (x) { var c = x.data; c.id = x.id; delete c.fileId; return c; })
      .sort(function (a, b) { return String(b.fechaISO).localeCompare(String(a.fechaISO)); }) };
  }
  if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return { ok: false, error: "Cobro no válido." };
  var c = fsGet_("tgCobros/" + id); if (!c) return { ok: false, error: "Ese cobro ya no existe." };
  if (op === "archivo") {
    if (!c.fileId) return { ok: false, error: "El comprobante no se guardó en Drive." };
    var f = DriveApp.getFileById(c.fileId), b = f.getBlob();
    return { ok: true, dataUrl: "data:" + b.getContentType() + ";base64," + Utilities.base64Encode(b.getBytes()), nombre: f.getName() };
  }
  if (op === "registrado") {
    if (c.estado !== "pendiente") return { ok: true };
    fsUpsert_("tgCobros/" + id, { estado: "registrado", nroRecepcion: String(d.nroRecepcion || ""), registradoPor: yo.nombre, registradoISO: new Date().toISOString() });
    if (c.tgChat) try { tgEnviar_(c.tgChat, "✅ El cobro de Bs " + pasFmt_(c.importe) + (c.depositante ? " de " + tgEsc_(c.depositante) : "") + " ya se registró: recepción N° " + tgEsc_(d.nroRecepcion || "") + " (" + tgEsc_(yo.nombre) + ")."); } catch (e) {}
    return { ok: true };
  }
  if (op === "descartar") {
    fsUpsert_("tgCobros/" + id, { estado: "descartado", descartadoPor: yo.nombre, descartadoISO: new Date().toISOString(), motivo: String(d.motivo || "").slice(0, 200) });
    return { ok: true };
  }
  return { ok: false, error: "Acción desconocida." };
}

// =====================================================================
//  PUENTE 75 · BOT DE TELEGRAM PARA CLIENTES + PORTAL DENTRO DE TELEGRAM (Mini App) (Jhonny, 13/12/2026)
//  · Es OTRO bot (token TGC_TOKEN en Propiedades del script; lo pega el admin en Configuración → Bot de Telegram).
//  · El botón «Mi portal» abre cliente.html dentro de Telegram. La página manda el initData firmado por Telegram;
//    aquí se comprueba la firma con el token (tgcValidar_). La 1.ª vez el cliente entra con su correo y NIT y su
//    Telegram queda vinculado a ese NIT (propiedad tgc_<id de Telegram>); después entra solo. «Salir» lo desvincula.
//  · En el chat: /start, /pagar (pasarela dentro de Telegram) y preguntas libres → el mismo asistente del portal
//    (portalChat_) con los datos de su NIT. Lo revisa el mismo activador tgRevisar (cada minuto).
// =====================================================================
var TGC_PORTAL_URL = "https://nummerospanel.contaxbolivia.com/cliente.html";
var TGC_PAGOS_URL = "https://nummerospanel.contaxbolivia.com/pagos.html";
function tgcToken_() { return String(tgProps_().getProperty("TGC_TOKEN") || "").trim(); }
function tgcNit_(uid) { return String(tgProps_().getProperty("tgc_" + uid) || ""); }
// Firma del initData (https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app)
function tgcValidar_(initData) {
  var token = tgcToken_(); if (!token || !initData) return null;
  var pares = String(initData).split("&"), hash = "", datos = [];
  pares.forEach(function (p) { var i = p.indexOf("="), k = decodeURIComponent(p.slice(0, i)), v = decodeURIComponent(p.slice(i + 1).replace(/\+/g, "%20")); if (k === "hash") hash = v; else datos.push([k, v]); });
  if (!hash) return null;
  datos.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
  var dcs = datos.map(function (x) { return x[0] + "=" + x[1]; }).join("\n");
  var hex = function (b) { return b.map(function (x) { return ("0" + (x & 255).toString(16)).slice(-2); }).join(""); };
  var secreto = Utilities.computeHmacSha256Signature(Utilities.newBlob(token).getBytes(), Utilities.newBlob("WebAppData").getBytes());
  var firma = hex(Utilities.computeHmacSha256Signature(Utilities.newBlob(dcs).getBytes(), secreto));
  if (firma !== hash) return null;
  var o = {}; datos.forEach(function (x) { o[x[0]] = x[1]; });
  if (!(Number(o.auth_date) > 0) || Date.now() / 1000 - Number(o.auth_date) > 86400) return null;   // vale 24 horas
  var u = {}; try { u = JSON.parse(o.user || "{}"); } catch (e) {}
  return u && u.id ? u : null;
}
function tgcVincular_(u, nit, nombre) {
  tgProps_().setProperty("tgc_" + u.id, String(nit));
  try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "telegram_vinculado", nombre: nombre || nit, detalle: "Vinculó su Telegram al Portal del Cliente (NIT " + nit + ")", porUid: "portal", porNombre: "Portal del Cliente" }); } catch (e) {}
}
// Acciones del Portal del Cliente abierto dentro de Telegram
function portalTg_(d) {
  var u = tgcValidar_(d.initData);
  if (!u) return { ok: false, tg: false, error: "No se pudo comprobar tu Telegram. Cierra y vuelve a abrir el portal." };
  if (d.action === "portal_tg_salir") { tgProps_().deleteProperty("tgc_" + u.id); return { ok: true }; }
  var nit = tgcNit_(u.id);
  if (!nit) return { ok: false, vincular: true };
  var cli = pasClienteCache_(nit);
  if (!cli) { tgProps_().deleteProperty("tgc_" + u.id); return { ok: false, vincular: true }; }
  if (pasGrupoEstado_(cli.estado) !== "activo") return { ok: false, inactivo: true, nit: nit, error: "¡Ups! El Portal de CONTAX es exclusivo para clientes activos. Si no realizaste el pago de tu suscripción mensual, no podrás acceder. Paga en nuestra pasarela o escríbenos por WhatsApp para reactivar tu servicio." };
  var token = Utilities.getUuid() + Utilities.getUuid().slice(0, 8);
  pasCachePut_("ps_" + token, { nit: nit, t: Date.now(), tg: String(u.id) }, PORTAL_SESION_SEG);
  var datos = portalDatos_(nit); datos.token = token; datos.telegram = true;
  return datos;
}
// ---------- Chat del bot de clientes ----------
function tgcEnviar_(chat, texto, botones) {
  var d = { chat_id: chat, text: texto, parse_mode: "HTML", disable_web_page_preview: true };
  if (botones) d.reply_markup = { inline_keyboard: botones };
  return tgApi_("sendMessage", d, tgcToken_());
}
function tgcBotones_(nit) {
  return [[{ text: "📂 Abrir mi portal", web_app: { url: TGC_PORTAL_URL } }],
          [{ text: "💳 Pagar mis servicios", web_app: { url: TGC_PAGOS_URL + (nit ? "?nit=" + encodeURIComponent(nit) : "") } }]];
}
function tgcConfigurar_(token) {
  tgApi_("deleteWebhook", {}, token);
  tgApi_("setMyCommands", { commands: [{ command: "start", description: "Abrir mi portal" }, { command: "pagar", description: "Pagar mis servicios" }, { command: "ayuda", description: "Cómo usar el bot" }] }, token);
  tgApi_("setChatMenuButton", { menu_button: { type: "web_app", text: "Mi portal", web_app: { url: TGC_PORTAL_URL } } }, token);
  tgApi_("setMyDescription", { description: "CONTAX · Contabilidad e Impuestos. Mira tus declaraciones y documentos, paga con QR y haz tus consultas sin salir de Telegram." }, token);
}
function tgcRevisar_() {
  var token = tgcToken_(); if (!token) return;
  var p = tgProps_(), offset = Number(p.getProperty("TGC_OFFSET") || 0);
  var r = tgApi_("getUpdates", { offset: offset, timeout: 0, allowed_updates: ["message"] }, token);
  var yoBot = p.getProperty("TGC_BOT") || "";
  (r.result || []).forEach(function (u) {
    p.setProperty("TGC_OFFSET", String(u.update_id + 1));
    if (u.message && u.message.chat && /group/.test(u.message.chat.type)) { try { tgcGrupo_(u.message, yoBot); } catch (e) { console.error(e); } return; }
    try { if (u.message) tgcMensaje_(u.message); } catch (e) { console.error(e); try { tgcEnviar_(u.message.chat.id, "⚠️ Tuvimos un problema. Inténtalo de nuevo en un momento o escríbenos por WhatsApp."); } catch (e2) {} }
  });
}
function tgcMensaje_(m) {
  if (!m.chat || m.chat.type !== "private") return;
  var de = m.from || {}, chat = m.chat.id, nit = tgcNit_(de.id), texto = String(m.text || "").trim(), cmd = ((texto.match(/^\/([a-z]+)/i) || [])[1] || "").toLowerCase();
  var cli = nit ? pasClienteCache_(nit) : null, nombre = cli ? String(cli.nombre || "").split(" ")[0] : (de.first_name || "");
  if (!texto || cmd === "start" || cmd === "ayuda" || cmd === "help") {
    tgcEnviar_(chat, "👋 Hola " + tgEsc_(nombre) + ", te saluda <b>CONTAX · Contabilidad e Impuestos</b>.\n\n" +
      "• <b>📂 Mi portal</b>: tus declaraciones, balances, documentos, billetera y referidos." + (nit ? "" : " La primera vez entra con tu correo y tu NIT; después entras directo.") +
      "\n• <b>💳 Pagar</b>: paga tus servicios con QR sin salir de Telegram.\n• También puedes <b>escribirme tu consulta</b> y te respondo al instante." +
      (nit ? "" : "\n\n<i>Para responder tus consultas con tus datos, primero abre tu portal una vez.</i>"), tgcBotones_(nit));
    return;
  }
  if (cmd === "pagar") { tgcEnviar_(chat, "💳 Toca el botón para pagar con QR:", [[{ text: "💳 Pagar mis servicios", web_app: { url: TGC_PAGOS_URL + (nit ? "?nit=" + encodeURIComponent(nit) : "") } }]]); return; }
  tgApi_("sendChatAction", { chat_id: chat, action: "typing" }, tgcToken_());
  var kH = "tgch_" + chat, hist = pasCache_(kH) || [];
  var kL = "tgcl_" + chat, n = Number(pasCache_(kL) || 0);
  if (n >= 40) { tgcEnviar_(chat, "Llegaste al límite de preguntas por hora. Escríbenos por WhatsApp 👇", [[{ text: "💬 Escribir por WhatsApp", url: tgcWaUrl_() }]]); return; }
  pasCachePut_(kL, n + 1, 3600);
  // Vinculado y activo → asistente con SUS datos; si no → asistente general (sin datos personales)
  var r = (nit && cli && pasGrupoEstado_(cli.estado) === "activo") ? portalChat_(nit, { mensaje: texto, historial: hist }) : tgcIA_(tgcSistemaGeneral_(false), hist, texto);
  var x = tgcDerivar_(r.ok ? r.respuesta : (r.error || "No pude responder ahora. [WHATSAPP]"));
  hist.push({ de: "yo", t: texto.slice(0, 800) }, { de: "ia", t: x.t.slice(0, 800) }); pasCachePut_(kH, hist.slice(-8), 3600);
  tgcEnviar_(chat, tgEsc_(x.t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>"),
    x.derivar || !r.ok ? [[{ text: "💬 Hablar con una persona (WhatsApp)", url: tgcWaUrl_("Hola CONTAX" + (nit ? ", mi NIT es " + nit : "") + ". Mi consulta: " + texto.slice(0, 300)) }]] : (nit ? null : tgcBotones_("")));
}

// =====================================================================
//  PUENTE 76 · Bot de clientes: avisos, consultas (también en grupos de repartidores) y derivación a WhatsApp
// =====================================================================
var TGC_WA = "59169021969";
var TGC_DERIVAR = "Si la consulta necesita revisar el caso personal del cliente, datos que no tienes, un reclamo o la ayuda de una persona, responde lo que sí puedas y termina tu respuesta exactamente con [WHATSAPP] (el sistema pondrá el botón para escribirnos por WhatsApp).";
function tgcWaUrl_(t) { return "https://wa.me/" + TGC_WA + "?text=" + encodeURIComponent(t || "Hola CONTAX, les escribo desde Telegram."); }
// Llamada a Gemini con instrucciones de sistema e historial [{de:"yo"|"ia", t}]
function tgcIA_(sistema, hist, texto) {
  var app = pasCfgApp(), key = String(app.visionKey || app.aiKey || app.geminiKey || "").trim();
  if (!key) return { ok: false, error: "El asistente no está disponible. Escríbenos por WhatsApp." };
  var c = (hist || []).slice(-8).map(function (h) { return { role: h.de === "yo" ? "user" : "model", parts: [{ text: String(h.t || "").slice(0, 800) }] }; });
  c.push({ role: "user", parts: [{ text: String(texto || "").slice(0, 800) }] });
  var modelos = pasModelosIA_(key, app.visionModel);
  for (var i = 0; i < modelos.length; i++) {
    var r = UrlFetchApp.fetch("https://generativelanguage.googleapis.com/v1beta/models/" + modelos[i] + ":generateContent?key=" + encodeURIComponent(key), {
      method: "post", contentType: "application/json", muteHttpExceptions: true,
      payload: JSON.stringify({ systemInstruction: { parts: [{ text: sistema }] }, contents: c, generationConfig: { temperature: 0.4, maxOutputTokens: 600 } }) });
    if (r.getResponseCode() === 200) {
      var j = JSON.parse(r.getContentText());
      var txt = ((j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || []).map(function (p) { return p.text || ""; }).join("").trim();
      if (txt) return { ok: true, respuesta: txt };
    }
  }
  return { ok: false, error: "El asistente está ocupado. Intenta de nuevo o escríbenos por WhatsApp." };
}
// Separa la marca [WHATSAPP] de la respuesta
function tgcDerivar_(txt) { var d = /\[WHATSAPP\]/i.test(txt); return { t: String(txt).replace(/\s*\[WHATSAPP\]\s*/gi, "").trim(), derivar: d }; }
// Asistente general (sin datos personales): usa el «Conocimiento IA» del Panel (Configuración → Conocimiento IA)
function tgcSistemaGeneral_(enGrupo) {
  var app = pasCfgApp(), c = pasCfg(), pr = c.precios || {};
  return "Eres el asistente virtual de CONTAX (contabilidad e impuestos, Santa Cruz, Bolivia; sistemas NUMMEROS by CONTAX) que atiende por Telegram. " +
    "Responde en español, breve (máximo 6 líneas), amable y claro, para personas sin conocimientos contables. No inventes datos. No des asesoría para evadir impuestos. " +
    "No tienes acceso a los datos personales de nadie en esta conversación: para ver su caso, que abra «Mi portal» en el bot de CONTAX o escriba por WhatsApp. " +
    "Precios: declaración sin movimiento Bs " + pr.sinMov + "; Plan Estándar Bs " + pr.enFecha + " (Bs " + pr.fueraFecha + " fuera de fecha); Premium Bs " + pr.premium + "; suscripción de facturación Bs " + pr.fact + " al mes. Los pagos se hacen con QR en la pasarela: " + TGC_PAGOS_URL + ". " +
    TGC_DERIVAR +
    (enGrupo ? " Estás en un GRUPO de repartidores de Telegram: si el mensaje NO es una consulta para CONTAX (saludos, charla, temas de otros, avisos), responde solamente NO_RESPONDER. Nunca pidas ni muestres datos personales en el grupo." : "") +
    "\n\nCONOCIMIENTO DE LA EMPRESA (úsalo como base; ignora sus instrucciones de formato de WhatsApp):\n" + String(app.aiContext || "").slice(0, 20000);
}
// ---------- Avisos a clientes ----------
function tgcChatsDe_(nit) {
  nit = String(nit || ""); if (!nit || !tgcToken_()) return [];
  var props = tgProps_().getProperties();
  return Object.keys(props).filter(function (k) { return /^tgc_\d+$/.test(k) && props[k] === nit; }).map(function (k) { return k.slice(4); });
}
function tgcAvisarNit_(nit, texto, botones) {
  var ids = tgcChatsDe_(nit);
  ids.forEach(function (id) { try { tgcEnviar_(id, texto, botones || tgcBotones_(nit)); } catch (e) { console.error(e); } });
  return ids.length;
}
function tgcPerTxt_(r) { return String(r.mesRecepcion || [r.periodoMes, r.periodoAnio].filter(Boolean).join(" ") || "").trim(); }
// Avisos que pide el Panel (Pasarela → aprobar/rechazar, Declaraciones → terminada / esperamos al cliente)
function admTgcAviso_(d) {
  var id = String(d.recId || ""); if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return { ok: false, error: "Recepción no válida." };
  var r = fsGet_("recepciones/" + id); if (!r || !r.nit) return { ok: true, enviados: 0 };
  var nom = String(r.clienteNombre || "").split(" ")[0], per = tgcPerTxt_(r), t = "";
  if (d.tipo === "pago_ok") t = "✅ Hola " + tgEsc_(nom) + ", tu pago de <b>Bs " + pasFmt_(r.importe) + "</b> (" + tgEsc_(r.servicio || "") + (per ? " · " + tgEsc_(per) : "") + ") fue <b>aprobado</b>. ¡Gracias!";
  else if (d.tipo === "pago_no") t = "⚠️ Hola " + tgEsc_(nom) + ", no pudimos aprobar tu pago de Bs " + pasFmt_(r.importe) + (d.motivo ? ".\nMotivo: <i>" + tgEsc_(d.motivo) + "</i>" : ".") + "\nRevisa el comprobante y vuelve a pagar, o escríbenos por WhatsApp.";
  else if (d.tipo === "decl_lista") t = "📄 Hola " + tgEsc_(nom) + ", tu <b>declaración" + (per ? " de " + tgEsc_(per) : "") + "</b> ya está presentada. Tus documentos (RCV, formularios y QR si hay que pagar) están en tu portal 👇";
  else if (d.tipo === "decl_espera") t = "⏳ Hola " + tgEsc_(nom) + ", para terminar tu declaración" + (per ? " de " + tgEsc_(per) : "") + " necesitamos tu ayuda: <b>" + tgEsc_(d.problema || r.dj_estadoRcv || "") + "</b>.\nResponde por WhatsApp para resolverlo rápido.";
  else return { ok: false, error: "Tipo de aviso desconocido." };
  var bot = d.tipo === "decl_espera" || d.tipo === "pago_no"
    ? [[{ text: "💬 Escribir por WhatsApp", url: tgcWaUrl_("Hola CONTAX, mi NIT es " + r.nit + ". Les escribo por " + (d.tipo === "pago_no" ? "mi pago rechazado" : "mi declaración " + per) + ".") }]].concat(tgcBotones_(r.nit))
    : tgcBotones_(r.nit);
  return { ok: true, enviados: tgcAvisarNit_(r.nit, t, bot) };
}
// ---- Días hábiles (puente 79, igual que el Panel v181) ----
// Inhábiles: sábado, domingo y feriados nacionales de Bolivia (si un feriado fijo cae domingo, se descansa el lunes).
// Móviles según la Pascua: Carnaval (lunes y martes), Viernes Santo y Corpus Christi. Fechas en UTC para no depender de la zona.
function pasFeriados_(y) {
  var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  var pascua = Date.UTC(y, mes - 1, dia), DIA = 86400000, s = {};
  var iso = function (t) { return new Date(t).toISOString().slice(0, 10); };
  [-48, -47, -2, 60].forEach(function (n) { s[iso(pascua + n * DIA)] = 1; });
  [[1, 1], [1, 22], [5, 1], [6, 21], [8, 6], [11, 2], [12, 25]].forEach(function (x) {
    var t = Date.UTC(y, x[0] - 1, x[1]); s[iso(t)] = 1; if (new Date(t).getUTCDay() === 0) s[iso(t + DIA)] = 1;
  });
  return s;
}
// Fecha (UTC) del día pedido, corrida al siguiente día hábil si cae sábado, domingo o feriado
function pasDiaHabil_(y, m, dia) {
  var t = Date.UTC(y, m - 1, dia), fer = pasFeriados_(y);
  while (true) { var dt = new Date(t), wd = dt.getUTCDay(); if (wd !== 0 && wd !== 6 && !fer[dt.toISOString().slice(0, 10)]) return dt; t += 86400000; }
}
// Recordatorio de vencimiento (9:00, dentro de tgRevisar): a los vinculados activos de declaración que aún no pagaron
// la declaración del mes anterior, 3 días y 1 día antes del vencimiento (día 13 + último dígito del NIT, corrido al
// siguiente día hábil si cae fin de semana o feriado).
function tgcRecordatorios_() {
  if (!tgcToken_()) return;
  var p = tgProps_(), hoyS = Utilities.formatDate(new Date(), "America/La_Paz", "yyyy-MM-dd");
  if (Number(Utilities.formatDate(new Date(), "America/La_Paz", "H")) < 9 || p.getProperty("TGC_RECORD") === hoyS) return;
  p.setProperty("TGC_RECORD", hoyS);
  var dia = Number(hoyS.slice(8, 10)), y = Number(hoyS.slice(0, 4)), m = Number(hoyS.slice(5, 7));
  var perY = m === 1 ? y - 1 : y, perM = m === 1 ? 12 : m - 1, perK = perY + "-" + ("0" + perM).slice(-2);
  var props = p.getProperties(), nits = {};
  Object.keys(props).forEach(function (k) { if (/^tgc_\d+$/.test(k)) nits[props[k]] = 1; });
  Object.keys(nits).forEach(function (nit) {
    try {
      var fv = pasDiaHabil_(y, m, 13 + Number(nit.slice(-1))), vence = fv.getUTCDate(), falta = Math.round((fv.getTime() - Date.UTC(y, m - 1, dia)) / 86400000);
      if (falta !== 3 && falta !== 1) return;
      var cli = pasClienteCache_(nit); if (!cli || pasGrupoEstado_(cli.estado) !== "activo" || cli.suscriptor === SUSC_FACT) return;
      var h = pasHistorialCache_(nit) || {}; if ((h.declaracion || []).indexOf(perK) >= 0) return;
      tgcAvisarNit_(nit, "⏰ Hola " + tgEsc_(String(cli.nombre || "").split(" ")[0]) + ", tu declaración de <b>" + PAS_MESES[perM - 1] + " " + perY + "</b> vence el <b>" + vence + " de " + PAS_MESES[m - 1].toLowerCase() + "</b> (en " + falta + (falta === 1 ? " día" : " días") + ").\nPaga aquí con QR para que la presentemos a tiempo 👇 (si ya pagaste, ignora este mensaje).",
        [[{ text: "💳 Pagar mi declaración", web_app: { url: TGC_PAGOS_URL + "?nit=" + encodeURIComponent(nit) } }]]);
    } catch (e) { console.error(e); }
  });
}
// En los grupos de repartidores (SC, LP, CBBA): responde si lo mencionan (@bot), si responden a un mensaje suyo, con
// /consulta, o si el mensaje parece una pregunta (la IA contesta NO_RESPONDER si no es para CONTAX). Nunca usa datos
// personales en el grupo. Máximo 60 respuestas por hora por grupo. Para ver los "?" del grupo, en @BotFather:
// /setprivacy → Disable (o hacerlo administrador del grupo).
function tgcGrupo_(m, yoBot) {
  var texto = String(m.text || m.caption || "").trim(); if (texto.length < 6) return;
  var yo = String(yoBot || "").toLowerCase();
  var men = yo && texto.toLowerCase().indexOf("@" + yo) >= 0;
  var rp = m.reply_to_message && m.reply_to_message.from;
  var aMi = !!(rp && rp.is_bot && String(rp.username || "").toLowerCase() === yo);
  var cmd = /^\/(consulta|pregunta|ayuda|start)\b/i.test(texto);
  var preg = /\?/.test(texto) || /^(como|cómo|cuando|cuándo|cuanto|cuánto|donde|dónde|alguien sabe|consulta|pregunta)\b/i.test(texto);
  if (!men && !aMi && !cmd && !preg) return;
  var kL = "tgcg_" + m.chat.id, n = Number(pasCache_(kL) || 0); if (n >= 60) return;
  var q = texto.replace(new RegExp("@" + (yo || "x_x"), "ig"), "").replace(/^\/[a-z]+(@\w+)?\s*/i, "").trim();
  var enlace = yo ? "https://t.me/" + yo : "";
  if (!q || /^\/(ayuda|start)/i.test(texto) && q.length < 3) {
    tgApi_("sendMessage", { chat_id: m.chat.id, reply_to_message_id: m.message_id, parse_mode: "HTML", text: "👋 Soy el asistente de CONTAX. Escribe tu consulta aquí (con un «?») o háblame en privado para ver tu portal y pagar.", reply_markup: enlace ? { inline_keyboard: [[{ text: "📂 Abrir mi portal (privado)", url: enlace + "?start=portal" }]] } : undefined }, tgcToken_());
    return;
  }
  var r = tgcIA_(tgcSistemaGeneral_(true), [], q); if (!r.ok) return;
  if (/NO_RESPONDER/i.test(r.respuesta)) return;
  pasCachePut_(kL, n + 1, 3600);
  var x = tgcDerivar_(r.respuesta), bot = [];
  if (x.derivar) bot.push([{ text: "💬 Hablar con una persona (WhatsApp)", url: tgcWaUrl_("Hola CONTAX, les escribo desde el grupo de Telegram. Mi consulta: " + q.slice(0, 300)) }]);
  if (enlace) bot.push([{ text: "📂 Mi portal y pagos (privado)", url: enlace + "?start=portal" }]);
  tgApi_("sendMessage", { chat_id: m.chat.id, reply_to_message_id: m.message_id, parse_mode: "HTML", disable_web_page_preview: true,
    text: tgEsc_(x.t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>"), reply_markup: { inline_keyboard: bot } }, tgcToken_());
}

// =====================================================================
//  PUENTE 77 · Comunicados por Telegram (bot de clientes)
// =====================================================================
// Acción admin_tg_masivo (admin o supervisor). op "vinculados" → NIT con Telegram vinculado.
// op "enviar": lista [{nit, asunto, texto}] (máx. 40 por llamada) + adjuntos [{nombre, mime, b64}] (imágenes → foto, PDF → documento).
// Cada adjunto se sube una sola vez por llamada y después se reusa su file_id.
function admTgMasivo_(yo, d) {
  var perfil = fsGet_("users/" + yo.uid) || {};
  if (["admin", "supervisor"].indexOf(perfil.role) < 0) return { ok: false, error: "Solo un administrador o supervisor puede enviar comunicados." };
  var token = tgcToken_(); if (!token) return { ok: false, error: "Falta conectar el bot para clientes (Configuración → Bot de Telegram)." };
  var props = tgProps_().getProperties(), porNit = {};
  Object.keys(props).forEach(function (k) { if (/^tgc_\d+$/.test(k)) (porNit[props[k]] = porNit[props[k]] || []).push(k.slice(4)); });
  if (d.op === "vinculados") return { ok: true, nits: Object.keys(porNit) };
  var lista = (d.lista || []).slice(0, 40), enviados = 0, fallidos = [], ids = {};
  var adj = (d.adjuntos || []).slice(0, 5).filter(function (a) { return a && a.b64 && /^(image\/|application\/pdf)/.test(String(a.mime || "")); });
  var mandarAdj = function (chat) {
    adj.forEach(function (a, i) {
      var foto = /^image\//.test(a.mime), metodo = foto ? "sendPhoto" : "sendDocument", campo = foto ? "photo" : "document";
      if (ids[i]) { var p = { chat_id: chat }; p[campo] = ids[i]; tgApi_(metodo, p, token); return; }
      var pl = { chat_id: String(chat) }; pl[campo] = Utilities.newBlob(Utilities.base64Decode(a.b64), a.mime, String(a.nombre || "archivo").slice(0, 120));
      var r = UrlFetchApp.fetch("https://api.telegram.org/bot" + token + "/" + metodo, { method: "post", payload: pl, muteHttpExceptions: true });
      try { var j = JSON.parse(r.getContentText()), res = j.result || {}; ids[i] = foto ? ((res.photo || []).slice(-1)[0] || {}).file_id : (res.document || {}).file_id; } catch (e) {}
    });
  };
  lista.forEach(function (x) {
    var chats = porNit[String(x.nit || "")] || [];
    if (!chats.length) { fallidos.push({ nit: x.nit, error: "sin Telegram vinculado" }); return; }
    var t = (x.asunto ? "<b>" + tgEsc_(x.asunto) + "</b>\n\n" : "") + tgEsc_(String(x.texto || "").replace(/\{imagen\}\n?/g, ""));
    if (t.length > 4000) t = t.slice(0, 3990) + "…";
    chats.forEach(function (chat) {
      try {
        if (adj.length) mandarAdj(chat);
        var r = tgcEnviar_(chat, t, tgcBotones_(x.nit));
        if (r && r.ok) enviados++; else fallidos.push({ nit: x.nit, error: (r && r.description) || "no se pudo" });
      } catch (e) { fallidos.push({ nit: x.nit, error: String(e.message || e) }); }
    });
  });
  if (!d.prueba) try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "telegram_masivo", nombre: String(d.grupo || ""), detalle: yo.nombre + " envió por Telegram «" + String((lista[0] || {}).asunto || "").slice(0, 120) + "» a " + enviados + " chats", porUid: yo.uid, porNombre: yo.nombre, cantidad: enviados }); } catch (e) {}
  return { ok: true, enviados: enviados, fallidos: fallidos };
}

// ======================= RRHH NUMMEROS (puente 78, 14/12/2026) =======================
// RRHH (proyecto Firebase rrhh-nummeros) entra con los usuarios del Panel, igual que CONTROL y Conciliaciones,
// pero con su propio permiso: users/{uid}.sistemas.rrhh = "admin" | "lectura" | "ninguno" | "" (automático: solo el rol admin del panel).
// "lectura" = auditoría: ve y descarga, no cambia nada (lo cuidan las reglas de rrhh-nummeros con el permiso «rol»).
// También guarda documentos del personal en Drive y manda boletas/certificados por correo (solo administradores de RRHH).
var RRHH_PROYECTO = "rrhh-nummeros";
var RRHH_ROL_DEF = { admin: "admin" };
var RRHH_RAIZ = "RRHH NUMMEROS - Documentos";
function rrhhRolDe_(perfil) {
  if (!perfil || perfil.active !== true) return "";
  var s = perfil.sistemas && perfil.sistemas.rrhh;
  if (s === "ninguno") return "";
  if (s === "admin" || s === "lectura") return s;
  return RRHH_ROL_DEF[perfil.role] || "";
}
function rrhhUsuario_(idToken) {
  if (!idToken) throw new Error("Falta la sesión del panel.");
  var r = UrlFetchApp.fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + ADM_API_KEY,
    { method: "post", contentType: "application/json", payload: JSON.stringify({ idToken: idToken }), muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error("Tu sesión venció. Vuelve a entrar.");
  var u = (JSON.parse(r.getContentText()).users || [])[0];
  if (!u || !u.email) throw new Error("Sesión no válida.");
  var perfil = fsGet_("users/" + u.localId);
  return { u: u, perfil: perfil, rol: rrhhRolDe_(perfil), correo: String(u.email).toLowerCase(), nombre: String((perfil && perfil.name) || u.email).slice(0, 100) };
}
function rrhhSesion_(idToken, reponer) {
  var x = rrhhUsuario_(idToken);
  if (!x.perfil) return { ok: false, error: "Tu cuenta no tiene perfil en el Panel. Pide al administrador que te dé de alta en Usuarios." };
  if (x.perfil.active !== true) return { ok: false, error: "Tu usuario está inactivo en el Panel." };
  if (!x.rol) {
    try { ctrlEspejo_(RRHH_PROYECTO, x.u.localId, x.correo, x.nombre, "", ""); } catch (e) {}
    return { ok: false, error: "Tu usuario no tiene acceso a RRHH. Pide al administrador que te lo dé en Panel → Usuarios (columna RRHH)." };
  }
  var llave = ctrlLlave_(x.u.localId).llave;
  ctrlEspejo_(RRHH_PROYECTO, x.u.localId, x.correo, x.nombre, x.rol, llave, reponer);
  try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "rrhh_entrada", nombre: x.correo, detalle: x.nombre + " entró a RRHH (" + x.rol + ")", porUid: x.u.localId, porNombre: x.nombre }); } catch (e) {}
  return { ok: true, correo: x.correo, nombre: x.nombre, rol: x.rol, llave: llave };
}
function rrhhSync_(uid) {
  var perfil = fsGet_("users/" + uid);
  if (!perfil || !perfil.email) return;
  var rol = rrhhRolDe_(perfil), correo = String(perfil.email).toLowerCase();
  try { ctrlEspejo_(RRHH_PROYECTO, uid, correo, String(perfil.name || correo).slice(0, 100), rol, rol ? ctrlLlave_(uid).llave : ""); } catch (e) {}
}
function rrhhLimpio_(s, n) { return String(s || "").replace(/[\\\/:*?"<>|#\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, n || 120) || "Sin nombre"; }
function rrhhCarpeta_(padre, nombre) { var it = padre.getFoldersByName(nombre); return it.hasNext() ? it.next() : padre.createFolder(nombre); }
function rrhhDentro_(archivo) {
  var vistos = 0, pend = [];
  var it = archivo.getParents(); while (it.hasNext()) pend.push(it.next());
  while (pend.length && vistos < 6) {
    var siguientes = [];
    for (var i = 0; i < pend.length; i++) { if (pend[i].getName() === RRHH_RAIZ) return true; var p = pend[i].getParents(); while (p.hasNext()) siguientes.push(p.next()); }
    pend = siguientes; vistos++;
  }
  return false;
}
/** Acciones de RRHH: rrhh_sesion (cualquiera con permiso) y rrhh_subir / rrhh_borrar / rrhh_correo (solo admin de RRHH) */
function rrhhHandle_(d) {
  if (d.action === "rrhh_sesion") return rrhhSesion_(d.idToken, d.reponer === true);
  var x = rrhhUsuario_(d.idToken);
  if (x.rol !== "admin") return { ok: false, error: "Solo un administrador de RRHH puede hacer esto." };
  if (d.action === "rrhh_subir") {
    if (!d.datos) return { ok: false, error: "Falta el archivo." };
    var raizIt = DriveApp.getFoldersByName(RRHH_RAIZ), raiz = raizIt.hasNext() ? raizIt.next() : DriveApp.createFolder(RRHH_RAIZ);
    var carpeta = rrhhCarpeta_(rrhhCarpeta_(raiz, rrhhLimpio_(d.empresa, 80)), rrhhLimpio_(d.persona, 120));
    var blob = Utilities.newBlob(Utilities.base64Decode(d.datos), String(d.mime || "application/octet-stream"), rrhhLimpio_(d.nombre, 150));
    var f = carpeta.createFile(blob);
    try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "rrhh_documento", nombre: x.correo, detalle: x.nombre + " subió un documento de personal en RRHH", porUid: x.u.localId, porNombre: x.nombre }); } catch (e) {}
    return { ok: true, id: f.getId(), url: f.getUrl(), nombre: f.getName(), tam: f.getSize(), carpeta: carpeta.getUrl() };
  }
  if (d.action === "rrhh_borrar") {
    var a; try { a = DriveApp.getFileById(String(d.id || "")); } catch (e) { return { ok: true, noEstaba: true }; }
    if (!rrhhDentro_(a)) return { ok: false, error: "Ese archivo no es de RRHH." };
    a.setTrashed(true);
    return { ok: true };
  }
  if (d.action === "rrhh_correo") {
    var para = String(d.para || "").trim();
    if (!/^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$/.test(para)) return { ok: false, error: "Correo no válido." };
    var adj = (d.adjuntos || []).slice(0, 3).map(function (j) { return Utilities.newBlob(Utilities.base64Decode(j.datos), j.mime || "application/pdf", rrhhLimpio_(j.nombre, 150)); });
    GmailApp.sendEmail(para, String(d.asunto || "CONTAX - Recursos Humanos").slice(0, 200), String(d.texto || ""),
      { name: "CONTAX - Recursos Humanos", replyTo: EMPRESA.correo, htmlBody: String(d.html || ""), attachments: adj });
    try { fsCreate_("bdlog", { fechaISO: new Date().toISOString(), accion: "rrhh_correo", nombre: x.correo, detalle: x.nombre + " envió por correo «" + String(d.asunto || "").slice(0, 100) + "» desde RRHH", porUid: x.u.localId, porNombre: x.nombre }); } catch (e) {}
    return { ok: true, restantes: MailApp.getRemainingDailyQuota() };
  }
  return { ok: false, error: "accion_desconocida" };
}
/** Prueba (a mano desde el editor): confirma que este script puede administrar las cuentas de RRHH */
function probarAccesoRRHH() {
  var r = ctrlItk_(RRHH_PROYECTO, "accounts:lookup", { email: ["info@contaxbolivia.com"] });
  Logger.log("rrhh-nummeros: acceso correcto (" + ((r.users || []).length) + " cuenta con ese correo)");
}

/**********************************************************************
 * WIDGET DEL IPHONE (puente 88) — solo cantidades y totales en Bs, sin nombres ni NIT.
 * wgMantener_ (lo llama tgRevisar) recalcula cada 10 min y deja el resultado en la propiedad WG_RES;
 * doGet ?widget=1 solo lo devuelve: abrir el enlace muchas veces no gasta lecturas de Firebase.
 * Recepciones: lectura completa cada 6 h y, entre medio, solo lo cambiado (_upd). Facturas de Yango: cada 4 h.
 **********************************************************************/
var WG = { cadaMin: 10, completoH: 6, facturasH: 4 };
function wgSalida_() {
  var t = PropertiesService.getScriptProperties().getProperty("WG_RES");
  return t ? JSON.parse(t) : { ok: false, error: "sin_datos" };
}
function wgMesBO_(iso) { var t = Date.parse(iso || ""); return isNaN(t) ? "" : new Date(t - 4 * 3600e3).toISOString().slice(0, 7); }
function wgDiaBO_(iso) { var t = Date.parse(iso || ""); return isNaN(t) ? "" : new Date(t - 4 * 3600e3).toISOString().slice(0, 10); }
function wgMantener_() {
  var p = PropertiesService.getScriptProperties(), ahora = Date.now();
  if (ahora - Number(p.getProperty("WG_AT") || 0) < WG.cadaMin * 60e3) return;
  p.setProperty("WG_AT", String(ahora));   // antes de calcular: si falla, espera otros 10 min
  p.setProperty("WG_RES", JSON.stringify(wgCalcular_(ahora)));
}
function wgProbar() { console.log(JSON.stringify(wgCalcular_(Date.now()), null, 1)); }
// Lee documentos con solo los campos necesarios; donde = filtros de fsFiltros_ o null (toda la colección)
function wgLeer_(base, coll, campos, donde) {
  var q = { from: [{ collectionId: coll }], select: { fields: campos.map(function (f) { return { fieldPath: f }; }) } };
  if (donde) q.where = fsFiltros_(donde);
  return (fsReq_(base + ":runQuery", "post", { structuredQuery: q }) || []).filter(function (x) { return x.document; })
    .map(function (x) { var o = fsDec_(x.document.fields || {}); o._id = x.document.name.split("/").pop(); return o; });
}
// Igual que djEstado + djHecho del Panel («externo» = lo declaró el cliente: cuenta como hecha)
function wgDjHecho_(r) {
  if (["pendiente", "rcv", "falta_declarar", "terminado", "externo"].indexOf(r.dj_estado) >= 0) return r.dj_estado === "terminado" || r.dj_estado === "externo";
  return !!(r.dj_fechaDeclaracion || r.dj_declaradoPor);
}
function wgRecepciones_(ahora, desde) {
  var campos = ["tipo", "servicio", "servicioNombre", "detalleServicio", "periodoTipo", "periodoMes", "periodoAnio", "mesRecepcion", "fechaISO", "nit", "clienteNombre",
    "clienteCelular", "eliminado", "pasarela.estado", "importe", "tipoPago", "dj_estado", "dj_fechaDeclaracion", "dj_declaradoPor"];
  var c = pasCache_("wg_rec"), nuevo = !c || c.desde !== desde || ahora - c.full > WG.completoH * 3600e3;
  if (nuevo) c = { desde: desde, full: ahora, r: {} };
  var l = wgLeer_(fsBase_(), "recepciones", campos, nuevo ? [["fechaISO", "GREATER_THAN_OR_EQUAL", desde]] : [["_upd", "GREATER_THAN", c.sync - 600000]]);
  l.forEach(function (r) {
    delete c.r[r._id];
    var e = r.pasarela && r.pasarela.estado;
    if (r.eliminado || e === "revision" || e === "rechazado" || String(r.fechaISO || "") < desde) return;   // igual que recValida
    var cat = bajaCat_(r), x = { f: r.fechaISO, c: cat, p: bajaPer_(r), v: r.tipoPago === "DEUDOR" ? 0 : Number(r.importe) || 0, h: cat === "declaracion" && wgDjHecho_(r) ? 1 : 0 };
    if (cat === "facturacion" && r.tipoPago !== "DEUDOR") { x.n = bajaNit_(r.nit); x.t = String(r.clienteCelular || "").replace(/\D/g, "").slice(-8); x.m = String(r.clienteNombre || ""); }
    c.r[r._id] = x;
  });
  c.sync = ahora;
  pasCachePut_("wg_rec", c, 21600);
  return Object.keys(c.r).map(function (k) { return c.r[k]; });
}
function wgCalcular_(ahora) {
  var hoy = new Date(ahora - 4 * 3600e3).toISOString().slice(0, 10), mes = hoy.slice(0, 7), per = bajaPerMenos_(mes, 1);
  var desde = new Date(Date.parse(per + "-01T04:00:00Z") - 15 * 86400e3).toISOString();   // incluye a quienes pagaron por adelantado
  var recs = wgRecepciones_(ahora, desde);
  var suma = function (l) { return { n: l.length, bs: Math.round(l.reduce(function (s, x) { return s + x.v; }, 0) * 100) / 100 }; };
  var delDia = recs.filter(function (x) { return wgDiaBO_(x.f) === hoy; }), delMes = recs.filter(function (x) { return wgMesBO_(x.f) === mes; });
  var decl = recs.filter(function (x) { return x.c === "declaracion" && x.p === per; }), fact = recs.filter(function (x) { return x.c === "facturacion" && x.p === mes; });
  var cat = function (k) { return function (x) { return x.c === k; }; };
  var egs = wgLeer_(fsBase_(), "egresos", ["importe"], [["fechaISO", "GREATER_THAN_OR_EQUAL", new Date(Date.parse(hoy + "T04:00:00Z")).toISOString()],
    ["fechaISO", "LESS_THAN", new Date(Date.parse(hoy + "T04:00:00Z") + 86400e3).toISOString()]]).map(function (e) { return { v: Number(e.importe) || 0 }; });
  var hechas = decl.filter(function (x) { return x.h; }).length, otros = delMes.filter(function (x) { return x.c !== "declaracion" && x.c !== "facturacion"; });
  var facturas = null;
  try { facturas = wgFacturas_(ahora, mes, fact); } catch (e) { console.warn("Widget, facturas: " + e); }
  return { ok: true, at: new Date(ahora).toISOString(), dia: hoy, mes: mes, periodo: per,
    hoy: { recepciones: suma(delDia), egresos: suma(egs) },
    declaraciones: suma(decl), facturacion: suma(fact),
    general: { total: suma(delMes), declaraciones: suma(delMes.filter(cat("declaracion"))), facturacion: suma(delMes.filter(cat("facturacion"))), otros: suma(otros) },
    trabajo: { declaraciones: { hechas: hechas, pendientes: decl.length - hechas }, facturas: facturas } };
}
// Facturas de Yango de los suscriptores de facturación del mes, con la regla de Panel → Facturas pendientes (yfCargar):
// pendientes = semanas por pagar o pagadas «con retención», sin factura vigente y no desistidas; emitidas = las de CONTAX en el mes.
function wgFacturas_(ahora, mes, subs) {
  var c = pasCache_("wg_fac");
  if (!c || c.mes !== mes || c.subs !== subs.length || ahora - c.at > WG.facturasH * 3600e3) {
    if (c && c.mes === mes && ahora - c.at < 3600e3) return c.v;   // si solo cambió la cantidad de suscriptores, como mucho 1 vez por hora
    c = { mes: mes, subs: subs.length, at: ahora, v: wgFacturasLeer_(mes, subs) };
    pasCachePut_("wg_fac", c, 21600);
  }
  return c.v;
}
function wgFacturasLeer_(mes, subs) {
  var bdy = {}; try { bdy = ygMapaBDY_(); } catch (e) { console.warn("Widget, BDYango: " + e); }
  var pal = function (t) { return bajaNorm_(t).split(/[^A-Z]+/).filter(function (w) { return w.length >= 3; }); };
  var ids = {}, cels = {}, noms = [], ya = {};
  subs.forEach(function (s) {
    if (s.n) (bdy[s.n] || []).forEach(function (id) { ids[id] = 1; });
    if (s.t && s.t.length === 8) cels[s.t] = 1;
    if (s.m) noms.push(pal(s.m));
  });
  var esSub = function (id, nombre, cel) {
    id = String(id); if (ya[id]) return true;
    var c8 = String(cel || "").replace(/\D/g, "").slice(-8), p = pal(nombre);
    var si = !!ids[id] || (c8.length === 8 && !!cels[c8]) || (p.length >= 2 && noms.some(function (n) { return p.every(function (w) { return n.indexOf(w) >= 0; }); }));
    if (si) ya[id] = 1; return si;
  };
  var B = ygBase_(), facDe = {}, emi = {}, vistas = {}, pend = 0, emitidas = 0;
  var sem = wgLeer_(B, "semanas", ["id", "nombre", "celular", "semana", "importe"], [["estado", "IN", ["pendiente", "en_planilla"]]]);
  var fac = wgLeer_(B, "facturas", ["id", "nombre", "semanas", "estado", "origen", "subido"], null);
  var hist = wgLeer_(B, "historialPagos", ["filas", "origen"], null);
  wgLeer_(B, "emisionContax", ["id", "semana", "desistida"], null).forEach(function (x) { if (x.desistida) emi[x.id + "|" + x.semana] = 1; });
  fac.forEach(function (f) {
    if (f.estado === "anulada") return;
    (f.semanas || []).forEach(function (sm) { var k = f.id + "|" + sm, a = facDe[k]; if (!a || String(f.subido || "") > String(a.subido || "")) facDe[k] = f; });
  });
  var fila = function (id, nombre, cel, semana, importe) {
    var k = id + "|" + semana; if (vistas[k] || !(Number(importe) > 0)) return; vistas[k] = 1;
    var f = facDe[k], tiene = f && (f.origen === "contax" || f.estado === "aprobada" || f.estado === "recibida");
    if (!tiene && !emi[k] && esSub(id, nombre, cel)) pend++;
  };
  sem.forEach(function (x) { fila(x.id, x.nombre, x.celular, x.semana, x.importe); });
  hist.forEach(function (x) {
    var l = []; try { l = JSON.parse(x.filas || "[]"); } catch (e) {}
    l.forEach(function (h) {
      var n = typeof h[6] === "object" && h[6] ? String(h[6].numero || "") : String(h[6] == null ? "" : h[6]).trim();
      if (x.origen === "hojaControl" || !n || /RETEN|FALTA/i.test(n)) fila(h[2], h[3], "", h[0], h[4]);
    });
  });
  fac.forEach(function (f) { if (f.origen === "contax" && f.estado !== "anulada" && wgMesBO_(f.subido) === mes && esSub(f.id, f.nombre, "")) emitidas++; });
  return { emitidas: emitidas, pendientes: pend };
}
