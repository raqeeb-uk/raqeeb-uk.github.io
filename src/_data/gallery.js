// Photos & videos page. Drop files into src/media/ (on this Mac, or with GitHub's "Add file → Upload files")
// and they appear on the site at the next build. No list to edit.
//  - Name files like "2026-08-23 First fifty v Ealing.jpg": the date sorts them, the rest becomes the caption.
//  - Photos (jpg, png, webp) are resized to fast web sizes at build time.
//  - Short video clips (mp4, mov, webm, under about 25 MB) play straight on the page.
//  - Longer videos: upload to YouTube as "Unlisted" and add the link to src/_data/youtube.json.
import { readdir, access } from 'node:fs/promises';
import Image from '@11ty/eleventy-img';

const DIR = 'src/media';
const PHOTO = /\.(jpe?g|png|webp)$/i, VIDEO = /\.(mp4|mov|webm|m4v)$/i;

const caption = (f) => f.replace(/\.[^.]+$/, '').replace(/^\d{4}-\d{2}-\d{2}[ _-]*/, '').replace(/_+/g, ' ').trim();
const dateOf = (f) => f.match(/^(\d{4}-\d{2}-\d{2})/)?.[1] ?? '';

export default async function () {
  let files = [];
  try { files = (await readdir(DIR)).filter((f) => !f.startsWith('.')); } catch { return []; }
  const items = [];
  for (const f of files) {
    const base = { file: f, caption: caption(f), date: dateOf(f) };
    if (PHOTO.test(f)) {
      try {
        const m = await Image(`${DIR}/${f}`, { widths: [640, 1600], formats: ['webp', 'jpeg'], outputDir: '_site/media-img/', urlPath: '/media-img/' });
        items.push({ ...base, kind: 'photo', thumb: m.webp[0].url, full: m.webp[m.webp.length - 1].url, fallback: m.jpeg[0].url, w: m.webp[0].width, h: m.webp[0].height });
      } catch (e) { console.warn(`gallery: skipped ${f} (${e.message})`); } // e.g. iPhone HEIC: export as JPG
    } else if (VIDEO.test(f)) {
      // still frame for the preview: iPhone Safari shows nothing until play is pressed without one.
      // Made with ffmpeg into src/media/posters/<same name>.jpg; without it, ask the browser for the frame at 0.1s.
      const poster = `posters/${f.replace(/\.[^.]+$/, '')}.jpg`;
      const hasPoster = await access(`${DIR}/${poster}`).then(() => true, () => false);
      items.push({ ...base, kind: 'video', src: `/media/${encodeURIComponent(f)}${hasPoster ? '' : '#t=0.1'}`,
        poster: hasPoster ? `/media/posters/${encodeURIComponent(poster.slice(8))}` : '' });
    }
  }
  return items.sort((a, b) => b.date.localeCompare(a.date) || a.file.localeCompare(b.file));
}
