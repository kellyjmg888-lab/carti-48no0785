/* 48노0785 리포트 — 라이트박스 + 섹션 칩 + 인쇄 보조 */
(function () {
  'use strict';

  /* ---------- 섹션 칩 활성 표시 ---------- */
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chipbar .chip'));
  var targets = chips.map(function (c) {
    var id = c.getAttribute('href');
    return id && id.charAt(0) === '#' ? document.querySelector(id) : null;
  });
  function updateChips() {
    var y = window.scrollY + 150;
    var cur = 0;
    for (var i = 0; i < targets.length; i++) {
      var t = targets[i];
      if (!t) continue;
      if (t.getBoundingClientRect().top + window.scrollY <= y) cur = i;
    }
    for (var j = 0; j < chips.length; j++) {
      chips[j].classList.toggle('is-active', j === cur);
    }
    if (cur !== lastCur) {
      lastCur = cur;
      var chip = chips[cur];
      var bar = chip && chip.parentElement;
      if (chip && bar) {
        var br = bar.getBoundingClientRect();
        var cr = chip.getBoundingClientRect();
        var delta = (cr.left + cr.width / 2) - (br.left + br.width / 2);
        if (Math.abs(delta) > 4 && bar.scrollBy) {
          bar.scrollBy({ left: delta, behavior: 'smooth' });
        }
      }
    }
  }
  var lastCur = -1;
  window.addEventListener('scroll', updateChips, { passive: true });
  window.addEventListener('resize', updateChips);
  updateChips();


  /* ---------- 인쇄 / PDF ---------- */
  var printBtn = document.getElementById('printBtn');
  if (printBtn) {
    printBtn.addEventListener('click', function () { window.print(); });
  }
  var reopened = [];
  window.addEventListener('beforeprint', function () {
    reopened = Array.prototype.slice.call(document.querySelectorAll('details:not([open])'));
    reopened.forEach(function (d) { d.open = true; });
  });
  window.addEventListener('afterprint', function () {
    reopened.forEach(function (d) { d.open = false; });
    reopened = [];
  });

  /* ---------- 라이트박스 ---------- */
  var shots = Array.prototype.slice.call(document.querySelectorAll('.shot'));
  var lb = document.getElementById('lightbox');
  if (!lb || !shots.length) return;

  var stage = document.getElementById('lb-stage');
  var img = document.getElementById('lb-img');
  var cap = document.getElementById('lb-cap');
  var count = document.getElementById('lb-count');
  var prevBtn = document.getElementById('lb-prev');
  var nextBtn = document.getElementById('lb-next');
  var closeBtn = document.getElementById('lb-close');
  var hint = document.getElementById('lb-hint');

  var idx = 0;
  var zoomed = false;
  var lastTap = 0;
  var lastTouchZoom = 0;
  var touchStart = null;

  function setZoom(on) {
    zoomed = !!on;
    stage.classList.toggle('zoomed', zoomed);
    if (zoomed) {
      hint.textContent = '두 번 탭하면 원래 크기 · 닫기는 오른쪽 위 ✕';
      stage.scrollTop = 0;
      stage.scrollLeft = 0;
    } else {
      hint.textContent = '좌우로 넘기기 · 두 번 탭하면 확대 · 오른쪽 위 ✕ 로 닫기';
    }
  }

  function show(i) {
    var n = shots.length;
    idx = ((i % n) + n) % n;
    var btn = shots[idx];
    var inner = btn.querySelector('img');
    img.src = btn.getAttribute('data-full') || (inner ? inner.currentSrc || inner.src : '');
    img.alt = inner ? inner.alt : '';
    cap.textContent = btn.getAttribute('data-cap') || (inner ? inner.alt : '');
    count.textContent = (idx + 1) + ' / ' + n;
    prevBtn.disabled = n < 2;
    nextBtn.disabled = n < 2;
    setZoom(false);
    stage.scrollTop = 0;
    stage.scrollLeft = 0;
  }

  function open(i) {
    lb.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    show(i);
  }

  function close() {
    lb.hidden = true;
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    img.removeAttribute('src');
    setZoom(false);
  }

  shots.forEach(function (btn, i) {
    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      open(i);
    });
  });

  closeBtn.addEventListener('click', close);
  prevBtn.addEventListener('click', function () { show(idx - 1); });
  nextBtn.addEventListener('click', function () { show(idx + 1); });

  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(idx - 1);
    else if (e.key === 'ArrowRight') show(idx + 1);
    else if (e.key === '+' || e.key === '=') setZoom(!zoomed);
  });

  /* 두 번 탭 / 더블클릭 확대 */
  stage.addEventListener('dblclick', function (e) {
    if (Date.now() - lastTouchZoom < 800) return; /* 터치 더블탭으로 이미 처리됨 */
    if (e.target && e.target.tagName === 'IMG') {
      e.preventDefault();
      setZoom(!zoomed);
    }
  });

  /* 좌우 스와이프 + 두 번 탭(터치) */
  stage.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) { touchStart = null; return; }
    touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
  }, { passive: true });

  stage.addEventListener('touchend', function (e) {
    if (!touchStart) return;
    var t = e.changedTouches[0];
    var dx = t.clientX - touchStart.x;
    var dy = t.clientY - touchStart.y;
    var dt = Date.now() - touchStart.t;
    touchStart = null;

    if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && dt < 320) {
      var now = Date.now();
      if (now - lastTap < 340) {
        lastTap = 0;
        lastTouchZoom = now;
        setZoom(!zoomed);
      } else {
        lastTap = now;
      }
      return;
    }
    if (!zoomed && dt < 700 && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      show(dx < 0 ? idx + 1 : idx - 1);
    }
  }, { passive: true });
})();
