// Continuum Academy Helpdesk FAQ Interactions

(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var bar = document.getElementById('bar');
  if (bar) {
    window.addEventListener('scroll', function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0) + '%';
    }, { passive: true });
  }

  // Mobile nav drawer
  var navToggle = document.getElementById('navToggle');
  var navPanel = document.getElementById('primaryNav');
  var desktopNav = window.matchMedia('(min-width: 1061px)');
  if (navToggle && navPanel) {
    var setNav = function (open) {
      navPanel.classList.toggle('open', open);
      document.body.classList.toggle('nav-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    };
    navToggle.addEventListener('click', function () {
      setNav(!navPanel.classList.contains('open'));
    });
    navPanel.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () { setNav(false); });
    });
    document.addEventListener('click', function (event) {
      if (navPanel.classList.contains('open') && !navPanel.contains(event.target) && !navToggle.contains(event.target)) {
        setNav(false);
      }
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && navPanel.classList.contains('open')) {
        setNav(false);
        navToggle.focus();
      }
    });
    var handleNavBreakpoint = function (event) {
      if (event.matches) setNav(false);
    };
    if (desktopNav.addEventListener) desktopNav.addEventListener('change', handleNavBreakpoint);
    else desktopNav.addListener(handleNavBreakpoint);
  }

  // Header dropdown menus
  var navDropdowns = Array.prototype.slice.call(document.querySelectorAll('.nav-dd'));
  var hoverDevice = window.matchMedia('(hover: hover) and (pointer: fine)');

  function closeAllDropdowns(exceptWrap) {
    navDropdowns.forEach(function (wrap) {
      if (exceptWrap && wrap === exceptWrap) return;
      var btn = wrap.querySelector('.nav-dd-trigger');
      var menu = wrap.querySelector('.nav-dd-menu');
      if (btn) btn.setAttribute('aria-expanded', 'false');
      if (menu) menu.setAttribute('hidden', '');
    });
  }

  navDropdowns.forEach(function (wrap) {
    var btn = wrap.querySelector('.nav-dd-trigger');
    var menu = wrap.querySelector('.nav-dd-menu');
    var closeTimer = null;
    if (!btn || !menu) return;

    function setOpen(open) {
      clearTimeout(closeTimer);
      if (open) closeAllDropdowns(wrap);
      btn.setAttribute('aria-expanded', String(open));
      if (open) menu.removeAttribute('hidden');
      else menu.setAttribute('hidden', '');
    }

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      setOpen(btn.getAttribute('aria-expanded') !== 'true');
    });

    wrap.addEventListener('mouseenter', function () {
      if (!hoverDevice.matches || !desktopNav.matches) return;
      clearTimeout(closeTimer);
      setOpen(true);
    });

    wrap.addEventListener('mouseleave', function () {
      if (!hoverDevice.matches || !desktopNav.matches) return;
      closeTimer = setTimeout(function () { setOpen(false); }, 140);
    });
  });

  document.addEventListener('click', function (event) {
    if (!event.target.closest('.nav-dd')) closeAllDropdowns();
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      var openBtn = document.querySelector('.nav-dd-trigger[aria-expanded="true"]');
      if (openBtn) {
        closeAllDropdowns();
        openBtn.focus();
      }
    }
  });

  // Theme switcher synced with Continuum landing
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
  var sunIcon = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>';
  var moonIcon = '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>';

  function syncThemeButton() {
    if (!themeButton) return;
    var dark = root.dataset.theme ? root.dataset.theme === 'dark' : !window.matchMedia('(prefers-color-scheme: light)').matches;
    themeButton.setAttribute('aria-pressed', String(dark));
    themeButton.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    themeButton.setAttribute('title', dark ? 'Light mode' : 'Dark mode');
    if (themeIcon) themeIcon.innerHTML = dark ? sunIcon : moonIcon;
    if (themeLabel) themeLabel.textContent = dark ? 'Light mode' : 'Dark mode';
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) {
      m.setAttribute('content', dark ? '#070B12' : '#F8FAFC');
    });
  }
  syncThemeButton();

  if (themeButton) {
    themeButton.addEventListener('click', function () {
      var dark = root.dataset.theme ? root.dataset.theme === 'dark' : !window.matchMedia('(prefers-color-scheme: light)').matches;
      var next = dark ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('continuum.theme', next); } catch (e) {}
      syncThemeButton();
    });
  }

  // FAQ search, 11 category pills, and expand/collapse all
  var searchInput = document.getElementById('faqSearchInput');
  var searchClear = document.getElementById('faqSearchClear');
  var tabsWrap = document.getElementById('faqTabs');
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.faq-tab'));
  var groups = Array.prototype.slice.call(document.querySelectorAll('.faq-group'));
  var items = Array.prototype.slice.call(document.querySelectorAll('.faq-item'));
  var totalCount = items.length;
  var countEl = document.getElementById('faqCount');
  var toggleAllBtn = document.getElementById('faqToggleAll');
  var emptyEl = document.getElementById('faqEmpty');
  var emptyResetBtn = document.getElementById('faqEmptyReset');
  var activeCat = 'all';

  function syncToggleAllLabel() {
    if (!toggleAllBtn) return;
    var visible = items.filter(function (el) { return !el.hasAttribute('hidden'); });
    var allOpen = visible.length > 0 && visible.every(function (el) { return el.hasAttribute('open'); });
    toggleAllBtn.textContent = allOpen ? 'Collapse all' : 'Expand all';
  }

  function filterFaq(options) {
    var autoOpenCategory = options && options.autoOpenCategory;
    var query = (searchInput ? searchInput.value : '').trim().toLowerCase();
    if (searchClear) {
      if (query) searchClear.removeAttribute('hidden');
      else searchClear.setAttribute('hidden', '');
    }

    var visibleCount = 0;
    items.forEach(function (item) {
      var catMatch = activeCat === 'all' || item.dataset.cat === activeCat;
      var text = item.textContent.toLowerCase();
      var searchMatch = !query || text.indexOf(query) !== -1;
      var show = catMatch && searchMatch;
      if (show) {
        item.removeAttribute('hidden');
        visibleCount++;
        if (query || autoOpenCategory) item.setAttribute('open', '');
      } else {
        item.setAttribute('hidden', '');
      }
    });

    groups.forEach(function (group) {
      var hasVisible = !!group.querySelector('.faq-item:not([hidden])');
      if (hasVisible) group.removeAttribute('hidden');
      else group.setAttribute('hidden', '');
    });

    if (countEl) {
      countEl.textContent = 'Showing ' + visibleCount + ' of ' + totalCount + (totalCount === 1 ? ' question' : ' questions');
    }

    if (emptyEl) {
      if (visibleCount === 0) emptyEl.removeAttribute('hidden');
      else emptyEl.setAttribute('hidden', '');
    }

    syncToggleAllLabel();
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      activeCat = tab.dataset.cat || 'all';
      tabs.forEach(function (btn) {
        var on = btn === tab;
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-selected', String(on));
      });
      if (tabsWrap && tab.scrollIntoView) {
        tab.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
      }
      filterFaq({ autoOpenCategory: activeCat !== 'all' });
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', function () { filterFaq(); });
  }

  if (searchClear && searchInput) {
    searchClear.addEventListener('click', function () {
      searchInput.value = '';
      filterFaq();
      searchInput.focus();
    });
  }

  if (emptyResetBtn && searchInput) {
    emptyResetBtn.addEventListener('click', function () {
      searchInput.value = '';
      activeCat = 'all';
      tabs.forEach(function (btn) {
        var on = btn.dataset.cat === 'all';
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-selected', String(on));
      });
      filterFaq();
    });
  }

  if (toggleAllBtn) {
    toggleAllBtn.addEventListener('click', function () {
      var visible = items.filter(function (el) { return !el.hasAttribute('hidden'); });
      var allOpen = visible.length > 0 && visible.every(function (el) { return el.hasAttribute('open'); });
      visible.forEach(function (el) {
        if (allOpen) el.removeAttribute('open');
        else el.setAttribute('open', '');
      });
      syncToggleAllLabel();
    });
  }

  items.forEach(function (item) {
    item.addEventListener('toggle', syncToggleAllLabel);
  });
  filterFaq();

  // Refund Policy modal
  var refundModal = document.getElementById('refundPolicyModal');
  var openRefundBtn = document.getElementById('openRefundPolicy');
  var closeRefundBtn = document.getElementById('closeRefundPolicy');
  var refundBackdrop = document.getElementById('refundPolicyBackdrop');

  function setRefundModal(open) {
    if (!refundModal) return;
    if (open) {
      refundModal.removeAttribute('hidden');
      if (closeRefundBtn) closeRefundBtn.focus();
    } else {
      refundModal.setAttribute('hidden', '');
      if (openRefundBtn) openRefundBtn.focus();
    }
  }

  if (openRefundBtn && refundModal) {
    openRefundBtn.addEventListener('click', function () { setRefundModal(true); });
    if (closeRefundBtn) closeRefundBtn.addEventListener('click', function () { setRefundModal(false); });
    if (refundBackdrop) refundBackdrop.addEventListener('click', function () { setRefundModal(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !refundModal.hasAttribute('hidden')) setRefundModal(false);
    });
  }

  // Back to top
  var topBtn = document.getElementById('top');
  if (topBtn) {
    window.addEventListener('scroll', function () {
      topBtn.classList.toggle('show', window.scrollY > 400);
    }, { passive: true });
    topBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  // Footer newsletter, locale picker & social feedback
  var nlForm = document.getElementById('footNewsletterForm');
  var nlInput = document.getElementById('footNewsletterEmail');
  var nlBtn = document.getElementById('footNewsletterBtn');
  var nlMsg = document.getElementById('footNewsletterMsg');
  var nlTimer = null;
  var nlErrTimer = null;

  if (nlForm && nlInput && nlBtn && nlMsg) {
    nlInput.addEventListener('input', function () {
      nlInput.classList.remove('is-error');
      nlInput.removeAttribute('aria-invalid');
      if (nlMsg.classList.contains('is-error')) {
        nlMsg.textContent = '';
        nlMsg.classList.remove('is-error');
      }
    });

    nlForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var value = nlInput.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        clearTimeout(nlErrTimer);
        nlInput.classList.add('is-error');
        nlInput.setAttribute('aria-invalid', 'true');
        nlMsg.textContent = 'Enter a valid email address to subscribe.';
        nlMsg.className = 'foot-newsletter-msg is-error';
        nlInput.focus();
        nlErrTimer = setTimeout(function () {
          nlInput.classList.remove('is-error');
        }, 1500);
        return;
      }

      clearTimeout(nlTimer);
      clearTimeout(nlErrTimer);
      nlInput.classList.remove('is-error');
      nlInput.removeAttribute('aria-invalid');
      nlBtn.textContent = '✓ Subscribed!';
      nlBtn.classList.add('is-subscribed');
      nlMsg.textContent = 'Confirmed for ' + value + '. Check your inbox for new playbooks.';
      nlMsg.className = 'foot-newsletter-msg is-success';
      nlInput.value = '';
      try { localStorage.setItem('continuum.newsletterEmail', value); } catch (e) {}

      nlTimer = setTimeout(function () {
        nlBtn.textContent = 'Subscribe';
        nlBtn.classList.remove('is-subscribed');
      }, 2000);
    });
  }

  var localeWrap = document.getElementById('footLocaleWrap');
  var localeBtn = document.getElementById('footLocaleBtn');
  var localeLabel = document.getElementById('footLocaleLabel');
  var localeMenu = document.getElementById('footLocaleMenu');

  if (localeWrap && localeBtn && localeLabel && localeMenu) {
    var localeOptions = Array.prototype.slice.call(localeMenu.querySelectorAll('[role="option"]'));

    function applyLocale(nextLocale) {
      localeLabel.textContent = nextLocale;
      localeOptions.forEach(function (opt) {
        opt.setAttribute('aria-selected', String(opt.dataset.locale === nextLocale));
      });
      try { localStorage.setItem('continuum.locale', nextLocale); } catch (e) {}
    }

    function setMenuOpen(open) {
      localeBtn.setAttribute('aria-expanded', String(open));
      if (open) localeMenu.removeAttribute('hidden');
      else localeMenu.setAttribute('hidden', '');
    }

    try {
      var savedLocale = localStorage.getItem('continuum.locale');
      if (savedLocale && localeOptions.some(function (o) { return o.dataset.locale === savedLocale; })) {
        applyLocale(savedLocale);
      }
    } catch (e) {}

    localeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      setMenuOpen(localeBtn.getAttribute('aria-expanded') !== 'true');
    });

    localeOptions.forEach(function (opt) {
      opt.addEventListener('click', function () {
        applyLocale(opt.dataset.locale || 'English (PH)');
        setMenuOpen(false);
        localeBtn.focus();
      });
    });

    document.addEventListener('click', function (e) {
      if (!localeWrap.contains(e.target)) setMenuOpen(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && localeBtn.getAttribute('aria-expanded') === 'true') {
        setMenuOpen(false);
        localeBtn.focus();
      }
    });
  }

  var socialBtns = Array.prototype.slice.call(document.querySelectorAll('.foot-social-btn'));
  var socialToast = document.getElementById('footSocialToast');
  var socialTimer = null;

  if (socialBtns.length && socialToast) {
    socialBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var name = btn.dataset.social || 'Social';
        clearTimeout(socialTimer);
        socialToast.textContent = 'Continuum Academy · ' + name + ' (@continuumacademy)';
        socialToast.classList.add('is-visible');
        socialTimer = setTimeout(function () {
          socialToast.classList.remove('is-visible');
        }, 2200);
      });
    });
  }
})();
