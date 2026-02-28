// background.js — Service worker (minimal; all logic is in content.js + popup.js)

chrome.runtime.onInstalled.addListener(() => {
  // Seed with empty profile/history if not already set
  chrome.storage.local.get(['profile', 'history'], data => {
    const updates = {};
    if (!data.profile) {
      updates.profile = {
        personal: {
          firstName: '', lastName: '', email: '', phone: '',
          city: '', state: '', zip: '', country: '',
          linkedin: '', website: '', github: '',
          availableDate: '', salary: '', referral: '',
        },
        summary: '',
        skills: [],
        experience: [],
        education: [],
      };
    }
    if (!data.history) updates.history = [];
    if (Object.keys(updates).length) chrome.storage.local.set(updates);
  });
});
