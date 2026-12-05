"use strict";

const KEY = "softgest-gym-demo-v1";
const SESSION_KEY = "softgest-gym-demo-session";
const accounts = {
  recepcion: { name: "Recepción", role: "Recepción" },
  admin: { name: "Administración", role: "Administrador" }
};
const demoPassword = "GymDemo2026";
const categories = ["Agua", "Energético", "Suplemento"];
const paymentMethods = ["Efectivo", "Tarjeta (registrada)", "Transferencia (registrada)"];
const app = document.getElementById("app");
const modal = document.getElementById("modal");
const toast = document.getElementById("toast");
const currency = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
const fullDate = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const eventDate = new Intl.DateTimeFormat("es-MX", { dateStyle: "short", timeStyle: "short" });
const money = cents => currency.format(cents / 100);
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const id = () => globalThis.crypto?.randomUUID?.() ?? String(Date.now()) + "-" + Math.random().toString(36).slice(2);
function today() {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
}
function shiftDay(value, days) {
  const d = new Date(value + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0,10);
}
function shiftMonth(value, months) {
  const [y, m, d] = value.split("-").map(Number);
  const last = new Date(Date.UTC(y, m + months, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(last, d))).toISOString().slice(0,10);
}
const dateLabel = value => fullDate.format(new Date(value + "T00:00:00Z"));
const due = member => member.expiry < today();
const soon = member => !due(member) && member.expiry <= shiftDay(today(), 7);
const stateLabel = member => due(member) ? "Vencida" : soon(member) ? "Por vencer" : "Vigente";
const member = code => db.members.find(m => m.code === code);
const byName = (a, b) => a.name.localeCompare(b.name, "es-MX");
const isAdmin = () => currentUser?.role === "Administrador";
let memoryOnly = false;
function seed() {
  const d = today();
  return {
    members: [
      {code:"GYM-001", name:"Ana Torres", expiry:shiftDay(d, 21), rate:45000},
      {code:"GYM-002", name:"Diego Ramos", expiry:shiftDay(d, -6), rate:45000},
      {code:"GYM-003", name:"Carla Mendoza", expiry:shiftDay(d, 4), rate:50000},
      {code:"GYM-004", name:"Luis Herrera", expiry:shiftDay(d, 15), rate:45000},
      {code:"GYM-005", name:"Sofía Castillo", expiry:shiftDay(d, -12), rate:45000},
      {code:"GYM-006", name:"Miguel García", expiry:shiftDay(d, 25), rate:50000}
    ],
    products: [
      {sku:"AG-01", name:"Agua natural 600 ml", category:"Agua", stock:24, minimum:8, price:1500},
      {sku:"AG-02", name:"Agua mineral 355 ml", category:"Agua", stock:6, minimum:8, price:2000},
      {sku:"EN-01", name:"Energético sin azúcar", category:"Energético", stock:12, minimum:5, price:4500},
      {sku:"EN-02", name:"Bebida de electrolitos", category:"Energético", stock:10, minimum:4, price:3500},
      {sku:"SU-01", name:"Proteína whey · porción", category:"Suplemento", stock:8, minimum:4, price:6000},
      {sku:"SU-02", name:"Barra de proteína", category:"Suplemento", stock:3, minimum:5, price:4200}
    ],
    access: [], payments: [], inventory: []
  };
}
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (saved && ["members","products","access","payments","inventory"].every(k => Array.isArray(saved[k]))) return saved;
  } catch { /* A fresh seed remains available when saved data cannot be read. */ }
  return seed();
}
let db = load();
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); return true; }
  catch { memoryOnly = true; return false; }
}
function sessionRead() {
  try { return sessionStorage.getItem(SESSION_KEY) || ""; } catch { return ""; }
}
function sessionWrite(user) {
  try { if (user) sessionStorage.setItem(SESSION_KEY, user); else sessionStorage.removeItem(SESSION_KEY); } catch { /* In-page sessions work without storage. */ }
}
function notify(message) {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => { toast.hidden = true; }, 3900);
}
function report(message) {
  const stored = persist();
  notify(stored ? message : message + " No se pudo guardar en este navegador.");
}
const userFrom = username => Object.hasOwn(accounts, username) ? accounts[username] : null;
let currentUser = userFrom(sessionRead());
let page = "inicio";
let lastAccess = null;
let invSearch = "", invCategory = "";
let memberSearch = "";
let returnFocus = "";
const glyphs = {
  logo: '<path d="M3 9v6m3-9v12m12-12v12m3-9v6M6 12h12"/>',
  inicio: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  acceso: '<path d="M4 8V4h4m8 0h4v4m0 8v4h-4m-8 0H4v-4M7 12h10"/>',
  socios: '<circle cx="10" cy="8" r="3"/><path d="M3 20v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2m2-16a3 3 0 0 1 0 6m1 4a4 4 0 0 1 2 4v2"/>',
  pagos: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18m-14 5h3"/>',
  inventario: '<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4m-9 4v10M7.5 5l9 4"/>',
  alertas: '<path d="M18 8a6 6 0 1 0-12 0c0 6-3 7-3 9h18c0-2-3-3-3-9M10 21h4"/>',
  flecha: '<path d="M4 12h15m-5-5l5 5-5 5"/>',
  salida: '<path d="M10 4H4v16h6m4-12l4 4-4 4m-6-4h10"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  cruz: '<path d="M6 6l12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  busqueda: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>'
};
const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + (glyphs[name] ?? "") + '</svg>';
const brand = () => '<span class="brand"><span class="mark">' + icon("logo") + '</span><span>Gym Control<small>SOFTGEST</small></span></span>';
const badge = (text, type = "neutral") => '<span class="badge ' + type + '">' + esc(text) + '</span>';
const statusBadge = m => badge(stateLabel(m), due(m) ? "bad" : soon(m) ? "warn" : "good");
const nav = [
  ["inicio","Inicio","Vista general"],
  ["acceso","Checador","Control de acceso"],
  ["socios","Socios","Padrón y membresías"],
  ["pagos","Cuotas","Pagos de membresías"],
  ["inventario","Inventario","Productos y ventas"],
  ["alertas","Alertas","Membresías y stock"]
];
const alertsCount = () => db.members.filter(due).length + db.products.filter(x => x.stock <= x.minimum).length;
const normalize = s => String(s).normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().trim();
const searchMatch = (s, ...fields) => fields.some(field => normalize(field).includes(normalize(s)));
const rows = (headers, body, empty) => body.length ? '<div class="table-wrap"><table><thead><tr>' + headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join("") + '</tr></thead><tbody>' + body.join("") + '</tbody></table></div>' : '<p class="empty">' + esc(empty) + '</p>';
const cell = html => '<td>' + html + '</td>';
const tr = (...cols) => '<tr>' + cols.map(cell).join("") + '</tr>';
const field = (label, input) => '<label class="field"><span>' + label + '</span>' + input + '</label>';
const button = (label, action, value, kind="secondary", ic="") => '<button class="btn ' + kind + '" type="button" data-action="' + esc(action) + '" data-value="' + esc(value ?? "") + '">' + (ic ? icon(ic) : "") + esc(label) + '</button>';
const card = (title, info, body, action = "") => '<section class="card"><div class="card-head"><div><h2>' + esc(title) + '</h2>' + (info ? '<p>' + esc(info) + '</p>' : "") + '</div>' + action + '</div>' + body + '</section>';
const pageHeading = (eyebrow, title, info, action = "") => '<div class="page-head"><div><p class="eyebrow">' + esc(eyebrow) + '</p><h1>' + esc(title) + '</h1><p>' + esc(info) + '</p></div>' + action + '</div>';
const product = sku => db.products.find(p => p.sku === sku);
const formError = (form, message) => {
  form.querySelector(".form-error").textContent = message;
};
const errorSlot = '<p class="form-error" role="alert"></p>';
const submit = label => '<button class="btn primary" type="submit">' + esc(label) + icon("flecha") + '</button>';
function loginView() {
  return '<main class="login" id="main"><div class="login-story"><div class="login-brand">' + brand() + '</div><div class="story-content"><p class="eyebrow"><span></span> DEMOSTRACIÓN DE RECEPCIÓN</p><h1>Todo tu gimnasio,<br><em>en un solo lugar.</em></h1><p>Registra accesos, renueva membresías y controla lo que vendes desde un mismo panel.</p><div class="story-features"><span>' + icon("acceso") + ' Checador</span><span>' + icon("pagos") + ' Cuotas</span><span>' + icon("inventario") + ' Inventario</span></div></div><p class="login-foot">SOFTGEST <span>·</span> HECHO PARA GIMNASIOS</p></div><div class="login-form-container"><section class="login-card"><p class="eyebrow">ACCESO DEL PERSONAL</p><h2>Inicia sesión</h2><p>Entra como trabajador del gimnasio.</p><form data-form="login">' + field("Usuario", '<input name="username" autocomplete="username" placeholder="recepcion" required maxlength="30">') + field("Contraseña", '<input name="password" type="password" autocomplete="current-password" required maxlength="60">') + errorSlot + submit("Entrar al panel") + '</form><div class="demo-box"><strong>Credenciales de demostración</strong><p>Usuario: <code>recepcion</code> o <code>admin</code><br>Contraseña: <code>' + demoPassword + '</code></p><div class="demo-actions">' + button("Usar recepción","fill-login","recepcion") + button("Usar admin","fill-login","admin") + '</div><p class="muted">Solo datos ficticios. El acceso se simula en este navegador.</p></div></section></div></main>';
}
function kpi(ic, label, value, hint, tone) {
  return '<article class="kpi"><span class="kpi-icon '+tone+'">'+icon(ic)+'</span><p>'+esc(label)+'</p><strong>'+esc(value)+'</strong><small>'+esc(hint)+'</small></article>';
}
function homeView() {
  const overdue = db.members.filter(due).length;
  const approvals = db.access.filter(e => e.allowed && e.day === today()).length;
  const cash = db.payments.filter(p=>p.day===today()).reduce((sum,p)=>sum+p.cents,0);
  const stock = db.products.filter(p=>p.stock<=p.minimum).length;
  return '<section class="hero"><div class="hero-body"><p class="eyebrow"><span></span> PANEL DE RECEPCIÓN</p><h1>Buen día, '+esc(currentUser.name)+'.</h1><p>Accesos, membresías y productos al día.</p>'+button("Abrir checador","nav","acceso","lime","flecha")+'</div><div class="hero-art" aria-hidden="true"><div></div><div></div><div></div><span>'+icon("logo")+'</span></div></section><div class="kpis">'+kpi("socios","Socios registrados",db.members.length,(db.members.length-overdue)+" con membresía vigente","green")+kpi("acceso","Entradas hoy",approvals,"Accesos autorizados","blue")+kpi("pagos","Cuotas de hoy",money(cash),"Registro de membresías","green")+kpi("alertas","Alertas abiertas",alertsCount(),overdue+" vencidas · "+stock+" de stock","amber")+'</div><div class="dashboard-grid">'+card("Actividad del checador","Últimos movimientos de entrada.",accessTable(5),button("Ver checador","nav","acceso","quiet"))+card("Acciones rápidas","Lo más usado en recepción.",'<div class="quick-grid">'+[
    ["acceso","Registrar entrada","Busca por código o nombre"],
    ["pagos","Registrar cuota","Renueva una membresía"],
    ["inventario","Vender producto","Actualiza existencias"],
    ["alertas","Ver alertas","Consulta vencimientos y stock"]
  ].map(([target,title,subtitle])=>'<button class="quick" data-action="nav" data-value="'+target+'"><span>'+icon(target)+'</span><span><strong>'+title+'</strong><small>'+subtitle+'</small></span>'+icon("flecha")+'</button>').join("")+'</div>')+'</div>';
}
function accessTable(limit = 50) {
  return rows(["Hora","Socio / código","Resultado"],db.access.slice(0,limit).map(x=>tr(esc(eventDate.format(new Date(x.at))),'<strong>'+esc(x.name)+'</strong><small>'+esc(x.code)+'</small>',badge(x.allowed?"Autorizado":"Denegado",x.allowed?"good":"bad"))),"Todavía no se han registrado intentos de acceso.");
}
function accessView() {
  const result = lastAccess;
  const options = db.members.map(m=>'<option value="'+esc(m.code)+'">'+esc(m.name)+'</option>').join("");
  const outcome = result ? '<div class="access-result '+(result.allowed?"allowed":"denied")+'" role="status"><span class="result-icon">'+icon(result.allowed?"check":"cruz")+'</span><div><p class="eyebrow">'+(result.allowed?"ACCESO AUTORIZADO":"ACCESO DENEGADO")+'</p><h3>'+esc(result.name)+'</h3><p>'+esc(result.reason)+'</p>'+(result.memberCode && !result.allowed ? button("Registrar cuota","pay",result.memberCode,"secondary","pagos") : "")+'</div></div>' : '<div class="waiting"><span>'+icon("acceso")+'</span><p>Listo para registrar una entrada</p></div>';
  return pageHeading("RECEPCIÓN","Checador","Valida la membresía antes de permitir el ingreso.")+'<div class="access-grid">'+card("Registrar entrada","Escribe un código o usa un lector que envíe texto y Enter.",'<form class="horizontal" data-form="access">'+field("Código, nombre o ID del socio",'<input name="code" list="codes" placeholder="Ej. GYM-001" maxlength="80" required autocomplete="off"><datalist id="codes">'+options+'</datalist>')+submit("Validar acceso")+'</form><div class="sample"><span>Prueba rápida:</span>'+["GYM-001","GYM-002"].filter(code=>member(code)).map(code=>button(code+" · "+stateLabel(member(code)).toLowerCase(),"sample",code,"quiet")).join("")+'</div>')+card("Resultado","El acceso es simulado: no acciona un torniquete.",outcome)+'</div>'+card("Historial de accesos","Se guardan tanto las entradas autorizadas como las denegadas.",accessTable());
}
function matchesMembers() {
  return [...db.members].filter(m=>searchMatch(memberSearch,m.name,m.code)).sort(byName);
}
function memberTable() {
  return rows(["Socio","Vence","Estado","Cuota mensual","Acción"],matchesMembers().map(m=>tr('<strong>'+esc(m.name)+'</strong><small>'+esc(m.code)+'</small>',esc(dateLabel(m.expiry)),statusBadge(m),money(m.rate),button("Registrar cuota","pay",m.code,"quiet"))),"No hay socios que coincidan con la búsqueda.");
}
function membersView() {
  return pageHeading("MEMBRESÍAS","Socios","Consulta vigencias y da de alta perfiles ficticios.",button("Agregar socio","member-add","","primary","plus"))+card("Padrón de socios","La membresía es válida hasta el día de vencimiento, inclusive.",'<div class="filters">'+field("Buscar socio",'<input id="member-search" type="search" placeholder="Nombre o código" value="'+esc(memberSearch)+'">')+'</div><div id="member-results">'+memberTable()+'</div>');
}
function paymentsView() {
  const income = db.payments.reduce((sum,p)=>sum+p.cents,0);
  const table = rows(["Fecha","Socio","Importe","Método","Nueva vigencia","Recibió"],db.payments.slice(0,100).map(p=>tr(esc(eventDate.format(new Date(p.at))),'<strong>'+esc(p.name)+'</strong><small>'+esc(p.code)+'</small>',money(p.cents),esc(p.method),esc(dateLabel(p.expiry)),esc(p.worker))),"Aún no se han registrado cuotas.");
  return pageHeading("MEMBRESÍAS","Cuotas","Registra pagos y renueva la vigencia de tus socios.",button("Registrar cuota","pay","","primary","plus"))+'<div class="mini-kpis">'+kpi("pagos","Cuotas registradas",db.payments.length,"En esta sesión de demo y anteriores","green")+kpi("pagos","Total registrado",money(income),"Importes en MXN","blue")+kpi("alertas","Socios con cuota vencida",db.members.filter(due).length,"Sin vigencia activa","amber")+'</div>'+card("Historial de cuotas","Solo registro local. No se realizan cobros ni cargos.",table);
}
function stockBadge(p) { return badge(p.stock === 0 ? "Agotado" : p.stock<=p.minimum ? "Stock bajo" : "Disponible",p.stock===0?"bad":p.stock<=p.minimum?"warn":"good"); }
function inventoryTable() {
  return rows(["Producto","Categoría","Existencias","Precio","Acciones"],db.products.filter(p=>(!invCategory||p.category===invCategory)&&searchMatch(invSearch,p.name,p.sku)).sort(byName).map(p=>tr('<strong>'+esc(p.name)+'</strong><small>'+esc(p.sku)+'</small>',esc(p.category),'<div class="stock"><strong>'+p.stock+'</strong>'+stockBadge(p)+'</div>',money(p.price),'<div class="table-actions">'+(p.stock>0?button("Vender","sell",p.sku,"quiet"):'')+(isAdmin()?button("Reponer","restock",p.sku,"quiet"):'')+'</div>')),"No hay productos que coincidan con los filtros.");
}
function inventoryView() {
  const sold = db.inventory.filter(e=>e.type==="Venta");
  const movements = rows(["Fecha","Producto","Movimiento","Cantidad","Importe","Registró"],db.inventory.slice(0,75).map(e=>tr(esc(eventDate.format(new Date(e.at))),'<strong>'+esc(e.name)+'</strong><small>'+esc(e.sku)+'</small>',badge(e.type,e.type==="Venta"?"green":"neutral"),e.quantity,money(e.cents),esc(e.worker))),"Aún no hay movimientos de inventario.");
  return pageHeading("PUNTO DE VENTA","Inventario","Gestiona aguas, energéticos y suplementos desde recepción.",isAdmin()?button("Agregar producto","product-add","","primary","plus"):"")+'<div class="mini-kpis">'+kpi("inventario","Productos",db.products.length,"Tipos de artículo","blue")+kpi("alertas","Con stock bajo",db.products.filter(p=>p.stock<=p.minimum).length,"Incluye agotados","amber")+kpi("pagos","Ventas registradas",money(sold.reduce((sum,e)=>sum+e.cents,0)),"En esta demo","green")+'</div>'+card("Existencias","Una venta descuenta unidades del inventario.",'<div class="filters">'+field("Buscar producto",'<input id="inventory-search" type="search" placeholder="Nombre o SKU" value="'+esc(invSearch)+'">')+field("Categoría",'<select id="inventory-category"><option value="">Todas</option>'+categories.map(c=>'<option'+(c===invCategory?" selected":"")+'>'+esc(c)+'</option>').join("")+'</select>')+'</div><div id="inventory-results">'+inventoryTable()+'</div>')+card("Movimientos","Ventas, reposiciones y altas de productos.",movements);
}
function alertView() {
  const overdue = db.members.filter(due).sort((a,b)=>a.expiry.localeCompare(b.expiry));
  const expiring = db.members.filter(soon).sort((a,b)=>a.expiry.localeCompare(b.expiry));
  const low = db.products.filter(p=>p.stock<=p.minimum).sort((a,b)=>a.stock-b.stock);
  const duesTable = (entries, empty) => rows(["Socio","Vence","Estado","Acción"],entries.map(m=>tr('<strong>'+esc(m.name)+'</strong><small>'+esc(m.code)+'</small>',esc(dateLabel(m.expiry)),statusBadge(m),button("Registrar cuota","pay",m.code,"quiet"))),empty);
  return pageHeading("SEGUIMIENTO","Alertas","Las alertas se actualizan al pagar o reponer. No se envían mensajes.")+card("Membresías vencidas","Estos socios no pueden registrar un acceso autorizado.",duesTable(overdue,"No hay membresías vencidas."),badge(overdue.length+" vencidas",overdue.length?"bad":"good"))+card("Próximos vencimientos","Membresías con vencimiento en los próximos 7 días.",duesTable(expiring,"No hay membresías próximas a vencer."),badge(expiring.length+" próximas","warn"))+card("Stock bajo","Productos en su mínimo o por debajo.",rows(["Producto","Existencias","Mínimo","Acción"],low.map(p=>tr('<strong>'+esc(p.name)+'</strong><small>'+esc(p.sku)+'</small>',p.stock,p.minimum,isAdmin()?button("Reponer","restock",p.sku,"quiet"):"Consulta a administración")),"No hay productos con stock bajo."),badge(low.length+" productos","neutral"));
}
const views = {inicio:homeView,acceso:accessView,socios:membersView,pagos:paymentsView,inventario:inventoryView,alertas:alertView};
function render() {
  if (!currentUser) { app.innerHTML = loginView(); return; }
  const label = nav.find(x=>x[0]===page)[1];
  app.innerHTML = '<div class="shell"><aside class="sidebar"><a class="brand-link" href="#inicio" data-action="nav" data-value="inicio">'+brand()+'</a><p class="nav-eyebrow">OPERACIÓN</p><nav aria-label="Navegación principal">'+nav.map(([key,name])=>'<button class="nav-button '+(page===key?"active":"")+'" data-action="nav" data-value="'+key+'" '+(page===key?'aria-current="page"':"")+'>'+icon(key)+'<span>'+name+'</span>'+(key==="alertas"&&alertsCount()>0?'<span class="nav-count">'+alertsCount()+'</span>':"")+'</button>').join("")+'</nav><div class="sidebar-foot"><span class="status-dot"></span><div><strong>Modo demostración</strong><small>Datos ficticios y locales</small></div></div></aside><div class="work-area"><header class="topbar"><div><span class="breadcrumb">Gimnasio demo</span><span class="slash">/</span><strong>'+label+'</strong></div><div class="top-right"><span class="today">'+esc(dateLabel(today()))+'</span><span class="user-chip">'+esc(currentUser.role)+'</span>'+button("Salir","logout","","quiet","salida")+'</div></header><main id="main" class="content" tabindex="-1">'+(memoryOnly?'<p class="storage-warning" role="status">No hay almacenamiento local disponible. Los cambios se pueden perder al recargar.</p>':"")+views[page]()+'<footer class="main-foot"><span>Gym Control · SoftGest</span><span>Simulación local · MXN</span>'+(isAdmin()?button("Reiniciar demo","reset","","quiet"):"")+'</footer></main></div></div>';
}
function changePage(next) {
  if (currentUser && Object.hasOwn(views,next)) { page=next; render(); document.getElementById("main").focus(); window.scrollTo(0,0); }
}
function dialog(title, subtitle, formType, fields, label, hidden = "") {
  const trigger = document.activeElement;
  returnFocus = trigger?.dataset.action ? '[data-action="'+CSS.escape(trigger.dataset.action)+'"][data-value="'+CSS.escape(trigger.dataset.value??"")+'"]' : "";
  modal.innerHTML = '<div class="modal-head"><div><h2 id="modal-title">'+esc(title)+'</h2><p>'+esc(subtitle)+'</p></div><button class="icon-btn" type="button" data-action="close" aria-label="Cerrar">'+icon("cruz")+'</button></div><form data-form="'+esc(formType)+'">'+hidden+fields+errorSlot+'<div class="modal-actions">'+button("Cancelar","close","","secondary")+submit(label)+'</div></form>';
  if (!modal.open) modal.showModal();
  modal.querySelector("input:not([type=hidden]), select, button[type=submit]")?.focus();
}
function openPay(code) {
  const options = [...db.members].sort(byName).map(m=>'<option value="'+esc(m.code)+'"'+(m.code===code?' selected':"")+'>'+esc(m.name+" · "+m.code)+'</option>').join("");
  const m = member(code) ?? [...db.members].sort(byName)[0];
  if (!m) return notify("Agrega un socio antes de registrar una cuota.");
  dialog("Registrar cuota","La renovación se aplica al confirmar el registro.", "payment",
    field("Socio",'<select name="code" required>'+options+'</select>')+
    field("Meses",'<select name="months"><option value="1">1 mes</option><option value="2">2 meses</option><option value="3">3 meses</option><option value="6">6 meses</option><option value="12">12 meses</option></select>')+
    field("Método registrado",'<select name="method">'+paymentMethods.map(x=>'<option>'+esc(x)+'</option>').join("")+'</select>')+
    '<div id="payment-estimate" class="estimate" aria-live="polite"></div>',"Confirmar registro");
  syncPayment();
}
function syncPayment() {
  const form=modal.querySelector('[data-form="payment"]');
  if(!form) return;
  const info=new FormData(form);
  const m=member(info.get("code"));
  if (!m) return;
  const months=Number(info.get("months"));
  const expiry=shiftMonth(due(m)?today():m.expiry,months);
  form.querySelector("#payment-estimate").innerHTML='<span>Total a registrar <strong>'+money(m.rate*months)+'</strong></span><span>Vigente hasta <strong>'+esc(dateLabel(expiry))+'</strong></span>';
}
function openInventory(type,sku) {
  const p=product(sku);
  if (!p || (type==="restock"&&!isAdmin()) || (type==="sell"&&p.stock<=0)) return;
  const sale=type==="sell";
  dialog(sale?"Vender producto":"Reponer existencias",p.name+" · "+p.sku,type,
    field("Cantidad",'<input name="quantity" type="number" min="1" max="'+(sale?p.stock:Math.max(1,99999-p.stock))+'" step="1" value="1" required>')+
      '<p class="muted">'+(sale?money(p.price)+" por unidad · "+p.stock+" en existencia.":"Existencias actuales: "+p.stock)+'</p>',
    sale?"Registrar venta":"Reponer",'<input type="hidden" name="sku" value="'+esc(p.sku)+'">');
}
function addMember() {
  dialog("Agregar socio","Usa información ficticia en la demo.","member-add",
    field("Nombre completo",'<input name="name" required maxlength="70" placeholder="Ej. Valeria Luna">')+
    field("Código de acceso",'<input name="code" required maxlength="24" placeholder="Ej. GYM-007">')+
    field("Cuota mensual en MXN",'<input name="rate" type="number" inputmode="decimal" min="1" max="99999" step="0.01" placeholder="450.00" required>')+
    '<p class="muted">El socio comienza sin vigencia hasta registrar su primera cuota.</p>',"Agregar socio");
}
function addProduct() {
  if(!isAdmin()) return;
  dialog("Agregar producto","Define el precio y las existencias iniciales.","product-add",
    field("Nombre",'<input name="name" required maxlength="65" placeholder="Ej. Bebida deportiva">')+
    field("SKU",'<input name="sku" required maxlength="24" placeholder="Ej. EN-03">')+
    field("Categoría",'<select name="category">'+categories.map(c=>'<option>'+esc(c)+'</option>').join("")+'</select>')+
    '<div class="form-grid">'+field("Precio en MXN",'<input name="price" type="number" min="0.01" max="99999" step="0.01" required>')+
    field("Existencias",'<input type="number" name="stock" min="0" max="99999" value="0" required>')+
    field("Stock mínimo",'<input type="number" name="minimum" min="0" max="99999" value="5" required>')+'</div>',"Agregar producto");
}
function transition(message) {
  if (modal.open) modal.close();
  report(message);
  render();
}
function checkAccess(code) {
  const query=normalize(code);
  const exactCode=db.members.find(m=>normalize(m.code)===query);
  const names=db.members.filter(m=>normalize(m.name)===query);
  const m=exactCode ?? (names.length===1?names[0]:null);
  const verified=!!m&&!due(m);
  const reason=verified?"Membresía vigente hasta el "+dateLabel(m.expiry)+".":m?"La membresía venció el "+dateLabel(m.expiry)+". Registra una cuota para reactivar el acceso.":names.length>1?"Hay más de un socio con ese nombre. Usa el código individual.":"No se encontró un socio con ese código o nombre.";
  const attempt={id:id(),code:m?.code||code,name:m?.name||"Socio no identificado",allowed:verified,reason,memberCode:m?.code??"",at:new Date().toISOString(),day:today(),worker:currentUser.name};
  db.access.unshift(attempt);
  lastAccess=attempt;
  report(verified?"Entrada autorizada.":"Intento denegado registrado.");
  render();
  document.querySelector('[data-form="access"] input')?.focus();
}
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const cents=value=>Math.round(Number(value)*100);
const validCode=s=>/^[A-Z0-9][A-Z0-9_-]{1,23}$/.test(s);
function addInventoryEvent(type,p,quantity,cents) {
  db.inventory.unshift({id:id(),type,sku:p.sku,name:p.name,quantity,cents,at:new Date().toISOString(),worker:currentUser.name});
}
document.addEventListener("click", e=>{
  const b=e.target.closest("[data-action]");
  if(!b) return;
  e.preventDefault();
  const {action,value}=b.dataset;
  if(action==="fill-login") {
    const login=app.querySelector('[data-form="login"]');
    login.elements.username.value=value;
    login.elements.password.value=demoPassword;
    login.querySelector('button[type="submit"]').focus();
    return;
  }
  if(!currentUser) return;
  if(action==="close") modal.close();
  if(action==="nav") changePage(value);
  if(action==="logout") {
    if(modal.open) modal.close();
    sessionWrite(""); currentUser=null; page="inicio"; lastAccess=null;
    invSearch="";invCategory="";memberSearch=""; render();
    app.querySelector('[name="username"]')?.focus();
  }
  if(action==="sample") {
    const form=app.querySelector('[data-form="access"]');
    form.elements.code.value=value;
    form.elements.code.focus();
  }
  if(action==="pay") openPay(value);
  if(action==="sell"||action==="restock") openInventory(action,value);
  if(action==="member-add") addMember();
  if(action==="product-add") addProduct();
  if(action==="reset"&&isAdmin()) dialog("Reiniciar la demo","Se eliminarán los cambios guardados en este navegador.","reset",'<p>Volverás a ver únicamente los socios y productos ficticios del inicio.</p>',"Reiniciar demo");
});
modal.addEventListener("close",()=>{ if(returnFocus) document.querySelector(returnFocus)?.focus(); returnFocus=""; });
document.addEventListener("input",e=>{
  if(e.target.id==="member-search") {
    memberSearch=e.target.value;
    document.getElementById("member-results").innerHTML=memberTable();
  }
  if(e.target.id==="inventory-search") {
    invSearch=e.target.value;
    document.getElementById("inventory-results").innerHTML=inventoryTable();
  }
});
document.addEventListener("change",e=>{
  if(e.target.closest('[data-form="payment"]')) syncPayment();
  if(e.target.id==="inventory-category") {
    invCategory=e.target.value;
    document.getElementById("inventory-results").innerHTML=inventoryTable();
  }
});
document.addEventListener("submit",e=>{
  const form=e.target;
  const type=form.dataset.form;
  if(!type) return;
  e.preventDefault();
  const data=new FormData(form);
  const get=k=>String(data.get(k)??"").trim();
  if(type==="login") {
    const username=get("username").toLowerCase();
    const user=userFrom(username);
    if(!user||get("password")!==demoPassword) return formError(form,"Usuario o contraseña incorrectos.");
    currentUser=user; sessionWrite(username); render();
    document.getElementById("main").focus();
    return;
  }
  if(!currentUser) return;
  if(type==="access") {
    const code=get("code");
    if(!code) { form.elements.code.focus(); return; }
    return checkAccess(code);
  }
  if(type==="payment") {
    const m=member(get("code")), months=Number(get("months")), method=get("method");
    if(!m||![1,2,3,6,12].includes(months)||!paymentMethods.includes(method)) return formError(form,"Verifica los datos del pago.");
    m.expiry=shiftMonth(due(m)?today():m.expiry,months);
    db.payments.unshift({id:id(),code:m.code,name:m.name,cents:m.rate*months,months,method,expiry:m.expiry,at:new Date().toISOString(),day:today(),worker:currentUser.name});
    if(lastAccess?.memberCode===m.code&&!lastAccess.allowed) lastAccess=null;
    return transition("Cuota registrada. Membresía vigente.");
  }
  if(type==="member-add") {
    const name=get("name"), code=get("code").toUpperCase(), rate=cents(get("rate"));
    if(!name||!validCode(code)||!integer(rate,100,9999900)) return formError(form,"Ingresa un nombre, un código válido (letras, números, guion o guion bajo) y una cuota.");
    if(member(code)) return formError(form,"Ese código ya está en uso.");
    db.members.push({name,code,rate,expiry:shiftDay(today(),-1)});
    memberSearch="";
    return transition("Socio agregado. Registra su primera cuota para activar el acceso.");
  }
  if(type==="sell"||type==="restock") {
    const p=product(get("sku")), quantity=Number(get("quantity")), sale=type==="sell";
    if(!p||(!sale&&!isAdmin())||!integer(quantity,1,sale?p.stock:99999-p.stock)) return formError(form,sale?"No hay existencias suficientes.":"Verifica la cantidad.");
    p.stock += sale?-quantity:quantity;
    addInventoryEvent(sale?"Venta":"Reposición",p,quantity,sale?p.price*quantity:0);
    return transition(sale?"Venta registrada.":"Existencias actualizadas.");
  }
  if(type==="product-add"&&isAdmin()) {
    const name=get("name"),sku=get("sku").toUpperCase(),category=get("category"),price=cents(get("price")),stock=Number(get("stock")),minimum=Number(get("minimum"));
    if(!name||!validCode(sku)||!categories.includes(category)||!integer(price,1,9999900)||!integer(stock,0,99999)||!integer(minimum,0,99999)) return formError(form,"Verifica el nombre, SKU, categoría, precio y existencias.");
    if(product(sku)) return formError(form,"Ese SKU ya está en uso.");
    const p={name,sku,category,price,stock,minimum};
    db.products.push(p); addInventoryEvent("Alta",p,stock,0); invSearch=""; invCategory="";
    return transition("Producto agregado.");
  }
  if(type==="reset"&&isAdmin()) {
    db=seed(); lastAccess=null; memberSearch=""; invSearch=""; invCategory="";
    return transition("Demo reiniciada.");
  }
});
render();
