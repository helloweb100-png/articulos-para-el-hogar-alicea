/* =====================================================================
   Artículos para el Hogar ALICEA — «La lumbre de tu casa»
   Vanilla JS · sin librerías · cada módulo aislado con try/catch
   ===================================================================== */
(function () {
  'use strict';

  /* ---------- Número de WhatsApp (único lugar) ---------- */
  const WHATSAPP = "7444578118";

  /* ---------- Utilidades ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (rm) root.classList.add('rm');
  const fine = window.matchMedia('(pointer: fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => 1 - Math.pow(1 - t, 3);
  const safe = fn => { try { fn(); } catch (e) { if (window.console) console.warn(e); } };
  const waUrl = msg => 'https://wa.me/52' + WHATSAPP + '?text=' + encodeURIComponent(msg);

  /* ---------- Motor de scroll: un solo rAF ---------- */
  const tareas = [];
  let pendiente = false;
  let medir = function () {};
  function programar() {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(function () {
      pendiente = false;
      tareas.forEach(safe.bind(null));
    });
  }
  // safe espera una función: envolvemos para pasar cada tarea
  const _ejecuta = tareas.forEach;
  tareas.forEach = function (cb) { _ejecuta.call(tareas, function (f) { cb(f); }); };
  window.addEventListener('scroll', programar, { passive: true });
  window.addEventListener('resize', function () { safe(medir); programar(); });

  function progreso(el) {
    const r = el.getBoundingClientRect();
    const total = r.height - window.innerHeight;
    if (total <= 0) return r.top < 0 ? 1 : 0;
    return clamp(-r.top / total);
  }

  /* ---------- Revelado con IntersectionObserver + respaldo por geometría ---------- */
  function revelar(els, cls, frac) {
    frac = frac || 0.9;
    const pend = new Set(els);
    const go = el => { if (!pend.has(el)) return; pend.delete(el); el.classList.add(cls); };
    const geo = () => {
      pend.forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * frac && r.bottom > 0) go(el);
      });
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) { go(e.target); io.unobserve(e.target); }
      }), { threshold: 0.1, rootMargin: '0px 0px -8% 0px' });
      els.forEach(e => io.observe(e));
    }
    tareas.push(geo);
    setTimeout(geo, 2000);
    setTimeout(geo, 3500);
    geo();
  }

  /* ---------- Hora de México ---------- */
  function mxAhora() {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Mexico_City', hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: false, weekday: 'short' });
    const o = {};
    f.formatToParts(new Date()).forEach(p => { o[p.type] = p.value; });
    const dias = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
    const h = parseInt(o.hour, 10) % 24;
    return { h: h, m: o.minute, s: o.second, dia: dias[o.weekday] || 0, abierto: h >= 9 && h < 18 };
  }
  const dos = n => String(n).padStart(2, '0');

  /* =====================================================================
     CANVAS: HORNILLA (hero y cierre)
     ===================================================================== */
  function Hornilla(canvas, opts) {
    const ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return null;
    const o = Object.assign({ fijo: null, chispas: 110 }, opts || {});
    const N = 48;
    let W = 0, dpr = 1, raf = 0, ultimo = 0, t = Math.random() * 10;
    let visible = true, corriendo = false;
    let meta = o.fijo !== null ? o.fijo : 0.7;
    let inten = o.fijo !== null ? o.fijo : 0;
    let ign = o.fijo !== null ? 1 : 0;
    let ignInicio = -1;
    let esperaIgnicion = o.fijo === null;
    const sparks = [];
    let acumula = 0;
    const colores = ['255,106,43', '242,181,68', '111,180,255', '207,234,255'];

    function medirCanvas() {
      const movil = window.innerWidth < 700;
      dpr = Math.min(window.devicePixelRatio || 1, movil ? 1.5 : 2);
      W = canvas.clientWidth || 300;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(W * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function nace(burst) {
      const a = Math.random() * Math.PI * 2;
      const max = 1.5 + Math.random() * 2;
      sparks.push({
        a: a, r: W * 0.27, vr: W * (0.05 + Math.random() * 0.09), va: (Math.random() - 0.3) * 0.5,
        vida: burst ? Math.random() * 0.3 : 0, max: max, c: colores[(Math.random() * colores.length) | 0],
        s: W * (0.0025 + Math.random() * 0.004)
      });
    }

    function dibuja(now) {
      const cx = W / 2;
      ctx.clearRect(0, 0, W, W);
      ctx.globalCompositeOperation = 'source-over';
      const respira = 1 + 0.08 * Math.sin(t * 1.6);

      // resplandor
      if (inten > 0.01) {
        const g = ctx.createRadialGradient(cx, cx, 0, cx, cx, W * 0.5 * respira);
        g.addColorStop(0, 'rgba(30,91,255,' + (0.38 * inten) + ')');
        g.addColorStop(0.5, 'rgba(30,91,255,' + (0.13 * inten) + ')');
        g.addColorStop(1, 'rgba(30,91,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, W);
      }

      // anillo exterior metálico
      ctx.lineWidth = W * 0.022;
      ctx.strokeStyle = '#2A3040';
      ctx.beginPath(); ctx.arc(cx, cx, W * 0.455, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255,255,255,.1)';
      ctx.beginPath(); ctx.arc(cx, cx, W * 0.468, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cx, W * 0.442, 0, Math.PI * 2); ctx.stroke();

      // marcas de dial (giran 60 s/vuelta)
      const rot = (t * Math.PI * 2) / 60;
      ctx.save();
      ctx.translate(cx, cx);
      ctx.rotate(rot);
      ctx.strokeStyle = 'rgba(237,234,227,.4)';
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2;
        const largo = i % 5 === 0 ? W * 0.018 : W * 0.009;
        ctx.lineWidth = i % 5 === 0 ? 1.8 : 1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * W * 0.4, Math.sin(a) * W * 0.4);
        ctx.lineTo(Math.cos(a) * (W * 0.4 + largo), Math.sin(a) * (W * 0.4 + largo));
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(207,234,255,.7)';
      ctx.font = '500 ' + Math.max(8, W * 0.02) + 'px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ['APAG', 'MIN', 'MAX'].forEach((txt, k) => {
        const a = (k / 3) * Math.PI * 2 - Math.PI / 2;
        ctx.save();
        ctx.rotate(a + Math.PI / 2);
        ctx.fillText(txt, 0, -W * 0.372);
        ctx.restore();
      });
      ctx.restore();

      // cabeza del quemador
      const hd = ctx.createRadialGradient(cx, cx, 0, cx, cx, W * 0.33);
      hd.addColorStop(0, '#141926'); hd.addColorStop(1, '#0a0d15');
      ctx.fillStyle = hd;
      ctx.beginPath(); ctx.arc(cx, cx, W * 0.325, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1d2433'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cx, W * 0.325, 0, Math.PI * 2); ctx.stroke();

      // anillo interior con 12 ranuras
      ctx.fillStyle = '#05070c';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.1;
        ctx.save();
        ctx.translate(cx + Math.cos(a) * W * 0.17, cx + Math.sin(a) * W * 0.17);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillRect(-W * 0.006, -W * 0.02, W * 0.012, W * 0.04);
        ctx.restore();
      }
      ctx.strokeStyle = '#242c3d'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(cx, cx, W * 0.1, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cx, W * 0.23, 0, Math.PI * 2); ctx.stroke();

      // puertos y llamas
      const Rp = W * 0.27;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2 - Math.PI / 2;
        const px = cx + Math.cos(a) * Rp, py = cx + Math.sin(a) * Rp;
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#1b2232';
        ctx.beginPath(); ctx.arc(px, py, W * 0.0055, 0, Math.PI * 2); ctx.fill();
        const enc = clamp(ign * N - i, 0, 1);
        if (inten > 0.01 && enc > 0) {
          const ruido = (Math.sin(t * 7 + i * 1.7) + Math.sin(t * 11 + i * 2.9) + Math.sin(t * 4.3 + i * 0.7)) / 3;
          const n01 = (ruido + 1) / 2;
          const largo = (0.10 + 0.07 * inten * n01) * (W * 0.5) * (0.35 + 0.65 * inten) * enc;
          const ancho = W * 0.0115 * (0.7 + 0.3 * inten);
          ctx.globalCompositeOperation = 'lighter';
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(a);
          ctx.translate(largo * 0.42, 0);
          ctx.scale(largo * 0.6, ancho);
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
          g.addColorStop(0, '#CFEAFF');
          g.addColorStop(0.4, '#3D7BFF');
          g.addColorStop(1, 'rgba(30,91,255,0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }

      // chispas
      ctx.globalCompositeOperation = 'lighter';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        const al = Math.pow(1 - s.vida / s.max, 1.3);
        const x = cx + Math.cos(s.a) * s.r, y = cx + Math.sin(s.a) * s.r;
        ctx.fillStyle = 'rgba(' + s.c + ',' + (al * 0.9).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(x, y, s.s * (0.6 + al * 0.6), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    function actualiza(dt, now) {
      t += dt;
      if (esperaIgnicion && ignInicio >= 0) {
        const k = clamp((now - ignInicio) / 1200);
        ign = ease(k);
        inten = meta * ease(k);
        if (k >= 1) esperaIgnicion = false;
      } else if (!esperaIgnicion) {
        ign = 1;
        const objetivo = o.fijo !== null ? o.fijo : meta;
        inten += (objetivo - inten) * Math.min(1, dt * 4);
      } else {
        inten = 0; ign = 0;
      }
      acumula += (o.chispas * inten / 2.5) * dt;
      while (acumula >= 1) { acumula -= 1; if (sparks.length < o.chispas * 1.4) nace(false); }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.vida += dt;
        s.r += s.vr * dt;
        s.a += s.va * dt;
        if (s.vida >= s.max) sparks.splice(i, 1);
      }
    }

    function bucle(now) {
      raf = 0;
      if (!corriendo) return;
      const dt = Math.min(0.05, (now - ultimo) / 1000 || 0.016);
      ultimo = now;
      actualiza(dt, now);
      dibuja(now);
      raf = requestAnimationFrame(bucle);
    }
    function inicia() {
      if (rm || corriendo || !visible || document.hidden) return;
      corriendo = true; ultimo = performance.now();
      raf = requestAnimationFrame(bucle);
    }
    function detiene() { corriendo = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

    medirCanvas();
    if (rm) {
      ign = 1; inten = meta; esperaIgnicion = false;
      dibuja(0);
    } else {
      dibuja(0);
    }
    window.addEventListener('resize', function () { medirCanvas(); if (!corriendo) dibuja(0); });
    document.addEventListener('visibilitychange', function () { document.hidden ? detiene() : inicia(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => es.forEach(e => {
        visible = e.isIntersecting;
        visible ? inicia() : detiene();
      }), { threshold: 0 }).observe(canvas);
    }
    inicia();

    return {
      ignite: function () {
        if (rm) { ign = 1; inten = meta; esperaIgnicion = false; dibuja(0); return; }
        ignInicio = performance.now();
        for (let i = 0; i < 46; i++) nace(true);
        inicia();
      },
      setIntensidad: function (v) {
        meta = clamp(v);
        if (rm) { inten = meta; dibuja(0); }
      }
    };
  }

  /* =====================================================================
     CARGADOR
     ===================================================================== */
  let hero = null;
  function listoYa() {
    if (root.classList.contains('listo')) return;
    root.classList.add('listo');
    const wa = $('#waFloat');
    if (wa) setTimeout(() => wa.classList.add('on'), 400);
    const lbl = $('#waLbl');
    if (lbl) {
      setTimeout(() => lbl.classList.add('on'), 4000);
      let y0 = window.scrollY;
      window.addEventListener('scroll', function f() {
        if (window.scrollY > y0 + 120) { lbl.classList.remove('on'); window.removeEventListener('scroll', f); }
      }, { passive: true });
    }
    if (hero) hero.ignite();
  }

  function initLoader() {
    const L = $('#loader');
    if (!L) { listoYa(); return; }
    const ns = 'http://www.w3.org/2000/svg';
    const puertos = $('#ldPuertos');
    const pts = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
      const c = document.createElementNS(ns, 'circle');
      c.setAttribute('cx', (100 + Math.cos(a) * 92).toFixed(2));
      c.setAttribute('cy', (100 + Math.sin(a) * 92).toFixed(2));
      c.setAttribute('r', '4.5');
      const k = i / 23;
      c.style.setProperty('--c', 'rgb(' + Math.round(lerp(30, 207, k)) + ',' + Math.round(lerp(91, 234, k)) + ',255)');
      puertos.appendChild(c);
      pts.push(c);
    }
    const num = $('#ldNum'), perilla = $('#ldPerilla');
    let cargado = document.readyState === 'complete';
    window.addEventListener('load', () => { cargado = true; });
    const t0 = performance.now();
    let terminado = false;

    function termina() {
      if (terminado) return;
      terminado = true;
      num.textContent = '100';
      pts.forEach(c => c.classList.add('on'));
      L.classList.add('flash');
      setTimeout(function () {
        L.classList.add('abierto');
        listoYa();
        setTimeout(() => { L.classList.add('fuera'); safe(programar); }, 650);
      }, 220);
    }

    function paso(now) {
      if (terminado) return;
      const e = now - t0;
      let p = clamp(e / 1600);
      if (!cargado && p > 0.94 && e < 1900) p = 0.94;
      if (e >= 1900) p = 1;
      num.textContent = String(Math.round(p * 100));
      const enc = Math.floor(p * 24);
      pts.forEach((c, i) => c.classList.toggle('on', i < enc));
      perilla.style.transform = 'rotate(' + (-135 + 270 * p) + 'deg)';
      if (p >= 1) termina(); else requestAnimationFrame(paso);
    }
    requestAnimationFrame(paso);
    setTimeout(termina, 2300); // tope duro
  }

  /* =====================================================================
     WHATSAPP
     ===================================================================== */
  function linkWA() {
    if (!WHATSAPP) { root.classList.add('sin-wa'); return; }
    $$('[data-wa]').forEach(a => {
      a.href = waUrl(a.dataset.wa);
      a.target = '_blank';
      a.rel = 'noopener';
    });
  }

  /* =====================================================================
     ENCABEZADO, MENÚ, PROGRESO
     ===================================================================== */
  function initHeader() {
    const hd = $('#hd'), barra = $('#progreso'), burger = $('#burger'), menu = $('#menu');
    tareas.push(function () {
      const y = window.scrollY;
      hd.classList.toggle('sc', y > 80);
      const total = document.documentElement.scrollHeight - window.innerHeight;
      barra.style.transform = 'scaleX(' + (total > 0 ? clamp(y / total) : 0) + ')';
    });
    function alterna(abrir) {
      menu.classList.toggle('abierto', abrir);
      hd.classList.toggle('menu-abierto', abrir);
      burger.setAttribute('aria-expanded', String(abrir));
      burger.setAttribute('aria-label', abrir ? 'Cerrar menú' : 'Abrir menú');
      menu.setAttribute('aria-hidden', String(!abrir));
      document.body.style.overflow = abrir ? 'hidden' : '';
    }
    burger.addEventListener('click', () => alterna(!menu.classList.contains('abierto')));
    $$('a', menu).forEach(a => a.addEventListener('click', () => alterna(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') alterna(false); });
    window.addEventListener('resize', () => { if (window.innerWidth >= 900) alterna(false); });
    menu.setAttribute('aria-hidden', 'true');
  }

  /* =====================================================================
     HERO: canvas, perilla, parallax, scroll, estado
     ===================================================================== */
  function initHero() {
    const cv = $('#hornilla');
    hero = Hornilla(cv, { chispas: 110 });
    const cont = $('#heroHornilla'), h3d = $('#h3d'), txt = $('#heroTxt'), sec = $('#inicio');
    if (hero) cont.classList.add('hornilla-ok');

    // perilla
    const pe = $('#perilla'), cuerpo = $('#perillaC');
    let v = 0.7;
    function pon(nv) {
      v = clamp(nv);
      cuerpo.style.setProperty('--ang', (-135 + 270 * v) + 'deg');
      pe.setAttribute('aria-valuenow', String(Math.round(v * 100)));
      pe.setAttribute('aria-valuetext', v < 0.02 ? 'Apagada' : Math.round(v * 100) + ' %');
      if (hero) hero.setIntensidad(v);
    }
    pon(0.7);
    let arrastra = false;
    function desdePuntero(e) {
      const r = pe.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      let a = Math.atan2(dy, dx) * 180 / Math.PI + 90; // 0 = arriba, horario
      if (a > 180) a -= 360;
      if (a > 135) a = 135;
      if (a < -135) a = -135;
      pon((a + 135) / 270);
    }
    pe.addEventListener('pointerdown', e => { arrastra = true; try { pe.setPointerCapture(e.pointerId); } catch (_) {} desdePuntero(e); e.preventDefault(); });
    pe.addEventListener('pointermove', e => { if (arrastra) desdePuntero(e); });
    const suelta = () => { arrastra = false; };
    pe.addEventListener('pointerup', suelta); pe.addEventListener('pointercancel', suelta);
    pe.addEventListener('keydown', e => {
      const k = e.key;
      if (k === 'ArrowUp' || k === 'ArrowRight') pon(v + 0.05);
      else if (k === 'ArrowDown' || k === 'ArrowLeft') pon(v - 0.05);
      else if (k === 'Home') pon(0);
      else if (k === 'End') pon(1);
      else return;
      e.preventDefault();
    });

    // parallax 3D
    if (fine && !rm) {
      sec.addEventListener('pointermove', e => {
        const r = sec.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        h3d.style.setProperty('--rx', (-y * 16).toFixed(2) + 'deg');
        h3d.style.setProperty('--ry', (x * 16).toFixed(2) + 'deg');
      });
      sec.addEventListener('pointerleave', () => { h3d.style.setProperty('--rx', '0deg'); h3d.style.setProperty('--ry', '0deg'); });
    }

    // scroll
    tareas.push(function () {
      const y = window.scrollY, h = sec.offsetHeight;
      if (y > h * 1.2) return;
      const p = clamp(y / h);
      if (!rm) {
        cont.style.transform = 'translate3d(0,' + (-p * 70).toFixed(1) + 'px,0) scale(' + (1 + 0.25 * p).toFixed(3) + ')';
        cont.style.opacity = String(clamp(1 - p * 1.15));
        txt.style.transform = 'translate3d(0,' + (-p * 0.2 * txt.offsetHeight).toFixed(1) + 'px,0)';
        if (!fine) h3d.style.setProperty('--rx', (p * 10).toFixed(2) + 'deg');
      }
    });
  }

  /* Estado abierto/cerrado + horarios + reloj */
  function initHoras() {
    const punto = $('#heroPunto'), est = $('#heroEstado');
    const bp = $('#btPunto'), be = $('#btEstado'), reloj = $('#reloj');
    const filas = $$('.horario tbody tr'), dias = $$('.semana li');
    function pinta() {
      const n = mxAhora();
      if (est) {
        if (n.abierto) est.textContent = 'Abierto ahora · cierra a las 6:00 PM';
        else est.textContent = n.h < 9 ? 'Cerrado · abrimos hoy a las 9:00 AM' : 'Cerrado · abrimos mañana a las 9:00 AM';
        punto.classList.toggle('cerrado', !n.abierto);
      }
      if (be) {
        be.textContent = n.abierto ? 'Abierto ahora · 9:00 AM – 6:00 PM' : 'Cerrado · abrimos a las 9:00 AM';
        bp.classList.toggle('cerrado', !n.abierto);
      }
      if (reloj) reloj.textContent = dos(n.h) + ':' + n.m + ':' + n.s;
      filas.forEach((f, i) => f.classList.toggle('hoy', i === n.dia));
      dias.forEach((d, i) => d.classList.toggle('hoy', i === n.dia));
    }
    pinta();
    setInterval(pinta, 1000);
  }

  /* =====================================================================
     CINTAS
     ===================================================================== */
  function initCintas() {
    const cintas = $$('.cinta');
    cintas.forEach(c => {
      const pista = $('.cinta-pista', c), g = $('.cinta-grupo', c);
      const clon = g.cloneNode(true);
      clon.setAttribute('aria-hidden', 'true');
      pista.appendChild(clon);
      c.classList.add('ok');
    });
    if (rm) return;
    let ultimoY = window.scrollY, objetivo = 0, actual = 0, bucleOn = false;
    function bucle() {
      actual += (objetivo - actual) * 0.12;
      objetivo *= 0.9;
      const sk = clamp(actual, -8, 8);
      cintas.forEach((c, i) => {
        c.style.setProperty('--sk', (i === 0 ? sk : -sk).toFixed(2) + 'deg');
        const pista = $('.cinta-pista', c);
        if (pista.getAnimations) pista.getAnimations().forEach(a => { a.playbackRate = 1 + Math.min(6, Math.abs(actual) * 0.9); });
      });
      if (Math.abs(actual) > 0.03 || Math.abs(objetivo) > 0.03) requestAnimationFrame(bucle);
      else {
        bucleOn = false;
        cintas.forEach(c => { c.style.setProperty('--sk', '0deg'); const p = $('.cinta-pista', c); if (p.getAnimations) p.getAnimations().forEach(a => { a.playbackRate = 1; }); });
      }
    }
    tareas.push(function () {
      const y = window.scrollY, d = y - ultimoY;
      ultimoY = y;
      objetivo = clamp(d * 0.3, -8, 8);
      if (!bucleOn) { bucleOn = true; requestAnimationFrame(bucle); }
    });
  }

  /* =====================================================================
     MANIFIESTO
     ===================================================================== */
  function initManifiesto() {
    const sec = $('#manifiesto'), txt = $('.mani-txt'), casa = $('.mani-casa'), pt = $('#maniPuertos');
    // puertos del SVG de fondo
    if (pt) {
      const ns = 'http://www.w3.org/2000/svg';
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const c = document.createElementNS(ns, 'circle');
        c.setAttribute('cx', (200 + Math.cos(a) * 145).toFixed(1));
        c.setAttribute('cy', (200 + Math.sin(a) * 145).toFixed(1));
        c.setAttribute('r', '3');
        pt.appendChild(c);
      }
    }
    // dividir en palabras
    function divide(node, esEm) {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(parte => {
            if (!parte) return;
            if (/^\s+$/.test(parte)) { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span');
            s.className = 'w' + (esEm ? ' em' : '');
            s.textContent = parte;
            frag.appendChild(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName === 'EM') {
          divide(n, true);
          while (n.firstChild) node.insertBefore(n.firstChild, n);
          node.removeChild(n);
        }
      });
    }
    divide(txt, false);
    if (rm) { $$('.w', txt).forEach(w => w.classList.add('on')); return; }
    const ws = $$('.w', txt);
    tareas.push(function () {
      const p = progreso(sec);
      const k = clamp(p / 0.88) * ws.length;
      ws.forEach((w, i) => w.classList.toggle('on', i < k));
      casa.style.setProperty('--dd', (1 - p).toFixed(3));
    });
  }

  /* =====================================================================
     CATÁLOGO
     ===================================================================== */
  function initCatalogo() {
    const sec = $('#catalogo'), pista = $('#catPista'), riel = $('#catRiel');
    const cont = $('#catCont'), barra = $('#catBarra');
    const cards = $$('.card', riel), n = cards.length;
    const mq = window.matchMedia('(min-width: 900px)');
    let activo = false, maxX = 0, cur = 0, objetivo = 0, bucleOn = false, ultimaIdx = 0;

    const medirCat = function () {
      activo = mq.matches && !rm;
      if (activo) {
        maxX = Math.max(0, riel.scrollWidth - window.innerWidth);
        sec.style.height = (maxX + window.innerHeight) + 'px';
      } else {
        sec.style.height = '';
        riel.style.transform = '';
        cur = 0;
      }
    };
    const prevMedir = medir;
    medir = function () { prevMedir(); medirCat(); frame(); };

    function pinta(p) {
      const idx = Math.round(p * (n - 1)) + 1;
      if (idx !== ultimaIdx) { ultimaIdx = idx; cont.textContent = dos(idx) + ' / ' + n; }
      barra.style.transform = 'scaleX(' + p.toFixed(3) + ')';
    }
    function frame() {
      bucleOn = false;
      if (!activo) return;
      const r = sec.getBoundingClientRect();
      const tot = sec.offsetHeight - window.innerHeight;
      const p = tot > 0 ? clamp(-r.top / tot) : 0;
      objetivo = p * maxX;
      cur += (objetivo - cur) * 0.08;
      if (Math.abs(objetivo - cur) < 0.4) cur = objetivo;
      riel.style.transform = 'translate3d(' + (-cur).toFixed(2) + 'px,0,0)';
      pinta(p);
      cards.forEach(c => {
        const im = $('.card-img', c);
        if (!im) return;
        const b = c.getBoundingClientRect();
        const dx = ((b.left + b.width / 2) - window.innerWidth / 2) / window.innerWidth;
        im.style.setProperty('--px', (clamp(dx, -1, 1) * 6).toFixed(2) + '%');
        Array.from(im.children).forEach(x => { if (x.tagName === 'IMG' || x.tagName === 'svg') x.style.setProperty('--px', (clamp(dx, -1, 1) * 6).toFixed(2) + '%'); });
      });
      if (cur !== objetivo) { bucleOn = true; requestAnimationFrame(frame); }
    }
    tareas.push(function () { if (activo && !bucleOn) { bucleOn = true; requestAnimationFrame(frame); } });
    pista.addEventListener('scroll', function () {
      if (activo) return;
      const t = pista.scrollWidth - pista.clientWidth;
      pinta(t > 0 ? clamp(pista.scrollLeft / t) : 0);
    }, { passive: true });
    mq.addEventListener && mq.addEventListener('change', function () { safe(medir); programar(); });
    medirCat();
    window.addEventListener('load', function () { safe(medir); programar(); });
    setTimeout(function () { safe(medir); programar(); }, 1200);

    // inclinación 3D al puntero
    if (fine && !rm) {
      $$('[data-tilt]').forEach(c => {
        c.addEventListener('pointermove', e => {
          const r = c.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
          c.style.setProperty('--ty', (x * 12).toFixed(2) + 'deg');
          c.style.setProperty('--tx', (-y * 12).toFixed(2) + 'deg');
        });
        c.addEventListener('pointerleave', () => { c.style.setProperty('--ty', '0deg'); c.style.setProperty('--tx', '0deg'); });
      });
    }
    // alternancia de fotos
    if (!rm) {
      $$('.alterna').forEach((box, bi) => {
        const imgs = $$('img', box);
        let i = 0;
        setTimeout(() => setInterval(() => {
          if (document.hidden) return;
          imgs[i].classList.remove('act');
          i = (i + 1) % imgs.length;
          imgs[i].classList.add('act');
        }, 3000), bi * 700);
      });
    }
  }

  /* =====================================================================
     CONFIGURADOR DE ESTUFONES
     ===================================================================== */
  function initEstufon() {
    const stage = $('.stage-card'), imgs = $$('img', stage);
    const q = $('#quemadores'), hs = $$('.qh', q);
    const rQ = $$('input[name="quem"]'), rC = $$('input[name="color"]');
    const thumbs = $('#thumbs'), ths = $$('.th', thumbs), nota = $('#notaColor'), cta = $('#estCta');
    const ns = 'http://www.w3.org/2000/svg';
    hs.forEach(h => {
      for (let i = 0; i < 10; i++) {
        const el = document.createElement('i');
        el.style.setProperty('--a', (i * 36) + 'deg');
        const b = document.createElement('b');
        b.style.setProperty('--fd', (i * 0.07) + 's');
        el.appendChild(b); h.appendChild(el);
      }
    });
    let nq = 3, color = 'azul', ang = 0, timers = [];
    function valor(rs) { const r = rs.find(x => x.checked); return r ? r.value : null; }
    function aplica() {
      nq = parseInt(valor(rQ), 10) || 3;
      const azul = rC.find(x => x.value === 'azul'), rojo = rC.find(x => x.value === 'rojo');
      azul.disabled = nq === 2;
      nota.hidden = nq !== 2;
      if (nq === 2 && azul.checked) rojo.checked = true;
      color = valor(rC) || 'rojo';
      const k = nq === 2 ? 'rojo-2' : color === 'rojo' ? 'rojo-3' : (ang ? 'azul-angulo' : 'azul-frente');
      imgs.forEach(im => im.classList.toggle('act', im.dataset.k === k));
      thumbs.hidden = !(nq === 3 && color === 'azul');
      ths.forEach((t, i) => t.classList.toggle('on', i === ang));
      // quemadores: se encienden uno por uno
      timers.forEach(clearTimeout); timers = [];
      hs.forEach(h => h.classList.remove('on'));
      hs.forEach((h, i) => { if (i < nq) timers.push(setTimeout(() => h.classList.add('on'), 120 + i * 220)); });
      cta.dataset.wa = 'Hola, me interesa un estufón de ' + nq + ' quemadores, color ' + color + '. ¿Lo tienen disponible?';
      if (WHATSAPP) cta.href = waUrl(cta.dataset.wa);
    }
    rQ.concat(rC).forEach(r => r.addEventListener('change', () => { ang = 0; aplica(); }));
    ths.forEach(t => t.addEventListener('click', () => { ang = parseInt(t.dataset.ang, 10); aplica(); }));
    aplica();
  }

  /* =====================================================================
     SEGURIDAD: imagen que se abre
     ===================================================================== */
  function initSeguridad() {
    if (rm) return;
    const sec = $('#seguridad'), marco = $('#segMarco'), img = $('.marco-img', marco);
    const txt = $('.seg-txt', sec), halo = $('#segHalo'), mini = $('#segMini'), cta = $('.seg-cta', sec);
    const notas = $$('.nota', marco), umbral = [0.58, 0.7, 0.82];
    tareas.push(function () {
      const p = progreso(sec);
      const o = ease(clamp(p / 0.55));
      const vw = window.innerWidth, vh = window.innerHeight;
      const w0 = vw * (vw < 700 ? 0.78 : 0.42);
      const wF = Math.min(vw * 0.94, 1180, vh * 0.74 * 1220 / 972);
      marco.style.setProperty('--w', lerp(w0, wF, o).toFixed(1) + 'px');
      marco.style.setProperty('--rot', (-4 * (1 - o)).toFixed(2) + 'deg');
      img.style.setProperty('--i', (18 * (1 - o)).toFixed(2) + '%');
      img.style.setProperty('--r', lerp(28, 12, o).toFixed(1) + 'px');
      img.style.setProperty('--sc', lerp(1.04, 1, o).toFixed(3));
      const tf = p < 0.4 ? 1 : 1 - clamp((p - 0.4) / 0.3);
      txt.style.setProperty('--tf', tf.toFixed(3));
      txt.style.pointerEvents = tf < 0.3 ? 'none' : '';
      halo.style.setProperty('--ha', (0.3 + 0.7 * clamp((p - 0.8) / 0.2)).toFixed(2));
      if (mini) mini.style.setProperty('--my2', (-p * 80).toFixed(1) + 'px');
      notas.forEach((n, i) => n.classList.toggle('on', p > umbral[i]));
      cta.classList.toggle('on', p > 0.86);
    });
  }

  /* =====================================================================
     CÓMO COMPRAR
     ===================================================================== */
  function initComo() {
    const pasos = $('#pasos'), items = $$('.paso', pasos), chat = $('.chat', pasos);
    if (rm) { items.forEach(i => i.classList.add('on')); if (chat) chat.classList.add('go'); return; }
    tareas.push(function () {
      const r = pasos.getBoundingClientRect(), vh = window.innerHeight;
      const p = clamp((vh * 0.6 - r.top) / r.height);
      pasos.style.setProperty('--mo', (1 - p).toFixed(3));
      items.forEach(it => {
        const b = it.getBoundingClientRect();
        if (b.top < vh * 0.62 && b.bottom > 0) it.classList.add('on');
      });
      if (chat && items[1].classList.contains('on') && !chat.classList.contains('go')) {
        const b = chat.getBoundingClientRect();
        if (b.top < vh * 0.9) chat.classList.add('go');
      }
    });
    setTimeout(programar, 2000);
  }

  /* =====================================================================
     BENTO: foco de luz
     ===================================================================== */
  function initBento() {
    $$('.bt').forEach((b, i) => {
      b.style.setProperty('--d', (i * 0.09).toFixed(2) + 's');
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        b.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* =====================================================================
     FORMULARIO + NOTA DE VENTA
     ===================================================================== */
  function initForm() {
    const form = $('#form');
    if (!form) return;
    const chips = $$('.chip', form), nombre = $('#f-nombre'), det = $('#f-detalles');
    const eN = $('#err-nombre'), eP = $('#err-prod'), eF = $('#err-form');
    const nvFilas = $('#nvFilas'), nvTotal = $('#nvTotal'), nvCliente = $('#nvCliente');
    const nvDet = $('#nvDet'), nvCuando = $('#nvCuando'), sello = $('#sello');
    const sel = new Map(); // producto -> cantidad
    const filasEl = new Map();

    const hoy = new Date();
    $('#nvFecha').textContent = dos(hoy.getDate()) + '/' + dos(hoy.getMonth() + 1) + '/' + hoy.getFullYear();

    function render() {
      chips.forEach(c => {
        const p = c.dataset.prod, on = sel.has(p);
        c.classList.toggle('sel', on);
        $('.chip-b', c).setAttribute('aria-pressed', String(on));
        if (on) $('output', c).textContent = sel.get(p);
      });
      const vacio = $('.nv-vacio', nvFilas);
      if (sel.size && vacio) vacio.remove();
      let total = 0, idx = 0;
      sel.forEach((q, p) => {
        total += q;
        let li = filasEl.get(p);
        if (!li) {
          li = document.createElement('li');
          li.style.animationDelay = (idx * 0.06) + 's';
          li.innerHTML = '<span class="q"></span><span class="p"></span>';
          li.lastChild.textContent = p;
          nvFilas.appendChild(li);
          filasEl.set(p, li);
        }
        li.firstChild.textContent = q + ' ×';
        idx++;
      });
      filasEl.forEach((li, p) => { if (!sel.has(p)) { li.remove(); filasEl.delete(p); } });
      if (!sel.size && !$('.nv-vacio', nvFilas)) {
        const v = document.createElement('li'); v.className = 'nv-vacio'; v.textContent = '— Aún sin renglones —'; nvFilas.appendChild(v);
      }
      nvTotal.textContent = total;
    }
    chips.forEach(c => {
      const p = c.dataset.prod;
      $('.chip-b', c).addEventListener('click', () => { sel.has(p) ? sel.delete(p) : sel.set(p, 1); eP.textContent = ''; render(); });
      $('.mas', c).addEventListener('click', () => { sel.set(p, Math.min(99, (sel.get(p) || 1) + 1)); render(); });
      $('.menos', c).addEventListener('click', () => {
        const q = (sel.get(p) || 1) - 1;
        if (q <= 0) sel.delete(p); else sel.set(p, q);
        render();
      });
    });
    nombre.addEventListener('input', () => { nvCliente.textContent = nombre.value.trim() || '________________'; eN.textContent = ''; });
    det.addEventListener('input', () => { nvDet.textContent = det.value.trim() ? 'Detalles: ' + det.value.trim() : ''; });
    $$('input[name="cuando"]').forEach(r => r.addEventListener('change', () => { nvCuando.textContent = 'Paso: ' + r.value; }));

    form.addEventListener('submit', e => {
      e.preventDefault();
      eN.textContent = ''; eP.textContent = ''; eF.textContent = '';
      const nom = nombre.value.trim(), dt = det.value.trim();
      if (!nom) { eN.textContent = 'Escribe tu nombre para armar la nota.'; nombre.focus(); return; }
      if (!sel.size && !dt) { eP.textContent = 'Marca al menos un producto o cuéntanos qué buscas en Detalles.'; return; }
      if (!WHATSAPP) { eF.textContent = 'El envío por WhatsApp no está disponible por ahora.'; return; }
      const cuando = ($$('input[name="cuando"]').find(r => r.checked) || {}).value || 'Aún no sé';
      let msg = 'Hola, soy ' + nom + '.';
      if (sel.size) {
        msg += ' Quiero cotizar:';
        sel.forEach((q, p) => { msg += '\n• ' + q + ' × ' + p; });
      }
      if (dt) msg += '\nDetalles: ' + dt + '.';
      msg += '\nPaso: ' + cuando + '.\nLos vi en su página de Artículos para el Hogar Alicea.';
      const w = window.open(waUrl(msg), '_blank');
      if (w) { try { w.opener = null; } catch (_) {} } else { window.location.href = waUrl(msg); }
      sello.classList.remove('cae'); void sello.offsetWidth; sello.classList.add('cae');
      setTimeout(() => sello.classList.remove('cae'), 5000);
    });
    render();
  }

  /* =====================================================================
     FAQ animado
     ===================================================================== */
  function initFaq() {
    $$('.qa').forEach(d => {
      const s = $('summary', d);
      s.addEventListener('click', e => {
        if (rm) return;
        e.preventDefault();
        if (d.classList.contains('abierta')) {
          d.classList.remove('abierta');
          setTimeout(() => { if (!d.classList.contains('abierta')) d.removeAttribute('open'); }, 460);
        } else {
          d.setAttribute('open', '');
          requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('abierta')));
        }
      });
    });
  }

  /* =====================================================================
     CIERRE: hornilla grande + letras + botones magnéticos
     ===================================================================== */
  function initCierre() {
    const cv = $('#hornilla2');
    if (cv) Hornilla(cv, { fijo: 0.85, chispas: 90 });
    const t = $('.cierre-t');
    if (t) {
      const texto = t.textContent.replace(/\s+/g, ' ').trim();
      let i = 0;
      function divide(node) {
        Array.from(node.childNodes).forEach(n => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach(parte => {
              if (!parte) return;
              if (/^\s+$/.test(parte)) { frag.appendChild(document.createTextNode(' ')); return; }
              const pal = document.createElement('span');
              pal.style.cssText = 'display:inline-block;white-space:nowrap';
              pal.setAttribute('aria-hidden', 'true');
              Array.from(parte).forEach(ch => {
                const l = document.createElement('span');
                l.className = 'l'; l.style.setProperty('--i', i++); l.textContent = ch;
                pal.appendChild(l);
              });
              frag.appendChild(pal);
            });
            node.replaceChild(frag, n);
          } else if (n.nodeType === 1) divide(n);
        });
      }
      divide(t);
      t.setAttribute('aria-label', texto);
      revelar([t], 'in', 0.85);
    }
    if (fine && !rm) {
      $$('[data-mag]').forEach(b => {
        b.addEventListener('pointermove', e => {
          const r = b.getBoundingClientRect();
          const x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
          b.style.transform = 'translate(' + (x * 12).toFixed(1) + 'px,' + (y * 12).toFixed(1) + 'px)';
        });
        b.addEventListener('pointerleave', () => { b.style.transform = ''; });
      });
    }
  }

  /* =====================================================================
     ARRANQUE
     ===================================================================== */
  function iniciaRevelados() {
    // escalonado por grupos
    $$('[data-rv]').forEach(el => {
      if (el.classList.contains('bt')) return; // el bento ya fija su retardo
      const sib = Array.from(el.parentElement.children).filter(x => x.hasAttribute('data-rv'));
      const i = sib.indexOf(el);
      if (i > 0 && !el.style.getPropertyValue('--d')) el.style.setProperty('--d', (Math.min(i, 5) * 0.08).toFixed(2) + 's');
    });
    revelar($$('[data-rv]'), 'in', 0.9);
    const chat = $('.chat');
    if (rm && chat) chat.classList.add('go');
  }

  function arranca() {
    safe(linkWA);
    safe(iniciaRevelados);
    safe(initHeader);
    safe(initHero);
    safe(initHoras);
    safe(initCintas);
    safe(initManifiesto);
    safe(initCatalogo);
    safe(initEstufon);
    safe(initSeguridad);
    safe(initComo);
    safe(initBento);
    safe(initForm);
    safe(initFaq);
    safe(initCierre);
    safe(initLoader);
    safe(function () { medir(); });
    programar();
    window.addEventListener('load', function () { safe(medir); programar(); });
    setTimeout(programar, 2000);
    // salvavidas: si por algún motivo el cargador sigue 3 s después, ábrelo
    setTimeout(function () {
      const L = $('#loader');
      if (L) L.classList.add('fuera');
      listoYa();
      document.body.style.overflow = document.body.style.overflow === 'hidden' && !$('#menu.abierto') ? '' : document.body.style.overflow;
    }, 3000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arranca);
  else arranca();
})();
