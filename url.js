const DISTRACTIONS = ['youtube.com', 'reddit.com', 'x.com', 'twitter.com', 'instagram.com', 'facebook.com', 'tiktok.com', 'twitch.tv', 'netflix.com'];
const PAGES = { 'new-tab': 'New Tab', workspaces: 'Workspaces', tools: 'Tools', passwords: 'Passwords', bench: 'Calculators', ports: 'Localhost & Ports', bookmarks: 'Bookmarks', settings: 'Settings' };
const HOME = 'caliber://new-tab';

// Returns the internal page name for a caliber:// URL, otherwise null.
function pageOf(url) {
  const m = /^caliber:\/\/([a-z-]+)/i.exec(url || '');
  if (!m) return null;
  return Object.hasOwn(PAGES, m[1].toLowerCase()) ? m[1].toLowerCase() : 'new-tab';
}

// Search engines the address bar can use.
const ENGINES = {
  google: { name: 'Google', url: 'https://www.google.com/search?q=' },
  bing: { name: 'Bing', url: 'https://www.bing.com/search?q=' },
  brave: { name: 'Brave Search', url: 'https://search.brave.com/search?q=' },
  duckduckgo: { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
  startpage: { name: 'Startpage', url: 'https://www.startpage.com/sp/search?query=' },
  kagi: { name: 'Kagi', url: 'https://kagi.com/search?q=' },
  perplexity: { name: 'Perplexity', url: 'https://www.perplexity.ai/search?q=' },
};
const searchURL = (text, engine) => (ENGINES[engine] || ENGINES.google).url + encodeURIComponent(text);
// A web address Windows passed on the command line, when Caliber is the default browser.
const urlFromArgs = (argv) => argv.slice(1).find((a) => /^https?:\/\//i.test(a)) || '';

function toURL(input, engine) {
  const s = String(input).trim();
  if (!s) return '';
  if (pageOf(s)) return `caliber://${pageOf(s)}`;
  if (/^:?\d{2,5}$/.test(s)) return `http://localhost:${s.replace(':', '')}`; // "3000" -> dev server
  if (/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/.*)?$/i.test(s)) return `http://${s}`;
  if (/^https?:\/\//i.test(s)) return s;
  if (!/\s/.test(s) && /^[^/]+\.[a-z]{2,}(:\d+)?(\/.*)?$/i.test(s)) return `https://${s}`;
  return searchURL(s, engine);
}

function isDistraction(url) {
  try {
    const host = new URL(url).hostname;
    return DISTRACTIONS.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

if (typeof module !== 'undefined') module.exports = { ENGINES, searchURL, urlFromArgs, toURL, isDistraction, pageOf, PAGES, HOME };
