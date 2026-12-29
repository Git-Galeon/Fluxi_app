function inicializarFechaHoy() {
  const hoy = new Date();
  const yyyy = hoy.getFullYear();
  const mm = String(hoy.getMonth() + 1).padStart(2, '0');
  const dd = String(hoy.getDate()).padStart(2, '0');
  document.getElementById("movFecha").value = `${yyyy}-${mm}-${dd}`;
}

function aplicarMovimientos(movs) {
  movimientosGlobales = Array.isArray(movs) ? movs : [];
  if (currentTab === 'movimientos') renderizarHistorialMovimientos();
  try { renderizarGrafico(movimientosGlobales); } catch (e) { console.warn("Gráfico no disponible", e); }
}

document.getElementById("movForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  document.getElementById("status").innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Guardando`;
  
  const partesF = document.getElementById("movFecha").value.split("-");
  const fechaCl = `${partesF[2]}/${partesF[1]}/${partesF[0]}`;
  const idEdit = document.getElementById("editingId").value;
  const tipo = document.getElementById("movTipo").value;
  
  let desc = document.getElementById("movDesc").value;
  const cuotas = Number(document.getElementById("movCuotas").value) || 1;
  if (cuotas > 1 && tipo === 'Egreso') {
    desc += ` (En ${cuotas} cuotas)`;
  }

  const payload = {
    action: idEdit ? "editMovimiento" : "addMovimiento",
    ID_Mov: idEdit || Date.now(),
    Fecha: fechaCl,
    Descripcion: desc,
    Cuenta_Origen: document.getElementById("movCuenta").value,
    Cuenta_Destino: tipo === "Transferencia" ? document.getElementById("movCuentaDestino").value : "",
    Categoria: tipo === "Transferencia" ? "Transferencia" : document.getElementById("movCat").value,
    Tipo_Mov: tipo,
    Monto: Number(document.getElementById("movMonto").value),
    Moneda: document.getElementById("movMoneda").value,
    Frecuencia: document.getElementById("movFrecuencia").value,
    Cuotas: tipo === 'Egreso' ? cuotas : 1
  };

  try {
    await enviarAGoogle(payload);
    triggerCloseModal('modal-movimiento');
    
    document.getElementById("status").innerHTML = `<i class="fa-solid fa-calculator fa-bounce"></i> Recalculando...`;
    forzarSincronizacion();
  } catch (e) {}
});

function esEdicion() {
  return document.getElementById("editingId").value !== "";
}

function renderizarHistorialMovimientos() {
  const lista = document.getElementById("lista-movimientos");
  const fTxt = document.getElementById("filtroTexto").value.toLowerCase();
  const fCat = document.getElementById("filtroCategoria").value;
  const fCta = document.getElementById("filtroCuenta").value;
  const fMes = document.getElementById("filtroMes").value;
  
  let filtrados = movimientosGlobales.filter(m => {
    const matchCat = !fCat || m.Categoria === fCat;
    const matchCta = !fCta || m.Cuenta_Origen === fCta || m.Cuenta_Destino === fCta;
    const matchTxt = !fTxt || 
                     String(m.Descripcion ?? '').toLowerCase().includes(fTxt) || 
                     String(m.Monto).includes(fTxt) || 
                     String(m.Categoria ?? '').toLowerCase().includes(fTxt);
                     
    let matchMes = true;
    if (fMes && m.Fecha) {
      const partesF = String(m.Fecha).split("/");
      if (partesF.length === 3) {
        const mesMov = `${partesF[2]}-${partesF[1].padStart(2, '0')}`;
        matchMes = mesMov === fMes;
      }
    }
    return matchCat && matchCta && matchTxt && matchMes;
  });
  
  document.getElementById("historial-total").innerText = `${filtrados.length} txns`;
  lista.innerHTML = "";

  if (filtrados.length === 0) {
    lista.innerHTML = `
      <div class="text-center py-12 bg-slate-900 rounded-2xl border border-slate-850">
        <i class="fa-solid fa-receipt text-slate-700 text-3xl mb-2"></i>
        <p class="text-xs text-slate-500 font-bold">No se encontraron movimientos</p>
      </div>`;
    return;
  }

  filtrados.forEach(m => {
    const esIngreso = m.Tipo_Mov === 'Ingreso';
    const esTrsf = m.Tipo_Mov === 'Transferencia';
    const color = esIngreso ? 'text-emerald-400' : (esTrsf ? 'text-blue-400' : 'text-rose-400');
    const ctaNombre = nombreCuenta(m.Cuenta_Origen, "Billetera");
    
    let detalleCuenta = esc(ctaNombre);
    if (esTrsf) {
      const ctaDestNombre = nombreCuenta(m.Cuenta_Destino, "Destino");
      detalleCuenta = `${esc(ctaNombre)} <i class="fa-solid fa-arrow-right text-[8px] text-slate-500 mx-1"></i> ${esc(ctaDestNombre)}`;
    }

    lista.innerHTML += `
    <div class="bg-slate-900 p-4 rounded-2xl border border-slate-850 flex justify-between items-center shadow">
       <div class="flex-1 min-w-0 pr-2">
         <span class="text-[9px] text-slate-500 font-extrabold uppercase block">${esc(m.Fecha)} • ${detalleCuenta}</span>
         <h4 class="font-extrabold text-sm truncate text-slate-100">${esc(m.Descripcion)}</h4>
         <span class="inline-block text-[9px] bg-slate-950 border border-slate-850 text-slate-400 px-2 py-0.5 rounded-md uppercase font-bold mt-1">${esc(m.Categoria)}</span>
       </div>
       <div class="text-right flex flex-col items-end gap-1.5 shrink-0">
         <span class="text-sm font-black ${color}">${esIngreso ? '+':'-'} ${formatMoneda(m.Monto, m.Moneda)}</span>
         <div class="flex gap-1">
           <button data-id="${esc(m.ID_Mov)}" onclick="editarMovimientoUI(this.dataset.id)" class="text-[10px] bg-slate-950 border border-slate-800 text-slate-400 px-2 py-1.5 rounded-lg hover:text-emerald-400 hover:bg-emerald-500/10 transition"><i class="fa-solid fa-pencil"></i></button>
           <button data-id="${esc(m.ID_Mov)}" onclick="eliminarMovimientoDrive(this.dataset.id)" class="text-[10px] bg-slate-950 border border-slate-800 text-slate-400 px-2 py-1.5 rounded-lg hover:text-rose-400 hover:bg-rose-500/10 transition"><i class="fa-solid fa-trash"></i></button>
         </div>
       </div>
    </div>`;
  });
}

function filtrarMovimientos() { renderizarHistorialMovimientos(); }

function editarMovimientoUI(idMov) {
  const mov = movimientosGlobales.find(m => String(m.ID_Mov) === String(idMov));
  if (!mov) return;

  document.getElementById("movimiento-modal-title").innerText = "Editar Movimiento";
  document.getElementById("movForm-submit-btn").innerText = "Guardar Cambios";
  document.getElementById("editingId").value = mov.ID_Mov;
  
  document.getElementById("contenedor-importador-notif").classList.add("hidden");

  setTipoMov(mov.Tipo_Mov);
  document.getElementById("movMonto").value = mov.Monto;
  
  let descLimpia = String(mov.Descripcion ?? '');
  if (descLimpia.includes(" (En ")) {
    descLimpia = descLimpia.substring(0, descLimpia.indexOf(" (En "));
  }
  document.getElementById("movDesc").value = descLimpia;

  const partes = mov.Fecha.split("/");
  if (partes.length === 3) {
    document.getElementById("movFecha").value = `${partes[2]}-${partes[1]}-${partes[0]}`;
  }

  document.getElementById("movFrecuencia").value = mov.Frecuencia || "Unica vez";
  document.getElementById("movCuenta").value = mov.Cuenta_Origen;
  if (mov.Tipo_Mov === 'Transferencia') {
    document.getElementById("movCuentaDestino").value = mov.Cuenta_Destino || "";
  }
  document.getElementById("movMoneda").value = mov.Moneda || "CLP";
  document.getElementById("movCat").value = mov.Categoria;
  document.getElementById("movCuotas").value = mov.Cuotas || 1;

  verificarTipoCuenta();
  triggerOpenModal('modal-movimiento');
}

async function eliminarMovimientoDrive(id) {
  const confirmacion = await showConfirm("¿Eliminar movimiento?", "Esta acción removerá el registro permanentemente de tu Drive.");
  if (!confirmacion) return;

  document.getElementById("status").innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Eliminando`;
  try {
    await enviarAGoogle({ action: "deleteMovimiento", ID_Mov: id });
    forzarSincronizacion();
  } catch (e) {}
}

function abrirModalNuevoMovimiento() {
  document.getElementById("movimiento-modal-title").innerText = "Nuevo Movimiento";
  document.getElementById("movForm-submit-btn").innerText = "Confirmar Transacción";
  document.getElementById("editingId").value = "";
  document.getElementById("movForm").reset();
  document.getElementById("contenedor-importador-notif").classList.remove("hidden");
  setTipoMov('Egreso');
  inicializarFechaHoy();
  verificarTipoCuenta();
  triggerOpenModal('modal-movimiento');
}

function verificarTipoCuenta() {
  const selectCta = document.getElementById("movCuenta");
  const ctaId = selectCta.value;
  const ctaElegida = cuentasGlobales.find(c => c.ID_Cuenta === ctaId);
  const seccionCuotas = document.getElementById("seccion-cuotas");
  const tipo = document.getElementById("movTipo").value;
  
  if (ctaElegida && ctaElegida.Tipo === 'Credito' && tipo === 'Egreso') {
    seccionCuotas.classList.remove("hidden");
    actualizarCalculoCuota();
  } else {
    seccionCuotas.classList.add("hidden");
    document.getElementById("movCuotas").value = "1";
  }
}

function actualizarCalculoCuota() {
  const monto = Number(document.getElementById("movMonto").value) || 0;
  const cuotas = Number(document.getElementById("movCuotas").value) || 1;
  const calculoDiv = document.getElementById("calculo-cuota");
  
  if (monto > 0 && cuotas > 1) {
    const costoMensual = Math.round(monto / cuotas);
    calculoDiv.innerText = `${formatMoneda(costoMensual)} / mes`;
  } else {
    calculoDiv.innerText = "$0 / mes";
  }
}

function extraerMonto(texto) {
  const numero = '(\\d{1,3}(?:\\.\\d{3})+(?:,\\d{1,2})?|\\d+(?:,\\d{1,2})?)';
  const patrones = [
    new RegExp('(?:\\$|\\bCLP\\b|\\bUSD\\b)\\s*' + numero, 'i'),
    new RegExp('\\b(?:monto|por|compra de|pago de)\\s*:?\\s*' + numero, 'i')
  ];

  for (const patron of patrones) {
    const encontrado = texto.match(patron);
    if (encontrado) {
      return Number(encontrado[1].replace(/\./g, '').replace(',', '.'));
    }
  }

  return '';
}

function procesarNotificacionPegada() {
  const texto = document.getElementById("importText").value;
  if (!texto.trim()) return;

  const monto = extraerMonto(texto);
  document.getElementById("movMonto").value = monto;

  let descripcionExtraida = "Movimiento Importado";
  const textoBajo = texto.toLowerCase();

  const patronesComercio = [
    /en\s+([A-Za-z0-9\s_]+?)(?:\s+con|\s+el|\s+por|\s+monto|\.|$)/,
    /a\s+([A-Za-z0-9\s_]+?)(?:\s+con|\s+el|\s+por|\s+monto|\.|$)/,
    /de\s+([A-Za-z0-9\s_]+?)(?:\s+con|\s+el|\s+por|\s+monto|\.|$)/
  ];

  for (let regex of patronesComercio) {
    const match = texto.match(regex);
    if (match && match[1]) {
      descripcionExtraida = match[1].trim();
      break;
    }
  }

  if (descripcionExtraida === "Movimiento Importado" && texto.length < 40) {
    descripcionExtraida = texto;
  }

  document.getElementById("movDesc").value = descripcionExtraida;

  const categoriasMap = {
    "Alimentación": ["lider", "jumbo", "unimarc", "tottus", "uber eats", "pedidosya", "restaurante", "mcdonald", "starbucks", "comida", "supermercado"],
    "Transporte": ["uber", "cabify", "didi", "metro", "bip", "copec", "shell", "petrobras", "bencina", "peaje"],
    "Cuentas Fijas": ["vtr", "movistar", "entel", "enel", "aguas", "gasco", "netflix", "spotify", "gimnasio", "suscripcion", "condominio"],
    "Ocio": ["cine", "cineplanet", "cinemark", "pub", "bar", "playstation", "steam", "falabella", "ripley", "paris", "aliexpress", "shein"],
    "Salud": ["farmacia", "cruz verde", "ahumada", "salcobrand", "clinica", "medico", "dentista"]
  };

  let categoriaDetectada = "Otros";
  for (let [cat, palabras] of Object.entries(categoriasMap)) {
    if (palabras.some(p => textoBajo.includes(p))) {
      categoriaDetectada = cat;
      break;
    }
  }
  document.getElementById("movCat").value = categoriaDetectada;

  if (cuentasGlobales.length > 0) {
    const cuentaMatch = cuentasGlobales.find(cta => 
      textoBajo.includes(cta.Nombre.toLowerCase()) || 
      (cta.Tipo === 'Credito' && (textoBajo.includes("credito") || textoBajo.includes("tc") || textoBajo.includes("tarjeta")))
    );
    if (cuentaMatch) {
      document.getElementById("movCuenta").value = cuentaMatch.ID_Cuenta;
      verificarTipoCuenta();
    }
  }

  document.getElementById("importText").value = "";
  if (monto === '') {
    showToast("No se reconoció el monto. Ingrésalo manualmente.", "error");
  } else {
    showToast("Autocompletado con éxito. Revisa el formulario.", "success");
  }
}

function setTipoMov(tipo) {
  document.getElementById('movTipo').value = tipo;
  
  const lblOrigen = document.getElementById('lbl-mov-cuenta');
  const secDestino = document.getElementById('seccion-cuenta-destino');
  const secCategoria = document.getElementById('seccion-categoria');
  const secCuotas = document.getElementById('seccion-cuotas');

  ['btn-egreso', 'btn-ingreso', 'btn-transfer'].forEach(id => {
    document.getElementById(id).className = "flex-1 py-2 text-xs font-bold text-slate-400 rounded-md transition-all";
  });
  const activeBtn = tipo === 'Egreso' ? 'btn-egreso' : (tipo === 'Ingreso' ? 'btn-ingreso' : 'btn-transfer');
  document.getElementById(activeBtn).className = "flex-1 py-2 text-xs font-bold bg-slate-800 text-white rounded-md shadow border border-slate-700/60";

  if (tipo === "Transferencia") {
    lblOrigen.innerText = "Billetera Origen";
    secDestino.classList.remove("hidden");
    secCategoria.classList.add("hidden");
    secCuotas.classList.add("hidden");
  } else {
    lblOrigen.innerText = "Billetera / Cuenta";
    secDestino.classList.add("hidden");
    secCategoria.classList.remove("hidden");
    verificarTipoCuenta();
  }
}
