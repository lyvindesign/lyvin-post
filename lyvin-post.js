/* Lyvin Post flipbook block. Needs page-flip.browser.js loaded first and <div id="lyvin-post"></div> on the page. */
(function () {
  var BASE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');

  function init() {
    var root = document.getElementById('lyvin-post');
    if (!root || root.dataset.ready) return;
    root.dataset.ready = '1';
    root.className = 'lp';
    var chev = function (d) { return '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="' + (d < 0 ? 'M12.5 4.5 7 10l5.5 5.5' : 'M7.5 4.5 13 10l-5.5 5.5') + '" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'; };
    root.innerHTML =
      '<div class="lp-card">' +
      '<div class="lp-top"><p class="lp-cap" data-el="cur">&nbsp;</p>' +
      '<a class="lp-dl" data-el="dl" href="#" target="_blank" rel="noopener">Download PDF</a></div>' +
      '<div class="lp-stage" data-el="stage"><div class="lp-load">Loading issue…</div></div>' +
      '<div class="lp-bar"><div class="lp-pill"><button type="button" data-el="prev" aria-label="Previous page">' + chev(-1) + '</button>' +
      '<span class="lp-count" data-el="count">–</span>' +
      '<button type="button" data-el="next" aria-label="Next page">' + chev(1) + '</button></div></div>' +
      '<div class="lp-div"></div><p class="lp-cap">All issues</p>' +
      '<div class="lp-grid" data-el="row"></div>' +
      '</div>';

    var $ = function (n) { return root.querySelector('[data-el="' + n + '"]'); };

    // appear right after the page title: Tilda starts its "fadein" late (after its own init),
    // so wait for the title's t-animate_started class, then for the block to be in view
    var card = root.querySelector('.lp-card');
    // no appear animation on mobile/tablet (< 980px)
    if ('IntersectionObserver' in window && !window.matchMedia('(max-width: 979px)').matches) {
      card.classList.add('lp-pre');
      var titleReady = false, inView = false, shown = false;
      var show = function () {
        if (shown || !titleReady || !inView) return;
        shown = true;
        requestAnimationFrame(function () { card.classList.add('lp-in'); card.classList.remove('lp-pre'); });
      };
      var title = null, rec = root.closest('.t-rec');
      for (var p = rec && rec.previousElementSibling; p && !title; p = p.previousElementSibling)
        title = p.querySelector && p.querySelector('.t-animate, [data-animate-style]');
      if (!title || title.classList.contains('t-animate_started')) titleReady = true;
      else {
        var mo = new MutationObserver(function () {
          if (title.classList.contains('t-animate_started')) { mo.disconnect(); titleReady = true; show(); }
        });
        mo.observe(title, { attributes: true, attributeFilter: ['class'] });
        setTimeout(function () { mo.disconnect(); titleReady = true; show(); }, 4000); // safety net
      }
      var io = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        io.disconnect(); inView = true; show();
      }, { threshold: 0.05 });
      io.observe(card);
    }
    var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    var pad = function (n) { return String(n).padStart(2, '0'); };
    var url = function (p) { return /^https?:/.test(p) ? p : BASE + p; };
    var issues = [], flip = null, cur = null;

    function count() {
      if (!flip) return;
      var i = flip.getCurrentPageIndex(), n = flip.getPageCount();
      var two = flip.getOrientation() === 'landscape' && i > 0 && i < n - 1;
      $('count').textContent = (two ? (i + 1) + '–' + (i + 2) : (i + 1)) + ' / ' + n;
    }

    function open(issue) {
      cur = issue;
      if (flip) { try { flip.destroy(); } catch (e) {} flip = null; }
      var st = $('stage');
      st.innerHTML = '<div class="lp-load">Loading issue…</div>';
      var shift = document.createElement('div'); shift.className = 'lp-shift';
      var book = document.createElement('div'); book.className = 'lp-book';
      shift.appendChild(book);
      var html = '';
      for (var k = 1; k <= issue.pages; k++)
        html += '<div class="lp-page"><img src="' + esc(url(issue.folder + '/' + pad(k) + '.webp')) + '" alt="' + esc(issue.title) + ', page ' + k + '" loading="eager" decoding="async"></div>';
      book.innerHTML = html;
      st.appendChild(shift);

      flip = new St.PageFlip(book, {
        width: 500, height: 707, size: 'stretch',
        minWidth: 280, maxWidth: 1000, minHeight: 396, maxHeight: 1415,
        showCover: true, usePortrait: true, mobileScrollSupport: true,
        maxShadowOpacity: .35, flippingTime: 1000, showPageCorners: true, swipeDistance: 20
      });
      flip.loadFromHTML(book.querySelectorAll('.lp-page'));

      // sharp pages: switch pages around the current one to the 2000px version (issue.hd)
      var imgs = book.querySelectorAll('img');
      var sharpen = function (idx) {
        if (!issue.hd) return;
        var land = flip.getOrientation() === 'landscape';
        var pw = Math.round(book.clientWidth / (land ? 2 : 1)) || 600;
        for (var k = Math.max(0, idx - 2); k <= Math.min(imgs.length - 1, idx + 5); k++) {
          var im = imgs[k], lo = url(issue.folder + '/' + pad(k + 1) + '.webp'), hi = url(issue.folder + '/' + pad(k + 1) + '@2x.webp');
          if (!im.dataset.hd) { im.srcset = lo + ' 1000w, ' + hi + ' 2000w'; im.dataset.hd = '1'; }
          im.sizes = pw + 'px';
        }
      };

      // closed paper sits in the centre, open spread too
      var center = function (idx) {
        var n = flip.getPageCount(), land = flip.getOrientation() === 'landscape';
        shift.style.transform = !land ? '' : idx === 0 ? 'translateX(-25%)' : idx >= n - 1 ? 'translateX(25%)' : 'translateX(0)';
      };
      flip.on('changeState', function (e) {
        if (e.data !== 'flipping') return;
        var i = flip.getCurrentPageIndex(), n = flip.getPageCount(), dir;
        try { dir = flip.getRender().getDirection(); } catch (_) {}
        if (dir === 0) center(i === 0 ? 1 : i + 2 >= n - 1 ? n - 1 : i + 2);
        else if (dir === 1) center(i <= 2 ? 0 : i - 2);
      });
      flip.on('flip', function (e) { center(e.data); count(); sharpen(e.data); });
      flip.on('changeOrientation', function () { center(flip.getCurrentPageIndex()); count(); sharpen(flip.getCurrentPageIndex()); });
      center(0);
      sharpen(0);

      var first = book.querySelector('img');
      var done = function () { var l = st.querySelector('.lp-load'); if (l) l.remove(); };
      first.complete ? done() : first.addEventListener('load', done);
      $('cur').textContent = issue.title + '  ·  ' + issue.season;
      var dl = $('dl');
      if (issue.pdf) { dl.href = url(issue.pdf); dl.dataset.name = issue.pdf.split('/').pop(); dl.style.display = ''; } else dl.style.display = 'none';
      root.querySelectorAll('.lp-item').forEach(function (c) { c.setAttribute('aria-current', c.dataset.id == issue.id); });
      count();
    }

    function fromHash() {
      var m = location.hash.match(/^#issue-(\d+)$/);
      return (m && issues.find(function (x) { return x.id == m[1]; })) || issues[0];
    }

    // download the PDF straight away instead of opening it in a tab
    $('dl').addEventListener('click', function (e) {
      var a = e.currentTarget; if (a.dataset.busy) { e.preventDefault(); return; }
      e.preventDefault();
      var label = a.textContent; a.dataset.busy = '1'; a.textContent = 'Downloading…';
      fetch(a.href).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) {
        var u = URL.createObjectURL(b), t = document.createElement('a');
        t.href = u; t.download = a.dataset.name || 'Lyvin_Post.pdf';
        document.body.appendChild(t); t.click(); t.remove();
        setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
      }).catch(function () { window.open(a.href, '_blank'); })
        .then(function () { a.textContent = label; delete a.dataset.busy; });
    });
    $('prev').onclick = function () { flip && flip.flipPrev(); };
    $('next').onclick = function () { flip && flip.flipNext(); };
    document.addEventListener('keydown', function (e) {
      if (!flip || /input|textarea|select/i.test(e.target.tagName)) return;
      var r = root.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return; // only when the block is on screen
      if (e.key === 'ArrowLeft') flip.flipPrev();
      if (e.key === 'ArrowRight') flip.flipNext();
    });
    window.addEventListener('hashchange', function () { var x = fromHash(); if (x && x !== cur) open(x); });

    fetch(BASE + 'issues.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (list) {
      issues = list.sort(function (a, b) { return b.id - a.id; });
      $('row').innerHTML = issues.map(function (x) {
        return '<button type="button" class="lp-item" data-id="' + esc(x.id) + '">' +
          '<img src="' + esc(url(x.folder + '/01.webp')) + '" alt="' + esc(x.title + ', cover') + '" loading="lazy">' +
          '<div><b>' + esc(x.title) + '</b><span>' + esc(x.season) + '</span></div></button>';
      }).join('');
      $('row').addEventListener('click', function (e) {
        var b = e.target.closest('.lp-item'); if (!b) return;
        var x = issues.find(function (i) { return i.id == b.dataset.id; });
        history.replaceState(null, '', '#issue-' + x.id);
        open(x);
        $('stage').scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      open(fromHash());
    }).catch(function () { $('stage').textContent = 'Could not load issues.'; });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
