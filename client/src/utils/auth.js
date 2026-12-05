// Login state lives in localStorage as the JWT returned by /api/user/login.

const TOKEN_KEY = 'token';

const decodePayload = (token) => {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
};

// Returns the stored token, or '' if there is none or it has expired.
// An expired or malformed token is removed so the app treats the user as
// logged out instead of failing later with 401s.
export const getToken = () => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return '';

  const payload = decodePayload(token);
  const expired = !payload || (payload.exp && payload.exp * 1000 <= Date.now());
  if (expired) {
    localStorage.removeItem(TOKEN_KEY);
    return '';
  }
  return token;
};

export const isLoggedIn = () => Boolean(getToken());

export const saveToken = (token) => localStorage.setItem(TOKEN_KEY, token);

export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// Roles from the stored token, for showing or hiding pages and buttons only.
// The server checks roles against the database on every request, so this
// can never grant access; a newly granted role shows after logging in again.
export const getCurrentUser = () => {
  const token = getToken();
  const payload = token ? decodePayload(token) : null;
  if (!payload) return null;
  return {
    id: payload.userId || payload._id || payload.id,
    email: payload.email,
    isAdmin: payload.isAdmin === true,
    isOwner: payload.isOwner === true,
  };
};

// 'admin' or 'owner'
export const hasRole = (...roles) => {
  const user = getCurrentUser();
  if (!user) return false;
  return (roles.includes('admin') && user.isAdmin) || (roles.includes('owner') && user.isOwner);
};
