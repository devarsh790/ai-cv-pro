const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const XLSX = require('xlsx');

const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'ats-cv-pro-data')
  : path.join(__dirname, '..', 'data');

const DB_PATH = path.join(DATA_DIR, 'database.xlsx');

const USERS_SHEET = 'Users';
const ANALYSES_SHEET = 'ResumeAnalyses';

const USERS_HEADERS = ['id', 'full_name', 'email', 'phone', 'password_hash', 'created_at', 'last_login_at'];
const ANALYSES_HEADERS = ['record_id', 'user_email', 'candidate_name', 'target_role', 'ats_score', 'best_matched_role', 'created_at'];

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function createEmptyWorkbook() {
  const wb = XLSX.utils.book_new();
  const usersWs = XLSX.utils.aoa_to_sheet([USERS_HEADERS]);
  const analysesWs = XLSX.utils.aoa_to_sheet([ANALYSES_HEADERS]);
  usersWs['!cols'] = [{ wch: 16 }, { wch: 24 }, { wch: 28 }, { wch: 18 }, { wch: 36 }, { wch: 24 }, { wch: 24 }];
  analysesWs['!cols'] = [{ wch: 16 }, { wch: 28 }, { wch: 24 }, { wch: 26 }, { wch: 12 }, { wch: 26 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, usersWs, USERS_SHEET);
  XLSX.utils.book_append_sheet(wb, analysesWs, ANALYSES_SHEET);
  return wb;
}

// Optional GitHub persistent storage for Vercel (stores actual database.xlsx in a private repo)
function getGitHubConfig() {
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPO; // e.g. "devarshsoni/cv-database"
  if (!token || !repo) return null;
  return {
    token: token.trim(),
    repo: repo.trim(),
    branch: (process.env.GITHUB_BRANCH || 'main').trim(),
    filePath: (process.env.GITHUB_DB_PATH || 'data/database.xlsx').trim()
  };
}

let cachedRemoteSha = null;

async function fetchWorkbookFromGitHub(cfg) {
  const url = `https://api.github.com/repos/${cfg.repo}/contents/${cfg.filePath}?ref=${encodeURIComponent(cfg.branch)}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ats-resume-studio'
    }
  });
  if (res.status === 404) {
    cachedRemoteSha = null;
    return null;
  }
  if (!res.ok) {
    throw new Error(`GitHub read failed (${res.status})`);
  }
  const json = await res.json();
  cachedRemoteSha = json.sha || null;
  if (!json.content) return null;
  const buf = Buffer.from(json.content, 'base64');
  return XLSX.read(buf, { type: 'buffer' });
}

async function saveWorkbookToGitHub(cfg, wb) {
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  const url = `https://api.github.com/repos/${cfg.repo}/contents/${cfg.filePath}`;

  // Ensure latest SHA before writing to avoid 409 conflicts
  if (!cachedRemoteSha) {
    await fetchWorkbookFromGitHub(cfg).catch(() => null);
  }

  const body = {
    message: `Update Excel database (${new Date().toISOString()})`,
    content: buf.toString('base64'),
    branch: cfg.branch
  };
  if (cachedRemoteSha) body.sha = cachedRemoteSha;

  let res = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'ats-resume-studio'
    },
    body: JSON.stringify(body)
  });

  if (res.status === 409) {
    // Refresh SHA once and retry
    await fetchWorkbookFromGitHub(cfg).catch(() => null);
    if (cachedRemoteSha) body.sha = cachedRemoteSha;
    res = await fetch(url, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
        'User-Agent': 'ats-resume-studio'
      },
      body: JSON.stringify(body)
    });
  }

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GitHub save failed (${res.status}): ${errText}`);
  }
  const data = await res.json();
  if (data?.content?.sha) cachedRemoteSha = data.content.sha;
}

async function loadWorkbook() {
  const gh = getGitHubConfig();
  if (gh) {
    try {
      const remoteWb = await fetchWorkbookFromGitHub(gh);
      if (remoteWb) return remoteWb;
      const fresh = createEmptyWorkbook();
      await saveWorkbookToGitHub(gh, fresh);
      return fresh;
    } catch (err) {
      console.warn('GitHub Excel sync fallback to local disk:', err.message);
    }
  }

  ensureDataDir();
  if (!fs.existsSync(DB_PATH)) {
    const wb = createEmptyWorkbook();
    XLSX.writeFile(wb, DB_PATH);
    return wb;
  }
  return XLSX.readFile(DB_PATH);
}

async function saveWorkbook(wb) {
  ensureDataDir();
  XLSX.writeFile(wb, DB_PATH);

  const gh = getGitHubConfig();
  if (gh) {
    await saveWorkbookToGitHub(gh, wb);
  }
}

function getSheetRows(wb, sheetName) {
  const ws = wb.Sheets[sheetName];
  if (!ws) return [];
  return XLSX.utils.sheet_to_json(ws, { defval: '' });
}

function writeSheetRows(wb, sheetName, headers, rows) {
  const ws = XLSX.utils.json_to_sheet(rows, { header: headers });
  if (sheetName === USERS_SHEET) {
    ws['!cols'] = [{ wch: 16 }, { wch: 24 }, { wch: 28 }, { wch: 18 }, { wch: 36 }, { wch: 24 }, { wch: 24 }];
  } else {
    ws['!cols'] = [{ wch: 16 }, { wch: 28 }, { wch: 24 }, { wch: 26 }, { wch: 12 }, { wch: 26 }, { wch: 24 }];
  }
  wb.Sheets[sheetName] = ws;
  if (!wb.SheetNames.includes(sheetName)) {
    wb.SheetNames.push(sheetName);
  }
}

function getStorageMode() {
  if (getGitHubConfig()) return 'github-excel';
  if (process.env.VERCEL) return 'vercel-tmp-excel';
  return 'local-disk-excel';
}

async function initDatabase() {
  await loadWorkbook();
  return DB_PATH;
}

function normalizePhone(phone) {
  return String(phone || '').replace(/[^\d+]/g, '');
}

async function findUserByEmail(email) {
  const wb = await loadWorkbook();
  const rows = getSheetRows(wb, USERS_SHEET);
  const target = String(email || '').trim().toLowerCase();
  return rows.find(r => String(r.email || '').trim().toLowerCase() === target) || null;
}

async function findUserByPhone(phone) {
  const wb = await loadWorkbook();
  const rows = getSheetRows(wb, USERS_SHEET);
  const target = normalizePhone(phone);
  if (!target) return null;
  return rows.find(r => normalizePhone(r.phone) === target) || null;
}

async function findUserByIdentifier(identifier) {
  const trimmed = String(identifier || '').trim();
  if (!trimmed) return null;
  const wb = await loadWorkbook();
  const rows = getSheetRows(wb, USERS_SHEET);
  if (trimmed.includes('@')) {
    const target = trimmed.toLowerCase();
    return rows.find(r => String(r.email || '').trim().toLowerCase() === target) || null;
  }
  const phoneTarget = normalizePhone(trimmed);
  return (
    (phoneTarget && rows.find(r => normalizePhone(r.phone) === phoneTarget)) ||
    rows.find(r => String(r.email || '').trim().toLowerCase() === trimmed.toLowerCase()) ||
    null
  );
}

async function createUser({ fullName, email, phone, passwordHash }) {
  const wb = await loadWorkbook();
  const rows = getSheetRows(wb, USERS_SHEET);
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPhone = String(phone || '').trim();

  if (rows.some(r => String(r.email || '').trim().toLowerCase() === cleanEmail)) {
    throw new Error('An account with this email already exists.');
  }
  if (cleanPhone && rows.some(r => normalizePhone(r.phone) && normalizePhone(r.phone) === normalizePhone(cleanPhone))) {
    throw new Error('An account with this phone number already exists.');
  }

  const now = new Date().toISOString();
  const user = {
    id: 'USR-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
    full_name: String(fullName || '').trim(),
    email: cleanEmail,
    phone: cleanPhone,
    password_hash: passwordHash,
    created_at: now,
    last_login_at: now
  };

  rows.push(user);
  writeSheetRows(wb, USERS_SHEET, USERS_HEADERS, rows);
  await saveWorkbook(wb);
  return user;
}

async function updateLastLogin(email) {
  const wb = await loadWorkbook();
  const rows = getSheetRows(wb, USERS_SHEET);
  const target = String(email || '').trim().toLowerCase();
  let updated = false;
  for (const row of rows) {
    if (String(row.email || '').trim().toLowerCase() === target) {
      row.last_login_at = new Date().toISOString();
      updated = true;
      break;
    }
  }
  if (updated) {
    writeSheetRows(wb, USERS_SHEET, USERS_HEADERS, rows);
    await saveWorkbook(wb);
  }
}

async function logResumeAnalysis({ userEmail, candidateName, targetRole, atsScore, bestMatchedRole }) {
  const wb = await loadWorkbook();
  const rows = getSheetRows(wb, ANALYSES_SHEET);
  rows.push({
    record_id: 'ATS-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
    user_email: String(userEmail || '').trim().toLowerCase(),
    candidate_name: String(candidateName || '').trim(),
    target_role: String(targetRole || '').trim(),
    ats_score: Number(atsScore) || 0,
    best_matched_role: String(bestMatchedRole || '').trim(),
    created_at: new Date().toISOString()
  });
  writeSheetRows(wb, ANALYSES_SHEET, ANALYSES_HEADERS, rows);
  await saveWorkbook(wb);
}

async function getSafeDatabaseSummary() {
  const wb = await loadWorkbook();
  const users = getSheetRows(wb, USERS_SHEET).map(u => ({
    id: u.id,
    full_name: u.full_name,
    email: u.email,
    phone: u.phone,
    created_at: u.created_at,
    last_login_at: u.last_login_at
  }));
  const analyses = getSheetRows(wb, ANALYSES_SHEET);
  return {
    storageMode: getStorageMode(),
    dbPath: DB_PATH,
    totalUsers: users.length,
    totalAnalyses: analyses.length,
    users,
    analyses
  };
}

async function buildSafeExportBuffer() {
  const { users, analyses } = await getSafeDatabaseSummary();

  const exportWb = XLSX.utils.book_new();
  const safeUsersHeaders = ['id', 'full_name', 'email', 'phone', 'created_at', 'last_login_at'];
  const usersWs = XLSX.utils.json_to_sheet(users, { header: safeUsersHeaders });
  usersWs['!cols'] = [{ wch: 16 }, { wch: 24 }, { wch: 28 }, { wch: 18 }, { wch: 24 }, { wch: 24 }];

  const analysesWs = XLSX.utils.json_to_sheet(analyses, { header: ANALYSES_HEADERS });
  analysesWs['!cols'] = [{ wch: 16 }, { wch: 28 }, { wch: 24 }, { wch: 26 }, { wch: 12 }, { wch: 26 }, { wch: 24 }];

  XLSX.utils.book_append_sheet(exportWb, usersWs, USERS_SHEET);
  XLSX.utils.book_append_sheet(exportWb, analysesWs, ANALYSES_SHEET);
  return XLSX.write(exportWb, { type: 'buffer', bookType: 'xlsx' });
}

module.exports = {
  DB_PATH,
  initDatabase,
  getStorageMode,
  findUserByEmail,
  findUserByPhone,
  findUserByIdentifier,
  createUser,
  updateLastLogin,
  logResumeAnalysis,
  getSafeDatabaseSummary,
  buildSafeExportBuffer
};
