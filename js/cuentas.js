// Nombre de una cuenta por ID; las de otra persona llegan ocultas desde el servidor
function nombreCuenta(id, porDefecto) {
  if (id === 'OTRA_PERSONA') return 'Cuenta de otra persona';
  return cuentasGlobales.find(c => c.ID_Cuenta === id)?.Nombre || id || porDefecto;
}

function aplicarCuentas(cuentas) {
  cuentasGlobales = Array.isArray(cuentas) ? cuentas : [];
  
  const selMov = document.getElementById("movCuenta");
  const selDestino = document.getElementById("movCuentaDestino");
  const filCta = document.getElementById("filtroCuenta");
  
  selMov.innerHTML = ""; 
  selDestino.innerHTML = "";
  filCta.innerHTML = `<option value="">Todas las Cuentas</option>`;
  
  const list = document.getElementById("lista-cuentas");
  list.innerHTML = "";
  
  cuentasGlobales.forEach(c => {
    selMov.innerHTML += `<option value="${esc(c.ID_Cuenta)}">${esc(c.Nombre)}</option>`;
    selDestino.innerHTML += `<option value="${esc(c.ID_Cuenta)}">${esc(c.Nombre)}</option>`;
    filCta.innerHTML += `<option value="${esc(c.ID_Cuenta)}">${esc(c.Nombre)}</option>`;
    
    const isTC = c.Tipo === 'Credito';
    const colorSaldo = c.Saldo_Actual < 0 ? 'text-rose-400' : 'text-emerald-400';
    const icon = isTC ? 'fa-credit-card' : 'fa-building-columns';
    const badgeColor = isTC ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';

    list.innerHTML += `
      <div class="bg-slate-900 p-4 rounded-2xl flex justify-between border border-slate-850 shadow-lg">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-full bg-slate-950 border border-slate-800 flex items-center justify-center text-slate-300">
            <i class="fa-solid ${icon} text-sm"></i>
          </div>
          <div>
            <h3 class="font-extrabold text-sm text-white">${esc(c.Nombre)}</h3>
            <span class="text-[9px] font-bold px-2 py-0.5 rounded-full ${badgeColor}">${esc(c.Tipo)}</span>${c.Propietario === 'Compartida' ? '<span class="text-[9px] font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 ml-1"><i class="fa-solid fa-user-group mr-1"></i>Compartida</span>' : ''}
          </div>
        </div>
        <div class="text-right">
          <span class="block text-sm font-black ${colorSaldo}">${formatMoneda(c.Saldo_Actual, c.Moneda)}</span>
          <span class="text-[9px] text-slate-500 uppercase font-semibold">Balance</span>
        </div>
      </div>`;
  });
}

document.getElementById("cuentaForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  document.getElementById("status").innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Registrando`;
  const tipo = document.getElementById("accType").value;
  const cupo = Number(document.getElementById("accLimit").value) || 0;
  const payload = {
    action: "addCuenta",
    ID_Cuenta: "CTA_" + Date.now(),
    Nombre: document.getElementById("accName").value,
    Tipo: tipo,
    Cupo_Total: tipo === 'Credito' ? cupo : 0,
    Moneda: document.getElementById("accCurrency").value,
    Dia_Corte: DIA_CORTE,
    Dia_Pago: DIA_PAGO,
    Saldo_Inicial: tipo === 'Credito' ? 0 : cupo,
    Propietario: document.getElementById("accOwner").value
  };
  try {
    await enviarAGoogle(payload);
    triggerCloseModal('modal-cuenta');
    forzarSincronizacion();
  } catch(e) {}
});
