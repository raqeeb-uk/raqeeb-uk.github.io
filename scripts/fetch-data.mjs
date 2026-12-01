// Cricket and football headlines for the News page. Runs from the GitHub Action (daily) or `npm run data`.
// If a feed fails, the previous headlines are kept so the page is never empty.
import { readFile, writeFile } from 'node:fs/promises';

const OUT = new URL('../src/_data/news.json', import.meta.url);
const FEEDS = {
  cricket: [['BBC Sport', 'https://feeds.bbci.co.uk/sport/cricket/rss.xml'], ['ESPNcricinfo', 'https://www.espncricinfo.com/rss/content/story/feeds/0.xml']],
  football: [['BBC Sport', 'https://feeds.bbci.co.uk/sport/football/rss.xml']],
};
const decode = (s = '') => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, '')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
const tag = (xml, name) => decode(xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1]);

async function feed([source, url]) {
  const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (family site)' }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  const xml = await r.text();
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, it]) => ({
    source, title: tag(it, 'title'), link: tag(it, 'link').replace(/\?at_.*$/, ''), date: new Date(tag(it, 'pubDate')).toISOString(),
  })).filter((h) => h.title && h.link && !/\/(?:sounds|iplayer)\//.test(h.link));
}

let prev = {};
try { prev = JSON.parse(await readFile(OUT, 'utf8')); } catch {}
const out = { updated: new Date().toISOString() };
for (const [topic, list] of Object.entries(FEEDS)) {
  const got = (await Promise.all(list.map((f) => feed(f).catch((e) => { console.warn(e.message); return []; })))).flat();
  const seen = new Set();
  out[topic] = got.length ? got.sort((a, b) => b.date.localeCompare(a.date))
    .filter((h) => { const k = h.title.toLowerCase().replace(/[^a-z0-9]/g, ''); return !seen.has(k) && seen.add(k); }).slice(0, 24) : (prev[topic] ?? []);
  console.log(`${topic}: ${out[topic].length}`);
}
await writeFile(OUT, JSON.stringify(out, null, 2) + '\n');
