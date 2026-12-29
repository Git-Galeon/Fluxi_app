// Evita que el texto de la planilla se interprete como HTML
function esc(valor) {
  const reemplazos = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };
  const texto = String(valor ?? '');

  return texto.replace(/[&<>"']/g, function (caracter) {
    return reemplazos[caracter];
  });
}

function formatMoneda(valor, moneda = 'CLP') {
  const formato = _fmt[moneda] || _fmt.CLP;
  const numero = Number(valor) || 0;
  return formato.format(numero);
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `custom-toast p-3.5 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-bold border transform scale-90 opacity-0 translate-y-2 pointer-events-auto`;
  
  let bg = 'bg-slate-900 border-slate-800 text-slate-100';
  let icon = '<i class="fa-solid fa-circle-info text-blue-400"></i>';
  
  if (type === 'success') {
    bg = 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400';
    icon = '<i class="fa-solid fa-circle-check"></i>';
  } else if (type === 'error') {
    bg = 'bg-rose-500/10 border-rose-500/20 text-rose-400';
    icon = '<i class="fa-solid fa-circle-exclamation"></i>';
  } else if (type === 'warning') {
    bg = 'bg-amber-500/10 border-amber-500/20 text-amber-400';
    icon = '<i class="fa-solid fa-triangle-exclamation"></i>';
  }

  toast.className += ` ${bg}`;
  toast.innerHTML = `${icon} <span class="flex-1">${esc(message)}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.remove('scale-90', 'opacity-0', 'translate-y-2');
    toast.classList.add('scale-100', 'opacity-100', 'translate-y-0');
  }, 50);

  setTimeout(() => {
    toast.classList.add('scale-90', 'opacity-0', '-translate-y-2');
    setTimeout(() => toast.remove(), 300);
  }, DURACION_AVISO_MS);
}

let pendingConfirmResolve = null;

function showConfirm(title, desc) {
  document.getElementById('confirm-title').innerText = title;
  document.getElementById('confirm-desc').innerText = desc;
  const modal = document.getElementById('custom-confirm');
  modal.classList.remove('hidden');
  
  return new Promise((resolve) => {
    pendingConfirmResolve = resolve;
  });
}

document.getElementById('confirm-accept-btn').addEventListener('click', () => {
  document.getElementById('custom-confirm').classList.add('hidden');
  if (pendingConfirmResolve) pendingConfirmResolve(true);
});

document.getElementById('confirm-cancel-btn').addEventListener('click', () => {
  document.getElementById('custom-confirm').classList.add('hidden');
  if (pendingConfirmResolve) pendingConfirmResolve(false);
});
