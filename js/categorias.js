function aplicarCategorias(cat) {
  cat = Array.isArray(cat) ? cat : [];
  categoriasGlobales = cat;
  
  const sMov = document.getElementById("movCat");
  const sFil = document.getElementById("filtroCategoria");
  const lAdm = document.getElementById("lista-categorias-admin");
  
  sMov.innerHTML = ""; 
  sFil.innerHTML = `<option value="">Todas las Categorías</option>`; 
  lAdm.innerHTML = "";
  
  cat.forEach(c => {
    sMov.innerHTML += `<option value="${esc(c)}">${esc(c)}</option>`;
    sFil.innerHTML += `<option value="${esc(c)}">${esc(c)}</option>`;
    
    const isDefault = DEFAULT_CATEGORIES.includes(c);
    lAdm.innerHTML += `
      <div class="flex justify-between p-3 bg-slate-900 rounded-xl border border-slate-800 text-sm font-bold items-center">
        <span>${esc(c)}</span>
        ${isDefault ? 
          `<span class="text-[8px] bg-slate-950 text-slate-500 border border-slate-850 px-2 py-1 rounded">Sistema</span>` : 
          `<button data-nombre="${esc(c)}" onclick="eliminarCategoriaDrive(this.dataset.nombre)" class="text-rose-400 p-1 hover:bg-rose-500/10 rounded transition"><i class="fa-solid fa-trash text-xs"></i></button>`
        }
      </div>`;
  });
}

async function agregarNuevaCategoriaDrive() {
  const input = document.getElementById("catNuevaNombre");
  const nombre = input.value.trim();
  if (!nombre) return;

  if (categoriasGlobales.map(c => c.toLowerCase()).includes(nombre.toLowerCase())) {
    input.value = ""; 
    showToast("Esa categoría ya existe", "warning");
    return;
  }
  document.getElementById("status").innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Guardando`;
  try {
    await enviarAGoogle({ action: "addCategoria", Nombre: nombre });
    input.value = "";
    forzarSincronizacion();
  } catch(e) {}
}

async function eliminarCategoriaDrive(nombre) {
  const confirmacion = await showConfirm("¿Eliminar categoría?", `¿Eliminar "${nombre}" de tu Drive?`);
  if (!confirmacion) return;

  document.getElementById("status").innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Eliminando`;
  try {
    await enviarAGoogle({ action: "deleteCategoria", Nombre: nombre });
    forzarSincronizacion();
  } catch(e) {}
}
