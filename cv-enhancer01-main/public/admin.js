let currentAdminKey = '';

const lockPanel = document.getElementById('admin-lock-panel');
const dataPanel = document.getElementById('admin-data-panel');
const errEl = document.getElementById('admin-error');
const unlockForm = document.getElementById('admin-unlock-form');
const keyInput = document.getElementById('admin-key-input');

function escapeCell(val) {
  const div = document.createElement('div');
  div.textContent = val ?? '';
  return div.innerHTML;
}

async function loadAdminSummary(key) {
  const headers = key ? { 'x-admin-key': key } : {};
  const res = await fetch('/api/database/summary', { headers, credentials: 'same-origin' });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Access denied.');
  }

  currentAdminKey = key || '';
  lockPanel.classList.add('hidden');
  dataPanel.classList.remove('hidden');

  document.getElementById('admin-storage-info').textContent = `Storage mode: ${data.storageMode} | File: ${data.dbPath}`;
  document.getElementById('admin-users-count').textContent = `Users: ${data.totalUsers}`;
  document.getElementById('admin-analyses-count').textContent = `Analyses: ${data.totalAnalyses}`;

  const usersBody = document.querySelector('#admin-users-table tbody');
  usersBody.innerHTML = (data.users || []).map(u => `
    <tr style="border-bottom:1px solid var(--border);">
      <td style="padding:8px;">${escapeCell(u.id)}</td>
      <td style="padding:8px;">${escapeCell(u.full_name)}</td>
      <td style="padding:8px;">${escapeCell(u.email)}</td>
      <td style="padding:8px;">${escapeCell(u.phone)}</td>
      <td style="padding:8px;">${escapeCell(u.created_at)}</td>
      <td style="padding:8px;">${escapeCell(u.last_login_at)}</td>
    </tr>
  `).join('') || '<tr><td colspan="6" style="padding:10px;color:#64748b;">No registered users yet.</td></tr>';

  const analysesBody = document.querySelector('#admin-analyses-table tbody');
  analysesBody.innerHTML = (data.analyses || []).map(a => `
    <tr style="border-bottom:1px solid var(--border);">
      <td style="padding:8px;">${escapeCell(a.record_id)}</td>
      <td style="padding:8px;">${escapeCell(a.user_email)}</td>
      <td style="padding:8px;">${escapeCell(a.candidate_name)}</td>
      <td style="padding:8px;">${escapeCell(a.target_role)}</td>
      <td style="padding:8px;">${escapeCell(a.ats_score)}</td>
      <td style="padding:8px;">${escapeCell(a.created_at)}</td>
    </tr>
  `).join('') || '<tr><td colspan="6" style="padding:10px;color:#64748b;">No resume analyses recorded yet.</td></tr>';
}

if (unlockForm) {
  unlockForm.addEventListener('submit', async e => {
    e.preventDefault();
    errEl.textContent = '';
    const key = keyInput.value.trim();
    try {
      await loadAdminSummary(key);
    } catch (err) {
      errEl.textContent = err.message;
    }
  });
}

const refreshBtn = document.getElementById('admin-refresh-btn');
if (refreshBtn) {
  refreshBtn.addEventListener('click', () => loadAdminSummary(currentAdminKey).catch(e => alert(e.message)));
}

const downloadBtn = document.getElementById('admin-download-btn');
if (downloadBtn) {
  downloadBtn.addEventListener('click', async () => {
    try {
      const headers = currentAdminKey ? { 'x-admin-key': currentAdminKey } : {};
      const res = await fetch('/api/database/download', { headers, credentials: 'same-origin' });
      if (!res.ok) throw new Error('Download failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ats_database.xlsx';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message);
    }
  });
}

// Auto-unlock if owner is logged in via ADMIN_EMAIL
loadAdminSummary('').catch(() => {});
