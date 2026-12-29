// ---------- Sesión (usuario + contraseña) ----------
function getSession() {
  return localStorage.getItem('fluxi_session') || '';
}

function getNombre() {
  return localStorage.getItem('fluxi_nombre') || '';
}

function actualizarNombreSesion() {
  const el = document.getElementById('sesion-nombre');
  if (el) el.innerText = getNombre() ? '(' + getNombre() + ')' : '';
}

let _loginPendiente = null;

// Muestra la pantalla de acceso si no hay sesión; devuelve una Promise con la sesión.
function pedirLogin(mensajeError = '') {
  if (getSession()) return Promise.resolve(getSession());
  if (_loginPendiente) return _loginPendiente.promise;

  let resolver;
  const promise = new Promise((r) => { resolver = r; });
  _loginPendiente = { promise, resolver };

  const usuario = document.getElementById('loginUsuario');
  const pass = document.getElementById('loginPassword');
  const err = document.getElementById('loginError');
  usuario.value = localStorage.getItem('fluxi_usuario') || '';
  pass.value = '';
  pass.type = 'password';
  document.getElementById('loginToggle').innerText = 'Ver';
  err.innerText = mensajeError;
  err.classList.toggle('hidden', !mensajeError);
  document.getElementById('login-overlay').classList.remove('hidden');
  setTimeout(() => (usuario.value ? pass : usuario).focus(), 50);
  return promise;
}

function cerrarLogin() {
  document.getElementById('login-overlay').classList.add('hidden');
  actualizarNombreSesion();
  if (_loginPendiente) {
    _loginPendiente.resolver(getSession());
    _loginPendiente = null;
  }
}

async function iniciarSesion(usuario, password) {
  if (!navigator.onLine) throw new Error('Sin conexión a internet');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIEMPO_ESPERA_MS);
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'login', usuario, password }),
      signal: ctrl.signal
    });
    if (!res.ok) throw new Error('Error de red (' + res.status + ')');
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    // Si entra otra persona en este dispositivo, no mostrar datos guardados de la anterior
    if (localStorage.getItem('fluxi_usuario') !== data.usuario) localStorage.removeItem('fluxi_cache');
    localStorage.setItem('fluxi_session', data.session);
    localStorage.setItem('fluxi_usuario', data.usuario);
    localStorage.setItem('fluxi_nombre', data.nombre || data.usuario);
    return data;
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('Tiempo de espera agotado');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function cerrarSesion() {
  ['fluxi_session', 'fluxi_nombre', 'fluxi_cache'].forEach((k) => localStorage.removeItem(k));
  location.reload();
}

document.addEventListener('DOMContentLoaded', () => {
  actualizarNombreSesion();
  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const usuario = document.getElementById('loginUsuario').value.trim();
    const pass = document.getElementById('loginPassword');
    const btn = document.getElementById('loginBtn');
    const err = document.getElementById('loginError');
    if (!usuario || !pass.value) return;
    btn.disabled = true;
    btn.innerText = 'Entrando...';
    err.classList.add('hidden');
    try {
      await iniciarSesion(usuario, pass.value);
      cerrarLogin();
    } catch (ex) {
      err.innerText = ex.message;
      err.classList.remove('hidden');
      pass.value = '';
      pass.focus();
    } finally {
      btn.disabled = false;
      btn.innerText = 'Entrar';
    }
  });
  document.getElementById('loginToggle').addEventListener('click', () => {
    const input = document.getElementById('loginPassword');
    const ver = input.type === 'password';
    input.type = ver ? 'text' : 'password';
    document.getElementById('loginToggle').innerText = ver ? 'Ocultar' : 'Ver';
  });
});
