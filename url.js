const DISTRACTIONS = ['youtube.com', 'reddit.com', 'x.com', 'twitter.com', 'instagram.com', 'facebook.com', 'tiktok.com', 'twitch.tv', 'netflix.com'];
const PAGES = { 'new-tab': 'New Tab', workspaces: 'Workspaces', pinout: 'Pinout Reference', bench: 'Bench Utilities', ports: 'Localhost & Ports', bookmarks: 'Bookmarks', settings: 'Settings' };
const HOME = 'caliber://new-tab';

// Returns the internal page name for a caliber:// URL, otherwise null.
function pageOf(url) {
  const m = /^caliber:\/\/([a-z-]+)/i.exec(url || '');
  if (!m) return null;
  return Object.hasOwn(PAGES, m[1].toLowerCase()) ? m[1].toLowerCase() : 'new-tab';
}

function toURL(input) {
  const s = String(input).trim();
  if (!s) return '';
  if (pageOf(s)) return `caliber://${pageOf(s)}`;
  if (/^:?\d{2,5}$/.test(s)) return `http://localhost:${s.replace(':', '')}`; // "3000" -> dev server
  if (/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/.*)?$/i.test(s)) return `http://${s}`;
  if (/^https?:\/\//i.test(s)) return s;
  if (!/\s/.test(s) && /^[^/]+\.[a-z]{2,}(:\d+)?(\/.*)?$/i.test(s)) return `https://${s}`;
  return `https://duckduckgo.com/?q=${encodeURIComponent(s)}`;
}

function isDistraction(url) {
  try {
    const host = new URL(url).hostname;
    return DISTRACTIONS.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

module.exports = { toURL, isDistraction, pageOf, PAGES, HOME };
