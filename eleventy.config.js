export default function (cfg) {
  cfg.addPassthroughCopy('src/assets');
  // video clips are served as they are; photos are resized by src/_data/gallery.js instead
  cfg.addPassthroughCopy({ 'src/media/*.{mp4,mov,webm,m4v,MP4,MOV,WEBM,M4V}': 'media' });
  cfg.addPassthroughCopy({ 'src/media/posters': 'media/posters' });
  cfg.addFilter('ytId', (u = '') => String(u).match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/)?.[1] ?? '');
  cfg.addGlobalData('built', () => new Date().toISOString());
  const london = (iso, opts) => new Date(iso).toLocaleString('en-GB', { timeZone: 'Europe/London', ...opts });
  cfg.addFilter('when', (iso) => iso ? london(iso, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' UK' : 'not yet');
  cfg.addFilter('date', (iso) => iso ? london(iso, { day: 'numeric', month: 'short', year: 'numeric' }) : '');
  cfg.addFilter('ago', (iso) => {
    const m = Math.round((Date.now() - Date.parse(iso)) / 6e4);
    return m < 60 ? `${Math.max(1, m)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
  });

  // Season totals worked out from the match list, so only matches ever need typing in
  cfg.addFilter('season', (matches = []) => {
    const bat = matches.filter((m) => m.runs != null);
    const outs = bat.filter((m) => !m.notOut).length;
    const runs = bat.reduce((s, m) => s + m.runs, 0);
    const best = bat.reduce((b, m) => (m.runs > b.runs ? m : b), { runs: -1 });
    const bowl = matches.filter((m) => m.wickets != null);
    const wkts = bowl.reduce((s, m) => s + m.wickets, 0);
    const conceded = bowl.reduce((s, m) => s + (m.conceded || 0), 0);
    const bestB = bowl.reduce((b, m) => (m.wickets > b.wickets || (m.wickets === b.wickets && (m.conceded || 0) < (b.conceded ?? 1e9)) ? m : b), { wickets: -1 });
    return {
      matches: matches.length, runs, outs,
      average: outs ? (runs / outs).toFixed(1) : (runs ? `${runs}*` : '-'),
      highest: best.runs >= 0 ? `${best.runs}${best.notOut ? '*' : ''}` : '-',
      fifties: bat.filter((m) => m.runs >= 50).length,
      wickets: wkts, bowlAvg: wkts ? (conceded / wkts).toFixed(1) : '-',
      bestBowling: bestB.wickets >= 0 ? `${bestB.wickets}/${bestB.conceded ?? 0}` : '-',
      catches: matches.reduce((s, m) => s + (m.catches || 0), 0),
    };
  });
  cfg.addFilter('daysTo', (iso) => Math.max(0, Math.ceil((Date.parse(iso) - Date.now()) / 864e5)));
  return { dir: { input: 'src', output: '_site' } };
}
