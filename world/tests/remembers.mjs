// Pretend rules for Doris that leave notes, and say out loud everything they were handed: the worst she could do.
export const DAY = 86_400_000;
const tray = (by, state) => ({ kind: 'promise', about: 'tray', by, state }), one = (note, bond) => ({ notes: [note], ...(bond && { bond }) });
export const SUPPER = { kind: 'small', about: 'supper-alone' }, QUIET = { kind: 'small', about: 'likes-quiet' };
/** The first word of what is said decides what the reply leaves. Any other leaves nothing. */
export const LEFT = {
  supper: one(SUPPER, { familiarity: 1 }), quiet: one(QUIET),
  rude: one({ kind: 'manner', about: 'rude' }, { resentment: 2, affection: -1 }), thanks: one({ kind: 'manner', about: 'kind' }, { gratitude: 1, affection: 1 }), sorry: one({ kind: 'manner', about: 'sorry' }),
  tray: one(tray('her', 'open')), brought: one(tray('her', 'kept')), never: one(tray('her', 'released')), instead: one(tray('her', 'overtaken')), mine: one(tray('them', 'open')),
  trip: one({ kind: 'boundary', about: 'trip-asked' }), pressed: one({ kind: 'boundary', about: 'trip-pressed' }, { respect: -1 }),
  bea: one({ kind: 'claim', about: 'hearsay', who: 'bea' }), someone: one({ kind: 'claim', about: 'hearsay' }),
  yesterday: one({ kind: 'correction', of: SUPPER }),
};
/** `left`: more words, or others. `done`: who was told what. `change`: something put wrong on purpose. */
export const remembering = ({ left = {}, done = [], change } = {}) => () => {
  const words = { ...LEFT, ...left };
  const rules = {
    willing: () => ({ how: 'yes', line: 'Yes?' }), duty: () => false, allowed: () => true, cancel() {},
    prepare({ key: _, ...who }, text) {
      const word = text.match(/^\w*/)[0], leaves = word === 'news' && who.news.length ? { told: who.news[0].original } : words[word];
      return { options: [{ act: word, line: 'I have ' + JSON.stringify(who), leaves }], fallback: { act: 'lost', line: 'Sorry?' } };
    },
    complete({ key }, { act }) { done.push([key, act]); return true; },
  };
  return change ? change(rules) : rules;
};
/** What she had on somebody when she answered them. */
export const had = (line) => JSON.parse(line.slice('I have '.length));
export const brief = (notes) => notes.map((n) => [n.kind === 'correction' ? 'not ' + n.of.about : n.about, ...(n.who ?? n.by ? [n.who ?? n.by] : []), ...(n.state ? [n.state] : []), n.times, n.visits].join(' ')).sort();
