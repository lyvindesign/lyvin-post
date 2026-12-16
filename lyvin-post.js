/* Lyvin Post flipbook block. Needs page-flip.browser.js loaded first and <div id="lyvin-post"></div> on the page. */
(function () {
  var BASE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');

  function init() {
    var root = document.getElementById('lyvin-post');
    if (!root || root.dataset.ready) return;
    root.dataset.ready = '1';
    root.className = 'lp';
    root.innerHTML =
      '<div class="lp-in">' +
      '<div class="lp-head"><h2>Lyvin Post</h2><p>Our in-villa newspaper: island culture, people, food and the season’s events. A new issue every four months.</p></div>' +
      '<div class="lp-top"><div><p class="lp-cur" data-el="cur">&nbsp;</p><p class="lp-sub" data-el="sub">&nbsp;</p></div>' +
      '<a class="lp-dl" data-el="dl" href="#" target="_blank" rel="noopener" download>Download PDF ↓</a></div>' +
      '<div class="lp-stage" data-el="stage"><div class="lp-load">Loading issue…</div></div>' +
      '<div class="lp-bar"><button type="button" data-el="prev" aria-label="Previous page">←</button>' +
      '<span class="lp-count" data-el="count">–</span>' +
      '<button type="button" data-el="next" aria-label="Next page">→</button></div>' +
      '<div class="lp-arch"><h3>All issues</h3><div class="lp-row" data-el="row"></div></div>' +
      '</div>';

    var $ = function (n) { return root.querySelector('[data-el="' + n + '"]'); };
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
      flip.on('flip', function (e) { center(e.data); count(); });
      flip.on('changeOrientation', function () { center(flip.getCurrentPageIndex()); count(); });
      center(0);

      var first = book.querySelector('img');
      var done = function () { var l = st.querySelector('.lp-load'); if (l) l.remove(); };
      first.complete ? done() : first.addEventListener('load', done);
      $('cur').textContent = issue.title + ' · ' + issue.headline;
      $('sub').textContent = issue.season;
      var dl = $('dl');
      if (issue.pdf) { dl.href = url(issue.pdf); dl.dataset.name = issue.pdf.split('/').pop(); dl.style.display = ''; } else dl.style.display = 'none';
      root.querySelectorAll('.lp-card').forEach(function (c) { c.setAttribute('aria-current', c.dataset.id == issue.id); });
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
        return '<button type="button" class="lp-card" data-id="' + esc(x.id) + '">' +
          '<img src="' + esc(url(x.folder + '/01.webp')) + '" alt="" loading="lazy">' +
          '<b>' + esc(x.title) + '</b><span>' + esc(x.season) + '</span></button>';
      }).join('');
      $('row').addEventListener('click', function (e) {
        var b = e.target.closest('.lp-card'); if (!b) return;
        var x = issues.find(function (i) { return i.id == b.dataset.id; });
        history.replaceState(null, '', '#issue-' + x.id);
        open(x);
        root.scrollIntoView({ behavior: 'smooth' });
      });
      open(fromHash());
    }).catch(function () { $('stage').textContent = 'Could not load issues.'; });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
