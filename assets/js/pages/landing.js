// ---- Apply Admin Visual CMS Edits ----
(function(){
  function applyCms(cms) {
    if (!cms || typeof cms !== "object") return;
    var pill = document.querySelector(".hero-text .pill");
    var h1 = document.querySelector(".hero-text h1");
    var sub = document.querySelector(".hero-text .hero-lead, .hero-text > p:not(.hero-eyebrow)");
    var cta1 = document.querySelector(".hero-text .cta .btn:not(.ghost)");
    if (pill && cms.pill) pill.textContent = cms.pill;
    if (h1 && cms.headline) h1.textContent = cms.headline;
    if (sub && cms.sub) sub.textContent = cms.sub;
    if (cta1 && cms.cta1) cta1.textContent = cms.cta1;
    if (cms.accent) document.documentElement.style.setProperty("--accent", cms.accent);
  }
  try { applyCms(JSON.parse(localStorage.getItem("continuum_cms_landing") || "null")); } catch (e) {}
})();

// ---- Canva-style Full Visual Editor (?edit=1) ----
(function(){
  var EDIT_KEY = "continuum_cms_live_edits";
  var editableSel = "h1, h2, h3, h4, p, .pill, .btn, .tag, .who, .card, .cap2, .pn, .more li, .banner, .price, .plan li, img";
  var els = Array.prototype.slice.call(document.querySelectorAll(editableSel));
  var secs = Array.prototype.slice.call(document.querySelectorAll("section[id]"));

  function applyLive(saved) {
    if (!saved) return;
    if (saved.accent) document.documentElement.style.setProperty("--accent", saved.accent);
    if (Array.isArray(saved.items)) {
      saved.items.forEach(function(item, i){
        if (!els[i] || !item) return;
        if (item.text !== undefined && !els[i].children.length) els[i].textContent = item.text;
        if (item.style) els[i].setAttribute("style", item.style);
      });
    }
    if (Array.isArray(saved.hidden)) {
      secs.forEach(function(s){
        if (saved.hidden.indexOf(s.id) !== -1) s.style.display = "none";
      });
    }
  }
  try {
    var localSaved = JSON.parse(localStorage.getItem(EDIT_KEY) || "null");
    if (localSaved) applyLive(localSaved);
  } catch (e) {}

  if (window.location.search.indexOf("edit=1") === -1) return;

  var session = null;
  try { session = JSON.parse(localStorage.getItem("continuum.session") || "null"); } catch (e) {}
  if (!session || session.role !== "admin") {
    var loginUrl = new URL("login/index.html", window.location.href);
    loginUrl.searchParams.set("redirect", window.location.pathname + window.location.search);
    window.location.replace(loginUrl.href);
    return;
  }

  var st = document.createElement("style");
  st.textContent = ".cms-edit-target{outline:1px dashed rgba(46,168,255,0.35);outline-offset:3px;border-radius:6px;cursor:pointer;}.cms-selected{outline:2px solid #2ea8ff!important;box-shadow:0 0 0 4px rgba(46,168,255,0.2)!important;}.cms-sec-bar{position:absolute;top:14px;right:5vw;z-index:25;display:inline-flex;align-items:center;gap:4px;padding:4px;border-radius:999px;background:rgba(5,12,26,0.88);border:1px solid rgba(46,168,255,0.35);backdrop-filter:blur(10px);box-shadow:0 8px 24px rgba(0,0,0,0.4);}.cms-layer-btn{height:28px;padding:0 10px;border-radius:999px;border:0;background:transparent;color:#d8ecff;font-size:12px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;transition:background .2s,color .2s;}.cms-layer-btn:hover{background:rgba(46,168,255,0.22);color:#fff;}";
  document.head.appendChild(st);

  var selectedEl = null;

  els.forEach(function(el){
    el.classList.add("cms-edit-target");
    if (!el.children.length) el.contentEditable = "true";
    el.addEventListener("click", function(e){
      if (el.tagName === "A") e.preventDefault();
      e.stopPropagation();
      if (selectedEl) selectedEl.classList.remove("cms-selected");
      selectedEl = el;
      el.classList.add("cms-selected");
      var cs = getComputedStyle(el);
      var lbl = document.getElementById("canvaSelLabel");
      if (lbl) lbl.textContent = el.tagName.toLowerCase();
      var fs = document.getElementById("canvaSize");
      if (fs) fs.value = parseInt(cs.fontSize, 10) || 16;
    });
  });

  secs.forEach(function(s){
    s.style.position = "relative";
    var bar = document.createElement("div");
    bar.className = "cms-sec-bar";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cms-layer-btn";
    if (s.style.display === "none") { s.style.display = ""; s.style.opacity = "0.35"; s.dataset.cmsHidden = "1"; }
    btn.textContent = s.dataset.cmsHidden === "1" ? "Show #" + s.id : "Hide #" + s.id;
    btn.onclick = function(){
      var hide = s.dataset.cmsHidden !== "1";
      s.dataset.cmsHidden = hide ? "1" : "0";
      s.style.opacity = hide ? "0.35" : "1";
      btn.textContent = hide ? "Show #" + s.id : "Hide #" + s.id;
    };
    var up = document.createElement("button");
    up.type = "button"; up.className = "cms-layer-btn"; up.textContent = "↑";
    up.onclick = function(){ if (s.previousElementSibling && s.previousElementSibling.tagName === "SECTION") s.parentNode.insertBefore(s, s.previousElementSibling); };
    var dn = document.createElement("button");
    dn.type = "button"; dn.className = "cms-layer-btn"; dn.textContent = "↓";
    dn.onclick = function(){ if (s.nextElementSibling && s.nextElementSibling.tagName === "SECTION") s.parentNode.insertBefore(s.nextElementSibling, s); };
    bar.appendChild(up); bar.appendChild(dn); bar.appendChild(btn);
    s.appendChild(bar);
  });

  var bar = document.createElement("div");
  bar.style.cssText = "position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:9999;display:flex;flex-wrap:nowrap;overflow-x:auto;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;background:rgba(5,12,26,0.94);border:1px solid rgba(46,168,255,0.4);box-shadow:0 16px 40px rgba(0,0,0,0.65);backdrop-filter:blur(14px);color:#fff;font-size:12px;max-width:95vw;white-space:nowrap;";
  bar.innerHTML = "<strong style='color:#2ea8ff;padding:0 4px;' id='canvaSelLabel'>Canva Mode</strong>"
    + "<span style='width:1px;height:18px;background:rgba(255,255,255,0.15);'></span>"
    + "<label style='display:inline-flex;align-items:center;gap:4px;color:#b9d3ee;'>Size<input type='number' id='canvaSize' value='16' min='10' max='96' style='width:46px;height:28px;padding:0 6px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:#091222;color:#fff;text-align:center;'></label>"
    + "<label style='display:inline-flex;align-items:center;gap:4px;color:#b9d3ee;'>Text<input type='color' id='canvaTxtCol' value='#ffffff' style='width:24px;height:24px;border:0;background:transparent;cursor:pointer;'></label>"
    + "<label style='display:inline-flex;align-items:center;gap:4px;color:#b9d3ee;'>Fill<input type='color' id='canvaBgCol' value='#091222' style='width:24px;height:24px;border:0;background:transparent;cursor:pointer;'></label>"
    + "<button id='canvaBold' style='height:28px;padding:0 9px;border-radius:8px;border:1px solid rgba(255,255,255,0.18);background:transparent;color:#fff;font-weight:700;cursor:pointer;'>B</button>"
    + "<button id='canvaAlignL' style='height:28px;padding:0 8px;border-radius:8px;border:1px solid rgba(255,255,255,0.18);background:transparent;color:#fff;cursor:pointer;'>L</button>"
    + "<button id='canvaAlignC' style='height:28px;padding:0 8px;border-radius:8px;border:1px solid rgba(255,255,255,0.18);background:transparent;color:#fff;cursor:pointer;'>C</button>"
    + "<button id='canvaHideEl' style='height:28px;padding:0 10px;border-radius:8px;border:1px solid rgba(255,80,80,0.4);background:transparent;color:#ff8a8a;cursor:pointer;'>Hide</button>"
    + "<label style='height:28px;padding:0 12px;border-radius:999px;border:1px solid rgba(46,168,255,0.45);background:rgba(10,108,240,0.2);color:#fff;cursor:pointer;font-weight:600;display:inline-flex;align-items:center;'>+ Media<input type='file' id='canvaUpload' accept='image/*,video/*' style='display:none;'></label>"
    + "<span style='width:1px;height:18px;background:rgba(255,255,255,0.15);'></span>"
    + "<button id='liveCmsSave' style='height:30px;padding:0 14px;border-radius:999px;border:0;background:linear-gradient(135deg,#0a6cf0,#2ea8ff);color:#fff;font-weight:700;cursor:pointer;'>Save & Publish</button>"
    + "<button id='liveCmsReset' style='height:28px;padding:0 11px;border-radius:999px;border:1px solid rgba(255,255,255,0.2);background:transparent;color:#b9d3ee;cursor:pointer;'>Reset</button>"
    + "<a href='index.html' style='height:28px;padding:0 11px;border-radius:999px;border:1px solid rgba(255,255,255,0.2);color:#fff;text-decoration:none;display:inline-flex;align-items:center;'>Exit</a>"
    + "<a href='admin/index.html#cms' style='height:28px;padding:0 11px;border-radius:999px;border:1px solid rgba(46,168,255,0.45);background:rgba(10,108,240,0.18);color:#fff;text-decoration:none;display:inline-flex;align-items:center;font-weight:600;'>← Admin</a>";
  document.body.appendChild(bar);

  document.getElementById("canvaSize").oninput = function(){ if (selectedEl) selectedEl.style.fontSize = this.value + "px"; };
  document.getElementById("canvaTxtCol").oninput = function(){ if (selectedEl) selectedEl.style.color = this.value; };
  document.getElementById("canvaBgCol").oninput = function(){ if (selectedEl) selectedEl.style.background = this.value; };
  document.getElementById("canvaBold").onclick = function(){ if (selectedEl) selectedEl.style.fontWeight = selectedEl.style.fontWeight === "800" ? "400" : "800"; };
  document.getElementById("canvaAlignL").onclick = function(){ if (selectedEl) selectedEl.style.textAlign = "left"; };
  document.getElementById("canvaAlignC").onclick = function(){ if (selectedEl) selectedEl.style.textAlign = "center"; };
  document.getElementById("canvaHideEl").onclick = function(){ if (selectedEl) selectedEl.style.display = "none"; };
  document.getElementById("canvaUpload").onchange = function(e){
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    var url = URL.createObjectURL(file);
    if (file.type.indexOf("image/") === 0) {
      var reader = new FileReader();
      reader.onload = function(ev){
        if (selectedEl && selectedEl.tagName === "IMG") {
          selectedEl.src = ev.target.result;
        } else {
          var img = document.createElement("img");
          img.src = ev.target.result;
          img.style.cssText = "max-width:100%;border-radius:16px;margin-top:12px;display:block;";
          (selectedEl || document.querySelector(".hero-text")).appendChild(img);
        }
      };
      reader.readAsDataURL(file);
    } else if (file.type.indexOf("video/") === 0) {
      var vid = document.createElement("video");
      vid.src = url;
      vid.controls = true;
      vid.autoplay = true;
      vid.muted = true;
      vid.loop = true;
      vid.style.cssText = "max-width:100%;border-radius:16px;margin-top:12px;display:block;";
      (selectedEl || document.querySelector(".hero-text")).appendChild(vid);
    }
    this.value = "";
  };

  document.getElementById("liveCmsSave").onclick = function(){
    var hidden = secs.filter(function(s){ return s.dataset.cmsHidden === "1"; }).map(function(s){ return s.id; });
    var items = els.map(function(el){
      return {
        text: !el.children.length ? el.textContent : undefined,
        style: el.getAttribute("style") || ""
      };
    });
    localStorage.setItem(EDIT_KEY, JSON.stringify({ items: items, hidden: hidden }));
    this.textContent = "Saved!";
    var self = this;
    setTimeout(function(){ self.textContent = "Save & Publish"; }, 1500);
  };
  document.getElementById("liveCmsReset").onclick = function(){
    localStorage.removeItem(EDIT_KEY);
    window.location.reload();
  };
})();

// ---- Scroll reveal ----
(function(){
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var revealImmediate = function(el){
    el.classList.add('in');
  };
  if (reduced || !('IntersectionObserver' in window)) {
    document.querySelectorAll('.reveal').forEach(revealImmediate);
    return;
  }
  document.documentElement.classList.add('js-reveal');
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      io.unobserve(entry.target);
    });
  }, { threshold: 0.01, rootMargin: '140px 0px' });

  var checkVisible = function(){
    var vh = window.innerHeight || document.documentElement.clientHeight;
    document.querySelectorAll('.reveal:not(.in)').forEach(function(el){
      if (el.getBoundingClientRect().top <= vh + 140) {
        el.classList.add('in');
        io.unobserve(el);
      }
    });
  };

  document.querySelectorAll('.reveal').forEach(function(el, i){
    el.style.transitionDelay = (i % 4) * 50 + 'ms';
    io.observe(el);
  });
  checkVisible();
  window.addEventListener('scroll', checkVisible, { passive: true });
  window.addEventListener('hashchange', function(){ setTimeout(checkVisible, 50); });
})();

// ---- Navigation, filters, FAQ, billing, theme, and signup CTA ----
(function(){
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var bar = document.getElementById('bar');
  if (bar) {
    addEventListener('scroll', function(){
      var max = document.documentElement.scrollHeight - innerHeight;
      bar.style.width = (max > 0 ? Math.min(100, Math.max(0, scrollY / max * 100)) : 0) + '%';
    }, { passive: true });
  }

  // Mobile nav drawer
  var navToggle = document.getElementById('navToggle');
  var navPanel = document.getElementById('primaryNav');
  var desktopNav = window.matchMedia('(min-width: 861px)');
  if (navToggle && navPanel) {
    var setNav = function(open){
      navPanel.classList.toggle('open', open);
      document.body.classList.toggle('nav-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    };
    navToggle.addEventListener('click', function(){
      setNav(!navPanel.classList.contains('open'));
    });
    navPanel.querySelectorAll('a').forEach(function(link){
      link.addEventListener('click', function(){ setNav(false); });
    });
    document.addEventListener('click', function(event){
      if (navPanel.classList.contains('open') && !navPanel.contains(event.target) && !navToggle.contains(event.target)) setNav(false);
    });
    document.addEventListener('keydown', function(event){
      if (event.key === 'Escape' && navPanel.classList.contains('open')) {
        setNav(false);
        navToggle.focus();
      }
    });
    var handleNavBreakpoint = function(event){
      if (event.matches) setNav(false);
    };
    if (desktopNav.addEventListener) desktopNav.addEventListener('change', handleNavBreakpoint);
    else desktopNav.addListener(handleNavBreakpoint);
  }

  // Curriculum track filtering
  var courseCount = document.getElementById('courseCount');
  var tabs = document.querySelectorAll('#courses .tabs button');
  function applyFilter(filterKey) {
    var visible = 0;
    document.querySelectorAll('#courses .card').forEach(function(card){
      var hide = filterKey !== 'all' && card.dataset.cat !== filterKey;
      card.classList.toggle('hide', hide);
      if (!hide) visible++;
    });
    if (courseCount) {
      courseCount.textContent = visible + (visible === 1 ? ' track' : ' tracks');
    }
  }
  tabs.forEach(function(button){
    button.addEventListener('click', function(){
      tabs.forEach(function(item){
        item.classList.toggle('on', item === button);
        item.setAttribute('aria-pressed', String(item === button));
      });
      applyFilter(button.dataset.f);
    });
  });

  // FAQ accordion
  document.querySelectorAll('.q button').forEach(function(button){
    button.addEventListener('click', function(){
      var item = button.parentElement;
      var open = !item.classList.contains('open');
      item.classList.toggle('open', open);
      button.setAttribute('aria-expanded', String(open));
      var answer = document.getElementById(button.getAttribute('aria-controls'));
      if (answer) answer.setAttribute('aria-hidden', String(!open));
    });
  });

  // Monthly / Yearly billing toggle
  var sw = document.getElementById('sw');
  var lblMonthly = document.getElementById('lblMonthly');
  var lblYearly = document.getElementById('lblYearly');
  function setBilling(yearly) {
    if (!sw) return;
    sw.classList.toggle('on', yearly);
    sw.setAttribute('aria-checked', String(yearly));
    if (lblMonthly) lblMonthly.classList.toggle('active', !yearly);
    if (lblYearly) lblYearly.classList.toggle('active', yearly);
    document.querySelectorAll('[data-m]').forEach(function(price){
      price.firstChild.nodeValue = yearly ? price.dataset.y : price.dataset.m;
    });
  }
  if (sw) {
    sw.addEventListener('click', function(){ setBilling(!sw.classList.contains('on')); });
    if (lblMonthly) lblMonthly.addEventListener('click', function(){ setBilling(false); });
    if (lblYearly) lblYearly.addEventListener('click', function(){ setBilling(true); });
  }

  // Signup form validation
  var joinForm = document.getElementById('joinForm');
  var joinEmail = document.getElementById('joinEmail');
  var joinError = document.getElementById('joinError');
  var go = document.getElementById('go');
  if (joinForm && joinEmail && joinError && go) {
    joinEmail.setAttribute('aria-describedby', 'joinError');
    joinEmail.addEventListener('input', function(){
      joinEmail.removeAttribute('aria-invalid');
      joinError.textContent = '';
    });
    joinForm.addEventListener('submit', function(event){
      event.preventDefault();
      var email = joinEmail.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        joinError.textContent = 'Enter a valid email address to continue.';
        joinEmail.setAttribute('aria-invalid', 'true');
        joinEmail.focus();
        return;
      }
      go.textContent = 'Opening signup...';
      window.location.assign('signup/index.html?email=' + encodeURIComponent(email));
    });
  }

  // Theme switcher with localStorage persistence
  var root = document.documentElement;
  try {
    var savedTheme = localStorage.getItem('continuum.theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      root.dataset.theme = savedTheme;
    }
  } catch (e) {}

  var themeButton = document.getElementById('theme');
  var themeIcon = document.getElementById('themeIcon');
  var themeLabel = document.getElementById('themeLabel');
  var sunIcon = '<circle cx="12" cy="12" r="4" fill="currentColor"></circle><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"></path></g>';
  var moonIcon = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" fill="currentColor"></path>';
  function syncThemeButton(){
    if (!themeButton) return;
    var dark = root.dataset.theme ? root.dataset.theme === 'dark' : !matchMedia('(prefers-color-scheme: light)').matches;
    themeButton.setAttribute('aria-pressed', String(dark));
    themeButton.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    if (themeIcon) themeIcon.innerHTML = dark ? sunIcon : moonIcon;
    if (themeLabel) themeLabel.textContent = dark ? 'Switch to light theme' : 'Switch to dark theme';
  }
  syncThemeButton();
  if (themeButton) {
    themeButton.addEventListener('click', function(){
      var dark = root.dataset.theme ? root.dataset.theme === 'dark' : !matchMedia('(prefers-color-scheme: light)').matches;
      var next = dark ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('continuum.theme', next); } catch (e) {}
      syncThemeButton();
    });
  }

  // Back to top
  var topBtn = document.getElementById('top');
  if (topBtn) {
    addEventListener('scroll', function(){topBtn.classList.toggle('show', scrollY > 600);}, { passive: true });
    topBtn.addEventListener('click', function(){scrollTo({top:0, behavior: reduced ? 'auto' : 'smooth'});});
  }
})();

// ---- Interactive Masterclass Workbench (#demo) ----
(function(){
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var IMAGES = [
    'src/assets/images/academy_masterclass_stage_1796872784815.jpg',
    'src/assets/images/executive_strategy_session_1796872785322.jpg',
    'src/assets/images/mentor_studio_keynote_1796872787927.jpg'
  ];
  var FALLBACK = {
    Marketing: {
      h: 222,
      img: IMAGES[0],
      l: [
        ['Know your audience', 500, ['Build a simple customer profile', 'Speak your audience’s exact language']],
        ['Craft an offer people want', 665, ['Turn features into concrete outcomes', 'Write a clear, testable value promise']],
        ['Content that earns attention', 580, ['Lead with customer problems first', 'Repurpose one strong framework across channels']],
        ['Measure what matters', 435, ['Pick three commercial metrics to track', 'Refine messaging weekly using buyer feedback']]
      ]
    },
    Mindset: {
      h: 38,
      img: IMAGES[2],
      l: [
        ['Build a steady growth mindset', 390, ['Treat high-stakes projects as deliberate practice', 'Convert setbacks into structured feedback']],
        ['Design habits that hold', 550, ['Start with focused fifteen-minute blocks', 'Protect deep work before noon']],
        ['Retain what you study', 620, ['Apply active recall after every chapter', 'Brief your team to reinforce key models']]
      ]
    },
    Sales: {
      h: 204,
      img: IMAGES[1],
      l: [
        ['Lead stronger discovery calls', 470, ['Ask diagnostic questions that clarify urgency', 'Listen for budget and decision criteria first']],
        ['Navigate objections calmly', 530, ['Separate pricing concern from value gaps', 'Anchor proposals to measurable ROI']],
        ['Follow up with precision', 410, ['Share tailored next steps within two hours', 'Build multi-stakeholder trust over time']]
      ]
    },
    Leadership: {
      h: 245,
      img: IMAGES[2],
      l: [
        ['Lead teams with clarity', 480, ['Set quarterly outcomes everyone understands', 'Communicate trade-offs transparently']],
        ['Give direct, useful feedback', 520, ['Stay specific, timely, and constructive', 'Turn review meetings into clear commitments']],
        ['Delegate without friction', 600, ['Define ownership boundaries upfront', 'Celebrate measurable execution milestones']]
      ]
    }
  };

  var cat = 'Marketing', idx = 0, pos = 0, rate = 1.25, playing = !reduced, SIM = 14000, done = {}, D = FALLBACK, iv = null;
  var $ = function(id){ return document.getElementById(id); };
  var demoWrap = document.querySelector('.demo'), vs = $('vs'), vbg = $('vbg'), vtitle = $('vtitle'), vcat = $('vcat'), vspeedLabel = $('vspeedLabel'), vdur = $('vdur'), vtime = $('vtime'), vprog = $('vprog'), vpts = $('vpoints'), lessons = $('lessons'), vplay = $('vplay'), vtrack = $('vtrack'), chips = $('chips'), speedCtrl = $('speedCtrl');
  if (!vs || !vtitle || !lessons || !vplay || !vtrack || !chips) return;

  function esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function fmt(s){ var m = Math.floor(s / 60), x = Math.floor(s % 60); return m + ':' + (x < 10 ? '0' : '') + x; }

  function buildData(){
    var c = window.__continuumCatalogue;
    if (c && c.disciplines && c.disciplines.length) {
      var out = {};
      c.disciplines.slice(0, 6).forEach(function(d, i){
        var items = (c.videos || []).filter(function(v){ return v.discipline_id === d.id; }).slice(0, 4);
        if (!items.length) return;
        out[d.title || d.name || d.id] = {
          h: 210 + ((i * 35) % 80),
          img: IMAGES[i % IMAGES.length],
          l: items.map(function(v){
            var pts = (Array.isArray(v.outcomes) && v.outcomes.length ? v.outcomes : [v.summary || 'Practical executive masterclass']).slice(0, 2);
            return [v.title, Math.max(60, (Number(v.minutes) || 12) * 60), pts];
          })
        };
      });
      if (Object.keys(out).length) return out;
    }
    return FALLBACK;
  }

  function list(){
    lessons.innerHTML = D[cat].l.map(function(l, i){
      return '<button type="button" class="lsn' + (i === idx ? ' on' : '') + (done[cat + i] ? ' done' : '') + '" data-i="' + i + '" aria-current="' + (i === idx) + '"><div class="no">' + (done[cat + i] ? '✓' : '0' + (i + 1)) + '</div><div><b>' + esc(l[0]) + '</b><small>' + fmt(l[1]) + ' min</small></div><span class="lsn-bars" aria-hidden="true"><i></i><i></i><i></i></span></button>';
    }).join('');
  }

  var playSvg = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"></path></svg>';
  var pauseSvg = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"></rect><rect x="14" y="5" width="4" height="14" rx="1"></rect></svg>';

  function syncPlay(){
    vplay.innerHTML = playing ? pauseSvg : playSvg;
    vplay.setAttribute('aria-label', playing ? 'Pause preview' : 'Play preview');
    vplay.setAttribute('aria-pressed', String(playing));
    if (demoWrap) demoWrap.classList.toggle('is-paused', !playing);
  }

  function updateProgress(){
    var percent = Math.round(pos * 100);
    vprog.style.width = (pos * 100) + '%';
    vtime.textContent = fmt(pos * D[cat].l[idx][1]);
    vtrack.setAttribute('aria-valuenow', String(percent));
    vtrack.setAttribute('aria-valuetext', fmt(pos * D[cat].l[idx][1]) + ' of ' + fmt(D[cat].l[idx][1]));
  }

  function load(i){
    idx = i;
    pos = 0;
    var l = D[cat].l[i];
    vtitle.style.animation = 'none';
    void vtitle.offsetWidth;
    vtitle.style.animation = '';
    vtitle.textContent = l[0];
    vcat.textContent = cat;
    vs.style.setProperty('--vh', D[cat].h);
    if (vbg && D[cat].img) {
      vbg.style.display = '';
      vbg.src = D[cat].img;
    }
    vdur.textContent = fmt(l[1]);
    vpts.innerHTML = l[2].map(function(p, k){
      return '<li style="animation-delay:' + (k * 0.15 + 0.1) + 's">' + esc(p) + '</li>';
    }).join('');
    list();
    updateProgress();
  }

  lessons.addEventListener('click', function(e){
    var b = e.target.closest('.lsn');
    if (b) {
      load(+b.dataset.i);
      playing = true;
      syncPlay();
    }
  });
  vplay.addEventListener('click', function(){
    playing = !playing;
    syncPlay();
  });

  function seekTo(value){
    pos = Math.min(1, Math.max(0, value));
    updateProgress();
  }
  vtrack.addEventListener('click', function(e){
    var r = vtrack.getBoundingClientRect();
    seekTo((e.clientX - r.left) / r.width);
  });
  vtrack.addEventListener('keydown', function(e){
    var step = e.shiftKey ? 0.1 : 0.05;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') seekTo(pos + step);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') seekTo(pos - step);
    else if (e.key === 'PageUp') seekTo(pos + 0.2);
    else if (e.key === 'PageDown') seekTo(pos - 0.2);
    else if (e.key === 'Home') seekTo(0);
    else if (e.key === 'End') seekTo(1);
    else return;
    e.preventDefault();
  });

  if (speedCtrl) {
    speedCtrl.querySelectorAll('button').forEach(function(btn){
      btn.addEventListener('click', function(){
        rate = Number(btn.dataset.speed) || 1;
        speedCtrl.querySelectorAll('button').forEach(function(x){
          x.classList.toggle('on', x === btn);
          x.setAttribute('aria-pressed', String(x === btn));
        });
        if (vspeedLabel) vspeedLabel.textContent = rate.toFixed(rate === 1 ? 1 : 2).replace(/\.00$/, '.0') + '× · Captions on';
      });
    });
  }

  function tick(){
    clearInterval(iv);
    iv = setInterval(function(){
      if (!playing) return;
      pos += (100 / SIM) * rate;
      if (pos >= 1) {
        done[cat + idx] = 1;
        load((idx + 1) % D[cat].l.length);
      }
      updateProgress();
    }, 100);
  }

  function boot(){
    D = buildData();
    done = {};
    idx = 0;
    pos = 0;
    var names = Object.keys(D);
    cat = names[0];
    chips.innerHTML = names.map(function(n, i){
      return '<button type="button"' + (i === 0 ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + esc(n) + '</button>';
    }).join('');
    chips.querySelectorAll('button').forEach(function(b){
      b.addEventListener('click', function(){
        chips.querySelectorAll('button').forEach(function(x){
          x.classList.toggle('on', x === b);
          x.setAttribute('aria-pressed', String(x === b));
        });
        cat = b.textContent;
        load(0);
      });
    });
    load(0);
    syncPlay();
    tick();
  }

  window.__continuumDemoBoot = boot;
  boot();
})();

// ---- Hero Studio Product Mockup (#heroMockup) ----
(function(){
  var mockup = document.getElementById('heroMockup');
  if (!mockup) return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var chapters = [
    {
      headerMeta: 'Strategy · Ch. 01 of 03',
      track: 'Business & Strategy',
      kicker: 'Executive Advisor · 15 min chapter',
      title: 'Positioning Against Price Wars',
      photo: 'src/assets/images/academy_masterclass_stage_1796872784815.jpg',
      duration: 900,
      startPos: 0.34
    },
    {
      headerMeta: 'Commercial · Ch. 02 of 03',
      track: 'Commercial Growth',
      kicker: 'Advisory Faculty · 12.5 min chapter',
      title: 'Designing Margin-First Offers',
      photo: 'src/assets/images/executive_strategy_session_1796872785322.jpg',
      duration: 750,
      startPos: 0.22
    },
    {
      headerMeta: 'Leadership · Ch. 03 of 03',
      track: 'Executive Leadership',
      kicker: 'Practitioner Mentor · 14.75 min chapter',
      title: 'Executive Decision Cadence',
      photo: 'src/assets/images/mentor_studio_keynote_1796872787927.jpg',
      duration: 885,
      startPos: 0.48
    }
  ];

  var headerMeta = document.getElementById('hmHeaderMeta');
  var trackTag = document.getElementById('hmTrackTag');
  var mentor = document.getElementById('hmMentor');
  var title = document.getElementById('hmTitle');
  var photo = document.getElementById('hmPhoto');
  var timeEl = document.getElementById('hmTime');
  var fill = document.getElementById('hmProgressFill');
  var playBtn = document.getElementById('hmPlayBtn');
  var rows = Array.prototype.slice.call(mockup.querySelectorAll('.hm-row'));
  if (!rows.length || !playBtn || !fill || !timeEl) return;

  var playSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"></path></svg>';
  var pauseSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"></rect><rect x="14" y="5" width="4" height="14" rx="1"></rect></svg>';

  var activeIdx = 0;
  var progress = chapters[0].startPos;
  var isPlaying = !reduced;

  function fmtTime(sec) {
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function renderProgress() {
    var dur = chapters[activeIdx].duration;
    fill.style.width = (progress * 100).toFixed(1) + '%';
    timeEl.textContent = fmtTime(progress * dur) + ' / ' + fmtTime(dur);
  }

  function renderPlayState() {
    playBtn.innerHTML = isPlaying ? pauseSvg : playSvg;
    playBtn.setAttribute('aria-label', isPlaying ? 'Pause mockup preview' : 'Play mockup preview');
    playBtn.setAttribute('aria-pressed', String(isPlaying));
  }

  function selectChapter(idx) {
    activeIdx = idx;
    var item = chapters[idx];
    progress = item.startPos;
    if (headerMeta) headerMeta.textContent = item.headerMeta;
    if (trackTag) trackTag.textContent = item.track;
    if (mentor) mentor.textContent = item.kicker;
    if (title) title.textContent = item.title;
    if (photo && item.photo) {
      photo.style.display = '';
      photo.src = item.photo;
    }
    rows.forEach(function(row, i){
      var on = i === idx;
      row.classList.toggle('is-active', on);
      row.setAttribute('aria-selected', String(on));
    });
    renderProgress();
  }

  rows.forEach(function(row){
    row.addEventListener('click', function(){
      var idx = Number(row.dataset.hmIdx) || 0;
      selectChapter(idx);
      isPlaying = true;
      renderPlayState();
    });
  });

  playBtn.addEventListener('click', function(){
    isPlaying = !isPlaying;
    renderPlayState();
  });

  renderPlayState();
  renderProgress();

  setInterval(function(){
    if (!isPlaying) return;
    progress += 0.008;
    if (progress >= 1) {
      selectChapter((activeIdx + 1) % chapters.length);
      return;
    }
    renderProgress();
  }, 200);
})();

// ---- Partnership panels ----
(function(){
  var ps = document.querySelectorAll('.pn');
  if (!ps.length) return;
  function act(p){
    ps.forEach(function(x){
      var active = x === p;
      var body = x.querySelector('.pbody');
      x.classList.toggle('active', active);
      x.setAttribute('aria-expanded', String(active));
      if (body) body.setAttribute('aria-hidden', String(!active));
    });
  }
  ps.forEach(function(p, index){
    var body = p.querySelector('.pbody');
    var heading = p.querySelector('h3');
    if (body) {
      if (!body.id) body.id = 'brandPanel' + (index + 1);
      p.setAttribute('aria-controls', body.id);
    }
    if (heading) p.setAttribute('aria-label', heading.textContent.trim());
    p.addEventListener('click', function(){ act(p); });
    p.addEventListener('keydown', function(e){
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        act(p);
      }
    });
  });
  act(document.querySelector('.pn.active') || ps[0]);
})();

// ---- Catalogue-driven courses + demo player ----
(function(){
  function esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  try {
    var discs = JSON.parse(localStorage.getItem('continuum.catalogue.disciplines') || '[]');
    var vids = JSON.parse(localStorage.getItem('continuum.catalogue.videos') || '[]');
    if (!discs.length) return;

    var coursesGrid = document.querySelector('#courses .courses-grid');
    var tabs = document.querySelector('#courses .tabs');
    var courseCount = document.getElementById('courseCount');
    if (coursesGrid && tabs) {
      tabs.innerHTML = '<button type="button" class="on" data-f="all" aria-pressed="true">All tracks</button>' +
        discs.map(function(d, i){ return '<button type="button" data-f="d' + i + '" aria-pressed="false">' + esc(d.name || d.title || d.id) + '</button>'; }).join('');

      var TRACK_THUMBS = [
        'src/assets/images/track_digital_marketing_1796874553673.jpg',
        'src/assets/images/track_sales_leadership_1796874554780.jpg',
        'src/assets/images/track_design_brand_1796874555663.jpg',
        'src/assets/images/track_data_analytics_1796874556357.jpg'
      ];
      coursesGrid.innerHTML = discs.map(function(d, i){
        var items = vids.filter(function(v){ return v.discipline_id === d.id; });
        var avg = items.length ? (items.reduce(function(s, v){ return s + (Number(v.rating) || 0); }, 0) / items.length).toFixed(1) : '';
        var mins = items.reduce(function(s, v){ return s + (Number(v.minutes) || 0); }, 0);
        return '<article class="card course-card reveal in" data-cat="d' + i + '">'
          + '<div class="course-media"><img src="' + TRACK_THUMBS[i % TRACK_THUMBS.length] + '" alt="' + esc(d.title || d.name || '') + '" referrerpolicy="no-referrer" onerror="this.style.display=\'none\'"></div>'
          + '<div class="course-content">'
          + '<div class="meta"><span>' + esc(d.name || d.title || '') + '</span><span aria-hidden="true">·</span><span>' + items.length + ' masterclass' + (items.length === 1 ? '' : 'es') + '</span>' + (mins ? '<span aria-hidden="true">·</span><span>' + mins + ' min</span>' : '') + (avg && Number(avg) > 0 ? '<span aria-hidden="true">·</span><span>' + avg + ' rating</span>' : '') + '</div>'
          + '<h3>' + esc(d.title || d.name || d.id) + '</h3>'
          + '<p>' + esc(d.blurb || d.goal || 'Executive masterclasses designed for practical leadership.') + '</p>'
          + '<a class="card-link" href="home/index.html">Explore track <span aria-hidden="true">→</span></a>'
          + '</div>'
          + '</article>';
      }).join('');

      if (courseCount) courseCount.textContent = discs.length + (discs.length === 1 ? ' track' : ' tracks');

      tabs.querySelectorAll('button').forEach(function(button){
        button.addEventListener('click', function(){
          tabs.querySelectorAll('button').forEach(function(item){
            item.classList.toggle('on', item === button);
            item.setAttribute('aria-pressed', String(item === button));
          });
          var visible = 0;
          document.querySelectorAll('#courses .card').forEach(function(card){
            var hide = button.dataset.f !== 'all' && card.dataset.cat !== button.dataset.f;
            card.classList.toggle('hide', hide);
            if (!hide) visible++;
          });
          if (courseCount) courseCount.textContent = visible + (visible === 1 ? ' track' : ' tracks');
        });
      });
    }

    window.__continuumCatalogue = { disciplines: discs, videos: vids };
    if (typeof window.__continuumDemoBoot === 'function') window.__continuumDemoBoot();
  } catch (e) {}
})();
