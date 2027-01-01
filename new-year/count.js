// Counts visits and steps in The Freckled Fork's own Google Analytics, the same tag as thefreckledfork.com.
// Only on the live page: not in the preview, not in tests, not in our own test browsers. The page works the same without it.
// Never pass in what a guest typed or picked (food, birth month, a name): Google forbids personal details, and the page promises it.
const TAG = 'GT-T565T79P';
const on = location.hostname === 'fortunes.thefreckledfork.com' && !navigator.webdriver;

function gtag() { window.dataLayer.push(arguments); } // Google reads the arguments object itself, not an array

if (on) {
  window.dataLayer = window.dataLayer || [];
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
  gtag('set', { allow_google_signals: false, allow_ad_personalization_signals: false });
  gtag('js', new Date());
  gtag('config', TAG);
  document.head.append(Object.assign(document.createElement('script'), { async: true, src: `https://www.googletagmanager.com/gtag/js?id=${TAG}` }));
}

export function count(event, details = {}) { if (on) gtag('event', event, details); }
