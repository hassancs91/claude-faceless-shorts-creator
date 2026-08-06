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

// A JSX attribute's `{...}` may hold a literal, a named constant, or a seconds->frames
// helper call (`F(8.6)`, common in this codebase as `const F = (s) => Math.round(s*30)`).
// Resolve all three; anything else (a real expression) is left UNRESOLVED (null) so it
// is excluded from comparison rather than defaulting to 0/Infinity and manufacturing a
// false collision — short-10/11/12/8/9 all use the F() convention and none actually
// overlap, but a naive digit-only read saw every one of them as "at=0, until=never".
function fMultiplier(src) {
  const m = src.match(/const\s+F\s*=\s*\([^)]*\)\s*=>\s*Math\.round\([^*]*\*\s*(\d+)\)/);
  return m ? Number(m[1]) : 30; // every shot in this repo is 30fps; fall back to that
}

function resolveExpr(src, raw) {
  if (raw === undefined) return null;
  raw = raw.trim();
  if (/^-?\d+$/.test(raw)) return Number(raw);
  const call = raw.match(/^F\(([\d.]+)\)$/);
  if (call) return Math.round(Number(call[1]) * fMultiplier(src));
  if (/^[A-Za-z_]\w*$/.test(raw)) {
    const m = src.match(new RegExp(`const\\s+${raw}\\s*=\\s*([^;]+);`));
    return m ? resolveExpr(src, m[1]) : null;
  }
  return null;
}

// Pull `attr={...}` out of a JSX tag string as raw text (balanced-paren-free — good
// enough for the simple literals/calls/identifiers these props actually hold).
function attr(tag, name) {
  const m = tag.match(new RegExp(`${name}=\\{([^}]+)\\}`));
  return m ? m[1].trim() : undefined;
}

// --- rule 1: two timed overlays sharing one screen slot -----------------------
// Two failure modes here, and this catches both: (1) a component with `at` but no
// `until` never leaves, so a second one at the same slot draws silently on top; (2)
// BOTH have `until`, but the numbers don't line up — the first one's `until` is later
// than the second one's `at`, so there is a real time window where both render at once.
// short-18 shipped exactly case 2: every Kicker had an `until`, but two windows
// overlapped by design, not by omission — a boolean "has until" check would have
// missed it. Kicker has no `x` (always centered full-width), so it keys on `y` alone
// (defaulting to Kicker's own default of 180); StatChip/Stamp key on (x,y). Entries
// whose `at`/`until` can't be resolved to a number are skipped, not guessed at.
function slotCollisions(src) {
  const out = [];
  for (const { name, body } of components(src)) {
    for (const tag of ['StatChip', 'Stamp', 'Kicker']) {
      const uses = body.match(new RegExp(`<${tag}[^>]*?/>`, 'gs')) ?? [];
      const slots = new Map();
      for (const u of uses) {
        const yRaw = attr(u, 'y') ?? '180';
        const y = resolveExpr(src, yRaw);
        if (y === null) continue; // unresolvable position — do not guess a slot
        const xRaw = attr(u, 'x');
        const x = tag === 'Kicker' ? 'centered' : (xRaw === undefined ? null : resolveExpr(src, xRaw));
        if (x === null) continue;
        const at = resolveExpr(src, attr(u, 'at') ?? '0');
        if (at === null) continue; // can't place it on the timeline — skip, don't assume at=0
        const untilRaw = attr(u, 'until');
        const until = untilRaw === undefined ? Infinity : resolveExpr(src, untilRaw);
        if (until === null) continue; // has an until, just not one we can read — skip
        const key = `${x},${y}`;
        if (!slots.has(key)) slots.set(key, []);
        slots.get(key).push({ at, until, label: (u.match(/(?:text|label)="([^"]{0,24})"/) ?? [, '?'])[1] });
      }
      for (const [key, entries] of slots) {
        if (entries.length < 2) continue;
        entries.sort((a, b) => a.at - b.at);
        for (let i = 0; i < entries.length - 1; i++) {
          if (entries[i].until > entries[i + 1].at) {
            out.push(`${name}: <${tag}> "${entries[i].label}" (until ${entries[i].until === Infinity ? 'never' : entries[i].until}) overlaps "${entries[i + 1].label}" (starts ${entries[i + 1].at}) at slot (${key})`);
          }
        }
      }
    }
  }
  return out;
}

// Whichever <Sequence> mounts immediately before <LoopScene> is the one that must
// dissolve into it — it is not always named "MainScene" (short-16's WhyScene is a
// second board mounted after MainScene specifically to avoid reusing a stale one).
// Pick the mount whose from+duration lands closest to (and at or before) loopFrom.
function preLoopSequence(src, loopFrom) {
  const mounts = [...src.matchAll(/<Sequence\s+from=\{([^}]+)\}\s+durationInFrames=\{([^}]+)\}[^>]*>\s*<(\w+)/g)]
    .map((m) => ({ from: resolveExpr(src, m[1]), dur: resolveExpr(src, m[2]), name: m[3] }))
    .filter((m) => m.name !== 'LoopScene' && m.from !== null && m.dur !== null && m.from <= loopFrom);
  if (!mounts.length) return null;
  return mounts.reduce((best, m) => (m.from + m.dur > best.from + best.dur ? m : best));
}

// --- rule 2: crossfade windows that do not line up ----------------------------
// The outgoing scene must fade over EXACTLY the frames the incoming one fades in.
// Fade out too slowly and both are readable at once (two layers of text); too
// quickly and neither is opaque (the picture dips toward black).
function crossfade(src) {
  const loopFromM = src.match(/<Sequence\s+from=\{([^}]+)\}[^>]*>\s*<LoopScene/);
  const loopIn = src.match(/LoopScene[\s\S]{0,400}?opacity:\s*prog\(frame,\s*0,\s*(\d+)\)/);
  const loopFrom = loopFromM && resolveExpr(src, loopFromM[1]);
  if (loopFrom === null || loopFrom === undefined || !loopIn) return [];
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
  const loopFromM = src.match(/<Sequence\s+from=\{([^}]+)\}[^>]*>\s*<LoopScene/);
  const loopFrom = loopFromM && resolveExpr(src, loopFromM[1]);
  if (loopFrom === null || loopFrom === undefined) return [];
  const pre = preLoopSequence(src, loopFrom);
  if (!pre) return [];
  const fadeStart = loopFrom - pre.from; // local frame the dissolve opens
  const comp = components(src).find((c) => c.name === pre.name);
  if (!comp) return [];
  const out = [];
  for (const u of comp.body.match(/<(?:Kicker|StatChip)[^>]*?\/>/gs) ?? []) {
    const y = resolveExpr(src, attr(u, 'y') ?? '180'); // Kicker defaults to y=180
    if (y === null || y > TOP_ZONE_MAX_Y) continue;
    const untilRaw = attr(u, 'until');
    const label = (u.match(/(?:text|label)="([^"]{0,28})"/) ?? [, '?'])[1];
    if (untilRaw === undefined) {
      // no until at all — this one really can never leave, always worth flagging
      out.push(`${pre.name}: top-zone overlay "${label}" has no until, but the crossfade opens at local ${fadeStart} — it will read through the loop's title`);
      continue;
    }
    const until = resolveExpr(src, untilRaw);
    if (until === null) continue; // has an until, just not one this lint can read — skip
    if (until > fadeStart) {
      out.push(`${pre.name}: top-zone overlay "${label}" lasts to ${until}, but the crossfade opens at local ${fadeStart} — it will read through the loop's title`);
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
