// Loaded by scripts/utils/consent.js after consent, or by default in an opt-out region.
// Production hosts only, so preview traffic does not land in the reports.
const GA_ID = 'G-8HTDEY6V7P';
const PRODUCTION_HOSTS = new Set(['opsinventor.com', 'www.opsinventor.com']);

if (PRODUCTION_HOSTS.has(window.location.hostname)) {
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(script);

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  // No ads on this site.
  gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  gtag('js', new Date());
  gtag('config', GA_ID);
}
