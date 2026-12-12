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

const ACTIVE_EMAIL_KEY = 'continuum.active_user_email';
const ACCOUNT_LOCAL_KEYS = [
  KEYS.profile,
  KEYS.favorites,
  KEYS.progress,
  'continueWatching',
  'watchHistory',
  'completedTitles',
  'myList',
  'seriesList'
];

export function clearAccountLocalState() {
  ACCOUNT_LOCAL_KEYS.forEach((key) => remove(key));
  remove(ACTIVE_EMAIL_KEY);
}

/* -------------------------------- session ------------------------------- */

/**
 * The cached session used for synchronous UI paint before server verification completes.
 * @returns {{id:string|null,name:string,email:string,role:string}|null}
 */
export function getSession() {
  return read(KEYS.session, null);
}

function clearSession() {
  remove(KEYS.session);
}

/**
 * Verify the active session cookie against the server, clear stale data if the
 * account changed, and hydrate the user's own profile & learning activity.
 */
export async function syncSessionFromServer() {
  try {
    const res = await fetch(siteUrl('api/auth/session'), {
      credentials: 'same-origin',
      cache: 'no-store'
    });
    if (!res.ok) return getSession();
    const data = await res.json();
    const user = data?.user || null;
    if (!user) {
      clearSession();
      clearAccountLocalState();
      return null;
    }
    const prevEmail = read(ACTIVE_EMAIL_KEY, '');
    if (prevEmail && prevEmail !== user.email) {
      clearAccountLocalState();
    }
    write(ACTIVE_EMAIL_KEY, user.email);
    write(KEYS.session, user);
    return user;
  } catch (_) {
    return getSession();
  }
}

/**
 * End the session everywhere: revoke the server cookie and wipe all account-scoped
 * local data so a subsequent sign-in starts completely clean.
 */
export async function signOut() {
  try {
    await fetch(siteUrl('api/auth/logout'), {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'X-Requested-With': 'XMLHttpRequest' }
    });
  } catch (_) {}
  clearSession();
  clearAccountLocalState();
  try {
    window.localStorage.removeItem('continuum_auth_user');
    window.localStorage.removeItem('continuum_auth_token');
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
  const matchesActiveSession = Boolean(
    stored &&
    typeof stored === 'object' &&
    (!session?.email || !stored.email || stored.email === session.email)
  );
  const merged = matchesActiveSession ? { ...base, ...stored } : base;
  if (session?.email) {
    merged.email = session.email;
    merged.role = session.role || merged.role;
  }
  return merged;
}

export async function saveProfile(updates = {}) {
  const session = getSession();
  const nextName = String(updates.full_name || updates.name || session?.name || '').trim();
  if (nextName.length < 2) {
    throw new Error('Please enter your full name.');
  }
  const res = await fetch(siteUrl('api/auth/profile'), {
    method: 'PUT',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest'
    },
    body: JSON.stringify({ full_name: nextName })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Could not save profile.');
  }
  const serverUser = data.user || { ...(session || {}), name: nextName };
  const next = { ...getProfile(), ...updates, full_name: serverUser.name, email: serverUser.email, role: serverUser.role };
  write(KEYS.profile, next);
  write(KEYS.session, serverUser);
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

/** Persist current catalogue (categories, series, videos, cms, liveEdits) to the server. */
export async function syncCatalogueToServer() {
  try {
    const payload = {
      categories: listCategories(),
      disciplines: listDisciplines(),
      videos: listVideos(),
      cms: read('continuum_cms_landing', null),
      liveEdits: read('continuum_cms_live_edits', null)
    };
    const res = await fetch(siteUrl('api/catalogue'), {
      method: 'PUT',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest'
      },
      body: JSON.stringify(payload)
    });
    return res.ok;
  } catch (_) {
    return false;
  }
}

/** Pull catalogue from server into localStorage (or push local data up if server is uninitialized). */
export async function hydrateCatalogueFromServer() {
  try {
    const res = await fetch(siteUrl('api/catalogue'), { cache: 'no-store' });
    if (!res.ok) return false;
    const data = await res.json();
    const serverCats = Array.isArray(data?.categories) ? data.categories : [];
    const serverDiscs = Array.isArray(data?.disciplines) ? data.disciplines : [];
    const serverVideos = Array.isArray(data?.videos) ? data.videos : [];
    const serverHasData = serverCats.length > 0 || serverDiscs.length > 0 || serverVideos.length > 0;

    if (serverHasData || data?.updatedAt) {
      write(KEYS.categories, serverCats);
      write(KEYS.disciplines, serverDiscs);
      write(KEYS.videos, serverVideos);
      if (data.cms && typeof data.cms === 'object') {
        write('continuum_cms_landing', data.cms);
      } else if (data.cms === null) {
        remove('continuum_cms_landing');
      }
      if (data.liveEdits && typeof data.liveEdits === 'object') {
        write('continuum_cms_live_edits', data.liveEdits);
      } else if (data.liveEdits === null) {
        remove('continuum_cms_live_edits');
      }
      try { window.localStorage.setItem('continuum.catalogue.blank_v1', '1'); } catch (_) {}
      return true;
    }

    const localCats = listCategories();
    const localDiscs = listDisciplines();
    const localVideos = listVideos();
    if ((localCats.length || localDiscs.length || localVideos.length) && getSession()?.role === 'admin') {
      await syncCatalogueToServer();
    }
    return true;
  } catch (_) {
    return false;
  }
}

/** Hydrate the signed-in user's watchlist & watch progress from the server. */
export async function hydrateUserActivityFromServer() {
  if (!getSession()) return null;
  try {
    const res = await fetch(siteUrl('api/activity'), {
      credentials: 'same-origin',
      cache: 'no-store'
    });
    if (!res.ok) return null;
    const data = await res.json();
    const act = data?.activity;
    if (!act) return null;

    const favorites = Array.isArray(act.favorites) ? act.favorites : [];
    const seriesFavorites = Array.isArray(act.seriesFavorites) ? act.seriesFavorites : [];
    const progress = act.progress && typeof act.progress === 'object' ? act.progress : {};
    const cw = Array.isArray(act.continueWatching) ? act.continueWatching : [];
    const hist = Array.isArray(act.watchHistory) ? act.watchHistory : [];
    const done = Array.isArray(act.completedTitles) ? act.completedTitles : [];

    write(KEYS.favorites, favorites);
    write(KEYS.progress, progress);
    write('continueWatching', cw);
    write('watchHistory', hist);
    write('completedTitles', done);
    write('seriesList', seriesFavorites);

    const videos = listVideos();
    const myListTitles = favorites
      .map((id) => videos.find((v) => v.id === id)?.title)
      .filter(Boolean);
    write('myList', myListTitles);
    return act;
  } catch (_) {
    return null;
  }
}

/** Push the signed-in user's current local watchlist & watch progress to the server. */
export async function syncUserActivityToServer(useKeepalive = false) {
  if (!getSession()) return false;
  try {
    const videos = listVideos();
    const byTitle = new Map(videos.map((v) => [String(v.title || '').trim().toLowerCase(), v.id]));
    const favIds = new Set(Array.isArray(read(KEYS.favorites, [])) ? read(KEYS.favorites, []) : []);
    const myListTitles = Array.isArray(read('myList', [])) ? read('myList', []) : [];
    myListTitles.forEach((title) => {
      const vid = byTitle.get(String(title || '').trim().toLowerCase());
      if (vid) favIds.add(vid);
    });

    const payload = {
      favorites: Array.from(favIds),
      seriesFavorites: Array.isArray(read('seriesList', [])) ? read('seriesList', []) : [],
      progress: read(KEYS.progress, {}),
      continueWatching: Array.isArray(read('continueWatching', [])) ? read('continueWatching', []) : [],
      watchHistory: Array.isArray(read('watchHistory', [])) ? read('watchHistory', []) : [],
      completedTitles: Array.isArray(read('completedTitles', [])) ? read('completedTitles', []) : []
    };

    write(KEYS.favorites, payload.favorites);

    const res = await fetch(siteUrl('api/activity'), {
      method: 'PUT',
      credentials: 'same-origin',
      keepalive: Boolean(useKeepalive),
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest'
      },
      body: JSON.stringify(payload)
    });
    return res.ok;
  } catch (_) {
    return false;
  }
}

export function getVideo(id) {
  return listVideos().find((video) => video.id === id) || null;
}

export function getDisciplineOf(video) {
  if (!video) return null;
  return listDisciplines().find((d) => d.id === video.series_id || d.id === video.discipline_id) || null;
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
    poster_url: String(payload.poster_url || '').trim(),
    category: resolvedCatLabel,
    coming_soon: comingSoon,
    release_at: releaseAt,
    top10_rank: top10Rank,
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
  syncCatalogueToServer();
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
  syncCatalogueToServer();
  return videos;
}

export function deleteVideo(id) {
  write(KEYS.videos, listVideos().filter((v) => v.id !== id));
  syncCatalogueToServer();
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
  syncCatalogueToServer();
  return record;
}

export function deleteDiscipline(id) {
  const disciplines = listDisciplines().filter((d) => d.id !== id);
  write(KEYS.disciplines, disciplines);
  syncCatalogueToServer();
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
  syncCatalogueToServer();
  return record;
}

export function deleteCategory(id) {
  const categories = listCategories().filter((c) => c.id !== id);
  write(KEYS.categories, categories);
  syncCatalogueToServer();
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

const DIRECTORY_CACHE_KEY = 'continuum_users_cache';
const ADMIN_ACTIVITY_CACHE_KEY = 'continuum_admin_activity_cache';

export function listUsers() {
  const cached = read(DIRECTORY_CACHE_KEY, null);
  if (Array.isArray(cached) && cached.length) {
    return cached;
  }
  return DEMO_DIRECTORY.map((u) => ({ ...u }));
}

export async function hydrateUsersFromServer() {
  try {
    const res = await fetch(siteUrl('api/users'), {
      credentials: 'same-origin',
      cache: 'no-store'
    });
    if (!res.ok) return listUsers();
    const data = await res.json();
    const users = Array.isArray(data?.users) ? data.users : [];
    write(DIRECTORY_CACHE_KEY, users);
    return users;
  } catch (_) {
    return listUsers();
  }
}

export async function saveUserRecord(payload = {}) {
  const res = await fetch(siteUrl('api/users'), {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest'
    },
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Could not save account.');
  }
  if (Array.isArray(data.users)) {
    write(DIRECTORY_CACHE_KEY, data.users);
  }
  const session = getSession();
  if (session && data.user && session.email === data.user.email) {
    write(KEYS.session, data.user);
  }
  return data.user;
}

export async function deleteUserRecord(idOrEmail) {
  const res = await fetch(siteUrl(`api/users/${encodeURIComponent(idOrEmail)}`), {
    method: 'DELETE',
    credentials: 'same-origin',
    headers: { 'X-Requested-With': 'XMLHttpRequest' }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Could not remove account.');
  }
  const users = Array.isArray(data.users) ? data.users : [];
  write(DIRECTORY_CACHE_KEY, users);
  return users;
}

export function listAdminLearnerActivity() {
  const cached = read(ADMIN_ACTIVITY_CACHE_KEY, []);
  return Array.isArray(cached) ? cached : [];
}

export async function hydrateAdminActivityFromServer() {
  try {
    const res = await fetch(siteUrl('api/admin/activity'), {
      credentials: 'same-origin',
      cache: 'no-store'
    });
    if (!res.ok) return listAdminLearnerActivity();
    const data = await res.json();
    const learners = Array.isArray(data?.learners) ? data.learners : [];
    write(ADMIN_ACTIVITY_CACHE_KEY, learners);
    return learners;
  } catch (_) {
    return listAdminLearnerActivity();
  }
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
  syncCatalogueToServer();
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
  syncCatalogueToServer();
}

/* -------------------------------- helpers ------------------------------- */

/** Resolve an in-site path from any page depth (works from /index.html too). */
export function siteUrl(path = '') {
  return new URL(`../${String(path).replace(/^\//, '')}`, document.baseURI).href;
}

export function watchLink(videoId) {
  return siteUrl(`home/?play=${encodeURIComponent(videoId)}`);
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
