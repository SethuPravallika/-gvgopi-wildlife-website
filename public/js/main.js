// public/js/main.js
// Powers the public website: pulls everything from the JSON API so that
// whatever Dr. Gopi edits in /admin appears here automatically.

const API = '';

document.getElementById('footerYear').textContent = new Date().getFullYear();

/* ---------------------------------------------------------------
   Navbar: solid background on scroll, mobile menu toggle
--------------------------------------------------------------- */
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 40);
});
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');
navToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => navLinks.classList.remove('open')));

/* ---------------------------------------------------------------
   Scroll reveal
--------------------------------------------------------------- */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in-view');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

/* ---------------------------------------------------------------
   Helpers
--------------------------------------------------------------- */
async function getJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed: ${url}`);
  return res.json();
}
function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
}

/* ---------------------------------------------------------------
   PROFILE (Home + About)
--------------------------------------------------------------- */
async function loadProfile() {
  try {
    const p = await getJSON(`${API}/api/profile`);
    if (!p) return;

    if (p.hero_tagline) document.getElementById('heroTagline').textContent = p.hero_tagline;
    if (p.full_name) {
      document.getElementById('heroTitle').innerHTML = `${escapeHTML(p.full_name)}<br><em>Conservation Ecologist</em>`;
    }
    if (p.profile_photo) {
      document.getElementById('heroBg').style.backgroundImage = `url('${p.profile_photo}')`;
      document.getElementById('aboutPhoto').src = p.profile_photo;
    }

    document.getElementById('fieldDesignation').textContent = p.designation || 'Scientist – F';
    document.getElementById('fieldInstitute').textContent = p.institute || 'Wildlife Institute of India';
    document.getElementById('fieldEmail').textContent = p.email || '—';
    document.getElementById('fieldPhone').textContent = p.phone || '—';
    document.getElementById('contactEmail').textContent = p.email || '—';
    document.getElementById('contactPhone').textContent = p.phone || '—';
    document.getElementById('contactAddress').textContent = p.address || '—';

    const bioEl = document.getElementById('aboutBio');
    bioEl.innerHTML = (p.bio || '').split('\n').filter(Boolean).map(para => `<p>${escapeHTML(para)}</p>`).join('');
    if (!p.bio) bioEl.innerHTML = '<p class="loading-note">Biography coming soon.</p>';

    const interestsEl = document.getElementById('researchInterests');
    interestsEl.innerHTML = (p.research_interests || []).map(i => `<li class="chip">${escapeHTML(i)}</li>`).join('')
      || '<li class="loading-note">Not added yet.</li>';

    const eduEl = document.getElementById('educationList');
    eduEl.innerHTML = (p.education || []).map(e => `
      <li><div class="t-title">${escapeHTML(e.degree)}</div><div class="t-period">${escapeHTML(e.institution)}</div></li>
    `).join('') || '<li class="loading-note">Not added yet.</li>';

    const posEl = document.getElementById('positionsList');
    posEl.innerHTML = (p.positions || []).map(pos => `
      <li><div class="t-title">${escapeHTML(pos.title)}</div><div class="t-period">${escapeHTML(pos.period)}</div></li>
    `).join('') || '<li class="loading-note">Not added yet.</li>';

    const memEl = document.getElementById('membershipsList');
    memEl.innerHTML = (p.memberships || []).map(m => `<li class="chip">${escapeHTML(m)}</li>`).join('')
      || '<li class="loading-note">Not added yet.</li>';

    const socialEl = document.getElementById('socialIcons');
    if (p.social_links && p.social_links.length) {
      socialEl.innerHTML = p.social_links.map(s => `
        <a class="social-icon-link" href="${escapeHTML(normalizeUrl(s.url))}" target="_blank" rel="noopener" title="${escapeHTML(s.platform)}">
          ${iconForPlatform(s.platform)}
        </a>
      `).join('');
    } else {
      socialEl.innerHTML = '<p class="loading-note" style="color:var(--parchment-dim);">Links coming soon.</p>';
    }

    const affiliationEl = document.getElementById('affiliationLinks');
    affiliationEl.innerHTML = (p.affiliations && p.affiliations.length)
      ? p.affiliations.map(a => `<li><a href="${escapeHTML(normalizeUrl(a.url))}" target="_blank" rel="noopener">${escapeHTML(a.label)}</a></li>`).join('')
      : '<li>Not added yet.</li>';
  } catch (err) {
    console.error('Failed to load profile', err);
  }
}

// A link typed as "instagram.com/username" (no scheme) is a RELATIVE link on this site,
// so the browser just reloads the current page instead of leaving it. This adds a
// scheme automatically unless one is already present (http, https, mailto, tel).
function normalizeUrl(url) {
  if (!url) return '#';
  const trimmed = url.trim();
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/* Small inline-SVG icon set for common platforms, with a generic fallback. */
const SOCIAL_ICONS = {
  instagram: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/></svg>`,
  twitter: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.9 3H21l-6.8 7.8L22 21h-6.4l-5-6.5L4.8 21H2.7l7.2-8.3L2 3h6.5l4.5 5.9L18.9 3zM17.7 19h1.5L7.4 5H5.8L17.7 19z"/></svg>`,
  facebook: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 21v-8h2.7l.4-3.2h-3.1V7.7c0-.9.3-1.6 1.7-1.6h1.6V3.2C16.6 3.1 15.5 3 14.4 3c-2.6 0-4.4 1.6-4.4 4.4v2.4H7.3v3.2H10V21h3.5z"/></svg>`,
  linkedin: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.94 8.5H3.56V21h3.38V8.5zM5.25 3a1.96 1.96 0 100 3.92 1.96 1.96 0 000-3.92zM21 21h-3.38v-6.4c0-1.53-.03-3.5-2.13-3.5-2.13 0-2.46 1.66-2.46 3.38V21H9.66V8.5h3.24v1.71h.05c.45-.85 1.55-1.75 3.2-1.75 3.42 0 4.05 2.25 4.05 5.18V21z"/></svg>`,
  youtube: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M22 12s0-3.2-.4-4.7a2.8 2.8 0 00-2-2C17.9 5 12 5 12 5s-5.9 0-7.6.3a2.8 2.8 0 00-2 2C2 8.8 2 12 2 12s0 3.2.4 4.7a2.8 2.8 0 002 2C6.1 19 12 19 12 19s5.9 0 7.6-.3a2.8 2.8 0 002-2C22 15.2 22 12 22 12zM10 15.5v-7l6 3.5-6 3.5z"/></svg>`,
  researchgate: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.6 8.3c0-1.6-1-2.7-2.7-2.7h-3v9.4h1.8v-3.6h.9l1.8 3.6h2l-2-3.9c1.1-.4 1.8-1.4 1.8-2.8zm-2.8 1.4h-1.1V7.2h1.1c.8 0 1.2.5 1.2 1.3s-.4 1.2-1.2 1.2zM7 15v-4.7c0-1.6.7-2.4 1.9-2.4S10.7 8.7 10.7 10.3V15h1.8v-5c0-2.4-1.3-3.8-3.3-3.8-1 0-1.8.4-2.3 1.1V6.4H5.2V15H7z"/></svg>`,
  scholar: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3L1 9l4 2.2V17l7 4 7-4v-5.8l2-1.1V15h1V9L12 3zm0 2.3L19.5 9 12 12.7 4.5 9 12 5.3zM17 15.6l-5 2.9-5-2.9v-3.2l5 2.7 5-2.7v3.2z"/></svg>`,
  email: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>`,
  default: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 2.5 15.3 0 18M12 3c-2.5 2.7-2.5 15.3 0 18"/></svg>`
};
function iconForPlatform(name) {
  const key = (name || '').toLowerCase();
  if (key.includes('insta')) return SOCIAL_ICONS.instagram;
  if (key.includes('twitter') || key === 'x') return SOCIAL_ICONS.twitter;
  if (key.includes('facebook')) return SOCIAL_ICONS.facebook;
  if (key.includes('linkedin')) return SOCIAL_ICONS.linkedin;
  if (key.includes('youtube')) return SOCIAL_ICONS.youtube;
  if (key.includes('researchgate')) return SOCIAL_ICONS.researchgate;
  if (key.includes('scholar')) return SOCIAL_ICONS.scholar;
  if (key.includes('mail')) return SOCIAL_ICONS.email;
  return SOCIAL_ICONS.default;
}

/* ---------------------------------------------------------------
   ACHIEVEMENTS & AWARDS
--------------------------------------------------------------- */
async function loadAchievements() {
  const scroller = document.getElementById('achievementsScroller');
  try {
    allAchievements = await getJSON(`${API}/api/achievements`);
    if (!allAchievements.length) {
      scroller.innerHTML = '<p class="empty-note">Achievements will appear here once added from the admin dashboard.</p>';
      return;
    }
    renderAchievementScroller();
    if (allAchievements.length > ACH_PREVIEW_COUNT) {
      document.getElementById('achievementsMoreWrap').style.display = 'block';
    }
  } catch (err) {
    scroller.innerHTML = '<p class="empty-note">Could not load achievements.</p>';
  }
}

const ACH_PREVIEW_COUNT = 6;
let allAchievements = [];

function renderAchievementScroller() {
  const scroller = document.getElementById('achievementsScroller');
  scroller.innerHTML = allAchievements.slice(0, ACH_PREVIEW_COUNT).map(infoCardHTML).join('');
  bindInfoCards(scroller, allAchievements);
}

document.getElementById('achievementsMoreBtn').addEventListener('click', () => {
  document.getElementById('achievementsScrollerWrap').style.display = 'none';
  document.getElementById('achievementsMoreWrap').style.display = 'none';
  const grid = document.getElementById('achievementsFullGrid');
  grid.style.display = 'grid';
  grid.innerHTML = allAchievements.map(infoCardHTML).join('');
  bindInfoCards(grid, allAchievements);
  grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

/* Shared card template for achievements & awards: gracefully handles
   items with only media, only a description, or both, without gaps. */
function infoCardHTML(item) {
  const longDesc = item.description && item.description.length > 150;
  return `
    <div class="info-card" data-item-id="${item.id}">
      ${item.image ? `<div class="card-media"><img src="${item.image}" alt="${escapeHTML(item.title)}" loading="lazy"></div>` : ''}
      ${item.year ? `<span class="year">${item.year}${item.awarding_body ? ' &middot; ' + escapeHTML(item.awarding_body) : ''}</span>` : ''}
      <h4>${escapeHTML(item.title)}</h4>
      ${item.description ? `<p class="info-card-desc">${escapeHTML(item.description)}</p>` : ''}
      ${longDesc ? `<button class="info-readmore" data-more-id="${item.id}">Read more</button>` : ''}
    </div>
  `;
}
function bindInfoCards(container, sourceArray) {
  container.querySelectorAll('[data-more-id]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openInfoModal(sourceArray.find(i => String(i.id) === btn.dataset.moreId));
    });
  });
}
function openInfoModal(item) {
  if (!item) return;
  const modal = document.getElementById('infoModal');
  document.getElementById('infoModalBody').innerHTML = `
    ${item.image ? `<div class="info-modal-media"><img src="${item.image}" alt="${escapeHTML(item.title)}"></div>` : ''}
    ${item.year ? `<span class="year">${item.year}${item.awarding_body ? ' &middot; ' + escapeHTML(item.awarding_body) : ''}</span>` : ''}
    <h3 style="margin:10px 0;">${escapeHTML(item.title)}</h3>
    ${item.description ? `<p style="color:var(--ink-soft);">${escapeHTML(item.description)}</p>` : ''}
  `;
  modal.classList.add('open');
}
document.getElementById('infoModalClose').addEventListener('click', closeInfoModal);
document.getElementById('infoModal').addEventListener('click', (e) => { if (e.target.id === 'infoModal') closeInfoModal(); });
function closeInfoModal() { document.getElementById('infoModal').classList.remove('open'); }

let allAwards = [];

async function loadAwards() {
  const scroller = document.getElementById('awardsScroller');
  try {
    allAwards = await getJSON(`${API}/api/awards`);
    if (!allAwards.length) {
      scroller.innerHTML = '<p class="empty-note">Awards will appear here once added from the admin dashboard.</p>';
      return;
    }
    renderAwardsScroller();
    if (allAwards.length > ACH_PREVIEW_COUNT) {
      document.getElementById('awardsMoreWrap').style.display = 'block';
    }
  } catch (err) {
    scroller.innerHTML = '<p class="empty-note">Could not load awards.</p>';
  }
}

function renderAwardsScroller() {
  const scroller = document.getElementById('awardsScroller');
  scroller.innerHTML = allAwards.slice(0, ACH_PREVIEW_COUNT).map(infoCardHTML).join('');
  bindInfoCards(scroller, allAwards);
}

document.getElementById('awardsMoreBtn').addEventListener('click', () => {
  document.getElementById('awardsScrollerWrap').style.display = 'none';
  document.getElementById('awardsMoreWrap').style.display = 'none';
  const grid = document.getElementById('awardsFullGrid');
  grid.style.display = 'grid';
  grid.innerHTML = allAwards.map(infoCardHTML).join('');
  bindInfoCards(grid, allAwards);
  grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

/* ---------------------------------------------------------------
   PUBLICATIONS
--------------------------------------------------------------- */
let allPublications = [];
async function loadPublications() {
  const list = document.getElementById('pubList');
  try {
    allPublications = await getJSON(`${API}/api/publications`);
    allPublications.sort((a, b) => (b.year || 0) - (a.year || 0));
    if (!allPublications.length) { list.innerHTML = '<li class="empty-note">Publications will appear here once added from the admin dashboard.</li>'; return; }

    const years = [...new Set(allPublications.map(p => p.year).filter(Boolean))].sort((a,b) => b - a);
    const filterEl = document.getElementById('pubFilter');
    years.forEach(y => {
      const btn = document.createElement('button');
      btn.className = 'pill-btn'; btn.dataset.year = y; btn.textContent = y;
      filterEl.appendChild(btn);
    });
    filterEl.addEventListener('click', (e) => {
      if (e.target.tagName !== 'BUTTON') return;
      filterEl.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      renderPublications(e.target.dataset.year);
    });

    renderPublications('all');
  } catch (err) {
    list.innerHTML = '<li class="empty-note">Could not load publications.</li>';
  }
}
function renderPublications(yearFilter) {
  const list = document.getElementById('pubList');
  const filtered = yearFilter === 'all' ? allPublications : allPublications.filter(p => String(p.year) === String(yearFilter));
  list.innerHTML = filtered.map(p => `
    <li class="pub-item">
      <div class="pub-year">${p.year || ''}</div>
      <div class="pub-body">
        <h4>${escapeHTML(p.title)}${p.featured ? '<span class="pub-featured-badge">Featured</span>' : ''}</h4>
        <div class="pub-meta">${escapeHTML(p.authors)}${p.journal ? ` &middot; <span class="pub-journal">${escapeHTML(p.journal)}</span>` : ''}${p.volume_info ? `, ${escapeHTML(p.volume_info)}` : ''}</div>
      </div>
      <div class="pub-links">
        ${p.doi_url ? `<a href="${p.doi_url}" target="_blank" rel="noopener">View paper &rarr;</a>` : ''}
        ${p.pdf_file ? `<a href="${p.pdf_file}" target="_blank" rel="noopener">Download PDF &rarr;</a>` : ''}
      </div>
    </li>
  `).join('') || '<li class="empty-note">No publications for this year.</li>';
}

/* ---------------------------------------------------------------
   CONTRIBUTIONS / EVENTS (scrolling gallery of conferences, seminars,
   teaching, workshops, fieldwork — with photos & videos)
--------------------------------------------------------------- */
let allEvents = [];
async function loadEvents() {
  const scroller = document.getElementById('eventScroller');
  try {
    allEvents = await getJSON(`${API}/api/events`);
    renderEvents('all');

    document.getElementById('eventTabs').addEventListener('click', (e) => {
      if (e.target.tagName !== 'BUTTON') return;
      document.querySelectorAll('#eventTabs .tab-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      renderEvents(e.target.dataset.type);
    });
  } catch (err) {
    scroller.innerHTML = '<p class="loading-note">Could not load events.</p>';
  }
}

function renderEvents(type) {
  const scroller = document.getElementById('eventScroller');
  const filtered = type === 'all' ? allEvents : allEvents.filter(e => e.event_type === type);

  if (!filtered.length) {
    scroller.innerHTML = '<p class="loading-note">No events in this category yet — check back soon, or add one from the admin dashboard.</p>';
    return;
  }

  scroller.innerHTML = filtered.map(ev => {
    const cover = ev.media && ev.media.length ? ev.media[0] : null;
    let mediaHTML = '<div class="event-media"></div>';
    if (cover) {
      mediaHTML = cover.media_type === 'video'
        ? `<div class="event-media"><video src="${cover.file_path}" muted></video></div>`
        : `<div class="event-media"><img src="${cover.file_path}" alt="${escapeHTML(ev.title)}" loading="lazy"></div>`;
    }
    const statusClass = `status-${ev.status}`;
    return `
      <article class="event-card" data-event-id="${ev.id}">
        <div style="position:relative;">
          ${mediaHTML}
          <span class="event-status ${statusClass}">${ev.status}</span>
        </div>
        <div class="event-body">
          <span class="event-type">${ev.event_type}</span>
          <h4 class="event-title">${escapeHTML(ev.title)}</h4>
          <div class="event-meta">${formatDateRange(ev.event_date, ev.end_date)}${ev.location ? ' &middot; ' + escapeHTML(ev.location) : ''}</div>
          ${ev.description ? `<p class="event-desc">${escapeHTML(truncate(ev.description, 110))}</p>` : ''}
          ${ev.media && ev.media.length ? `<span class="media-count">${ev.media.length} item${ev.media.length > 1 ? 's' : ''} &middot; view gallery &rarr;</span>` : ''}
        </div>
      </article>
    `;
  }).join('');

  scroller.querySelectorAll('.event-card').forEach(card => {
    card.addEventListener('click', () => openEventGallery(card.dataset.eventId));
  });
}

function formatDateRange(start, end) {
  if (!start) return '';
  const opts = { year: 'numeric', month: 'short', day: 'numeric' };
  const s = new Date(start).toLocaleDateString('en-IN', opts);
  if (end && end !== start) {
    const e = new Date(end).toLocaleDateString('en-IN', opts);
    return `${s} – ${e}`;
  }
  return s;
}
function truncate(str, n) { return str.length > n ? str.slice(0, n) + '…' : str; }

// Scroller arrow buttons
document.getElementById('scrollLeft').addEventListener('click', () => {
  document.getElementById('eventScroller').scrollBy({ left: -360, behavior: 'smooth' });
});
document.getElementById('scrollRight').addEventListener('click', () => {
  document.getElementById('eventScroller').scrollBy({ left: 360, behavior: 'smooth' });
});

/* ---------------------------------------------------------------
   Lightbox: click an event card to browse its full photo/video set
--------------------------------------------------------------- */
const lightbox = document.getElementById('lightbox');
const lightboxMedia = document.getElementById('lightboxMedia');
const lightboxCaption = document.getElementById('lightboxCaption');

function openEventGallery(eventId) {
  const ev = allEvents.find(e => String(e.id) === String(eventId));
  if (!ev || !ev.media || !ev.media.length) return;
  let index = 0;
  showItem();

  function showItem() {
    const item = ev.media[index];
    lightboxMedia.innerHTML = item.media_type === 'video'
      ? `<video src="${item.file_path}" controls autoplay></video>`
      : `<img src="${item.file_path}" alt="${escapeHTML(item.caption || ev.title)}">`;
    lightboxCaption.textContent = `${ev.title}${item.caption ? ' — ' + item.caption : ''} (${index + 1}/${ev.media.length})`;
    lightbox.classList.add('open');
  }

  lightbox.onclick = (e) => {
    if (e.target === lightbox) closeLightbox();
  };
  lightbox.dataset.navBound = 'true';

  document.onkeydown = (e) => {
    if (!lightbox.classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowRight') { index = (index + 1) % ev.media.length; showItem(); }
    if (e.key === 'ArrowLeft') { index = (index - 1 + ev.media.length) % ev.media.length; showItem(); }
  };
}
document.getElementById('lightboxClose').addEventListener('click', closeLightbox);
function closeLightbox() {
  lightbox.classList.remove('open');
  lightboxMedia.innerHTML = '';
}

/* ---------------------------------------------------------------
   Contact form
--------------------------------------------------------------- */
document.getElementById('contactForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const note = document.getElementById('contactFormNote');
  const form = e.target;
  const payload = {
    name: form.name.value.trim(),
    email: form.email.value.trim(),
    subject: form.subject.value.trim(),
    message: form.message.value.trim()
  };
  note.textContent = 'Sending…';
  note.className = 'form-note';

  try {
    const res = await fetch(`${API}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Something went wrong.');
    note.textContent = data.message || 'Message sent — thank you.';
    note.className = 'form-note success';
    form.reset();
  } catch (err) {
    note.textContent = err.message;
    note.className = 'form-note error';
  }
});

/* ---------------------------------------------------------------
   Kick everything off
--------------------------------------------------------------- */
loadProfile();
loadAchievements();
loadAwards();
loadPublications();
loadEvents();
