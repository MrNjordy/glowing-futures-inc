import type { ClientMessage, FromServer } from '../../../world/protocol';

// This page's side of Doris's time: asking for it, waiting, being offered it, the conversation, and
// what is left of any of that when the line goes. It decides nothing and draws nothing: the world says
// what is so, and whoever draws it looks at `now`.

type Over = Extract<FromServer, { type: 'talk.closed' }>['why'];
export type Now =
  /** Nothing going on. `why` it's over, and her last word, if she had one. `busy`, `too-far`, `late`: it never began. */
  | { at: 'none'; why?: Over | 'busy' | 'too-far' | 'late' | 'lost'; line?: string }
  | { at: 'asking' }
  /** In the line. `line`: what she said about it, if anything. */
  | { at: 'waiting'; place: number; line?: string }
  /** `accept` or `pass` before `until` (this page's clock, ms). `back`: she'd like a word herself. */
  | { at: 'offered'; kind: 'turn' | 'back'; until: number; answered?: true }
  /** `greeting`: hers, once, as it begins. `question`: waiting for its answer. `quiet`: that one never got one: `retry` or leave it. */
  | { at: 'talking'; conv: number; greeting?: string; question?: string; quiet?: string };

type Bare = ClientMessage extends infer M ? (M extends { type: `talk.${string}` } ? Omit<M, 'seq' | 'visit'> : never) : never;
export type Options = {
  /** Undefined: there is no line to send it on. Otherwise its number. */
  send(m: Bare): number | undefined;
  now(): number;
  act(): string | undefined;
  /** Something in `now`, or `held`, is different. */
  changed?(): void;
  /** What she says, once. */
  said?(line: string): void;
};
/** What the panel needs of a conversation: the same as src/dorisConversation.ts gives it. */
export type Chat = { ask(text: string): Promise<string | undefined>; cancel(): void };
type Panel = { conv: number; over(): void; answer?: (line: string | undefined) => void };
const ANSWER = 5000; // ms for the world to answer at all

export class Talk {
  now: Now = { at: 'none' };
  /** The line is down: everything is as it was, and nothing can be said. Please hold. */
  held = false;
  #turn = 0;                  // the last one the world knows of
  #shown = 0;                 // the last whose answer he has seen
  #under?: { text: string; act: string; turn: number };
  #over: number[] = [];       // the last conversations he knows are finished: their numbers have no order
  #waits?: { seq: number; for: 'ask' | 'say' | 'accept'; until: number };
  #unsure = false;            // back, and not told yet what is left
  constructor(private o: Options) {}

  /** For the panel. An answer; or undefined, if that question never got one or it is over. Asking the
   * same again after that is a retry. `over`: it ended, and not by `cancel`. */
  chat(over: () => void): Chat | undefined {
    const n = this.now;
    if (n.at !== 'talking') return undefined;
    const { conv } = n;
    this.#panel?.answer?.(undefined);
    this.#missed = undefined;
    const panel: Panel = this.#panel = { conv, over };
    return {
      ask: (text) => new Promise((ok) => {
        const q = this.now;
        if (this.#panel !== panel || q.at !== 'talking' || q.conv !== conv) { ok(undefined); return; }
        panel.answer?.(undefined);
        panel.answer = ok;
        if (!(q.quiet !== undefined && q.quiet === text.trim() ? this.retry() : this.say(text))) { panel.answer = undefined; ok(undefined); }
      }),
      cancel: () => { if (this.#panel !== panel) return; this.#panel = undefined; panel.answer?.(undefined); const q = this.now; if (q.at === 'talking' && q.conv === conv) this.end(); },
    };
  }
  #panel?: Panel;
  /** Talking, and there's no panel for it yet: just granted, or here from another tab or before a reload. */
  get bare() { return this.now.at === 'talking' && !this.#panel; }
  /** What that panel opens on: her greeting, or the answer he missed. */
  get first() { const n = this.now; return (n.at === 'talking' && n.greeting) || this.#missed || ''; }
  #missed?: string;

  // ---------- what he does ----------

  request() { if (this.now.at !== 'none' || this.held) return; const seq = this.o.send({ type: 'talk.request', npc: 'doris' }); if (seq !== undefined) { this.#wait(seq, 'ask'); this.#be({ at: 'asking' }); } }
  leave() { if (this.now.at === 'waiting') this.o.send({ type: 'talk.leave' }); }
  accept() { this.#answer('talk.accept'); }
  pass() { this.#answer('talk.pass'); }
  #offer = 0;
  #answer(type: 'talk.accept' | 'talk.pass') {
    const n = this.now;
    if (n.at !== 'offered' || n.answered) return;
    const seq = this.o.send({ type, offer: this.#offer });
    if (seq === undefined) return;
    this.#wait(seq, 'accept');
    this.#be({ ...n, answered: true });
  }
  /** False: not now. One question at a time, and nothing is kept to be sent later. */
  say(text: string) {
    const n = this.now, act = this.o.act();
    if (n.at !== 'talking' || n.question !== undefined || this.held || !act || !text.trim()) return false;
    return this.#say({ text: text.trim(), act, turn: this.#turn + 1 });
  }
  /** The one that got no answer, again: under its own name, so it can only count once. */
  retry() {
    const n = this.now, u = this.#under;
    if (n.at !== 'talking' || n.quiet === undefined || !u || this.held) return false;
    // (It may never have reached the world at all: then it isn't instead of anything.)
    return this.#say({ ...u, turn: this.#turn + 1 }, u.turn <= this.#turn ? this.#turn : undefined);
  }
  #say(u: { text: string; act: string; turn: number }, retry?: number) {
    const n = this.now as Extract<Now, { at: 'talking' }>, seq = this.o.send({ type: 'talk.say', conv: n.conv, ...u, ...(retry !== undefined && { retry }) });
    if (seq === undefined) return false;
    this.#under = u;
    this.#wait(seq, 'say');
    this.#be({ at: 'talking', conv: n.conv, question: u.text });
    return true;
  }
  /** Done. He sees it end at once; the world hears of it if it can, and otherwise by his not coming back to it. */
  end() {
    const n = this.now;
    if (n.at !== 'talking') return;
    this.o.send({ type: 'talk.end', conv: n.conv });
    this.#finish(n.conv, { at: 'none', why: 'done' });
  }

  // ---------- what the world says ----------

  hear(m: Extract<FromServer, { type: `talk.${string}` }>) {
    this.#unsure = false;
    const n = this.now;
    switch (m.type) {
      case 'talk.place': this.#waits = undefined; this.#be({ at: 'waiting', place: m.place, ...(m.line && { line: m.line }) }); return;
      case 'talk.offer': this.#waits = undefined; this.#offer = m.offer; this.#be({ at: 'offered', kind: m.kind, until: this.o.now() + m.ms }); return;
      case 'talk.grant': this.#waits = this.#under = undefined; this.#turn = this.#shown = 0; this.#be({ at: 'talking', conv: m.conv, greeting: m.line }); return;
      case 'talk.resumed': {
        if (this.#over.includes(m.conv)) { this.o.send({ type: 'talk.end', conv: m.conv }); return; } // he had finished
        if (n.at !== 'talking' || n.conv !== m.conv) { this.#under = undefined; this.#shown = 0; } // another device's, or before a reload
        const u = this.#under, open = !!u && (m.retry !== undefined || u.turn > m.turn);
        this.#turn = m.turn; this.#waits = undefined;
        this.#be({ at: 'talking', conv: m.conv, ...(open && { quiet: u!.text }), ...(!open && u && u.turn > this.#shown && { question: u.text }) });
        return;
      }
      case 'talk.reply':
        if (n.at === 'talking' ? n.conv !== m.conv : this.#over.includes(m.conv)) return;
        this.o.send({ type: 'talk.heard', conv: m.conv, turn: m.turn });
        if (m.turn <= this.#shown) return; // he has it already
        this.#shown = this.#turn = m.turn; this.#waits = this.#under = undefined;
        if (n.at === 'talking') this.#be({ at: 'talking', conv: m.conv });
        this.o.said?.(m.line);
        if (this.#panel) this.#answered(m.line); else this.#missed = m.line;
        return;
      case 'talk.stalled':
        if (n.at !== 'talking' || n.conv !== m.conv || !this.#under || m.turn !== this.#under.turn) return;
        this.#quiet(m.turn);
        return;
      case 'talk.closed':
        this.o.send({ type: 'talk.heard', conv: m.conv, turn: 0 });
        if (m.conv ? this.#over.includes(m.conv) || (n.at === 'talking' && n.conv !== m.conv) : n.at === 'talking') return;
        this.#finish(m.conv, { at: 'none', why: m.why, ...(m.line && { line: m.line }) });
        return;
    }
  }
  /** The world said no to something. True: it was one of these. */
  refused(seq: number, why: string) {
    const w = this.#waits;
    if (w?.seq !== seq) return false;
    this.#waits = undefined;
    if (w.for === 'ask') this.#be({ at: 'none', why: why === 'too-far' ? 'too-far' : 'busy' });
    else if (w.for === 'accept') this.#be({ at: 'none', why: 'expired' });
    // It isn't his any more; or she couldn't, for now.
    else if (why === 'elsewhere') this.#finish((this.now as { conv: number }).conv, { at: 'none', why: 'lost' });
    else this.#quiet();
    return true;
  }
  /** The line went. */
  down() { if (this.now.at === 'none') return; this.held = true; this.#waits = undefined; this.o.changed?.(); }
  /** In a room again, on a new line: what is left comes before the second picture of it. */
  back() { this.#unsure = this.now.at !== 'none'; this.held = false; }
  /** That picture is here, and nothing was said: there is nothing left. */
  seen() { if (!this.#unsure) return; this.#unsure = false; this.#finish('conv' in this.now ? this.now.conv : 0, { at: 'none', why: 'lost' }); }
  /** Another tab has his place, or he has none. */
  stop() { this.held = this.#unsure = false; this.#under = this.#waits = undefined; if (this.now.at !== 'none') this.#be({ at: 'none', why: 'lost' }); }
  /** Now and then: an answer that never came. */
  tick() {
    const w = this.#waits;
    if (!w || this.held || this.o.now() < w.until) return;
    this.#waits = undefined;
    if (w.for === 'ask') this.#be({ at: 'none', why: 'late' });
    // (A question the world has: it says itself when that takes too long.)
  }

  #quiet(turn?: number) { const n = this.now; if (n.at !== 'talking' || !this.#under) return; if (turn !== undefined) this.#turn = turn; this.#waits = undefined; this.#be({ at: 'talking', conv: n.conv, quiet: this.#under.text }); }
  #finish(conv: number, now: Now) { if (conv) this.#over = [...this.#over, conv].slice(-8); this.#under = this.#waits = undefined; this.#be(now); }
  #wait(seq: number, what: 'ask' | 'say' | 'accept') { this.#waits = { seq, for: what, until: this.o.now() + ANSWER }; }
  #answered(line?: string) { const p = this.#panel, f = p?.answer; if (p) p.answer = undefined; f?.(line); }
  #be(now: Now) {
    this.now = now;
    if (now.at !== 'talking') this.#missed = undefined;
    const p = this.#panel;
    if (p && (now.at !== 'talking' || now.conv !== p.conv)) { this.#answered(); this.#panel = undefined; p.over(); }
    else if (now.at === 'talking' && now.quiet !== undefined) this.#answered();
    this.o.changed?.();
  }
}
