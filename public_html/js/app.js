const PRODUCTOS = [
  {id:1,  nombre:"PlayStation 5",            precio:9999,  icono:"🎮", desc:"Consola de nueva generación con SSD ultrarrápido y gráficos 4K."},
  {id:2,  nombre:"Xbox Series X",            precio:9499,  icono:"🕹️", desc:"La Xbox más potente: 4K nativo, 1 TB y compatibilidad con juegos anteriores."},
  {id:3,  nombre:"Nintendo Switch OLED",     precio:7499,  icono:"👾", desc:"Híbrida portátil y de sobremesa con pantalla OLED de 7 pulgadas."},
  {id:4,  nombre:"Steam Deck 512GB",         precio:12999, icono:"💻", desc:"PC portátil para tu biblioteca de Steam, con SSD NVMe de 512 GB."},
  {id:5,  nombre:"Control DualSense",        precio:1799,  icono:"🎮", desc:"Mando de PS5 con gatillos adaptativos y respuesta háptica."},
  {id:6,  nombre:"Control Xbox Wireless",    precio:1399,  icono:"🕹️", desc:"Ergonómico, con Bluetooth y compatible con Xbox, PC y móviles."},
  {id:7,  nombre:"Nintendo Switch Lite",     precio:4799,  icono:"👾", desc:"Versión compacta y ligera, ideal para jugar en cualquier lugar."},
  {id:8,  nombre:"Meta Quest 3",             precio:10999, icono:"🥽", desc:"Visor de realidad mixta autónomo, sin cables ni PC."},
  {id:9,  nombre:"Audífonos Gamer HyperX",   precio:1999,  icono:"🎧", desc:"Sonido envolvente 7.1 con micrófono con cancelación de ruido."},
  {id:10, nombre:"SSD NVMe 1TB para PS5",    precio:2699,  icono:"💾", desc:"Amplía el almacenamiento de tu consola con velocidades de hasta 7,000 MB/s."},
  {id:11, nombre:"Teclado Mecánico RGB",     precio:1299,  icono:"⌨️", desc:"Switches rojos lineales e iluminación RGB personalizable."},
  {id:12, nombre:"Mouse Gamer 16,000 DPI",   precio:799,   icono:"🖱️", desc:"Sensor óptico de alta precisión con 6 botones programables."},
  {id:13, nombre:"Monitor Gamer 27\" 165Hz", precio:5499,  icono:"🖥️", desc:"Panel IPS QHD con 1 ms de respuesta y compatibilidad FreeSync."},
  {id:14, nombre:"Volante Logitech G29",     precio:6499,  icono:"🏎️", desc:"Volante con force feedback y pedales para PS5, PS4 y PC."}
];
    const mx = n => n.toLocaleString("es-MX",{style:"currency",currency:"MXN"});
    const getCarrito = () => JSON.parse(localStorage.getItem("carrito")||"[]");
    const setCarrito = c => localStorage.setItem("carrito",JSON.stringify(c));
    const prod = id => PRODUCTOS.find(p=>p.id===id);

    let toastTimer;
function aviso(msg, tipo){
    let t = document.getElementById("toast");
    if(!t){ t = document.createElement("div"); t.id = "toast"; document.body.appendChild(t); }
    t.textContent = msg;
    t.className = "show " + tipo;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(()=>{ t.className = ""; }, 2000);
}
function actualizarContador(){
  const c = document.getElementById("contador");
  if(c) c.textContent = getCarrito().length;
}

function agregar(id){
  const c = getCarrito(); c.push(id); setCarrito(c);
  actualizarContador();
  aviso("✔ " + prod(id).nombre + " agregado al carrito", "ok");
}
function eliminar(indice){
  const c = getCarrito();
  const p = prod(c[indice]);
  c.splice(indice,1); setCarrito(c);
  actualizarContador();
  renderResumen();
  aviso("🗑 " + p.nombre + " eliminado del carrito", "del");
}

function renderCatalogo(){
  const g = document.getElementById("catalogo"); if(!g) return;
  g.innerHTML = PRODUCTOS.map(p=>`<div class="card"><div class="icon">${p.icono}</div>
    <h3>${p.nombre}</h3><p class="desc">${p.desc}</p><div class="price">${mx(p.precio)}</div>
    <button onclick="agregar(${p.id})">Agregar al carrito</button></div>`).join("");
}
function renderResumen(){
  const t = document.getElementById("resumen"); if(!t) return;
  const c = getCarrito();
  if(c.length === 0){
    t.innerHTML = "<tr><td>Tu carrito está vacío.</td></tr>";
    return;
  }
  const total = c.reduce((s,id)=>s+prod(id).precio,0);
  t.innerHTML = c.map((id,i)=>`<tr><td>${prod(id).nombre}</td><td>${mx(prod(id).precio)}</td>
      <td><button class="btn-del" onclick="eliminar(${i})">Eliminar</button></td></tr>`).join("")
    + `<tr><th>Total</th><th>${mx(total)}</th><th></th></tr>`;
}
const getPedidos = () => JSON.parse(localStorage.getItem("pedidos")||"[]");
const esc = s => String(s).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));

function confirmar(e){
  e.preventDefault();
  const c = getCarrito();
  if(c.length === 0){ aviso("El carrito está vacío", "del"); return; }
  const f = new FormData(e.target);
  const pedido = {
    id: "PED-" + Date.now().toString().slice(-6),
    fecha: new Date().toLocaleString("es-MX"),
    nombre: f.get("nombre"),
    direccion: f.get("direccion"),
    pago: f.get("pago"),
    items: c.map(id => ({nombre: prod(id).nombre, precio: prod(id).precio})),
    total: c.reduce((s,id)=>s+prod(id).precio,0)
  };
  const pedidos = getPedidos(); pedidos.unshift(pedido);
  localStorage.setItem("pedidos", JSON.stringify(pedidos));
  localStorage.removeItem("carrito");
  document.getElementById("checkout").innerHTML =
    "<h2>¡Pedido " + pedido.id + " registrado!</h2><p>Este es un laboratorio: no se procesó ningún pago.</p>"
    + "<a href='pedidos.html'>Ver mis pedidos</a> · <a href='index.html'>Volver a la tienda</a>";
  actualizarContador();
}

function renderPedidos(){
  const cont = document.getElementById("pedidos"); if(!cont) return;
  const ps = getPedidos();
  if(ps.length === 0){ cont.innerHTML = "<p>Aún no tienes pedidos.</p>"; return; }
  cont.innerHTML = ps.map(p => `<div class="pedido">
    <div class="pedido-head"><strong>${esc(p.id)}</strong><span>${esc(p.fecha)}</span></div>
    <p>Enviar a: ${esc(p.nombre)} · ${esc(p.direccion)}<br>Pago: ${esc(p.pago)}</p>
    <ul>${p.items.map(i=>`<li>${esc(i.nombre)} — ${mx(i.precio)}</li>`).join("")}</ul>
    <div class="price">Total: ${mx(p.total)}</div>
    <span class="estado">En preparación</span>
  </div>`).join("");
}

document.addEventListener("DOMContentLoaded",()=>{
  renderCatalogo(); renderResumen(); renderPedidos(); actualizarContador();
});