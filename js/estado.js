const API_URL = "https://script.google.com/macros/s/AKfycbzLGGfpNA-0RBfwHnagtXCNhSIPzAeipYxw_BQzOw0R3soqvlYQuwpaW7xOWROYEAoL/exec";

let currentTab = 'dashboard';

let openModals = [];

let cuentasGlobales = [];

let movimientosGlobales = [];

let categoriasGlobales = [];

let dashboardGlobal = {};

let desgloseAbierto = false;

let miGrafico = null;

let miGraficoCategorias = null;

const DEFAULT_CATEGORIES = [
  "Alimentación", "Transporte", "Cuentas Fijas", "Ocio", "Salud", "Ahorro", "Otros"
];

const _fmt = {
  CLP: new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }),
  USD: new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'USD' })
};
