// public/js/admin.js
// Drives the admin dashboard: login, navigation, and create/update/delete
// for every content type, including large photo/video/PDF uploads with
// progress bars (streamed to disk on the server, not memory-buffered).

const API = '';
let TOKEN = localStorage.getItem('gopi_admin_token') || null;

/* ---------------------------------------------------------------
   Auth
--------------------------------------------------------------- */
const loginScreen = document.getElementById('loginScreen');
const adminShell = document.getElementById('adminShell');

async function checkSession() {
  if (!TOKEN) return showLogin();
  try {
    const res = await fetch(`${API}/api/auth/me`, { headers: authHeaders() });
    if (!res.ok) throw new Error();
    const data = await res.json();
    showDashboard(data.user);
  } catch {
    showLogin();
  }
}

function showLogin() {
  TOKEN = null;
  localStorage.removeItem('gopi_admin_token');
  loginScreen.style.display = 'flex';
  adminShell.style.display = 'none';
}

function showDashboard(user) {
  loginScreen.style.display = 'none';
  adminShell.style.display = 'flex';
  document.getElementById('loggedInAs').textContent = user ? `Signed in as ${user.name || user.username}` : '';
  loadEverything();
}

function authHeaders(extra = {}) {
  return { Authorization: `Bearer ${TOKEN}`, ...extra };
}

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const note = document.getElementById('loginNote');
  note.textContent = '';
  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value;

  try {
    const res = await fetch(`${API}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed.');
    TOKEN = data.token;
    localStorage.setItem('gopi_admin_token', TOKEN);
    showDashboard(data.user);
  } catch (err) {
    note.textContent = err.message;
  }
});

document.getElementById('logoutBtn').addEventListener('click', showLogin);

/* ---------------------------------------------------------------
   Sidebar navigation
--------------------------------------------------------------- */
document.getElementById('sideNav').addEventListener('click', (e) => {
  if (e.target.tagName !== 'BUTTON') return;
  document.querySelectorAll('#sideNav button').forEach(b => b.classList.remove('active'));
  e.target.classList.add('active');
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.getElementById(`panel-${e.target.dataset.panel}`).classList.add('active');
});

/* ---------------------------------------------------------------
   Generic helpers
--------------------------------------------------------------- */
function escapeHTML(str) {
  if (!str) return '';
  return String(str).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
}
async function apiGet(url) {
  const res = await fetch(`${API}${url}`, { headers: authHeaders() });
  if (!res.ok) throw new Error((await res.json()).error || 'Request failed.');
  return res.json();
}
async function apiSend(url, method, body) {
  const res = await fetch(`${API}${url}`, {
    method, headers: authHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed.');
  return data;
}
async function apiDelete(url) {
  const res = await fetch(`${API}${url}`, { method: 'DELETE', headers: authHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed.');
  return data;
}

// XHR-based upload so we can show real progress bars for large files.
function uploadWithProgress(url, formData, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API}${url}`);
    xhr.setRequestHeader('Authorization', `Bearer ${TOKEN}`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) resolve(data);
        else reject(new Error(data.error || `Upload failed (${xhr.status})`));
      } catch {
        reject(new Error('Upload failed — unexpected server response.'));
      }
    };
    xhr.onerror = () => reject(new Error('Upload failed — network error.'));
    xhr.send(formData);
  });
}

function setNote(el, message, type) {
  el.textContent = message;
  el.style.color = type === 'error' ? 'var(--danger)' : 'var(--success)';
  setTimeout(() => { el.textContent = ''; }, 4000);
}

/* ---------------------------------------------------------------
   Load everything on dashboard entry
--------------------------------------------------------------- */
let replyFromEmail = '';

async function loadEverything() {
  loadSummary();
  loadProfileForm();
  loadPublicationsAdmin();
  loadAwardsAdmin();
  loadAchievementsAdmin();
  loadEventsAdmin();
  loadReplyFromEmail();
  loadMessagesAdmin();
}

// Reads the fixed reply address from .env (REPLY_FROM_EMAIL) — nothing to edit or save here.
async function loadReplyFromEmail() {
  try {
    const data = await apiGet('/api/settings');
    replyFromEmail = data.reply_from_email || '';
  } catch (err) { console.error(err); }
}

/* ---------------------------------------------------------------
   OVERVIEW
--------------------------------------------------------------- */
async function loadSummary() {
  const summaryEl = document.getElementById('summaryList');
  const unreadEl = document.getElementById('unreadPreview');
  try {
    const [pubs, awards, achievements, events, messages] = await Promise.all([
      apiGet('/api/publications'), apiGet('/api/awards'), apiGet('/api/achievements'),
      apiGet('/api/events'), apiGet('/api/contact/messages')
    ]);
    summaryEl.innerHTML = `
      <div class="item-row"><span>Publications</span><strong>${pubs.length}</strong></div>
      <div class="item-row"><span>Awards</span><strong>${awards.length}</strong></div>
      <div class="item-row"><span>Achievements</span><strong>${achievements.length}</strong></div>
      <div class="item-row"><span>Events</span><strong>${events.length}</strong></div>
      <div class="item-row"><span>Media items</span><strong>${events.reduce((sum, e) => sum + (e.media ? e.media.length : 0), 0)}</strong></div>
    `;
    const unread = messages.filter(m => !m.is_read);
    unreadEl.innerHTML = unread.length
      ? unread.slice(0, 5).map(m => `<div class="item-row"><span>${escapeHTML(m.name)} — ${escapeHTML(m.subject || 'No subject')}</span></div>`).join('')
      : '<div class="empty-state">No unread messages.</div>';
  } catch (err) {
    summaryEl.innerHTML = `<div class="empty-state">${escapeHTML(err.message)}</div>`;
  }
}

/* ---------------------------------------------------------------
   PROFILE (Home & About)
--------------------------------------------------------------- */
function repeatRow(container, value, placeholder) {
  const row = document.createElement('div');
  row.className = 'repeatable-row';
  row.innerHTML = `<input type="text" value="${escapeHTML(value || '')}" placeholder="${placeholder}"><button type="button" class="btn btn-outline btn-sm" data-remove>&times;</button>`;
  row.querySelector('[data-remove]').addEventListener('click', () => row.remove());
  container.appendChild(row);
}
function pairRow(container, a, b, placeholderA, placeholderB) {
  const row = document.createElement('div');
  row.className = 'repeatable-row';
  row.innerHTML = `
    <input type="text" class="pair-a" value="${escapeHTML(a || '')}" placeholder="${placeholderA}">
    <input type="text" class="pair-b" value="${escapeHTML(b || '')}" placeholder="${placeholderB}">
    <button type="button" class="btn btn-outline btn-sm" data-remove>&times;</button>`;
  row.querySelector('[data-remove]').addEventListener('click', () => row.remove());
  container.appendChild(row);
}

document.querySelectorAll('.add-row-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const type = btn.dataset.repeat;
    if (type === 'interests') repeatRow(document.getElementById('interestsRepeat'), '', 'e.g. Wetland Ecology');
    if (type === 'memberships') repeatRow(document.getElementById('membershipsRepeat'), '', 'e.g. IUCN Species Survival Commission');
    if (type === 'education') pairRow(document.getElementById('educationRepeat'), '', '', 'Degree', 'Institution');
    if (type === 'positions') pairRow(document.getElementById('positionsRepeat'), '', '', 'Title', 'Period (e.g. 2021 - present)');
    if (type === 'social') pairRow(document.getElementById('socialRepeat'), '', '', 'Platform (e.g. Instagram)', 'Profile URL or mailto:you@example.com');
    if (type === 'affiliations') pairRow(document.getElementById('affiliationsRepeat'), '', '', 'Label (e.g. Wildlife Institute of India)', 'URL');
  });
});

async function loadProfileForm() {
  try {
    const p = await apiGet('/api/profile') || {};
    const form = document.getElementById('profileForm');
    form.full_name.value = p.full_name || '';
    form.designation.value = p.designation || '';
    form.institute.value = p.institute || '';
    form.address.value = p.address || '';
    form.email.value = p.email || '';
    form.phone.value = p.phone || '';
    form.hero_tagline.value = p.hero_tagline || '';
    form.bio.value = p.bio || '';

    const interestsEl = document.getElementById('interestsRepeat'); interestsEl.innerHTML = '';
    (p.research_interests || []).forEach(i => repeatRow(interestsEl, i, 'Research interest'));

    const eduEl = document.getElementById('educationRepeat'); eduEl.innerHTML = '';
    (p.education || []).forEach(e => pairRow(eduEl, e.degree, e.institution, 'Degree', 'Institution'));

    const posEl = document.getElementById('positionsRepeat'); posEl.innerHTML = '';
    (p.positions || []).forEach(pos => pairRow(posEl, pos.title, pos.period, 'Title', 'Period'));

    const memEl = document.getElementById('membershipsRepeat'); memEl.innerHTML = '';
    (p.memberships || []).forEach(m => repeatRow(memEl, m, 'Membership'));

    const socialEl = document.getElementById('socialRepeat'); socialEl.innerHTML = '';
    (p.social_links || []).forEach(s => pairRow(socialEl, s.platform, s.url, 'Platform', 'Profile URL'));

    const affEl = document.getElementById('affiliationsRepeat'); affEl.innerHTML = '';
    (p.affiliations || []).forEach(a => pairRow(affEl, a.label, a.url, 'Label', 'URL'));
  } catch (err) {
    console.error(err);
  }
}

document.getElementById('profileForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const note = document.getElementById('profileSaveNote');

  const research_interests = [...document.querySelectorAll('#interestsRepeat input')].map(i => i.value.trim()).filter(Boolean);
  const memberships = [...document.querySelectorAll('#membershipsRepeat input')].map(i => i.value.trim()).filter(Boolean);
  const education = [...document.querySelectorAll('#educationRepeat .repeatable-row')].map(row => ({
    degree: row.querySelector('.pair-a').value.trim(), institution: row.querySelector('.pair-b').value.trim()
  })).filter(x => x.degree || x.institution);
  const positions = [...document.querySelectorAll('#positionsRepeat .repeatable-row')].map(row => ({
    title: row.querySelector('.pair-a').value.trim(), period: row.querySelector('.pair-b').value.trim()
  })).filter(x => x.title || x.period);
  const social_links = [...document.querySelectorAll('#socialRepeat .repeatable-row')].map(row => ({
    platform: row.querySelector('.pair-a').value.trim(), url: row.querySelector('.pair-b').value.trim()
  })).filter(x => x.platform && x.url);
  const affiliations = [...document.querySelectorAll('#affiliationsRepeat .repeatable-row')].map(row => ({
    label: row.querySelector('.pair-a').value.trim(), url: row.querySelector('.pair-b').value.trim()
  })).filter(x => x.label && x.url);

  try {
    await apiSend('/api/profile', 'PUT', {
      full_name: form.full_name.value, designation: form.designation.value, institute: form.institute.value,
      address: form.address.value, email: form.email.value, phone: form.phone.value,
      hero_tagline: form.hero_tagline.value, bio: form.bio.value,
      research_interests, memberships, education, positions, social_links, affiliations
    });
    setNote(note, 'Saved.', 'success');
  } catch (err) {
    setNote(note, err.message, 'error');
  }
});

// Profile photo upload
const photoDropzone = document.getElementById('photoDropzone');
const photoInput = document.getElementById('photoInput');
photoDropzone.addEventListener('click', () => photoInput.click());
['dragover', 'dragleave', 'drop'].forEach(evt => photoDropzone.addEventListener(evt, (e) => {
  e.preventDefault();
  photoDropzone.classList.toggle('dragover', evt === 'dragover');
  if (evt === 'drop' && e.dataTransfer.files.length) handlePhotoUpload(e.dataTransfer.files[0]);
}));
photoInput.addEventListener('change', () => { if (photoInput.files.length) handlePhotoUpload(photoInput.files[0]); });

async function handlePhotoUpload(file) {
  const track = document.getElementById('photoProgressTrack');
  const fill = document.getElementById('photoProgressFill');
  track.style.display = 'block'; fill.style.width = '0%';
  const fd = new FormData(); fd.append('photo', file);
  try {
    await uploadWithProgress('/api/profile/photo', fd, (pct) => { fill.style.width = pct + '%'; });
    setTimeout(() => { track.style.display = 'none'; }, 600);
  } catch (err) {
    alert(err.message);
    track.style.display = 'none';
  }
}

/* ---------------------------------------------------------------
   PUBLICATIONS
--------------------------------------------------------------- */
const pubForm = document.getElementById('pubForm');
document.getElementById('newPubBtn').addEventListener('click', () => { resetPubForm(); pubForm.style.display = 'block'; });
document.getElementById('cancelPubBtn').addEventListener('click', () => { pubForm.style.display = 'none'; });

function resetPubForm() {
  pubForm.reset();
  document.getElementById('pubId').value = '';
}

pubForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('pubId').value;
  const payload = {
    authors: document.getElementById('pubAuthors').value,
    title: document.getElementById('pubTitle').value,
    journal: document.getElementById('pubJournal').value,
    year: document.getElementById('pubYear').value || null,
    volume_info: document.getElementById('pubVolume').value,
    doi_url: document.getElementById('pubDoi').value,
    featured: document.getElementById('pubFeatured').checked
  };
  try {
    const saved = id
      ? await apiSend(`/api/publications/${id}`, 'PUT', payload)
      : await apiSend('/api/publications', 'POST', payload);

    const pdfFile = document.getElementById('pubPdfInput').files[0];
    if (pdfFile) {
      const track = document.getElementById('pubProgressTrack');
      const fill = document.getElementById('pubProgressFill');
      track.style.display = 'block';
      const fd = new FormData(); fd.append('pdf', pdfFile);
      await uploadWithProgress(`/api/publications/${saved.id}/pdf`, fd, (pct) => { fill.style.width = pct + '%'; });
      track.style.display = 'none';
    }

    pubForm.style.display = 'none';
    loadPublicationsAdmin();
    loadSummary();
  } catch (err) { alert(err.message); }
});

async function loadPublicationsAdmin() {
  const el = document.getElementById('pubListAdmin');
  try {
    const items = await apiGet('/api/publications'); // already returned in admin-controlled order (earliest → oldest by default)
    el.innerHTML = items.length ? items.map((p, idx) => `
      <div class="item-row">
        <div class="item-main">
          <div>
            <div class="item-title">${escapeHTML(p.title)} ${p.featured ? '<span class="badge badge-ongoing">Featured</span>' : ''}</div>
            <div class="item-sub">${escapeHTML(p.authors)} &middot; ${p.year || ''}${p.journal ? ' · ' + escapeHTML(p.journal) : ''}</div>
          </div>
        </div>
        <div class="item-actions">
          <button class="btn btn-outline btn-sm" data-move-up="${p.id}" title="Move up" ${idx === 0 ? 'disabled' : ''}>&uarr;</button>
          <button class="btn btn-outline btn-sm" data-move-down="${p.id}" title="Move down" ${idx === items.length - 1 ? 'disabled' : ''}>&darr;</button>
          <button class="btn btn-outline btn-sm" data-edit="${p.id}">Edit</button>
          <button class="btn btn-danger btn-sm" data-delete="${p.id}">Delete</button>
        </div>
      </div>
    `).join('') : '<div class="empty-state">No publications yet. Click "Add publication" to create the first one.</div>';

    el.querySelectorAll('[data-edit]').forEach(btn => btn.addEventListener('click', () => editPub(items.find(p => p.id == btn.dataset.edit))));
    el.querySelectorAll('[data-delete]').forEach(btn => btn.addEventListener('click', () => deletePub(btn.dataset.delete)));
    el.querySelectorAll('[data-move-up]').forEach(btn => btn.addEventListener('click', () => movePublication(items, btn.dataset.moveUp, -1)));
    el.querySelectorAll('[data-move-down]').forEach(btn => btn.addEventListener('click', () => movePublication(items, btn.dataset.moveDown, 1)));
  } catch (err) { el.innerHTML = `<div class="empty-state">${escapeHTML(err.message)}</div>`; }
}

async function movePublication(items, id, direction) {
  const index = items.findIndex(p => String(p.id) === String(id));
  const swapWith = index + direction;
  if (index === -1 || swapWith < 0 || swapWith >= items.length) return;
  const newOrder = items.map(p => p.id);
  [newOrder[index], newOrder[swapWith]] = [newOrder[swapWith], newOrder[index]];
  try {
    await apiSend('/api/publications/reorder', 'PUT', { order: newOrder });
    loadPublicationsAdmin();
  } catch (err) { alert(err.message); }
}
function editPub(p) {
  document.getElementById('pubId').value = p.id;
  document.getElementById('pubAuthors').value = p.authors;
  document.getElementById('pubTitle').value = p.title;
  document.getElementById('pubJournal').value = p.journal || '';
  document.getElementById('pubYear').value = p.year || '';
  document.getElementById('pubVolume').value = p.volume_info || '';
  document.getElementById('pubDoi').value = p.doi_url || '';
  document.getElementById('pubFeatured').checked = !!p.featured;
  pubForm.style.display = 'block';
  pubForm.scrollIntoView({ behavior: 'smooth' });
}
async function deletePub(id) {
  if (!confirm('Delete this publication?')) return;
  try { await apiDelete(`/api/publications/${id}`); loadPublicationsAdmin(); loadSummary(); }
  catch (err) { alert(err.message); }
}

/* ---------------------------------------------------------------
   AWARDS
--------------------------------------------------------------- */
const awardForm = document.getElementById('awardForm');
document.getElementById('newAwardBtn').addEventListener('click', () => { awardForm.reset(); document.getElementById('awardId').value = ''; awardForm.style.display = 'block'; });
document.getElementById('cancelAwardBtn').addEventListener('click', () => { awardForm.style.display = 'none'; });

awardForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('awardId').value;
  const fd = new FormData();
  fd.append('title', document.getElementById('awardTitle').value);
  fd.append('awarding_body', document.getElementById('awardBody').value);
  fd.append('year', document.getElementById('awardYear').value || '');
  fd.append('description', document.getElementById('awardDesc').value);
  const img = document.getElementById('awardImageInput').files[0];
  if (img) fd.append('image', img);

  try {
    const method = id ? 'PUT' : 'POST';
    const url = id ? `/api/awards/${id}` : '/api/awards';
    const res = await fetch(`${API}${url}`, { method, headers: authHeaders(), body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Save failed.');
    awardForm.style.display = 'none';
    loadAwardsAdmin();
    loadSummary();
  } catch (err) { alert(err.message); }
});

async function loadAwardsAdmin() {
  const el = document.getElementById('awardListAdmin');
  try {
    const items = await apiGet('/api/awards');
    el.innerHTML = items.length ? items.map(a => `
      <div class="item-row">
        <div class="item-main">
          ${a.image ? `<img class="item-thumb" src="${a.image}">` : ''}
          <div>
            <div class="item-title">${escapeHTML(a.title)}</div>
            <div class="item-sub">${a.year || ''}${a.awarding_body ? ' · ' + escapeHTML(a.awarding_body) : ''}</div>
          </div>
        </div>
        <div class="item-actions">
          <button class="btn btn-outline btn-sm" data-edit="${a.id}">Edit</button>
          <button class="btn btn-danger btn-sm" data-delete="${a.id}">Delete</button>
        </div>
      </div>
    `).join('') : '<div class="empty-state">No awards yet.</div>';

    el.querySelectorAll('[data-edit]').forEach(btn => btn.addEventListener('click', () => editAward(items.find(a => a.id == btn.dataset.edit))));
    el.querySelectorAll('[data-delete]').forEach(btn => btn.addEventListener('click', () => deleteAward(btn.dataset.delete)));
  } catch (err) { el.innerHTML = `<div class="empty-state">${escapeHTML(err.message)}</div>`; }
}
function editAward(a) {
  document.getElementById('awardId').value = a.id;
  document.getElementById('awardTitle').value = a.title;
  document.getElementById('awardBody').value = a.awarding_body || '';
  document.getElementById('awardYear').value = a.year || '';
  document.getElementById('awardDesc').value = a.description || '';
  awardForm.style.display = 'block';
  awardForm.scrollIntoView({ behavior: 'smooth' });
}
async function deleteAward(id) {
  if (!confirm('Delete this award?')) return;
  try { await apiDelete(`/api/awards/${id}`); loadAwardsAdmin(); loadSummary(); } catch (err) { alert(err.message); }
}

/* ---------------------------------------------------------------
   ACHIEVEMENTS
--------------------------------------------------------------- */
const achForm = document.getElementById('achForm');
const achImageInput = document.getElementById('achImageInput');
const achImagePreviewWrap = document.getElementById('achImagePreviewWrap');
const achImagePreview = document.getElementById('achImagePreview');
const achRemoveImage = document.getElementById('achRemoveImage');

document.getElementById('newAchBtn').addEventListener('click', () => {
  achForm.reset();
  document.getElementById('achId').value = '';
  achRemoveImage.value = '';
  achImagePreviewWrap.style.display = 'none';
  achForm.style.display = 'block';
});
document.getElementById('cancelAchBtn').addEventListener('click', () => { achForm.style.display = 'none'; });

// Show a preview of the newly chosen photo
achImageInput.addEventListener('change', () => {
  const file = achImageInput.files[0];
  if (!file) return;
  achImagePreview.src = URL.createObjectURL(file);
  achImagePreviewWrap.style.display = 'inline-block';
  achRemoveImage.value = '';
});

// The small "×" mark on the preview tag — clears the selection (new or existing photo)
document.getElementById('achImageRemoveBtn').addEventListener('click', () => {
  achImageInput.value = '';
  achImagePreview.src = '';
  achImagePreviewWrap.style.display = 'none';
  achRemoveImage.value = 'true';
});

achForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('achId').value;
  const fd = new FormData();
  fd.append('title', document.getElementById('achTitle').value);
  fd.append('year', document.getElementById('achYear').value || '');
  fd.append('description', document.getElementById('achDesc').value);
  const img = achImageInput.files[0];
  if (img) fd.append('image', img);
  if (achRemoveImage.value === 'true') fd.append('remove_image', 'true');

  try {
    const method = id ? 'PUT' : 'POST';
    const url = id ? `/api/achievements/${id}` : '/api/achievements';
    const res = await fetch(`${API}${url}`, { method, headers: authHeaders(), body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Save failed.');
    achForm.style.display = 'none';
    loadAchievementsAdmin();
    loadSummary();
  } catch (err) { alert(err.message); }
});

async function loadAchievementsAdmin() {
  const el = document.getElementById('achListAdmin');
  try {
    const items = await apiGet('/api/achievements'); // already returned in admin-controlled order
    el.innerHTML = items.length ? items.map((a, idx) => `
      <div class="item-row">
        <div class="item-main">
          ${a.image ? `<img class="item-thumb" src="${a.image}">` : ''}
          <div>
            <div class="item-title">${escapeHTML(a.title)}</div>
            <div class="item-sub">${a.year || ''}</div>
          </div>
        </div>
        <div class="item-actions">
          <button class="btn btn-outline btn-sm" data-move-up="${a.id}" title="Move up" ${idx === 0 ? 'disabled' : ''}>&uarr;</button>
          <button class="btn btn-outline btn-sm" data-move-down="${a.id}" title="Move down" ${idx === items.length - 1 ? 'disabled' : ''}>&darr;</button>
          <button class="btn btn-outline btn-sm" data-edit="${a.id}">Edit</button>
          <button class="btn btn-danger btn-sm" data-delete="${a.id}">Delete</button>
        </div>
      </div>
    `).join('') : '<div class="empty-state">No achievements yet.</div>';

    el.querySelectorAll('[data-edit]').forEach(btn => btn.addEventListener('click', () => editAch(items.find(a => a.id == btn.dataset.edit))));
    el.querySelectorAll('[data-delete]').forEach(btn => btn.addEventListener('click', () => deleteAch(btn.dataset.delete)));
    el.querySelectorAll('[data-move-up]').forEach(btn => btn.addEventListener('click', () => moveAchievement(items, btn.dataset.moveUp, -1)));
    el.querySelectorAll('[data-move-down]').forEach(btn => btn.addEventListener('click', () => moveAchievement(items, btn.dataset.moveDown, 1)));
  } catch (err) { el.innerHTML = `<div class="empty-state">${escapeHTML(err.message)}</div>`; }
}

async function moveAchievement(items, id, direction) {
  const index = items.findIndex(a => String(a.id) === String(id));
  const swapWith = index + direction;
  if (index === -1 || swapWith < 0 || swapWith >= items.length) return;
  const newOrder = items.map(a => a.id);
  [newOrder[index], newOrder[swapWith]] = [newOrder[swapWith], newOrder[index]];
  try {
    await apiSend('/api/achievements/reorder', 'PUT', { order: newOrder });
    loadAchievementsAdmin();
  } catch (err) { alert(err.message); }
}
function editAch(a) {
  document.getElementById('achId').value = a.id;
  document.getElementById('achTitle').value = a.title;
  document.getElementById('achYear').value = a.year || '';
  document.getElementById('achDesc').value = a.description || '';
  achImageInput.value = '';
  achRemoveImage.value = '';
  if (a.image) {
    achImagePreview.src = a.image;
    achImagePreviewWrap.style.display = 'inline-block';
  } else {
    achImagePreviewWrap.style.display = 'none';
  }
  achForm.style.display = 'block';
  achForm.scrollIntoView({ behavior: 'smooth' });
}
async function deleteAch(id) {
  if (!confirm('Delete this achievement?')) return;
  try { await apiDelete(`/api/achievements/${id}`); loadAchievementsAdmin(); loadSummary(); } catch (err) { alert(err.message); }
}

/* ---------------------------------------------------------------
   EVENTS & CONTRIBUTIONS (with photo/video media manager)
--------------------------------------------------------------- */
const eventForm = document.getElementById('eventForm');
const eventMediaCard = document.getElementById('eventMediaCard');
const eventTypeSelect = document.getElementById('eventType');
const eventOtherTypeWrap = document.getElementById('eventOtherTypeWrap');
const eventOtherTypeInput = document.getElementById('eventOtherType');
const KNOWN_EVENT_TYPES = ['conference', 'seminar', 'teaching', 'workshop', 'fieldwork'];
let currentMediaEventId = null;

eventTypeSelect.addEventListener('change', () => {
  eventOtherTypeWrap.style.display = eventTypeSelect.value === 'other' ? 'block' : 'none';
});

document.getElementById('newEventBtn').addEventListener('click', () => {
  eventForm.reset();
  document.getElementById('eventId').value = '';
  eventOtherTypeWrap.style.display = 'none';
  eventOtherTypeInput.value = '';
  eventForm.style.display = 'block';
  eventMediaCard.style.display = 'none';
});
document.getElementById('cancelEventBtn').addEventListener('click', () => { eventForm.style.display = 'none'; });

eventForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('eventId').value;
  const typeValue = eventTypeSelect.value;
  const customType = eventOtherTypeInput.value.trim();
  const event_type = (typeValue === 'other' && customType) ? customType : typeValue;

  const payload = {
    title: document.getElementById('eventTitle').value,
    event_type,
    status: document.getElementById('eventStatus').value,
    location: document.getElementById('eventLocation').value,
    event_date: document.getElementById('eventDate').value || null,
    end_date: document.getElementById('eventEndDate').value || null,
    description: document.getElementById('eventDesc').value
  };
  try {
    const saved = id
      ? await apiSend(`/api/events/${id}`, 'PUT', payload)
      : await apiSend('/api/events', 'POST', payload);
    eventForm.style.display = 'none';
    loadEventsAdmin();
    loadSummary();
    openMediaManager(saved);
  } catch (err) { alert(err.message); }
});

async function loadEventsAdmin() {
  const el = document.getElementById('eventListAdmin');
  try {
    const items = await apiGet('/api/events');
    el.innerHTML = items.length ? items.map(ev => `
      <div class="item-row">
        <div class="item-main">
          ${ev.media && ev.media[0] ? (ev.media[0].media_type === 'video'
            ? `<video class="item-thumb" src="${ev.media[0].file_path}"></video>`
            : `<img class="item-thumb" src="${ev.media[0].file_path}">`) : ''}
          <div>
            <div class="item-title">${escapeHTML(ev.title)} <span class="badge badge-${ev.status}">${ev.status}</span></div>
            <div class="item-sub">${escapeHTML(ev.event_type)}${ev.event_date ? ' · ' + ev.event_date : ''}${ev.location ? ' · ' + escapeHTML(ev.location) : ''} · ${(ev.media || []).length} media file(s)</div>
          </div>
        </div>
        <div class="item-actions">
          <button class="btn btn-outline btn-sm" data-media="${ev.id}">Manage media</button>
          <button class="btn btn-outline btn-sm" data-edit="${ev.id}">Edit</button>
          <button class="btn btn-danger btn-sm" data-delete="${ev.id}">Delete</button>
        </div>
      </div>
    `).join('') : '<div class="empty-state">No events yet. Add a conference, seminar, teaching session, or fieldwork trip.</div>';

    el.querySelectorAll('[data-edit]').forEach(btn => btn.addEventListener('click', () => editEvent(items.find(e => e.id == btn.dataset.edit))));
    el.querySelectorAll('[data-delete]').forEach(btn => btn.addEventListener('click', () => deleteEvent(btn.dataset.delete)));
    el.querySelectorAll('[data-media]').forEach(btn => btn.addEventListener('click', () => openMediaManager(items.find(e => e.id == btn.dataset.media))));
  } catch (err) { el.innerHTML = `<div class="empty-state">${escapeHTML(err.message)}</div>`; }
}

function editEvent(ev) {
  document.getElementById('eventId').value = ev.id;
  document.getElementById('eventTitle').value = ev.title;
  document.getElementById('eventStatus').value = ev.status;
  document.getElementById('eventLocation').value = ev.location || '';
  document.getElementById('eventDate').value = ev.event_date || '';
  document.getElementById('eventEndDate').value = ev.end_date || '';
  document.getElementById('eventDesc').value = ev.description || '';

  if (KNOWN_EVENT_TYPES.includes(ev.event_type)) {
    eventTypeSelect.value = ev.event_type;
    eventOtherTypeWrap.style.display = 'none';
    eventOtherTypeInput.value = '';
  } else {
    eventTypeSelect.value = 'other';
    eventOtherTypeWrap.style.display = 'block';
    eventOtherTypeInput.value = ev.event_type;
  }

  eventForm.style.display = 'block';
  eventForm.scrollIntoView({ behavior: 'smooth' });
}

async function deleteEvent(id) {
  if (!confirm('Delete this event and all of its photos/videos?')) return;
  try { await apiDelete(`/api/events/${id}`); loadEventsAdmin(); loadSummary(); if (currentMediaEventId == id) eventMediaCard.style.display = 'none'; }
  catch (err) { alert(err.message); }
}

function openMediaManager(ev) {
  currentMediaEventId = ev.id;
  document.getElementById('eventMediaTitle').textContent = `Photos & videos — ${ev.title}`;
  eventMediaCard.style.display = 'block';
  eventMediaCard.scrollIntoView({ behavior: 'smooth' });
  pendingMediaFiles = [];
  renderPendingMedia();
  renderMediaGrid(ev.media || []);
}

function renderMediaGrid(media) {
  const grid = document.getElementById('mediaGrid');
  grid.innerHTML = media.length ? media.map(m => `
    <div class="media-thumb">
      ${m.media_type === 'video' ? `<video src="${m.file_path}"></video>` : `<img src="${m.file_path}">`}
      <button data-remove-media="${m.id}" title="Remove">&times;</button>
    </div>
  `).join('') : '<p class="empty-state" style="grid-column:1/-1;">No media uploaded yet for this event.</p>';

  grid.querySelectorAll('[data-remove-media]').forEach(btn => btn.addEventListener('click', async () => {
    if (!confirm('Remove this photo/video?')) return;
    try {
      await apiDelete(`/api/events/media/${btn.dataset.removeMedia}`);
      const ev = await apiGet(`/api/events/${currentMediaEventId}`);
      renderMediaGrid(ev.media || []);
      loadEventsAdmin();
    } catch (err) { alert(err.message); }
  }));
}

// --- Stage files locally first; nothing uploads until "Save changes" is clicked ---
const mediaDropzone = document.getElementById('mediaDropzone');
const mediaInput = document.getElementById('mediaInput');
const mediaSaveBtn = document.getElementById('mediaSaveBtn');
let pendingMediaFiles = [];

mediaDropzone.addEventListener('click', () => mediaInput.click());
['dragover', 'dragleave', 'drop'].forEach(evt => mediaDropzone.addEventListener(evt, (e) => {
  e.preventDefault();
  mediaDropzone.classList.toggle('dragover', evt === 'dragover');
  if (evt === 'drop' && e.dataTransfer.files.length) stageMediaFiles(e.dataTransfer.files);
}));
mediaInput.addEventListener('change', () => {
  if (mediaInput.files.length) stageMediaFiles(mediaInput.files);
  mediaInput.value = '';
});

function stageMediaFiles(fileList) {
  pendingMediaFiles.push(...fileList);
  renderPendingMedia();
}

function renderPendingMedia() {
  const grid = document.getElementById('mediaPendingGrid');
  grid.innerHTML = pendingMediaFiles.map((f, i) => `
    <div class="media-thumb">
      ${f.type.startsWith('video/') ? `<video src="${URL.createObjectURL(f)}"></video>` : `<img src="${URL.createObjectURL(f)}">`}
      <button data-remove-pending="${i}" title="Remove before saving">&times;</button>
    </div>
  `).join('');
  grid.querySelectorAll('[data-remove-pending]').forEach(btn => btn.addEventListener('click', () => {
    pendingMediaFiles.splice(Number(btn.dataset.removePending), 1);
    renderPendingMedia();
  }));
  mediaSaveBtn.style.display = pendingMediaFiles.length ? 'inline-flex' : 'none';
}

mediaSaveBtn.addEventListener('click', async () => {
  if (!pendingMediaFiles.length) return;
  await uploadEventMedia(pendingMediaFiles);
  pendingMediaFiles = [];
  renderPendingMedia();
});

async function uploadEventMedia(fileList) {
  if (!currentMediaEventId) return;
  const track = document.getElementById('mediaProgressTrack');
  const fill = document.getElementById('mediaProgressFill');
  const label = document.getElementById('mediaProgressLabel');
  track.style.display = 'block';
  label.textContent = `Saving ${fileList.length} file(s) — large videos may take a while…`;

  const fd = new FormData();
  fileList.forEach(f => fd.append('files', f));

  try {
    await uploadWithProgress(`/api/events/${currentMediaEventId}/media`, fd, (pct) => { fill.style.width = pct + '%'; label.textContent = `Saving… ${pct}%`; });
    label.textContent = 'Saved.';
    const ev = await apiGet(`/api/events/${currentMediaEventId}`);
    renderMediaGrid(ev.media || []);
    loadEventsAdmin();
    loadSummary();
  } catch (err) {
    label.textContent = '';
    alert(err.message);
  } finally {
    setTimeout(() => { track.style.display = 'none'; fill.style.width = '0%'; }, 1200);
  }
}

/* ---------------------------------------------------------------
   MESSAGES
--------------------------------------------------------------- */
async function loadMessagesAdmin() {
  const el = document.getElementById('messageListAdmin');
  try {
    const items = await apiGet('/api/contact/messages'); // already newest → oldest from the server
    el.innerHTML = items.length ? items.map(m => `
      <div class="message-card ${!m.is_read ? 'unread' : ''}">
        <span class="msg-datetime">${new Date(m.created_at).toLocaleString()}</span>
        <div class="msg-name">${!m.is_read ? '&#9679; ' : ''}${escapeHTML(m.name)}<span class="msg-email">${escapeHTML(m.email)}</span></div>
        <div class="msg-subject">${escapeHTML(m.subject || 'No subject')}</div>
        <p class="msg-body">${escapeHTML(m.message)}</p>
        <div class="msg-actions">
          <button class="btn btn-gold btn-sm" data-reply="${m.id}">Reply</button>
          ${!m.is_read ? `<button class="btn btn-outline btn-sm" data-read="${m.id}">Mark read</button>` : ''}
          <button class="btn btn-danger btn-sm" data-delete="${m.id}">Delete</button>
        </div>
      </div>
    `).join('') : '<div class="empty-state">No messages yet.</div>';

    el.querySelectorAll('[data-reply]').forEach(btn => btn.addEventListener('click', () => {
      const m = items.find(msg => String(msg.id) === btn.dataset.reply);
      if (m) replyToMessage(m);
    }));
    el.querySelectorAll('[data-read]').forEach(btn => btn.addEventListener('click', async () => {
      await apiSend(`/api/contact/messages/${btn.dataset.read}/read`, 'PUT', {});
      loadMessagesAdmin(); loadSummary();
    }));
    el.querySelectorAll('[data-delete]').forEach(btn => btn.addEventListener('click', async () => {
      if (!confirm('Delete this message?')) return;
      await apiDelete(`/api/contact/messages/${btn.dataset.delete}`);
      loadMessagesAdmin(); loadSummary();
    }));
  } catch (err) { el.innerHTML = `<div class="empty-state">${escapeHTML(err.message)}</div>`; }
}

// Opens the default mail app directly, addressed to the sender, with subject/body pre-filled.
function replyToMessage(m) {
  const subject = `Re: ${m.subject || 'Your message to Dr. G.V. Gopi'}`;
  const signature = replyFromEmail ? `\n\n— Dr. G.V. Gopi\n${replyFromEmail}` : '';
  const body =
    `\n\n----- Original message -----\n` +
    `From: ${m.name} <${m.email}>\n` +
    `Sent: ${new Date(m.created_at).toLocaleString()}\n\n` +
    `${m.message}${signature}`;

  const mailtoUrl = `mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  window.location.href = mailtoUrl;
}

/* ---------------------------------------------------------------
   SETTINGS
--------------------------------------------------------------- */
document.getElementById('passwordForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const note = document.getElementById('passwordNote');
  try {
    const data = await apiSend('/api/auth/change-password', 'POST', {
      currentPassword: document.getElementById('currentPassword').value,
      newPassword: document.getElementById('newPassword').value
    });
    setNote(note, data.message, 'success');
    e.target.reset();
  } catch (err) {
    setNote(note, err.message, 'error');
  }
});

/* ---------------------------------------------------------------
   Kick off
--------------------------------------------------------------- */
checkSession();
