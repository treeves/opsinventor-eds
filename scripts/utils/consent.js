/*
 * Cookie consent (vanilla-cookieconsent v3, MIT — vendored in /deps/cookieconsent).
 *
 * Analytics (GA4 + Microsoft Clarity) only load after the visitor accepts the
 * "analytics" category. To stay off the critical path, the library itself is only
 * fetched when it is actually needed:
 *   - first visit / expired or outdated consent → load library, show banner
 *   - returning visitor with a stored choice → read the cookie, no library download
 *   - "Cookie preferences" clicked → load library on demand, open preferences
 */
import { getConfig, loadStyle } from '../ak.js';

const COOKIE_NAME = 'cc_cookie';
// Bump to re-prompt every visitor (e.g. after adding a new tracking tool).
const REVISION = 1;
const ANALYTICS = 'analytics';
const PREFS_HASH = '#cookie-preferences';
const PREFS_TRIGGER = `[data-cookie-preferences], a[href$="${PREFS_HASH}"]`;

let analyticsLoaded = false;
let consentLib;

function loadAnalytics() {
  if (analyticsLoaded) return;
  analyticsLoaded = true;
  import('./analytics.js');
  import('./clarity.js');
}

function revokeAnalytics() {
  // Tell already-running tags to stop writing cookies; the page reloads right after.
  window.gtag?.('consent', 'update', { analytics_storage: 'denied' });
  window.clarity?.('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
}

function applyConsent(categories = []) {
  if (categories.includes(ANALYTICS)) loadAnalytics();
}

/**
 * Reads the choice the library stored, without loading the library.
 * Returns null when there is no valid, current consent.
 */
export function getStoredConsent() {
  const entry = document.cookie.split('; ').find((c) => c.startsWith(`${COOKIE_NAME}=`));
  if (!entry) return null;
  try {
    const value = JSON.parse(decodeURIComponent(entry.slice(COOKIE_NAME.length + 1)));
    if (!Array.isArray(value?.categories) || value.revision !== REVISION) return null;
    if (value.expirationTime && value.expirationTime < Date.now()) return null;
    return value;
  } catch {
    return null;
  }
}

/*
 * The banner appears after the page's real content, so it must never be the
 * largest text block on screen or it becomes the LCP element (seen on the mobile
 * home page). LCP measures each block-level text element separately, so the copy
 * is rendered as short display:block lines (see .cc-line in styles/consent.css).
 * Keep each line to two rows on a 360px phone (~11k px²): the smallest LCP on the
 * site today is a ~17k px² paragraph on /contact.
 */
const bannerLines = [
  'Google Analytics and Microsoft Clarity show which pages get read.',
  'They only run if you say yes.',
  'Change your mind any time under <strong>Cookie preferences</strong> in the footer.',
];

const translation = {
  consentModal: {
    label: 'Cookie consent',
    title: 'Cookies, briefly.',
    description: bannerLines.map((line) => `<span class="cc-line">${line}</span>`).join(' '),
    acceptAllBtn: 'Accept all',
    acceptNecessaryBtn: 'Reject all',
    showPreferencesBtn: 'Manage preferences',
  },
  preferencesModal: {
    title: 'Cookie preferences',
    acceptAllBtn: 'Accept all',
    acceptNecessaryBtn: 'Reject all',
    savePreferencesBtn: 'Save preferences',
    closeIconLabel: 'Close',
    sections: [
      {
        description: 'Choose which optional tools can run on this site. Your choice is stored in your browser and applies to every page.',
      },
      {
        title: 'Strictly necessary <span class="pm__badge">Always on</span>',
        description: 'Remembers your cookie choice and a few display settings so the site works as expected. These can’t be switched off.',
        linkedCategory: 'necessary',
        cookieTable: {
          caption: 'Strictly necessary storage',
          headers: { name: 'Name', duration: 'Duration', description: 'Purpose' },
          body: [
            { name: COOKIE_NAME, duration: '6–12 months', description: 'Stores your cookie choices.' },
          ],
        },
      },
      {
        title: 'Analytics',
        description: 'Google Analytics 4 measures which pages are visited and how people arrive. Microsoft Clarity records heatmaps and session replays that show where pages are confusing. Neither is used for advertising on this site.',
        linkedCategory: ANALYTICS,
        cookieTable: {
          caption: 'Analytics cookies',
          headers: { name: 'Name', duration: 'Duration', description: 'Purpose' },
          body: [
            { name: '_ga', duration: '2 years', description: 'Google Analytics: distinguishes visitors.' },
            { name: '_ga_*', duration: '2 years', description: 'Google Analytics: keeps session state.' },
            { name: '_clck', duration: '1 year', description: 'Microsoft Clarity: keeps a visitor ID.' },
            { name: '_clsk', duration: '1 day', description: 'Microsoft Clarity: links page views into one session.' },
          ],
        },
      },
    ],
  },
};

const ccConfig = {
  revision: REVISION,
  autoClearCookies: true,
  hideFromBots: true,
  respectGpc: true,
  cookie: {
    name: COOKIE_NAME,
    // Re-ask sooner when someone only accepted the essentials.
    expiresAfterDays: (acceptType) => (acceptType === 'all' ? 365 : 182),
  },
  guiOptions: {
    consentModal: {
      layout: 'box wide',
      position: 'bottom left',
      equalWeightButtons: true,
      flipButtons: false,
    },
    preferencesModal: {
      layout: 'box',
      equalWeightButtons: true,
      flipButtons: false,
    },
  },
  categories: {
    necessary: { enabled: true, readOnly: true },
    [ANALYTICS]: {
      autoClear: {
        cookies: [{ name: /^_ga/ }, { name: '_gid' }, { name: /^_cl(ck|sk)$/ }],
        reloadPage: true,
      },
    },
  },
  onConsent: ({ cookie }) => applyConsent(cookie.categories),
  onChange: ({ cookie, changedCategories }) => {
    if (!changedCategories.includes(ANALYTICS)) return;
    if (cookie.categories.includes(ANALYTICS)) loadAnalytics();
    else revokeAnalytics();
  },
  language: {
    default: 'en',
    translations: { en: translation },
  },
};

function loadConsentLib() {
  if (!consentLib) {
    const { codeBase } = getConfig();
    consentLib = Promise.all([
      import('../../deps/cookieconsent/cookieconsent.esm.js'),
      loadStyle(`${codeBase}/deps/cookieconsent/cookieconsent.css`),
      loadStyle(`${codeBase}/styles/consent.css`),
    ]).then(async ([cc]) => {
      await cc.run(ccConfig);
      return cc;
    });
  }
  return consentLib;
}

export async function showCookiePreferences() {
  const cc = await loadConsentLib();
  cc.showPreferences();
}

export default function initConsent() {
  document.addEventListener('click', (e) => {
    if (!e.target.closest(PREFS_TRIGGER)) return;
    e.preventDefault();
    showCookiePreferences();
  });

  // Deep link: /any-page#cookie-preferences opens the preferences modal.
  if (window.location.hash === PREFS_HASH) {
    showCookiePreferences();
    return;
  }

  const stored = getStoredConsent();
  if (stored) {
    applyConsent(stored.categories);
    return;
  }
  loadConsentLib();
}
