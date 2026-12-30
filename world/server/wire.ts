// What may travel, field by field. Coming in: exactly these fields, of these kinds, or it
// isn't a message. Going out: copied by name, so nothing the world keeps can ride along.
import { isChoice } from '../morale';
import { DIRS } from '../../bunker/src/actorTypes';
import type { Delivery } from '../core/world';
import type { FromBrowser, FromServer } from '../protocol';

type Check = (v: unknown) => boolean;
const whole: Check = (v) => Number.isSafeInteger(v) && (v as number) >= 1;
const from0: Check = (v) => Number.isSafeInteger(v) && (v as number) >= 0;
const finite: Check = (v) => typeof v === 'number' && Number.isFinite(v);
const flag: Check = (v) => typeof v === 'boolean';
const one = (...of: readonly unknown[]): Check => (v) => of.includes(v);
const name: Check = (v) => typeof v === 'string' && /^[a-z]{1,24}$/.test(v);
const act: Check = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v);
const secret: Check = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{16,128}$/.test(v);
/** Only small whole numbers by name: which names and numbers mean anything is the world's to say. */
const look: Check = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length <= 40 && Object.values(v).every(from0);
const maybe = (check: Check): Check & { maybe?: true } => Object.assign((v: unknown) => check(v), { maybe: true as const });

type Shape = Record<string, Check & { maybe?: true }>;
const staff = one('bea', 'len', 'kit');
const SHAPES: Record<string, Shape[]> = {
  hello: [{ v: from0, ticket: secret, look: maybe(look), claim: maybe(secret), queue: maybe(one('full', 'always')) }, { v: from0, resume: secret, claim: maybe(secret) },
    { v: from0, wait: secret, look: maybe(look), claim: maybe(secret), take: maybe(one(true)) }],
  takeover: [{ challenge: secret }],
  pong: [{ n: whole }],
  ready: [{}], active: [{}], leave: [{}], take: [{}], quit: [{}], hold: [{ on: flag }], map: [{ on: flag }],
  resync: [{ visit: whole }],
  move: [{ seq: whole, visit: whole, x: finite, y: finite, facing: one(...DIRS), moving: flag, seat: maybe(from0) }],
  door: [{ seq: whole, visit: whole, to: name, after: from0 }],
  travel: [{ seq: whole, visit: whole, to: name, by: maybe(one('lift')) }],
  approach: [{ seq: whole, visit: whole, npc: (v) => v === null || v === 'doris' || staff(v) }],
  'talk.request': [{ seq: whole, visit: whole, npc: staff, act }, { seq: whole, visit: whole, npc: one('doris') }],
  'talk.leave': [{ seq: whole, visit: whole }],
  'talk.accept': [{ seq: whole, offer: whole }], 'talk.pass': [{ seq: whole, offer: whole }],
  'talk.say': [{ seq: whole, conv: whole, turn: whole, act, text: (v) => typeof v === 'string' && v.length <= 180, retry: maybe(whole) }],
  'talk.heard': [{ seq: whole, conv: from0, turn: from0 }],
  'talk.end': [{ seq: whole, conv: whole }],
  morale: [{ seq: whole, visit: whole, code: isChoice }],
  bell: [{ seq: whole, visit: whole }],
  'fish.rod': [{ seq: whole, visit: whole, on: flag }], 'fish.book': [{ seq: whole, visit: whole }],
  ...Object.fromEntries(['cast', 'strike', 'land', 'miss', 'swim'].map((what) => ['fish.' + what, [{ seq: whole, visit: whole, cast: whole }]])),
  surface: [{ seq: whole, visit: whole, open: flag }],
};
const fits = (m: Record<string, unknown>, shape: Shape) =>
  Object.keys(m).every((k) => k === 'type' || Object.prototype.hasOwnProperty.call(shape, k)) &&
  Object.entries(shape).every(([k, check]) => (Object.prototype.hasOwnProperty.call(m, k) ? check(m[k]) : check.maybe));

export type Read = { message: FromBrowser } | { version: true } | undefined;
/** One text from a browser. Undefined: not a message. */
export function read(text: string): Read {
  let m: Record<string, unknown>;
  try { m = JSON.parse(text); } catch { return undefined; }
  if (!m || typeof m !== 'object' || Array.isArray(m) || typeof m.type !== 'string') return undefined;
  const { type } = m;
  if (!Object.prototype.hasOwnProperty.call(SHAPES, type)) return undefined;
  if (SHAPES[type].some((s) => fits(m, s))) return { message: m as FromBrowser };
  // Another version may have another way in: it is told so, not called broken.
  return type === 'hello' && from0(m.v) ? { version: true } : undefined;
}

const CLOCK = ['utc', 'day', 'cycle', 'phase'];
/** Doris's words to one person, and what is on their own line. They leave only if they were made for one connection (see `write`). */
const PRIVATE: Record<string, readonly string[]> = {
  'fish.line': ['cast', 'wait', 'bite', 'reel', 'shadow', 'pulls', 'occupant'], 'fish.on': ['cast', 'kind', 'cm'],
  'fish.card': ['cast', 'kind', 'cm', 'n', 'best'], 'fish.book': ['kept', 'all'],
  'talk.place': ['place', 'line'], 'talk.offer': ['offer', 'kind', 'ms'], 'talk.grant': ['seq', 'conv', 'line'],
  'talk.reply': ['conv', 'turn', 'act', 'line'], 'talk.stalled': ['conv', 'turn'],
  'talk.resumed': ['conv', 'turn', 'retry'], 'talk.closed': ['conv', 'why', 'line'],
};
/** What the world says that may leave, and with which fields. Anything not here stays. */
const OUT: Record<string, readonly string[]> = {
  welcome: ['permanent', 'clock'], placed: ['room', 'visit', 'self', 'x', 'y', 'seq'],
  refused: ['seq', 'why', 'at'], answer: ['seq', 'act', 'npc', 'line'], bell: ['seq', 'called'],
  replaced: [], gone: [], stale: [],
  ...PRIVATE,
  morale: ['room', 'id', 'code'],
  joined: ['room', 'id'], left: ['room', 'id'], emote: ['room', 'id', 'emote'], line: ['room', 'id', 'line'], swim: ['room'],
  clock: CLOCK,
};
const STAMPED = new Set(['morale', 'refused', 'answer', 'bell', 'joined', 'left', 'emote', 'line', 'swim', ...Object.keys(PRIVATE)]);
const pick = (from: object, names: readonly string[]) => {
  const out: Record<string, unknown> = {};
  for (const n of names) { const v = (from as Record<string, unknown>)[n]; if (v !== undefined) out[n] = v; }
  return out;
};
export function write({ message, visit, only }: Delivery): FromServer | undefined {
  const names = Object.prototype.hasOwnProperty.call(OUT, message.type) ? OUT[message.type] : undefined;
  if (!names) return undefined;
  if (!only && Object.prototype.hasOwnProperty.call(PRIVATE, message.type)) return undefined;
  const out: Record<string, unknown> = { type: message.type, ...pick(message, names) };
  if (STAMPED.has(message.type)) out.visit = visit;
  if (message.type === 'welcome') out.clock = pick(message.clock, CLOCK);
  if (message.type === 'fish.line') out.pulls = message.pulls.map((p) => pick(p, ['at', 'seconds', 'strength', 'side']));
  if (message.type === 'fish.book') out.all = Object.fromEntries(Object.entries(message.all).map(([kind, [n, best]]) => [kind, [n, best]]));
  if (message.type === 'refused' && message.at) out.at = pick(message.at, ['x', 'y']);
  return out as FromServer;
}
