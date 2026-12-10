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
    el.style.transitionDelay = el.dataset.delay ? el.dataset.delay : ((i % 4) * 50 + 'ms');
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

  // Consistent section scroll positioning + active nav state
  var siteNav = document.querySelector('.site-nav');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-links a[href^="#"]'));
  var trackedSections = navLinks.map(function(link){
    var id = (link.getAttribute('href') || '').slice(1);
    return { link: link, id: id, el: id ? document.getElementById(id) : null };
  }).filter(function(item){ return !!item.el; });

  function getNavOffset() {
    return siteNav ? Math.ceil(siteNav.getBoundingClientRect().height) : 64;
  }

  function setActiveNavLink(targetId) {
    navLinks.forEach(function(link){
      var active = link.getAttribute('href') === '#' + targetId;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  var lockSpyUntil = 0;
  document.querySelectorAll('a[href^="#"]').forEach(function(anchor){
    anchor.addEventListener('click', function(event){
      var href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      var id = href.slice(1);
      var target = document.getElementById(id);
      if (!target) return;
      event.preventDefault();
      var top = id === 'hero'
        ? 0
        : Math.max(0, Math.round(target.getBoundingClientRect().top + window.scrollY - getNavOffset()));
      lockSpyUntil = Date.now() + 700;
      if (id !== 'hero') setActiveNavLink(id);
      else setActiveNavLink('');
      target.querySelectorAll('.reveal').forEach(function(el){ el.classList.add('in'); });
      window.scrollTo({ top: top, behavior: reduced ? 'auto' : 'smooth' });
      try { history.replaceState(null, '', '#' + id); } catch (e) {}
    });
  });

  if (trackedSections.length) {
    var spyRaf = 0;
    var updateNavSpy = function(){
      spyRaf = 0;
      if (Date.now() < lockSpyUntil) return;
      var marker = getNavOffset() + 36;
      var currentId = '';
      trackedSections.forEach(function(item){
        if (item.el.getBoundingClientRect().top <= marker) currentId = item.id;
      });
      setActiveNavLink(currentId);
    };
    window.addEventListener('scroll', function(){
      if (!spyRaf) spyRaf = requestAnimationFrame(updateNavSpy);
    }, { passive: true });
    updateNavSpy();
  }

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

// ---- Continuum Video Teaser Reels (#demo) ----
(function(){
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var stage = document.querySelector('.teaser-stage');
  var bg = document.getElementById('teaserBg');
  var tag = document.getElementById('teaserTag');
  var stateEl = document.getElementById('teaserState');
  var headline = document.getElementById('teaserHeadline');
  var beatEl = document.getElementById('teaserBeat');
  var playBtn = document.getElementById('teaserPlayBtn');
  var prevBtn = document.getElementById('teaserPrev');
  var nextBtn = document.getElementById('teaserNext');
  var track = document.getElementById('teaserTrack');
  var prog = document.getElementById('teaserProg');
  var timeEl = document.getElementById('teaserTime');
  var durEl = document.getElementById('teaserDur');
  var items = Array.prototype.slice.call(document.querySelectorAll('.teaser-item'));
  if (!stage || !bg || !headline || !beatEl || !playBtn || !track || !items.length) return;

  var REELS = [
    {
      tag: 'Brand Film · 0:45',
      dur: 45,
      img: 'src/assets/images/academy_masterclass_stage_1796872784815.jpg',
      headline: 'Philippine Business Education, Reimagined.',
      beats: [
        '320+ studio-produced masterclasses in strategy, marketing, and leadership.',
        'Focused 15-minute chapters built for leaders on the move.',
        'Watch anywhere—desktop, tablet, or mobile.'
      ]
    },
    {
      tag: 'Mansmith Series · 1:00',
      dur: 60,
      img: 'src/assets/images/executive_strategy_session_1796872785322.jpg',
      headline: 'Where Studio Craft Meets Boardroom Rigor.',
      beats: [
        'Created in partnership with Mansmith and Fielders, Inc.',
        'Real Philippine industry cases—zero generic textbook filler.',
        'Earn verified digital credentials as you complete tracks.'
      ]
    },
    {
      tag: 'Commercial Growth · 0:38',
      dur: 38,
      img: 'src/assets/images/mentor_studio_keynote_1796872787927.jpg',
      headline: 'Playbooks Built for Immediate Execution.',
      beats: [
        'Learn marketing positioning, pricing discipline, and consultative sales.',
        'Download field worksheets your team can apply the same afternoon.',
        'Join 120+ practitioner mentors across 18 business tracks.'
      ]
    },
    {
      tag: 'Faculty Access · 0:30',
      dur: 30,
      img: 'assets/images/masterclass-banner.jpg',
      headline: 'Empowering Campuses & Corporate Teams.',
      beats: [
        'Bridge classroom theory with real corporate decision-making.',
        'Track team watch hours, onboarding cohorts, and progress dashboards.',
        'Start learning or sponsor a local business educator today.'
      ]
    }
  ];

  var idx = 0;
  var pos = 0;
  var beatIdx = 0;
  var playing = !reduced;
  var SIM = 12000;
  var iv = null;

  var playSvg = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"></path></svg>';
  var pauseSvg = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"></rect><rect x="14" y="5" width="4" height="14" rx="1"></rect></svg>';

  function fmt(sec){
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function syncPlay(){
    playBtn.innerHTML = playing ? pauseSvg : playSvg;
    playBtn.setAttribute('aria-label', playing ? 'Pause teaser' : 'Play teaser');
    playBtn.setAttribute('aria-pressed', String(playing));
    if (stateEl) stateEl.textContent = playing ? 'Playing reel' : 'Paused';
    stage.classList.toggle('is-paused', !playing);
  }

  function renderBeat(nextBeatIdx){
    if (nextBeatIdx === beatIdx) return;
    beatIdx = nextBeatIdx;
    beatEl.style.animation = 'none';
    void beatEl.offsetWidth;
    beatEl.style.animation = '';
    beatEl.textContent = REELS[idx].beats[beatIdx] || REELS[idx].beats[0];
  }

  function updateProgress(){
    var r = REELS[idx];
    var pct = Math.round(pos * 100);
    if (prog) prog.style.width = (pos * 100) + '%';
    if (timeEl) timeEl.textContent = fmt(pos * r.dur);
    track.setAttribute('aria-valuenow', String(pct));
    track.setAttribute('aria-valuetext', fmt(pos * r.dur) + ' of ' + fmt(r.dur));
    var b = Math.min(r.beats.length - 1, Math.floor(pos * r.beats.length));
    renderBeat(b);
  }

  function loadReel(nextIdx){
    idx = (nextIdx + REELS.length) % REELS.length;
    var r = REELS[idx];
    pos = 0;
    beatIdx = -1;

    bg.style.display = '';
    bg.src = r.img;
    if (tag) tag.textContent = r.tag;
    if (durEl) durEl.textContent = fmt(r.dur);

    headline.style.animation = 'none';
    void headline.offsetWidth;
    headline.style.animation = '';
    headline.textContent = r.headline;

    items.forEach(function(item, i){
      var active = i === idx;
      item.classList.toggle('on', active);
      item.setAttribute('aria-current', String(active));
    });

    renderBeat(0);
    updateProgress();
  }

  function seekTo(v){
    pos = Math.min(1, Math.max(0, v));
    updateProgress();
  }

  items.forEach(function(item){
    item.addEventListener('click', function(){
      loadReel(Number(item.dataset.reel) || 0);
      playing = true;
      syncPlay();
    });
  });

  playBtn.addEventListener('click', function(){
    playing = !playing;
    syncPlay();
  });

  if (prevBtn) prevBtn.addEventListener('click', function(){ loadReel(idx - 1); });
  if (nextBtn) nextBtn.addEventListener('click', function(){ loadReel(idx + 1); });

  track.addEventListener('click', function(e){
    var rect = track.getBoundingClientRect();
    seekTo((e.clientX - rect.left) / rect.width);
  });

  track.addEventListener('keydown', function(e){
    var step = e.shiftKey ? 0.1 : 0.05;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') seekTo(pos + step);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') seekTo(pos - step);
    else if (e.key === 'Home') seekTo(0);
    else if (e.key === 'End') seekTo(1);
    else return;
    e.preventDefault();
  });

  clearInterval(iv);
  iv = setInterval(function(){
    if (!playing) return;
    pos += 100 / SIM;
    if (pos >= 1) {
      loadReel(idx + 1);
    } else {
      updateProgress();
    }
  }, 100);

  loadReel(0);
  syncPlay();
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
