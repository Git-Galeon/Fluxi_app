if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').then(() => console.log("PWA Ready")).catch(e => console.log("SW Error", e));
}

document.addEventListener("DOMContentLoaded", () => {
  history.replaceState({ tab: 'dashboard', openModals: [] }, '');

  window.onpopstate = function (e) {
    if (e.state) {
      const targetModals = e.state.openModals || [];
      openModals.forEach(id => { if (!targetModals.includes(id)) execCloseModal(id); });
      targetModals.forEach(id => { if (!openModals.includes(id)) execOpenModal(id); });
      openModals = [...targetModals];
      if (e.state.tab && e.state.tab !== currentTab) execSwitchTab(e.state.tab);
    }
  };

  initFABPosition();
  inicializarFechaHoy();
  try {
    const guardado = localStorage.getItem('fluxi_cache');
    if (guardado && getSession()) aplicarTodo(JSON.parse(guardado));
  } catch (e) {}
  forzarSincronizacion();

  document.getElementById("movMonto").addEventListener("input", actualizarCalculoCuota);
  document.getElementById("movCuotas").addEventListener("input", actualizarCalculoCuota);
});

function toggleDesgloseNeto() {
  desgloseAbierto = !desgloseAbierto;
  const comp = document.getElementById("desglose-compartment");
  const icon = document.getElementById("desglose-icon");
  if (desgloseAbierto) {
    comp.style.maxHeight = "500px"; 
    comp.style.opacity = "1"; 
    comp.style.marginTop = "16px";
    icon.style.transform = "rotate(180deg)";
    calcularDesglose();
  } else {
    comp.style.maxHeight = "0"; 
    comp.style.opacity = "0"; 
    comp.style.marginTop = "0";
    icon.style.transform = "rotate(0deg)";
  }
}

function calcularDesglose() {
  let actCLP = 0, actUSD = 0, deuCLP = 0, deuUSD = 0;
  let dValor = Number(dashboardGlobal["Valor_Dolar"]) || DOLAR_RESPALDO; 
  cuentasGlobales.forEach(c => {
    let val = Number(c.Saldo_Actual) || 0;
    if (c.Tipo === 'Credito') { 
      c.Moneda === 'USD' ? deuUSD += Math.abs(val) : deuCLP += Math.abs(val); 
    } else { 
      c.Moneda === 'USD' ? actUSD += val : actCLP += val; 
    }
  });
  document.getElementById("desgloseActivosCLP").innerText = formatMoneda(actCLP);
  document.getElementById("desgloseActivosUSD").innerText = `${formatMoneda(actUSD, 'USD')} (${formatMoneda(actUSD * dValor)})`;
  document.getElementById("desgloseDeudasCLP").innerText = formatMoneda(deuCLP);
  document.getElementById("desgloseDeudasUSD").innerText = `${formatMoneda(deuUSD, 'USD')} (${formatMoneda(deuUSD * dValor)})`;
  document.getElementById("desgloseDolarValor").innerText = `$${dValor} CLP`;
}

async function forzarSincronizacion() {
  document.getElementById("status").innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Cargando`;
  document.getElementById("api-error-banner").classList.add("hidden");

  let errorCarga = false;
  let msgError = '';
  try {
    const d = await llamarAPI({ action: "getAll" });
    aplicarTodo(d);
    try { localStorage.setItem('fluxi_cache', JSON.stringify(d)); } catch (e) {}
  } catch (e) {
    errorCarga = true;
    msgError = e.message;
    console.error(e);
  }

  if (errorCarga && msgError === 'No autorizado') {
    document.getElementById("status").innerHTML = `<i class="fa-solid fa-lock text-rose-400"></i> Sin acceso`;
    pedirLogin('Tu sesión expiró. Ingresa de nuevo.').then(() => forzarSincronizacion());
    return;
  }

  if (errorCarga) {
    document.getElementById("status").innerHTML = `<i class="fa-solid fa-triangle-exclamation text-amber-500"></i> Parcial`;
    document.getElementById("api-error-banner").classList.remove("hidden");
    showToast(msgError || "Sincronización incompleta. Revisa la red.", "warning");
  } else {
    document.getElementById("status").innerHTML = `<i class="fa-solid fa-wifi"></i> En línea`;
    document.getElementById("api-error-banner").classList.add("hidden");
    procesarAlertasInteligentes();
  }
}

function aplicarTodo(d) {
  aplicarDashboard(d.dashboard || {});
  aplicarCuentas(d.cuentas);          // antes que movimientos (el historial usa los nombres)
  aplicarCategorias(d.categorias);
  aplicarMovimientos(d.movimientos);
}

function aplicarDashboard(data) {
  dashboardGlobal = data;
  document.getElementById("dashNeto").innerText = formatMoneda(data.Saldo_Neto_Real);
  document.getElementById("dashDeudaCLP").innerText = formatMoneda(data.Deuda_TC_CLP);
  document.getElementById("dashDeudaUSD").innerText = formatMoneda(data.Deuda_TC_USD, 'USD');
}

function procesarAlertasInteligentes() {
  const panel = document.getElementById("panel-alertas");
  panel.innerHTML = "";
  let alertasGeneradas = [];

  if (dashboardGlobal["Saldo_Neto_Real"] !== undefined) {
    const saldoNeto = Number(dashboardGlobal["Saldo_Neto_Real"]) || 0;
    if (saldoNeto < SALDO_CRITICO) {
      alertasGeneradas.push({
        tipo: "error", icon: "fa-triangle-exclamation", titulo: "Liquidez Crítica",
        desc: `Tu Saldo Neto es de solo ${formatMoneda(saldoNeto)}. Posiciona prioridades de gasto.`
      });
    }
  }

  cuentasGlobales.forEach(cta => {
    if (cta.Tipo === 'Credito') {
      const cupoTotal = Number(cta.Cupo_Total) || 0;
      const deudAbsoluta = Math.abs(Number(cta.Saldo_Actual) || 0);
      
      if (cupoTotal > 0 && (deudAbsoluta / cupoTotal) > LIMITE_USO_CUPO) {
        const pct = Math.round((deudAbsoluta / cupoTotal) * 100);
        alertasGeneradas.push({
          tipo: "warning", icon: "fa-shield-halved", titulo: `Cupo de ${esc(cta.Nombre)} comprometido`,
          desc: `Has utilizado un ${pct}% de tu cupo. Considera limitar deudas de cuotas.`
        });
      }
    }
  });

  if (alertasGeneradas.length === 0) {
    panel.innerHTML = `
      <div class="p-4 bg-slate-900 rounded-2xl border border-slate-850 text-center text-xs text-slate-400">
        <i class="fa-solid fa-circle-check text-emerald-400 mr-1.5"></i> Salud de billetera en parámetros estables.
      </div>`;
  } else {
    alertasGeneradas.forEach(a => {
      let bg = a.tipo === 'error' ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 'bg-amber-500/10 border-amber-500/20 text-amber-400';
      panel.innerHTML += `
        <div class="p-4 rounded-2xl border flex gap-3.5 shadow-sm ${bg}">
          <div class="text-lg"><i class="fa-solid ${a.icon}"></i></div>
          <div class="flex-1">
            <h4 class="font-extrabold text-sm text-slate-100">${a.titulo}</h4>
            <p class="text-[11px] text-slate-400 mt-0.5 leading-relaxed">${a.desc}</p>
          </div>
        </div>`;
    });
  }
}
