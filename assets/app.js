(function () {
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var ease = function (v) { return 1 - Math.pow(1 - v, 3); };

  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // Remember ?src= so a lead that arrives on one page is still credited on the contact page.
  var fromUrl = new URLSearchParams(location.search).get('src');
  try { if (fromUrl) sessionStorage.setItem('src', fromUrl); } catch (e) {}
  function leadSource() {
    if (fromUrl) return fromUrl;
    try { return sessionStorage.getItem('src') || 'portfolio'; } catch (e) { return 'portfolio'; }
  }

  var menu = $('.menu'), nav = $('#nav');
  menu.addEventListener('click', function () {
    menu.setAttribute('aria-expanded', nav.classList.toggle('open'));
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) nav.classList.remove('open'); });

  // Viewing only: no right click save on media. A deterrent, not real protection.
  document.addEventListener('contextmenu', function (e) { if (e.target.closest('video,img,.shot')) e.preventDefault(); });

  /* silent previews: load and play only what is on screen */
  var player = $('.player');
  function start(v) {
    if (still || (player && player.open)) return;
    if (!v.getAttribute('src')) v.src = v.dataset.preview;
    var p = v.play();
    if (p) p.then(function () { v.classList.add('on'); }).catch(function () {});
  }
  var previews = $$('video[data-preview]').filter(function (v) { return !v.closest('.plane'); });
  // the hero reel starts and stops its own videos
  var visible = new Set();
  if ('IntersectionObserver' in window) {
    var watch = new IntersectionObserver(function (list) {
      list.forEach(function (en) {
        if (en.isIntersecting) { visible.add(en.target); start(en.target); }
        else { visible.delete(en.target); en.target.pause(); }
      });
    }, { rootMargin: '60px', threshold: 0.25 });
    previews.forEach(function (v) { watch.observe(v); });
  }

  /* reveal */
  var rises = $$('.rise');
  if ('IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (list) {
      list.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('seen'); seen.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rises.forEach(function (el) { seen.observe(el); });
  } else rises.forEach(function (el) { el.classList.add('seen'); });

  /* scroll driven 3D */
  var fly = $('.fly'), planes = $$('.plane'), intro = $('[data-fly="intro"]'), outro = $('[data-fly="outro"]'), shade = $('.shade');
  var panels = $$('.panel'), cards = $$('.card'), fans = $('.hfans');
  /* the reel: scrolling moves forward through the videos; the next one grows out of the centre */
  var smooth = function (v) { v = clamp(v); return v * v * (3 - 2 * v); };
  function place(f, onStage) {
    var n = planes.length;
    if (!n) return;
    var i = Math.min(Math.floor(f), n - 1), t = smooth((f - i - 0.18) / 0.82), active = t > 0.55 && i < n - 1 ? i + 1 : i;
    planes.forEach(function (el, k) {
      var current = k === i, coming = k === i + 1 && t > 0, shown = current || coming;
      var v = el.querySelector('video');
      el.style.visibility = shown ? 'visible' : 'hidden';
      el.classList.toggle('on', k === active);
      if (!shown) { if (v) v.pause(); return; }
      el.style.zIndex = current ? 2 : 1;
      el.style.opacity = current && i < n - 1 ? 1 - smooth((t - 0.3) / 0.7) : 1;
      var card = el.querySelector('.frame');
      card.style.transform = 'scale(' + (current ? 1 + t * t * 1.9 : 0.42 + 0.58 * t) + ')';
      if (v) { if (onStage) { if (v.paused) start(v); } else v.pause(); }
    });
  }

  function frame() {
    ticking = false;
    var vh = window.innerHeight, y = window.scrollY;
    var max = document.documentElement.scrollHeight - vh;
    document.documentElement.style.setProperty('--scroll', max > 0 ? clamp(y / max) : 0);
    if (still) return;

    if (fly) {
      var r = fly.getBoundingClientRect(), p = clamp(-r.top / (r.height - vh));
      place(clamp((p - 0.05) / 0.9) * (planes.length - 1), r.bottom > 0);
      var a = clamp(1 - p / 0.045), b = clamp((p - 0.965) / 0.03);
      intro.style.opacity = a;
      intro.style.transform = 'translateY(' + (a - 1) * 120 + 'px)';
      intro.style.visibility = a === 0 ? 'hidden' : '';
      fly.classList.toggle('lead', a > 0.2);
      outro.style.opacity = b;
      outro.style.transform = 'scale(' + (0.86 + b * 0.14) + ')';
      shade.style.opacity = Math.max(a, b);
    }

    panels.forEach(function (panel, i) {
      var depth = 0;
      for (var j = i + 1; j < panels.length; j++) {
        var gap = panels[j].getBoundingClientRect().top - panel.getBoundingClientRect().top;
        depth += clamp(1 - gap / (panel.offsetHeight || 1));
      }
      var inner = panel.firstElementChild;
      inner.style.transform = depth ? 'scale(' + (1 - Math.min(depth, 5) * 0.035) + ') rotateX(' + (-Math.min(depth, 1) * 5) + 'deg)' : '';
      inner.style.filter = depth ? 'brightness(' + (1 - Math.min(depth, 3) * 0.2) + ')' : '';
    });

    cards.forEach(function (c) {
      // offsetTop is unaffected by the transform, so the card cannot jitter against itself
      var row = c.offsetParent, top = (row ? row.getBoundingClientRect().top : 0) + c.offsetTop;
      if (row === document.body) top = c.offsetTop - y;
      var t = clamp((vh - top) / (vh * 0.42));
      if (max - y < 4) t = 1;
      c.style.setProperty('--in', ease(t).toFixed(3));
    });

    if (fans) {
      var q = clamp(y / (vh * 0.8));
      $$('.hfan', fans).forEach(function (f) {
        f.style.setProperty('--open', (1 + q * 0.5).toFixed(3));
        f.style.setProperty('--drift', (q * 2).toFixed(3));
      });
      fans.style.transform = 'rotateX(' + (q * 18) + 'deg)';
    }
  }
  $$('.row').forEach(function (r) { r.style.position = 'relative'; });
  var ticking = false;
  function queue() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  window.addEventListener('load', queue);
  frame();

  /* tilt toward the pointer */
  if (fine && !still) {
    $$('.shot').forEach(function (s) {
      s.addEventListener('pointermove', function (e) {
        var r = s.getBoundingClientRect();
        s.style.setProperty('--ty', ((e.clientX - r.left) / r.width - 0.5) * 11 + 'deg');
        s.style.setProperty('--tx', (0.5 - (e.clientY - r.top) / r.height) * 9 + 'deg');
      });
      s.addEventListener('pointerleave', function () { s.style.removeProperty('--tx'); s.style.removeProperty('--ty'); });
    });
  }

  /* full player */
  if (player && player.showModal) {
    var stage = $('.stage', player), label = $('.player-title', player);
    document.addEventListener('click', function (e) {
      var s = e.target.closest('.shot');
      if (!s) return;
      var el;
      if (s.dataset.video) {
        el = document.createElement('video');
        el.controls = true; el.autoplay = true; el.playsInline = true;
        el.setAttribute('controlsList', 'nodownload noremoteplayback');
        el.setAttribute('disablePictureInPicture', '');
        el.src = s.dataset.video;
      } else {
        el = document.createElement('img');
        el.src = s.dataset.image; el.alt = s.dataset.title;
      }
      stage.replaceChildren(el);
      label.textContent = s.dataset.title;
      visible.forEach(function (v) { v.pause(); });
      player.showModal();
    });
    $('.close', player).addEventListener('click', function () { player.close(); });
    player.addEventListener('click', function (e) { if (e.target === player) player.close(); });
    player.addEventListener('close', function () {
      var v = $('video', stage);
      if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
      stage.replaceChildren();
      visible.forEach(start);
    });
  }

  /* a link to a single video: go to its card and open it */
  function openCard() {
    var target = location.hash.indexOf('#v-') === 0 && document.getElementById(location.hash.slice(1));
    if (!target) return;
    $$('.card.hit').forEach(function (c) { c.classList.remove('hit'); });
    target.classList.add('hit');
    target.scrollIntoView({ block: 'center', behavior: 'instant' });
    frame();
    var shot = $('.shot', target);
    if (shot) shot.click();
    history.replaceState(null, '', location.pathname + location.search);
  }
  window.addEventListener('hashchange', openCard);
  setTimeout(openCard, 150);

  /* contact form: posts JSON to the n8n webhook; typed text survives a failure */
  var form = $('#contact-form');
  if (form) {
    var button = $('#cf-submit'), error = $('#cf-error');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      error.hidden = true;
      var body = {
        name: form.elements.name.value.trim(),
        email: form.elements.email.value.trim(),
        message: form.elements.message.value.trim(),
        source: leadSource()
      };
      var service = form.elements.serviceInterest.value;
      if (service) body.serviceInterest = service;
      button.disabled = true;
      button.textContent = 'Sending…';
      fetch('https://henryxnetiy.app.n8n.cloud/webhook/website-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      }).then(function (res) {
        if (!res.ok) throw new Error('Request failed with status ' + res.status);
        form.innerHTML = '<p class="form-success">Thanks! I\'ve received your message and will follow up within 24 hours.</p>';
      }).catch(function () {
        error.textContent = 'Something went wrong sending your message. Please try again, or reach out directly.';
        error.hidden = false;
        button.disabled = false;
        button.textContent = 'Send Message';
      });
    });
  }
})();
