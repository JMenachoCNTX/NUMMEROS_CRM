// ============================================================
//  PRESUPUESTO (Panel → Finanzas → Presupuesto) · v201
//  Colección «presupuesto» de crm-contax. Un documento por cosa anotada:
//    tipo: fijo | variable | deuda | credito | deseo
//    pagos: { clave: { monto, fecha, por } }   clave = "AAAA-MM" en fijo y credito; "p<milisegundos>" en deuda y deseo
//  y un documento «mes_AAAA-MM» por mes con { tipo: "mes", disponible }.
//  Marcar «pagado» aquí NO crea un egreso: los egresos siguen entrando por el bot o por la pestaña Egresos.
//  Las funciones de cálculo (arriba) no usan la pantalla ni Firebase.
// ============================================================
export const TIPOS = {
  fijo:     { tab: "Costos fijos", uno: "costo fijo", lead: "Lo que se paga todos los meses por el mismo monto: alquiler, internet, sueldos…" },
  variable: { tab: "Costos variables", uno: "costo variable", lead: "Lo que cambia cada mes: luz, taxis, material. Pones cuánto calculas gastar y el gasto real se toma de Egresos, según su cuenta contable." },
  deuda:    { tab: "Cuentas por pagar", uno: "cuenta por pagar", lead: "Deudas y pagos de una sola vez. Puedes pagarlas en partes." },
  credito:  { tab: "Créditos", uno: "crédito", lead: "Préstamos o compras a cuotas: cada mes aparece su cuota hasta terminar." },
  deseo:    { tab: "Por comprar", uno: "compra", lead: "Lo que hace falta comprar. Elige en qué mes se compra o déjalo sin programar." }
};
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const PRIO = { 1: "Alta", 2: "Media", 3: "Baja" };
const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
const dos = n => String(n).padStart(2, "0");
export function mesDe(d) { return d.getFullYear() + "-" + dos(d.getMonth() + 1); }
export function mesMas(m, n) { const [a, b] = m.split("-").map(Number); return mesDe(new Date(a, b - 1 + n, 1)); }
export function mesTxt(m) { const [a, b] = String(m).split("-"); return (MESES[Number(b) - 1] || b) + " " + a; }
function fechaTxt(iso) { const p = String(iso || "").split("-"); return p.length === 3 ? p[2] + "/" + p[1] + "/" + p[0] : ""; }
function diaEnMes(m, dia) { if (!dia) return ""; const [a, b] = m.split("-").map(Number); return m + "-" + dos(Math.min(dia, new Date(a, b, 0).getDate())); }
export function pagado(it) { return r2(Object.values(it.pagos || {}).reduce((s, p) => s + (Number(p.monto) || 0), 0)); }
export function totalDe(it) { return it.tipo === "deseo" ? r2((Number(it.cantidad) || 0) * (Number(it.monto) || 0)) : r2(it.monto); }
export function saldoDe(it) { return Math.max(0, r2(totalDe(it) - pagado(it))); }
export function cuotasFaltan(it) { return Math.max(0, (Number(it.cuotas) || 0) - Object.keys(it.pagos || {}).length); }

// Filas de una cosa mensual (fijo o crédito) desde que empieza hasta el mes «tope»
function filasMensuales(it, tope) {
  const out = []; let libres = it.tipo === "credito" ? cuotasFaltan(it) : Infinity;
  for (let m = it.desde, i = 0; m && m <= tope && i < 600; m = mesMas(m, 1), i++) {
    const p = (it.pagos || {})[m];
    if (!p && it.hasta && m > it.hasta) continue;
    if (!p) { if (libres <= 0) continue; libres--; }
    out.push({ it, mes: m, pagado: p ? r2(p.monto) : 0, pendiente: p ? 0 : r2(it.monto), vence: diaEnMes(m, it.dia), clave: p ? m : "" });
  }
  return out;
}
// Todo lo que toca en un mes. gastos = { "CUENTA": importe } de Egresos de ese mes.
// En el mes en curso se suman los atrasados (lo de meses pasados que no se pagó).
export function filasDelMes(items, mes, hoyMes, gastos) {
  const out = [];
  items.forEach(it => {
    if (it.tipo === "fijo" || it.tipo === "credito") {
      filasMensuales(it, mes).forEach(f => {
        if (f.mes === mes) out.push(f);
        else if (mes === hoyMes && f.pendiente) out.push(Object.assign(f, { atrasado: true }));
      });
    } else if (it.tipo === "variable") {
      if (mes < it.desde || (it.hasta && mes > it.hasta)) return;
      const real = r2((gastos || {})[it.cuenta]);
      out.push({ it, mes, pagado: real, pendiente: mes < hoyMes ? 0 : Math.max(0, r2(it.monto - real)), vence: "" });
    } else if (it.tipo === "deuda" || it.tipo === "deseo") {
      const enMes = r2(Object.values(it.pagos || {}).filter(p => String(p.fecha || "").slice(0, 7) === mes).reduce((s, p) => s + (Number(p.monto) || 0), 0));
      const saldo = saldoDe(it), atrasado = !!it.mes && it.mes < hoyMes;
      const toca = saldo > 0 && (it.mes === mes || (atrasado && mes === hoyMes));
      if (toca || enMes) out.push({ it, mes: it.mes || mes, pagado: enMes, pendiente: toca ? saldo : 0, vence: it.vence || "", atrasado: toca && atrasado });
    }
  });
  const orden = { fijo: 0, variable: 1, credito: 2, deuda: 3, deseo: 4 };
  return out.sort((a, b) => orden[a.it.tipo] - orden[b.it.tipo] || (a.it.prioridad || 2) - (b.it.prioridad || 2) || (a.vence || "9").localeCompare(b.vence || "9") || String(a.it.nombre).localeCompare(b.it.nombre));
}
export function sumas(filas) {
  const s = { fijo: 0, variable: 0, credito: 0, deuda: 0, deseo: 0, pagado: 0, pendiente: 0 };
  filas.forEach(f => { s[f.it.tipo] += f.pagado + f.pendiente; s.pagado += f.pagado; s.pendiente += f.pendiente; });
  Object.keys(s).forEach(k => s[k] = r2(s[k])); s.total = r2(s.pagado + s.pendiente);
  return s;
}
export function sinProgramar(items) { return items.filter(x => (x.tipo === "deuda" || x.tipo === "deseo") && !x.mes && saldoDe(x) > 0); }
// Suma los egresos por cuenta contable, usando la fecha del gasto (dd/mm/aaaa) y, si no hay, la de registro
export function gastosPorCuenta(egresos, mes) {
  const g = {};
  egresos.forEach(e => {
    const m = String(e.fecha || "").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    const k = m ? m[3] + "-" + dos(m[2]) : (e.fechaISO ? mesDe(new Date(e.fechaISO)) : "");
    if (k === mes) g[e.cuentaContable || ""] = r2((g[e.cuentaContable || ""] || 0) + (Number(e.importe) || 0));
  });
  return g;
}

// ---------- Pantalla ----------
let C = null;                              // lo que presta app.js: db, funciones de Firestore, escape, money, quién
let ITEMS = [], DISP = {}, CUENTAS = [], GASTOS = {};
const UI = { tab: "mes", mes: "", verPagados: false };
const COL = "presupuesto";
const hoyMes = () => mesDe(new Date());
const hoyDia = () => { const d = new Date(); return mesDe(d) + "-" + dos(d.getDate()); };
const e_ = s => C.escape(s), bs = n => C.money(n);

export async function render(ctx) {
  C = ctx; if (!UI.mes) UI.mes = hoyMes();
  C.root.innerHTML = `<h1>Presupuesto</h1><p class="lead"><span class="cx-spin"></span> Cargando…</p>`;
  GASTOS = {};
  try { await cargar(); await cargarGastos(UI.mes); }
  catch (e) {
    C.root.innerHTML = `<h1>Presupuesto</h1><p class="msg err">${/permission/i.test(e.code || e.message) ? "Tu usuario no tiene permiso para ver el presupuesto, o falta publicar su regla en Firebase." : "No se pudo cargar: " + e_(e.code || e.message)}</p>`;
    return;
  }
  pintar();
}
async function cargar() {
  const [snap, cuentas] = await Promise.all([C.fs.getDocs(C.fs.collection(C.db, COL)), C.cuentas()]);
  CUENTAS = cuentas; ITEMS = []; DISP = {};
  snap.docs.forEach(d => { const x = Object.assign({}, d.data(), { id: d.id }); if (x.tipo === "mes") DISP[d.id.slice(4)] = x.disponible; else if (TIPOS[x.tipo]) ITEMS.push(x); });
}
// Solo se leen los egresos del mes que se mira (hasta 15 días después, por los que se registran tarde)
async function cargarGastos(mes) {
  if (GASTOS[mes] || mes > hoyMes()) return;
  const [a, b] = mes.split("-").map(Number), F = C.fs;
  const s = await F.getDocs(F.query(F.collection(C.db, "egresos"), F.where("fechaISO", ">=", new Date(a, b - 1, 1).toISOString()), F.where("fechaISO", "<", new Date(a, b, 16).toISOString())));
  GASTOS[mes] = gastosPorCuenta(s.docs.map(d => d.data()), mes);
}
async function guardar(fn, msg) {
  try { await fn(); await cargar(); pintar(); return true; }
  catch (e) { const t = "No se pudo guardar: " + (e.code || e.message); if (msg) { msg.className = "msg err"; msg.textContent = t; } else alert(t); return false; }
}
const ref = id => C.fs.doc(C.db, COL, id);

const CSS = `<style>
  .pr-tb td.r,.pr-tb th.r{text-align:right}.pr-tb td.r{white-space:nowrap;font-variant-numeric:tabular-nums}
  .pr-tb tr.gr td{background:var(--panel2);font-weight:700}
  .pr-tb tr.ok td{color:var(--muted)}
  .pr-tb select{padding:6px 28px 6px 9px;background-color:var(--panel);border:1px solid var(--line);border-radius:8px;color:var(--txt);font-size:12.5px;max-width:230px}
  .pr-wrap{overflow-x:auto;margin-bottom:20px}.pr-wrap .mini{white-space:nowrap}
  .pr-top{display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end;margin-bottom:14px}.pr-top .field{margin:0;min-width:190px}
  .pr-top select,.pr-win select{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236B8F86' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")!important;background-repeat:no-repeat!important;background-position:right 12px center!important}
</style>`;
function mesesOpc(sel, vacio, atras) {
  const h = hoyMes(), l = []; for (let i = -(atras || 0); i <= 12; i++) l.push(mesMas(h, i));
  if (sel && !l.includes(sel)) l.push(sel); l.sort();
  return (vacio ? `<option value="">${vacio}</option>` : "") + l.map(m => `<option value="${m}" ${m === sel ? "selected" : ""}>${mesTxt(m)}${m === h ? " (este mes)" : m === mesMas(h, 1) ? " (el siguiente)" : ""}</option>`).join("");
}
function pintar() {
  const tabs = [["mes", "Plan del mes"]].concat(Object.keys(TIPOS).map(k => [k, TIPOS[k].tab]));
  C.root.innerHTML = `${CSS}<h1>Presupuesto</h1>
    <div class="subtabs">${tabs.map(([k, l]) => `<button class="subtab ${UI.tab === k ? "on" : ""}" data-prtab="${k}">${l}</button>`).join("")}</div>
    ${UI.tab === "mes" ? htmlMes() : htmlLista(UI.tab)}`;
  const q = (s, f) => C.root.querySelectorAll(s).forEach(f), de = id => ITEMS.find(x => x.id === id);
  q("[data-prtab]", b => b.onclick = () => { UI.tab = b.dataset.prtab; pintar(); });
  q("[data-prnuevo]", b => b.onclick = () => formulario(b.dataset.prnuevo));
  q("[data-pred]", b => b.onclick = () => formulario(null, de(b.dataset.pred)));
  q("[data-prpagar]", b => b.onclick = () => pagar(de(b.dataset.prpagar), b.dataset.mes));
  q("[data-prpagos]", b => b.onclick = () => verPagos(de(b.dataset.prpagos)));
  q("[data-prmes]", s => s.onchange = () => { s.disabled = true; guardar(() => C.fs.updateDoc(ref(s.dataset.prmes), { mes: s.value, actualizadoPor: C.quien(), updatedAt: C.fs.serverTimestamp() })); });
  q("#pr_mes", s => s.onchange = async () => { UI.mes = s.value; s.disabled = true; try { await cargarGastos(UI.mes); } catch (e) { alert("No se pudieron leer los egresos de ese mes: " + (e.code || e.message)); } pintar(); });
  q("#pr_disp", i => i.onchange = () => {
    const v = i.value === "" ? null : r2(i.value); if (v !== null && v < 0) { alert("Pon un monto válido."); return pintar(); }
    guardar(() => C.fs.setDoc(ref("mes_" + UI.mes), { tipo: "mes", disponible: v, actualizadoPor: C.quien(), updatedAt: C.fs.serverTimestamp() }));
  });
  q("#pr_verpag", c => c.onchange = () => { UI.verPagados = c.checked; pintar(); });
}
const kpi = (n, l, color) => `<div class="kpi"><div class="n" style="font-size:21px;${color ? `color:var(--${color})` : ""}">${bs(n)}</div><div class="l">${l}</div></div>`;
const nombreHTML = it => `<b>${e_(it.nombre)}</b>${it.tipo === "deseo" ? ` <span class="note">${e_(it.cantidad)} × ${bs(it.monto)}</span>` : ""}${it.nota ? `<div class="note">${e_(it.nota)}</div>` : ""}`;
const selMes = it => `<select data-prmes="${e_(it.id)}" aria-label="Mes en que se paga">${mesesOpc(it.mes, "Sin programar")}</select>`;
const btnEditar = it => `<button class="mini" data-pred="${e_(it.id)}">Editar</button>`;

function htmlMes() {
  const h = hoyMes(), filas = filasDelMes(ITEMS, UI.mes, h, GASTOS[UI.mes]), s = sumas(filas);
  const disp = DISP[UI.mes], hay = disp !== undefined && disp !== null, queda = hay ? r2(disp - s.total) : 0, hoy = hoyDia();
  const sig = sumas(filasDelMes(ITEMS, mesMas(UI.mes, 1), h, {})).total, sueltos = sinProgramar(ITEMS);
  const estado = f => {
    if (f.it.tipo === "variable") return f.pagado > r2(f.it.monto) ? `<span class="badge danger">Se pasó ${bs(f.pagado - f.it.monto)}</span>` : `<span class="badge mut">Calculado ${bs(f.it.monto)}</span>`;
    if (!f.pendiente) return `<span class="badge ok">Pagado</span>`;
    if (f.atrasado) return `<span class="badge danger">Atrasado · ${mesTxt(f.mes)}</span>`;
    if (f.vence && f.vence < hoy) return `<span class="badge danger">Venció el ${fechaTxt(f.vence)}</span>`;
    return `<span class="badge warn">Pendiente</span>`;
  };
  let grupo = "";
  const cuerpo = filas.map(f => {
    const cab = f.it.tipo !== grupo ? `<tr class="gr"><td colspan="3">${TIPOS[f.it.tipo].tab}</td><td class="r">${bs(s[f.it.tipo])}</td><td colspan="3"></td></tr>` : ""; grupo = f.it.tipo;
    const suelto = f.it.tipo === "deuda" || f.it.tipo === "deseo";
    return cab + `<tr class="${f.pendiente || f.it.tipo === "variable" ? "" : "ok"}"><td>${nombreHTML(f.it)}</td><td>${fechaTxt(f.vence) || "—"}</td><td>${estado(f)}</td>
      <td class="r">${bs(f.pagado + f.pendiente)}</td><td class="r">${f.pagado ? bs(f.pagado) : "—"}</td><td class="r">${f.pendiente ? `<b>${bs(f.pendiente)}</b>` : "—"}</td>
      <td class="r">${suelto && f.pendiente ? selMes(f.it) + " " : ""}${f.it.tipo === "variable" ? btnEditar(f.it) : f.pendiente ? `<button class="mini" data-prpagar="${e_(f.it.id)}" data-mes="${f.mes}">Pagar</button>` : `<button class="mini" data-prpagos="${e_(f.it.id)}">Ver pagos</button>`}</td></tr>`;
  }).join("");
  return `<div class="pr-top">
      <div class="field"><label>Mes</label><select id="pr_mes">${mesesOpc(UI.mes, "", 12)}</select></div>
      <div class="field"><label>Dinero disponible para este mes (Bs)</label><input id="pr_disp" type="number" min="0" step="0.01" placeholder="Ej. 8000" value="${hay ? e_(disp) : ""}"></div>
    </div>
    <div class="kpis">${kpi(s.total, "Total del mes")}${kpi(s.pagado, "Ya pagado", "ok")}${kpi(s.pendiente, "Falta pagar", "warn")}${hay ? kpi(Math.abs(queda), queda < 0 ? "No alcanza: te falta" : "Te sobra", queda < 0 ? "danger" : "ok") : ""}</div>
    <div class="kpis">${kpi(s.fijo, "Costos fijos")}${kpi(s.variable, "Costos variables")}${kpi(r2(s.deuda + s.credito), "Deudas y créditos")}${kpi(s.deseo, "Compras")}</div>
    <div class="pr-wrap"><table class="pr-tb" data-tbl-no><thead><tr><th>Qué</th><th>Vence</th><th>Estado</th><th class="r">Monto</th><th class="r">Pagado</th><th class="r">Falta</th><th></th></tr></thead>
      <tbody>${cuerpo || `<tr><td colspan="7" class="note">No hay nada anotado para ${mesTxt(UI.mes)}. Empieza por la pestaña «Costos fijos».</td></tr>`}</tbody></table></div>
    <p class="note" style="margin:-8px 0 20px">Para el mes siguiente (${mesTxt(mesMas(UI.mes, 1))}) van ${bs(sig)}. «Pagar» solo lo marca aquí; el gasto se registra como siempre en Egresos o con el bot.</p>
    ${sueltos.length ? `<h3 style="margin:0 0 8px">Sin programar</h3><div class="pr-wrap"><table class="pr-tb" data-tbl-no><thead><tr><th>Qué</th><th>Tipo</th><th class="r">Monto</th><th class="r">¿Qué mes se paga?</th></tr></thead>
      <tbody>${sueltos.sort((a, b) => (a.prioridad || 2) - (b.prioridad || 2)).map(it => `<tr><td>${nombreHTML(it)}</td><td>${TIPOS[it.tipo].tab}</td><td class="r">${bs(saldoDe(it))}</td><td class="r">${selMes(it)}</td></tr>`).join("")}</tbody></table></div>` : ""}`;
}
function htmlLista(t) {
  const h = hoyMes(), T = TIPOS[t], suelto = t === "deuda" || t === "deseo";
  const todos = ITEMS.filter(x => x.tipo === t).sort((a, b) => (a.prioridad || 2) - (b.prioridad || 2) || String(a.vence || a.mes || dos(a.dia || 99)).localeCompare(String(b.vence || b.mes || dos(b.dia || 99))) || String(a.nombre).localeCompare(b.nombre));
  const cerrado = it => suelto ? saldoDe(it) <= 0 : t === "credito" ? cuotasFaltan(it) <= 0 : !!it.hasta && it.hasta < h;
  const abiertos = todos.filter(x => !cerrado(x)), nCerr = todos.length - abiertos.length, ver = UI.verPagados ? todos : abiertos;
  const activos = abiertos.filter(x => !x.desde || x.desde <= h), suma = (l, f) => r2(l.reduce((s, x) => s + f(x), 0));
  let k = "", th = "", td;
  if (t === "fijo") {
    k = kpi(suma(activos, x => r2(x.monto)), "Costo fijo por mes");
    th = `<th>Día de pago</th><th>Desde</th><th>Hasta</th><th class="r">Monto por mes</th>`;
    td = it => `<td>${it.dia ? "Día " + e_(it.dia) : "—"}</td><td>${mesTxt(it.desde)}</td><td>${it.hasta ? mesTxt(it.hasta) : "Sin fin"}</td><td class="r"><b>${bs(it.monto)}</b></td>`;
  } else if (t === "variable") {
    const g = GASTOS[h] || {};
    k = kpi(suma(activos, x => r2(x.monto)), "Calculado por mes") + (GASTOS[h] ? kpi(suma(activos, x => g[x.cuenta] || 0), "Gastado este mes") : "");
    th = `<th>Desde</th><th>Hasta</th><th class="r">Calculado por mes</th>`;
    td = it => `<td>${mesTxt(it.desde)}</td><td>${it.hasta ? mesTxt(it.hasta) : "Sin fin"}</td><td class="r"><b>${bs(it.monto)}</b></td>`;
  } else if (t === "credito") {
    k = kpi(suma(activos, x => r2(x.monto)), "Cuotas por mes") + kpi(suma(abiertos, x => cuotasFaltan(x) * x.monto), "Total que se debe", "danger");
    th = `<th>Día de pago</th><th>Primera cuota</th><th class="r">Cuotas que faltan</th><th class="r">Cuota</th><th class="r">Falta pagar</th>`;
    td = it => `<td>${it.dia ? "Día " + e_(it.dia) : "—"}</td><td>${mesTxt(it.desde)}</td><td class="r">${cuotasFaltan(it)}</td><td class="r">${bs(it.monto)}</td><td class="r"><b>${bs(cuotasFaltan(it) * it.monto)}</b></td>`;
  } else {
    k = kpi(suma(abiertos, saldoDe), t === "deuda" ? "Total que se debe" : "Total por comprar", t === "deuda" ? "danger" : "") + kpi(suma(abiertos.filter(x => x.mes && x.mes <= h), saldoDe), "Para este mes") + kpi(suma(abiertos.filter(x => !x.mes), saldoDe), "Sin programar");
    th = `<th>${t === "deuda" ? "Vence" : "Prioridad"}</th><th class="r">Total</th><th class="r">Pagado</th><th class="r">Falta</th><th>Mes de pago</th>`;
    td = it => `<td>${t === "deuda" ? fechaTxt(it.vence) || "—" : PRIO[it.prioridad] || "Media"}</td><td class="r">${bs(totalDe(it))}</td><td class="r">${pagado(it) ? bs(pagado(it)) : "—"}</td><td class="r"><b>${bs(saldoDe(it))}</b></td><td>${cerrado(it) ? `<span class="badge ok">Pagado</span>` : selMes(it)}</td>`;
  }
  return `<p class="note" style="margin:0 0 12px;font-size:13px">${T.lead}</p>
    <div class="kpis">${k}</div>
    <div class="toolbar"><button class="btn" data-prnuevo="${t}">+ Agregar ${T.uno}</button>${nCerr ? `<label class="note" style="display:flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" id="pr_verpag" ${UI.verPagados ? "checked" : ""}> Ver también los ${suelto || t === "credito" ? "pagados" : "terminados"} (${nCerr})</label>` : ""}</div>
    <div class="pr-wrap"><table class="pr-tb" data-tbl-no><thead><tr><th>Qué</th>${th}<th></th></tr></thead>
    <tbody>${ver.map(it => `<tr class="${cerrado(it) ? "ok" : ""}"><td>${nombreHTML(it)}</td>${td(it)}<td class="r">${suelto && !cerrado(it) ? `<button class="mini" data-prpagar="${e_(it.id)}">Pagar</button> ` : ""}${Object.keys(it.pagos || {}).length ? `<button class="mini" data-prpagos="${e_(it.id)}">Ver pagos</button> ` : ""}${btnEditar(it)}</td></tr>`).join("") || `<tr><td colspan="8" class="note">Todavía no hay nada anotado aquí.</td></tr>`}</tbody></table></div>`;
}

// ---------- Ventanas ----------
function ventana(titulo, cuerpo, botones) {
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:110;display:flex;align-items:center;justify-content:center;padding:20px";
  bg.innerHTML = `<div class="pr-win" role="dialog" aria-modal="true" style="background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:22px;width:520px;max-width:96vw;max-height:94vh;overflow:auto">
    <h3 style="margin:0 0 14px">${titulo}</h3>${cuerpo}<p class="msg" id="pr_msg"></p>
    <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">${botones}</div></div>`;
  document.body.appendChild(bg);
  const $ = id => bg.querySelector("#" + id);
  $("pr_no").onclick = () => bg.remove();
  return { bg, $, msg: $("pr_msg"), mal: t => { $("pr_msg").className = "msg err"; $("pr_msg").textContent = t; } };
}
const campo = (l, h) => `<div class="field"><label>${l}</label>${h}</div>`;
const inp = (id, tipo, v, extra) => `<input id="${id}" type="${tipo}" value="${e_(v === undefined || v === null ? "" : v)}" ${extra || ""}>`;
const dinero = 'min="0" step="0.01" placeholder="0.00"';

function formulario(tipo, it) {
  const nuevo = !it; it = it || { tipo, desde: hoyMes(), prioridad: 2, cantidad: 1 }; const t = it.tipo;
  const cuentas = it.cuenta && !CUENTAS.includes(it.cuenta) ? CUENTAS.concat([it.cuenta]) : CUENTAS;
  const ej = { fijo: "Ej. Alquiler de la oficina", deuda: "Ej. Imprenta, saldo de volantes", credito: "Ej. Préstamo del banco", deseo: "Ej. Focos" }[t];
  const nombre = t === "variable" ? campo("Cuenta contable (la misma de Egresos)", `<select id="pr_cta">${cuentas.map(c => `<option ${c === it.cuenta ? "selected" : ""}>${e_(c)}</option>`).join("")}</select>`) : campo(t === "deseo" ? "Qué hay que comprar" : "Qué se paga", inp("pr_nom", "text", it.nombre, `maxlength="120" placeholder="${ej}"`));
  const dia = campo("Día de pago (opcional)", inp("pr_dia", "number", it.dia || "", 'min="1" max="31" placeholder="Ej. 5"'));
  const rango = `<div class="grid2">${campo("Desde", `<select id="pr_desde">${mesesOpc(it.desde, "", 12)}</select>`)}${campo("Hasta", `<select id="pr_hasta">${mesesOpc(it.hasta, "Sin fin", 12)}</select>`)}</div>`;
  const mes = campo("¿Qué mes se paga?", `<select id="pr_cuando">${mesesOpc(it.mes, "Sin programar")}</select>`);
  const partes = {
    fijo: () => `<div class="grid2">${campo("Monto por mes (Bs)", inp("pr_mon", "number", it.monto, dinero))}${dia}</div>${rango}`,
    variable: () => campo("Cuánto calculas gastar por mes (Bs)", inp("pr_mon", "number", it.monto, dinero)) + rango,
    deuda: () => `<div class="grid2">${campo("Monto total (Bs)", inp("pr_mon", "number", it.monto, dinero))}${campo("Fecha límite (opcional)", inp("pr_vence", "date", it.vence))}</div>${mes}`,
    credito: () => `<div class="grid2">${campo("Cuota por mes (Bs)", inp("pr_mon", "number", it.monto, dinero))}${campo(nuevo ? "Cuántas cuotas faltan" : "Total de cuotas (con las ya pagadas aquí)", inp("pr_cuo", "number", it.cuotas, 'min="1" step="1" placeholder="Ej. 12"'))}</div><div class="grid2">${dia}${campo("Primera cuota que falta", `<select id="pr_desde">${mesesOpc(it.desde, "", 12)}</select>`)}</div>`,
    deseo: () => `<div class="grid2">${campo("Cantidad", inp("pr_can", "number", it.cantidad, 'min="0" step="any"'))}${campo("Precio de cada uno (Bs)", inp("pr_mon", "number", it.monto, dinero))}</div><p class="note" id="pr_tot" style="margin:-4px 0 10px"></p><div class="grid2">${campo("Prioridad", `<select id="pr_pri">${[1, 2, 3].map(p => `<option value="${p}" ${p === (it.prioridad || 2) ? "selected" : ""}>${PRIO[p]}</option>`).join("")}</select>`)}${mes}</div>`
  };
  const v = ventana((nuevo ? "Agregar " : "Editar ") + TIPOS[t].uno, nombre + partes[t]() + campo("Nota (opcional)", inp("pr_nota", "text", it.nota, 'maxlength="300"')),
    `${nuevo ? "" : `<button class="btn sec" id="pr_del" style="margin-right:auto;color:var(--danger)">Eliminar</button>`}<button class="btn sec" id="pr_no">Cancelar</button><button class="btn" id="pr_ok">Guardar</button>`), $ = v.$;
  const val = id => $(id) ? $(id).value.trim() : "";
  if (t === "deseo") { const tot = () => { $("pr_tot").textContent = "Total: " + bs(val("pr_can") * val("pr_mon")); }; $("pr_can").oninput = $("pr_mon").oninput = tot; tot(); }
  if ($("pr_vence")) $("pr_vence").onchange = () => { const m = val("pr_vence").slice(0, 7); if (!m || val("pr_cuando")) return; if (![...$("pr_cuando").options].some(o => o.value === m)) $("pr_cuando").innerHTML = mesesOpc(m, "Sin programar"); $("pr_cuando").value = m; };
  if ($("pr_del")) $("pr_del").onclick = async () => {
    const n = Object.keys(it.pagos || {}).length;
    if (!confirm(`¿Eliminar «${it.nombre}»? No se puede deshacer.${n ? ` También se borran sus ${n} pago(s) marcados aquí.` : ""}${t === "fijo" || t === "variable" ? "\n\nSi solo dejaste de pagarlo, mejor pon hasta qué mes en «Hasta»." : ""}`)) return;
    $("pr_del").disabled = true;
    if (await guardar(() => C.fs.deleteDoc(ref(it.id)), v.msg)) v.bg.remove(); else $("pr_del").disabled = false;
  };
  $("pr_ok").onclick = async () => {
    const d = { tipo: t, nombre: t === "variable" ? val("pr_cta") : val("pr_nom"), monto: r2(val("pr_mon")), nota: val("pr_nota") };
    if (!d.nombre) return v.mal(t === "variable" ? "Elige la cuenta contable." : "Escribe el nombre.");
    if (!(d.monto > 0)) return v.mal("Pon un monto mayor a 0.");
    if ($("pr_desde")) d.desde = val("pr_desde");
    if ($("pr_hasta")) { d.hasta = val("pr_hasta"); if (d.hasta && d.hasta < d.desde) return v.mal("«Hasta» no puede ser antes que «Desde»."); }
    if ($("pr_dia")) { d.dia = val("pr_dia") ? Number(val("pr_dia")) : null; if (d.dia !== null && !(Number.isInteger(d.dia) && d.dia >= 1 && d.dia <= 31)) return v.mal("El día de pago va del 1 al 31."); }
    if (t === "variable") {
      d.cuenta = d.nombre;
      if (ITEMS.some(x => x.tipo === "variable" && x.id !== it.id && x.cuenta === d.cuenta && (!x.hasta || x.hasta >= d.desde) && (!d.hasta || d.hasta >= x.desde))) return v.mal("Esa cuenta ya está en costos variables para esos meses. Edita la que ya existe.");
    }
    if (t === "credito") { d.cuotas = Number(val("pr_cuo")); if (!Number.isInteger(d.cuotas) || d.cuotas < 1) return v.mal("Pon cuántas cuotas son."); if (d.cuotas < Object.keys(it.pagos || {}).length) return v.mal("Ya hay más cuotas pagadas que ese número."); }
    if (t === "deseo") { d.cantidad = Number(val("pr_can")); d.prioridad = Number(val("pr_pri")); if (!(d.cantidad > 0)) return v.mal("Pon la cantidad."); }
    if ($("pr_cuando")) d.mes = val("pr_cuando");
    if (t === "deuda") d.vence = val("pr_vence");
    if ((t === "deuda" || t === "deseo") && totalDe(d) < pagado(it)) return v.mal("El total no puede ser menor a lo que ya se pagó (" + bs(pagado(it)) + ").");
    d.actualizadoPor = C.quien(); d.updatedAt = C.fs.serverTimestamp();
    $("pr_ok").disabled = true;
    const ok = await guardar(() => nuevo ? C.fs.setDoc(C.fs.doc(C.fs.collection(C.db, COL)), Object.assign(d, { pagos: {}, creadoPor: C.quien(), createdAt: C.fs.serverTimestamp() })) : C.fs.updateDoc(ref(it.id), d), v.msg);
    if (ok) v.bg.remove(); else $("pr_ok").disabled = false;
  };
  const p = $("pr_nom") || $("pr_cta"); if (p) p.focus();
}
function pagar(it, mes) {
  const suelto = it.tipo === "deuda" || it.tipo === "deseo", max = suelto ? saldoDe(it) : r2(it.monto);
  const v = ventana("Marcar como pagado", `<p style="margin:0 0 12px"><b>${e_(it.nombre)}</b>${suelto ? ` · falta ${bs(max)}` : ` · ${mesTxt(mes)}`}</p>
    <div class="grid2">${campo("Monto pagado (Bs)", inp("pr_m", "number", max, dinero))}${campo("Fecha del pago", inp("pr_f", "date", hoyDia()))}</div>
    <p class="note" style="margin:0">${suelto ? "Si pagas solo una parte, el resto queda pendiente. " : ""}Esto no crea un egreso.</p>`,
    `<button class="btn sec" id="pr_no">Cancelar</button><button class="btn" id="pr_ok">Marcar pagado</button>`), $ = v.$;
  $("pr_ok").onclick = async () => {
    const m = r2($("pr_m").value), f = $("pr_f").value;
    if (!(m > 0)) return v.mal("Pon un monto mayor a 0.");
    if (!f) return v.mal("Pon la fecha del pago.");
    if (suelto && m > max) return v.mal("Es más de lo que falta (" + bs(max) + "). Si costó más, corrige primero el monto en «Editar».");
    $("pr_ok").disabled = true;
    const clave = suelto ? "p" + Date.now() : mes;
    if (await guardar(() => C.fs.updateDoc(ref(it.id), new C.fs.FieldPath("pagos", clave), { monto: m, fecha: f, por: C.quien() }), v.msg)) v.bg.remove(); else $("pr_ok").disabled = false;
  };
}
function verPagos(it) {
  const mensual = it.tipo === "fijo" || it.tipo === "credito";
  const l = Object.entries(it.pagos || {}).sort((a, b) => String(b[1].fecha).localeCompare(a[1].fecha));
  const v = ventana("Pagos de " + e_(it.nombre), `<table class="pr-tb" data-tbl-no><thead><tr>${mensual ? "<th>Mes</th>" : ""}<th>Fecha</th><th class="r">Monto</th><th>Lo marcó</th><th></th></tr></thead><tbody>${l.map(([k, p]) => `<tr>${mensual ? `<td>${mesTxt(k)}</td>` : ""}<td>${fechaTxt(p.fecha)}</td><td class="r">${bs(p.monto)}</td><td class="note">${e_(p.por || "")}</td><td class="r"><button class="mini" data-quitar="${e_(k)}">Quitar</button></td></tr>`).join("")}</tbody></table>`, `<button class="btn sec" id="pr_no">Cerrar</button>`);
  v.bg.querySelectorAll("[data-quitar]").forEach(b => b.onclick = async () => {
    if (!confirm("¿Quitar este pago? Volverá a figurar como pendiente.")) return;
    b.disabled = true;
    if (await guardar(() => C.fs.updateDoc(ref(it.id), new C.fs.FieldPath("pagos", b.dataset.quitar), C.fs.deleteField()), v.msg)) v.bg.remove(); else b.disabled = false;
  });
}
