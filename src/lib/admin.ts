/**
 * DEMO ONLY: the role is stored in the browser and can be set by anyone. It is not an
 * authorization boundary. Real admin data must be protected by an authenticated session and
 * server-side checks (see `ADMIN_API_TOKEN` in api/applications.ts).
 */
export type UserRole = 'admin' | 'editor' | 'viewer';

const ROLE_STORAGE_KEY = 'jufo-user-role';

function getStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function getStoredRole(): UserRole | null {
  try {
    const raw = getStorage()?.getItem(ROLE_STORAGE_KEY) ?? null;
    return raw === 'admin' || raw === 'editor' || raw === 'viewer' ? raw : null;
  } catch {
    return null;
  }
}

/** Returns false when the role could not be persisted. */
export function setStoredRole(role: UserRole): boolean {
  try {
    const storage = getStorage();
    if (!storage) return false;
    storage.setItem(ROLE_STORAGE_KEY, role);
    return true;
  } catch {
    return false;
  }
}

/** Returns false when the stored role could not be removed. */
export function clearStoredRole(): boolean {
  try {
    getStorage()?.removeItem(ROLE_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function hasAdminAccess(role: UserRole | null) {
  return role === 'admin';
}
