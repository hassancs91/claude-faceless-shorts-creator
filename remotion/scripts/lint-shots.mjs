// Static lint for shot compositions. Catches the defect classes that survive frame QA
// because they only exist in frames nobody thinks to dump — transitions and last seconds.
//   node scripts/lint-shots.mjs            # all shots
//   node scripts/lint-shots.mjs Short1Chess
// Exit code 1 if anything is reported, so it can gate a batch render.
import { readdirSync, readFileSync, statSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (name.endsWith('.tsx')) out.push(p);
  }
  return out;
}

// Split a shot into its component bodies. Two overlays only fight over a slot if they
// live in the SAME component — different scenes are different <Sequence>s.
function components(src) {
  const marks = [...src.matchAll(/^const\s+(\w+):\s*React\.FC/gm)];
  if (!marks.length) return [{ name: 'file', body: src }];
  return marks.map((m, i) => ({
    name: m[1],
    body: src.slice(m.index, i + 1 < marks.length ? marks[i + 1].index : src.length),
  }));
}

// --- rule 1: two timed overlays sharing one screen slot -----------------------
// A component with `at` but no `until` never leaves. A second one at the same x/y
// then draws silently ON TOP of the first instead of replacing it.
function slotCollisions(src) {
  const out = [];
  for (const { name, body } of components(src)) {
    for (const tag of ['StatChip', 'Stamp']) {
      const uses = body.match(new RegExp(`<${tag}[^>]*?/>`, 'gs')) ?? [];
      const slots = new Map();
      for (const u of uses) {
        const key = `${(u.match(/x=\{(-?\d+)\}/) ?? [, '?'])[1]},${(u.match(/y=\{(-?\d+)\}/) ?? [, '?'])[1]}`;
        if (!slots.has(key)) slots.set(key, []);
        slots.get(key).push({ at: Number((u.match(/at=\{(-?\d+)\}/) ?? [, 0])[1]), until: u.includes('until=') });
      }
      for (const [key, entries] of slots) {
        if (entries.length < 2) continue;
        entries.sort((a, b) => a.at - b.at);
        if (!entries.slice(0, -1).every((e) => e.until)) {
          out.push(`${name}: ${entries.length} <${tag}> share slot (x,y)=(${key}) and an earlier one has no \`until\` — it will draw underneath, not disappear`);
        }
      }
    }
  }
  return out;
}

// A Sequence's from/duration may be a named constant (`from={SHEET_FROM}`) rather than
// a literal. Resolve simple top-level `const NAME = NUMBER;` bindings; anything else
// (an expression) is left unresolved so it is excluded rather than mis-ranked.
function resolveNum(src, token) {
  if (/^\d+$/.test(token)) return Number(token);
  const m = src.match(new RegExp(`const\\s+${token}\\s*=\\s*(\\d+)\\s*;`));
  return m ? Number(m[1]) : null;
}

// Whichever <Sequence> mounts immediately before <LoopScene> is the one that must
// dissolve into it — it is not always named "MainScene" (short-16's WhyScene is a
// second board mounted after MainScene specifically to avoid reusing a stale one).
// Pick the mount whose from+duration lands closest to (and at or before) loopFrom.
function preLoopSequence(src, loopFrom) {
  const mounts = [...src.matchAll(/from=\{([\w.]+)\}\s+durationInFrames=\{([\w.]+)\}[^>]*>\s*<(\w+)/g)]
    .map((m) => ({ from: resolveNum(src, m[1]), dur: resolveNum(src, m[2]), name: m[3] }))
    .filter((m) => m.name !== 'LoopScene' && m.from !== null && m.dur !== null && m.from <= loopFrom);
  if (!mounts.length) return null;
  return mounts.reduce((best, m) => (m.from + m.dur > best.from + best.dur ? m : best));
}

// --- rule 2: crossfade windows that do not line up ----------------------------
// The outgoing scene must fade over EXACTLY the frames the incoming one fades in.
// Fade out too slowly and both are readable at once (two layers of text); too
// quickly and neither is opaque (the picture dips toward black).
function crossfade(src) {
  const loopFromM = src.match(/from=\{([\w.]+)\}[^>]*>\s*<LoopScene/);
  const loopIn = src.match(/LoopScene[\s\S]{0,400}?opacity:\s*prog\(frame,\s*0,\s*(\d+)\)/);
  const loopFrom = loopFromM && resolveNum(src, loopFromM[1]);
  if (loopFrom === null || !loopIn) return [];
  const pre = preLoopSequence(src, loopFrom);
  if (!pre) return [];
  const preComp = components(src).find((c) => c.name === pre.name);
  const fadeOut = preComp?.body.match(/fadeOut\s*=\s*1\s*-\s*prog\(frame,\s*(\d+),\s*(\d+)\)/);
  const out = [];
  const loopFull = loopFrom + Number(loopIn[1]); // frame the loop is opaque
  const wantA = loopFrom - pre.from;
  const wantB = wantA + Number(loopIn[1]);

  if (fadeOut) {
    const [gotA, gotB] = [Number(fadeOut[1]), Number(fadeOut[2])];
    if (gotA !== wantA || gotB !== wantB) {
      const how = gotB < wantB ? `${pre.name} is gone before the loop is opaque — the picture dips to black`
                               : `${pre.name} is still readable under the loop — two layers of text at once`;
      out.push(`crossfade mismatch: ${pre.name} fades local ${gotA}–${gotB}, loop fades in over local ${wantA}–${wantB}; ${how}`);
    }
  }
  // A correct fade curve still dips if the <Sequence> unmounts mid-crossfade.
  const preEnd = pre.from + pre.dur;
  if (preEnd < loopFull) {
    out.push(`${pre.name} <Sequence> ends at global ${preEnd} but the loop is not opaque until ${loopFull} — ${loopFull - preEnd} frame(s) with neither scene at full alpha`);
  }
  return out;
}

// --- rule 3: top-zone overlays still up when the crossfade opens ---------------
// The loop scene puts its title in the top zone. Anything the scene right before it
// still has there (kicker, stat chip) stays readable straight through the dissolve.
const TOP_ZONE_MAX_Y = 470; // above the canvas — where BigTitle/Kicker/StatChip live
function lingeringTopOverlays(src) {
  const loopFromM = src.match(/from=\{([\w.]+)\}[^>]*>\s*<LoopScene/);
  const loopFrom = loopFromM && resolveNum(src, loopFromM[1]);
  if (loopFrom === null) return [];
  const pre = preLoopSequence(src, loopFrom);
  if (!pre) return [];
  const fadeStart = loopFrom - pre.from; // local frame the dissolve opens
  const comp = components(src).find((c) => c.name === pre.name);
  if (!comp) return [];
  const out = [];
  for (const u of comp.body.match(/<(?:Kicker|StatChip)[^>]*?\/>/gs) ?? []) {
    const y = Number((u.match(/y=\{(-?\d+)\}/) ?? [, 180])[1]); // Kicker defaults to y=180
    if (y > TOP_ZONE_MAX_Y) continue;
    const until = u.match(/until=\{(\d+)\}/);
    const label = (u.match(/(?:text|label)="([^"]{0,28})"/) ?? [, '?'])[1];
    if (!until || Number(until[1]) > fadeStart) {
      out.push(`${pre.name}: top-zone overlay "${label}" ${until ? `lasts to ${until[1]}` : 'has no until'}, but the crossfade opens at local ${fadeStart} — it will read through the loop's title`);
    }
  }
  return out;
}

let found = 0;
for (const file of walk(path.join(root, 'src', 'shots')).sort()) {
  const rel = path.relative(root, file).replace(/\\/g, '/');
  if (only.length && !only.some((o) => rel.includes(o))) continue;
  const src = readFileSync(file, 'utf8');
  const issues = [...slotCollisions(src), ...crossfade(src), ...lingeringTopOverlays(src)];
  if (!issues.length) continue;
  found += issues.length;
  console.log(rel);
  for (const i of issues) console.log(`   - ${i}`);
}
console.log(found ? `\nlint-shots: ${found} issue(s)` : 'lint-shots: clean');
process.exit(found ? 1 : 0);
