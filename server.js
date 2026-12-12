import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', true);
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

app.use(express.json({ limit: '12mb' }));

app.use((req, res, next) => {
  if (req.path.endsWith('.js')) {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
  next();
});

const DATA_DIR = path.resolve(__dirname, 'data');
const CATALOGUE_FILE = path.resolve(DATA_DIR, 'catalogue.json');
const USERS_FILE = path.resolve(DATA_DIR, 'users.json');
const RESETS_FILE = path.resolve(DATA_DIR, 'reset-tokens.json');
const ACTIVITY_FILE = path.resolve(DATA_DIR, 'activity.json');

/* ── Crypto, Session Cookies & Access Guards ─────────────────────────────── */
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  const parts = String(storedHash || '').split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hexHash] = parts;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const target = Buffer.from(hexHash, 'hex');
  if (derived.length !== target.length) return false;
  return crypto.timingSafeEqual(derived, target);
}

function signSessionToken(payload) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.email !== 'string' || Number(parsed.exp) <= Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const header = String(req.headers.cookie || '');
  const out = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function buildSessionCookie(req, token, maxAgeSeconds = Math.floor(SESSION_TTL_MS / 1000)) {
  const isHttps = req.secure || String(req.headers['x-forwarded-proto'] || '').includes('https');
  const parts = [
    `continuum_sid=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/',
    `Max-Age=${maxAgeSeconds}`
  ];
  if (isHttps) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  return parts.join('; ');
}

function setSessionCookie(req, res, user) {
  const token = signSessionToken({
    email: user.email,
    role: user.role,
    iat: Date.now(),
    exp: Date.now() + SESSION_TTL_MS
  });
  res.setHeader('Set-Cookie', buildSessionCookie(req, token));
  return token;
}

function clearSessionCookie(req, res) {
  res.setHeader('Set-Cookie', buildSessionCookie(req, '', 0));
}

function verifyMutationOrigin(req) {
  const origin = req.headers.origin;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      return Boolean(host && originHost === host);
    } catch {
      return false;
    }
  }
  return Boolean(req.headers['x-requested-with']);
}

function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role === 'admin' ? 'admin' : 'member',
    job_role: user.job_role || '',
    organization: user.organization || '',
    plan: user.plan || '',
    builtIn: Boolean(user.builtIn),
    createdAt: user.createdAt || null
  };
}

async function readUsersStore() {
  try {
    const raw = await fs.readFile(USERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length) return parsed;
  } catch (err) {
    if (!err || err.code !== 'ENOENT') throw err;
  }

  const seeded = [
    {
      id: 'demo-admin',
      name: 'System Admin',
      email: 'admin@continuum.ph',
      role: 'admin',
      job_role: 'Platform Administrator',
      organization: 'Continuum Academy',
      plan: 'admin',
      builtIn: true,
      passwordHash: hashPassword(process.env.DEMO_ADMIN_PASSWORD || 'admin123'),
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
      passwordHash: hashPassword(process.env.DEMO_STUDENT_PASSWORD || 'student123'),
      createdAt: '2026-01-01T00:00:00.000Z'
    }
  ];
  await writeUsersStore(seeded);
  return seeded;
}

async function writeUsersStore(users) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = `${USERS_FILE}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(users, null, 2), 'utf8');
  await fs.rename(tmpFile, USERS_FILE);
  return users;
}

async function readResetsStore() {
  try {
    const raw = await fs.readFile(RESETS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err && err.code === 'ENOENT') return [];
    throw err;
  }
}

async function writeResetsStore(tokens) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = `${RESETS_FILE}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(tokens, null, 2), 'utf8');
  await fs.rename(tmpFile, RESETS_FILE);
}

async function readActivityStore() {
  try {
    const raw = await fs.readFile(ACTIVITY_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (err) {
    if (err && err.code === 'ENOENT') return {};
    throw err;
  }
}

async function writeActivityStore(map) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = `${ACTIVITY_FILE}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(map, null, 2), 'utf8');
  await fs.rename(tmpFile, ACTIVITY_FILE);
  return map;
}

function normalizeUserActivity(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const favorites = Array.isArray(input.favorites)
    ? Array.from(new Set(input.favorites.map((id) => String(id || '').trim()).filter(Boolean))).slice(0, 500)
    : [];
  const seriesFavorites = Array.isArray(input.seriesFavorites)
    ? Array.from(new Set(input.seriesFavorites.map((t) => String(t || '').trim()).filter(Boolean))).slice(0, 200)
    : [];
  const progress = {};
  if (input.progress && typeof input.progress === 'object' && !Array.isArray(input.progress)) {
    for (const [vid, entry] of Object.entries(input.progress)) {
      if (!vid || !entry || typeof entry !== 'object') continue;
      progress[String(vid)] = {
        position: Math.max(0, Math.floor(Number(entry.position) || 0)),
        duration: Math.max(0, Math.floor(Number(entry.duration) || 0)),
        completed: Boolean(entry.completed),
        updated_at: String(entry.updated_at || new Date().toISOString())
      };
    }
  }
  const continueWatching = Array.isArray(input.continueWatching) ? input.continueWatching.slice(0, 200) : [];
  const watchHistory = Array.isArray(input.watchHistory) ? input.watchHistory.slice(0, 200) : [];
  const completedTitles = Array.isArray(input.completedTitles) ? input.completedTitles.slice(0, 200) : [];
  return {
    favorites,
    seriesFavorites,
    progress,
    continueWatching,
    watchHistory,
    completedTitles,
    updatedAt: new Date().toISOString()
  };
}

async function getRequestUser(req) {
  const authHeader = String(req.headers.authorization || '');
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const cookies = parseCookies(req);
  const token = bearerToken || cookies.continuum_sid || '';
  const claims = verifySessionToken(token);
  if (!claims) return null;
  const users = await readUsersStore();
  return users.find((u) => u.email === claims.email) || null;
}

async function requireAuth(req, res, next) {
  try {
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && !verifyMutationOrigin(req)) {
      return res.status(403).json({ error: 'Invalid request origin.' });
    }
    const user = await getRequestUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    req.authUser = user;
    next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    res.status(500).json({ error: 'Authentication check failed.' });
  }
}

async function requireAdmin(req, res, next) {
  await requireAuth(req, res, () => {
    if (req.authUser?.role !== 'admin') {
      return res.status(403).json({ error: 'Administrator access required.' });
    }
    next();
  });
}

/* ── Auth, Users & Per-User Activity Routes ─────────────────────────────── */
app.get('/api/auth/session', async (req, res) => {
  try {
    const user = await getRequestUser(req);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    console.error('Session read error:', err);
    res.status(500).json({ error: 'Failed to inspect session.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) {
      return res.status(400).json({ error: 'Enter a valid email and password.' });
    }
    const users = await readUsersStore();
    const user = users.find((u) => u.email === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password. Please verify your credentials.' });
    }
    setSessionCookie(req, res, user);
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Failed to sign in.' });
  }
});

app.post('/api/auth/signup', async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const jobRole = String(req.body?.job_role || 'Student / Fellow').trim();
    const organization = String(req.body?.organization || '').trim();
    const plan = String(req.body?.plan || '').trim();

    if (name.length < 2) {
      return res.status(400).json({ error: 'Please provide your full legal name.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid work or personal email address.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }

    const users = await readUsersStore();
    const existing = users.find((u) => u.email === email);
    if (existing) {
      return res.status(409).json({
        error: existing.builtIn
          ? 'This email is reserved for a demo account. Please use the sign-in screen.'
          : 'An account with this email already exists. Please sign in.'
      });
    }

    const created = {
      id: `USR-${Date.now()}`,
      name,
      email,
      role: 'member',
      job_role: jobRole,
      organization,
      plan,
      builtIn: false,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString()
    };
    users.push(created);
    await writeUsersStore(users);
    setSessionCookie(req, res, created);
    res.status(201).json({ user: sanitizeUser(created) });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Failed to create account.' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

app.post('/api/auth/forgot', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }
    const users = await readUsersStore();
    const user = users.find((u) => u.email === email);
    if (!user) {
      return res.status(404).json({ error: 'No account was found for that email.' });
    }
    const now = Date.now();
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const tokens = (await readResetsStore()).filter((item) => item.expiresAt > now && item.email !== email);
    tokens.push({ tokenHash, email, expiresAt: now + 60 * 60 * 1000 });
    await writeResetsStore(tokens);
    res.json({ ok: true, token: rawToken, email });
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ error: 'Could not create password reset link.' });
  }
});

app.get('/api/auth/reset-check', async (req, res) => {
  try {
    const rawToken = String(req.query?.token || '');
    if (!rawToken) return res.json({ valid: false });
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const now = Date.now();
    const tokens = await readResetsStore();
    const active = tokens.filter((item) => item.expiresAt > now);
    if (active.length !== tokens.length) await writeResetsStore(active);
    const match = active.find((item) => item.tokenHash === tokenHash);
    res.json({ valid: Boolean(match) });
  } catch {
    res.json({ valid: false });
  }
});

app.post('/api/auth/reset', async (req, res) => {
  try {
    const rawToken = String(req.body?.token || '');
    const password = String(req.body?.password || '');
    if (!rawToken) {
      return res.status(400).json({ error: 'Reset token is missing or invalid.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const now = Date.now();
    const tokens = await readResetsStore();
    const active = tokens.filter((item) => item.expiresAt > now);
    const match = active.find((item) => item.tokenHash === tokenHash);
    if (!match) {
      await writeResetsStore(active);
      return res.status(400).json({ error: 'This reset link is invalid or has expired.' });
    }

    const users = await readUsersStore();
    const user = users.find((u) => u.email === match.email);
    if (!user) {
      return res.status(404).json({ error: 'Account no longer exists.' });
    }
    user.passwordHash = hashPassword(password);
    await writeUsersStore(users);
    await writeResetsStore(active.filter((item) => item.tokenHash !== tokenHash));

    const current = await getRequestUser(req);
    if (current && current.email === user.email) {
      clearSessionCookie(req, res);
    }
    res.json({ ok: true, email: user.email });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ error: 'Failed to update password.' });
  }
});

app.put('/api/auth/profile', requireAuth, async (req, res) => {
  try {
    const name = String(req.body?.full_name || req.body?.name || '').trim();
    if (name.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }
    const users = await readUsersStore();
    const user = users.find((u) => u.email === req.authUser.email);
    if (!user) return res.status(404).json({ error: 'Account not found.' });
    user.name = name.slice(0, 120);
    await writeUsersStore(users);
    setSessionCookie(req, res, user);
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    console.error('Profile update error:', err);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

app.get('/api/users', requireAdmin, async (_req, res) => {
  try {
    const users = await readUsersStore();
    res.setHeader('Cache-Control', 'no-store');
    res.json({ users: users.map(sanitizeUser) });
  } catch (err) {
    console.error('Users list error:', err);
    res.status(500).json({ error: 'Failed to load accounts.' });
  }
});

app.post('/api/users', requireAdmin, async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const name = String(req.body?.name || '').trim();
    const role = req.body?.role === 'admin' ? 'admin' : 'member';
    const jobRole = String(req.body?.job_role || '').trim();
    const organization = String(req.body?.organization || '').trim();
    const plan = String(req.body?.plan || '').trim();
    const password = String(req.body?.password || '').trim();

    if (!name) return res.status(400).json({ error: 'User needs a full name.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }

    const users = await readUsersStore();
    const idx = users.findIndex((u) => (req.body?.id && u.id === req.body.id) || u.email === email);

    if (idx === -1) {
      if (password.length < 8) {
        return res.status(400).json({ error: 'New accounts require at least an 8-character password.' });
      }
      const created = {
        id: `USR-${Date.now()}`,
        name,
        email,
        role,
        job_role: jobRole || 'Executive Leader',
        organization,
        plan,
        builtIn: false,
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString()
      };
      users.push(created);
      await writeUsersStore(users);
      return res.status(201).json({ user: sanitizeUser(created), users: users.map(sanitizeUser) });
    }

    const existing = users[idx];
    const next = {
      ...existing,
      name,
      role: existing.email === req.authUser.email ? existing.role : role,
      job_role: jobRole || existing.job_role || '',
      organization,
      plan
    };
    if (password.length >= 8) {
      next.passwordHash = hashPassword(password);
    }
    users[idx] = next;
    await writeUsersStore(users);
    if (req.authUser.email === next.email) {
      setSessionCookie(req, res, next);
    }
    return res.json({ user: sanitizeUser(next), users: users.map(sanitizeUser) });
  } catch (err) {
    console.error('User save error:', err);
    res.status(500).json({ error: 'Failed to save account.' });
  }
});

app.delete('/api/users/:idOrEmail', requireAdmin, async (req, res) => {
  try {
    const key = decodeURIComponent(req.params.idOrEmail || '');
    const users = await readUsersStore();
    const target = users.find((u) => u.id === key || u.email === key);
    if (!target) return res.status(404).json({ error: 'Account not found.' });
    if (target.builtIn || target.email === req.authUser.email) {
      return res.status(400).json({ error: 'Built-in demo accounts and the active session cannot be deleted.' });
    }
    const remaining = users.filter((u) => u.email !== target.email);
    await writeUsersStore(remaining);
    const activity = await readActivityStore();
    if (activity[target.email]) {
      delete activity[target.email];
      await writeActivityStore(activity);
    }
    res.json({ users: remaining.map(sanitizeUser) });
  } catch (err) {
    console.error('User delete error:', err);
    res.status(500).json({ error: 'Failed to remove account.' });
  }
});

app.get('/api/activity', requireAuth, async (req, res) => {
  try {
    const map = await readActivityStore();
    const entry = normalizeUserActivity(map[req.authUser.email]);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ activity: entry });
  } catch (err) {
    console.error('Activity read error:', err);
    res.status(500).json({ error: 'Failed to load learning activity.' });
  }
});

app.put('/api/activity', requireAuth, async (req, res) => {
  try {
    const map = await readActivityStore();
    const next = normalizeUserActivity(req.body);
    map[req.authUser.email] = next;
    await writeActivityStore(map);
    res.json({ activity: next });
  } catch (err) {
    console.error('Activity write error:', err);
    res.status(500).json({ error: 'Failed to save learning activity.' });
  }
});

app.get('/api/admin/activity', requireAdmin, async (_req, res) => {
  try {
    const [users, activityMap] = await Promise.all([readUsersStore(), readActivityStore()]);
    const learners = users.map((user) => {
      const act = normalizeUserActivity(activityMap[user.email]);
      return {
        email: user.email,
        name: user.name,
        role: user.role,
        favorites: act.favorites,
        seriesFavorites: act.seriesFavorites,
        progress: act.progress,
        updatedAt: activityMap[user.email]?.updatedAt || null
      };
    });
    res.setHeader('Cache-Control', 'no-store');
    res.json({ learners });
  } catch (err) {
    console.error('Admin activity read error:', err);
    res.status(500).json({ error: 'Failed to load learner activity.' });
  }
});

async function readServerCatalogue() {
  try {
    const raw = await fs.readFile(CATALOGUE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      categories: Array.isArray(parsed.categories) ? parsed.categories : [],
      disciplines: Array.isArray(parsed.disciplines) ? parsed.disciplines : [],
      videos: Array.isArray(parsed.videos) ? parsed.videos : [],
      cms: parsed.cms && typeof parsed.cms === 'object' ? parsed.cms : null,
      liveEdits: parsed.liveEdits && typeof parsed.liveEdits === 'object' ? parsed.liveEdits : null,
      updatedAt: parsed.updatedAt || null
    };
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      return { categories: [], disciplines: [], videos: [], cms: null, liveEdits: null, updatedAt: null };
    }
    throw err;
  }
}

async function writeServerCatalogue(payload) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const existing = await readServerCatalogue();
  const next = {
    categories: Array.isArray(payload.categories) ? payload.categories : existing.categories,
    disciplines: Array.isArray(payload.disciplines) ? payload.disciplines : existing.disciplines,
    videos: Array.isArray(payload.videos) ? payload.videos : existing.videos,
    cms: payload.cms !== undefined ? (payload.cms && typeof payload.cms === 'object' ? payload.cms : null) : existing.cms,
    liveEdits: payload.liveEdits !== undefined ? (payload.liveEdits && typeof payload.liveEdits === 'object' ? payload.liveEdits : null) : existing.liveEdits,
    updatedAt: new Date().toISOString()
  };
  const tmpFile = `${CATALOGUE_FILE}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(next, null, 2), 'utf8');
  await fs.rename(tmpFile, CATALOGUE_FILE);
  return next;
}

app.get('/api/catalogue', async (_req, res) => {
  try {
    const data = await readServerCatalogue();
    res.setHeader('Cache-Control', 'no-store');
    res.json(data);
  } catch (err) {
    console.error('Catalogue read error:', err);
    res.status(500).json({ error: 'Failed to load catalogue.' });
  }
});

app.put('/api/catalogue', requireAdmin, async (req, res) => {
  try {
    const saved = await writeServerCatalogue(req.body || {});
    res.json(saved);
  } catch (err) {
    console.error('Catalogue write error:', err);
    res.status(500).json({ error: 'Failed to save catalogue.' });
  }
});

app.put('/api/cms', requireAdmin, async (req, res) => {
  try {
    const existing = await readServerCatalogue();
    const saved = await writeServerCatalogue({
      ...existing,
      cms: req.body?.cms !== undefined ? req.body.cms : existing.cms,
      liveEdits: req.body?.liveEdits !== undefined ? req.body.liveEdits : existing.liveEdits
    });
    res.json({ cms: saved.cms, liveEdits: saved.liveEdits, updatedAt: saved.updatedAt });
  } catch (err) {
    console.error('CMS write error:', err);
    res.status(500).json({ error: 'Failed to save CMS edits.' });
  }
});

app.post('/api/ai/generate-trailer', requireAdmin, async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server.'
    });
  }

  const {
    title,
    category,
    speaker,
    minutes,
    durationSeconds,
    summary,
    outcomes,
    contentType,
    frames
  } = req.body || {};

  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) {
    return res.status(400).json({ error: 'Title is required to generate trailer highlights.' });
  }

  const totalSecs = Math.max(
    15,
    Math.min(
      36000,
      Math.round(Number(durationSeconds) || (Number(minutes) || 5) * 60)
    )
  );

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });

    const parts = [
      {
        text: [
          'You are an expert video editor creating trailer highlights for an executive learning and cinema streaming platform.',
          `Title: ${cleanTitle}`,
          `Category / Series: ${String(category || 'Masterclass').trim()}`,
          `Format: ${contentType === 'series_episode' ? 'Series Episode' : 'Movie / Standalone Masterclass'}`,
          `Speaker / Director: ${String(speaker || 'Executive Faculty').trim()}`,
          `Total Video Duration in Seconds: ${totalSecs}`,
          summary ? `Summary: ${String(summary).trim()}` : '',
          Array.isArray(outcomes) && outcomes.length ? `Key Topics/Outcomes: ${outcomes.join(', ')}` : '',
          '',
          'Create:',
          '1. trailerTagline: A punchy 4-8 word trailer hook line.',
          '2. highlightBadge: A crisp 2-3 word badge label (e.g. "AI Highlight Cut", "Key Moment").',
          '3. teaserSummary: A compelling 1-2 sentence trailer teaser.',
          `4. clips: Exactly 3 distinct highlight segments within 0 to ${totalSecs} seconds, ordered sequentially. Each clip must have name (2-4 words like "Opening Hook", "Core Breakthrough", "Climax Takeaway"), startSec (integer), endSec (integer > startSec, ideally 5-25s long), and note (short 1-sentence reason why this segment hooks viewers).`
        ]
          .filter(Boolean)
          .join('\n')
      }
    ];

    if (Array.isArray(frames)) {
      for (const frame of frames.slice(0, 4)) {
        if (typeof frame === 'string' && frame.startsWith('data:image/')) {
          const comma = frame.indexOf(',');
          if (comma > 0) {
            const header = frame.slice(5, comma);
            const mimeType = header.split(';')[0] || 'image/jpeg';
            const data = frame.slice(comma + 1);
            if (data) {
              parts.push({ inlineData: { mimeType, data } });
            }
          }
        }
      }
    }

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: parts,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            trailerTagline: { type: Type.STRING },
            highlightBadge: { type: Type.STRING },
            teaserSummary: { type: Type.STRING },
            clips: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  startSec: { type: Type.INTEGER },
                  endSec: { type: Type.INTEGER },
                  note: { type: Type.STRING }
                },
                required: ['name', 'startSec', 'endSec', 'note']
              }
            }
          },
          required: ['trailerTagline', 'highlightBadge', 'teaserSummary', 'clips']
        }
      }
    });

    const rawText = (response.text || '').trim();
    if (!rawText) {
      return res.status(502).json({ error: 'AI returned an empty trailer response.' });
    }

    const parsed = JSON.parse(rawText);
    const clips = Array.isArray(parsed.clips)
      ? parsed.clips.slice(0, 5).map((clip, idx) => {
          const rawStart = Math.max(0, Math.min(totalSecs - 3, Math.floor(Number(clip.startSec) || 0)));
          const fallbackEnd = Math.min(totalSecs, rawStart + Math.max(5, Math.min(20, Math.floor(totalSecs / 3))));
          const rawEnd = Math.max(rawStart + 2, Math.min(totalSecs, Math.floor(Number(clip.endSec) || fallbackEnd)));
          return {
            name: String(clip.name || `Highlight ${idx + 1}`).trim(),
            startSec: rawStart,
            endSec: rawEnd,
            note: String(clip.note || '').trim()
          };
        })
      : [];

    return res.json({
      trailerTagline: String(parsed.trailerTagline || '').trim(),
      highlightBadge: String(parsed.highlightBadge || '').trim(),
      teaserSummary: String(parsed.teaserSummary || '').trim(),
      clips,
      durationSeconds: totalSecs,
      generatedAt: new Date().toISOString()
    });
  } catch (err) {
    console.error('Gemini trailer generation error:', err);
    return res.status(500).json({
      error: err?.message || 'Failed to generate trailer highlights with Gemini.'
    });
  }
});

const VIDEO_UPLOAD_DIR = path.resolve(__dirname, 'assets', 'video', 'uploads');
const ALLOWED_VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov', '.m4v', '.ogg', '.mkv']);

async function ensureBrowserPlayableVideo(filePath, ext) {
  try {
    const { stdout } = await execFileAsync('ffprobe', [
      '-v', 'error',
      '-show_entries', 'stream=codec_name,codec_type',
      '-of', 'json',
      filePath
    ]);
    const info = JSON.parse(stdout || '{}');
    const streams = Array.isArray(info.streams) ? info.streams : [];
    const videoStream = streams.find((s) => s.codec_type === 'video');
    const audioStream = streams.find((s) => s.codec_type === 'audio');
    const vCodec = videoStream?.codec_name || '';
    const aCodec = audioStream?.codec_name || '';

    const isWebmOk = ext === '.webm' && (vCodec === 'vp8' || vCodec === 'vp9' || vCodec === 'av1');
    const isMp4Ok = ext === '.mp4' && vCodec === 'h264' && (!aCodec || aCodec === 'aac' || aCodec === 'mp3');

    if (isWebmOk || isMp4Ok) {
      return { finalPath: filePath, transcoded: false };
    }

    const dir = path.dirname(filePath);
    const baseNoExt = path.basename(filePath, ext);
    const outPath = path.resolve(dir, `${baseNoExt}.mp4`);
    const tmpOut = path.resolve(dir, `.transcode-${Date.now()}-${baseNoExt}.mp4`);

    await execFileAsync('ffmpeg', [
      '-y',
      '-i', filePath,
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-preset', 'veryfast',
      '-crf', '23',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-movflags', '+faststart',
      tmpOut
    ], { maxBuffer: 1024 * 1024 * 10 });

    if (filePath !== outPath) {
      await fs.unlink(filePath).catch(() => {});
    }
    await fs.rename(tmpOut, outPath);
    return { finalPath: outPath, transcoded: true };
  } catch (err) {
    console.warn('Video inspection/transcode skipped:', err?.message || err);
    return { finalPath: filePath, transcoded: false };
  }
}

app.post(
  '/api/upload-video',
  requireAdmin,
  express.raw({ type: () => true, limit: '20mb' }),
  async (req, res) => {
    try {
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        return res.status(400).json({ error: 'Empty video file received.' });
      }
      let rawHeaderName = String(req.headers['x-filename'] || 'video.mp4');
      try {
        rawHeaderName = decodeURIComponent(rawHeaderName);
      } catch {
        // Keep raw filename if not percent-encoded
      }
      const rawName = path.basename(rawHeaderName);
      const ext = path.extname(rawName).toLowerCase();
      if (!ALLOWED_VIDEO_EXTS.has(ext)) {
        return res.status(400).json({ error: 'Unsupported video format. Please upload MP4, WebM, MOV, M4V, OGG, or MKV.' });
      }
      const baseSlug = path
        .basename(rawName, ext)
        .replace(/[^a-zA-Z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48) || 'video';

      await fs.mkdir(VIDEO_UPLOAD_DIR, { recursive: true });

      const rawUploadId = String(req.headers['x-upload-id'] || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
      const totalChunks = Math.max(1, Math.min(500, Number(req.headers['x-total-chunks']) || 1));
      const chunkIndex = Math.max(0, Number(req.headers['x-chunk-index']) || 0);

      if (rawUploadId && totalChunks > 1) {
        if (chunkIndex >= totalChunks) {
          return res.status(400).json({ error: 'Invalid upload chunk index.' });
        }
        const tmpName = `.tmp-${rawUploadId}${ext}`;
        const tmpPath = path.resolve(VIDEO_UPLOAD_DIR, tmpName);
        if (!tmpPath.startsWith(VIDEO_UPLOAD_DIR + path.sep)) {
          return res.status(400).json({ error: 'Invalid temporary upload path.' });
        }
        if (chunkIndex === 0) {
          await fs.writeFile(tmpPath, req.body);
        } else {
          await fs.appendFile(tmpPath, req.body);
        }
        if (chunkIndex < totalChunks - 1) {
          return res.json({ ok: true, chunkIndex, totalChunks, received: req.body.length });
        }
        const uniqueName = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}-${baseSlug}${ext}`;
        const targetPath = path.resolve(VIDEO_UPLOAD_DIR, uniqueName);
        if (!targetPath.startsWith(VIDEO_UPLOAD_DIR + path.sep)) {
          return res.status(400).json({ error: 'Invalid upload path.' });
        }
        await fs.rename(tmpPath, targetPath);
        const { finalPath, transcoded } = await ensureBrowserPlayableVideo(targetPath, ext);
        const finalName = path.basename(finalPath);
        const stat = await fs.stat(finalPath);
        return res.json({
          url: `assets/video/uploads/${finalName}`,
          size: stat.size,
          transcoded
        });
      }

      const uniqueName = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}-${baseSlug}${ext}`;
      const targetPath = path.resolve(VIDEO_UPLOAD_DIR, uniqueName);
      if (!targetPath.startsWith(VIDEO_UPLOAD_DIR + path.sep)) {
        return res.status(400).json({ error: 'Invalid upload path.' });
      }
      await fs.writeFile(targetPath, req.body);
      const { finalPath, transcoded } = await ensureBrowserPlayableVideo(targetPath, ext);
      const finalName = path.basename(finalPath);
      const stat = await fs.stat(finalPath);
      return res.json({
        url: `assets/video/uploads/${finalName}`,
        size: stat.size,
        transcoded
      });
    } catch (err) {
      console.error('Video upload error:', err);
      return res.status(500).json({ error: err?.message || 'Failed to save video file.' });
    }
  }
);

const IMAGE_UPLOAD_DIR = path.resolve(__dirname, 'assets', 'images', 'uploads');
const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif']);

app.post(
  '/api/upload-thumbnail',
  requireAdmin,
  express.raw({ type: () => true, limit: '15mb' }),
  async (req, res) => {
    try {
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        return res.status(400).json({ error: 'Empty image file received.' });
      }
      let rawHeaderName = String(req.headers['x-filename'] || 'thumbnail.jpg');
      try {
        rawHeaderName = decodeURIComponent(rawHeaderName);
      } catch {
        // Keep raw filename if not percent-encoded
      }
      const rawName = path.basename(rawHeaderName);
      const ext = path.extname(rawName).toLowerCase();
      if (!ALLOWED_IMAGE_EXTS.has(ext)) {
        return res.status(400).json({ error: 'Unsupported image format. Please upload JPG, PNG, WebP, GIF, or AVIF.' });
      }
      const baseSlug = path
        .basename(rawName, ext)
        .replace(/[^a-zA-Z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48) || 'thumbnail';

      await fs.mkdir(IMAGE_UPLOAD_DIR, { recursive: true });

      const rawUploadId = String(req.headers['x-upload-id'] || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
      const totalChunks = Math.max(1, Math.min(100, Number(req.headers['x-total-chunks']) || 1));
      const chunkIndex = Math.max(0, Number(req.headers['x-chunk-index']) || 0);

      if (rawUploadId && totalChunks > 1) {
        if (chunkIndex >= totalChunks) {
          return res.status(400).json({ error: 'Invalid upload chunk index.' });
        }
        const tmpName = `.tmp-${rawUploadId}${ext}`;
        const tmpPath = path.resolve(IMAGE_UPLOAD_DIR, tmpName);
        if (!tmpPath.startsWith(IMAGE_UPLOAD_DIR + path.sep)) {
          return res.status(400).json({ error: 'Invalid temporary upload path.' });
        }
        if (chunkIndex === 0) {
          await fs.writeFile(tmpPath, req.body);
        } else {
          await fs.appendFile(tmpPath, req.body);
        }
        if (chunkIndex < totalChunks - 1) {
          return res.json({ ok: true, chunkIndex, totalChunks, received: req.body.length });
        }
        const uniqueName = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}-${baseSlug}${ext}`;
        const targetPath = path.resolve(IMAGE_UPLOAD_DIR, uniqueName);
        if (!targetPath.startsWith(IMAGE_UPLOAD_DIR + path.sep)) {
          return res.status(400).json({ error: 'Invalid upload path.' });
        }
        await fs.rename(tmpPath, targetPath);
        const stat = await fs.stat(targetPath);
        return res.json({
          url: `assets/images/uploads/${uniqueName}`,
          size: stat.size
        });
      }

      const uniqueName = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}-${baseSlug}${ext}`;
      const targetPath = path.resolve(IMAGE_UPLOAD_DIR, uniqueName);
      if (!targetPath.startsWith(IMAGE_UPLOAD_DIR + path.sep)) {
        return res.status(400).json({ error: 'Invalid upload path.' });
      }
      await fs.writeFile(targetPath, req.body);
      const stat = await fs.stat(targetPath);
      return res.json({
        url: `assets/images/uploads/${uniqueName}`,
        size: stat.size
      });
    } catch (err) {
      console.error('Thumbnail upload error:', err);
      return res.status(500).json({ error: err?.message || 'Failed to save thumbnail image.' });
    }
  }
);

const ASSETS_DIR = path.resolve(__dirname, 'assets');

function isBlockedHost(hostname) {
  const host = String(hostname || '').toLowerCase();
  if (!host || host === 'localhost' || host === '0.0.0.0' || host === '::1' || host.endsWith('.local')) {
    return true;
  }
  const ipv4Match = host.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (ipv4Match) {
    const [, a, b] = ipv4Match.map(Number);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  return false;
}

async function resolveThumbnailSource(rawInput) {
  await fs.mkdir(IMAGE_UPLOAD_DIR, { recursive: true });
  let tempSrcPath = '';
  let srcPath = '';

  if (rawInput.startsWith('data:image/')) {
    const comma = rawInput.indexOf(',');
    if (comma < 0) throw Object.assign(new Error('Invalid image data.'), { statusCode: 400 });
    const header = rawInput.slice(5, comma);
    const mime = header.split(';')[0] || 'image/jpeg';
    const ext = mime.includes('png') ? '.png' : mime.includes('webp') ? '.webp' : '.jpg';
    tempSrcPath = path.resolve(IMAGE_UPLOAD_DIR, `.fit-src-${Date.now()}-${crypto.randomBytes(3).toString('hex')}${ext}`);
    await fs.writeFile(tempSrcPath, Buffer.from(rawInput.slice(comma + 1), 'base64'));
    srcPath = tempSrcPath;
  } else if (/^https?:\/\//i.test(rawInput)) {
    let parsedUrl;
    try {
      parsedUrl = new URL(rawInput);
    } catch {
      throw Object.assign(new Error('Invalid Thumbnail URL.'), { statusCode: 400 });
    }
    if (isBlockedHost(parsedUrl.hostname)) {
      throw Object.assign(new Error('Private or local network image URLs are not allowed.'), { statusCode: 400 });
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    let imgResp;
    try {
      imgResp = await fetch(parsedUrl.toString(), { signal: controller.signal });
    } finally {
      clearTimeout(timeout);
    }
    if (!imgResp.ok) {
      throw Object.assign(new Error(`Could not fetch thumbnail image (HTTP ${imgResp.status}).`), { statusCode: 400 });
    }
    const buf = Buffer.from(await imgResp.arrayBuffer());
    if (!buf.length || buf.length > 15 * 1024 * 1024) {
      throw Object.assign(new Error('Image is empty or exceeds 15 MB limit.'), { statusCode: 400 });
    }
    const ct = String(imgResp.headers.get('content-type') || '').toLowerCase();
    const ext = ct.includes('png') ? '.png' : ct.includes('webp') ? '.webp' : ct.includes('gif') ? '.gif' : '.jpg';
    tempSrcPath = path.resolve(IMAGE_UPLOAD_DIR, `.fit-src-${Date.now()}-${crypto.randomBytes(3).toString('hex')}${ext}`);
    await fs.writeFile(tempSrcPath, buf);
    srcPath = tempSrcPath;
  } else {
    const cleaned = rawInput.replace(/^(\.\.?\/)+/, '').replace(/^\/+/, '');
    const localPath = path.resolve(__dirname, cleaned);
    if (!localPath.startsWith(ASSETS_DIR + path.sep)) {
      throw Object.assign(new Error('Invalid local thumbnail path.'), { statusCode: 400 });
    }
    await fs.access(localPath);
    srcPath = localPath;
  }

  const { stdout: probeOut } = await execFileAsync('ffprobe', [
    '-v', 'error',
    '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height',
    '-of', 'json',
    srcPath
  ]);
  const probeJson = JSON.parse(probeOut || '{}');
  const origW = Number(probeJson?.streams?.[0]?.width) || 0;
  const origH = Number(probeJson?.streams?.[0]?.height) || 0;
  if (!origW || !origH) {
    throw Object.assign(new Error('Could not read image dimensions.'), { statusCode: 400 });
  }

  return { srcPath, tempSrcPath, origW, origH };
}

async function renderFittedThumbnail(srcPath, strategy, fx = 0.5, fy = 0.35, suffix = 'fit', aspect = '16:9') {
  const isPortrait = aspect === '2:3';
  const targetW = isPortrait ? 800 : 1280;
  const targetH = isPortrait ? 1200 : 720;
  const halfW = Math.floor(targetW / 2);
  const halfH = Math.floor(targetH / 2);

  const outName = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}-${suffix}.jpg`;
  const outPath = path.resolve(IMAGE_UPLOAD_DIR, outName);

  const filterComplex = strategy === 'smart_crop'
    ? `scale=${targetW}:${targetH}:force_original_aspect_ratio=increase,crop=${targetW}:${targetH}:min(max(iw*${fx.toFixed(3)}-${halfW}\\,0)\\,iw-${targetW}):min(max(ih*${fy.toFixed(3)}-${halfH}\\,0)\\,ih-${targetH})`
    : `[0:v]scale=${targetW}:${targetH}:force_original_aspect_ratio=increase,crop=${targetW}:${targetH},gblur=sigma=28,eq=brightness=-0.22:saturation=0.85[bg];[0:v]format=rgba,scale=${targetW}:${targetH}:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2:format=auto`;

  await execFileAsync('ffmpeg', [
    '-y', '-i', srcPath,
    '-filter_complex', filterComplex,
    '-frames:v', '1',
    '-q:v', '2',
    outPath
  ]);

  const stat = await fs.stat(outPath);
  return {
    url: `assets/images/uploads/${outName}`,
    size: stat.size,
    width: targetW,
    height: targetH,
    aspect: isPortrait ? '2:3' : '16:9'
  };
}

app.post('/api/fit-thumbnail', requireAdmin, async (req, res) => {
  const rawInput = String(req.body?.imageUrl || '').trim();
  const aspect = req.body?.aspect === '2:3' ? '2:3' : '16:9';
  if (!rawInput) {
    return res.status(400).json({ error: 'Provide a Thumbnail URL or upload an image first.' });
  }

  let tempSrcPath = '';
  try {
    const resolved = await resolveThumbnailSource(rawInput);
    tempSrcPath = resolved.tempSrcPath;
    const suffix = aspect === '2:3' ? 'fit2x3' : 'fit16x9';
    const result = await renderFittedThumbnail(resolved.srcPath, 'contain_backdrop', 0.5, 0.5, suffix, aspect);
    return res.json({
      ...result,
      strategy: 'contain_backdrop',
      originalWidth: resolved.origW,
      originalHeight: resolved.origH
    });
  } catch (err) {
    console.error('Thumbnail fit error:', err);
    return res.status(err?.statusCode || 500).json({
      error: err?.message || 'Failed to fit thumbnail image.'
    });
  } finally {
    if (tempSrcPath) await fs.unlink(tempSrcPath).catch(() => {});
  }
});

app.post('/api/ai/fit-thumbnail', requireAdmin, async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const aspect = req.body?.aspect === '2:3' ? '2:3' : '16:9';
  if (!apiKey) {
    return res.status(503).json({
      error: `GEMINI_API_KEY is not configured on the server. Use "Fit ${aspect} (No Crop)" or configure GEMINI_API_KEY in Secrets.`
    });
  }

  const rawInput = String(req.body?.imageUrl || '').trim();
  if (!rawInput) {
    return res.status(400).json({ error: 'Provide a Thumbnail URL or upload an image first.' });
  }

  let tempSrcPath = '';
  let tempInspectPath = '';
  try {
    const resolved = await resolveThumbnailSource(rawInput);
    tempSrcPath = resolved.tempSrcPath;
    const { srcPath, origW, origH } = resolved;

    tempInspectPath = path.resolve(IMAGE_UPLOAD_DIR, `.fit-inspect-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.jpg`);
    await execFileAsync('ffmpeg', [
      '-y', '-i', srcPath,
      '-vf', "scale='min(768,iw)':-2",
      '-frames:v', '1',
      '-q:v', '4',
      tempInspectPath
    ]);
    const inspectBuf = await fs.readFile(tempInspectPath);

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });

    const targetDesc = aspect === '2:3' ? '2:3 portrait poster card (800x1200)' : '16:9 widescreen card (1280x720)';
    const ratio = origW / origH;
    const aiResp = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: [
        {
          inlineData: {
            mimeType: 'image/jpeg',
            data: inspectBuf.toString('base64')
          }
        },
        {
          text: [
            `Analyze this thumbnail image (${origW}x${origH}, aspect ratio ${ratio.toFixed(2)}) for a ${targetDesc}.`,
            'Choose the best framing strategy so nothing important is cut off and the image fits cleanly:',
            `- "contain_backdrop": Keep 100% of the original image completely uncropped and centered over a softly blurred darkened backdrop. ALWAYS choose this if the image aspect ratio differs from ${aspect}, contains text/titles/logos/slides, or has faces/subjects close to edges that would be sliced off.`,
            `- "smart_crop": Crop to ${aspect} centered on (focalX, focalY) ONLY if it is a clean photograph with generous margins where cropping leaves the entire subject/face untouched.`,
            'Return focalX (0-100 horizontal % of main subject center), focalY (0-100 vertical % of main subject center), and a short 1-sentence reason.'
          ].join('\n')
        }
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            strategy: { type: Type.STRING, enum: ['contain_backdrop', 'smart_crop'] },
            focalX: { type: Type.NUMBER },
            focalY: { type: Type.NUMBER },
            reason: { type: Type.STRING }
          },
          required: ['strategy', 'focalX', 'focalY', 'reason']
        }
      }
    });

    const parsed = JSON.parse((aiResp.text || '{}').trim());
    const strategy = parsed.strategy === 'smart_crop' ? 'smart_crop' : 'contain_backdrop';
    const fx = Math.max(0, Math.min(100, Number(parsed.focalX) || 50)) / 100;
    const fy = Math.max(0, Math.min(100, Number(parsed.focalY) || 35)) / 100;
    const reason = String(parsed.reason || `Framed to fit ${aspect} cleanly.`).trim();

    const suffix = aspect === '2:3' ? 'ai-fit2x3' : 'ai-fit';
    const result = await renderFittedThumbnail(srcPath, strategy, fx, fy, suffix, aspect);
    return res.json({
      ...result,
      strategy,
      focalX: Math.round(fx * 100),
      focalY: Math.round(fy * 100),
      reason,
      originalWidth: origW,
      originalHeight: origH
    });
  } catch (err) {
    console.error('AI thumbnail fit error:', err);
    return res.status(err?.statusCode || 500).json({
      error: err?.message || 'Failed to fit thumbnail with AI.'
    });
  } finally {
    if (tempSrcPath) await fs.unlink(tempSrcPath).catch(() => {});
    if (tempInspectPath) await fs.unlink(tempInspectPath).catch(() => {});
  }
});

app.use((req, res, next) => {
  const normalized = req.path.toLowerCase();
  if (
    normalized === '/server.js' ||
    normalized === '/package.json' ||
    normalized === '/package-lock.json' ||
    normalized.startsWith('/data/') ||
    normalized === '/data' ||
    normalized.startsWith('/scripts/') ||
    normalized === '/scripts' ||
    normalized.startsWith('/node_modules/') ||
    normalized.startsWith('/.')
  ) {
    return res.status(404).end();
  }
  next();
});

app.use(express.static(__dirname, {
  index: 'index.html',
  redirect: true,
}));

app.listen(PORT, HOST, () => {
  console.log(`Continuum Academy running at http://${HOST}:${PORT}`);
});

