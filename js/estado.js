const API_URL = "https://script.google.com/macros/s/AKfycbwp45coW6Ix2LsEN9yFTnb8qMetfKkOd19f7y65iEIa0z_PqVcrsH22dxl8SKWueTwR/exec";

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
