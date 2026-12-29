function initFABPosition() {
  const savedPos = localStorage.getItem('fluxi_fab_pos') || 'center';
  setFabPosition(savedPos);
}

function setFabPosition(position) {
  const fab = document.getElementById('fab-container');
  fab.classList.remove('left-6', 'right-6', 'left-1/2', '-translate-x-1/2');
  
  if (position === 'left') {
    fab.classList.add('left-6');
  } else if (position === 'right') {
    fab.classList.add('right-6');
  } else {
    fab.classList.add('left-1/2', '-translate-x-1/2');
  }

  localStorage.setItem('fluxi_fab_pos', position);
}

function switchTab(tabId) {
  if (tabId === currentTab) return;
  history.pushState({ tab: tabId, openModals: [...openModals] }, '');
  execSwitchTab(tabId);
}

function execSwitchTab(tabId) {
  ['dashboard', 'movimientos', 'cuentas', 'ajustes'].forEach(id => {
    document.getElementById(`view-${id}`).classList.add('hidden');
    document.getElementById(`tab-${id}`).classList.replace('text-emerald-400', 'text-slate-500');
  });
  document.getElementById(`view-${tabId}`).classList.remove('hidden');
  document.getElementById(`tab-${tabId}`).classList.replace('text-slate-500', 'text-emerald-400');
  currentTab = tabId;
  if (tabId === 'movimientos') renderizarHistorialMovimientos();
}

function triggerOpenModal(modalId) {
  execOpenModal(modalId);
  openModals.push(modalId);
  history.pushState({ tab: currentTab, openModals: [...openModals] }, '');
}

function triggerCloseModal(modalId) { history.back(); }

function execOpenModal(modalId) {
  const modal = document.getElementById(modalId);
  modal.classList.remove('hidden');
  setTimeout(() => { modal.classList.replace('modal-hidden', 'modal-visible'); }, 10);
}

function execCloseModal(modalId) {
  const modal = document.getElementById(modalId);
  modal.classList.replace('modal-visible', 'modal-hidden');
  setTimeout(() => modal.classList.add('hidden'), DURACION_CIERRE_MODAL_MS);
}
