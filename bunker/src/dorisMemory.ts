import { Reports, topic, type Report } from './dorisDialogue';
import type { Staff } from './social';

function initialBond() {
  return {
    familiarity: 0, affection: 0, trust: 0, respect: 0, attraction: 0,
    gratitude: 0, resentment: 0, curiosity: 0, discretion: 0,
  };
}

type Bond = ReturnType<typeof initialBond>;
// Only trusted character rules can supply these. Never take changes from
// a visitor frame, question or provider response.
export type BondChanges = Readonly<Partial<Bond>>;
type History = { bond: Bond; last: Map<Staff | 'staff', number> };
export type PreparedReply = Readonly<{ line: string }>;

// Internal only. One listener at a time. The core validates lease, generation
// and turn before delivery. A prepared reply is a single-use object capability.
export class DorisMemory {
  #reports = new Reports();
  #people = new Map<string, History>();
  #pending?: { listener: string; reply: PreparedReply; next: History };

  overhear(report: Report) { this.#reports.overhear(report); }

  saveState(keep: (key: string) => boolean) {
    const people = [...this.#people].filter(([key]) => keep(key))
      .map(([key, history]) => ({ key, bond: history.bond, last: [...history.last] }));
    return { heard: this.#reports.saveState(), people };
  }

  restoreState(state: ReturnType<DorisMemory['saveState']>) {
    this.#pending = undefined;
    this.#reports.restoreState(state.heard);
    this.#people = new Map(state.people.map(({ key, bond, last }) => [key, { bond, last: new Map(last) }]));
  }

  // The last thing heard about each of the staff, each report once.
  heard(): Report[] { return [...new Map(this.#reports.saveState().map(([, r]) => [r.id, { ...r }])).values()]; }

  // A reply written elsewhere (world/character) was given: what it changed in her, each part by
  // itself, and the story it told. The core has checked the lease, the turn and the changes.
  remember(listener: string, changes: BondChanges, told?: { id: number; about: readonly Staff[] }) {
    const { bond, last } = this.recall(listener);
    for (const name of Object.keys(bond) as (keyof Bond)[]) bond[name] += changes[name] ?? 0;
    bond.resentment = Math.max(0, bond.resentment);
    if (!Object.values(bond).every(Number.isSafeInteger)) throw new RangeError('Invalid bond change');
    if (told) for (const who of [...told.about, 'staff'] as const) last[who] = told.id;
    this.#people.set(listener, { bond, last: new Map(Object.entries(last) as [Staff | 'staff', number][]) });
  }

  recall(listener: string) {
    const history = this.#people.get(listener);
    return {
      bond: { ...(history?.bond ?? initialBond()) },
      last: Object.fromEntries(history?.last ?? []),
    };
  }

  prepare(listener: string, input: string, changes: BondChanges = {}): PreparedReply | undefined {
    const question = input.trim().slice(0, 180);
    if (!question || this.#pending) return;
    const previous = this.#people.get(listener);
    const bond = { ...(previous?.bond ?? initialBond()) };
    const last = new Map(previous?.last);
    const act = topic(question);
    const opinion = bond.resentment > 0 ? -1 : Math.sign(bond.affection);
    const line = this.#reports.answer(act, last, !!previous, opinion);
    bond.familiarity++;
    if (act === 'thanks') bond.affection++;
    if (act === 'rude') bond.resentment++;
    if (act === 'sorry') bond.resentment = Math.max(0, bond.resentment - 1);
    for (const name of Object.keys(bond) as (keyof Bond)[]) {
      const delta = changes[name] ?? 0;
      if (!Number.isSafeInteger(delta) || !Number.isSafeInteger(bond[name] + delta))
        throw new RangeError('Invalid bond change');
      bond[name] += delta;
    }
    const reply = Object.freeze({ line });
    this.#pending = { listener, reply, next: { bond, last } };
    return reply;
  }

  complete(listener: string, reply: PreparedReply) {
    const turn = this.#pending;
    if (!turn || turn.listener !== listener || turn.reply !== reply) return false;
    this.#pending = undefined;
    this.#people.set(listener, turn.next);
    return true;
  }

  cancel(listener: string) {
    if (this.#pending?.listener === listener) this.#pending = undefined;
  }

  forget(listener: string) {
    this.cancel(listener);
    this.#people.delete(listener);
  }
}
