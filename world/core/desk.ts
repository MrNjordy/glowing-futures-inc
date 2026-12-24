// Doris's time: who has it, who waits, one offer, one question under way. In memory only, so a
// restart ends all of it.
//
// What the room may know is `held`: she's occupied, and nothing more. Everything else goes to one
// connection, by `tell`. What she may say, and to whom, isn't decided here: that is `Rules`.
import type { PreparedReply } from '../../bunker/src/dorisMemory';
import type { Simulation } from '../../bunker/src/simulation';
import type { PrivateMessage, Refusal } from '../protocol';
import { seconds } from './clock';
import type { News } from './news';
import type { Entry, Note } from './notes';
import { GRACE, type Person } from './presence';

export const IDLE = seconds(90);          // a conversation nobody is having
export const OFFER = seconds(10);         // to say yes when it's your turn
export const STALL = seconds(5);          // without an answer, and the question is given up
export const LIMIT = seconds(300);        // with somebody waiting
export const REACH = 3;                   // tiles, to ask for her
const STAY = 3.5;                         // and to go on, or keep a place
const UNREAD = seconds(30);               // how long a last word is kept for a line that was lost
const ENOUGH = 'I’ve rather enjoyed having you to myself. I’d better give somebody else a turn.';

type Bond = Readonly<ReturnType<Simulation['recall']>['bond']>;
/** What she goes by with one person. All of it is a copy, and there is no asking for anybody else's. */
export type About = {
  /** Today, in world days: what `first` and `last` in a note count in. */
  readonly day: number;
  readonly notes: readonly Note[];
  readonly bond: Bond;
  /** What she may pass on about the staff. The same for everyone, but for `told`. */
  readonly news: readonly News[];
};
/** Whoever she's dealing with, as the character rules know them. `alone`: no other player or
 * staff within three tiles of either. */
export type Listener = { readonly key: string; readonly permanent: boolean; readonly alone: boolean } & About;
/** What a reply leaves behind, once: stored in one go with that turn before anyone hears it. Not said, nothing left. */
export type Leaves = {
  readonly notes?: readonly Entry[];
  /** By how much, 3 at most, each part by itself. Not attraction, nor how discreet they are: nothing here can show either yet. */
  readonly bond?: Readonly<Partial<Record<Exclude<keyof Bond, 'attraction' | 'discretion'>, number>>>;
  /** The `original` of the story it told, out of the `news` it was handed. */
  readonly told?: number;
};
/** One complete written line. `last`: the conversation is over with it. */
export type Option = { readonly act: string; readonly line: string; readonly last?: true; readonly leaves?: Leaves };
export type Willing = { readonly how: 'yes' | 'later' | 'no'; readonly line: string };

/** Who Doris is: world/character has the say. Nothing in here may change anything but `complete`. */
export interface Rules {
  /** Before a grant, before an offer, on accepting one, and after every turn. */
  willing(who: Listener, when: 'ask' | 'offer' | 'accept' | 'after'): Willing;
  /** She's needed elsewhere: no offers, and everyone keeps their place. */
  duty(): boolean;
  /** What she may answer. Undefined: not yet. `fallback`: when the choice isn't one of them, or no longer allowed. */
  prepare(who: Listener, text: string): { options: readonly Option[]; fallback: Option } | undefined;
  /** Looked at again as it is said, or said again, by who is near her then. */
  allowed(who: Listener, option: Option): boolean;
  /** It is being said: remember it, once. False: it can't be, so it isn't. */
  complete(who: Listener, option: Option): boolean;
  /** That question is given up. */
  cancel(key: string): void;
  /** That conversation is over, however it ended: nothing of what was said in it is needed any more. */
  over?(key: string): void;
}

/** The simple replies of the solo game, until her own rules are here. */
export const plain = (sim: Simulation): Rules => {
  let ready: PreparedReply | undefined;
  return {
    willing: () => ({ how: 'yes', line: 'There you are. What can I do for you?' }),
    duty: () => false,
    prepare: ({ key }, text) => {
      ready = sim.prepare(key, text);
      const only = ready && { act: 'answer', line: ready.line };
      return only && { options: [only], fallback: only };
    },
    allowed: () => true,
    complete: ({ key }) => !!ready && sim.complete(key, ready),
    cancel: (key) => { ready = undefined; sim.cancel(key); },
  };
};

/** A question on its way to whoever picks the answer. Never logged, never kept. What a line would leave isn't theirs to see. */
export type Question = { conv: number; turn: number; text: string; options: readonly Omit<Option, 'leaves'>[] };
export type Tell = (p: Person, message: PrivateMessage) => void;
export type Around = {
  sim: Simulation; rules: Rules;
  /** A number never used before, for a conversation or an offer. Whoever gets it can't tell how many there were. */
  next(): number;
  alone(p: Person): boolean;
  about(p: Person): About;
  /** It can be stored as it is. */
  fits(leaves?: Leaves): boolean;
  /** With this very turn, for this very person. */
  keep(p: Person, leaves: Leaves): void;
  /** The name of an act: free to be used again, or done and to be stored. */
  free(p: Person, act: string): void;
  did(p: Person, act: string): void;
  /** Ticks before an answer, when nobody else picks one. */
  replyTicks: number;
  ask?: (q: Question) => void;
};

/** open: waiting for an answer. lost: given up, and can be asked again. done: answered. */
type Turn = { n: number; act: string; state: 'open' | 'lost' | 'done'; since: number; text?: string;
  prepared?: NonNullable<ReturnType<Rules['prepare']>>; due?: number; pick?: number };
type Answer = { turn: number; act: string; option: Option; heard: boolean };
type Talk = { conv: number; person: Person; since: number; activeAt: number; turn?: Turn; answer?: Answer };
/** `away`: ms without a line so far. `until`: from the first loss after an offer, however often they come back. */
type Place = { person: Person; told?: number; straight: boolean; offered: boolean; lostAt?: number; away: number; until?: number };
type Offer = { id: number; person: Person; until: number; kind: 'turn' | 'back' };
type Closed = Extract<PrivateMessage, { type: 'talk.closed' }>;

const gap = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

export class Desk {
  #talk?: Talk;
  #offer?: Offer;
  #line: Place[] = [];
  /** First in line, without a connection: she waits. */
  #hold?: Person;
  /** Whom she'd like to go on with, once she's free. */
  #back?: Person;
  /** Where she stood when the line formed. That is where it stays. */
  #at?: { room: string; x: number; y: number };
  /** The last of a conversation, until they have it. */
  #unread = new Map<Person, { closed: Closed; answer?: Answer; at: number }>();
  constructor(private o: Around) {}

  /** Whoever keeps her where she is. For the simulation, never for a view. */
  get listener() { return this.#talk?.person ?? this.#offer?.person ?? this.#hold; }
  get held() { return this.listener !== undefined; }
  talking(p: Person) { return this.#talk?.person === p; }

  // ---------- asked for ----------

  request(tell: Tell, p: Person, seq: number, tick: number): Refusal | undefined {
    if (this.#talk?.person === p || this.#offer?.person === p) return 'repeated';
    const place = this.#line.find((q) => q.person === p);
    if (place) { place.told = undefined; this.#places(tell); return; }
    if (!this.#near(p, REACH)) return 'too-far';
    // The line is somewhere else: she's only passing here.
    if (this.#at && !this.#beside(p)) return 'busy';
    const said = this.o.rules.willing(this.#who(p), 'ask');
    if (said.how === 'no') { this.#out(tell, p, 'no', said.line); return; }
    const alone = !this.held && !this.#line.length;
    if (alone && said.how === 'yes' && !this.o.rules.duty() && !this.o.sim.greeting) { this.#grant(tell, p, said.line, tick, seq); return; }
    if (this.#back === p) this.#back = undefined;
    // Only a word with a colleague in the way: then it's their turn, without asking again.
    this.#line.push({ person: p, straight: alone && said.how === 'yes' && !this.o.rules.duty(), offered: false, away: 0 });
    this.#stand();
    this.#places(tell, p, said.how === 'later' ? said.line : undefined);
  }

  leave(tell: Tell, p: Person): Refusal | undefined {
    if (!this.#line.some((q) => q.person === p)) return 'elsewhere';
    this.#out(tell, p, 'done');
  }

  accept(tell: Tell, p: Person, id: number, seq: number, tick: number): Refusal | undefined {
    const o = this.#offer;
    if (!o || o.person !== p || o.id !== id) return 'elsewhere';
    const who = this.#who(p), said = this.o.rules.willing(who, 'accept');
    if (said.how === 'no') { this.#out(tell, p, 'no', said.line); return; }
    if (said.how === 'later' || this.o.rules.duty() || (o.kind === 'back' && !who.alone)) {
      const line = said.how === 'later' ? said.line : undefined, place = this.#line[0];
      this.#offer = undefined;
      if (o.kind === 'back') tell(p, { type: 'talk.closed', conv: 0, why: 'later', ...(line && { line }) });
      else { place.told = undefined; this.#places(tell, p, line); }
      return;
    }
    this.#grant(tell, p, said.line, tick, seq);
  }

  pass(tell: Tell, p: Person, id: number): Refusal | undefined {
    if (this.#offer?.person !== p || this.#offer.id !== id) return 'elsewhere';
    this.#out(tell, p, 'done');
  }

  /** `known`: why that act's name can't be used. `reserve`: from here on it is. */
  say(tell: Tell, p: Person, m: { conv: number; turn: number; retry?: number; act: string; text: string }, tick: number,
    known: () => Refusal | undefined, reserve: () => void): Refusal | undefined {
    const t = this.#talk, last = t?.turn;
    if (!t || t.person !== p || m.conv !== t.conv) return 'elsewhere';
    // The answer was given, and only the news of it got lost: the same one again.
    if (m.retry !== undefined && last?.n === m.retry && last.state === 'done') return this.#again(tell, t) ? undefined : 'busy';
    const why = known();
    if (why) return why;
    if (last?.state === 'open') return 'busy';
    if (m.turn !== (last?.n ?? 0) + 1 || (m.retry !== undefined && (last?.n !== m.retry || last.state !== 'lost'))) return 'repeated';
    reserve();
    t.turn = { n: m.turn, act: m.act, state: 'open', since: tick, text: m.text };
    t.answer = undefined;
    t.activeAt = tick;
  }

  /** It got there: nothing more is kept for them. */
  heard(p: Person, conv: number, turn: number): Refusal | undefined {
    const t = this.#talk, left = this.#unread.get(p);
    if (conv === 0 && !left) return;
    if (left && left.closed.conv === conv) {
      if (turn === 0) this.#unread.delete(p); else if (left.answer?.turn === turn) left.answer = undefined;
      return;
    }
    if (!t || t.person !== p || t.conv !== conv) return 'elsewhere';
    if (t.answer?.turn === turn) t.answer.heard = true;
  }

  end(tell: Tell, p: Person, conv: number, tick: number): Refusal | undefined {
    if (this.#talk?.person !== p || conv !== this.#talk.conv) return 'elsewhere';
    this.#close(tell, 'done', tick);
  }

  /** What was picked, from outside. Over, replaced or answered already: it never happened. */
  written(conv: number, turn: number, pick: number) {
    const t = this.#talk?.turn;
    if (this.#talk?.conv === conv && t?.n === turn && t.state === 'open' && t.prepared && t.pick === undefined) t.pick = pick;
  }

  // ---------- coming and going ----------

  /** The line went, or is about to be another. `at`: when, in steady ms. */
  lost(p: Person, at: number) {
    if (this.#talk?.person === p) this.#giveUp(this.#talk);
    if (this.#back === p) this.#back = undefined;
    if (this.#offer?.person === p) this.#offer = undefined;
    const q = this.#line.find((x) => x.person === p);
    if (!q || q.lostAt !== undefined) return;
    q.lostAt = at;
    q.straight = false;
    if (q.offered) q.until ??= at + GRACE;
  }
  /** Back, verified, and told where they are: now what they missed. */
  returned(tell: Tell, p: Person, at: number, tick: number) {
    const t = this.#talk, left = this.#unread.get(p), q = this.#line.find((x) => x.person === p);
    if (q) { if (q.lostAt !== undefined) q.away += at - q.lostAt; q.lostAt = q.told = undefined; if (this.#hold === p) this.#hold = undefined; this.#places(tell); return; }
    if (left) {
      if (left.answer && this.o.rules.allowed(this.#who(p), left.answer.option)) this.#reply(tell, p, left.closed.conv, left.answer);
      tell(p, left.closed);
      return;
    }
    if (t?.person !== p) return;
    t.activeAt = tick; // back in time: the conversation goes on
    const { turn, answer } = t, again = !!answer && !answer.heard && this.o.rules.allowed(this.#who(p), answer.option);
    const open = turn?.state === 'lost' || (!!answer && !answer.heard && !again);
    tell(p, { type: 'talk.resumed', conv: t.conv, turn: turn?.n ?? 0, ...(open && { retry: turn!.n }) });
    if (again) this.#reply(tell, p, t.conv, answer!);
  }
  /** Another room, or gone for good. */
  gone(tell: Tell, p: Person, tick: number, forGood: boolean) {
    if (this.#talk?.person === p) this.#close(tell, 'elsewhere', tick);
    else if (this.#line.some((q) => q.person === p) || this.#offer?.person === p) this.#out(tell, p, 'elsewhere');
    if (this.#back === p) this.#back = undefined;
    if (forGood) this.#unread.delete(p);
  }
  /** Places nobody came back to, by a moment in steady ms. */
  expire(tell: Tell, by: number) {
    for (const q of [...this.#line]) if (q.lostAt !== undefined && (by - q.lostAt + q.away >= GRACE - 1e-6 || (q.until !== undefined && by >= q.until - 1e-6))) this.#out(tell, q.person, 'expired');
  }

  // ---------- every tick ----------

  /** Before anyone moves: what has run out, and whose turn it is. */
  upkeep(tell: Tell, tick: number) {
    const t = this.#talk, o = this.#offer;
    for (const [p, u] of this.#unread) if (tick - u.at >= UNREAD) this.#unread.delete(p);
    if (t) {
      const { turn, person: p } = t;
      if (!this.#near(p, STAY)) this.#close(tell, 'elsewhere', tick);
      else if (turn?.state === 'open') { if (tick - turn.since >= STALL) { this.#giveUp(t); tell(p, { type: 'talk.stalled', conv: t.conv, turn: turn.n }); } }
      // Nobody is idle while their line is lost: grace decides that.
      else if (p.conn !== undefined && tick - t.activeAt >= IDLE) this.#close(tell, 'idle', tick);
      else if (this.#enough(t, tick)) this.#close(tell, 'turn', tick, ENOUGH);
      else if (p.conn !== undefined && this.o.rules.duty()) this.#after(tell, t, tick);
    } else if (o && (tick >= o.until || !this.#near(o.person, STAY))) this.#out(tell, o.person, tick >= o.until ? 'expired' : 'elsewhere');
    for (const q of [...this.#line]) if (q.person !== this.#offer?.person && !this.#beside(q.person)) this.#out(tell, q.person, 'elsewhere');
    this.#turn(tell, tick);
  }

  /** After it: the answer, if there is one. */
  converse(tell: Tell, tick: number) {
    const t = this.#talk, turn = t?.turn, { rules } = this.o;
    if (!t || turn?.state !== 'open' || t.person.conn === undefined) return;
    if (!turn.prepared && (turn.prepared = rules.prepare(this.#who(t.person), turn.text!))) {
      if (this.o.ask) this.o.ask({ conv: t.conv, turn: turn.n, text: turn.text!, options: turn.prepared.options.map(({ act, line, last }) => ({ act, line, ...(last && { last }) })) });
      else turn.due = tick + this.o.replyTicks;
      turn.text = undefined;
    }
    if (turn.due !== undefined && tick >= turn.due) turn.pick ??= 0;
    if (turn.pick === undefined) return;
    const who = this.#who(t.person), { options, fallback } = turn.prepared!, picked = options[turn.pick];
    const option = [picked, fallback].find((x) => x && this.o.fits(x.leaves) && rules.allowed(who, x));
    turn.pick = turn.due = undefined;
    // Nothing she may say now: as good as no answer, and never a refusal.
    if (!option || !rules.complete(who, option)) { this.#giveUp(t); tell(t.person, { type: 'talk.stalled', conv: t.conv, turn: turn.n }); return; }
    turn.state = 'done';
    turn.prepared = undefined;
    t.activeAt = tick;
    t.answer = { turn: turn.n, act: turn.act, option, heard: false };
    if (option.leaves) this.o.keep(t.person, option.leaves);
    this.o.did(t.person, turn.act);
    this.#reply(tell, t.person, t.conv, t.answer);
    if (option.last) this.#close(tell, 'no', tick);
    else if (this.#enough(t, tick)) this.#close(tell, 'turn', tick, ENOUGH);
    else this.#after(tell, t, tick);
    // At once, so she isn't seen free for a moment in between.
    this.#turn(tell, tick);
  }

  // ---------- inside ----------

  #who(p: Person): Listener { return { key: p.key, permanent: p.permanent, alone: this.o.alone(p), ...this.o.about(p) }; }
  #near(p: Person, reach: number) { const { position: d } = this.o.sim.doris; return d.room === p.room && gap(d, p) <= reach; }
  #beside(p: Person) { return !!this.#at && this.#at.room === p.room && gap(this.#at, p) <= STAY; }
  /** She's where she left them. */
  #returned() { const { position: d } = this.o.sim.doris; return this.#at?.room === d.room && gap(this.#at, d) <= 1.5; }
  #stand() { const { room, x, y } = this.o.sim.doris.position; this.#at ??= { room, x, y }; }
  #enough(t: Talk, tick: number) { return tick - t.since >= LIMIT && this.#line.some((q) => q.person.conn !== undefined); }

  /** Each their own position, when it changes. `line`: what she says about it, to `to` alone. */
  #places(tell: Tell, to?: Person, line?: string) {
    this.#line.forEach((q, i) => {
      if (q.told === i + 1 || q.person.conn === undefined || this.#offer?.person === q.person) return;
      q.told = i + 1;
      tell(q.person, { type: 'talk.place', place: i + 1, ...(line && q.person === to && { line }) });
    });
    if (!this.#line.length) this.#at = undefined;
  }

  /** Whose turn it is. */
  #turn(tell: Tell, tick: number) {
    this.#hold = undefined;
    if (this.#talk || this.#offer || this.o.sim.greeting || this.o.rules.duty()) return;
    for (let q: Place; (q = this.#line[0]);) {
      const p = q.person;
      if (!this.#returned() || !this.#near(p, STAY)) return;
      if (p.conn === undefined) { this.#hold = p; return; }
      const said = this.o.rules.willing(this.#who(p), 'offer');
      if (said.how === 'no') { this.#out(tell, p, 'no', said.line); continue; }
      if (said.how === 'later') return;
      if (q.straight) { this.#grant(tell, p, said.line, tick); return; }
      q.offered = true;
      this.#propose(tell, p, 'turn', tick);
      return;
    }
    const p = this.#back;
    if (!p || p.conn === undefined || !this.#near(p, REACH)) return;
    const who = this.#who(p);
    if (who.alone && this.o.rules.willing(who, 'offer').how === 'yes') this.#propose(tell, p, 'back', tick);
  }
  #propose(tell: Tell, person: Person, kind: Offer['kind'], tick: number) {
    this.#offer = { id: this.o.next(), person, until: tick + OFFER, kind };
    tell(person, { type: 'talk.offer', offer: this.#offer.id, kind, ms: Math.round((OFFER * 1000) / seconds(1)) });
  }

  #grant(tell: Tell, p: Person, line: string, tick: number, seq?: number) {
    this.#line = this.#line.filter((q) => q.person !== p);
    this.#offer = this.#hold = undefined;
    if (this.#back === p) this.#back = undefined;
    this.#unread.delete(p);
    this.#talk = { conv: this.o.next(), person: p, since: tick, activeAt: tick };
    tell(p, { type: 'talk.grant', conv: this.#talk.conv, line, ...(seq !== undefined && { seq }) });
    this.#places(tell);
  }

  /** Out of the line, or no longer invited. Told now, or when they're back. */
  #out(tell: Tell, p: Person, why: Closed['why'], line?: string) {
    if (this.#offer?.person === p) this.#offer = undefined;
    if (this.#hold === p) this.#hold = undefined;
    if (this.#back === p) this.#back = undefined;
    this.#line = this.#line.filter((q) => q.person !== p);
    const closed: Closed = { type: 'talk.closed', conv: 0, why, ...(line && { line }) };
    if (p.conn === undefined) this.#unread.set(p, { closed, at: this.o.sim.tick }); else tell(p, closed);
    this.#places(tell);
  }

  /** The question under way is over without an answer. It can be asked again, under the same name too. */
  #giveUp(t: Talk) {
    if (t.turn?.state !== 'open') return;
    this.o.rules.cancel(t.person.key);
    this.o.free(t.person, t.turn.act);
    t.turn = { n: t.turn.n, act: t.turn.act, state: 'lost', since: t.turn.since };
  }

  #reply(tell: Tell, p: Person, conv: number, { turn, act, option }: Answer) { tell(p, { type: 'talk.reply', conv, turn, act, line: option.line }); }
  #again(tell: Tell, t: Talk) {
    if (!t.answer || !this.o.rules.allowed(this.#who(t.person), t.answer.option)) return false;
    this.#reply(tell, t.person, t.conv, t.answer);
    return true;
  }

  /** Does she want to go on? */
  #after(tell: Tell, t: Talk, tick: number) {
    const { how, line } = this.o.rules.willing(this.#who(t.person), 'after');
    if (how === 'yes') return;
    this.#close(tell, how, tick, line);
    if (how === 'later') this.#back = t.person;
  }

  #close(tell: Tell, why: Closed['why'], tick: number, line?: string) {
    const t = this.#talk!;
    this.#giveUp(t);
    this.#talk = undefined;
    this.o.rules.over?.(t.person.key);
    const closed: Closed = { type: 'talk.closed', conv: t.conv, why, ...(line && { line }) };
    this.#unread.set(t.person, { closed, answer: t.answer?.heard ? undefined : t.answer, at: tick });
    tell(t.person, closed);
  }
}
