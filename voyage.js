/* Atreia Hub — le tour au défilement (« Lance un jeu. Atreia suit. »).
   Sur grand écran, la fenêtre de l'appli quitte le bas de l'ouverture, se range à droite et y reste : chaque étape
   franchie change sa page, le fond et le texte. Sans ce script, ou sur petit écran, ou avec « moins d'animations »,
   la page se lit simplement de haut en bas (rien ici n'est nécessaire pour la lire ni pour télécharger). */
(function () {
  'use strict';
  var doc = document.documentElement;
  var tete = document.querySelector('.tete');
  var voyage = document.querySelector('.voyage');
  var hero = document.querySelector('.hero');
  var heroIn = document.querySelector('.hero-in');
  var scene = document.querySelector('.scene');
  var piste = document.querySelector('.piste');
  if (!tete || !voyage || !hero || !heroIn || !scene || !piste || !window.matchMedia) return;

  var vues = [].slice.call(scene.querySelectorAll('.vue'));
  var chaps = [].slice.call(scene.querySelectorAll('.chap'));
  var toasts = [].slice.call(scene.querySelectorAll('.toast'));
  var liens = [].slice.call(scene.querySelectorAll('.etapes a'));
  var noms = [].slice.call(scene.querySelectorAll('.etapes-noms span'));
  var bouton = hero.querySelector('.dl');
  var q = window.matchMedia('(min-width: 1200px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)');

  var on = false;      // le voyage est-il actif ?
  var actif = -1;      // étape affichée : 0 = l'ouverture, 1..n = les étapes
  var g = null;        // géométrie mesurée
  var cible = null;    // saut en cours vers une étape (clic)
  var minuterie = 0;
  var attente = false;
  var touche = false;  // le visiteur a déjà fait défiler lui-même

  function borne(a, x, b) { return Math.max(a, Math.min(b, x)); }

  /* La fenêtre part de sous le texte de l'ouverture (x0, y0, w0) et se range à droite du texte des étapes (x1, y1, w1). */
  function mesurer() {
    var vw = doc.clientWidth;
    var vh = scene.offsetHeight || window.innerHeight;
    var bord = parseFloat(window.getComputedStyle(heroIn).paddingLeft) || 64;
    var texte = chaps[0] ? chaps[0].querySelector('.chap-txt') : null;
    var col = (texte && texte.offsetWidth) || 322;
    var droite = Math.max(22, (vw - 1760) / 2);
    var haut = 104;
    var bas = borne(72, vh * 0.12, 108);
    var dispoL = vw - bord - col - 42 - droite;
    var dispoH = vh - haut - bas;
    var w1 = Math.min(dispoL, dispoH * 1.44, 1440);
    var x1 = bord + col + 42 + (dispoL - w1) / 2;
    var y1 = haut + (dispoH - w1 / 1.44) / 2;
    var y0 = heroIn.getBoundingClientRect().bottom + window.scrollY + 28;
    var T = Math.max(260, y0 - y1);
    var S = Math.max(520, vh * 0.72);
    g = { x0: bord, y0: y0, w0: vw - 2 * bord, x1: x1, y1: y1, w1: w1, T: T, S: S, L: T + (chaps.length - 1) * S + S * 0.8 };
    piste.style.height = Math.round(g.L) + 'px';
    scene.style.setProperty('--tx', Math.round(vw - (x1 + w1) + 64) + 'px');
    scene.style.setProperty('--ty', Math.round(y1 - 28) + 'px');
  }

  function entete(y) {
    tete.classList.toggle('solide', on && g ? y > g.L + 2 : y > 12);
  }

  function activer(k) {
    var avant = actif;
    actif = k;
    var jeu = k > 0 ? chaps[k - 1].getAttribute('data-jeu') : '';
    var premier = k > 0 && (k === 1 || chaps[k - 2].getAttribute('data-jeu') !== jeu);
    vues.forEach(function (v, i) { v.classList.toggle('on', i === k); v.classList.toggle('avant', i === avant && i !== k); });
    chaps.forEach(function (c, i) { c.classList.toggle('on', i + 1 === k); });
    toasts.forEach(function (t) { t.classList.toggle('on', premier && t.getAttribute('data-jeu') === jeu); });
    liens.forEach(function (a, i) {
      a.classList.toggle('on', i + 1 === k);
      a.classList.toggle('fait', i + 1 < k);
      if (i + 1 === k) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
    });
    noms.forEach(function (n) { n.classList.toggle('on', n.getAttribute('data-jeu') === jeu); });
    if (jeu) scene.setAttribute('data-jeu', jeu); else scene.removeAttribute('data-jeu');
    scene.classList.toggle('en-route', k > 0);
  }

  function finSaut() { cible = null; window.clearTimeout(minuterie); }

  function maj() {
    attente = false;
    var y = Math.max(0, window.scrollY || window.pageYOffset || 0);
    if (!on || !g) { entete(y); return; }
    var p = borne(0, y / g.T, 1);
    var e = 1 - Math.pow(1 - Math.min(1, p / 0.78), 3);
    scene.style.setProperty('--gx', (g.x0 + (g.x1 - g.x0) * e).toFixed(2) + 'px');
    scene.style.setProperty('--gy', (g.y0 + (g.y1 - g.y0) * p).toFixed(2) + 'px');
    scene.style.setProperty('--gw', (g.w0 + (g.w1 - g.w0) * e).toFixed(2) + 'px');
    heroIn.style.setProperty('--hero-o', borne(0, 1 - p * 2.3, 1).toFixed(3));
    var k = y < g.T - 2 ? 0 : Math.min(chaps.length, 1 + Math.max(0, Math.floor((y - g.T) / g.S)));
    if (cible) {
      if (Math.abs(y - cible.y) <= 2) finSaut();
      else if (actif >= 0) k = actif;   // pendant un saut, on ne feuillette pas les étapes traversées
    }
    if (k !== actif) activer(k);
    entete(y);
  }

  function demander() { if (!attente) { attente = true; window.requestAnimationFrame(maj); } }

  function indexDe(id) {
    if (id === 'haut') return 0;
    for (var i = 0; i < chaps.length; i++) if (chaps[i].id === id) return i + 1;
    return -1;
  }

  function sauter(k, doux) {
    if (!g) return;
    var y = k <= 0 ? 0 : Math.round(g.T + (k - 1) * g.S + g.S * 0.3);
    finSaut();
    if (!doux) { window.scrollTo(0, y); demander(); return; }
    cible = { y: y };
    minuterie = window.setTimeout(function () { finSaut(); demander(); }, 1800);
    window.scrollTo({ top: y, behavior: 'smooth' });
  }

  function allumer() {
    on = true;
    actif = -1;
    doc.classList.add('voyage-on');
    mesurer();
    maj();
    scene.classList.add('pret');
    var k = indexDe((window.location.hash || '').slice(1));
    if (k > 0) sauter(k, false);
  }

  function eteindre() {
    on = false;
    finSaut();
    doc.classList.remove('voyage-on');
    scene.classList.remove('pret');
    scene.classList.remove('en-route');
    scene.removeAttribute('data-jeu');
    ['--gx', '--gy', '--gw', '--tx', '--ty'].forEach(function (n) { scene.style.removeProperty(n); });
    heroIn.style.removeProperty('--hero-o');
    piste.style.removeProperty('height');
    vues.forEach(function (v, i) { v.classList.toggle('on', i === 0); v.classList.remove('avant'); });
    chaps.forEach(function (c) { c.classList.remove('on'); });
    toasts.forEach(function (t) { t.classList.remove('on'); });
    liens.forEach(function (a) { a.classList.remove('on'); a.classList.remove('fait'); a.removeAttribute('aria-current'); });
    noms.forEach(function (n) { n.classList.remove('on'); });
    actif = -1;
    g = null;
    entete(window.scrollY || 0);
  }

  function regler() {
    if (q.matches) { if (!on) allumer(); else { mesurer(); maj(); } }
    else if (on) eteindre();
    else entete(window.scrollY || 0);
  }

  window.addEventListener('scroll', demander, { passive: true });
  window.addEventListener('resize', function () { window.requestAnimationFrame(regler); });
  if (q.addEventListener) q.addEventListener('change', regler); else if (q.addListener) q.addListener(regler);
  ['wheel', 'touchstart', 'keydown'].forEach(function (n) {
    window.addEventListener(n, function () { touche = true; if (cible) finSaut(); }, { passive: true });
  });

  document.addEventListener('click', function (ev) {
    if (!on || ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
    var h = a ? a.getAttribute('href') : '';
    if (!h || h.charAt(0) !== '#') return;
    var k = indexDe(h.slice(1));
    if (k < 0) return;
    ev.preventDefault();
    sauter(k, true);
    if (window.history && window.history.replaceState) window.history.replaceState(null, '', k > 0 ? h : window.location.pathname + window.location.search);
  });

  window.addEventListener('hashchange', function () {
    if (!on) return;
    var k = indexDe((window.location.hash || '').slice(1));
    if (k >= 0) sauter(k, false);
  });

  window.addEventListener('load', function () {
    if (!on) return;
    mesurer();
    var k = indexDe((window.location.hash || '').slice(1));
    if (k > 0 && !touche) sauter(k, false); else maj();
  });

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (on) { mesurer(); maj(); } });
  if ('ResizeObserver' in window) new ResizeObserver(function () { if (on) { mesurer(); demander(); } }).observe(heroIn);
  if ('IntersectionObserver' in window && bouton) {
    new IntersectionObserver(function (es) { tete.classList.toggle('route', !es[es.length - 1].isIntersecting); }, { rootMargin: '-72px 0px 0px 0px' }).observe(bouton);
  }

  regler();
})();
