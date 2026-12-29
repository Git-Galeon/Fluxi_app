function renderizarGrafico(movimientos) {
  dibujarGraficoMensual(movimientos);
  dibujarGraficoCategorias(movimientos);
}

function leerMesAnio(fecha) {
  const partes = String(fecha).split('/');
  if (partes.length < 3) return null;

  return {
    mes: parseInt(partes[1], 10) - 1,
    anio: parseInt(partes[2], 10)
  };
}

function montoEnCLP(movimiento) {
  const monto = Number(movimiento.Monto);
  if (movimiento.Moneda !== 'USD') return monto;

  const dolar = Number(dashboardGlobal.Valor_Dolar) || DOLAR_RESPALDO;
  return Math.round(monto * dolar);
}

function obtenerUltimosMeses() {
  const hoy = new Date();
  const meses = [];

  for (let atras = MESES_GRAFICO - 1; atras >= 0; atras--) {
    const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - atras, 1);
    meses.push({
      texto: NOMBRES_MESES[fecha.getMonth()] + ' ' + String(fecha.getFullYear()).slice(-2),
      mes: fecha.getMonth(),
      anio: fecha.getFullYear()
    });
  }

  return meses;
}

function sumarPorMes(movimientos, meses, tipo) {
  return meses.map(function (periodo) {
    let total = 0;

    movimientos.forEach(function (m) {
      if (m.Tipo_Mov !== tipo || !m.Fecha || !m.Monto) return;
      const fecha = leerMesAnio(m.Fecha);
      if (fecha && fecha.mes === periodo.mes && fecha.anio === periodo.anio) {
        total += montoEnCLP(m);
      }
    });

    return total;
  });
}

function sumarGastosDelMesPorCategoria(movimientos) {
  const hoy = new Date();
  const gastos = {};

  movimientos.forEach(function (m) {
    if (m.Tipo_Mov !== 'Egreso' || !m.Fecha || !m.Monto) return;
    const fecha = leerMesAnio(m.Fecha);
    if (fecha && fecha.mes === hoy.getMonth() && fecha.anio === hoy.getFullYear()) {
      gastos[m.Categoria] = (gastos[m.Categoria] || 0) + montoEnCLP(m);
    }
  });

  return gastos;
}

function dibujarGraficoMensual(movimientos) {
  const canvasEl = document.getElementById('chartFinanzas');
  if (!canvasEl) return;
  const ctx = canvasEl.getContext('2d');

  const labels = obtenerUltimosMeses();
  const ingresosMes = sumarPorMes(movimientos, labels, 'Ingreso');
  const egresosMes = sumarPorMes(movimientos, labels, 'Egreso');

  if (miGrafico) miGrafico.destroy();

  miGrafico = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels.map(l => l.texto),
      datasets: [
        {
          label: 'Ingresos',
          data: ingresosMes,
          borderColor: '#34d399',
          backgroundColor: 'rgba(52, 211, 153, 0.04)',
          borderWidth: 2,
          tension: 0.35,
          fill: true,
          pointRadius: 2
        },
        {
          label: 'Gastos',
          data: egresosMes,
          borderColor: '#f87171',
          backgroundColor: 'rgba(248, 113, 113, 0.02)',
          borderWidth: 1.5,
          tension: 0.35,
          fill: true,
          pointRadius: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false }, ticks: { color: '#64748b', font: { size: 9 } } },
        y: { grid: { color: 'rgba(51, 65, 85, 0.15)' }, ticks: { color: '#64748b', font: { size: 8 } } }
      }
    }
  });
}

function dibujarGraficoCategorias(movimientos) {
  const canvasCat = document.getElementById('chartCategorias');
  if (!canvasCat) return;
  const ctxCat = canvasCat.getContext('2d');
  const gastosPorCat = sumarGastosDelMesPorCategoria(movimientos);

  if (miGraficoCategorias) miGraficoCategorias.destroy();

  miGraficoCategorias = new Chart(ctxCat, {
    type: 'doughnut',
    data: {
      labels: Object.keys(gastosPorCat),
      datasets: [{
        data: Object.values(gastosPorCat),
        backgroundColor: ['#f87171', '#fb923c', '#fbbf24', '#34d399', '#38bdf8', '#818cf8', '#c084fc', '#94a3b8', '#ec4899', '#14b8a6'],
        borderWidth: 0,
        hoverOffset: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%',
      plugins: {
        legend: { 
          position: 'right', 
          labels: { color: '#94a3b8', font: { size: 9 }, boxWidth: 10, padding: 15 } 
        }
      }
    }
  });
}
