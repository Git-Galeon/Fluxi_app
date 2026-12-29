// Toda comunicación con el backend pasa por aquí (lecturas y escrituras, con token y timeout)
async function llamarAPI(payload, timeoutMs = TIEMPO_ESPERA_MS) {
  const session = await pedirLogin();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...payload, session }),
      signal: ctrl.signal
    });
    if (!res.ok) throw new Error('Error de red (' + res.status + ')');
    const data = await res.json();
    if (data && data.error) {
      if (data.error === 'No autorizado') localStorage.removeItem('fluxi_session');
      throw new Error(data.error);
    }
    return data;
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('Tiempo de espera agotado');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

let enviando = false;

async function enviarAGoogle(payload) {
  if (enviando) throw new Error("Operación en curso");
  if (!navigator.onLine) {
    showToast("Sin conexión. Conéctate a internet para poder operar.", "error");
    throw new Error("Offline");
  }
  enviando = true;
  try {
    await llamarAPI(payload);
    showToast("Sincronizado con Drive", "success");
  } catch (err) {
    document.getElementById("status").innerHTML = `<i class="fa-solid fa-triangle-exclamation text-rose-400"></i> Error`;
    showToast("Error de Sincronización: " + err.message, "error");
    throw err;
  } finally {
    enviando = false;
  }
}
