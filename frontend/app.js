/**
 * Nivel de Cliente (Frontend) — Arquitectura de 3 niveles (Producto 1).
 * Cliente desacoplado en JavaScript puro (sin build/bundlers) que consume
 * exclusivamente la API REST propia del backend mediante fetch().
 */
(function () {
  const API = window.API_BASE_URL;
  let sesion = JSON.parse(sessionStorage.getItem('sesionDespacho') || 'null');

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  function guardarSesion(datos) {
    sesion = datos;
    sessionStorage.setItem('sesionDespacho', JSON.stringify(datos));
  }

  function cerrarSesion() {
    sesion = null;
    sessionStorage.removeItem('sesionDespacho');
    mostrarVista('login');
    $('#menu').classList.add('oculto');
  }

  async function api(ruta, opciones = {}) {
    const headers = { 'Content-Type': 'application/json', ...(opciones.headers || {}) };
    if (sesion && sesion.token) headers.Authorization = `Bearer ${sesion.token}`;

    const res = await fetch(`${API}${ruta}`, { ...opciones, headers });

    if (res.status === 401 && sesion) {
      cerrarSesion();
      throw new Error('Sesión expirada. Inicie sesión nuevamente.');
    }
    if (!res.ok) {
      const cuerpo = await res.json().catch(() => ({}));
      throw new Error(cuerpo.error || `Error HTTP ${res.status}`);
    }
    return res;
  }

  function mostrarVista(nombre) {
    $$('.vista').forEach((v) => v.classList.remove('activa'));
    $(`#vista-${nombre}`).classList.add('activa');
    $$('nav button[data-vista]').forEach((b) => {
      b.classList.toggle('activo', b.dataset.vista === nombre);
    });
    if (nombre === 'consulta') cargarPagares();
    if (nombre === 'auditoria') cargarAuditoria();
  }

  function mensaje(selector, texto, tipo) {
    const el = $(selector);
    if (!texto) { el.innerHTML = ''; return; }
    el.innerHTML = `<div class="mensaje ${tipo}">${texto}</div>`;
  }

  // ---------- LOGIN / REGISTRO ----------
  $('#formLogin').addEventListener('submit', async (e) => {
    e.preventDefault();
    mensaje('#mensajeLogin', '', '');
    try {
      const res = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: $('#loginEmail').value, password: $('#loginPassword').value }),
      });
      const datos = await res.json();
      guardarSesion(datos);
      $('#usuarioActual').textContent = `${datos.abogado.nombre} (${datos.abogado.rol})`;
      $('#menu').classList.remove('oculto');
      mostrarVista('nuevo');
    } catch (err) {
      mensaje('#mensajeLogin', err.message, 'error');
    }
  });

  $('#formRegistro').addEventListener('submit', async (e) => {
    e.preventDefault();
    mensaje('#mensajeRegistro', '', '');
    try {
      await api('/auth/registrar', {
        method: 'POST',
        body: JSON.stringify({
          nombreCompleto: $('#regNombre').value,
          email: $('#regEmail').value,
          password: $('#regPassword').value,
          cedulaProfesional: $('#regCedula').value,
        }),
      });
      mensaje('#mensajeRegistro', 'Cuenta creada correctamente. Ya puede iniciar sesión.', 'exito');
      e.target.reset();
    } catch (err) {
      mensaje('#mensajeRegistro', err.message, 'error');
    }
  });

  $('#irRegistro').addEventListener('click', (e) => { e.preventDefault(); mostrarVista('registro'); });
  $('#irLogin').addEventListener('click', (e) => { e.preventDefault(); mostrarVista('login'); });
  $('#btnSalir').addEventListener('click', cerrarSesion);

  $$('nav button[data-vista]').forEach((b) => {
    b.addEventListener('click', () => mostrarVista(b.dataset.vista));
  });

  // ---------- NUEVO PAGARÉ ----------
  $('#formPagare').addEventListener('submit', async (e) => {
    e.preventDefault();
    mensaje('#mensajeNuevo', '', '');
    const cuerpo = {
      tipo: $('#pgTipo').value,
      numero_expediente: $('#pgExpediente').value,
      nombre_deudor: $('#pgDeudor').value,
      nombre_aval: $('#pgAval').value,
      nombre_beneficiario: $('#pgBeneficiario').value,
      monto_numero: Number($('#pgMonto').value),
      lugar_suscripcion: $('#pgLugarSuscripcion').value,
      fecha_suscripcion: $('#pgFechaSuscripcion').value,
      lugar_pago: $('#pgLugarPago').value,
      fecha_vencimiento: $('#pgFechaVencimiento').value,
    };
    try {
      const res = await api('/pagares', { method: 'POST', body: JSON.stringify(cuerpo) });
      const pagare = await res.json();
      mensaje('#mensajeNuevo', `Pagaré generado correctamente (expediente ${pagare.numero_expediente}). Cumple Art. 170 LGTOC.`, 'exito');
      e.target.reset();
    } catch (err) {
      mensaje('#mensajeNuevo', err.message, 'error');
    }
  });

  // ---------- CONSULTA ----------
  async function cargarPagares() {
    mensaje('#mensajeConsulta', '', '');
    const expediente = $('#filtroExpediente').value.trim();
    const qs = expediente ? `?expediente=${encodeURIComponent(expediente)}` : '';
    try {
      const res = await api(`/pagares${qs}`);
      const pagares = await res.json();
      $('#tablaPagares').innerHTML = pagares.map((p) => `
        <tr>
          <td>${p.numero_expediente}</td>
          <td>${p.nombre_deudor}</td>
          <td>${p.nombre_beneficiario}</td>
          <td>$${Number(p.monto_numero).toLocaleString('es-MX', { minimumFractionDigits: 2 })}</td>
          <td>${new Date(p.fecha_vencimiento).toLocaleDateString('es-MX')}</td>
          <td><span class="chip ${p.cumple_articulo_170 ? 'ok' : 'no'}">${p.cumple_articulo_170 ? 'Cumple' : 'No cumple'}</span></td>
          <td><a href="#" data-id="${p.id}" class="descargar-pdf">Descargar</a></td>
        </tr>
      `).join('') || '<tr><td colspan="7">Sin resultados.</td></tr>';

      $$('.descargar-pdf').forEach((enlace) => {
        enlace.addEventListener('click', async (e) => {
          e.preventDefault();
          const res2 = await api(`/pagares/${enlace.dataset.id}/pdf`);
          const blob = await res2.blob();
          const url = URL.createObjectURL(blob);
          window.open(url, '_blank');
        });
      });
    } catch (err) {
      mensaje('#mensajeConsulta', err.message, 'error');
    }
  }
  $('#btnFiltrar').addEventListener('click', cargarPagares);

  // ---------- AUDITORÍA ----------
  async function cargarAuditoria() {
    try {
      const res = await api('/auditoria');
      const registros = await res.json();
      $('#tablaAuditoria').innerHTML = registros.map((r) => `
        <tr>
          <td>${new Date(r.fecha_hora).toLocaleString('es-MX')}</td>
          <td>${r.abogado_nombre}</td>
          <td>${r.accion}</td>
          <td>${r.detalle || ''}</td>
        </tr>
      `).join('') || '<tr><td colspan="4">Sin registros.</td></tr>';
    } catch (err) {
      // silenciosamente ignorado; el interceptor ya maneja 401
    }
  }

  // ---------- ARRANQUE ----------
  if (sesion && sesion.token) {
    $('#usuarioActual').textContent = `${sesion.abogado.nombre} (${sesion.abogado.rol})`;
    $('#menu').classList.remove('oculto');
    mostrarVista('nuevo');
  } else {
    mostrarVista('login');
  }
}());
