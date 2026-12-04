/* Vel Arte: carrusel de fotos de la página de producto y selector de presentaciones,
   envases y extras (como en las tiendas: al elegir cambian la foto, el precio y la descripción). */
(function () {
  'use strict';
  var NS = window.VelArte || {};
  var etiquetaRef = document.querySelector('[data-referencia-etiqueta]');

  /* ---------- Carrusel: deslizar con el dedo (sin código) o con flechas y miniaturas ---------- */
  var pista = document.querySelector('[data-pista]');
  var fotos = pista ? Array.prototype.slice.call(pista.children) : [];
  var miniaturas = Array.prototype.slice.call(document.querySelectorAll('[data-indice]'));
  var cuenta = document.querySelector('[data-cuenta]');
  var actual = 0;

  function marcar(n) {
    actual = n;
    if (cuenta) cuenta.textContent = (n + 1) + ' / ' + fotos.length;
    miniaturas.forEach(function (b, i) {
      if (i === n) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
  }
  function ir(n, deGolpe) {
    if (!pista || !fotos.length) return;
    n = (n + fotos.length) % fotos.length;
    var calmado = deGolpe || (NS.reducirMovimiento && NS.reducirMovimiento());
    if (pista.scrollTo) pista.scrollTo({ left: fotos[n].offsetLeft - pista.offsetLeft, behavior: calmado ? 'auto' : 'smooth' });
    marcar(n);
  }
  function irAGrupo(grupo) {
    for (var i = 0; i < fotos.length; i++) {
      if (fotos[i].getAttribute('data-grupo') === grupo) { ir(i); return true; }
    }
    return false;
  }
  miniaturas.forEach(function (b) {
    b.addEventListener('click', function () { ir(Number(b.getAttribute('data-indice'))); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-mover]'), function (b) {
    b.addEventListener('click', function () { ir(actual + Number(b.getAttribute('data-mover'))); });
  });
  if (pista && pista.addEventListener) {
    var espera = null;
    pista.addEventListener('scroll', function () {
      clearTimeout(espera);
      espera = setTimeout(function () {
        var ancho = pista.clientWidth || 1;
        var n = Math.max(0, Math.min(fotos.length - 1, Math.round(pista.scrollLeft / ancho)));
        if (n !== actual) marcar(n);
      }, 80);
    });
  }
  var img = document.getElementById('galeria-img');
  var original = img ? { src: img.getAttribute('src'), alt: img.alt, completa: img.classList.contains('foto--completa') } : null;
  /* Envases sin foto propia en el carrusel: su foto reemplaza la primera, como antes. */
  function mostrarFoto(src, alt, completa, referencia) {
    if (!img) return;
    img.src = src;
    if (alt) img.alt = alt;
    img.classList.toggle('foto--completa', !!completa);
    if (etiquetaRef) etiquetaRef.hidden = !referencia;
  }

  /* ---------- Cantidad (la usan los dos botones) ---------- */
  var caja = document.querySelector('[data-opciones]');
  var botonAgregar = document.querySelector('.producto__acciones [data-add]');
  var idProducto = caja ? caja.getAttribute('data-producto') : botonAgregar ? botonAgregar.getAttribute('data-add') : null;
  var campoCantidad = document.querySelector('[data-cantidad]');
  var waProducto = document.querySelector('[data-wa-producto]');
  function cantidad() {
    var v = Math.floor(Number(campoCantidad ? campoCantidad.value : 1));
    return v >= 1 ? Math.min(999, v) : 1;
  }
  function actualizarWa(opciones, texto) {
    if (!waProducto || !NS.construirLinea || !NS.mensajePedido) return;
    var linea = NS.construirLinea(idProducto, opciones, texto);
    if (linea) waProducto.href = NS.waUrl(NS.mensajePedido([Object.assign(linea, { cantidad: cantidad() })]));
  }

  /* ---------- Envases y extras ---------- */
  if (!caja) {
    if (!idProducto) return;
    NS.leerEleccion = function (id) { return id === idProducto ? { cantidad: cantidad() } : null; };
    if (campoCantidad) {
      campoCantidad.addEventListener('input', function () { actualizarWa([], ''); });
      campoCantidad.addEventListener('change', function () { campoCantidad.value = String(cantidad()); });
      actualizarWa([], '');
    }
    return;
  }
  var base = caja.getAttribute('data-precio-base');
  base = base === '' ? null : Number(base);
  var total = caja.querySelector('[data-opcion-total]');
  var descripcion = caja.querySelector('[data-opcion-descripcion]');
  var zonaTexto = caja.querySelector('[data-texto-personal]');
  var campoTexto = zonaTexto ? zonaTexto.querySelector('input') : null;
  var etiquetaTexto = zonaTexto ? zonaTexto.querySelector('[data-texto-etiqueta]') : null;
  var pesos = NS.pesos || function (n) { return '$' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };

  function elegidas() {
    return Array.prototype.filter.call(caja.querySelectorAll('input[data-opcion]'), function (i) {
      return i.checked && i.getAttribute('data-opcion');
    });
  }

  function actualizar() {
    var sel = elegidas();
    var suma = 0, textos = [], pideTexto = null, foto = null, otra = null, precioBase = base;
    sel.forEach(function (i) {
      if (i.getAttribute('data-tipo-opcion') === 'miembro') {
        otra = i;
        precioBase = i.getAttribute('data-precio') === '' ? null : Number(i.getAttribute('data-precio'));
      } else suma += Number(i.getAttribute('data-precio')) || 0;
      if (i.getAttribute('data-descripcion')) textos.push(i.getAttribute('data-descripcion'));
      if (i.getAttribute('data-pide-texto') === '1' && !pideTexto) pideTexto = i;
      if (i.type === 'radio' && i.getAttribute('data-foto')) foto = i;
    });
    if (total) total.textContent = precioBase == null ? 'A cotizar' + (suma ? ' + ' + pesos(suma) + ' del envase' : '') : pesos(precioBase + suma);
    if (descripcion) descripcion.textContent = textos.join(' · ');
    if (zonaTexto) {
      zonaTexto.hidden = !pideTexto;
      if (pideTexto && etiquetaTexto) etiquetaTexto.textContent = pideTexto.getAttribute('data-etiqueta-texto') || '¿Qué nombre o frase va?';
    }
    if (foto) {
      ir(0, true);
      mostrarFoto(foto.getAttribute('data-foto'), document.title.split(' | ')[0] + ' — ' + foto.getAttribute('data-nombre'),
        foto.getAttribute('data-referencia') === '1', foto.getAttribute('data-referencia') === '1');
    } else {
      if (original) mostrarFoto(original.src, original.alt, original.completa, false);
      var marcada = caja.querySelector('input[name="presentacion"]:checked');
      if (marcada) irAGrupo(otra ? otra.getAttribute('data-opcion') : '');
    }
    actualizarWa(sel.map(function (i) { return i.getAttribute('data-opcion'); }), campoTexto ? campoTexto.value : '');
  }

  /* Lo que lee «Añadir a mi pedido» (pedido.js) */
  NS.leerEleccion = function (id) {
    if (id !== idProducto) return null;
    var sel = elegidas();
    var pide = sel.filter(function (i) { return i.getAttribute('data-pide-texto') === '1'; })[0];
    var texto = campoTexto ? campoTexto.value.trim() : '';
    if (pide && !texto) {
      return { error: 'Escribe el nombre o la frase para «' + pide.getAttribute('data-nombre') + '».', foco: campoTexto };
    }
    return {
      cantidad: cantidad(),
      opciones: sel.map(function (i) { return i.getAttribute('data-opcion'); }),
      texto: pide ? texto : '',
      detalle: sel.map(function (i) { return i.getAttribute('data-nombre'); }).join(' + ')
    };
  };

  /* La dirección de una presentación (o ?opcion=) la deja marcada al entrar. */
  var pre = caja.getAttribute('data-preseleccion');
  if (pre) {
    var radio = caja.querySelector('input[data-opcion="' + pre + '"]');
    if (radio && !radio.disabled) radio.checked = true;
  }
  caja.addEventListener('change', actualizar);
  if (campoTexto) campoTexto.addEventListener('input', actualizar);
  if (campoCantidad) {
    campoCantidad.addEventListener('input', actualizar);
    campoCantidad.addEventListener('change', function () { campoCantidad.value = String(cantidad()); });
  }
  actualizar();
})();
