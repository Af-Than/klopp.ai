// Downloads openly licensed photos from Wikimedia Commons: npm run images, then npm run seed.
// Photos are representative, not the exact (fictional) products. Check them and CREDITS.md.
import { mkdir, writeFile } from 'node:fs/promises';

const SEARCHES = {
  'soundcraft-pro-wireless-anc-headphones': 'wireless headphones',
  'keyforge-75-mechanical-keyboard': 'mechanical keyboard',
  'lumendock-7-in-1-usb-c-hub': 'USB hub',
  'voltpulse-20000mah-65w-power-bank': 'power bank',
  'clearview-1080p-autofocus-webcam': 'webcam',
  'glidepoint-ergonomic-vertical-mouse': 'vertical mouse',
  'brewmaster-gooseneck-electric-kettle': 'gooseneck kettle',
  'castcraft-cast-iron-skillet-26cm': 'cast iron skillet',
  'pureair-hepa-13-desk-air-purifier': 'air purifier',
  'nordicweave-cotton-bath-towel-set': 'bath towels',
  'taskbeam-led-architect-desk-lamp': 'desk lamp',
  'designing-data-intensive-applications': 'server rack',
  'clean-architecture-craftsman-guide': 'stack of books',
  'the-pragmatic-programmer-20th': 'programming books',
  'atomic-habits-james-clear': 'open book',
  'deep-work-cal-newport': 'reading book desk',
  'everyday-crewneck-organic-cotton-tshirt': 'plain t-shirt',
  'commuter-28l-laptop-backpack': 'backpack',
  'trailstride-canvas-low-top-sneakers': 'canvas sneakers',
  'allweather-packable-windbreaker-jacket': 'windbreaker jacket',
  'merinoblend-ribbed-knit-beanie': 'knit cap',
  'gripcore-6mm-non-slip-yoga-mat': 'yoga mat',
  'insulated-steel-bottle-1l': 'stainless steel water bottle',
  'flexband-5-level-resistance-set': 'resistance band exercise',
  'speedskip-ball-bearing-jump-rope': 'jump rope',
  'irongrip-adjustable-hand-strengthener': 'hand gripper',
  'gridnote-a5-dotted-notebook': 'notebook stationery',
  'fineline-0-5mm-gel-pen-pack': 'gel pens',
  'deskmate-felt-wool-desk-mat': 'desk workspace',
  'alustand-foldable-laptop-riser': 'laptop stand',
};

const OUT = new URL('../../client/public/products/', import.meta.url);
const HEADERS = { 'User-Agent': 'KLOPP-student-project/1.0 (https://github.com/Af-Than/klopp.ai)' };
const ALLOWED = /^(CC0|Public domain|CC BY( |-SA |$))/i;
const plain = (html = '') => html.replace(/<[^>]*>/g, '').trim();

async function findPhoto(term) {
  const params = new URLSearchParams({
    action: 'query', format: 'json', generator: 'search', gsrnamespace: '6', gsrlimit: '10',
    gsrsearch: `filetype:bitmap ${term}`, prop: 'imageinfo', iiprop: 'url|mime|extmetadata', iiurlwidth: '800',
  });
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, { headers: HEADERS });
  if (!res.ok) throw new Error(`search returned ${res.status}`);
  const pages = Object.values((await res.json()).query?.pages ?? {}).sort((a, b) => a.index - b.index);
  return pages
    .map((page) => page.imageinfo?.[0])
    .find((info) => info?.mime === 'image/jpeg' && ALLOWED.test(info.extmetadata?.LicenseShortName?.value ?? ''));
}

await mkdir(OUT, { recursive: true });
const credits = ['# Photo credits (Wikimedia Commons)', ''];

for (const [slug, term] of Object.entries(SEARCHES)) {
  try {
    const info = await findPhoto(term);
    if (!info) throw new Error('no suitable photo');
    const res = await fetch(info.thumburl, { headers: HEADERS });
    if (!res.ok) throw new Error(`download returned ${res.status}`);
    await writeFile(new URL(`${slug}.jpg`, OUT), Buffer.from(await res.arrayBuffer()));
    const meta = info.extmetadata;
    credits.push(`- ${slug}: ${plain(meta.Artist?.value) || 'unknown'}, ${meta.LicenseShortName.value}, ${info.descriptionurl}`);
    console.log(`ok      ${slug}`);
  } catch (error) {
    console.log(`skipped ${slug}: ${error.message}`);
  }
  await new Promise((resolve) => setTimeout(resolve, 1000)); // be polite to the API
}

await writeFile(new URL('CREDITS.md', OUT), `${credits.join('\n')}\n`);
console.log('Done. Now run: npm run seed');
