(function(){
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var counters = document.querySelectorAll('.count');

  /* ---------- preloader ---------- */
  var loader = document.getElementById('loader');
  var lnum = document.getElementById('loader-num');
  var lbar = document.getElementById('loader-bar');
  var booted = false;

  function boot(){
    if(booted) return;
    booted = true;
    document.body.classList.remove('loading');
    document.documentElement.classList.add('ready');
    initCounters();
  }

  if(loader && !reduced){
    document.body.classList.add('loading');
    var t0 = performance.now(), MIN = 1500, shown = 0, finished = false;
    var loaded = document.readyState === 'complete';
    window.addEventListener('load', function(){ loaded = true; });

    function tick(t){
      if(finished) return;
      var el = t - t0;
      var target = Math.min(96, (el / MIN) * 96);
      if(target > shown) shown = target;
      lnum.textContent = Math.round(shown);
      lbar.style.width = shown + '%';
      if(!(loaded && el >= MIN)) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    function finish(){
      if(finished) return;
      finished = true;
      lnum.textContent = '100';
      lbar.style.width = '100%';
      setTimeout(function(){
        boot();
        loader.classList.add('done');
        setTimeout(function(){ loader.style.display = 'none'; }, 1100);
      }, 220);
    }
    (function guard(){
      if(finished) return;
      if(loaded && performance.now() - t0 >= MIN) finish();
      else setTimeout(guard, 80);
    })();
    setTimeout(finish, 4800);
  } else {
    if(loader) loader.style.display = 'none';
    boot();
  }

  /* ---------- scroll progress ---------- */
  var prog = document.getElementById('scroll-progress');
  var ticking = false;

  function onScroll(){
    if(prog){
      var max = document.documentElement.scrollHeight - window.innerHeight;
      prog.style.width = (max > 0 ? (window.scrollY / max * 100) : 0) + '%';
    }
    ticking = false;
  }
  window.addEventListener('scroll', function(){
    if(!ticking){ ticking = true; requestAnimationFrame(onScroll); }
  }, {passive:true});
  onScroll();

  /* ---------- menu overlay ---------- */
  var overlay = document.getElementById('overlay');
  var openBtn = document.getElementById('menu-open');
  var closeBtn = document.getElementById('menu-close');

  function setMenu(open){
    if(!overlay) return;
    overlay.classList.toggle('open', open);
    openBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.style.overflow = open ? 'hidden' : '';
    if(open) closeBtn.focus(); else openBtn.focus();
  }
  if(overlay && openBtn && closeBtn){
    openBtn.addEventListener('click', function(){ setMenu(true); });
    closeBtn.addEventListener('click', function(){ setMenu(false); });
    document.addEventListener('keydown', function(e){
      if(e.key === 'Escape' && overlay.classList.contains('open')) setMenu(false);
    });
    overlay.querySelectorAll('a').forEach(function(a){
      a.addEventListener('click', function(){ setMenu(false); });
    });
  }

  /* ---------- reveal ---------- */
  var revealGroups = [
    ['.intro-grid > *', 80],
    ['.sec-head > *', 60],
    ['.facts > div', 80],
    ['.list .item', 55],
    ['.gallery figure', 70],
    ['.cols3 .col', 90],
    ['.brands span', 22],
    ['.rev-agg', 0],
    ['.q', 50],
    ['.route-list li', 45],
    ['.route-card', 80],
    ['.calc-field', 70],
    ['.calc-result', 90],
    ['.book-grid > *', 90],
    ['.foot-links a', 40],
    ['.foot-row > *', 70],
    ['.svc', 60],
    ['.cards a', 60],
    ['.page-hero > *', 70],
    ['.map-box', 80]
  ];

  if(!reduced && 'IntersectionObserver' in window){
    var ro = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(e.isIntersecting){ e.target.classList.add('in'); ro.unobserve(e.target); }
      });
    }, {threshold:.05, rootMargin:'0px 0px -3% 0px'});

    revealGroups.forEach(function(group){
      [].forEach.call(document.querySelectorAll(group[0]), function(el, i){
        var r = el.getBoundingClientRect();
        if(r.top < window.innerHeight * 0.95) return;
        el.classList.add('reveal');
        el.style.transitionDelay = (i * group[1]) + 'ms';
        ro.observe(el);
      });
    });

    [].forEach.call(document.querySelectorAll('h2.statement'), function(el){
      var r = el.getBoundingClientRect();
      if(r.top < window.innerHeight * 0.95) return;
      el.classList.add('reveal-clip');
      ro.observe(el);
    });
  }

  /* ---------- pointer motion ---------- */
  if(!reduced && window.matchMedia('(hover:hover) and (pointer:fine)').matches){
    [].forEach.call(document.querySelectorAll('.gallery figure, .col .thumb'), function(el){
      el.classList.add('tilt');
      el.addEventListener('mousemove', function(e){
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - .5;
        var py = (e.clientY - r.top) / r.height - .5;
        el.style.transform = 'perspective(800px) rotateX(' + (-py * 6).toFixed(2) + 'deg) rotateY(' + (px * 6).toFixed(2) + 'deg) translateY(-5px)';
      });
      el.addEventListener('mouseleave', function(){ el.style.transform = ''; });
    });
  }

  /* ---------- image parallax ---------- */
  if(!reduced){
    var pImgs = [].slice.call(document.querySelectorAll('.gallery figure img, .col .thumb img'));
    var pBusy = false;
    function pUpdate(){
      var vh = window.innerHeight;
      pImgs.forEach(function(img){
        var r = img.getBoundingClientRect();
        if(r.bottom < -120 || r.top > vh + 120) return;
        var rel = (r.top + r.height / 2 - vh / 2) / vh;
        img.style.transform = 'translate3d(0,' + (rel * -20).toFixed(1) + 'px,0) scale(1.1)';
      });
      pBusy = false;
    }
    window.addEventListener('scroll', function(){
      if(!pBusy){ pBusy = true; requestAnimationFrame(pUpdate); }
    }, {passive:true});
    window.addEventListener('resize', pUpdate);
    pUpdate();
  }

  /* ---------- counters ---------- */

  function animateCount(el){
    var to = parseFloat(el.getAttribute('data-to'));
    var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
    var start = null, dur = 1300;
    function fmt(v){
      return dec ? v.toFixed(dec).replace('.', ',') : String(Math.round(v));
    }
    function step(t){
      if(start === null) start = t;
      var p = Math.min(1, (t - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(to * eased);
      if(p < 1) requestAnimationFrame(step); else el.textContent = fmt(to);
    }
    if(reduced){ el.textContent = fmt(to); return; }
    requestAnimationFrame(step);
  }

  function initCounters(){
    if(!counters || !counters.length) return;
    if(reduced || !('IntersectionObserver' in window)){
      [].forEach.call(counters, function(c){
        var to = parseFloat(c.getAttribute('data-to'));
        var dec = parseInt(c.getAttribute('data-dec') || '0', 10);
        c.textContent = dec ? to.toFixed(dec).replace('.', ',') : String(to);
      });
      return;
    }
    var co = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(e.isIntersecting){ animateCount(e.target); co.unobserve(e.target); }
      });
    }, {threshold:.6});
    [].forEach.call(counters, function(c){ co.observe(c); });
  }

  /* ---------- calculator ---------- */
  var cc = document.getElementById('cc');
  if(cc){
    var ccVal = document.getElementById('cc-val');
    var countField = document.getElementById('count-field');
    var sumOut = document.getElementById('calc-sum');
    var termOut = document.getElementById('calc-term');
    var dds = document.querySelectorAll('.dd');
    var ddValues = { work: '6500|2|el', cls: '1', urg: '1' };

    var money = function(n){ return new Intl.NumberFormat('ru-RU').format(Math.round(n / 100) * 100) + ' ₽'; };
    var plural = function(n, one, few, many){
      var m10 = n % 10, m100 = n % 100;
      if(m10 === 1 && m100 !== 11) return one;
      if(m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
      return many;
    };
    var recalc = function(){
      var parts = ddValues.work.split('|');
      var base = parseFloat(parts[0]), days = parseFloat(parts[1]), unit = parts[2];
      var count = unit === 'el' ? parseInt(cc.value, 10) : 1;
      countField.style.display = unit === 'el' ? '' : 'none';
      ccVal.textContent = cc.value;
      var total = base * count * parseFloat(ddValues.cls) * parseFloat(ddValues.urg);
      sumOut.textContent = money(total * 0.9) + ' – ' + money(total * 1.25);
      var d = Math.max(1, Math.round(days * (unit === 'el' ? Math.ceil(count / 2) : 1)));
      termOut.textContent = 'срок ' + d + ' ' + plural(d, 'день', 'дня', 'дней');
    };

    var closeAll = function(except){
      [].forEach.call(dds, function(d){
        if(d !== except){
          d.classList.remove('open');
          d.querySelector('.dd-btn').setAttribute('aria-expanded', 'false');
        }
      });
    };

    [].forEach.call(dds, function(dd){
      var btn = dd.querySelector('.dd-btn');
      var list = dd.querySelector('.dd-list');
      var out = dd.querySelector('.dd-val');
      var name = dd.getAttribute('data-name');
      [].forEach.call(list.children, function(li){ li.tabIndex = -1; });

      var pick = function(li){
        [].forEach.call(list.children, function(x){ x.setAttribute('aria-selected', 'false'); });
        li.setAttribute('aria-selected', 'true');
        ddValues[name] = li.getAttribute('data-v');
        dd.setAttribute('data-value', ddValues[name]);
        out.textContent = li.textContent;
        dd.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
        btn.focus();
        recalc();
      };

      btn.addEventListener('click', function(e){
        e.stopPropagation();
        var open = !dd.classList.contains('open');
        closeAll(dd);
        dd.classList.toggle('open', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        if(open){
          (list.querySelector('[aria-selected="true"]') || list.firstElementChild).focus();
        }
      });
      btn.addEventListener('keydown', function(e){
        if(e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' '){
          e.preventDefault();
          dd.classList.add('open');
          btn.setAttribute('aria-expanded', 'true');
          (list.querySelector('[aria-selected="true"]') || list.firstElementChild).focus();
        }
      });
      list.addEventListener('click', function(e){
        var li = e.target.closest ? e.target.closest('li[role="option"]') : null;
        if(li) pick(li);
      });
      list.addEventListener('keydown', function(e){
        var items = [].slice.call(list.children);
        var idx = items.indexOf(document.activeElement);
        if(e.key === 'ArrowDown'){ e.preventDefault(); (items[idx + 1] || items[0]).focus(); }
        else if(e.key === 'ArrowUp'){ e.preventDefault(); (items[idx - 1] || items[items.length - 1]).focus(); }
        else if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); if(document.activeElement.matches('li')) pick(document.activeElement); }
        else if(e.key === 'Escape'){ dd.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.focus(); }
      });
    });

    document.addEventListener('click', function(){ closeAll(null); });
    cc.addEventListener('input', recalc);
    cc.addEventListener('change', recalc);
    recalc();
  }

  /* ---------- faq ---------- */
  document.querySelectorAll('.q-head').forEach(function(btn){
    btn.addEventListener('click', function(){
      var q = btn.parentElement;
      var body = q.querySelector('.q-body');
      var open = q.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      body.style.height = open ? body.scrollHeight + 'px' : '0px';
    });
  });

  /* ---------- reviews toggle ---------- */
  var revs = [].slice.call(document.querySelectorAll('.reviews .rv'));
  var moreBtn = document.getElementById('more-reviews');
  if(moreBtn && revs.length > 6){
    revs.slice(6).forEach(function(el){ el.classList.add('is-hidden'); });
    moreBtn.addEventListener('click', function(){
      var expanded = moreBtn.getAttribute('aria-expanded') === 'true';
      revs.slice(6).forEach(function(el){
        el.classList.toggle('is-hidden', expanded);
        if(!expanded) el.classList.add('in');
      });
      moreBtn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
      moreBtn.innerHTML = expanded
        ? 'Показать все ' + revs.length + ' отзывов <span aria-hidden="true">↓</span>'
        : 'Свернуть отзывы <span aria-hidden="true">↑</span>';
    });
  }

  /* ---------- booking form ---------- */
  var form = document.getElementById('bk-form');
  if(form){
    var ok = document.getElementById('m-ok');
    form.addEventListener('submit', function(e){
      e.preventDefault();
      var name = document.getElementById('m-name');
      var phone = document.getElementById('m-phone');
      var valid = true;
      var nameOk = name.value.trim().length > 0;
      document.getElementById('f-name').classList.toggle('invalid', !nameOk);
      if(!nameOk) valid = false;
      var phoneOk = phone.value.replace(/\D/g, '').length >= 10;
      document.getElementById('f-phone').classList.toggle('invalid', !phoneOk);
      if(!phoneOk) valid = false;
      if(!valid){ (nameOk ? phone : name).focus(); return; }
      ok.classList.add('show');
      ok.scrollIntoView({block:'nearest', behavior:'smooth'});
      form.reset();
    });
  }
})();

/* ===== Гармония: калькулятор курса и формы ===== */
(function(){
  /* --- калькулятор курса --- */
  var calc = document.getElementById('course');
  if(calc){
    var sel = document.getElementById('course-prog');
    var rng = document.getElementById('course-n');
    var nOut = document.getElementById('course-n-val');
    var ab = document.getElementById('course-ab');
    var sumOut = document.getElementById('course-sum');
    var saveOut = document.getElementById('course-save');
    var money = function(n){ return new Intl.NumberFormat('ru-RU').format(Math.round(n)) + ' ₽'; };
    var plural = function(n, one, few, many){
      var m10 = n % 10, m100 = n % 100;
      if(m10 === 1 && m100 !== 11) return one;
      if(m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
      return many;
    };
    var recalc = function(){
      var opt = sel.options[sel.selectedIndex];
      var price = parseFloat(opt.getAttribute('data-price')) || 0;
      var abon = parseFloat(opt.getAttribute('data-abon')) || 0;
      var n = parseInt(rng.value, 10);
      nOut.textContent = n;
      var full = price * n;
      var total = full;
      if(ab.checked && abon){
        var packs = Math.floor(n / 5), rest = n % 5;
        total = packs * abon + rest * price;
      }
      sumOut.textContent = money(total);
      var save = full - total;
      saveOut.textContent = save > 0
        ? 'выгода ' + money(save) + ' · ' + n + ' ' + plural(n, 'сеанс', 'сеанса', 'сеансов')
        : n + ' ' + plural(n, 'сеанс', 'сеанса', 'сеансов') + ' по прайсу';
    };
    sel.addEventListener('change', recalc);
    rng.addEventListener('input', recalc);
    ab.addEventListener('change', recalc);
    recalc();
  }

  /* --- формы заявки --- */
  [].forEach.call(document.querySelectorAll('form.js-form'), function(form){
    form.addEventListener('submit', function(e){
      e.preventDefault();
      var name = form.querySelector('input[name="name"]');
      var phone = form.querySelector('input[name="phone"]');
      var okBox = form.querySelector('.ok');
      var valid = true;
      var nameFld = name.closest('.fld');
      var phoneFld = phone.closest('.fld');
      var nameOk = name.value.trim().length > 1;
      nameFld.classList.toggle('invalid', !nameOk);
      if(!nameOk) valid = false;
      var phoneOk = phone.value.replace(/\D/g, '').length >= 10;
      phoneFld.classList.toggle('invalid', !phoneOk);
      if(!phoneOk) valid = false;
      if(!valid){ (nameOk ? phone : name).focus(); return; }
      okBox.classList.add('show');
      okBox.scrollIntoView({block:'nearest', behavior:'smooth'});
      form.reset();
    });
  });
})();

/* ===== Гармония: страховка появления блоков при переходе по якорю ===== */
(function(){
  var busy = false;
  function forceVisible(){
    busy = false;
    var vh = window.innerHeight;
    [].forEach.call(document.querySelectorAll('.reveal-clip:not(.in), .reveal:not(.in)'), function(el){
      var r = el.getBoundingClientRect();
      if(r.top < vh * 0.95 && r.bottom > 0) el.classList.add('in');
    });
  }
  function schedule(){
    if(busy) return;
    busy = true;
    requestAnimationFrame(forceVisible);
  }
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('hashchange', function(){ setTimeout(forceVisible, 350); });
  window.addEventListener('load', function(){ setTimeout(forceVisible, 250); });
  document.addEventListener('DOMContentLoaded', function(){ setTimeout(forceVisible, 900); });
})();
