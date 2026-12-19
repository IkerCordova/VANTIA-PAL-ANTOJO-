/* Chromatic Ink · interacción. Sin dependencias: todo funciona sin JS salvo filtros, visor y cotizador. */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const WA = document.documentElement.dataset.wa;

  // ── Encabezado: fondo al hacer scroll ─────────────────────────────────────
  const top = $('[data-top]');
  const alScroll = () => top.classList.toggle('top-solido', window.scrollY > 24);
  window.addEventListener('scroll', alScroll, { passive: true });
  alScroll();

  // ── Menú en celular ───────────────────────────────────────────────────────
  const menuBtn = $('[data-menu-btn]');
  const menu = $('[data-menu]');
  const fondo = [$('main'), $('footer'), $('[data-wa-flota]')].filter(Boolean);
  const abrirMenu = (abrir) => {
    menuBtn.setAttribute('aria-expanded', String(abrir));
    $('.sr-only', menuBtn).textContent = abrir ? 'Cerrar menú' : 'Abrir menú';
    menu.hidden = !abrir;
    document.documentElement.classList.toggle('menu-abierto', abrir);
    document.body.classList.toggle('sin-scroll', abrir);
    fondo.forEach((el) => (el.inert = abrir));
    if (abrir) $('a', menu).focus();
  };
  menuBtn.addEventListener('click', () => abrirMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => e.target.closest('a') && abrirMenu(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') {
      abrirMenu(false);
      menuBtn.focus();
    }
  });
  window.matchMedia('(min-width: 1100px)').addEventListener('change', (e) => e.matches && abrirMenu(false));

  // ── Galería: filtros por estilo y por artista ─────────────────────────────
  const galeria = $('[data-galeria]');
  const filtros = $('[data-filtros]');
  if (galeria && filtros) {
    const activo = { estilo: '', artista: '' };
    const cuenta = $('[data-cuenta]');
    const cuentaTxt = $('[data-cuenta-txt]');
    const vacio = $('[data-vacio]');
    const aplicar = () => {
      let reales = 0;
      $$('.pz', galeria).forEach((li) => {
        const ok =
          (!activo.estilo || li.dataset.estilos.split(' ').includes(activo.estilo)) &&
          (!activo.artista || li.dataset.artista === activo.artista);
        li.hidden = !ok;
        if (ok && !li.classList.contains('pz-hueco')) reales++;
      });
      $$('[data-filtro]', filtros).forEach((b) => b.setAttribute('aria-pressed', String(activo[b.dataset.filtro] === b.dataset.valor)));
      cuenta.textContent = reales;
      cuentaTxt.textContent = reales === 1 ? 'pieza' : 'piezas';
      vacio.hidden = reales > 0;
    };
    filtros.addEventListener('click', (e) => {
      const b = e.target.closest('[data-filtro]');
      if (!b) return;
      activo[b.dataset.filtro] = b.dataset.valor;
      aplicar();
    });
    // Las tarjetas de estilos llevan a la galería ya filtrada.
    $$('[data-ir-estilo]').forEach((a) =>
      a.addEventListener('click', () => {
        activo.estilo = a.dataset.irEstilo;
        activo.artista = '';
        aplicar();
      }),
    );
  }

  // ── Visor de fotos ────────────────────────────────────────────────────────
  const visor = $('[data-visor]');
  if (visor && typeof visor.showModal === 'function') {
    const img = $('[data-visor-img]', visor);
    const txt = $('[data-visor-txt]', visor);
    const num = $('[data-visor-n]', visor);
    let lista = [];
    let i = 0;
    const mostrar = (k) => {
      i = (k + lista.length) % lista.length;
      const b = lista[i];
      img.src = b.dataset.full;
      img.alt = b.dataset.alt;
      const t = document.createElement('strong');
      t.textContent = b.dataset.titulo;
      txt.replaceChildren(t, document.createTextNode(b.dataset.meta));
      num.textContent = `${i + 1} / ${lista.length}`;
      const varias = lista.length > 1;
      $('[data-visor-ant]', visor).hidden = !varias;
      $('[data-visor-sig]', visor).hidden = !varias;
    };
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-pieza]');
      if (!b) return;
      lista = $$('[data-pieza]').filter((x) => !x.closest('[hidden]'));
      mostrar(lista.indexOf(b));
      visor.showModal();
      document.body.classList.add('sin-scroll');
    });
    visor.addEventListener('close', () => document.body.classList.remove('sin-scroll'));
    $('[data-visor-ant]', visor).addEventListener('click', () => mostrar(i - 1));
    $('[data-visor-sig]', visor).addEventListener('click', () => mostrar(i + 1));
    $('[data-visor-cerrar]', visor).addEventListener('click', () => visor.close());
    visor.addEventListener('click', (e) => e.target === visor && visor.close());
    visor.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') mostrar(i - 1);
      if (e.key === 'ArrowRight') mostrar(i + 1);
    });
    // Deslizar con el dedo.
    let x0 = null;
    visor.addEventListener('touchstart', (e) => (x0 = e.touches[0].clientX), { passive: true });
    visor.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50 && lista.length > 1) mostrar(i + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }

  // ── Cotizador → WhatsApp ──────────────────────────────────────────────────
  const form = $('[data-cotiza]');
  if (form) {
    const prev = $('[data-prev]');
    const error = $('[data-error]');
    const fotoInput = $('[data-foto]', form);
    const fotoVer = $('[data-foto-ver]', form);
    const fotoVerInicial = fotoVer.innerHTML;
    const GUARDA = 'chromatic-cotiza';
    const textos = ['nombre', 'idea', 'zona', 'alto', 'ancho', 'color', 'ciudad', 'artista'];

    const val = (n) => {
      const el = form.elements[n];
      if (!el) return '';
      return (el instanceof RadioNodeList ? el.value : el.value || '').trim();
    };
    const tamano = () => {
      const a = val('alto');
      const b = val('ancho');
      if (a && b) return `${a} × ${b} cm`;
      if (a || b) return `${a || b} cm aprox.`;
      return '';
    };
    const mensaje = () => {
      const f = fotoInput.files && fotoInput.files[0];
      return [
        '¡Hola Chromatic Ink! 👋 Quiero cotizar un tatuaje.',
        '',
        `*Nombre:* ${val('nombre') || '…'}`,
        `*Idea:* ${val('idea') || '…'}`,
        `*Zona:* ${val('zona') || '…'}`,
        `*Tamaño:* ${tamano() || '…'}`,
        `*Color:* ${val('color') || '…'}`,
        `*Ciudad:* ${val('ciudad') || '…'}`,
        val('artista') ? `*Artista:* ${val('artista')}` : null,
        '',
        f ? '📎 Ahorita les mando mi foto de referencia por aquí.' : 'Sin foto de referencia por ahora.',
      ]
        .filter((l) => l !== null)
        .join('\n');
    };
    const escapar = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const pintar = () => {
      prev.innerHTML = escapar(mensaje()).replace(/\*([^*\n]+)\*/g, '<strong>$1</strong>');
    };

    // Errores por campo.
    const REQ = {
      nombre: 'Dinos tu nombre.',
      idea: 'Cuéntanos tu idea, aunque sea en corto.',
      zona: 'Elige la zona del cuerpo.',
      tamano: 'Pon al menos una medida aproximada en cm.',
      color: 'Elige a color, en negro o "no sé".',
      ciudad: 'Elige Tepic o Guadalajara.',
    };
    const contenedor = (n) => (n === 'tamano' ? form.elements.alto.closest('.campo') : (form.elements[n][0] || form.elements[n]).closest('.campo'));
    const marcar = (n, msg) => {
      const c = contenedor(n);
      let p = $('.campo-err', c);
      const campos = n === 'tamano' ? [form.elements.alto, form.elements.ancho] : form.elements[n] instanceof RadioNodeList ? [...form.elements[n]] : [form.elements[n]];
      if (msg) {
        if (!p) {
          p = document.createElement('p');
          p.className = 'campo-err';
          p.id = `err-${n}`;
          c.append(p);
        }
        p.textContent = msg;
      } else if (p) p.remove();
      campos.forEach((el) => {
        if (el.type === 'radio') {
          el.closest('.opciones').classList.toggle('invalido', !!msg);
          if (msg) el.setAttribute('aria-describedby', `err-${n}`);
          else el.removeAttribute('aria-describedby');
          return;
        }
        el.setAttribute('aria-invalid', String(!!msg));
        const ayuda = el.getAttribute('aria-describedby')?.split(' ').filter((x) => !x.startsWith('err-')) || [];
        if (msg) ayuda.push(`err-${n}`);
        if (ayuda.length) el.setAttribute('aria-describedby', ayuda.join(' '));
        else el.removeAttribute('aria-describedby');
      });
    };
    const validar = () => {
      const faltan = Object.keys(REQ).filter((n) => !(n === 'tamano' ? tamano() : val(n)));
      Object.keys(REQ).forEach((n) => marcar(n, faltan.includes(n) ? REQ[n] : ''));
      return faltan;
    };

    // Guardar lo escrito por si cierran la pestaña.
    try {
      const g = JSON.parse(sessionStorage.getItem(GUARDA) || '{}');
      textos.forEach((n) => {
        const el = form.elements[n];
        if (!el || !g[n]) return;
        if (el instanceof RadioNodeList) [...el].forEach((r) => (r.checked = r.value === g[n]));
        else el.value = g[n];
      });
    } catch {}
    const guardar = () => {
      try {
        sessionStorage.setItem(GUARDA, JSON.stringify(Object.fromEntries(textos.map((n) => [n, val(n)]))));
      } catch {}
    };

    let intentado = false;
    form.addEventListener('input', () => {
      pintar();
      guardar();
      if (intentado) validar();
    });
    form.addEventListener('change', () => {
      pintar();
      guardar();
      if (intentado) validar();
    });

    fotoInput.addEventListener('change', () => {
      const f = fotoInput.files && fotoInput.files[0];
      if (!f) {
        fotoVer.innerHTML = fotoVerInicial;
        return;
      }
      const im = document.createElement('img');
      im.alt = '';
      im.src = URL.createObjectURL(f);
      const s = document.createElement('span');
      s.textContent = `${f.name} · Cambiar`;
      fotoVer.replaceChildren(im, s);
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      intentado = true;
      const faltan = validar();
      if (faltan.length) {
        error.hidden = false;
        error.textContent = faltan.length === 1 ? 'Te falta un dato para armar tu mensaje.' : `Te faltan ${faltan.length} datos para armar tu mensaje.`;
        const primero = faltan[0] === 'tamano' ? form.elements.alto : form.elements[faltan[0]][0] || form.elements[faltan[0]];
        primero.focus();
        return;
      }
      error.hidden = true;
      const url = `https://wa.me/${WA}?text=${encodeURIComponent(mensaje())}`;
      const w = window.open(url, '_blank');
      if (w) w.opener = null;
      else window.location.href = url;
    });
    pintar();
  }

  // ── Mapa: se carga solo si lo piden (ahorra datos y no rastrea de entrada) ─
  const mapa = $('[data-mapa]');
  if (mapa) {
    $('[data-mapa-btn]', mapa).addEventListener('click', () => {
      const f = document.createElement('iframe');
      f.src = mapa.dataset.src;
      f.title = 'Mapa: Chromatic Ink en Tepic';
      f.loading = 'lazy';
      f.referrerPolicy = 'no-referrer-when-downgrade';
      f.allowFullscreen = true;
      mapa.replaceChildren(f);
    });
  }
})();
