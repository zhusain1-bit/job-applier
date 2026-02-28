// popup.js

// ── Default empty profile ──────────────────────────────────────────────────
const DEFAULT_PROFILE = {
  personal: {
    firstName: '', lastName: '', middleName: '',
    email: '', phone: '', phoneDeviceType: '',
    address1: '', address2: '',
    city: '', state: '', zip: '', country: '',
    linkedin: '', website: '', github: '',
    availableDate: '', salary: '', referral: '',
    workAuthorized: '', requireSponsorship: '', diverseCandidate: '',
  },
  summary: '',
  skills: [],
  experience: [],
  education: [],
  eeo: {
    gender: '', genderAtBirth: '', ethnicity: '', race: '',
    disability: '', veteran: '', lgbtq: '', militaryExperience: '',
  },
};

// ── State ──────────────────────────────────────────────────────────────────
let profile        = structuredClone(DEFAULT_PROFILE);
let history        = [];
let savedMappings  = {}; // { "Phone Device Type": { type: "profile", key: "phoneDeviceType" } | { type: "value", value: "..." } }
let unmatchedFields = []; // [{ label: "Phone Device Type", seen: 1 }]

// ── Storage helpers ────────────────────────────────────────────────────────
function loadAll() {
  return new Promise(resolve => {
    chrome.storage.local.get(['profile', 'history', 'savedMappings', 'unmatchedFields'], data => {
      if (data.profile)         profile         = data.profile;
      if (data.history)         history         = data.history;
      if (data.savedMappings)   savedMappings   = data.savedMappings;
      if (data.unmatchedFields) unmatchedFields = data.unmatchedFields;
      resolve();
    });
  });
}
function saveAll() {
  return new Promise(resolve => {
    chrome.storage.local.set({ profile, history, savedMappings, unmatchedFields }, resolve);
  });
}

// ── Tabs ───────────────────────────────────────────────────────────────────
document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('panel-' + btn.dataset.tab).classList.add('active');
    if (btn.dataset.tab === 'fields') renderFieldsPanel();
  });
});

// ── APPLY panel ────────────────────────────────────────────────────────────
document.getElementById('autofill-btn').addEventListener('click', async () => {
  const btn    = document.getElementById('autofill-btn');
  const status = document.getElementById('fill-status');

  btn.disabled    = true;
  btn.textContent = 'Filling…';
  status.className   = 'status-box';
  status.textContent = 'Working…';

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const results = await chrome.tabs.sendMessage(tab.id, {
      action: 'autofill',
      profile,
      customMappings: savedMappings,
    });

    // Collect newly discovered unmatched fields
    if (results.unmatched && results.unmatched.length > 0) {
      results.unmatched.forEach(label => {
        if (savedMappings[label]) return; // already mapped
        const existing = unmatchedFields.find(u => u.label === label);
        if (existing) {
          existing.seen++;
        } else {
          unmatchedFields.push({ label, seen: 1 });
        }
      });
      await saveAll();
    }

    if (results && results.filled > 0) {
      const unmatchedCount = (results.unmatched || []).filter(l => !savedMappings[l]).length;
      status.className   = 'status-box success';
      status.textContent = `✓ Filled ${results.filled} field(s). ${results.skipped} skipped.` +
        (unmatchedCount > 0 ? ` ${unmatchedCount} unmatched — check the Fields tab.` : '');
    } else {
      status.className   = 'status-box warn';
      status.textContent = 'No matching fields found on this page. Make sure you\'re on a job application form.';
    }
  } catch (e) {
    status.className   = 'status-box error';
    status.textContent = 'Could not connect to this page. Try refreshing the tab.';
  }

  btn.disabled    = false;
  btn.textContent = '⚡ Autofill This Page';
});

document.getElementById('log-app-btn').addEventListener('click', async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    const parts         = tab.title.replace(/\s*[-|–—]\s*/g, '|').split('|');
    const guessedTitle   = parts[0]?.trim() || '';
    const guessedCompany = parts[1]?.trim() || '';

    const id = Date.now().toString(36);
    history.unshift({
      id,
      company: guessedCompany,
      title:   guessedTitle,
      url:     tab.url,
      date:    new Date().toISOString().slice(0, 10),
      status:  'applied',
    });
    await saveAll();
    renderHistory();

    const status = document.getElementById('fill-status');
    status.className   = 'status-box success';
    status.textContent = `✓ Logged: "${guessedTitle}" at "${guessedCompany}"`;
  } catch (e) {
    const status = document.getElementById('fill-status');
    status.className   = 'status-box error';
    status.textContent = 'Could not log application.';
  }
});

// ── PROFILE panel ──────────────────────────────────────────────────────────
function loadProfileUI() {
  const p = profile.personal || {};
  document.getElementById('p-firstName').value          = p.firstName          || '';
  document.getElementById('p-lastName').value           = p.lastName           || '';
  document.getElementById('p-middleName').value         = p.middleName         || '';
  document.getElementById('p-email').value              = p.email              || '';
  document.getElementById('p-phone').value              = p.phone              || '';
  document.getElementById('p-phoneDeviceType').value    = p.phoneDeviceType    || '';
  document.getElementById('p-address1').value           = p.address1           || '';
  document.getElementById('p-address2').value           = p.address2           || '';
  document.getElementById('p-city').value               = p.city               || '';
  document.getElementById('p-state').value              = p.state              || '';
  document.getElementById('p-zip').value                = p.zip                || '';
  document.getElementById('p-country').value            = p.country            || '';
  document.getElementById('p-linkedin').value           = p.linkedin           || '';
  document.getElementById('p-website').value            = p.website            || '';
  document.getElementById('p-github').value             = p.github             || '';
  document.getElementById('p-availableDate').value      = p.availableDate      || '';
  document.getElementById('p-salary').value             = p.salary             || '';
  document.getElementById('p-referral').value           = p.referral           || '';
  document.getElementById('p-workAuthorized').value     = p.workAuthorized     || '';
  document.getElementById('p-requireSponsorship').value = p.requireSponsorship || '';
  document.getElementById('p-diverseCandidate').value   = p.diverseCandidate   || '';
  document.getElementById('p-summary').value            = profile.summary      || '';

  renderSkillTags(profile.skills || []);
  renderExpCards(profile.experience || []);
  renderEduCards(profile.education || []);

  const e = profile.eeo || {};
  document.getElementById('p-gender').value             = e.gender             || '';
  document.getElementById('p-genderAtBirth').value      = e.genderAtBirth      || '';
  document.getElementById('p-ethnicity').value          = e.ethnicity          || '';
  document.getElementById('p-race').value               = e.race               || '';
  document.getElementById('p-disability').value         = e.disability         || '';
  document.getElementById('p-veteran').value            = e.veteran            || '';
  document.getElementById('p-lgbtq').value              = e.lgbtq              || '';
  document.getElementById('p-militaryExperience').value = e.militaryExperience || '';
}

function readProfileUI() {
  profile.personal = {
    firstName:          document.getElementById('p-firstName').value.trim(),
    lastName:           document.getElementById('p-lastName').value.trim(),
    middleName:         document.getElementById('p-middleName').value.trim(),
    email:              document.getElementById('p-email').value.trim(),
    phone:              document.getElementById('p-phone').value.trim(),
    phoneDeviceType:    document.getElementById('p-phoneDeviceType').value,
    address1:           document.getElementById('p-address1').value.trim(),
    address2:           document.getElementById('p-address2').value.trim(),
    city:               document.getElementById('p-city').value.trim(),
    state:              document.getElementById('p-state').value.trim(),
    zip:                document.getElementById('p-zip').value.trim(),
    country:            document.getElementById('p-country').value.trim(),
    linkedin:           document.getElementById('p-linkedin').value.trim(),
    website:            document.getElementById('p-website').value.trim(),
    github:             document.getElementById('p-github').value.trim(),
    availableDate:      document.getElementById('p-availableDate').value.trim(),
    salary:             document.getElementById('p-salary').value.trim(),
    referral:           document.getElementById('p-referral').value.trim(),
    workAuthorized:     document.getElementById('p-workAuthorized').value,
    requireSponsorship: document.getElementById('p-requireSponsorship').value,
    diverseCandidate:   document.getElementById('p-diverseCandidate').value,
  };
  profile.summary = document.getElementById('p-summary').value.trim();
  profile.eeo = {
    gender:             document.getElementById('p-gender').value,
    genderAtBirth:      document.getElementById('p-genderAtBirth').value,
    ethnicity:          document.getElementById('p-ethnicity').value,
    race:               document.getElementById('p-race').value,
    disability:         document.getElementById('p-disability').value,
    veteran:            document.getElementById('p-veteran').value,
    lgbtq:              document.getElementById('p-lgbtq').value,
    militaryExperience: document.getElementById('p-militaryExperience').value,
  };
}

document.getElementById('save-profile').addEventListener('click', async () => {
  readProfileUI();
  await saveAll();
  const confirm = document.getElementById('save-confirm');
  confirm.style.display = 'block';
  setTimeout(() => { confirm.style.display = 'none'; }, 1800);
});

// ── Skills tag input ───────────────────────────────────────────────────────
function renderSkillTags(skills) {
  const container = document.getElementById('skills-container');
  const input     = document.getElementById('skills-input');
  [...container.children].forEach(c => { if (c !== input) c.remove(); });

  skills.forEach(skill => {
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.innerHTML = `${skill} <span class="tag-remove" data-skill="${skill}">×</span>`;
    container.insertBefore(tag, input);
  });

  container.querySelectorAll('.tag-remove').forEach(btn => {
    btn.addEventListener('click', () => {
      profile.skills = (profile.skills || []).filter(s => s !== btn.dataset.skill);
      renderSkillTags(profile.skills);
    });
  });
}

document.getElementById('skills-container').addEventListener('click', () => {
  document.getElementById('skills-input').focus();
});

document.getElementById('skills-input').addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ',') {
    e.preventDefault();
    const val = e.target.value.trim().replace(/,$/, '');
    if (val && !(profile.skills || []).includes(val)) {
      profile.skills = [...(profile.skills || []), val];
      renderSkillTags(profile.skills);
    }
    e.target.value = '';
  }
  if (e.key === 'Backspace' && !e.target.value) {
    profile.skills = (profile.skills || []).slice(0, -1);
    renderSkillTags(profile.skills);
  }
});

// ── Experience cards ───────────────────────────────────────────────────────
function expCardHTML(exp, idx) {
  return `
    <div class="card" data-exp-idx="${idx}">
      <div class="card-title">Experience ${idx + 1}</div>
      <button class="remove-btn" data-remove-exp="${idx}">×</button>
      <div class="field-row"><label>Company</label>   <input class="exp-company"   value="${esc(exp.company)}" /></div>
      <div class="field-row"><label>Title</label>     <input class="exp-title"     value="${esc(exp.title)}" /></div>
      <div class="field-row"><label>Location</label>  <input class="exp-location"  value="${esc(exp.location)}" placeholder="City, State" /></div>
      <div class="field-row"><label>Start</label>     <input class="exp-startDate" value="${esc(exp.startDate)}" placeholder="YYYY-MM" /></div>
      <div class="field-row"><label>End</label>       <input class="exp-endDate"   value="${esc(exp.endDate)}" placeholder="YYYY-MM or present" ${exp.currentlyWorking ? 'disabled' : ''} /></div>
      <div class="field-row">
        <label>Current</label>
        <label style="display:flex;align-items:center;gap:6px;color:#e2e8f0;padding-top:3px;cursor:pointer">
          <input type="checkbox" class="exp-current" ${exp.currentlyWorking ? 'checked' : ''} />
          Currently working here
        </label>
      </div>
      <div class="field-row"><label>Description</label><textarea class="exp-desc" rows="3">${esc(exp.description)}</textarea></div>
    </div>`;
}

function renderExpCards(exps) {
  const list = document.getElementById('exp-list');
  list.innerHTML = exps.map(expCardHTML).join('');
  bindExpListeners();
}

function bindExpListeners() {
  document.querySelectorAll('[data-remove-exp]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.removeExp);
      profile.experience.splice(idx, 1);
      renderExpCards(profile.experience);
    });
  });

  document.querySelectorAll('[data-exp-idx]').forEach(card => {
    const idx = parseInt(card.dataset.expIdx);
    const bind = (sel, field) => {
      card.querySelector(sel)?.addEventListener('input', e => {
        if (!profile.experience[idx]) return;
        profile.experience[idx][field] = e.target.value;
      });
    };
    bind('.exp-company',   'company');
    bind('.exp-title',     'title');
    bind('.exp-location',  'location');
    bind('.exp-startDate', 'startDate');
    bind('.exp-endDate',   'endDate');
    bind('.exp-desc',      'description');

    card.querySelector('.exp-current')?.addEventListener('change', e => {
      if (!profile.experience[idx]) return;
      profile.experience[idx].currentlyWorking = e.target.checked;
      const endInput = card.querySelector('.exp-endDate');
      if (e.target.checked) {
        endInput.value = 'present';
        endInput.disabled = true;
        profile.experience[idx].endDate = 'present';
      } else {
        endInput.disabled = false;
      }
    });
  });
}

document.getElementById('add-exp').addEventListener('click', () => {
  profile.experience.push({ company: '', title: '', location: '', startDate: '', endDate: 'present', currentlyWorking: false, description: '' });
  renderExpCards(profile.experience);
});

// ── Education cards ────────────────────────────────────────────────────────
function eduCardHTML(edu, idx) {
  return `
    <div class="card" data-edu-idx="${idx}">
      <div class="card-title">Education ${idx + 1}</div>
      <button class="remove-btn" data-remove-edu="${idx}">×</button>
      <div class="field-row"><label>School</label>      <input class="edu-school"      value="${esc(edu.school)}" /></div>
      <div class="field-row"><label>Degree</label>      <input class="edu-degree"      value="${esc(edu.degree)}" /></div>
      <div class="field-row"><label>Major</label>       <input class="edu-major"       value="${esc(edu.major)}" /></div>
      <div class="field-row"><label>Grad Date</label>   <input class="edu-gradDate"    value="${esc(edu.gradDate)}" placeholder="e.g. May 2027" /></div>
      <div class="field-row"><label>Grad Year</label>   <input class="edu-gradYear"    value="${esc(edu.gradYear)}" placeholder="YYYY" /></div>
      <div class="field-row"><label>GPA</label>         <input class="edu-gpa"         value="${esc(edu.gpa)}" /></div>
      <div class="field-row"><label>Student Orgs</label><input class="edu-studentOrgs" value="${esc(edu.studentOrgs)}" placeholder="e.g. Finance Club" /></div>
    </div>`;
}

function renderEduCards(edus) {
  const list = document.getElementById('edu-list');
  list.innerHTML = edus.map(eduCardHTML).join('');
  bindEduListeners();
}

function bindEduListeners() {
  document.querySelectorAll('[data-remove-edu]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.removeEdu);
      profile.education.splice(idx, 1);
      renderEduCards(profile.education);
    });
  });

  document.querySelectorAll('[data-edu-idx]').forEach(card => {
    const idx = parseInt(card.dataset.eduIdx);
    const bind = (sel, field) => {
      card.querySelector(sel)?.addEventListener('input', e => {
        if (!profile.education[idx]) return;
        profile.education[idx][field] = e.target.value;
      });
    };
    bind('.edu-school',      'school');
    bind('.edu-degree',      'degree');
    bind('.edu-major',       'major');
    bind('.edu-gradDate',    'gradDate');
    bind('.edu-gradYear',    'gradYear');
    bind('.edu-gpa',         'gpa');
    bind('.edu-studentOrgs', 'studentOrgs');
  });
}

document.getElementById('add-edu').addEventListener('click', () => {
  profile.education.push({ school: '', degree: '', major: '', gradDate: '', gradYear: '', gpa: '', studentOrgs: '' });
  renderEduCards(profile.education);
});

// ── HISTORY panel ──────────────────────────────────────────────────────────
const STATUSES    = ['applied', 'interview', 'offer', 'rejected'];
const NEXT_STATUS = { applied: 'interview', interview: 'offer', offer: 'rejected', rejected: 'applied' };

function renderHistory() {
  const list = document.getElementById('app-list');
  if (!history.length) {
    list.innerHTML = '<div class="empty-state">No applications logged yet.</div>';
    return;
  }

  list.innerHTML = history.map(app => `
    <div class="app-item">
      <div class="app-info">
        <div class="app-title" title="${esc(app.title)}">${esc(app.title) || '(untitled)'}</div>
        <div class="app-meta">${esc(app.company) || '—'}  ·  ${app.date}</div>
      </div>
      <span class="status-badge status-${app.status}" data-id="${app.id}" title="Click to cycle status">
        ${app.status}
      </span>
    </div>
  `).join('');

  list.querySelectorAll('.status-badge').forEach(badge => {
    badge.addEventListener('click', async () => {
      const app = history.find(a => a.id === badge.dataset.id);
      if (!app) return;
      app.status = NEXT_STATUS[app.status] || 'applied';
      await saveAll();
      renderHistory();
    });
  });
}

// ── FIELDS panel ────────────────────────────────────────────────────────────

// All known profile fields and their human-readable labels (for fuzzy matching + dropdown)
const PROFILE_FIELD_DEFS = [
  { key: 'firstName',          label: 'First Name' },
  { key: 'lastName',           label: 'Last Name' },
  { key: 'middleName',         label: 'Middle Name' },
  { key: 'email',              label: 'Email' },
  { key: 'phone',              label: 'Phone' },
  { key: 'phoneDeviceType',    label: 'Phone Type' },
  { key: 'address1',           label: 'Address Line 1' },
  { key: 'address2',           label: 'Address Line 2' },
  { key: 'city',               label: 'City' },
  { key: 'state',              label: 'State' },
  { key: 'zip',                label: 'ZIP Code' },
  { key: 'country',            label: 'Country' },
  { key: 'linkedin',           label: 'LinkedIn' },
  { key: 'website',            label: 'Website' },
  { key: 'github',             label: 'GitHub' },
  { key: 'availableDate',      label: 'Available Date' },
  { key: 'salary',             label: 'Salary' },
  { key: 'referral',           label: 'Referral Source' },
  { key: 'summary',            label: 'Summary' },
  { key: 'workAuthorized',     label: 'Work Authorized' },
  { key: 'requireSponsorship', label: 'Require Sponsorship' },
  { key: 'diverseCandidate',   label: 'Diverse Candidate' },
  { key: 'gender',             label: 'Gender' },
  { key: 'genderAtBirth',      label: 'Gender at Birth' },
  { key: 'ethnicity',          label: 'Ethnicity' },
  { key: 'race',               label: 'Race' },
  { key: 'disability',         label: 'Disability' },
  { key: 'veteran',            label: 'Veteran Status' },
  { key: 'lgbtq',              label: 'LGBTQ+' },
  { key: 'militaryExperience', label: 'Military Experience' },
];

// Jaccard word-overlap similarity — e.g. "Phone Device Type" vs "Phone Type" → 0.67
function labelSimilarity(a, b) {
  const words = s => s.toLowerCase().replace(/[^a-z0-9]/g, ' ').split(/\s+/).filter(Boolean);
  const wa = new Set(words(a));
  const wb = new Set(words(b));
  const inter = [...wa].filter(w => wb.has(w)).length;
  const union = new Set([...wa, ...wb]).size;
  return union === 0 ? 0 : inter / union;
}

// Returns the profile key most similar to a page field label, or null if below threshold
function suggestProfileKey(fieldLabel) {
  let best = null, bestScore = 0.39;
  for (const def of PROFILE_FIELD_DEFS) {
    const score = labelSimilarity(fieldLabel, def.label);
    if (score > bestScore) { bestScore = score; best = def.key; }
  }
  return best;
}

function renderFieldsPanel() {
  const pendingList = document.getElementById('fields-unmatched-list');
  const mappedList  = document.getElementById('fields-mapped-list');
  const mappedSection = document.getElementById('fields-mapped-section');

  // ── Pending (unmatched, not yet mapped) ────────────────────────────────
  const pending = unmatchedFields.filter(u => !savedMappings[u.label]);

  if (!pending.length) {
    pendingList.innerHTML = '<div class="empty-state" style="padding:16px 0">No unmatched fields yet.<br>Click Autofill or Scan to discover them.</div>';
  } else {
    pendingList.innerHTML = pending.map(u => {
      const suggestedKey   = suggestProfileKey(u.label);
      const suggestedLabel = suggestedKey ? PROFILE_FIELD_DEFS.find(d => d.key === suggestedKey)?.label : null;
      const optionsHTML = PROFILE_FIELD_DEFS.map(d =>
        `<option value="${d.key}" ${d.key === suggestedKey ? 'selected' : ''}>${esc(d.label)}</option>`
      ).join('');

      return `
        <div class="field-item" data-label="${esc(u.label)}">
          <div class="field-item-top">
            <span class="field-item-label">${esc(u.label)}</span>
            <button class="field-dismiss-btn" data-label="${esc(u.label)}" title="Dismiss">✕</button>
          </div>
          ${suggestedLabel ? `<div class="field-suggestion">Fuzzy match: <strong>${esc(suggestedLabel)}</strong></div>` : '<div class="field-suggestion no-match">No close match found — map manually or enter a value</div>'}
          <div class="field-item-controls">
            <select class="field-map-select" data-label="${esc(u.label)}">
              <option value="">— map to profile field —</option>
              ${optionsHTML}
              <option value="__custom__">Custom fixed value…</option>
            </select>
            <input class="field-custom-input" placeholder="type value here" style="display:none" />
            <button class="field-save-btn" data-label="${esc(u.label)}">Save</button>
          </div>
        </div>`;
    }).join('');

    // Toggle custom input visibility
    pendingList.querySelectorAll('.field-map-select').forEach(sel => {
      sel.addEventListener('change', () => {
        const customInput = sel.closest('.field-item').querySelector('.field-custom-input');
        customInput.style.display = sel.value === '__custom__' ? 'block' : 'none';
      });
    });

    // Save mapping
    pendingList.querySelectorAll('.field-save-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const label       = btn.dataset.label;
        const item        = btn.closest('.field-item');
        const sel         = item.querySelector('.field-map-select');
        const customInput = item.querySelector('.field-custom-input');

        if (sel.value === '__custom__') {
          const val = customInput.value.trim();
          if (!val) { customInput.style.border = '1px solid #f87171'; return; }
          savedMappings[label] = { type: 'value', value: val };
        } else if (sel.value) {
          savedMappings[label] = { type: 'profile', key: sel.value };
        } else {
          sel.style.border = '1px solid #f87171';
          return;
        }

        await saveAll();
        renderFieldsPanel();
      });
    });

    // Dismiss (remove from unmatched list without mapping)
    pendingList.querySelectorAll('.field-dismiss-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        unmatchedFields = unmatchedFields.filter(u => u.label !== btn.dataset.label);
        await saveAll();
        renderFieldsPanel();
      });
    });
  }

  // ── Saved mappings ──────────────────────────────────────────────────────
  const mappedEntries = Object.entries(savedMappings);
  if (!mappedEntries.length) {
    mappedSection.style.display = 'none';
  } else {
    mappedSection.style.display = 'block';
    mappedList.innerHTML = mappedEntries.map(([label, mapping]) => {
      const dest = mapping.type === 'profile'
        ? PROFILE_FIELD_DEFS.find(d => d.key === mapping.key)?.label || mapping.key
        : `"${mapping.value}"`;
      return `
        <div class="mapped-item">
          <span class="mapped-label">${esc(label)}</span>
          <span class="mapped-arrow">→</span>
          <span class="mapped-dest">${esc(dest)}</span>
          <button class="mapped-remove" data-label="${esc(label)}" title="Remove mapping">×</button>
        </div>`;
    }).join('');

    mappedList.querySelectorAll('.mapped-remove').forEach(btn => {
      btn.addEventListener('click', async () => {
        delete savedMappings[btn.dataset.label];
        await saveAll();
        renderFieldsPanel();
      });
    });
  }
}

document.getElementById('fields-scan-btn').addEventListener('click', async () => {
  const btn = document.getElementById('fields-scan-btn');
  btn.textContent = 'Scanning…';
  btn.disabled    = true;

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const res   = await chrome.tabs.sendMessage(tab.id, {
      action:        'scanFields',
      profile,
      customMappings: savedMappings,
    });

    let added = 0;
    (res.unmatched || []).forEach(({ label }) => {
      if (savedMappings[label]) return;
      const existing = unmatchedFields.find(u => u.label === label);
      if (!existing) { unmatchedFields.push({ label, seen: 1 }); added++; }
      else existing.seen++;
    });

    await saveAll();
    renderFieldsPanel();

    const matched   = (res.matched   || []).length;
    const unmatched = (res.unmatched || []).length;
    btn.textContent = `✓ ${matched} matched, ${unmatched} unmatched`;
    setTimeout(() => { btn.textContent = '🔍 Scan This Page\'s Fields'; }, 3000);
  } catch (e) {
    btn.textContent = 'Could not scan — try refreshing';
    setTimeout(() => { btn.textContent = '🔍 Scan This Page\'s Fields'; }, 3000);
  }

  btn.disabled = false;
});

// ── Utility ────────────────────────────────────────────────────────────────
function esc(str) {
  return (str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ── Init ───────────────────────────────────────────────────────────────────
loadAll().then(() => {
  loadProfileUI();
  renderHistory();
});
