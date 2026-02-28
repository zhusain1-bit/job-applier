// content.js — Autofill logic injected into every page

// Maps profile keys to patterns that match field name/id/placeholder/label text
const FIELD_MAP = {
  // Personal
  firstName:          /\b(first[\s_-]?name|fname|given[\s_-]?name)\b/i,
  lastName:           /\b(last[\s_-]?name|lname|family[\s_-]?name|surname)\b/i,
  middleName:         /\b(middle[\s_-]?name|mname|middle[\s_-]?initial)\b/i,
  fullName:           /\b(full[\s_-]?name|your[\s_-]?name)\b/i,
  email:              /\b(e[\s_-]?mail)\b/i,
  phone:              /\b(phone|telephone|mobile|cell)\b/i,
  address1:           /\b(address[\s_-]?line[\s_-]?1|street[\s_-]?address|address[\s_-]?1)\b/i,
  address2:           /\b(address[\s_-]?line[\s_-]?2|apartment|apt[\s._]|suite|unit[\s_-]?number)\b/i,
  city:               /\b(city|town|municipality)\b/i,
  state:              /\b(state|province|region)\b/i,
  zip:                /\b(zip|postal[\s_-]?code|postcode)\b/i,
  country:            /\b(country|nation)\b/i,
  linkedin:           /\b(linkedin)\b/i,
  website:            /\b(website|portfolio|personal[\s_-]?site|url)\b/i,
  github:             /\b(github)\b/i,
  summary:            /\b(summary|objective|about[\s_-]?you|cover[\s_-]?letter|tell[\s_-]?us)\b/i,

  // Application questions
  workAuthorized:     /\b(authorized[\s_-]?to[\s_-]?work|legal[\s_-]?right|right[\s_-]?to[\s_-]?work|work[\s_-]?authorization|eligible[\s_-]?to[\s_-]?work|evidence[\s_-]?of[\s_-]?your[\s_-]?legal)\b/i,
  requireSponsorship: /\b(require[\s_-]?sponsor|visa[\s_-]?sponsor|employment[\s_-]?visa|immigration[\s_-]?sponsor)\b/i,
  diverseCandidate:   /\b(diverse[\s_-]?candidate|how[\s_-]?do[\s_-]?you[\s_-]?identify|identify[\s_-]?yourself|diversity[\s_-]?self)\b/i,
  workedBefore:       /\b(worked[\s_-]?(for|at).*before|previously[\s_-]?work|former[\s_-]?employee|past[\s_-]?employ)\b/i,
  familyMember:       /\b(family[\s_-]?member.*work|relative.*employ|immediate[\s_-]?family)\b/i,

  // Experience (indexed — e.g. exp_0_company, exp_1_title)
  exp_company:        /\b(company|employer|organization|workplace)\b/i,
  exp_title:          /\b(job[\s_-]?title|title|position|role)\b/i,
  exp_location:       /\b(location|city[\s_-]?state|work[\s_-]?location|job[\s_-]?location)\b/i,
  exp_start:          /\b(start[\s_-]?date|from[\s_-]?date|begin)\b/i,
  exp_end:            /\b(end[\s_-]?date|to[\s_-]?date|until)\b/i,
  exp_desc:           /\b(description|responsibilities|duties|accomplishments|what[\s_-]?did)\b/i,

  // Education
  edu_school:         /\b(school|university|college|institution)\b/i,
  edu_degree:         /\b(degree|qualification|certificate)\b/i,
  edu_major:          /\b(major|field[\s_-]?of[\s_-]?study|concentration|area[\s_-]?of[\s_-]?study)\b/i,
  edu_gradDate:       /\b(graduation[\s_-]?date|grad[\s_-]?date|expected[\s_-]?graduation|intended[\s_-]?graduation)\b/i,
  edu_gpa:            /\b(gpa|grade[\s_-]?point|grade)\b/i,
  edu_gradYear:       /\b(graduation|grad[\s_-]?year|class[\s_-]?of|year[\s_-]?of)\b/i,
  edu_studentOrgs:    /\b(student[\s_-]?org|extracurricular|clubs|campus[\s_-]?activities)\b/i,

  // Misc
  skills:             /\b(skills|technologies|tools|competencies)\b/i,
  salary:             /\b(salary|compensation|pay[\s_-]?expectation|desired[\s_-]?salary)\b/i,
  startDate:          /\b(available|start[\s_-]?date|earliest[\s_-]?start|when[\s_-]?can)\b/i,
  referral:           /\b(referral|referred|how[\s_-]?did[\s_-]?you[\s_-]?hear|source)\b/i,

  // EEO / Demographic — genderAtBirth must appear before gender
  genderAtBirth:      /\b(gender[\s_-]?at[\s_-]?birth|sex[\s_-]?assigned|birth[\s_-]?sex|assigned[\s_-]?at[\s_-]?birth)\b/i,
  gender:             /\b(gender|sex)\b/i,
  ethnicity:          /\b(hispanic|latino|ethnicity|ethnic[\s_-]?origin)\b/i,
  race:               /\b(race|racial)\b/i,
  disability:         /\b(disab|section[\s-]?503|disability[\s_-]?status)\b/i,
  veteran:            /\b(veteran|vet[\s_-]?status|military[\s_-]?status|protected[\s_-]?veteran)\b/i,
  lgbtq:              /\b(lgbtq|lgbt\+?|sexual[\s_-]?orientation)\b/i,
  militaryExperience: /\b(military[\s_-]?experience|armed[\s_-]?forces[\s_-]?service|current[\s_-]?or[\s_-]?former[\s_-]?military)\b/i,
};

// Returns a string representation of text associated with a field element
function getFieldContext(el) {
  const parts = [];
  if (el.name)        parts.push(el.name);
  if (el.id)          parts.push(el.id);
  if (el.placeholder) parts.push(el.placeholder);
  if (el.className)   parts.push(el.className);

  // Look for a nearby <label>
  if (el.id) {
    const label = document.querySelector(`label[for="${el.id}"]`);
    if (label) parts.push(label.textContent);
  }
  // Look for parent label
  const parentLabel = el.closest('label');
  if (parentLabel) parts.push(parentLabel.textContent);
  // Look for adjacent text
  const prev = el.previousElementSibling;
  if (prev) parts.push(prev.textContent);

  return parts.join(' ');
}

// Resolves which profile value to use for a given field element
function resolveValue(el, profile) {
  const ctx = getFieldContext(el);

  for (const [key, pattern] of Object.entries(FIELD_MAP)) {
    if (!pattern.test(ctx)) continue;

    if (key === 'firstName')          return profile.personal?.firstName || '';
    if (key === 'lastName')           return profile.personal?.lastName || '';
    if (key === 'middleName')         return profile.personal?.middleName || '';
    if (key === 'fullName')           return [profile.personal?.firstName, profile.personal?.lastName].filter(Boolean).join(' ');
    if (key === 'email')              return profile.personal?.email || '';
    if (key === 'phone')              return profile.personal?.phone || '';
    if (key === 'address1')           return profile.personal?.address1 || '';
    if (key === 'address2')           return profile.personal?.address2 || '';
    if (key === 'city')               return profile.personal?.city || '';
    if (key === 'state')              return profile.personal?.state || '';
    if (key === 'zip')                return profile.personal?.zip || '';
    if (key === 'country')            return profile.personal?.country || '';
    if (key === 'linkedin')           return profile.personal?.linkedin || '';
    if (key === 'website')            return profile.personal?.website || '';
    if (key === 'github')             return profile.personal?.github || '';
    if (key === 'summary')            return profile.summary || '';
    if (key === 'skills')             return (profile.skills || []).join(', ');
    if (key === 'salary')             return profile.personal?.salary || '';
    if (key === 'startDate')          return profile.personal?.availableDate || '';
    if (key === 'referral')           return profile.personal?.referral || '';

    // Application questions
    if (key === 'workAuthorized')     return profile.personal?.workAuthorized || '';
    if (key === 'requireSponsorship') return profile.personal?.requireSponsorship || '';
    if (key === 'diverseCandidate')   return profile.personal?.diverseCandidate || '';
    if (key === 'workedBefore')       return 'No';
    if (key === 'familyMember')       return 'No';

    // EEO
    if (key === 'genderAtBirth')      return profile.eeo?.genderAtBirth || '';
    if (key === 'gender')             return profile.eeo?.gender || '';
    if (key === 'ethnicity')          return profile.eeo?.ethnicity || '';
    if (key === 'race')               return profile.eeo?.race || '';
    if (key === 'disability')         return profile.eeo?.disability || '';
    if (key === 'veteran')            return profile.eeo?.veteran || '';
    if (key === 'lgbtq')              return profile.eeo?.lgbtq || '';
    if (key === 'militaryExperience') return profile.eeo?.militaryExperience || '';

    // Experience fields — try to figure out index from field name/id
    if (key.startsWith('exp_')) {
      const idx = guessIndex(ctx);
      const exp = (profile.experience || [])[idx];
      if (!exp) return '';
      if (key === 'exp_company')  return exp.company || '';
      if (key === 'exp_title')    return exp.title || '';
      if (key === 'exp_location') return exp.location || '';
      if (key === 'exp_start')    return exp.startDate || '';
      if (key === 'exp_end')      return exp.endDate || '';
      if (key === 'exp_desc')     return exp.description || '';
    }

    // Education fields
    if (key.startsWith('edu_')) {
      const idx = guessIndex(ctx);
      const edu = (profile.education || [])[idx];
      if (!edu) return '';
      if (key === 'edu_school')      return edu.school || '';
      if (key === 'edu_degree')      return edu.degree || '';
      if (key === 'edu_major')       return edu.major || '';
      if (key === 'edu_gradDate')    return edu.gradDate || '';
      if (key === 'edu_gpa')         return edu.gpa || '';
      if (key === 'edu_gradYear')    return edu.gradYear || '';
      if (key === 'edu_studentOrgs') return edu.studentOrgs || '';
    }
  }
  return null; // no match
}

// Tries to extract an array index from a field's context (e.g. "employer_2" → 1)
function guessIndex(ctx) {
  const match = ctx.match(/[_\-\s](\d+)[_\-\s]?/);
  if (match) return parseInt(match[1], 10) - 1; // assume 1-based
  return 0;
}

// Fills a single input/textarea/select element
function fillField(el, value) {
  if (!value) return false;

  const tag = el.tagName.toLowerCase();
  const type = (el.type || '').toLowerCase();

  if (type === 'file' || type === 'submit' || type === 'button' || type === 'hidden') return false;

  if (tag === 'select') {
    // Try to find a matching option
    const lower = value.toLowerCase();
    for (const opt of el.options) {
      if (opt.text.toLowerCase().includes(lower) || opt.value.toLowerCase().includes(lower)) {
        el.value = opt.value;
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      }
    }
    return false;
  }

  if (tag === 'textarea' || tag === 'input') {
    // Use native setter to trigger React/Vue/Angular onChange
    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
      tag === 'textarea' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype,
      'value'
    )?.set;
    if (nativeInputValueSetter) {
      nativeInputValueSetter.call(el, value);
    } else {
      el.value = value;
    }
    el.dispatchEvent(new Event('input',  { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.dispatchEvent(new Event('blur',   { bubbles: true }));
    return true;
  }

  return false;
}

// Extracts likely job-relevant keywords from the page text
function extractKeywords() {
  const stopWords = new Set([
    'the','and','for','are','but','not','you','all','can','her','was','one',
    'our','out','had','has','have','him','his','how','its','may','new','now',
    'old','see','two','way','who','boy','did','get','him','let','put','say',
    'she','too','use','with','that','this','they','will','from','been','were',
    'your','into','than','then','when','what','some','more','also','about',
    'would','there','their','these','those','which','while','where','other',
    'after','could','years','role','work','team','position','job','candidate',
    'experience','skills','required','preferred','ability','strong','good',
    'company','must','including','such','well','provide','ensure','support',
    'responsibilities','qualifications','requirements','salary','benefits',
  ]);

  const text = document.body.innerText;
  const words = text.match(/\b[A-Z][a-zA-Z+#.]{2,}\b/g) || [];

  const freq = {};
  for (const w of words) {
    const lw = w.toLowerCase();
    if (!stopWords.has(lw) && w.length >= 3) {
      freq[w] = (freq[w] || 0) + 1;
    }
  }

  // Return top keywords sorted by frequency
  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 40)
    .map(([word]) => word);
}

// ── EEO radio-button handling ────────────────────────────────────────────────

// Keywords that identify the radio option text for each profile value
const EEO_MATCHERS = {
  genderAtBirth: {
    'Male':              ['male'],
    'Female':            ['female'],
    'Intersex':          ['intersex'],
    'Prefer Not to Say': ['prefer', 'decline', 'wish'],
  },
  gender: {
    'Man':               ['man', 'male'],
    'Woman':             ['woman', 'female'],
    'Non-binary':        ['non-binary', 'nonbinary', 'non binary', 'gender non'],
    'Prefer Not to Say': ['prefer', 'decline', 'wish', 'self-identify'],
  },
  ethnicity: {
    'Not Hispanic or Latino': ['not hispanic', 'not of hispanic'],
    'Hispanic or Latino':     ['hispanic or latino'],
    'Prefer Not to Say':      ['prefer', 'decline', 'wish'],
  },
  race: {
    'Asian':                                     ['asian'],
    'White':                                     ['white'],
    'Black or African American':                 ['black', 'african american'],
    'American Indian or Alaska Native':          ['american indian', 'alaska native'],
    'Native Hawaiian or Other Pacific Islander': ['native hawaiian', 'pacific islander'],
    'Two or More Races':                         ['two or more'],
    'Prefer Not to Say':                         ['prefer', 'decline', 'wish'],
  },
  disability: {
    'Yes':               ['have a disability', 'i have a'],
    'No':                ["don't have", 'do not have', 'i do not'],
    'Prefer Not to Say': ['prefer', 'decline', 'wish'],
  },
  veteran: {
    'Not a Protected Veteran': ['not a protected', 'am not a protected'],
    'Protected Veteran':       ['identify as', 'one or more of the class'],
    'Prefer Not to Say':       ['prefer', 'decline', 'wish'],
  },
  lgbtq: {
    'No':                ['do not self', 'no, i do not', 'not lgbtq', 'no, i am not', 'i do not identify as lgbtq'],
    'Yes':               ['yes, i self', 'yes, i do', 'i am lgbtq', 'i identify as lgbtq'],
    'Prefer Not to Say': ['prefer', 'decline', 'wish'],
  },
  militaryExperience: {
    'No':                ['no current', 'no military', 'have not served', 'no service', 'no current or former'],
    'Active':            ['active duty', 'currently serving'],
    'Veteran':           ['veteran', 'former military', 'former service', 'separated'],
    'Prefer Not to Say': ['prefer', 'decline', 'wish'],
  },
  workAuthorized: {
    'Yes': ['yes', 'i can', 'i am authorized', 'i will be able', 'i do'],
    'No':  ['no', 'i cannot', 'i am not', 'i will not'],
  },
  requireSponsorship: {
    'No':  ['no', 'i will not', 'i do not require', 'i do not need'],
    'Yes': ['yes', 'i will', 'i require', 'i need'],
  },
  workedBefore: {
    'No':  ['no'],
    'Yes': ['yes'],
  },
  familyMember: {
    'No':  ['no'],
    'Yes': ['yes'],
  },
  diverseCandidate: {
    'I identify as a diverse candidate':         ['identify as a diverse', 'diverse candidate', 'i am a diverse'],
    'I do not identify as a diverse candidate':  ['do not identify', 'not a diverse', 'i do not identify'],
    'Prefer Not to Say':                         ['prefer', 'decline', 'wish'],
  },
};

// Patterns that identify what EEO/application category a radio group belongs to
// Order matters: more-specific patterns must come before general ones (e.g. genderAtBirth before gender)
const EEO_GROUP_PATTERNS = {
  genderAtBirth:      /\b(gender[\s_-]?at[\s_-]?birth|sex[\s_-]?assigned|birth[\s_-]?sex|assigned[\s_-]?at[\s_-]?birth)\b/i,
  gender:             /\b(gender|sex)\b/i,
  ethnicity:          /\b(hispanic|latino|ethnicity)\b/i,
  race:               /\b(race)\b/i,
  disability:         /\b(disab|section[\s-]?503)\b/i,
  veteran:            /\b(veteran|protected[\s-]?veteran|military[\s-]?status)\b/i,
  lgbtq:              /\b(lgbtq|lgbt\+?|sexual[\s_-]?orientation)\b/i,
  militaryExperience: /\b(military[\s_-]?experience|current[\s_-]?or[\s_-]?former[\s_-]?military|armed[\s_-]?forces[\s_-]?service)\b/i,
  workAuthorized:     /\b(authorized[\s_-]?to[\s_-]?work|legal[\s_-]?right|right[\s_-]?to[\s_-]?work|work[\s_-]?authorization|evidence[\s_-]?of[\s_-]?your[\s_-]?legal)\b/i,
  requireSponsorship: /\b(require[\s_-]?sponsor|visa[\s_-]?sponsor|employment[\s_-]?visa)\b/i,
  workedBefore:       /\b(worked[\s_-]?(for|at).*before|previously[\s_-]?employed|former[\s_-]?employee)\b/i,
  familyMember:       /\b(family[\s_-]?member.*work|relative.*employ|immediate[\s_-]?family)\b/i,
  diverseCandidate:   /\b(diverse[\s_-]?candidate|how[\s_-]?do[\s_-]?you[\s_-]?identify|identify[\s_-]?yourself)\b/i,
};

// Returns the visible label text for a single radio input
function getRadioOptionLabel(radio) {
  if (radio.id) {
    try {
      const lbl = document.querySelector(`label[for="${CSS.escape(radio.id)}"]`);
      if (lbl) return lbl.textContent.trim();
    } catch (_) {}
  }
  const parentLabel = radio.closest('label');
  if (parentLabel) return parentLabel.textContent.trim();
  let sib = radio.nextSibling;
  while (sib) {
    const text = sib.textContent?.trim();
    if (text) return text;
    sib = sib.nextSibling;
  }
  return radio.value || '';
}

// Returns the question text associated with a radio group
function getRadioGroupContext(firstRadio) {
  const fieldset = firstRadio.closest('fieldset');
  if (fieldset) {
    const legend = fieldset.querySelector('legend');
    if (legend) return legend.textContent.trim();
  }
  const group = firstRadio.closest('[role="group"]');
  if (group) {
    const ariaLabel = group.getAttribute('aria-label');
    if (ariaLabel) return ariaLabel;
    const labelId = group.getAttribute('aria-labelledby');
    if (labelId) {
      const el = document.getElementById(labelId);
      if (el) return el.textContent.trim();
    }
  }
  return firstRadio.name || '';
}

// Returns the profile value for a given EEO/application category
function getValueForCategory(category, profile) {
  const eeo      = profile.eeo     || {};
  const personal = profile.personal || {};
  const eeoKeys  = ['genderAtBirth', 'gender', 'ethnicity', 'race', 'disability', 'veteran', 'lgbtq', 'militaryExperience'];
  if (eeoKeys.includes(category))          return eeo[category] || '';
  if (category === 'workAuthorized')        return personal.workAuthorized || '';
  if (category === 'requireSponsorship')    return personal.requireSponsorship || '';
  if (category === 'diverseCandidate')      return personal.diverseCandidate || '';
  if (category === 'workedBefore')          return 'No';
  if (category === 'familyMember')          return 'No';
  return '';
}

// Finds and checks the correct radio option for each EEO/application category
function fillEEORadios(profile) {
  let filled = 0;

  // Collect radio groups by name attribute
  const groups = {};
  document.querySelectorAll('input[type="radio"]').forEach(radio => {
    const key = radio.name;
    if (!key) return;
    if (!groups[key]) groups[key] = [];
    groups[key].push(radio);
  });

  for (const radios of Object.values(groups)) {
    const groupCtx = getRadioGroupContext(radios[0]).toLowerCase();

    // Determine which category this group represents
    let category = null;
    for (const [cat, pattern] of Object.entries(EEO_GROUP_PATTERNS)) {
      if (pattern.test(groupCtx)) { category = cat; break; }
    }
    if (!category) continue;

    const profileValue = getValueForCategory(category, profile);
    if (!profileValue) continue;

    const keywords = EEO_MATCHERS[category]?.[profileValue] || [];
    if (!keywords.length) continue;

    // Find the radio option whose label contains one of the keywords
    for (const radio of radios) {
      const label = getRadioOptionLabel(radio).toLowerCase();
      if (keywords.some(kw => label.includes(kw))) {
        if (!radio.checked) {
          radio.checked = true;
          radio.dispatchEvent(new MouseEvent('click', { bubbles: true }));
          radio.dispatchEvent(new Event('change', { bubbles: true }));
        }
        filled++;
        break;
      }
    }
  }

  return filled;
}

// Listen for messages from the popup
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.action === 'autofill') {
    const profile = msg.profile;
    const fields = document.querySelectorAll('input, textarea, select');
    let filled = 0;
    let skipped = 0;

    fields.forEach(el => {
      const value = resolveValue(el, profile);
      if (value !== null) {
        const ok = fillField(el, value);
        ok ? filled++ : skipped++;
      }
    });

    filled += fillEEORadios(profile);

    sendResponse({ filled, skipped, total: fields.length });
  }

  if (msg.action === 'getKeywords') {
    sendResponse({ keywords: extractKeywords(), url: location.href, title: document.title });
  }

  return true; // keep channel open for async
});
