/**
 * Continuum Academy - shared page chrome.
 *
 * One module for everything that appears in every top bar:
 *   initPageChrome()       - session gate + fills in the account details
 *   paintSession()         - paints name/email/initial/role placeholders
 *
 * The session lives in the local mock store (store.js) written by the sign-in
 * screens. This is a frontend demo guard, not a replacement for server-side
 * authorization.
 */

import {
  getSession,
  signOut,
  siteUrl
} from './store.js?v=3';

/* ------------------------------ page chrome ------------------------------ */

/**
 * Call once per page, after DOMContentLoaded, and await the result.
 * Enforces `data-requires-auth` / `data-requires-admin` on <html> against the
 * local demo session, then fills every [data-session-*] placeholder and wires
 * [data-logout].
 * @returns {Promise<object|null>} the session when the page may render
 */
export async function initPageChrome() {
  const root = document.documentElement;
  const requiresAuth = root.hasAttribute('data-requires-auth') || root.hasAttribute('data-requires-admin');
  const adminOnly = root.hasAttribute('data-requires-admin');

  root.dataset.accessState = 'checking';
  const session = await resolveServerSession();

  if (requiresAuth) {
    if (!session) {
      root.dataset.accessState = 'blocked';
      redirectToLogin();
      return null;
    }
    if (adminOnly && session.role !== 'admin') {
      root.dataset.accessState = 'blocked';
      window.location.replace(siteUrl('home/'));
      return null;
    }
  }

  root.dataset.accessState = 'ready';
  paintSession(session);
  wireLogoutButtons();
  return session;
}

/**
 * Resolve the signed-in session. This is a local-only frontend demo - there is
 * no server to verify tokens against, so it returns the stored session.
 */
async function resolveServerSession() {
  return getSession(); // Local only - no server sync
}

function redirectToLogin() {
  const next = encodeURIComponent(window.location.pathname + window.location.search);
  window.location.replace(siteUrl(`login/?redirect=${next}`));
}

/** Paint the signed-in name / email / initial / role into the page. */
export function paintSession(session = getSession()) {
  const name = session?.name || 'Guest';
  const email = session?.email || '';
  const initial = (name.trim().charAt(0) || '?').toUpperCase();
  const admin = session?.role === 'admin';

  document.querySelectorAll('[data-session-name], [data-user-name]').forEach((el) => {
    el.textContent = name;
  });
  document.querySelectorAll('[data-session-email]').forEach((el) => {
    el.textContent = email;
  });
  document.querySelectorAll('[data-session-initial]').forEach((el) => {
    el.textContent = initial;
  });
  document.querySelectorAll('[data-session-role]').forEach((el) => {
    el.textContent = admin ? 'Admin' : 'Member';
  });
  document.querySelectorAll('[data-demo-chip]').forEach((chip) => {
    chip.textContent = admin ? 'Admin' : 'Member';
  });

  document.querySelectorAll('.admin-only-link').forEach((el) => {
    el.hidden = !admin;
  });

  document.querySelectorAll('[data-admin-only]').forEach((el) => {
    el.hidden = !admin;
  });
}

function wireLogoutButtons() {
  document
    .querySelectorAll('[data-logout], [data-action="logout"], #logoutBtn, .btn-logout')
    .forEach((btn) => {
      if (btn.dataset.logoutWired === 'true') return;
      btn.dataset.logoutWired = 'true';
      btn.addEventListener('click', async (event) => {
        event.preventDefault();
        if (btn.dataset.busy === 'true') return;
        // Lock the control so a double-tap cannot fire two sign-out round-trips.
        btn.dataset.busy = 'true';
        btn.disabled = true;
        await signOut();
      });
    });
}
