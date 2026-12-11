/**
 * Continuum Academy - application state.
 *
 * The catalogue, favourites, progress and the session all render
 * from the shipped mock data and localStorage - there is no backend. The session
 * is cached here so the chrome can paint synchronously, and access control is
 * enforced client-side by initPageChrome() in app-chrome.js.
 *
 * It exposes:
 *
 *   session       - the local frontend demo session (name/email/role)
 *   catalogue     - disciplines + videos (catalogue-data.js, overlaid with admin edits)
 *   favorites     - My List
 *   progress      - Continue Watching
 */

import {
  DISCIPLINES,
  VIDEOS,
  SAMPLE_DISCIPLINES,
  SAMPLE_VIDEOS,
  PROFILE,
  SEED_FAVORITES,
  SEED_PROGRESS,
  bySortOrder
} from './catalogue-data.js';

/* ------------------------------- storage -------------------------------- */

const KEYS = {
  session: 'continuum.session',
  favorites: 'continuum.favorites',
  progress: 'continuum.progress',
  notifications: 'continuum.notifications',
  categories: 'continuum.catalogue.categories',
  disciplines: 'continuum.catalogue.disciplines',
  videos: 'continuum.catalogue.videos',
  profile: 'continuum.profile'
};

try {
  if (!window.localStorage.getItem('continuum.catalogue.blank_v1')) {
    window.localStorage.setItem(KEYS.categories, '[]');
    window.localStorage.setItem(KEYS.disciplines, '[]');
    window.localStorage.setItem(KEYS.videos, '[]');
    window.localStorage.setItem(KEYS.favorites, '[]');
    window.localStorage.setItem(KEYS.progress, '{}');
    window.localStorage.removeItem('continueWatching');
    window.localStorage.removeItem('myList');
    window.localStorage.setItem('continuum.catalogue.blank_v1', '1');
  }
} catch (_) {}

/** localStorage can throw in private mode - never let that break a page. */
function read(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function write(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (_) {
    return false;
  }
}

function remove(key) {
  try {
    window.localStorage.removeItem(key);
  } catch (_) {}
}

const clone = (value) => JSON.parse(JSON.stringify(value));

/* -------------------------------- session ------------------------------- */

/**
 * The local demo session used by the frontend guard and page chrome.
 * @returns {{id:string|null,name:string,email:string,role:string}|null}
 */
export function getSession() {
  return read(KEYS.session, null);
}

function clearSession() {
  remove(KEYS.session);
}

/**
 * End the session everywhere. Sign-out is purely local: drop every copy of the
 * session, then return to the sign-in screen so a different account can be
 * entered cleanly.
 */
export async function signOut() {
  clearSession();
  try {
    // The mock sign-in (login/signup) also writes these keys - clear them too.
    window.localStorage.removeItem('continuum_auth_user');
    window.sessionStorage.removeItem('continuum_session');
    window.sessionStorage.removeItem('continuum_auth_user');
  } catch (_) {
    // Storage can throw in private mode - sign-out must still succeed.
  }
  window.location.href = siteUrl('login/');
}

/* ---------------------------- profile details --------------------------- */

export function getProfile() {
  const stored = read(KEYS.profile, null);
  const session = getSession();
  const base = clone(PROFILE);
  if (session) {
    base.full_name = session.name || base.full_name;
    base.email = session.email || base.email;
    base.role = session.role || base.role;
  }
  return { ...base, ...(stored || {}) };
}

export function saveProfile(updates = {}) {
  const next = { ...getProfile(), ...updates };
  write(KEYS.profile, next);
  const session = getSession();
  if (session) {
    write(KEYS.session, {
      ...session,
      name: updates.full_name || session.name,
      email: updates.email || session.email
    });
  }
  return next;
}

/* -------------------------------- catalogue ----------------------------- */

/** Full category list, including any edits made in the admin console. */
export function listCategories() {
  const stored = read(KEYS.categories, null);
  const categories = Array.isArray(stored) ? stored : [];
  return categories.slice().sort(bySortOrder);
}

/** Full series/discipline list, including any edits made in the admin console. */
export function listDisciplines() {
  const stored = read(KEYS.disciplines, null);
  const disciplines = Array.isArray(stored) ? stored : clone(DISCIPLINES);
  return disciplines.slice().sort(bySortOrder);
}

export function listVideos() {
  const stored = read(KEYS.videos, null);
  const videos = Array.isArray(stored) ? stored : clone(VIDEOS);
  return videos.slice().sort(bySortOrder);
}

export function getVideo(id) {
  return listVideos().find((video) => video.id === id) || null;
}

export function getDisciplineOf(video) {
  if (!video) return null;
  return listDisciplines().find((d) => d.id === video.series_id || d.id === video.discipline_id) || null;
}

export function getCategoryOf(video) {
  if (!video) return null;
  const cats = listCategories();
  return (
    cats.find((c) => c.id === video.category_id) ||
    cats.find((c) => c.id === video.discipline_id) ||
    getDisciplineOf(video)
  );
}

/** Videos flagged as short insight clips, used by /clips/. */
export function clipVideos() {
  return listVideos().filter((video) => video.is_clip);
}

/* -------------------------------- favorites ----------------------------- */

export function getFavoriteIds() {
  const stored = read(KEYS.favorites, null);
  if (Array.isArray(stored)) return stored;
  write(KEYS.favorites, SEED_FAVORITES);
  return SEED_FAVORITES.slice();
}

/** @returns {boolean} true when the video is in My List after the toggle. */
export function toggleFavorite(videoId) {
  const ids = getFavoriteIds();
  const index = ids.indexOf(videoId);
  if (index === -1) ids.push(videoId);
  else ids.splice(index, 1);
  write(KEYS.favorites, ids);
  return index === -1;
}

export function getFavoriteVideos() {
  const ids = getFavoriteIds();
  return ids
    .map((id) => getVideo(id))
    .filter(Boolean)
    .sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
}

/* -------------------------------- progress ------------------------------ */

export function getProgressMap() {
  const stored = read(KEYS.progress, null);
  if (stored && typeof stored === 'object') return stored;
  write(KEYS.progress, SEED_PROGRESS);
  return clone(SEED_PROGRESS);
}

/** @returns {{position:number, completed:boolean, updated_at:string}} */
export function getProgress(videoId) {
  const entry = getProgressMap()[videoId];
  return entry || { position: 0, completed: false, updated_at: null };
}

export function saveProgress(videoId, position, completed = false, duration = 0) {
  const map = getProgressMap();
  const seconds = Math.max(0, Math.round(Number(position) || 0));
  map[videoId] = {
    position: seconds,
    duration: Number(duration) || map[videoId]?.duration || 0,
    completed: Boolean(completed),
    updated_at: new Date().toISOString()
  };
  write(KEYS.progress, map);
  return map[videoId];
}

/** Most recently watched first, for Home and Library "Continue Watching". */
export function continueWatching() {
  const map = getProgressMap();
  return Object.entries(map)
    .filter(([, entry]) => entry && !entry.completed && entry.position > 0)
    .sort((a, b) => new Date(b[1].updated_at || 0) - new Date(a[1].updated_at || 0))
    .map(([id, entry]) => {
      const video = getVideo(id);
      return video ? { ...video, progress: entry } : null;
    })
    .filter(Boolean);
}

export function isComingSoon(video, now = Date.now()) {
  if (!video || !video.coming_soon) return false;
  if (!video.release_at) return true;
  const ts = new Date(video.release_at).getTime();
  if (!Number.isFinite(ts)) return true;
  return ts > now;
}

export function formatReleaseLabel(releaseAt) {
  if (!releaseAt) return 'Soon';
  const d = new Date(releaseAt);
  if (Number.isNaN(d.getTime())) return String(releaseAt);
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

function normalizeTrailers(trailers) {
  if (!Array.isArray(trailers)) return [];
  return trailers
    .filter((item) => item && typeof item === 'object')
    .map((item, idx) => ({
      name: String(item.name || `Highlight ${idx + 1}`).trim(),
      startSec: Math.max(0, Math.floor(Number(item.startSec) || 0)),
      endSec: Math.max(0, Math.floor(Number(item.endSec) || 0)),
      note: String(item.note || '').trim(),
      url: String(item.url || '').trim(),
      color: String(item.color || '').trim()
    }))
    .filter((item) => item.name);
}

/* ---------------------------- admin console ----------------------------- */

export function saveVideo(payload = {}) {
  const videos = listVideos();
  const existing = payload.id ? videos.find((video) => video.id === payload.id) : null;
  const title = String(payload.title || '').trim();
  if (!title) throw new Error('A masterclass needs a title.');

  const outcomes = Array.isArray(payload.outcomes)
    ? payload.outcomes
    : String(payload.outcomes || '')
        .split(/[\n,]/)
        .map((item) => item.trim())
        .filter(Boolean);

  const contentType = payload.content_type === 'series_episode' ? 'series_episode' : 'movie';
  const rawRank = Number(payload.top10_rank);
  const top10Rank = Number.isInteger(rawRank) && rawRank >= 1 && rawRank <= 10 ? rawRank : null;
  const releaseAt = String(payload.release_at || '').trim();
  const comingSoon = Boolean(payload.coming_soon);

  const categoryId = String(payload.category_id ?? existing?.category_id ?? '').trim();
  const seriesId = String(payload.series_id ?? payload.discipline_id ?? existing?.series_id ?? existing?.discipline_id ?? '').trim();
  const primaryDisciplineId = seriesId || categoryId;

  const matchedCat = listCategories().find((c) => c.id === categoryId);
  const matchedSeries = listDisciplines().find((d) => d.id === seriesId);
  const resolvedCatLabel = String(payload.category || payload.discipline || '').trim()
    || matchedCat?.title
    || matchedSeries?.title
    || '';

  const record = {
    ...(existing || {}),
    id: payload.id || `v-${Date.now().toString(36)}`,
    category_id: categoryId,
    series_id: contentType === 'series_episode' ? seriesId : (payload.series_id ? seriesId : ''),
    discipline_id: primaryDisciplineId,
    discipline: resolvedCatLabel,
    content_type: contentType,
    season_number: Math.max(1, Number(payload.season_number) || 1),
    episode_number:
      contentType === 'series_episode'
        ? Math.max(1, Number(payload.episode_number) || 1)
        : (Number(payload.episode_number) || null),
    title,
    speaker: String(payload.speaker || '').trim() || 'Executive Faculty',
    minutes: Math.max(1, Number(payload.minutes) || 30),
    tag: String(payload.tag || '').trim(),
    highlight: String(payload.highlight || '').trim(),
    rating: Number(payload.rating) || 90,
    summary: String(payload.summary || '').trim(),
    outcomes,
    video_url: String(payload.video_url || '').trim(),
    trailer_url: String(payload.trailer_url || '').trim(),
    trailers: normalizeTrailers(payload.trailers ?? existing?.trailers),
    ai_trailer_meta:
      payload.ai_trailer_meta !== undefined
        ? payload.ai_trailer_meta
        : (existing?.ai_trailer_meta || null),
    thumbnail_url: String(payload.thumbnail_url || '').trim(),
    category: resolvedCatLabel,
    coming_soon: comingSoon,
    release_at: releaseAt,
    top10_rank: top10Rank,
    is_clip: Boolean(payload.is_clip),
    featured: Boolean(payload.featured),
    sort_order: Number(payload.sort_order) || (existing?.sort_order ?? videos.length + 1)
  };

  if (!record.category_id && !record.discipline_id) {
    throw new Error('Choose a category or series for this video.');
  }

  // Keep Top 10 ranks unique across videos
  if (top10Rank !== null) {
    videos.forEach((v) => {
      if (v.id !== record.id && Number(v.top10_rank) === top10Rank) {
        v.top10_rank = null;
      }
    });
  }

  const index = videos.findIndex((v) => v.id === record.id);
  if (index === -1) videos.push(record);
  else videos[index] = { ...videos[index], ...record };

  write(KEYS.videos, videos);
  return record;
}

export function setTop10Slot(rank, videoId) {
  const slot = Number(rank);
  if (!Number.isInteger(slot) || slot < 1 || slot > 10) return;
  const videos = listVideos().map((v) => ({ ...v }));
  videos.forEach((v) => {
    if (Number(v.top10_rank) === slot) v.top10_rank = null;
    if (videoId && v.id === videoId) v.top10_rank = slot;
  });
  write(KEYS.videos, videos);
  return videos;
}

export function deleteVideo(id) {
  write(KEYS.videos, listVideos().filter((v) => v.id !== id));
}

export function saveDiscipline(payload = {}) {
  const disciplines = listDisciplines();
  const title = String(payload.title || payload.name || '').trim();
  if (!title) throw new Error('A series needs a title.');

  const slugBase = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `series-${Date.now()}`;
  const existing = payload.id ? disciplines.find((d) => d.id === payload.id) : null;
  let id = existing ? existing.id : (payload.id || slugBase);
  if (!existing && disciplines.some((d) => d.id === id)) {
    id = `${slugBase}-${Date.now().toString(36).slice(-4)}`;
  }

  const record = {
    ...(existing || {}),
    id,
    slug: String(payload.slug || existing?.slug || slugBase).trim(),
    title,
    name: title,
    goal: String(payload.goal || existing?.goal || '').trim() || 'Build mastery',
    blurb: String(payload.blurb || existing?.blurb || '').trim(),
    sort_order: Number(payload.sort_order) || (existing?.sort_order ?? disciplines.length + 1)
  };

  const index = disciplines.findIndex((d) => d.id === record.id);
  if (index === -1) disciplines.push(record);
  else disciplines[index] = record;

  write(KEYS.disciplines, disciplines);
  return record;
}

export function deleteDiscipline(id) {
  const disciplines = listDisciplines().filter((d) => d.id !== id);
  write(KEYS.disciplines, disciplines);
  return disciplines;
}

export function saveCategory(payload = {}) {
  const categories = listCategories();
  const title = String(payload.title || payload.name || '').trim();
  if (!title) throw new Error('A category needs a title.');

  const slugBase = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `cat-${Date.now()}`;
  const existing = payload.id ? categories.find((c) => c.id === payload.id) : null;
  let id = existing ? existing.id : (payload.id || `cat-${slugBase}`);
  if (!existing && categories.some((c) => c.id === id)) {
    id = `cat-${slugBase}-${Date.now().toString(36).slice(-4)}`;
  }

  const record = {
    ...(existing || {}),
    id,
    slug: String(payload.slug || existing?.slug || slugBase).trim(),
    title,
    name: title,
    goal: String(payload.goal || existing?.goal || '').trim() || 'Movie Category',
    blurb: String(payload.blurb || existing?.blurb || '').trim(),
    sort_order: Number(payload.sort_order) || (existing?.sort_order ?? categories.length + 1)
  };

  const index = categories.findIndex((c) => c.id === record.id);
  if (index === -1) categories.push(record);
  else categories[index] = record;

  write(KEYS.categories, categories);
  return record;
}

export function deleteCategory(id) {
  const categories = listCategories().filter((c) => c.id !== id);
  write(KEYS.categories, categories);
  return categories;
}

const DEMO_DIRECTORY = [
  {
    id: 'demo-admin',
    name: 'System Admin',
    email: 'admin@continuum.ph',
    role: 'admin',
    job_role: 'Platform Administrator',
    organization: 'Continuum Academy',
    plan: 'admin',
    builtIn: true,
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'demo-student',
    name: 'Continuum Student',
    email: 'student@continuum.ph',
    role: 'member',
    job_role: 'Executive Learner',
    organization: 'Continuum Demo Cohort',
    plan: '12-months',
    builtIn: true,
    createdAt: '2026-01-01T00:00:00.000Z'
  }
];

export function listUsers() {
  const stored = read('continuum_registered_users', []);
  const overrides = read('continuum_demo_user_overrides', {});
  const registered = Array.isArray(stored)
    ? stored.filter((u) => u && typeof u.email === 'string').map((u) => ({ ...u, builtIn: false }))
    : [];
  const demos = DEMO_DIRECTORY.map((u) => ({
    ...u,
    ...(overrides && overrides[u.email] ? overrides[u.email] : {}),
    builtIn: true
  }));
  return [...demos, ...registered];
}

export function saveUserRecord(payload = {}) {
  const email = String(payload.email || '').trim().toLowerCase();
  const name = String(payload.name || '').trim();
  if (!name) throw new Error('User needs a full name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.');

  const isDemo = DEMO_DIRECTORY.some((u) => u.email === email);
  const role = payload.role === 'admin' ? 'admin' : 'member';

  if (isDemo) {
    const overrides = read('continuum_demo_user_overrides', {});
    overrides[email] = {
      name,
      role,
      job_role: String(payload.job_role || '').trim(),
      organization: String(payload.organization || '').trim(),
      plan: String(payload.plan || '').trim()
    };
    write('continuum_demo_user_overrides', overrides);
    return listUsers().find((u) => u.email === email);
  }

  const stored = read('continuum_registered_users', []);
  const users = Array.isArray(stored) ? stored.slice() : [];
  const idx = users.findIndex((u) => (payload.id && u.id === payload.id) || u.email === email);

  if (idx === -1) {
    const password = String(payload.password || '').trim();
    if (password.length < 8) throw new Error('New accounts require at least an 8-character password.');
    const created = {
      id: `USR-${Date.now()}`,
      name,
      email,
      role,
      job_role: String(payload.job_role || 'Executive Leader').trim(),
      organization: String(payload.organization || '').trim(),
      plan: String(payload.plan || '').trim(),
      password,
      createdAt: new Date().toISOString()
    };
    users.push(created);
    write('continuum_registered_users', users);
    return { ...created, builtIn: false };
  }

  const next = {
    ...users[idx],
    name,
    email,
    role,
    job_role: String(payload.job_role || users[idx].job_role || '').trim(),
    organization: String(payload.organization || '').trim(),
    plan: String(payload.plan || '').trim()
  };
  if (payload.password && String(payload.password).trim().length >= 8) {
    next.password = String(payload.password).trim();
  }
  users[idx] = next;
  write('continuum_registered_users', users);
  return { ...next, builtIn: false };
}

export function deleteUserRecord(idOrEmail) {
  const stored = read('continuum_registered_users', []);
  const users = Array.isArray(stored) ? stored : [];
  const filtered = users.filter((u) => u.id !== idOrEmail && u.email !== idOrEmail);
  write('continuum_registered_users', filtered);
  return listUsers();
}

/** Clear all categories, series, masterclasses, favorites, and watch progress to start blank. */
export function clearAllContent() {
  write(KEYS.categories, []);
  write(KEYS.disciplines, []);
  write(KEYS.videos, []);
  write(KEYS.favorites, []);
  write(KEYS.progress, {});
  remove('continueWatching');
  remove('watchHistory');
  remove('completedTitles');
  remove('myList');
  remove('seriesList');
  try { window.localStorage.setItem('continuum.catalogue.blank_v1', '1'); } catch (_) {}
}

/** Populate the built-in sample categories, series, and masterclasses for quick testing. */
export function loadSampleData() {
  write(KEYS.categories, clone(SAMPLE_DISCIPLINES));
  write(KEYS.disciplines, clone(SAMPLE_DISCIPLINES));
  write(KEYS.videos, clone(SAMPLE_VIDEOS));
  write(KEYS.favorites, []);
  write(KEYS.progress, {});
  remove('continueWatching');
  remove('watchHistory');
  remove('completedTitles');
  remove('myList');
  remove('seriesList');
  try { window.localStorage.setItem('continuum.catalogue.blank_v1', '1'); } catch (_) {}
}

/** Drop every local edit and start from a clean catalogue. */
export function resetLocalData() {
  clearAllContent();
  remove(KEYS.notifications);
  remove(KEYS.profile);
}

/* -------------------------------- helpers ------------------------------- */

/** Resolve an in-site path from any page depth (works from /index.html too). */
export function siteUrl(path = '') {
  return new URL(`../${String(path).replace(/^\//, '')}`, document.baseURI).href;
}

export function watchLink(videoId) {
  return siteUrl(`watch/?video=${encodeURIComponent(videoId)}`);
}

/** Turn an absolute /assets/... path into one that resolves from this page. */
export function assetUrl(path = '') {
  const value = String(path || '');
  if (/^(https?:)?\/\//.test(value) || value.startsWith('data:') || value.startsWith('blob:')) return value;
  return siteUrl(value.replace(/^\//, ''));
}

export function formatClock(totalSeconds) {
  const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return hrs ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${mins}:${pad(secs)}`;
}

/** Shared toast surface: any element with class .toast-msg (or data-toast). */
export function showToast(message, isError = false) {
  const toast = document.querySelector('.toast-msg') || document.querySelector('[data-toast]');
  if (!toast) return;
  toast.textContent = message;
  toast.style.borderColor = isError ? 'rgba(239,68,68,0.5)' : 'rgba(16,185,129,0.5)';
  toast.style.color = isError ? '#ff8b8b' : '#34d399';
  toast.classList.add('show');
  window.clearTimeout(showToast._timer);
  showToast._timer = window.setTimeout(() => toast.classList.remove('show'), 3200);
}
