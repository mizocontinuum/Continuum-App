/**
 * Continuum Academy - Admin Studio Controller
 * Full local catalogue, series, learner directory, and visual CMS management.
 */
import {
  assetUrl,
  clearAllContent,
  deleteCategory,
  deleteDiscipline,
  deleteUserRecord,
  deleteVideo,
  formatReleaseLabel,
  getFavoriteIds,
  getProgressMap,
  hydrateAdminActivityFromServer,
  hydrateCatalogueFromServer,
  hydrateUsersFromServer,
  isComingSoon,
  listAdminLearnerActivity,
  listCategories,
  listDisciplines,
  listUsers,
  listVideos,
  loadSampleData,
  saveCategory,
  saveDiscipline,
  saveUserRecord,
  saveVideo,
  setTop10Slot,
  showToast,
  syncCatalogueToServer,
  watchLink
} from '../store.js?v=7';
import { initPageChrome } from '../app-chrome.js';

document.addEventListener('DOMContentLoaded', async () => {
  const session = await initPageChrome();
  if (!session || session.role !== 'admin') return;
  await Promise.all([
    hydrateCatalogueFromServer(),
    hydrateUsersFromServer(),
    hydrateAdminActivityFromServer()
  ]);

  /* ── Navigation & Section Routing ──────────────────────────────────────── */
  const navLinks = Array.from(document.querySelectorAll('.admin-nav .admin-nav-link[href^="#"]'));
  const viewIds = navLinks.map((a) => a.getAttribute('href').slice(1));
  const breadcrumb = document.querySelector('.breadcrumb strong');
  const categoriesBlock = document.getElementById('categoriesBlock');
  const seriesBlock = document.getElementById('seriesBlock');
  const collectionTabBtns = Array.from(document.querySelectorAll('[data-collections-tab]'));

  function setCollectionsTab(tab = 'all') {
    const mode = ['all', 'categories', 'series'].includes(tab) ? tab : 'all';
    if (categoriesBlock) categoriesBlock.hidden = mode === 'series';
    if (seriesBlock) seriesBlock.hidden = mode === 'categories';
    collectionTabBtns.forEach((btn) => {
      const active = btn.dataset.collectionsTab === mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }

  collectionTabBtns.forEach((btn) => {
    btn.addEventListener('click', () => setCollectionsTab(btn.dataset.collectionsTab));
  });

  function switchAdminView(targetId) {
    let resolvedId = targetId;
    if (targetId === 'categories' || targetId === 'series') {
      resolvedId = 'collections';
      setCollectionsTab(targetId);
    }
    const id = viewIds.includes(resolvedId) ? resolvedId : viewIds[0];
    viewIds.forEach((vid) => {
      const sec = document.getElementById(vid);
      if (sec) sec.classList.toggle('admin-view-hidden', vid !== id);
    });
    navLinks.forEach((a) => {
      const isMatch = a.getAttribute('href') === '#' + id;
      a.classList.toggle('active', isMatch);
      if (isMatch) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    const activeLink = navLinks.find((a) => a.getAttribute('href') === '#' + id);
    const label = activeLink?.querySelector('span')?.textContent || 'Overview';
    if (breadcrumb) breadcrumb.textContent = label;
    document.title = `${label} · Continuum Admin`;
  }

  function navigateToView(id) {
    window.history.replaceState(null, '', '#' + id);
    switchAdminView(id);
  }

  navLinks.forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      navigateToView(a.getAttribute('href').slice(1));
    });
  });

  document.querySelectorAll('.pipe-node[href^="#"], [data-nav-jump]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const id = link.dataset.navJump || link.getAttribute('href').slice(1);
      navigateToView(id);
    });
  });

  window.addEventListener('hashchange', () => {
    switchAdminView(window.location.hash ? window.location.hash.slice(1) : viewIds[0]);
  });
  switchAdminView(window.location.hash ? window.location.hash.slice(1) : viewIds[0]);

  /* ── Visual CMS ────────────────────────────────────────────────────────── */
  const cmsForm = document.getElementById('cmsForm');
  if (cmsForm) {
    const pillIn = document.getElementById('cmsPill');
    const headIn = document.getElementById('cmsHeadline');
    const subIn = document.getElementById('cmsSub');
    const ctaIn = document.getElementById('cmsCta1');
    const accIn = document.getElementById('cmsAccent');
    const sponsorIn = document.getElementById('cmsSponsorHead');
    const pricingIn = document.getElementById('cmsPricingHead');
    const prevPill = document.getElementById('cmsPrevPill');
    const prevHead = document.getElementById('cmsPrevHead');
    const prevSub = document.getElementById('cmsPrevSub');
    const prevBtn = document.getElementById('cmsPrevBtn');

    const defaults = {
      pill: '✨ New courses every week',
      headline: 'Learn without limits, from anywhere.',
      sub: 'Interactive lessons, expert mentors and a community that keeps you moving. Study on your phone, your laptop, or both.',
      cta1: 'Start learning free',
      accent: '#0a6cf0',
      sponsorHead: 'Uplift Philippine Business Education',
      pricingHead: 'Executive Membership & Corporate Access'
    };

    const syncPreview = () => {
      prevPill.textContent = pillIn.value || defaults.pill;
      prevPill.style.color = accIn.value;
      prevHead.textContent = headIn.value || defaults.headline;
      prevSub.textContent = subIn.value || defaults.sub;
      prevBtn.textContent = ctaIn.value || defaults.cta1;
      prevBtn.style.background = accIn.value;
    };

    const loadCms = () => {
      let saved = {};
      try { saved = JSON.parse(localStorage.getItem('continuum_cms_landing') || '{}'); } catch (_) {}
      const d = { ...defaults, ...(saved && typeof saved === 'object' ? saved : {}) };
      pillIn.value = d.pill;
      headIn.value = d.headline;
      subIn.value = d.sub;
      ctaIn.value = d.cta1;
      accIn.value = d.accent;
      if (sponsorIn) sponsorIn.value = d.sponsorHead;
      if (pricingIn) pricingIn.value = d.pricingHead;
      syncPreview();
    };

    [pillIn, headIn, subIn, ctaIn, accIn, sponsorIn, pricingIn]
      .filter(Boolean)
      .forEach((el) => el.addEventListener('input', syncPreview));

    cmsForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        pill: pillIn.value.trim() || defaults.pill,
        headline: headIn.value.trim() || defaults.headline,
        sub: subIn.value.trim() || defaults.sub,
        cta1: ctaIn.value.trim() || defaults.cta1,
        accent: accIn.value,
        sponsorHead: sponsorIn?.value.trim() || defaults.sponsorHead,
        pricingHead: pricingIn?.value.trim() || defaults.pricingHead
      };
      try { localStorage.setItem('continuum_cms_landing', JSON.stringify(payload)); } catch (_) {}
      const synced = await syncCatalogueToServer();
      showToast(synced ? 'Published! Landing page updated for all visitors.' : 'Saved locally (server sync failed).', !synced);
    });

    const cmsReset = document.getElementById('cmsResetBtn');
    if (cmsReset) {
      cmsReset.addEventListener('click', async () => {
        localStorage.removeItem('continuum_cms_landing');
        loadCms();
        await syncCatalogueToServer();
        showToast('CMS reset to default.');
      });
    }
    loadCms();
  }

  /* ── Ambient Starlight Canvas ──────────────────────────────────────────── */
  if (!document.getElementById('adminStars')) {
    const c = document.createElement('canvas');
    c.id = 'adminStars';
    c.className = 'admin-stars';
    c.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(c, document.body.firstChild);
    const ctx = c.getContext('2d');
    const dots = Array.from({ length: 75 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00035,
      vy: (Math.random() - 0.5) * 0.00035,
      r: 0.6 + Math.random() * 1.4,
      p: Math.random() * 6.28
    }));
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      c.width = window.innerWidth * dpr;
      c.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    window.addEventListener('resize', resize);
    resize();
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      let t = 0;
      (function loop() {
        t += 0.025;
        const w = window.innerWidth, h = window.innerHeight;
        ctx.clearRect(0, 0, w, h);
        for (let i = 0; i < dots.length; i++) {
          const d = dots[i];
          d.x = (d.x + d.vx + 1) % 1;
          d.y = (d.y + d.vy + 1) % 1;
          const a = 0.18 + 0.5 * (0.5 + 0.5 * Math.sin(t + d.p));
          ctx.fillStyle = `rgba(150, 220, 255, ${a.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(d.x * w, d.y * h, d.r, 0, Math.PI * 2);
          ctx.fill();
        }
        requestAnimationFrame(loop);
      })();
    }
  }

  /* ── Clear / Sample Catalogue Controls ─────────────────────────────────── */
  const resetBtn = document.getElementById('resetAdminDataBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (!window.confirm('Clear all series, masterclasses, and watch history on this device? Accounts and CMS edits will be kept.')) return;
      clearAllContent();
      currentPage = 1;
      render();
      showToast('All content cleared! You can now add fresh test data.');
    });
  }

  const loadSampleBtn = document.getElementById('loadSampleDataBtn');
  if (loadSampleBtn) {
    loadSampleBtn.addEventListener('click', () => {
      if (!window.confirm('Load the built-in sample series and masterclasses? This replaces your current catalogue.')) return;
      loadSampleData();
      currentPage = 1;
      render();
      showToast('Sample catalogue loaded!');
    });
  }

  /* ── Shared DOM Helpers & References ───────────────────────────────────── */
  const contentRows = document.getElementById('contentRows');
  const categoryGrid = document.getElementById('categoryGrid');
  const disciplineGrid = document.getElementById('disciplineGrid');
  const disciplineChart = document.getElementById('disciplineChart');
  const categoryFilter = document.getElementById('categoryFilter');
  const disciplineFilter = document.getElementById('disciplineFilter');
  const statusFilter = document.getElementById('statusFilter');
  const searchInput = document.getElementById('contentSearch');
  const emptyState = document.getElementById('tableEmpty');
  const prevPageBtn = document.getElementById('prevPageBtn');
  const nextPageBtn = document.getElementById('nextPageBtn');
  const showAllBtn = document.getElementById('showAllBtn');
  const pageStatus = document.getElementById('pageStatus');

  const videoEditor = document.getElementById('videoEditor');
  const videoForm = document.getElementById('videoForm');
  const episodeFieldsRow = document.getElementById('episodeFieldsRow');
  const seriesRequiredMark = document.getElementById('seriesRequiredMark');
  const episodeSuggestionHint = document.getElementById('episodeSuggestionHint');
  const releaseAtWrap = document.getElementById('releaseAtWrap');
  const trailerClipsList = document.getElementById('trailerClipsList');
  const addTrailerClipBtn = document.getElementById('addTrailerClipBtn');
  const aiGenerateTrailerBtn = document.getElementById('aiGenerateTrailerBtn');
  const top10SlotsGrid = document.getElementById('top10SlotsGrid');
  const clearTop10Btn = document.getElementById('clearTop10Btn');
  const episodesModal = document.getElementById('episodesModal');
  const episodesManagerList = document.getElementById('episodesManagerList');
  const episodesModalTitle = document.getElementById('episodesModalTitle');
  const episodesModalSubtitle = document.getElementById('episodesModalSubtitle');
  const addEpisodeFromSeriesBtn = document.getElementById('addEpisodeFromSeriesBtn');

  const categoryVideosModal = document.getElementById('categoryVideosModal');
  const categoryVideosManagerList = document.getElementById('categoryVideosManagerList');
  const categoryVideosModalTitle = document.getElementById('categoryVideosModalTitle');
  const categoryVideosModalSubtitle = document.getElementById('categoryVideosModalSubtitle');
  const addMovieFromCategoryBtn = document.getElementById('addMovieFromCategoryBtn');

  const fields = {
    id: document.getElementById('videoId'),
    title: document.getElementById('videoTitle'),
    contentType: document.getElementById('videoContentType'),
    category: document.getElementById('videoCategory'),
    series: document.getElementById('videoSeries'),
    seasonNumber: document.getElementById('videoSeasonNumber'),
    episodeNumber: document.getElementById('videoEpisodeNumber'),
    discipline: document.getElementById('videoDiscipline'),
    top10Rank: document.getElementById('videoTop10Rank'),
    speaker: document.getElementById('videoSpeaker'),
    minutes: document.getElementById('videoMinutes'),
    tag: document.getElementById('videoTag'),
    highlight: document.getElementById('videoHighlight'),
    videoUrl: document.getElementById('videoUrl'),
    thumbnail: document.getElementById('videoThumbnail'),
    poster: document.getElementById('videoPoster'),
    sortOrder: document.getElementById('videoSortOrder'),
    comingSoon: document.getElementById('videoComingSoon'),
    releaseAt: document.getElementById('videoReleaseAt'),
    trailer: document.getElementById('videoTrailer'),
    trailerTagline: document.getElementById('videoTrailerTagline'),
    trailerTeaser: document.getElementById('videoTrailerTeaser'),
    summary: document.getElementById('videoSummary'),
    outcomes: document.getElementById('videoOutcomes'),
    featured: document.getElementById('videoFeatured')
  };

  let currentTrailerClips = [];
  let currentAiMeta = null;
  let activeManagedSeriesId = null;
  let activeManagedCategoryId = null;

  const categoryEditor = document.getElementById('categoryEditor');
  const categoryForm = document.getElementById('categoryForm');
  const categoryFields = {
    id: document.getElementById('categoryId'),
    title: document.getElementById('categoryTitleInput'),
    goal: document.getElementById('categoryGoalInput'),
    order: document.getElementById('categoryOrderInput'),
    blurb: document.getElementById('categoryBlurbInput')
  };

  const seriesEditor = document.getElementById('seriesEditor');
  const seriesForm = document.getElementById('seriesForm');
  const seriesFields = {
    id: document.getElementById('seriesId'),
    title: document.getElementById('seriesTitleInput'),
    goal: document.getElementById('seriesGoalInput'),
    order: document.getElementById('seriesOrderInput'),
    blurb: document.getElementById('seriesBlurbInput')
  };

  const userRows = document.getElementById('userRows');
  const userSearch = document.getElementById('userSearch');
  const userRoleFilter = document.getElementById('userRoleFilter');
  const userEmpty = document.getElementById('userEmpty');
  const userEditor = document.getElementById('userEditor');
  const userForm = document.getElementById('userForm');
  const userFields = {
    id: document.getElementById('userIdInput'),
    name: document.getElementById('userNameInput'),
    email: document.getElementById('userEmailInput'),
    role: document.getElementById('userRoleInput'),
    plan: document.getElementById('userPlanInput'),
    job: document.getElementById('userJobInput'),
    org: document.getElementById('userOrgInput'),
    password: document.getElementById('userPasswordInput')
  };

  const PAGE_SIZE = 10;
  let currentPage = 1;
  let showAllRows = false;

  const iconMarkup = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"></rect><path d="m10 9 5 3-5 3z"></path></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"></path></svg>',
    edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"></path></svg>',
    delete: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="m19 6-1 14H6L5 6"></path><path d="M10 11v5M14 11v5"></path></svg>',
    watch: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><path d="M15 3h6v6"></path><path d="M10 14 21 3"></path></svg>'
  };

  const PLAN_LABELS = {
    '': 'Free Trial',
    '6-months': '6-Month Pass',
    '12-months': '12-Month Pass',
    'corporate': 'Corporate Yearly',
    'educator-sponsor': 'Educator Sponsor',
    'admin': 'Admin Studio'
  };

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function getDisciplineName(id) {
    return listDisciplines().find((item) => item.id === id)?.title || '';
  }

  function getCategoryName(video) {
    if (!video) return 'Unassigned';
    if (typeof video === 'string') {
      return listCategories().find((c) => c.id === video)?.title || getDisciplineName(video) || 'Unassigned';
    }
    const cats = listCategories();
    const byCatId = video.category_id && cats.find((c) => c.id === video.category_id)?.title;
    return byCatId || video.discipline || video.category || getDisciplineName(video.series_id || video.discipline_id) || 'Unassigned';
  }

  function refreshCategoryOptions() {
    const categories = listCategories();
    const selectedFilter = categoryFilter?.value || '';
    const selectedEditor = fields.category?.value || '';

    categoryFilter?.replaceChildren(new Option('All categories', ''));
    fields.category?.replaceChildren(new Option('No category / Optional', ''));

    categories.forEach((cat) => {
      categoryFilter?.add(new Option(cat.title, cat.id));
      fields.category?.add(new Option(cat.title, cat.id));
    });

    if (categoryFilter) {
      categoryFilter.value = categories.some((c) => c.id === selectedFilter) ? selectedFilter : '';
    }
    if (fields.category) {
      fields.category.value = categories.some((c) => c.id === selectedEditor) ? selectedEditor : '';
    }
  }

  function refreshDisciplineOptions() {
    const disciplines = listDisciplines();
    const selectedFilter = disciplineFilter.value;
    const selectedEditor = fields.series?.value;

    disciplineFilter.replaceChildren(new Option('All series', ''));
    fields.series?.replaceChildren(new Option('No series (Standalone)', ''));

    disciplines.forEach((discipline) => {
      disciplineFilter.add(new Option(discipline.title, discipline.id));
      fields.series?.add(new Option(discipline.title, discipline.id));
    });

    disciplineFilter.value = disciplines.some((item) => item.id === selectedFilter) ? selectedFilter : '';
    if (fields.series) fields.series.value = disciplines.some((item) => item.id === selectedEditor) ? selectedEditor : '';
  }

  function renderStats(videos, disciplines, users, categories) {
    const playable = videos.filter((video) => video.video_url).length;
    const totalCollections = categories.length + disciplines.length;
    document.getElementById('statVideos').textContent = String(videos.length);
    document.getElementById('statDisciplines').textContent = String(categories.length);
    const seriesFoot = document.getElementById('statSeriesFoot');
    if (seriesFoot) seriesFoot.textContent = `${disciplines.length} series`;
    document.getElementById('statFeatured').textContent = String(videos.filter((video) => video.featured).length);
    document.getElementById('statPlayback').textContent = String(playable);
    document.getElementById('contentCount').textContent = String(videos.length);
    document.getElementById('navVideoCount').textContent = String(videos.length);
    const navCollections = document.getElementById('navCollectionsCount');
    if (navCollections) navCollections.textContent = String(totalCollections);
    const totalCollEl = document.getElementById('collectionsTotalCount');
    if (totalCollEl) totalCollEl.textContent = String(totalCollections);
    document.getElementById('navUserCount').textContent = String(users.length);
    const catsCountEl = document.getElementById('categoriesCount');
    if (catsCountEl) catsCountEl.textContent = String(categories.length);
    const seriesCountEl = document.getElementById('seriesCount');
    if (seriesCountEl) seriesCountEl.textContent = String(disciplines.length);
    document.getElementById('usersCount').textContent = String(users.length);
    const pipeCollections = document.getElementById('pipeCollections');
    if (pipeCollections) pipeCollections.textContent = String(totalCollections);
    const pipeCollectionsLabel = document.getElementById('pipeCollectionsLabel');
    if (pipeCollectionsLabel) pipeCollectionsLabel.textContent = `${categories.length} cats · ${disciplines.length} series`;
    document.getElementById('pipeVideos').textContent = String(videos.length);
    document.getElementById('pipeLive').textContent = String(videos.length);
  }

  function renderSurfaces(videos, disciplines, categories) {
    const list = document.getElementById('surfaceList');
    if (!list) return;
    const playable = videos.filter((video) => video.video_url).length;
    const surfaces = [
      { label: 'Home feed', desc: 'Hero carousel + Category & Top 10 rows', href: '../home/', count: videos.length },
      { label: 'Movies', desc: 'All videos pivoted by Category', href: '../home/#movies', count: categories.length },
      { label: 'Series', desc: 'Episodic series & Ep 1, 2, 3 playback', href: '../home/#series', count: disciplines.length },
      { label: 'Library', desc: 'Watch history, paused & completed', href: '../home/#cartoons', count: videos.length },
      { label: 'My List', desc: 'Saved watchlist & playback queue', href: '../home/#mylist', count: playable }
    ];
    list.replaceChildren(...surfaces.map((surface) => {
      const item = node('li', 'surface-row');
      const link = node('a', 'surface-link');
      link.href = surface.href;
      link.target = '_blank';
      link.rel = 'noopener';
      const copy = node('span', 'surface-copy');
      copy.append(node('strong', '', surface.label), node('small', '', surface.desc));
      link.append(copy, node('span', 'surface-count', String(surface.count)), node('span', 'surface-go', '↗'));
      item.append(link);
      return item;
    }));
  }

  function renderHealth(videos, disciplines, categories) {
    const wrap = document.getElementById('healthRows');
    if (!wrap) return;
    if (!videos.length) {
      wrap.replaceChildren(node('p', 'chart-empty', 'Add masterclasses to measure catalogue readiness.'));
      return;
    }
    const total = videos.length;
    const categoryIds = new Set(categories.map((c) => c.id));
    const disciplineIds = new Set(disciplines.map((d) => d.id));
    const rows = [
      { label: 'Playback ready', desc: 'Has a video file or URL attached', value: videos.filter((v) => v.video_url).length },
      { label: 'Assigned to a Category or Series', desc: 'Organized for student browsing', value: videos.filter((v) => categoryIds.has(v.category_id) || disciplineIds.has(v.series_id || v.discipline_id)).length },
      { label: 'Featured on Home', desc: 'Pinned for members to discover', value: videos.filter((v) => v.featured).length },
      { label: 'Top 10 curated', desc: 'Assigned to Home Top #1–#10', value: videos.filter((v) => Number(v.top10_rank) >= 1 && Number(v.top10_rank) <= 10).length }
    ];
    wrap.replaceChildren(...rows.map((row) => {
      const pct = Math.round((row.value / total) * 100);
      const item = node('div', 'health-row');
      const head = node('div', 'health-head');
      head.append(node('span', 'health-label', row.label), node('span', 'health-value', `${row.value} / ${total}`));
      const track = node('div', 'health-track');
      const fill = node('div', 'health-fill');
      fill.style.width = `${Math.max(pct, row.value ? 4 : 0)}%`;
      track.append(fill);
      const desc = node('small', 'health-desc', `${row.desc} · ${pct}%`);
      item.append(head, track, desc);
      return item;
    }));
  }

  function renderChart(videos, disciplines, categories) {
    disciplineChart.replaceChildren();
    const groups = categories.length ? categories : disciplines;
    if (!groups.length) {
      disciplineChart.append(node('p', 'chart-empty', 'Add a category or series to see a catalogue breakdown.'));
      return;
    }

    const counts = groups
      .map((item) => ({
        ...item,
        count: videos.filter((v) => (
          categories.length
            ? (v.category_id === item.id || (!v.category_id && v.discipline_id === item.id))
            : ((v.series_id || v.discipline_id) === item.id)
        )).length
      }))
      .sort((a, b) => b.count - a.count || a.sort_order - b.sort_order)
      .slice(0, 7);
    const max = Math.max(1, ...counts.map((item) => item.count));

    counts.forEach((item) => {
      const row = node('div', 'chart-row');
      const label = node('span', 'chart-label', item.title);
      const track = node('span', 'chart-track');
      const fill = node('span', 'chart-fill');
      fill.style.width = `${Math.max(item.count ? 9 : 0, (item.count / max) * 100)}%`;
      track.append(fill);
      row.append(label, track, node('span', 'chart-value', String(item.count)));
      disciplineChart.append(row);
    });
  }

  /* ── Categories Grid (Full CRUD + Category Videos Manager) ────────────── */
  function getCategoryVideos(categoryId, videos = listVideos()) {
    return videos
      .filter((v) => v.category_id === categoryId || (!v.category_id && v.discipline_id === categoryId))
      .sort((a, b) => (Number(a.sort_order) || 999) - (Number(b.sort_order) || 999));
  }

  function renderCategories(videos, categories) {
    if (!categoryGrid) return;
    categoryGrid.replaceChildren();
    categories.forEach((cat) => {
      const attached = getCategoryVideos(cat.id, videos);
      const count = attached.length;
      const epCount = attached.filter((v) => v.content_type === 'series_episode').length;
      const movieCount = count - epCount;
      const card = node('article', 'discipline-card');

      const top = node('div', 'discipline-card-top');
      const symbol = node('span', 'discipline-symbol', (cat.title || '?').trim().charAt(0).toUpperCase());
      symbol.setAttribute('aria-hidden', 'true');
      const copy = node('span', 'discipline-card-copy');
      const parts = [];
      if (movieCount) parts.push(`${movieCount} ${movieCount === 1 ? 'movie' : 'movies'}`);
      if (epCount) parts.push(`${epCount} ${epCount === 1 ? 'episode' : 'episodes'}`);
      if (!parts.length) parts.push('0 videos');
      copy.append(
        node('strong', '', cat.title || cat.name || 'Untitled Category'),
        node('span', '', `${parts.join(' · ')} · ${cat.goal || 'Movie Category'}`)
      );
      top.append(symbol, copy);

      const blurb = node('p', 'discipline-blurb', cat.blurb || 'No description added yet.');
      const meta = node('div', 'discipline-card-meta');

      const leftBtns = node('div', 'discipline-card-actions');
      const manageBtn = node('button', 'series-card-btn', `Videos (${count})`);
      manageBtn.type = 'button';
      manageBtn.dataset.categoryAction = 'videos';
      manageBtn.dataset.id = cat.id;

      const addMovieBtn = node('button', 'series-card-btn', '+ Movie');
      addMovieBtn.type = 'button';
      addMovieBtn.dataset.categoryAction = 'add-movie';
      addMovieBtn.dataset.id = cat.id;
      leftBtns.append(manageBtn, addMovieBtn);

      const actions = node('div', 'discipline-card-actions');
      const editBtn = node('button', 'row-action');
      editBtn.type = 'button';
      editBtn.setAttribute('aria-label', `Edit ${cat.title}`);
      editBtn.dataset.categoryAction = 'edit';
      editBtn.dataset.id = cat.id;
      editBtn.innerHTML = iconMarkup.edit;

      const delBtn = node('button', 'row-action is-danger');
      delBtn.type = 'button';
      delBtn.setAttribute('aria-label', `Delete ${cat.title}`);
      delBtn.dataset.categoryAction = 'delete';
      delBtn.dataset.id = cat.id;
      delBtn.innerHTML = iconMarkup.delete;

      actions.append(editBtn, delBtn);
      meta.append(leftBtns, actions);

      card.append(top, blurb, meta);
      categoryGrid.append(card);
    });
    if (!categories.length) {
      categoryGrid.append(node('p', 'chart-empty', 'No categories yet. Click "+ Add category" to create movie categories.'));
    }
  }

  /* ── Series Grid (Full CRUD + Episode Manager) ─────────────────────────── */
  function getSeriesVideos(seriesId, videos = listVideos()) {
    return videos
      .filter((v) => v.series_id === seriesId || (v.discipline_id === seriesId && !v.category_id) || (v.discipline_id === seriesId && v.content_type === 'series_episode'))
      .sort((a, b) => {
        const sa = Number(a.season_number) || 1;
        const sb = Number(b.season_number) || 1;
        if (sa !== sb) return sa - sb;
        const ea = Number(a.episode_number) || Number(a.sort_order) || 999;
        const eb = Number(b.episode_number) || Number(b.sort_order) || 999;
        return ea - eb;
      });
  }

  function getNextEpisodeNumber(seriesId, videos = listVideos()) {
    const eps = getSeriesVideos(seriesId, videos).filter((v) => v.content_type === 'series_episode' || v.episode_number);
    const maxEp = eps.reduce((m, v) => Math.max(m, Number(v.episode_number) || 0), 0);
    return maxEp + 1;
  }

  function renderDisciplines(videos, disciplines) {
    disciplineGrid.replaceChildren();
    disciplines.forEach((discipline) => {
      const attached = getSeriesVideos(discipline.id, videos);
      const count = attached.length;
      const epCount = attached.filter((v) => v.content_type === 'series_episode').length;
      const movieCount = count - epCount;
      const nextEp = getNextEpisodeNumber(discipline.id, videos);
      const card = node('article', 'discipline-card');

      const top = node('div', 'discipline-card-top');
      const symbol = node('span', 'discipline-symbol', (discipline.title || '?').trim().charAt(0).toUpperCase());
      symbol.setAttribute('aria-hidden', 'true');
      const copy = node('span', 'discipline-card-copy');
      const parts = [];
      if (epCount) parts.push(`${epCount} ${epCount === 1 ? 'episode' : 'episodes'}`);
      if (movieCount) parts.push(`${movieCount} ${movieCount === 1 ? 'movie' : 'movies'}`);
      if (!parts.length) parts.push('0 videos');
      copy.append(
        node('strong', '', discipline.title || discipline.name || 'Untitled Series'),
        node('span', '', `${parts.join(' · ')} · ${discipline.goal || 'Category & Series'}`)
      );
      top.append(symbol, copy);

      const blurb = node('p', 'discipline-blurb', discipline.blurb || 'No description added yet.');
      const meta = node('div', 'discipline-card-meta');

      const leftBtns = node('div', 'discipline-card-actions');
      const manageEpsBtn = node('button', 'series-card-btn', `Episodes (${epCount})`);
      manageEpsBtn.type = 'button';
      manageEpsBtn.dataset.seriesAction = 'episodes';
      manageEpsBtn.dataset.id = discipline.id;

      const addEpBtn = node('button', 'series-card-btn', `+ Ep ${nextEp}`);
      addEpBtn.type = 'button';
      addEpBtn.dataset.seriesAction = 'add-episode';
      addEpBtn.dataset.id = discipline.id;
      leftBtns.append(manageEpsBtn, addEpBtn);

      const actions = node('div', 'discipline-card-actions');
      const editBtn = node('button', 'row-action');
      editBtn.type = 'button';
      editBtn.setAttribute('aria-label', `Edit ${discipline.title}`);
      editBtn.dataset.seriesAction = 'edit';
      editBtn.dataset.id = discipline.id;
      editBtn.innerHTML = iconMarkup.edit;

      const delBtn = node('button', 'row-action is-danger');
      delBtn.type = 'button';
      delBtn.setAttribute('aria-label', `Delete ${discipline.title}`);
      delBtn.dataset.seriesAction = 'delete';
      delBtn.dataset.id = discipline.id;
      delBtn.innerHTML = iconMarkup.delete;

      actions.append(editBtn, delBtn);
      meta.append(leftBtns, actions);

      card.append(top, blurb, meta);
      disciplineGrid.append(card);
    });
    if (!disciplines.length) {
      disciplineGrid.append(node('p', 'chart-empty', 'No categories or series in the catalogue yet.'));
    }
  }

  /* ── Masterclasses Table with Filter & Pagination ──────────────────────── */
  function createAction(label, action, id, icon, extraClass = '') {
    const button = node('button', `row-action${extraClass ? ' ' + extraClass : ''}`);
    button.type = 'button';
    button.title = label;
    button.setAttribute('aria-label', `${label} masterclass`);
    button.dataset.action = action;
    button.dataset.id = id;
    button.innerHTML = iconMarkup[icon];
    return button;
  }

  function renderTable(videos) {
    const query = searchInput.value.trim().toLowerCase();
    const catId = categoryFilter?.value || '';
    const disciplineId = disciplineFilter.value;
    const statusVal = statusFilter?.value || '';

    const filtered = videos.filter((video) => {
      const hay = `${video.title} ${video.speaker} ${video.tag} ${video.discipline || ''}`.toLowerCase();
      if (query && !hay.includes(query)) return false;
      if (catId && !(video.category_id === catId || (!video.category_id && video.discipline_id === catId))) return false;
      if (disciplineId && !((video.series_id === disciplineId) || (video.discipline_id === disciplineId && !video.category_id))) return false;
      if (statusVal === 'movie' && video.content_type === 'series_episode') return false;
      if (statusVal === 'episode' && video.content_type !== 'series_episode') return false;
      if (statusVal === 'coming-soon' && !isComingSoon(video)) return false;
      if (statusVal === 'top10' && !(Number(video.top10_rank) >= 1 && Number(video.top10_rank) <= 10)) return false;
      if (statusVal === 'featured' && !video.featured) return false;
      if (statusVal === 'playable' && !video.video_url) return false;
      if (statusVal === 'no-video' && video.video_url) return false;
      return true;
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (currentPage > totalPages) currentPage = totalPages;
    const startIdx = showAllRows ? 0 : (currentPage - 1) * PAGE_SIZE;
    const pageItems = showAllRows ? filtered : filtered.slice(startIdx, startIdx + PAGE_SIZE);

    contentRows.replaceChildren();
    pageItems.forEach((video) => {
      const row = document.createElement('tr');
      const titleCell = document.createElement('td');
      const titleWrap = node('div', 'masterclass-cell');
      const art = node('span', 'masterclass-art');
      if (video.thumbnail_url || video.poster_url) {
        const img = document.createElement('img');
        img.src = assetUrl(video.thumbnail_url || video.poster_url);
        img.alt = '';
        art.append(img);
      } else {
        art.innerHTML = iconMarkup.play;
      }
      art.setAttribute('aria-hidden', 'true');
      const info = node('span', 'masterclass-info');
      const epPrefix =
        video.content_type === 'series_episode'
          ? `S${video.season_number || 1}:E${video.episode_number || 1} · `
          : '';
      info.append(
        node('strong', '', `${epPrefix}${video.title}`),
        node('span', '', video.speaker || 'Executive Faculty')
      );
      titleWrap.append(art, info);
      titleCell.append(titleWrap);

      const catLabel = getCategoryName(video);
      const serName = getDisciplineName(video.series_id || (video.content_type === 'series_episode' ? video.discipline_id : ''));
      const combinedLabel = serName && serName !== catLabel ? `${catLabel} · ${serName}` : catLabel;
      const disciplineCell = node('td', 'discipline-cell', combinedLabel);
      const lengthCell = node('td', '', `${Number(video.minutes) || 0} min`);

      const playbackCell = document.createElement('td');
      const playbackPill = node(
        'span',
        `playback-pill${video.video_url ? '' : ' is-missing'}`,
        video.video_url ? 'Video ready' : 'No video URL'
      );
      playbackCell.append(playbackPill);

      const statusCell = document.createElement('td');
      const stack = node('div', 'status-stack');
      if (isComingSoon(video)) {
        stack.append(node('span', 'status-badge is-soon', `Soon · ${formatReleaseLabel(video.release_at)}`));
      } else if (video.coming_soon && video.release_at) {
        stack.append(node('span', 'status-badge featured', 'Unlocked'));
      }
      if (Number(video.top10_rank) >= 1 && Number(video.top10_rank) <= 10) {
        stack.append(node('span', 'status-badge is-top10', `Top #${video.top10_rank}`));
      }
      if (video.content_type === 'series_episode') {
        stack.append(node('span', 'status-badge is-ep', `Ep ${video.episode_number || 1}`));
      }
      if (!stack.children.length) {
        const badge = node('span', `status-badge${video.featured ? ' featured' : ''}`);
        badge.append(node('span'), document.createTextNode(video.featured ? 'Featured' : 'Live'));
        stack.append(badge);
      }
      statusCell.append(stack);

      const actionsCell = document.createElement('td');
      const actions = node('span', 'row-actions');

      const previewLink = node('a', 'row-action');
      previewLink.href = watchLink(video.id);
      previewLink.target = '_blank';
      previewLink.rel = 'noopener';
      previewLink.title = 'Open player';
      previewLink.setAttribute('aria-label', `Preview ${video.title}`);
      previewLink.innerHTML = iconMarkup.watch;

      actions.append(
        previewLink,
        createAction(video.featured ? 'Unfeature' : 'Feature', 'toggle-featured', video.id, 'star', video.featured ? 'is-starred' : ''),
        createAction('Edit', 'edit', video.id, 'edit'),
        createAction('Delete', 'delete', video.id, 'delete', 'is-danger')
      );
      actionsCell.append(actions);
      row.append(titleCell, disciplineCell, lengthCell, playbackCell, statusCell, actionsCell);
      contentRows.append(row);
    });

    emptyState.hidden = filtered.length > 0;
    const rangeStart = filtered.length ? startIdx + 1 : 0;
    const rangeEnd = showAllRows ? filtered.length : Math.min(startIdx + PAGE_SIZE, filtered.length);
    document.getElementById('tableSummary').textContent = filtered.length
      ? `Showing ${rangeStart}–${rangeEnd} of ${filtered.length} matching items`
      : `Showing 0 of ${videos.length} items`;

    if (pageStatus) pageStatus.textContent = showAllRows ? `All (${filtered.length})` : `Page ${currentPage} of ${totalPages}`;
    if (prevPageBtn) prevPageBtn.disabled = showAllRows || currentPage <= 1;
    if (nextPageBtn) nextPageBtn.disabled = showAllRows || currentPage >= totalPages;
    if (showAllBtn) {
      showAllBtn.classList.toggle('is-active', showAllRows);
      showAllBtn.textContent = showAllRows ? 'Paginate (10)' : 'Show all';
    }
  }

  function renderTop10Slots(videos) {
    if (!top10SlotsGrid) return;
    top10SlotsGrid.replaceChildren();
    for (let rank = 1; rank <= 10; rank++) {
      const card = node('div', 'top10-slot-card');
      const badge = node('span', 'top10-slot-num', `#${rank}`);
      const sel = document.createElement('select');
      sel.className = 'top10-slot-select';
      sel.setAttribute('aria-label', `Top 10 slot ${rank}`);
      sel.add(new Option('— Empty slot —', ''));
      const currentHolder = videos.find((v) => Number(v.top10_rank) === rank);
      videos.forEach((v) => {
        const soonMark = isComingSoon(v) ? ' [Coming Soon]' : '';
        const cat = getCategoryName(v);
        sel.add(new Option(`${v.title} (${cat})${soonMark}`, v.id));
      });
      sel.value = currentHolder ? currentHolder.id : '';
      sel.addEventListener('change', () => {
        setTop10Slot(rank, sel.value || null);
        render();
        showToast(sel.value ? `Top #${rank} updated.` : `Top #${rank} cleared.`);
      });
      card.append(badge, sel);
      top10SlotsGrid.append(card);
    }
  }

  /* ── Learners & Activity Directory ─────────────────────────────────────── */
  function renderUsers(users) {
    const query = (userSearch?.value || '').trim().toLowerCase();
    const roleVal = userRoleFilter?.value || '';

    const kpiWrap = document.getElementById('userKpis');
    if (kpiWrap) {
      const admins = users.filter((u) => u.role === 'admin').length;
      const members = users.filter((u) => u.role !== 'admin').length;
      const paidPlans = users.filter((u) => u.plan && u.plan !== 'admin').length;
      const serverLearners = listAdminLearnerActivity();
      let completedCount = 0;
      if (serverLearners.length) {
        serverLearners.forEach((l) => {
          completedCount += Object.values(l?.progress || {}).filter((e) => e?.completed).length;
        });
      } else {
        completedCount = Object.values(getProgressMap()).filter((e) => e?.completed).length;
      }
      const kpis = [
        { label: 'TOTAL ACCOUNTS', val: users.length },
        { label: 'ADMINS', val: admins },
        { label: 'MEMBERS & PAID PLANS', val: `${members} (${paidPlans} paid)` },
        { label: 'COMPLETED LESSONS', val: completedCount }
      ];
      kpiWrap.replaceChildren(...kpis.map((k) => {
        const box = node('div', 'user-kpi');
        box.append(node('small', '', k.label), node('strong', '', String(k.val)));
        return box;
      }));
    }

    const filtered = users.filter((u) => {
      const hay = `${u.name || ''} ${u.email || ''} ${u.organization || ''} ${u.job_role || ''}`.toLowerCase();
      if (query && !hay.includes(query)) return false;
      if (roleVal && u.role !== roleVal) return false;
      return true;
    });

    if (userRows) {
      userRows.replaceChildren();
      filtered.forEach((user) => {
        const row = document.createElement('tr');
        const accountCell = document.createElement('td');
        const info = node('div', 'masterclass-info');
        info.append(
          node('strong', '', user.name || 'Unnamed'),
          node('span', '', `${user.email}${user.builtIn ? ' · Demo account' : ''}`)
        );
        accountCell.append(info);

        const roleCell = document.createElement('td');
        roleCell.append(node('span', `role-pill${user.role === 'admin' ? ' is-admin' : ''}`, user.role === 'admin' ? 'Admin' : 'Member'));

        const orgCell = node('td', 'discipline-cell', user.organization || user.job_role || '—');

        const planCell = document.createElement('td');
        planCell.append(node('span', 'plan-pill', PLAN_LABELS[user.plan || ''] || user.plan || 'Standard'));

        const actionsCell = document.createElement('td');
        const actions = node('span', 'row-actions');

        const editBtn = node('button', 'row-action');
        editBtn.type = 'button';
        editBtn.title = 'Edit account';
        editBtn.setAttribute('aria-label', `Edit ${user.name}`);
        editBtn.dataset.userAction = 'edit';
        editBtn.dataset.email = user.email;
        editBtn.innerHTML = iconMarkup.edit;
        actions.append(editBtn);

        if (!user.builtIn) {
          const delBtn = node('button', 'row-action is-danger');
          delBtn.type = 'button';
          delBtn.title = 'Remove account';
          delBtn.setAttribute('aria-label', `Remove ${user.name}`);
          delBtn.dataset.userAction = 'delete';
          delBtn.dataset.email = user.email;
          delBtn.innerHTML = iconMarkup.delete;
          actions.append(delBtn);
        }

        actionsCell.append(actions);
        row.append(accountCell, roleCell, orgCell, planCell, actionsCell);
        userRows.append(row);
      });
    }

    if (userEmpty) userEmpty.hidden = filtered.length > 0;
    const summary = document.getElementById('userSummary');
    if (summary) summary.textContent = `Showing ${filtered.length} of ${users.length} accounts`;
  }

  function renderLearnerActivity(videos) {
    const wrap = document.getElementById('learnerProgressRows');
    if (!wrap) return;
    const serverLearners = listAdminLearnerActivity();
    const records = [];

    if (serverLearners.length) {
      serverLearners.forEach((learner) => {
        const favs = new Set(Array.isArray(learner.favorites) ? learner.favorites : []);
        const prog = learner.progress && typeof learner.progress === 'object' ? learner.progress : {};
        const seenIds = new Set([...Object.keys(prog), ...favs]);
        seenIds.forEach((videoId) => {
          const video = videos.find((v) => v.id === videoId);
          if (!video) return;
          const entry = prog[videoId] || null;
          records.push({
            learnerName: learner.name || learner.email,
            video,
            entry,
            saved: favs.has(videoId),
            updatedAt: entry?.updated_at || learner.updatedAt || ''
          });
        });
      });
    } else {
      const progress = getProgressMap();
      const favs = new Set(getFavoriteIds());
      const seenIds = new Set([...Object.keys(progress), ...favs]);
      seenIds.forEach((videoId) => {
        const video = videos.find((v) => v.id === videoId);
        if (!video) return;
        const entry = progress[videoId] || null;
        records.push({
          learnerName: '',
          video,
          entry,
          saved: favs.has(videoId),
          updatedAt: entry?.updated_at || ''
        });
      });
    }

    if (!records.length) {
      wrap.replaceChildren(node('p', 'chart-empty', 'No watch history or saved masterclasses recorded yet.'));
      return;
    }

    const cards = records
      .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0))
      .slice(0, 10)
      .map(({ learnerName, video, entry, saved }) => {
        const card = node('article', 'activity-card');
        const head = node('div', 'activity-card-head');
        const badgeLabel = entry?.completed ? 'Completed' : entry ? 'In progress' : 'Saved in My List';
        head.append(
          node('strong', '', video.title),
          node('span', `status-badge${entry?.completed || saved ? ' featured' : ''}`, badgeLabel)
        );
        const pos = Number(entry?.position) || 0;
        const minsWatched = Math.floor(pos / 60);
        const pct = entry?.completed
          ? 100
          : entry
            ? Math.min(99, Math.round((pos / Math.max(60, (Number(video.minutes) || 30) * 60)) * 100))
            : 0;
        const track = node('div', 'health-track');
        const fill = node('div', 'health-fill');
        fill.style.width = `${entry ? Math.max(6, pct) : 0}%`;
        track.append(fill);
        const meta = node('div', 'activity-card-meta');
        const leftText = entry
          ? `${minsWatched} / ${video.minutes} min (${pct}%)`
          : `${video.minutes || 30} min · Queued`;
        const rightParts = [learnerName, saved ? 'Saved in My List' : (video.speaker || 'Faculty')].filter(Boolean);
        meta.append(
          node('span', '', leftText),
          node('span', '', rightParts.join(' · '))
        );
        card.append(head, track, meta);
        return card;
      });

    wrap.replaceChildren(...cards);
  }

  function render() {
    const categories = listCategories();
    const disciplines = listDisciplines();
    const videos = listVideos();
    const users = listUsers();
    refreshCategoryOptions();
    refreshDisciplineOptions();
    renderStats(videos, disciplines, users, categories);
    renderChart(videos, disciplines, categories);
    renderCategories(videos, categories);
    renderDisciplines(videos, disciplines);
    renderSurfaces(videos, disciplines, categories);
    renderHealth(videos, disciplines, categories);
    renderTable(videos);
    renderTop10Slots(videos);
    renderUsers(users);
    renderLearnerActivity(videos);
    if (episodesModal?.open && activeManagedSeriesId) {
      renderEpisodesModal(activeManagedSeriesId);
    }
    if (categoryVideosModal?.open && activeManagedCategoryId) {
      renderCategoryVideosModal(activeManagedCategoryId);
    }
  }

  /* ── Masterclass Modal, AI Trailer Studio & Episode Controls ───────────── */
  function syncEditorVisibility() {
    const isEpisode = fields.contentType?.value === 'series_episode';
    if (episodeFieldsRow) episodeFieldsRow.hidden = !isEpisode;
    if (seriesRequiredMark) seriesRequiredMark.hidden = !isEpisode;
    if (releaseAtWrap) releaseAtWrap.hidden = !fields.comingSoon?.checked;
    if (isEpisode && episodeSuggestionHint && fields.series?.value) {
      const nextEp = getNextEpisodeNumber(fields.series.value);
      episodeSuggestionHint.textContent = `Next: Ep ${nextEp}`;
    } else if (episodeSuggestionHint) {
      episodeSuggestionHint.textContent = '';
    }
  }

  function renderTrailerClips() {
    if (!trailerClipsList) return;
    trailerClipsList.replaceChildren();
    if (!currentTrailerClips.length) {
      trailerClipsList.append(node('p', 'subbox-note', 'No highlight clips yet. Click "AI Generate Highlights" or "+ Add clip".'));
      return;
    }
    currentTrailerClips.forEach((clip, idx) => {
      const row = node('div', 'trailer-clip-row');

      const nameIn = document.createElement('input');
      nameIn.type = 'text';
      nameIn.placeholder = 'Clip name';
      nameIn.value = clip.name || '';
      nameIn.addEventListener('input', () => { currentTrailerClips[idx].name = nameIn.value; });

      const startIn = document.createElement('input');
      startIn.type = 'number';
      startIn.min = '0';
      startIn.placeholder = 'Start s';
      startIn.title = 'Start second';
      startIn.value = String(clip.startSec ?? 0);
      startIn.addEventListener('input', () => { currentTrailerClips[idx].startSec = Math.max(0, Number(startIn.value) || 0); });

      const endIn = document.createElement('input');
      endIn.type = 'number';
      endIn.min = '1';
      endIn.placeholder = 'End s';
      endIn.title = 'End second';
      endIn.value = String(clip.endSec ?? 15);
      endIn.addEventListener('input', () => { currentTrailerClips[idx].endSec = Math.max(0, Number(endIn.value) || 0); });

      const noteIn = document.createElement('input');
      noteIn.type = 'text';
      noteIn.placeholder = 'Highlight note / hook';
      noteIn.value = clip.note || '';
      noteIn.addEventListener('input', () => { currentTrailerClips[idx].note = noteIn.value; });

      const rmBtn = node('button', 'clip-remove-btn', '×');
      rmBtn.type = 'button';
      rmBtn.setAttribute('aria-label', 'Remove highlight clip');
      rmBtn.addEventListener('click', () => {
        currentTrailerClips.splice(idx, 1);
        renderTrailerClips();
      });

      row.append(nameIn, startIn, endIn, noteIn, rmBtn);
      trailerClipsList.append(row);
    });
  }

  async function sampleVideoMetadataAndFrames(rawUrl) {
    const resolved = rawUrl ? assetUrl(rawUrl) : '';
    if (!resolved) return { durationSeconds: 0, frames: [] };
    return new Promise((resolve) => {
      const vid = document.createElement('video');
      vid.crossOrigin = 'anonymous';
      vid.muted = true;
      vid.playsInline = true;
      vid.preload = 'metadata';

      let done = false;
      const finish = (result) => {
        if (done) return;
        done = true;
        vid.removeAttribute('src');
        vid.load();
        resolve(result);
      };

      const timer = setTimeout(() => finish({ durationSeconds: 0, frames: [] }), 4500);

      vid.addEventListener('error', () => {
        clearTimeout(timer);
        finish({ durationSeconds: 0, frames: [] });
      });

      vid.addEventListener('loadedmetadata', async () => {
        const dur = Number.isFinite(vid.duration) && vid.duration > 0 ? Math.floor(vid.duration) : 0;
        if (!dur) {
          clearTimeout(timer);
          finish({ durationSeconds: 0, frames: [] });
          return;
        }
        const marks = [0.15, 0.5, 0.8].map((r) => Math.max(0.2, Math.min(dur - 0.2, dur * r)));
        const frames = [];
        const canvas = document.createElement('canvas');
        canvas.width = 320;
        canvas.height = 180;
        const ctx = canvas.getContext('2d');

        for (const sec of marks) {
          try {
            await new Promise((resSeek) => {
              const onSeek = () => { vid.removeEventListener('seeked', onSeek); resSeek(); };
              vid.addEventListener('seeked', onSeek);
              vid.currentTime = sec;
              setTimeout(resSeek, 900);
            });
            ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
            frames.push(canvas.toDataURL('image/jpeg', 0.65));
          } catch (_) {
            // Tainted cross-origin video or unsupported frame read -> skip frames gracefully
          }
        }
        clearTimeout(timer);
        finish({ durationSeconds: dur, frames });
      });

      vid.src = resolved;
    });
  }

  function openEditor(video = null, preset = null) {
    refreshCategoryOptions();
    refreshDisciplineOptions();
    videoForm.reset();
    const contentType = preset?.contentType || video?.content_type || 'movie';
    const defaultCategoryId =
      preset?.categoryId ||
      video?.category_id ||
      (video && !video.series_id && listCategories().some((c) => c.id === video.discipline_id) ? video.discipline_id : '') ||
      listCategories()[0]?.id ||
      '';
    const defaultSeriesId =
      preset?.seriesId ||
      video?.series_id ||
      (contentType === 'series_episode' ? (video?.discipline_id || listDisciplines()[0]?.id || '') : '');

    fields.id.value = video?.id || '';
    fields.title.value = video?.title || '';
    if (fields.contentType) fields.contentType.value = contentType;
    if (fields.category) fields.category.value = defaultCategoryId;
    fields.series.value = defaultSeriesId;
    if (fields.seasonNumber) fields.seasonNumber.value = String(video?.season_number || preset?.seasonNumber || 1);
    if (fields.episodeNumber) {
      fields.episodeNumber.value = String(
        video?.episode_number || preset?.episodeNumber || (defaultSeriesId ? getNextEpisodeNumber(defaultSeriesId) : 1)
      );
    }
    const matchedAutoName =
      listCategories().find((c) => c.id === defaultCategoryId)?.title ||
      listDisciplines().find((d) => d.id === defaultSeriesId)?.title ||
      '';
    fields.discipline.value = video?.discipline && video.discipline !== matchedAutoName ? video.discipline : '';
    if (fields.top10Rank) fields.top10Rank.value = video?.top10_rank ? String(video.top10_rank) : '';
    fields.speaker.value = video?.speaker || '';
    fields.minutes.value = String(video?.minutes || 30);
    fields.tag.value = video?.tag || '';
    fields.highlight.value = video?.highlight || '';
    fields.videoUrl.value = video?.video_url || '';
    fields.thumbnail.value = video?.thumbnail_url || '';
    if (fields.poster) fields.poster.value = video?.poster_url || '';
    fields.sortOrder.value = String(video?.sort_order || listVideos().length + 1);
    if (fields.comingSoon) fields.comingSoon.checked = Boolean(video?.coming_soon);
    if (fields.releaseAt) fields.releaseAt.value = video?.release_at || '';
    fields.trailer.value = video?.trailer_url || '';
    if (fields.trailerTagline) fields.trailerTagline.value = video?.ai_trailer_meta?.tagline || '';
    if (fields.trailerTeaser) fields.trailerTeaser.value = video?.ai_trailer_meta?.teaserSummary || '';
    fields.summary.value = video?.summary || '';
    fields.outcomes.value = Array.isArray(video?.outcomes) ? video.outcomes.join(', ') : '';
    fields.featured.checked = Boolean(video?.featured);

    currentTrailerClips = Array.isArray(video?.trailers)
      ? video.trailers.map((c) => ({ ...c }))
      : [];
    currentAiMeta = video?.ai_trailer_meta ? { ...video.ai_trailer_meta } : null;

    syncEditorVisibility();
    renderTrailerClips();
    const uploadStatusEl = document.getElementById('uploadVideoStatus');
    if (uploadStatusEl) {
      uploadStatusEl.hidden = true;
      uploadStatusEl.textContent = '';
      uploadStatusEl.className = 'upload-status';
    }
    const thumbStatusEl = document.getElementById('uploadThumbnailStatus');
    if (thumbStatusEl) {
      thumbStatusEl.hidden = true;
      thumbStatusEl.textContent = '';
      thumbStatusEl.className = 'upload-status';
    }
    const posterStatusEl = document.getElementById('uploadPosterStatus');
    if (posterStatusEl) {
      posterStatusEl.hidden = true;
      posterStatusEl.textContent = '';
      posterStatusEl.className = 'upload-status';
    }
    updateThumbnailPreview(true);
    updatePosterPreview(true);
    document.getElementById('editorTitle').textContent = video
      ? 'Edit video'
      : (contentType === 'series_episode' ? 'New series episode' : 'New video / movie');
    videoEditor.showModal();
    fields.title.focus();
  }

  fields.contentType?.addEventListener('change', syncEditorVisibility);
  fields.series?.addEventListener('change', () => {
    if (!fields.id.value && fields.contentType?.value === 'series_episode' && fields.series.value) {
      fields.episodeNumber.value = String(getNextEpisodeNumber(fields.series.value));
    }
    syncEditorVisibility();
  });
  fields.comingSoon?.addEventListener('change', syncEditorVisibility);

  addTrailerClipBtn?.addEventListener('click', () => {
    currentTrailerClips.push({
      name: `Highlight ${currentTrailerClips.length + 1}`,
      startSec: 0,
      endSec: 15,
      note: ''
    });
    renderTrailerClips();
  });

  aiGenerateTrailerBtn?.addEventListener('click', async () => {
    const titleVal = fields.title.value.trim();
    if (!titleVal) {
      showToast('Enter a Title first so AI can generate trailer highlights.', true);
      fields.title.focus();
      return;
    }

    const originalLabel = aiGenerateTrailerBtn.textContent;
    aiGenerateTrailerBtn.disabled = true;
    aiGenerateTrailerBtn.textContent = 'Analyzing video...';

    try {
      const sampled = await sampleVideoMetadataAndFrames(fields.videoUrl.value.trim());
      const catTitle = getCategoryName(fields.category?.value || fields.series?.value || '');
      const res = await fetch('../api/ai/generate-trailer', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        },
        body: JSON.stringify({
          title: titleVal,
          category: fields.discipline.value.trim() || catTitle,
          speaker: fields.speaker.value.trim(),
          minutes: Number(fields.minutes.value) || 30,
          durationSeconds: sampled.durationSeconds || undefined,
          summary: fields.summary.value.trim(),
          outcomes: fields.outcomes.value.split(/[\n,]/).map((s) => s.trim()).filter(Boolean),
          contentType: fields.contentType?.value || 'movie',
          frames: sampled.frames
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'AI trailer generation failed.');
      }

      if (fields.trailerTagline) fields.trailerTagline.value = data.trailerTagline || '';
      if (fields.trailerTeaser) fields.trailerTeaser.value = data.teaserSummary || '';
      if (fields.highlight && !fields.highlight.value.trim() && data.highlightBadge) {
        fields.highlight.value = data.highlightBadge;
      }
      currentTrailerClips = Array.isArray(data.clips) ? data.clips.map((c) => ({ ...c })) : [];
      currentAiMeta = {
        tagline: data.trailerTagline || '',
        teaserSummary: data.teaserSummary || '',
        generatedAt: data.generatedAt || new Date().toISOString()
      };
      renderTrailerClips();
      showToast('AI trailer highlights generated! You can edit any timestamp or clip below.');
    } catch (err) {
      showToast(err.message || 'Could not generate AI highlights.', true);
    } finally {
      aiGenerateTrailerBtn.disabled = false;
      aiGenerateTrailerBtn.textContent = originalLabel;
    }
  });

  clearTop10Btn?.addEventListener('click', () => {
    const videos = listVideos();
    videos.forEach((v) => {
      if (v.top10_rank) saveVideo({ ...v, top10_rank: null });
    });
    render();
    showToast('Top 10 lineup cleared.');
  });

  document.querySelectorAll('[data-new-video]').forEach((button) => {
    button.addEventListener('click', () => openEditor());
  });
  document.getElementById('closeEditor')?.addEventListener('click', () => videoEditor.close());
  document.getElementById('cancelEditor')?.addEventListener('click', () => videoEditor.close());
  const uploadVideoFileBtn = document.getElementById('uploadVideoFileBtn');
  const videoFileInput = document.getElementById('videoFileInput');
  const uploadVideoStatus = document.getElementById('uploadVideoStatus');

  function setUploadStatus(message, state = '') {
    if (!uploadVideoStatus) return;
    if (!message) {
      uploadVideoStatus.hidden = true;
      uploadVideoStatus.textContent = '';
      uploadVideoStatus.className = 'upload-status';
      return;
    }
    uploadVideoStatus.hidden = false;
    uploadVideoStatus.textContent = message;
    uploadVideoStatus.className = state ? `upload-status is-${state}` : 'upload-status';
  }

  document.getElementById('useSampleVideoBtn')?.addEventListener('click', () => {
    fields.videoUrl.value = 'assets/video/test-clip.mp4';
    setUploadStatus('');
    showToast('Sample clip path inserted.');
  });

  uploadVideoFileBtn?.addEventListener('click', () => videoFileInput?.click());
  videoFileInput?.addEventListener('change', async () => {
    const file = videoFileInput.files?.[0];
    if (!file) return;
    const allowedExts = ['.mp4', '.webm', '.mov', '.m4v', '.ogg', '.mkv'];
    const lowerName = String(file.name || '').toLowerCase();
    if (!allowedExts.some((ext) => lowerName.endsWith(ext))) {
      setUploadStatus('Unsupported video format. Please choose MP4, WebM, MOV, M4V, OGG, or MKV.', 'error');
      videoFileInput.value = '';
      return;
    }
    if (file.size === 0) {
      setUploadStatus('Selected file is empty (0 bytes).', 'error');
      videoFileInput.value = '';
      return;
    }

    const origText = uploadVideoFileBtn.textContent;
    const totalMb = (file.size / (1024 * 1024)).toFixed(1);
    const chunkSize = 4 * 1024 * 1024;
    const totalChunks = Math.max(1, Math.ceil(file.size / chunkSize));
    const uploadId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

    uploadVideoFileBtn.disabled = true;
    uploadVideoFileBtn.textContent = 'Uploading...';
    setUploadStatus(`Uploading ${file.name} (0% of ${totalMb} MB)...`);

    try {
      let finalData = null;
      for (let i = 0; i < totalChunks; i += 1) {
        const start = i * chunkSize;
        const end = Math.min(file.size, start + chunkSize);
        const chunk = file.slice(start, end);
        if (i === totalChunks - 1) {
          setUploadStatus(`Finalizing & optimizing ${file.name} for browser playback...`);
        }
        const resp = await fetch('../api/upload-video', {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/octet-stream',
            'X-Requested-With': 'XMLHttpRequest',
            'X-Filename': encodeURIComponent(file.name || 'video.mp4'),
            'X-Upload-Id': uploadId,
            'X-Chunk-Index': String(i),
            'X-Total-Chunks': String(totalChunks)
          },
          body: chunk
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok) {
          throw new Error(data.error || `Upload failed (HTTP ${resp.status}).`);
        }
        const pct = Math.min(100, Math.round((end / file.size) * 100));
        const sentMb = (end / (1024 * 1024)).toFixed(1);
        uploadVideoFileBtn.textContent = `Uploading ${pct}%`;
        setUploadStatus(`Uploading ${file.name} — ${pct}% (${sentMb} / ${totalMb} MB)...`);
        if (data.url) {
          finalData = data;
        }
      }

      if (!finalData?.url) {
        throw new Error('Server did not return a saved video URL.');
      }

      fields.videoUrl.value = finalData.url;
      setUploadStatus(`Uploaded ${file.name} (${totalMb} MB). Reading duration...`, 'success');

      const meta = await sampleVideoMetadataAndFrames(finalData.url);
      if (meta?.durationSeconds > 0 && (!fields.minutes.value || fields.minutes.value === '30')) {
        fields.minutes.value = String(Math.max(1, Math.round(meta.durationSeconds / 60)));
      }
      setUploadStatus(`✓ Uploaded ${file.name} (${totalMb} MB) — click "Save masterclass" below to save.`, 'success');
      showToast('Video uploaded! Ready to preview & save.');
    } catch (err) {
      const msg = err?.message || 'Upload failed.';
      setUploadStatus(msg, 'error');
      showToast(msg, true);
    } finally {
      uploadVideoFileBtn.disabled = false;
      uploadVideoFileBtn.textContent = origText;
      videoFileInput.value = '';
    }
  });

  const uploadThumbnailFileBtn = document.getElementById('uploadThumbnailFileBtn');
  const thumbnailFileInput = document.getElementById('thumbnailFileInput');
  const uploadThumbnailStatus = document.getElementById('uploadThumbnailStatus');
  const useSampleThumbBtn = document.getElementById('useSampleThumbBtn');
  const fitThumbNoCropBtn = document.getElementById('fitThumbNoCropBtn');
  const aiFitThumbBtn = document.getElementById('aiFitThumbBtn');
  const thumbnailPreviewBox = document.getElementById('thumbnailPreviewBox');
  const thumbnailPreviewImg = document.getElementById('thumbnailPreviewImg');

  const uploadPosterFileBtn = document.getElementById('uploadPosterFileBtn');
  const posterFileInput = document.getElementById('posterFileInput');
  const uploadPosterStatus = document.getElementById('uploadPosterStatus');
  const fitPosterNoCropBtn = document.getElementById('fitPosterNoCropBtn');
  const aiFitPosterBtn = document.getElementById('aiFitPosterBtn');
  const posterPreviewBox = document.getElementById('posterPreviewBox');
  const posterPreviewImg = document.getElementById('posterPreviewImg');

  function setFieldUploadStatus(el, message, state = '') {
    if (!el) return;
    if (!message) {
      el.hidden = true;
      el.textContent = '';
      el.className = 'upload-status';
      return;
    }
    el.hidden = false;
    el.textContent = message;
    el.className = state ? `upload-status is-${state}` : 'upload-status';
  }

  const setThumbnailStatus = (message, state = '') => setFieldUploadStatus(uploadThumbnailStatus, message, state);
  const setPosterStatus = (message, state = '') => setFieldUploadStatus(uploadPosterStatus, message, state);

  function bindImagePreview(inputEl, boxEl, imgEl, statusEl, targetRatio, fitHintText) {
    const update = (skipAspectHint = false) => {
      if (!boxEl || !imgEl) return;
      const raw = inputEl?.value.trim() || '';
      if (!raw) {
        boxEl.hidden = true;
        imgEl.removeAttribute('src');
        return;
      }
      imgEl.onload = () => {
        boxEl.hidden = false;
        if (!skipAspectHint && statusEl?.hidden) {
          const w = imgEl.naturalWidth || 0;
          const h = imgEl.naturalHeight || 0;
          if (w && h && Math.abs(w / h - targetRatio) > 0.28) {
            setFieldUploadStatus(statusEl, fitHintText(w, h));
          }
        }
      };
      imgEl.onerror = () => {
        boxEl.hidden = true;
      };
      imgEl.src = assetUrl(raw);
    };
    inputEl?.addEventListener('input', () => update(false));
    inputEl?.addEventListener('change', () => update(false));
    return update;
  }

  const updateThumbnailPreview = bindImagePreview(
    fields.thumbnail,
    thumbnailPreviewBox,
    thumbnailPreviewImg,
    uploadThumbnailStatus,
    16 / 9,
    (w, h) => `Image is ${w}×${h} (not 16:9) — click "Fit 16:9 (No Crop)" or "✨ AI Auto-Fit" so it fits cleanly.`
  );

  const updatePosterPreview = bindImagePreview(
    fields.poster,
    posterPreviewBox,
    posterPreviewImg,
    uploadPosterStatus,
    2 / 3,
    (w, h) => `Image is ${w}×${h} (not 2:3 portrait) — click "Fit 2:3 (No Crop)" or "✨ AI Auto-Fit 2:3" so nothing gets cropped.`
  );

  useSampleThumbBtn?.addEventListener('click', () => {
    fields.thumbnail.value = 'assets/images/tracks/design-brand.jpg';
    setThumbnailStatus('');
    updateThumbnailPreview(true);
    showToast('Sample thumbnail path inserted.');
  });

  async function runImageFit({ endpoint, aspect, buttonEl, sourceInput, targetInput, statusEl, updatePreview, label }) {
    const fallbackSrc = aspect === '2:3' ? (fields.thumbnail?.value.trim() || '') : '';
    const raw = sourceInput?.value.trim() || fallbackSrc;
    if (!raw) {
      const needMsg = aspect === '2:3'
        ? 'Upload a Poster image or Landscape Thumbnail first before fitting.'
        : 'Upload or enter a Thumbnail URL first before fitting.';
      setFieldUploadStatus(statusEl, needMsg, 'error');
      showToast(needMsg, true);
      (sourceInput || fields.thumbnail)?.focus();
      return;
    }

    const origLabel = buttonEl.textContent;
    buttonEl.disabled = true;
    buttonEl.textContent = label === 'ai' ? '✨ Fitting...' : 'Fitting...';
    setFieldUploadStatus(
      statusEl,
      label === 'ai'
        ? `✨ AI is analyzing the image and fitting it cleanly to ${aspect}...`
        : `Fitting full image cleanly into ${aspect} with no cropping...`
    );

    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        },
        body: JSON.stringify({ imageUrl: raw, aspect })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(data.error || `Fit failed (HTTP ${resp.status}).`);
      }
      if (!data.url) {
        throw new Error('Server did not return a fitted image URL.');
      }
      targetInput.value = data.url;
      updatePreview(true);
      const detail = label === 'ai'
        ? `${data.strategy === 'contain_backdrop' ? 'Full Image Fit' : 'Smart Focus Crop'} (${data.width}×${data.height}): ${data.reason}`
        : `Fitted full image (${data.originalWidth}×${data.originalHeight} → ${data.width}×${data.height}, No Crop)`;
      setFieldUploadStatus(statusEl, `✓ ${detail} — click "Save masterclass" below to save.`, 'success');
      showToast(`Image fitted cleanly for ${aspect}!`);
    } catch (err) {
      const msg = err?.message || 'Image fit failed.';
      setFieldUploadStatus(statusEl, msg, 'error');
      showToast(msg, true);
    } finally {
      buttonEl.disabled = false;
      buttonEl.textContent = origLabel;
    }
  }

  fitThumbNoCropBtn?.addEventListener('click', () => runImageFit({
    endpoint: '../api/fit-thumbnail',
    aspect: '16:9',
    buttonEl: fitThumbNoCropBtn,
    sourceInput: fields.thumbnail,
    targetInput: fields.thumbnail,
    statusEl: uploadThumbnailStatus,
    updatePreview: updateThumbnailPreview,
    label: 'fit'
  }));

  aiFitThumbBtn?.addEventListener('click', () => runImageFit({
    endpoint: '../api/ai/fit-thumbnail',
    aspect: '16:9',
    buttonEl: aiFitThumbBtn,
    sourceInput: fields.thumbnail,
    targetInput: fields.thumbnail,
    statusEl: uploadThumbnailStatus,
    updatePreview: updateThumbnailPreview,
    label: 'ai'
  }));

  fitPosterNoCropBtn?.addEventListener('click', () => runImageFit({
    endpoint: '../api/fit-thumbnail',
    aspect: '2:3',
    buttonEl: fitPosterNoCropBtn,
    sourceInput: fields.poster,
    targetInput: fields.poster,
    statusEl: uploadPosterStatus,
    updatePreview: updatePosterPreview,
    label: 'fit'
  }));

  aiFitPosterBtn?.addEventListener('click', () => runImageFit({
    endpoint: '../api/ai/fit-thumbnail',
    aspect: '2:3',
    buttonEl: aiFitPosterBtn,
    sourceInput: fields.poster,
    targetInput: fields.poster,
    statusEl: uploadPosterStatus,
    updatePreview: updatePosterPreview,
    label: 'ai'
  }));

  function wireImageUpload({ buttonEl, fileInputEl, targetInput, statusEl, updatePreview, aspectHint }) {
    buttonEl?.addEventListener('click', () => fileInputEl?.click());
    fileInputEl?.addEventListener('change', async () => {
      const file = fileInputEl.files?.[0];
      if (!file) return;
      const allowedExts = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif'];
      const lowerName = String(file.name || '').toLowerCase();
      if (!allowedExts.some((ext) => lowerName.endsWith(ext))) {
        setFieldUploadStatus(statusEl, 'Unsupported image format. Please choose JPG, PNG, WebP, GIF, or AVIF.', 'error');
        fileInputEl.value = '';
        return;
      }
      if (file.size === 0) {
        setFieldUploadStatus(statusEl, 'Selected file is empty (0 bytes).', 'error');
        fileInputEl.value = '';
        return;
      }

      const origText = buttonEl.textContent;
      const sizeLabel = file.size >= 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`;
      const chunkSize = 4 * 1024 * 1024;
      const totalChunks = Math.max(1, Math.ceil(file.size / chunkSize));
      const uploadId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

      buttonEl.disabled = true;
      buttonEl.textContent = 'Uploading...';
      setFieldUploadStatus(statusEl, `Uploading ${file.name} (0% of ${sizeLabel})...`);

      try {
        let finalData = null;
        for (let i = 0; i < totalChunks; i += 1) {
          const start = i * chunkSize;
          const end = Math.min(file.size, start + chunkSize);
          const chunk = file.slice(start, end);
          const resp = await fetch('../api/upload-thumbnail', {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
              'Content-Type': 'application/octet-stream',
              'X-Requested-With': 'XMLHttpRequest',
              'X-Filename': encodeURIComponent(file.name || 'thumbnail.jpg'),
              'X-Upload-Id': uploadId,
              'X-Chunk-Index': String(i),
              'X-Total-Chunks': String(totalChunks)
            },
            body: chunk
          });
          const data = await resp.json().catch(() => ({}));
          if (!resp.ok) {
            throw new Error(data.error || `Upload failed (HTTP ${resp.status}).`);
          }
          const pct = Math.min(100, Math.round((end / file.size) * 100));
          buttonEl.textContent = `Uploading ${pct}%`;
          setFieldUploadStatus(statusEl, `Uploading ${file.name} — ${pct}% (${sizeLabel})...`);
          if (data.url) {
            finalData = data;
          }
        }

        if (!finalData?.url) {
          throw new Error('Server did not return a saved image URL.');
        }

        targetInput.value = finalData.url;
        updatePreview(true);
        setFieldUploadStatus(statusEl, `✓ Uploaded ${file.name} (${sizeLabel}) — ${aspectHint}, or click "Save masterclass".`, 'success');
        showToast('Image uploaded! Ready to preview & save.');
      } catch (err) {
        const msg = err?.message || 'Image upload failed.';
        setFieldUploadStatus(statusEl, msg, 'error');
        showToast(msg, true);
      } finally {
        buttonEl.disabled = false;
        buttonEl.textContent = origText;
        fileInputEl.value = '';
      }
    });
  }

  wireImageUpload({
    buttonEl: uploadThumbnailFileBtn,
    fileInputEl: thumbnailFileInput,
    targetInput: fields.thumbnail,
    statusEl: uploadThumbnailStatus,
    updatePreview: updateThumbnailPreview,
    aspectHint: 'click "Fit 16:9 (No Crop)" if you want it fitted to 16:9'
  });

  wireImageUpload({
    buttonEl: uploadPosterFileBtn,
    fileInputEl: posterFileInput,
    targetInput: fields.poster,
    statusEl: uploadPosterStatus,
    updatePreview: updatePosterPreview,
    aspectHint: 'click "Fit 2:3 (No Crop)" if you want it fitted to 2:3'
  });

  videoForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const editingId = fields.id.value || '';
    const existing = editingId ? listVideos().find((v) => v.id === editingId) : null;
    const newId = editingId || `v-${Date.now().toString(36)}`;
    const taglineVal = fields.trailerTagline?.value.trim() || '';
    const teaserVal = fields.trailerTeaser?.value.trim() || '';
    const selectedType = fields.contentType?.value || 'movie';
    const selectedCategoryId = fields.category?.value || '';
    const selectedSeriesId = fields.series?.value || '';
    if (selectedType === 'series_episode' && !selectedSeriesId) {
      showToast('Choose a Series for this Series Episode (or switch Content Format to Movie).', true);
      fields.series?.focus();
      return;
    }
    if (!selectedCategoryId && !selectedSeriesId) {
      showToast('Choose a Category or Series for this video first.', true);
      fields.category?.focus();
      return;
    }

    const payload = {
      ...(existing || {}),
      id: newId,
      title: fields.title.value,
      content_type: selectedType,
      category_id: selectedCategoryId,
      series_id: selectedSeriesId,
      discipline_id: selectedSeriesId || selectedCategoryId,
      season_number: Number(fields.seasonNumber?.value) || 1,
      episode_number: Number(fields.episodeNumber?.value) || 1,
      discipline: fields.discipline.value.trim(),
      top10_rank: fields.top10Rank?.value ? Number(fields.top10Rank.value) : null,
      speaker: fields.speaker.value.trim(),
      minutes: Number(fields.minutes.value) || 30,
      tag: fields.tag.value.trim(),
      highlight: fields.highlight.value.trim(),
      video_url: fields.videoUrl.value.trim(),
      thumbnail_url: fields.thumbnail.value.trim(),
      poster_url: fields.poster?.value.trim() || '',
      sort_order: Number(fields.sortOrder.value) || (existing?.sort_order ?? listVideos().length + 1),
      coming_soon: Boolean(fields.comingSoon?.checked),
      release_at: fields.releaseAt?.value || '',
      trailer_url: fields.trailer.value.trim(),
      trailers: currentTrailerClips,
      ai_trailer_meta:
        taglineVal || teaserVal || currentAiMeta
          ? {
              ...(currentAiMeta || {}),
              tagline: taglineVal,
              teaserSummary: teaserVal
            }
          : null,
      summary: fields.summary.value.trim(),
      outcomes: fields.outcomes.value,
      featured: fields.featured.checked
    };
    try {
      saveVideo(payload);
      videoEditor.close();
      render();
      showToast(editingId ? 'Video updated.' : 'Video saved to catalogue.');
    } catch (error) {
      showToast(error.message || 'Could not save this video.', true);
    }
  });

  /* ── Masterclasses Table Actions & Pager ───────────────────────────────── */
  contentRows.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const video = listVideos().find((item) => item.id === button.dataset.id);
    if (!video) return;

    if (button.dataset.action === 'toggle-featured') {
      saveVideo({ ...video, featured: !video.featured });
      render();
      showToast(video.featured ? 'Removed from Featured.' : 'Pinned as Featured!');
      return;
    }

    if (button.dataset.action === 'edit') {
      openEditor(video);
      return;
    }

    if (button.dataset.action === 'delete' && window.confirm(`Remove "${video.title}" from the catalogue?`)) {
      deleteVideo(video.id);
      render();
      showToast('Video removed.');
    }
  });

  searchInput.addEventListener('input', () => { currentPage = 1; renderTable(listVideos()); });
  categoryFilter?.addEventListener('change', () => { currentPage = 1; renderTable(listVideos()); });
  disciplineFilter.addEventListener('change', () => { currentPage = 1; renderTable(listVideos()); });
  statusFilter?.addEventListener('change', () => { currentPage = 1; renderTable(listVideos()); });
  prevPageBtn?.addEventListener('click', () => {
    if (currentPage > 1) { currentPage--; renderTable(listVideos()); }
  });
  nextPageBtn?.addEventListener('click', () => {
    currentPage++;
    renderTable(listVideos());
  });
  showAllBtn?.addEventListener('click', () => {
    showAllRows = !showAllRows;
    currentPage = 1;
    renderTable(listVideos());
  });

  /* ── Series Modal, Episode Manager & Actions ───────────────────────────── */
  function renderEpisodesModal(seriesId) {
    const series = listDisciplines().find((d) => d.id === seriesId);
    if (!series || !episodesManagerList) return;
    activeManagedSeriesId = seriesId;
    if (episodesModalTitle) episodesModalTitle.textContent = `${series.title} · Episodes`;
    const allInSeries = getSeriesVideos(seriesId);
    if (episodesModalSubtitle) {
      episodesModalSubtitle.textContent = `Manage episodes (Ep 1, 2, 3...) uploaded under "${series.title}".`;
    }

    episodesManagerList.replaceChildren();
    if (!allInSeries.length) {
      episodesManagerList.append(node('p', 'subbox-note', 'No videos or episodes uploaded in this series yet.'));
    } else {
      allInSeries.forEach((ep, idx) => {
        const row = node('div', 'ep-manager-row');
        const info = node('div', 'ep-manager-info');
        const epTag = ep.content_type === 'series_episode'
          ? `S${ep.season_number || 1}:E${ep.episode_number || idx + 1}`
          : 'Standalone';
        const soonLabel = isComingSoon(ep) ? ` · Coming ${formatReleaseLabel(ep.release_at)}` : '';
        info.append(
          node('strong', '', `${epTag} · ${ep.title}`),
          node('small', '', `${ep.minutes || 0} min · ${ep.video_url ? 'Video attached' : 'No video URL'}${soonLabel}`)
        );

        const acts = node('div', 'ep-manager-actions');
        if (idx > 0) {
          const upBtn = node('button', 'pager-btn', '↑');
          upBtn.type = 'button';
          upBtn.title = 'Move up';
          upBtn.addEventListener('click', () => {
            const prev = allInSeries[idx - 1];
            const prevEpNum = Number(prev.episode_number) || idx;
            const curEpNum = Number(ep.episode_number) || idx + 1;
            saveVideo({ ...ep, content_type: 'series_episode', episode_number: prevEpNum });
            saveVideo({ ...prev, content_type: 'series_episode', episode_number: curEpNum === prevEpNum ? prevEpNum + 1 : curEpNum });
            render();
          });
          acts.append(upBtn);
        }

        const editBtn = node('button', 'pager-btn', 'Edit');
        editBtn.type = 'button';
        editBtn.addEventListener('click', () => {
          episodesModal.close();
          openEditor(ep);
        });

        const delBtn = node('button', 'clip-remove-btn', '×');
        delBtn.type = 'button';
        delBtn.title = 'Delete episode';
        delBtn.addEventListener('click', () => {
          if (!window.confirm(`Remove "${ep.title}"?`)) return;
          deleteVideo(ep.id);
          render();
          showToast('Episode removed.');
        });

        acts.append(editBtn, delBtn);
        row.append(info, acts);
        episodesManagerList.append(row);
      });
    }
  }

  function openEpisodesModal(seriesId) {
    renderEpisodesModal(seriesId);
    episodesModal?.showModal();
  }

  document.getElementById('closeEpisodesModal')?.addEventListener('click', () => episodesModal?.close());
  document.getElementById('closeEpisodesBtn')?.addEventListener('click', () => episodesModal?.close());
  addEpisodeFromSeriesBtn?.addEventListener('click', () => {
    if (!activeManagedSeriesId) return;
    const nextEp = getNextEpisodeNumber(activeManagedSeriesId);
    episodesModal?.close();
    openEditor(null, { seriesId: activeManagedSeriesId, contentType: 'series_episode', episodeNumber: nextEp });
  });

  /* ── Category Videos Manager, Category Modal & Actions ─────────────────── */
  function renderCategoryVideosModal(categoryId) {
    const cat = listCategories().find((c) => c.id === categoryId);
    if (!cat || !categoryVideosManagerList) return;
    activeManagedCategoryId = categoryId;
    if (categoryVideosModalTitle) categoryVideosModalTitle.textContent = `${cat.title} · Videos`;
    const items = getCategoryVideos(categoryId);
    if (categoryVideosModalSubtitle) {
      categoryVideosModalSubtitle.textContent = `Manage movies and videos assigned to "${cat.title}" or add a new movie directly.`;
    }

    categoryVideosManagerList.replaceChildren();
    if (!items.length) {
      categoryVideosManagerList.append(node('p', 'subbox-note', 'No videos assigned to this category yet.'));
    } else {
      items.forEach((vid, idx) => {
        const row = node('div', 'ep-manager-row');
        const info = node('div', 'ep-manager-info');
        const tag = vid.content_type === 'series_episode'
          ? `S${vid.season_number || 1}:E${vid.episode_number || 1}`
          : 'Movie';
        const soonLabel = isComingSoon(vid) ? ` · Coming ${formatReleaseLabel(vid.release_at)}` : '';
        const topLabel = vid.top10_rank ? ` · Top #${vid.top10_rank}` : '';
        info.append(
          node('strong', '', `${tag} · ${vid.title}`),
          node('small', '', `${vid.minutes || 0} min · ${vid.video_url ? 'Video attached' : 'No video URL'}${topLabel}${soonLabel}`)
        );

        const acts = node('div', 'ep-manager-actions');
        if (idx > 0) {
          const upBtn = node('button', 'pager-btn', '↑');
          upBtn.type = 'button';
          upBtn.title = 'Move up';
          upBtn.addEventListener('click', () => {
            const prev = items[idx - 1];
            const prevOrd = Number(prev.sort_order) || idx;
            const curOrd = Number(vid.sort_order) || idx + 1;
            saveVideo({ ...vid, sort_order: prevOrd });
            saveVideo({ ...prev, sort_order: curOrd === prevOrd ? prevOrd + 1 : curOrd });
            render();
          });
          acts.append(upBtn);
        }

        const editBtn = node('button', 'pager-btn', 'Edit');
        editBtn.type = 'button';
        editBtn.addEventListener('click', () => {
          categoryVideosModal.close();
          openEditor(vid);
        });

        const delBtn = node('button', 'clip-remove-btn', '×');
        delBtn.type = 'button';
        delBtn.title = 'Delete video';
        delBtn.addEventListener('click', () => {
          if (!window.confirm(`Remove "${vid.title}"?`)) return;
          deleteVideo(vid.id);
          render();
          showToast('Video removed.');
        });

        acts.append(editBtn, delBtn);
        row.append(info, acts);
        categoryVideosManagerList.append(row);
      });
    }
  }

  function openCategoryVideosModal(categoryId) {
    renderCategoryVideosModal(categoryId);
    categoryVideosModal?.showModal();
  }

  document.getElementById('closeCategoryVideosModal')?.addEventListener('click', () => categoryVideosModal?.close());
  document.getElementById('closeCategoryVideosBtn')?.addEventListener('click', () => categoryVideosModal?.close());
  addMovieFromCategoryBtn?.addEventListener('click', () => {
    if (!activeManagedCategoryId) return;
    categoryVideosModal?.close();
    openEditor(null, { categoryId: activeManagedCategoryId, contentType: 'movie' });
  });

  function openCategoryEditor(category = null) {
    categoryForm?.reset();
    categoryFields.id.value = category?.id || '';
    categoryFields.title.value = category?.title || category?.name || '';
    categoryFields.goal.value = category?.goal || '';
    categoryFields.order.value = String(category?.sort_order || listCategories().length + 1);
    categoryFields.blurb.value = category?.blurb || '';
    const titleEl = document.getElementById('categoryEditorTitle');
    if (titleEl) titleEl.textContent = category ? 'Edit category' : 'New category';
    categoryEditor?.showModal();
    categoryFields.title?.focus();
  }

  document.getElementById('newCategoryBtn')?.addEventListener('click', () => openCategoryEditor());
  document.getElementById('closeCategoryEditor')?.addEventListener('click', () => categoryEditor?.close());
  document.getElementById('cancelCategoryEditor')?.addEventListener('click', () => categoryEditor?.close());

  categoryForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    try {
      const isEdit = Boolean(categoryFields.id.value);
      saveCategory({
        id: categoryFields.id.value || undefined,
        title: categoryFields.title.value,
        goal: categoryFields.goal.value,
        sort_order: Number(categoryFields.order.value) || 1,
        blurb: categoryFields.blurb.value
      });
      categoryEditor?.close();
      render();
      showToast(isEdit ? 'Category updated.' : 'Category added.');
    } catch (err) {
      showToast(err.message || 'Could not save category.', true);
    }
  });

  categoryGrid?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-category-action]');
    if (!btn) return;
    const cat = listCategories().find((c) => c.id === btn.dataset.id);
    if (!cat) return;

    if (btn.dataset.categoryAction === 'videos') {
      openCategoryVideosModal(cat.id);
      return;
    }

    if (btn.dataset.categoryAction === 'add-movie') {
      openEditor(null, { categoryId: cat.id, contentType: 'movie' });
      return;
    }

    if (btn.dataset.categoryAction === 'edit') {
      openCategoryEditor(cat);
      return;
    }

    if (btn.dataset.categoryAction === 'delete') {
      const attached = getCategoryVideos(cat.id).length;
      const msg = attached
        ? `"${cat.title}" still has ${attached} videos assigned. Delete this category anyway?`
        : `Delete category "${cat.title}"?`;
      if (!window.confirm(msg)) return;
      deleteCategory(cat.id);
      render();
      showToast('Category removed.');
    }
  });

  function openSeriesEditor(series = null) {
    seriesForm.reset();
    seriesFields.id.value = series?.id || '';
    seriesFields.title.value = series?.title || series?.name || '';
    seriesFields.goal.value = series?.goal || '';
    seriesFields.order.value = String(series?.sort_order || listDisciplines().length + 1);
    seriesFields.blurb.value = series?.blurb || '';
    document.getElementById('seriesEditorTitle').textContent = series ? 'Edit series' : 'New series';
    seriesEditor.showModal();
    seriesFields.title.focus();
  }

  document.getElementById('newSeriesBtn')?.addEventListener('click', () => openSeriesEditor());
  document.getElementById('closeSeriesEditor')?.addEventListener('click', () => seriesEditor.close());
  document.getElementById('cancelSeriesEditor')?.addEventListener('click', () => seriesEditor.close());

  seriesForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    try {
      const isEdit = Boolean(seriesFields.id.value);
      saveDiscipline({
        id: seriesFields.id.value || undefined,
        title: seriesFields.title.value,
        goal: seriesFields.goal.value,
        sort_order: Number(seriesFields.order.value) || 1,
        blurb: seriesFields.blurb.value
      });
      seriesEditor.close();
      render();
      showToast(isEdit ? 'Series updated.' : 'Series added.');
    } catch (err) {
      showToast(err.message || 'Could not save series.', true);
    }
  });

  disciplineGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-series-action]');
    if (!btn) return;
    const series = listDisciplines().find((d) => d.id === btn.dataset.id);
    if (!series) return;

    if (btn.dataset.seriesAction === 'episodes') {
      openEpisodesModal(series.id);
      return;
    }

    if (btn.dataset.seriesAction === 'add-episode') {
      const nextEp = getNextEpisodeNumber(series.id);
      openEditor(null, { seriesId: series.id, contentType: 'series_episode', episodeNumber: nextEp });
      return;
    }

    if (btn.dataset.seriesAction === 'edit') {
      openSeriesEditor(series);
      return;
    }

    if (btn.dataset.seriesAction === 'delete') {
      const attached = getSeriesVideos(series.id).length;
      const msg = attached
        ? `"${series.title}" still has ${attached} episodes/videos. Delete this series anyway?`
        : `Delete series "${series.title}"?`;
      if (!window.confirm(msg)) return;
      deleteDiscipline(series.id);
      render();
      showToast('Series removed.');
    }
  });

  /* ── Learner / User Modal & Actions ────────────────────────────────────── */
  function openUserEditor(user = null) {
    userForm.reset();
    userFields.id.value = user?.id || '';
    userFields.name.value = user?.name || '';
    userFields.email.value = user?.email || '';
    userFields.email.readOnly = Boolean(user?.builtIn);
    userFields.role.value = user?.role === 'admin' ? 'admin' : 'member';
    userFields.plan.value = user?.plan || '';
    userFields.job.value = user?.job_role || '';
    userFields.org.value = user?.organization || '';
    userFields.password.required = !user;
    const pwdReq = document.getElementById('userPasswordReq');
    if (pwdReq) pwdReq.hidden = Boolean(user);
    document.getElementById('userEditorTitle').textContent = user ? 'Edit account' : 'Add learner';
    userEditor.showModal();
    userFields.name.focus();
  }

  document.getElementById('newUserBtn')?.addEventListener('click', () => openUserEditor());
  document.getElementById('closeUserEditor')?.addEventListener('click', () => userEditor.close());
  document.getElementById('cancelUserEditor')?.addEventListener('click', () => userEditor.close());

  userForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = userForm.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    try {
      const isEdit = Boolean(userFields.id.value);
      await saveUserRecord({
        id: userFields.id.value || undefined,
        name: userFields.name.value,
        email: userFields.email.value,
        role: userFields.role.value,
        plan: userFields.plan.value,
        job_role: userFields.job.value,
        organization: userFields.org.value,
        password: userFields.password.value
      });
      await hydrateAdminActivityFromServer();
      userEditor.close();
      render();
      showToast(isEdit ? 'Account updated.' : 'Account added.');
    } catch (err) {
      showToast(err.message || 'Could not save account.', true);
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  userRows?.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-user-action]');
    if (!btn) return;
    const user = listUsers().find((u) => u.email === btn.dataset.email);
    if (!user) return;

    if (btn.dataset.userAction === 'edit') {
      openUserEditor(user);
      return;
    }

    if (btn.dataset.userAction === 'delete' && !user.builtIn) {
      if (!window.confirm(`Remove "${user.name}" (${user.email})?`)) return;
      try {
        await deleteUserRecord(user.email);
        await hydrateAdminActivityFromServer();
        render();
        showToast('Account removed.');
      } catch (err) {
        showToast(err.message || 'Could not remove account.', true);
      }
    }
  });

  userSearch?.addEventListener('input', () => renderUsers(listUsers()));
  userRoleFilter?.addEventListener('change', () => renderUsers(listUsers()));

  /* ── Mobile Sidebar Accessibility & Trap ───────────────────────────────── */
  const sidebar = document.getElementById('adminSidebar');
  const toggle = document.getElementById('sidebarToggle');
  const scrim = document.getElementById('sidebarScrim');
  const closeBtn = document.getElementById('sidebarClose');
  const mobileSidebar = window.matchMedia('(max-width: 820px)');
  const syncSidebarAccess = () => {
    sidebar.inert = mobileSidebar.matches && !sidebar.classList.contains('open');
  };
  const closeSidebar = (restoreFocus = false) => {
    sidebar.classList.remove('open');
    scrim.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    syncSidebarAccess();
    if (restoreFocus) toggle.focus();
  };

  toggle.addEventListener('click', () => {
    const isOpen = sidebar.classList.toggle('open');
    scrim.hidden = !isOpen;
    toggle.setAttribute('aria-expanded', String(isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';
    syncSidebarAccess();
    if (isOpen) sidebar.querySelector('.admin-nav-link')?.focus();
  });
  scrim.addEventListener('click', () => closeSidebar(true));
  if (closeBtn) closeBtn.addEventListener('click', () => closeSidebar(true));
  sidebar.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', () => closeSidebar());
  });
  mobileSidebar.addEventListener('change', () => {
    closeSidebar();
    syncSidebarAccess();
  });
  syncSidebarAccess();

  document.addEventListener('keydown', (event) => {
    if (!sidebar.classList.contains('open')) return;
    if (event.key === 'Escape') {
      closeSidebar(true);
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = Array.from(sidebar.querySelectorAll('a[href], button:not([disabled])'))
      .filter((el) => el.getClientRects().length);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  });

  render();
});
