const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const SESSION_COOKIE_NAME = 'ats_session';
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getAuthSecret() {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16) {
    return process.env.AUTH_SECRET;
  }
  const secretDir = process.env.VERCEL
    ? path.join('/tmp', 'ats-cv-pro-data')
    : path.join(__dirname, '..', 'data');
  const secretPath = path.join(secretDir, '.auth_secret');
  try {
    if (fs.existsSync(secretPath)) {
      return fs.readFileSync(secretPath, 'utf-8').trim();
    }
    if (!fs.existsSync(secretDir)) {
      fs.mkdirSync(secretDir, { recursive: true });
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretPath, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto.createHash('sha256').update(__dirname).digest('hex');
  }
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(String(password), salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function signSessionToken(payload) {
  const secret = getAuthSecret();
  const data = {
    id: payload.id,
    name: payload.full_name,
    email: payload.email,
    phone: payload.phone,
    exp: Date.now() + SESSION_MAX_AGE_MS
  };
  const encoded = Buffer.from(JSON.stringify(data), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const secret = getAuthSecret();
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8'));
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const cookies = {};
  header.split(';').forEach(part => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      try {
        cookies[k] = decodeURIComponent(v);
      } catch {
        cookies[k] = v;
      }
    }
  });
  return cookies;
}

function getAuthenticatedUser(req) {
  const cookies = parseCookies(req);
  const token = cookies[SESSION_COOKIE_NAME];
  return verifySessionToken(token);
}

function setSessionCookie(res, user) {
  const token = signSessionToken(user);
  const maxAgeSec = Math.floor(SESSION_MAX_AGE_MS / 1000);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/',
    `Max-Age=${maxAgeSec}`,
    'SameSite=Lax'
  ];
  if (process.env.NODE_ENV === 'production' && process.env.HTTPS === 'true') {
    parts.push('Secure');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${SESSION_COOKIE_NAME}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax`);
}

function requireAuth(req, res, next) {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  req.user = user;
  next();
}

function getAdminKey() {
  if (process.env.ADMIN_KEY && process.env.ADMIN_KEY.trim().length >= 8) {
    return process.env.ADMIN_KEY.trim();
  }
  if (process.env.VERCEL) {
    return '';
  }
  const keyDir = path.join(__dirname, '..', 'data');
  const keyPath = path.join(keyDir, '.admin_key');
  try {
    if (fs.existsSync(keyPath)) {
      return fs.readFileSync(keyPath, 'utf-8').trim();
    }
    if (!fs.existsSync(keyDir)) {
      fs.mkdirSync(keyDir, { recursive: true });
    }
    const generated = crypto.randomBytes(16).toString('hex');
    fs.writeFileSync(keyPath, generated, { mode: 0o600 });
    return generated;
  } catch {
    return '';
  }
}

function isAdminAuthorized(req) {
  const expectedKey = getAdminKey();
  const providedKey = String(req.headers['x-admin-key'] || req.query.key || '').trim();
  if (expectedKey && providedKey) {
    const a = Buffer.from(providedKey, 'utf-8');
    const b = Buffer.from(expectedKey, 'utf-8');
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true;
    }
  }

  const adminEmail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  if (adminEmail) {
    const user = getAuthenticatedUser(req);
    if (user && String(user.email || '').trim().toLowerCase() === adminEmail) {
      return true;
    }
  }
  return false;
}

function requireAdmin(req, res, next) {
  if (!isAdminAuthorized(req)) {
    return res.status(403).json({ error: 'Owner access required.' });
  }
  next();
}

module.exports = {
  SESSION_COOKIE_NAME,
  hashPassword,
  verifyPassword,
  getAuthenticatedUser,
  setSessionCookie,
  clearSessionCookie,
  requireAuth,
  getAdminKey,
  requireAdmin
};
