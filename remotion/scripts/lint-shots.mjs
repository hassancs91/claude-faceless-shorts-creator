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

// --- rule 2: crossfade windows that do not line up ----------------------------
// The outgoing scene must fade over EXACTLY the frames the incoming one fades in.
// Fade out too slowly and both are readable at once (two layers of text); too
// quickly and neither is opaque (the picture dips toward black).
function crossfade(src) {
  const loopFrom = src.match(/from=\{(\d+)\}[^>]*>\s*<LoopScene/);
  const loopIn = src.match(/LoopScene[\s\S]{0,400}?opacity:\s*prog\(frame,\s*0,\s*(\d+)\)/);
  const mainSeq = src.match(/from=\{(\d+)\}\s+durationInFrames=\{(\d+)\}[^>]*>\s*<MainScene/);
  const fadeOut = src.match(/fadeOut\s*=\s*1\s*-\s*prog\(frame,\s*(\d+),\s*(\d+)\)/);
  if (!(loopFrom && loopIn && mainSeq)) return [];
  const out = [];
  const loopFull = Number(loopFrom[1]) + Number(loopIn[1]); // frame the loop is opaque
  const wantA = Number(loopFrom[1]) - Number(mainSeq[1]);
  const wantB = wantA + Number(loopIn[1]);

  if (fadeOut) {
    const [gotA, gotB] = [Number(fadeOut[1]), Number(fadeOut[2])];
    if (gotA !== wantA || gotB !== wantB) {
      const how = gotB < wantB ? 'main is gone before the loop is opaque — the picture dips to black'
                               : 'main is still readable under the loop — two layers of text at once';
      out.push(`crossfade mismatch: main fades local ${gotA}–${gotB}, loop fades in over local ${wantA}–${wantB}; ${how}`);
    }
  }
  // A correct fade curve still dips if the <Sequence> unmounts mid-crossfade.
  const mainEnd = Number(mainSeq[1]) + Number(mainSeq[2]);
  if (mainEnd < loopFull) {
    out.push(`MainScene <Sequence> ends at global ${mainEnd} but the loop is not opaque until ${loopFull} — ${loopFull - mainEnd} frame(s) with neither scene at full alpha`);
  }
  return out;
}

// --- rule 3: top-zone overlays still up when the crossfade opens ---------------
// The loop scene puts its title in the top zone. Anything the main scene still has
// there (kicker, stat chip) stays readable straight through the dissolve.
const TOP_ZONE_MAX_Y = 470; // above the canvas — where BigTitle/Kicker/StatChip live
function lingeringTopOverlays(src) {
  const loopFrom = src.match(/from=\{(\d+)\}[^>]*>\s*<LoopScene/);
  const mainSeq = src.match(/from=\{(\d+)\}\s+durationInFrames=\{\d+\}[^>]*>\s*<MainScene/);
  if (!(loopFrom && mainSeq)) return [];
  const fadeStart = Number(loopFrom[1]) - Number(mainSeq[1]); // local frame the dissolve opens
  const main = components(src).find((c) => c.name === 'MainScene');
  if (!main) return [];
  const out = [];
  for (const u of main.body.match(/<(?:Kicker|StatChip)[^>]*?\/>/gs) ?? []) {
    const y = Number((u.match(/y=\{(-?\d+)\}/) ?? [, 180])[1]); // Kicker defaults to y=180
    if (y > TOP_ZONE_MAX_Y) continue;
    const until = u.match(/until=\{(\d+)\}/);
    const label = (u.match(/(?:text|label)="([^"]{0,28})"/) ?? [, '?'])[1];
    if (!until || Number(until[1]) > fadeStart) {
      out.push(`MainScene: top-zone overlay "${label}" ${until ? `lasts to ${until[1]}` : 'has no until'}, but the crossfade opens at local ${fadeStart} — it will read through the loop's title`);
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
