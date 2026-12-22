// Validates the JSON content and the bubble compositions. Runs before every build.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const problems = [];
const fail = (where, what) => problems.push(`${where}: ${what}`);

const categories = read('src/data/categories.json');
const layouts = read('src/data/layouts.json');
const { showPlaceholders } = read('src/data/settings.json');
const shown = (p) => !p.hidden && (showPlaceholders || !p.isPlaceholder);
const keysOf = (file, pattern) => new Set([...readFileSync(join(root, file), 'utf8').matchAll(pattern)].map((m) => m[1]));
const productIcons = keysOf('src/icons/products.tsx', /^ {2}'?([\w-]+)'?: \($/gm);
const categoryIcons = keysOf('src/icons/categories.tsx', /^ {2}'?([\w-]+)'?: \($/gm);
const lineSource = readFileSync(join(root, 'src/icons/line.tsx'), 'utf8').split('lineIcons')[1].split('};')[0];
const lineIcons = new Set([...lineSource.matchAll(/'?([\w-]+)'?: [A-Z]/g)].map((m) => m[1]));
const templates = new Set(['phone', 'city', 'process', 'data', 'ai', 'media', 'scene']);
const scenes = keysOf('src/templates/scenes/index.tsx', /^ {2}(\w+): [A-Z]\w+,$/gm);
const screens = keysOf('src/templates/screens/index.tsx', /^ {2}(\w+): [A-Z]\w+,$/gm);

/* ---- products ---- */
const ids = new Set();
const perCategory = {};
for (const category of categories) {
  if (!categoryIcons.has(category.icon)) fail(category.id, `unknown category icon "${category.icon}"`);
  const dir = `src/data/products/${category.id}`;
  const files = existsSync(join(root, dir)) ? readdirSync(join(root, dir)).filter((f) => f.endsWith('.json')) : [];
  perCategory[category.id] = 0;
  for (const file of files) {
    const where = `${category.id}/${file}`;
    const p = read(`${dir}/${file}`);
    if (ids.has(p.id)) fail(where, `duplicate id "${p.id}"`);
    ids.add(p.id);
    if (shown(p)) perCategory[category.id]++;
    if (p.categoryId !== category.id) fail(where, `categoryId is "${p.categoryId}"`);
    for (const key of ['id', 'title', 'subtitle', 'description', 'icon', 'template', 'sections', 'highlights', 'metrics', 'images', 'videos', 'sceneConfig', 'order'])
      if (p[key] === undefined || p[key] === '') fail(where, `"${key}" is missing`);
    if (typeof p.isPlaceholder !== 'boolean') fail(where, '"isPlaceholder" must be true or false');
    if (!productIcons.has(p.icon)) fail(where, `unknown icon "${p.icon}"`);
    if (!templates.has(p.template)) fail(where, `unknown template "${p.template}"`);
    if (!p.sections?.length || p.sections.length > 5) fail(where, 'needs 1 to 5 stations');
    if (p.title.length > 28) fail(where, 'title is longer than 28 characters and will be too small to read');
    const icons = [...p.highlights, ...p.sections, ...p.sections.flatMap((s) => [...(s.highlights ?? []), ...(s.config?.steps ?? []), ...(s.config?.sources ?? [])]), ...(p.sceneConfig.steps ?? []), ...(p.sceneConfig.sources ?? []), ...(p.sceneConfig.places ?? [])];
    for (const { icon } of icons) if (!lineIcons.has(icon)) fail(where, `unknown line icon "${icon}"`);
    const sectionIds = new Set();
    for (const s of p.sections) {
      if (sectionIds.has(s.id)) fail(where, `duplicate station id "${s.id}"`);
      sectionIds.add(s.id);
      const view = s.view ?? p.template;
      const config = { ...(s.view && s.view !== p.template ? {} : p.sceneConfig), ...s.config };
      if (!templates.has(view)) fail(where, `station "${s.id}" uses unknown view "${view}"`);
      if (view === 'phone' && config.screen === 'shots' && !(config.shots?.length && config.shots.every((x) => x.src && x.alt))) fail(where, `station "${s.id}" needs shots, each with "src" and "alt"`);
      if (view === 'phone' && !screens.has(config.screen)) fail(where, `station "${s.id}" has unknown phone screen "${config.screen}"`);
      if (view === 'scene' && !scenes.has(config.scene)) fail(where, `station "${s.id}" uses unknown scene "${config.scene}"`);
      for (const { icon } of [...(config.targets ?? []), ...(config.pillars ?? []), ...(config.skills ?? []), ...(config.chips ?? [])]) if (!lineIcons.has(icon)) fail(where, `unknown line icon "${icon}"`);
      for (const src of [config.desktop, config.mobile]) if (src && !existsSync(join(root, 'public', src))) fail(where, `missing file "${src}"`);
      if (view === 'process' && !config.steps?.length) fail(where, `station "${s.id}" has no steps`);
      if (view === 'city' && !config.places?.length) fail(where, `station "${s.id}" has no places`);
      if (view === 'data') {
        if (!p.metrics.length) fail(where, `station "${s.id}" shows data but the product has no metrics`);
        if (config.variant === 'compare' && p.metrics.some((m) => m.before === undefined)) fail(where, 'a comparison needs "before" on every metric');
        if (config.variant === 'trend' && !p.metrics[0]?.series) fail(where, 'a trend needs "series" on the first metric');
      }
    }
    for (const m of p.metrics) if (typeof m.isPlaceholder !== 'boolean') fail(where, `metric "${m.label}" does not say whether it is sample data`);
    if (!p.isPlaceholder && !p.sourcePresentation) fail(where, 'real content must name its sourcePresentation');
    const media = [p.sceneConfig, ...p.sections.map((s) => s.config ?? {})].flatMap((c) => [...(c.shots ?? []), ...(c.items ?? [])].map((x) => x.src).concat(c.src)).filter(Boolean);
    for (const src of [...p.images, ...p.videos, ...media]) if (!/^https?:/.test(src) && !existsSync(join(root, 'public', src))) fail(where, `file not found: public/${src}`);
  }
}
const largest = Math.max(...Object.values(layouts).map((l) => l.length));
for (const [id, n] of Object.entries(perCategory)) {
  if (n === 0) fail(id, 'has no products');
  if (n > largest) fail(id, `has ${n} products, the largest composition holds ${largest}`);
}

/* ---- compositions: circles, names and streams must not meet, also while floating ---- */
const FLOAT_X = 11;
const FLOAT_Y = 17;
const at = ([a, b, c, d], t) => {
  const u = 1 - t;
  return [0, 1].map((k) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k]);
};
/** Same geometry as src/animations/curves.ts */
function stream(s) {
  const S = [960, 278];
  const E = [s.x, s.y - s.r];
  const M = s.via;
  const dx = E[0] - S[0];
  const dy = E[1] - S[1];
  const steep = Math.min(1, Math.abs(dy) / (Math.abs(dx) + 1));
  const tl = Math.hypot(dx * 0.8, dy * steep) || 1;
  const ux = (dx * 0.8) / tl;
  const uy = (dy * steep) / tl;
  const first = Math.hypot(M[0] - S[0], M[1] - S[1]) * 0.4;
  const last = Math.hypot(E[0] - M[0], E[1] - M[1]);
  const c1 = [S, [S[0] + (M[0] - S[0]) * 0.22, S[1] + 30 + (M[1] - S[1]) * 0.32], [M[0] - ux * first, M[1] - uy * first], M];
  const c2 = [M, [M[0] + ux * last * 0.36, M[1] + uy * last * 0.36], [E[0], E[1] - Math.min(130, last * 0.42)], E];
  return [c1, c2].flatMap((c) => Array.from({ length: 40 }, (_, i) => at(c, i / 39)));
}
/** Names wrap to two lines above about 290 pixels. */
const label = (s) => {
  const wide = (s.name ?? 'x'.repeat(16)).length * 17.2;
  const half = Math.min(290, wide) / 2;
  return { l: s.x - half, r: s.x + half, t: s.y + s.r + 8, b: s.y + s.r + (wide > 290 ? 94 : 58) };
};
const real = Object.fromEntries(
  categories.map((c) => {
    const dir = join(root, 'src/data/products', c.id);
    const names = readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8'))).filter(shown).sort((a, b) => a.order - b.order);
    // Same choice as layoutFor() in src/data/index.ts
    const byCount = ['', 'one', 'two', 'three', 'four', 'five-a', 'six', 'seven', 'eight', 'nine'][names.length];
    const layout = layouts[c.layout]?.length === names.length ? c.layout : layouts[`${byCount}-${c.id}`] ? `${byCount}-${c.id}` : byCount;
    return [`${c.id} (${layout})`, (layouts[layout] ?? []).slice(0, names.length).map((s, i) => ({ ...s, name: names[i].title }))];
  }),
);
const gapToBox = ([x, y], b) => Math.hypot(Math.max(b.l - x, 0, x - b.r), Math.max(b.t - y, 0, y - b.b));
for (const [name, slots] of Object.entries({ ...layouts, ...real })) {
  slots.forEach((a, i) => {
    const la = label(a);
    if (a.x - a.r < 110 || a.x + a.r > 1810 || la.b + FLOAT_Y > 990) fail(name, `slot ${i} leaves the safe area`);
    slots.forEach((b, j) => {
      if (i === j) return;
      if (i < j && Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r + FLOAT_Y * 2) fail(name, `circles ${i} and ${j} can touch`);
      if (gapToBox([a.x, a.y], label(b)) < a.r + 14) fail(name, `circle ${i} is too close to the name of ${j}`);
      const lb = label(b);
      if (i < j && la.l < lb.r && lb.l < la.r && la.t - 20 < lb.b && lb.t - 20 < la.b) fail(name, `names ${i} and ${j} can touch`);
      for (const p of stream(a)) {
        if (Math.hypot(p[0] - b.x, p[1] - b.y) < b.r + FLOAT_X + 8) return fail(name, `stream ${i} crosses circle ${j}`);
        if (gapToBox(p, lb) < 10) return fail(name, `stream ${i} crosses the name of ${j}`);
      }
    });
  });
}

if (problems.length) {
  console.error(`${problems.length} content problems:\n` + problems.map((p) => `  - ${p}`).join('\n'));
  process.exit(1);
}
console.log(`Content OK: ${Object.values(perCategory).reduce((a, b) => a + b, 0)} products shown of ${ids.size}, in ${categories.length} categories, ${Object.keys(layouts).length} compositions.`);
