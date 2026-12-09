/* Organised Octopus theme: menu, footer reveal, gallery, variants, cart drawer, 3D viewer. */
(function () {
  'use strict';
  var OO = window.OO || {};
  var S = OO.strings || {};
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') el.textContent = attrs[k];
      else if (k === 'class') el.className = attrs[k];
      else if (attrs[k] !== false && attrs[k] != null) el.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) el.appendChild(c); });
    return el;
  }

  /* money */
  function formatMoney(cents, format) {
    format = format || OO.moneyFormat || '{{amount}}';
    var n = (cents / 100).toFixed(2);
    function group(v, sep, dec) {
      var p = v.split('.');
      p[0] = p[0].replace(/(\d)(?=(\d\d\d)+(?!\d))/g, '$1' + sep);
      return p[1] && dec ? p[0] + dec + p[1] : p[0];
    }
    return format.replace(/\{\{\s*(\w+)\s*\}\}/, function (_, name) {
      switch (name) {
        case 'amount': return group(n, ',', '.');
        case 'amount_no_decimals': return group((cents / 100).toFixed(0), ',');
        case 'amount_with_comma_separator': return group(n, '.', ',');
        case 'amount_no_decimals_with_comma_separator': return group((cents / 100).toFixed(0), '.');
        case 'amount_with_apostrophe_separator': return group(n, "'", '.');
        default: return n;
      }
    });
  }
  OO.formatMoney = formatMoney;

  /* menu */
  var menu = $('#menu');
  var bars = [$('#bar1'), $('#bar2'), $('#bar3')];
  function setMenu(open) {
    if (!menu) return;
    menu.setAttribute('data-open', open ? '1' : '0');
    var c = open ? '#fff' : '#000';
    bars.forEach(function (b) { if (b) b.style.background = c; });
    if (bars[0]) bars[0].style.transform = open ? 'translateY(8px) rotate(45deg)' : 'none';
    if (bars[2]) bars[2].style.transform = open ? 'translateY(-8px) rotate(-45deg)' : 'none';
    if (bars[1]) { bars[1].style.opacity = open ? '0' : '1'; bars[1].style.width = open ? '28px' : '20px'; }
    $$('.oo-menu-link').forEach(function (el, i) { el.style.transitionDelay = open ? (0.12 + i * 0.07) + 's' : '0s'; });
    var btn = $('#menu-btn');
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-menu-toggle],[data-menu-close]');
    if (!t) return;
    if (t.hasAttribute('data-menu-toggle')) setMenu(!menu || menu.getAttribute('data-open') !== '1');
    else setMenu(false);
  });

  /* footer reveal: spacer matches footer height, header slides away over it */
  var header = $('#site-header'), spacer = $('#spacer'), footer = $('#footer');
  var hidden = false;
  function fitFooter() {
    if (footer && spacer) spacer.style.height = footer.offsetHeight + 'px';
  }
  function onScroll() {
    if (!header || !spacer) return;
    var should = spacer.getBoundingClientRect().top < window.innerHeight;
    if (should === hidden) return;
    hidden = should;
    header.style.transform = hidden ? 'translateY(-100%)' : 'translateY(0)';
  }
  window.addEventListener('resize', function () { fitFooter(); onScroll(); });
  window.addEventListener('load', function () { fitFooter(); onScroll(); });
  window.addEventListener('scroll', onScroll, { passive: true });
  if (window.ResizeObserver && footer) new ResizeObserver(fitFooter).observe(footer);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitFooter);
  fitFooter(); onScroll();

  /* image shimmer */
  $$('img[loading="lazy"], .oo-card-img img').forEach(function (img) {
    if (img.complete) return;
    img.classList.add('oo-image-pending');
    img.addEventListener('load', function () { img.classList.remove('oo-image-pending'); img.classList.add('oo-image-reveal'); }, { once: true });
    img.addEventListener('error', function () { img.classList.remove('oo-image-pending'); }, { once: true });
  });

  /* gallery slider */
  function initGallery(g) {
    var view = $('.oo-gallery__view', g), bar = $('.oo-gallery__bar', g), thumb = $('.oo-gallery__thumb', g);
    if (!view || !bar || !thumb) return;
    function vertical() { return getComputedStyle(view).flexDirection === 'column'; }
    function update() {
      var v = vertical();
      var size = v ? view.clientHeight : view.clientWidth;
      var total = v ? view.scrollHeight : view.scrollWidth;
      var pos = v ? view.scrollTop : view.scrollLeft;
      var track = v ? bar.clientHeight : bar.clientWidth;
      if (!total || !track) return;
      var len = Math.max(24, track * size / total);
      var max = total - size;
      var off = max > 0 ? (pos / max) * (track - len) : 0;
      thumb.style[v ? 'height' : 'width'] = len + 'px';
      thumb.style[v ? 'width' : 'height'] = '';
      thumb.style.transform = v ? 'translateY(' + off + 'px)' : 'translateX(' + off + 'px)';
    }
    function seek(e) {
      var v = vertical(), r = bar.getBoundingClientRect();
      var track = v ? r.height : r.width;
      var len = parseFloat(thumb.style[v ? 'height' : 'width']) || 0;
      var p = (v ? e.clientY - r.top : e.clientX - r.left) - len / 2;
      var frac = Math.min(1, Math.max(0, p / Math.max(1, track - len)));
      var max = v ? view.scrollHeight - view.clientHeight : view.scrollWidth - view.clientWidth;
      if (v) view.scrollTop = frac * max; else view.scrollLeft = frac * max;
    }
    var dragging = false;
    bar.addEventListener('pointerdown', function (e) {
      dragging = true; view.style.scrollSnapType = 'none';
      try { bar.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      seek(e); e.preventDefault();
    });
    bar.addEventListener('pointermove', function (e) { if (dragging) seek(e); });
    function end() {
      if (!dragging) return;
      dragging = false;
      var v = vertical();
      var size = v ? view.clientHeight : view.clientWidth;
      var pos = v ? view.scrollTop : view.scrollLeft;
      var gap = parseFloat(getComputedStyle(view)[v ? 'rowGap' : 'columnGap']) || 0;
      var idx = Math.round(pos / (size + gap));
      view.style.scrollSnapType = '';
      view.scrollTo(v ? { top: idx * (size + gap), behavior: 'smooth' } : { left: idx * (size + gap), behavior: 'smooth' });
    }
    bar.addEventListener('pointerup', end);
    bar.addEventListener('pointercancel', end);
    view.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    window.addEventListener('load', update);
    $$('img', view).forEach(function (img) { if (!img.complete) img.addEventListener('load', update, { once: true }); });
    update();
  }
  $$('[data-oo-gallery]').forEach(initGallery);

  /* cart */
  var cart = {
    data: null,
    drawer: $('#cart-drawer'),
    body: $('#cart-drawer-body'),
    foot: $('#cart-drawer-foot'),
    fetch: function () {
      return fetch(OO.routes.cartJson, { headers: { Accept: 'application/json' } }).then(function (r) { return r.json(); }).then(function (c) { cart.set(c); return c; });
    },
    set: function (c) {
      cart.data = c;
      $$('[data-cart-count]').forEach(function (el) { el.textContent = c.item_count; });
      cart.render();
    },
    open: function () { document.body.setAttribute('data-cart-open', '1'); if (cart.drawer) cart.drawer.setAttribute('aria-hidden', 'false'); },
    close: function () { document.body.removeAttribute('data-cart-open'); if (cart.drawer) cart.drawer.setAttribute('aria-hidden', 'true'); },
    add: function (form) {
      return fetch(OO.routes.cartAdd, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.description || j.message || S.addError); return j; }); })
        .then(function () { return cart.fetch(); });
    },
    change: function (line, qty) {
      return fetch(OO.routes.cartChange, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ line: line, quantity: qty }) })
        .then(function (r) { return r.json(); }).then(function (c) { cart.set(c); });
    },
    render: function () {
      if (!cart.body) return;
      var c = cart.data;
      cart.body.textContent = '';
      cart.foot.textContent = '';
      if (!c || !c.items.length) {
        cart.body.appendChild(h('p', { class: 'oo-empty', text: S.empty }));
        cart.foot.appendChild(h('a', { class: 'oo-btn', href: OO.routes.collection }, [h('span', { text: S.continueShopping })]));
        return;
      }
      c.items.forEach(function (it, i) {
        var line = i + 1;
        var meta = it.variant_title && it.variant_title !== 'Default Title' ? h('p', { class: 'oo-line-meta', text: it.variant_title }) : null;
        var qty = h('div', { class: 'oo-qty' }, [
          h('button', { type: 'button', 'aria-label': S.decrease, 'data-line': line, 'data-q': it.quantity - 1, text: '−' }),
          h('input', { type: 'text', value: it.quantity, readonly: 'readonly', 'aria-label': S.quantity }),
          h('button', { type: 'button', 'aria-label': S.increase, 'data-line': line, 'data-q': it.quantity + 1, text: '+' })
        ]);
        var priceEl = h('div', { class: 'oo-price' });
        if (it.original_line_price > it.final_line_price) priceEl.appendChild(h('s', { text: formatMoney(it.original_line_price) }));
        priceEl.appendChild(h('span', { text: formatMoney(it.final_line_price) }));
        var row = h('div', { class: 'oo-line' }, [
          h('a', { href: it.url }, [it.image ? h('img', { src: it.image, alt: it.featured_image && it.featured_image.alt || '', width: 80, height: 80 }) : h('div')]),
          h('div', {}, [
            h('a', { class: 'oo-line-name', href: it.url, text: it.product_title }),
            meta,
            h('div', { class: 'oo-line-controls' }, [qty, h('button', { type: 'button', class: 'oo-remove', 'data-line': line, 'data-q': 0, text: S.remove })])
          ]),
          priceEl
        ]);
        cart.body.appendChild(row);
      });
      var total = h('div', { class: 'oo-total' }, [h('span', { text: S.subtotal }), h('span', { text: formatMoney(c.total_price) })]);
      cart.foot.appendChild(total);
      if (c.total_discount > 0) cart.foot.appendChild(h('p', { class: 'oo-small', text: S.saved + ' ' + formatMoney(c.total_discount) }));
      cart.foot.appendChild(h('p', { class: 'oo-small', text: S.shippingNote }));
      var f = h('form', { action: OO.routes.cart, method: 'post' }, [h('button', { class: 'oo-btn oo-btn--solid', type: 'submit', name: 'checkout' }, [h('span', { text: S.checkout }), h('span', { text: '→' })])]);
      cart.foot.appendChild(f);
      cart.foot.appendChild(h('a', { class: 'oo-link', href: OO.routes.cart, text: S.viewCart }));
    }
  };
  OO.cart = cart;

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-cart-open],[data-cart-close],#cart-drawer [data-line]');
    if (!t) return;
    if (t.hasAttribute('data-cart-open')) {
      if (cart.drawer) { e.preventDefault(); cart.open(); }
    } else if (t.hasAttribute('data-cart-close')) {
      cart.close();
    } else if (t.hasAttribute('data-line')) {
      cart.change(parseInt(t.getAttribute('data-line'), 10), parseInt(t.getAttribute('data-q'), 10));
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    cart.close(); setMenu(false); closeModal();
  });
  if (cart.drawer) cart.fetch().catch(function () { /* cart stays empty */ });

  /* add to cart */
  document.addEventListener('submit', function (e) {
    var form = e.target.closest && e.target.closest('form[data-oo-add]');
    if (!form || !cart.drawer) return;
    e.preventDefault();
    var btn = $('[data-add-btn]', form), msg = $('[data-add-msg]', form);
    if (btn.disabled) return;
    var label = $('.oo-btn-label', btn), orig = label.textContent;
    btn.disabled = true; label.textContent = S.adding;
    if (msg) { msg.textContent = ''; msg.classList.remove('oo-msg--error'); }
    cart.add(form).then(function () {
      label.textContent = orig; btn.disabled = false; cart.open();
    }).catch(function (err) {
      label.textContent = orig; btn.disabled = false;
      if (msg) { msg.textContent = err.message; msg.classList.add('oo-msg--error'); }
    });
  });

  /* quantity stepper on product page */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-qty-step]');
    if (!b) return;
    var input = $('input', b.parentNode);
    var max = parseInt(input.getAttribute('data-max') || '999', 10);
    var v = (parseInt(input.value, 10) || 1) + parseInt(b.getAttribute('data-qty-step'), 10);
    input.value = Math.min(max, Math.max(1, v));
  });

  /* discount code on cart: Shopify applies codes via /discount/CODE */
  document.addEventListener('submit', function (e) {
    var f = e.target.closest && e.target.closest('[data-oo-code]');
    if (!f) return;
    e.preventDefault();
    var code = f.elements.code.value.trim();
    if (code) window.location.href = OO.routes.discount + encodeURIComponent(code) + '?redirect=' + encodeURIComponent(OO.routes.cart);
  });

  /* variants */
  function initProduct(root) {
    var el = $('[data-variants]', root);
    if (!el) return;
    var variants = JSON.parse(el.textContent);
    var form = $('form[data-oo-add]', root);
    if (!form) return;
    var idInput = $('[name="id"]', form);
    var btn = $('[data-add-btn]', form), label = $('.oo-btn-label', btn);
    var priceBox = $('[data-price]', root), stockBox = $('[data-stock]', root);
    var qtyInput = $('.oo-qty input', form);
    var optionCount = $$('fieldset[data-option]', root).length;

    function selected() {
      var vals = [];
      $$('fieldset[data-option]', root).forEach(function (fs) {
        var c = $('input:checked', fs); vals.push(c ? c.value : null);
      });
      return variants.filter(function (v) {
        return vals.every(function (val, i) { return val === v['option' + (i + 1)]; });
      })[0] || null;
    }
    var lowAt = parseInt(root.getAttribute('data-low-stock'), 10) || 5;
    var notify = $('[data-notify]', root), buyNow = $('[data-buy-now]', root);
    if (!stockBox) stockBox = h('p', {});
    function render(v) {
      if (notify) notify.hidden = !!(v && v.available);
      if (buyNow) buyNow.hidden = !(v && v.available);
      if (!v) {
        btn.disabled = true; label.textContent = S.unavailable; stockBox.textContent = '';
        return;
      }
      idInput.value = v.id;
      if (priceBox) {
        priceBox.textContent = '';
        if (v.compare_at_price > v.price) priceBox.appendChild(h('s', { text: formatMoney(v.compare_at_price) }));
        priceBox.appendChild(h('span', { text: formatMoney(v.price) }));
      }
      btn.disabled = !v.available;
      label.textContent = v.available ? S.addToCart : S.soldOut;
      stockBox.textContent = ''; stockBox.classList.remove('oo-stock--low');
      if (v.available && v.qty != null && v.qty > 0 && v.qty <= lowAt) { stockBox.textContent = S.lowStock.replace('__count__', v.qty); stockBox.classList.add('oo-stock--low'); }
      else if (v.available) stockBox.textContent = S.inStock;
      else stockBox.textContent = S.soldOut;
      if (qtyInput) { qtyInput.setAttribute('data-max', v.qty != null && v.qty > 0 ? v.qty : 999); if (+qtyInput.value > +qtyInput.getAttribute('data-max')) qtyInput.value = qtyInput.getAttribute('data-max'); }
      var url = new URL(window.location.href); url.searchParams.set('variant', v.id);
      window.history.replaceState({}, '', url.toString());
      if (v.media_id) {
        var m = $('[data-media-id="' + v.media_id + '"]', root);
        var view = $('.oo-gallery__view', root);
        if (m && view) { var vertical = getComputedStyle(view).flexDirection === 'column'; view.scrollTo(vertical ? { top: m.offsetTop - view.offsetTop, behavior: 'smooth' } : { left: m.offsetLeft - view.offsetLeft, behavior: 'smooth' }); }
      }
    }
    $$('fieldset[data-option] input', root).forEach(function (i) { i.addEventListener('change', function () { render(selected()); }); });
    if (optionCount) render(selected());
  }
  $$('[data-oo-product]').forEach(initProduct);

  /* 3D viewer */
  var modal = $('#model-modal');
  var viewerLoaded = false;
  function loadViewer() {
    if (viewerLoaded || customElements.get('model-viewer')) { viewerLoaded = true; return Promise.resolve(); }
    viewerLoaded = true;
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.type = 'module'; s.src = OO.modelViewerSrc;
      s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  function openModal(src, ios, poster, alt) {
    if (!modal) return;
    var mount = $('[data-model-mount]', modal);
    mount.textContent = '';
    modal.setAttribute('data-open', '1');
    document.body.style.overflow = 'hidden';
    var note = $('[data-model-note]', modal);
    if (note) note.textContent = S.modelLoading;
    loadViewer().then(function () {
      var mv = document.createElement('model-viewer');
      mv.setAttribute('src', src);
      if (ios) mv.setAttribute('ios-src', ios);
      if (poster) mv.setAttribute('poster', poster);
      mv.setAttribute('alt', alt || '');
      ['camera-controls', 'auto-rotate', 'ar', 'shadow-intensity="1"', 'touch-action="pan-y"'].forEach(function (a) {
        var p = a.split('='); mv.setAttribute(p[0], p[1] ? p[1].replace(/"/g, '') : '');
      });
      mv.setAttribute('ar-modes', 'webxr scene-viewer quick-look');
      mv.setAttribute('exposure', '1');
      mv.addEventListener('load', function () { if (note) note.textContent = S.modelHint; });
      mv.addEventListener('error', function () { if (note) note.textContent = S.modelError; });
      mount.appendChild(mv);
      var closeBtn = $('.oo-modal-close', modal); if (closeBtn) closeBtn.focus();
    }).catch(function () { if (note) note.textContent = S.modelError; });
  }
  function closeModal() {
    if (!modal || modal.getAttribute('data-open') !== '1') return;
    modal.removeAttribute('data-open');
    document.body.style.overflow = '';
    var mount = $('[data-model-mount]', modal); if (mount) mount.textContent = '';
  }
  document.addEventListener('click', function (e) {
    var open = e.target.closest && e.target.closest('[data-model-open]');
    if (open) { openModal(open.getAttribute('data-src'), open.getAttribute('data-ios'), open.getAttribute('data-poster'), open.getAttribute('data-alt')); return; }
    if (e.target.closest && (e.target.closest('[data-model-close]') || e.target === modal)) closeModal();
  });

  /* newsletter and contact forms: just show Shopify's own result, no JS needed */
  window.OO = OO;
})();
