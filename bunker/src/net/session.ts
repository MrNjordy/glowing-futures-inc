import { Cooldown, isChoice, type Choice } from '../../../world/morale';
import { Angler } from './angler';
import { Household, ofVisit } from './household';
import { Talk } from './talk';
import { CLOSED, PROTOCOL, type Crowd, type Dir, type FromBrowser, type FromServer, type FrameActor, type Look, type Npc, type RoomMessage, type StaffId } from '../../../world/protocol';

// This page's line to the shared bunker: getting in, what it sends, what it believes, and
// what it does when the line goes. Nothing here draws, and nothing is the browser's own:
// the socket, the clock and the storage are handed in, so all of it can be tried without one.

type Point = { x: number; y: number };
type Emote = Extract<RoomMessage, { type: 'emote' }>['emote'];
/** `seat`: he sits, on that one, by its number in this room (world/core/seats.ts). */
type Pose = Point & { facing: Dir; moving: boolean; seat?: number };
type Place = { room: string; at: Point };

/** joining: on the way in. down: the line went, trying again. The next three wait for the player. The last two are over:
 * no place for him (`full`: he may be in the line for one), or nobody was there for too long (`idle`). */
export type Phase = 'joining' | 'here' | 'down' | 'taken' | 'replaced' | 'version' | 'full' | 'idle';

/** What is used of a WebSocket. */
export type Wire = {
  send(text: string): void; close(): void; readonly readyState?: number;
  onopen: (() => void) | null; onmessage: ((e: { data: string }) => void) | null; onclose: ((e: { code: number }) => void) | null;
};
export type Options = {
  open(): Wire;
  ticket(): Promise<string>;
  look?: Look;
  /** This tab's secret for coming back, kept across a reload. */
  secret: { get(): string | undefined; set(secret: string | undefined): void };
  /** What this tab calls itself to the world, and tells nobody else: the same on every line. */
  claim: string;
  /** His secret for the line for a place, if he waits in it or one is held for him (net/queue.ts). */
  wait?: { get(): string | undefined; set(secret: string | undefined): void };
  /** Whether he may be counted in his room, on everybody's map. */
  onMap?(): boolean;
  /** Who is where, for the map, is different. */
  crowd?(): void;
  /** Whether nobody has been here for too long: then it doesn't take a place again by itself. */
  away?(): boolean;
  now(): number;
  later(f: () => void, ms: number): unknown;
  random(): number;
  /** In a room: the first time, through a door, or back. `fresh`: a new start after the line was lost,
   * as the world says. Said again if he is back once more before he was `here`. */
  placed?(o: { back: boolean; fresh: boolean }): void;
  frame?(tick: number, actors: Iterable<FrameActor>): void;
  phase?(p: Phase): void;
  /** A new name for one act, never used before by anybody. */
  act?(): string;
  /** With Doris: something in `doris` is different, or she says something, to him alone. */
  doris?: { changed?(): void; said?(line: string): void };
  /** Aloud in this room, once, as it starts. */
  said?(id: Npc, line: string): void;
  emoted?(id: string, emote: Emote): void;
};

export const WALK = 100;       // ms between positions while walking
const TURN = 70;        // and at least this between any two: the server takes 20 messages a second
const SILENT = 1500;    // ms without a frame, or without an answer to his steps: everyone stands still
const DEAD = 3000;      // and then this line is given up
const JOIN = 6000;      // ms to get in
const STOOD = 500;      // ms between two looks at the clock: more, and it was this page that stood still, not the line
const LATE = 100;       // and by how much a timer is late then
const HELD = 500;       // ms he may walk on in the next room before the world has let him in
const FRESH = 3000;     // ms a line with a question on it is trusted: nothing is heard on it meanwhile
const CLICK = 20_000;   // ms a click on "Continue here" counts for, if its answer is lost
const REST = 2100;      // ms between journeys by map or lift
const STEP = 500;       // and by a door in the Residential Wing
const TRIP = 9000;      // ms a journey may take in all
const ANSWER = 5000;    // ms to wait for a colleague's answer, or the bell's
const GRACE = 15_000;   // ms the world keeps his place, and so what he had asked
const AGAIN = [250, 500, 1000, 2000, 5000];
const ANEW = 1000;      // ms before trying again when his sign-in was over: this browser may be about to hear of a new one

type Trip = { to: string; by?: 'lift' | 'door'; ok(p: Place): void; no(why: Error): void; seq?: number; tries: number; until: number };
/** Something asked of a colleague, not answered yet: done once, however often it has to be sent. */
type Ask = { npc: StaffId; act: string; visit: number; seq?: number; until: number; ok(line: string): void; no(why: Error): void };
type Ring = { seq: number; until: number; ok(called: boolean): void; no(why: Error): void };

export class Session {
  phase: Phase = 'joining';
  room = '';
  self = '';
  /** Everyone in the room, by the last frame. */
  readonly actors = new Map<string, FrameActor>();
  /** Whether `actors` is a whole picture of this room. */
  whole = false;
  pose: Point = { x: 0, y: 0 };
  #surface = false;
  #crowd?: Crowd;
  /** The last line went because what this browser was signed in with was over. Until he is in again. */
  ended = false;

  #turn = 0;              // which line this is: anything heard from an earlier one is dropped
  #step = 0;              // which attempt to get in on it: by itself, then by a click
  #wire?: Wire;
  #tries = 0;
  #since = 0;             // when this line got in
  #frameAt = 0;
  #been = false;
  #fresh = false;         // the world says this is a new start, and he hasn't been in to see it yet
  #challenge?: string;
  #askedAt = 0;
  #asking = false;        // the place has been asked for on this line
  #holder?: string;       // which tab has his place, as he was last told
  /** "Continue here", clicked: instead of that tab, and no other. `sent`: on some line, whatever became of it.
   * `failed`: a line went before it could be. */
  #click?: { holder?: string; until: number; sent: boolean; failed: boolean };
  #visit = 0;
  #rev = 0;
  #asked = false;         // a whole picture has been asked for
  #seq = 0;
  #now?: Pose;
  #sent?: Pose & { at: number };
  #door?: { seq: number; at: number };
  #trip?: Trip;
  #travelled = -Infinity; // when he last did, or was told it was too soon
  #ask?: Ask;
  #ring?: Ring;
  #still = false;         // out of sight: he should be standing, as soon as the world can be told
  #refused = 0;           // the last move refused, not yet settled
  #settled = 0;           // refusals up to here came from before he was put right
  #steps: { seq: number; at: number }[] = []; // sent, and not yet dealt with as far as is known
  #looked?: number;       // when this page last looked at the clock
  #excused = false;       // it has been given that time once, and nothing was heard since
  #fix?: Point;

  /** His time with Doris. */
  readonly doris: Talk;
  /** His fishing. */
  readonly fish: Angler;
  /** The Residential Wing, and what is his own. */
  readonly homes: Household;
  #utc = { at: 0, is: 0 }; // the world's calendar as he came in, and this page's own clock then
  constructor(private o: Options) {
    this.fish = new Angler({ now: o.now, utc: () => this.#utc.is + o.now() - this.#utc.at,
      send: (m) => { if (!this.#open) return undefined; this.#post({ ...m, seq: ++this.#seq, visit: this.#visit } as FromBrowser); return this.#seq; } });
    this.homes = new Household({ now: o.now, act: () => o.act?.() ?? crypto.randomUUID(),
      send: (m) => { if (!this.#open) return undefined; this.#post({ ...m, seq: ++this.#seq, ...(ofVisit(m) && { visit: this.#visit }) } as FromBrowser); return this.#seq; } });
    this.doris = new Talk({ now: o.now, act: () => o.act?.(), changed: () => o.doris?.changed?.(), said: (line) => o.doris?.said?.(line),
      send: (m) => {
        if (this.phase !== 'here' ? m.type !== 'talk.heard' && m.type !== 'talk.end' : m.type !== 'talk.heard' && this.silent) return undefined;
        const seq = ++this.#seq;
        if (m.type === 'talk.request') { if (!this.#open) return undefined; this.#upToDate(); this.#post({ ...m, seq: ++this.#seq, visit: this.#visit } as FromBrowser); return this.#seq; }
        this.#post((m.type === 'talk.leave' ? { ...m, seq, visit: this.#visit } : { ...m, seq }) as FromBrowser);
        return seq;
      } });
  }

  readonly cooldown = new Cooldown();
  onMorale?: (id: string, code: Choice) => void;
  morale(code: Choice) {
    if (!this.#open || !isChoice(code) || this.cooldown.remaining(code, this.o.now())) return;
    this.#post({ type: 'morale', seq: ++this.#seq, visit: this.#visit, code });
  }
  get silent() { return this.phase !== 'here' || this.o.now() - Math.min(this.#frameAt, this.#steps[0]?.at ?? Infinity) > SILENT; }
  get frozen() { return this.silent || !!this.#trip || (!!this.#door && this.o.now() - this.#door.at > HELD); }
  /** Whether the door to the surface is open. Undefined: the world hasn't shown him this room yet. */
  get surface() { return this.whole && !this.between ? this.#surface : undefined; }
  get between() { return !!this.#door || !!this.#trip; }
  /** Which line he is on, never the same again once it has gone; 0 while there is none. */
  get line() { return this.silent ? 0 : this.#turn; }

  // ---------- getting in ----------

  start() { void this.#dial(); }

  async #dial() {
    const turn = ++this.#turn, mine = () => turn === this.#turn, resume = this.o.secret.get(), wait = this.o.wait?.get();
    if (this.#been && this.o.away?.()) { this.o.secret.set(undefined); this.#stop('idle'); return; }
    let hello: FromBrowser;
    this.#asking = false;
    this.#inTime();
    if (wait) hello = { type: 'hello', v: PROTOCOL, wait, take: true, claim: this.o.claim, ...(this.o.look && { look: this.o.look }) };
    else if (resume) hello = { type: 'hello', v: PROTOCOL, resume, claim: this.o.claim };
    else {
      let ticket: string;
      try { ticket = await this.o.ticket(); } catch { if (mine()) this.#lose(); return; }
      if (!mine()) return;
      this.#inTime(); // (the ticket took its own time: the line gets all of its)
      hello = { type: 'hello', v: PROTOCOL, ticket, queue: 'full', claim: this.o.claim, ...(this.o.look && { look: this.o.look }) };
    }
    let wire: Wire;
    try { wire = this.#wire = this.o.open(); } catch { this.#lose(); return; }
    this.#seq = 0;
    wire.onopen = () => { if (mine()) wire.send(JSON.stringify(hello)); };
    wire.onmessage = (e) => { if (mine()) this.#hear(JSON.parse(e.data) as FromServer); };
    wire.onclose = (e) => { if (mine()) this.#closed(e.code); };
  }

  /** In within a while from now, or this line is given up. */
  #inTime(ms = JOIN) {
    const turn = this.#turn, step = ++this.#step;
    const waiting = () => turn === this.#turn && step === this.#step && this.phase !== 'here' && this.phase !== 'taken', due = this.o.now() + ms;
    // Late: this page stood still, and what it waits for may be here already, not read yet. Once, it gets more time.
    this.o.later(() => { if (!waiting()) return; if (this.o.now() - due > LATE) this.o.later(() => { if (waiting()) this.#lose(); }, DEAD); else this.#lose(); }, ms);
  }

  /** Someone asked for it on this page: only ever by a click, and only instead of the tab he was told about. */
  continueHere() {
    if (this.phase !== 'taken' && this.phase !== 'replaced') return;
    this.#click = { holder: this.#holder, until: this.o.now() + CLICK, sent: false, failed: false };
    if (this.#challenge && this.#wire && this.o.now() - this.#askedAt < FRESH) { this.#confirm(this.#challenge); return; }
    // Too late for that one, or that line may have died unnoticed while the question stood
    // there: in again, and this click still counts, once.
    this.#hangUp(); this.#challenge = undefined;
    this.#be('joining');
    void this.#dial();
  }
  #confirm(challenge: string) {
    this.#challenge = undefined;
    this.#be('joining');
    // No answer: in again on another line. If this was done, the world knows this tab; if not, it is asked for again.
    this.#click!.sent = this.#asking = true;
    this.#post({ type: 'takeover', challenge });
    this.#inTime(DEAD);
  }
  #taken({ challenge, holder }: Extract<FromServer, { type: 'taken' }>) {
    const click = this.#click, turn = this.#turn, heard = this.o.now();
    this.#holder = holder;
    // Still the tab he clicked about, and not too long ago. Looked at as it is sent, not before:
    // a page out of sight has its timers run late, by a minute or more.
    const counts = () => !!click?.holder && click.holder === holder && this.o.now() < click.until;
    // Another has it by now, or it was too long ago: that is a new question, as old as the answer it came with.
    const ask = () => { this.#fresh = false; this.#click = undefined; this.#challenge = challenge; this.#askedAt = heard; this.doris.stop(); /* it is with that tab, and the question to him must not be under hers */ this.#be('taken'); };
    const answer = () => { if (counts()) this.#confirm(challenge); else ask(); };
    // Refused a moment ago, on this very line: that tab is just coming back, so the world is given time to let it.
    if (this.#asking && counts()) this.o.later(() => { if (turn === this.#turn && this.#click === click) answer(); }, AGAIN[0]);
    else answer();
  }

  #be(p: Phase) { if (p === this.phase) return; this.phase = p; this.o.phase?.(p); }

  /** Let go of this line, whatever is still on it. */
  #hangUp() {
    this.#turn++;
    const wire = this.#wire; this.#wire = undefined;
    this.whole = false; this.#door = undefined; this.#sent = undefined; this.#refused = 0; this.#steps.length = 0;
    const trip = this.#trip; this.#trip = undefined;
    this.fish.down(); this.homes.down();
    try { wire?.close(); } catch { /* it never opened */ }
    trip?.no(new Error('lost'));
    // The bell isn't rung twice. What he asked a colleague is, if he comes back to the same place.
    const ring = this.#ring; this.#ring = undefined; ring?.no(new Error('lost'));
    if (this.#ask?.seq !== undefined) { this.#ask.seq = undefined; this.#ask.until = this.o.now() + GRACE; }
  }
  #drop(why: string) { const ask = this.#ask; this.#ask = undefined; ask?.no(new Error(why)); }
  #stop(p: Phase) { this.doris.stop(); this.#fresh = false; this.#hangUp(); this.homes.drop(); this.#drop('lost'); this.#challenge = this.#click = undefined; this.#be(p); }
  #lose(after?: number) {
    // A click that reached nobody is tried once more, and not kept for later than that.
    const click = this.#click;
    if (click && !click.sent) { if (click.failed) this.#click = undefined; else click.failed = true; }
    if (this.phase === 'here' && this.o.now() - this.#since > 5000) this.#tries = 0;
    this.#hangUp(); this.#challenge = undefined; this.doris.down();
    this.#be('down');
    const turn = this.#turn, wait = after ?? AGAIN[Math.min(this.#tries++, AGAIN.length - 1)];
    this.o.later(() => { if (turn === this.#turn) void this.#dial(); }, wait * (0.85 + 0.3 * this.o.random()));
  }
  #closed(code: number) {
    if (code === CLOSED.replaced) { this.o.secret.set(undefined); this.#stop('replaced'); }
    else if (code === CLOSED.version) this.#stop('version');
    else if (code === CLOSED.full) { this.o.wait?.set(undefined); this.#none('full'); }
    else if (code === CLOSED.idle) this.#none('idle');
    // Signed out, in as another, or only signed in again: his secret says which. It opens his place for the same employee alone.
    else if (code === CLOSED.ended) { this.ended = true; this.#lose(ANEW); }
    // Nobody chose in time: the question stays up, and nothing is tried without an answer.
    else if (this.phase === 'taken') { this.#hangUp(); this.#challenge = undefined; }
    else if (code === CLOSED.gone) this.#over();
    else this.#lose();
  }
  /** That place is nobody's any more, or another tab's. The world did answer, so there's no need to wait long: in again, afresh. */
  #over() {
    this.o.secret.set(undefined); this.o.wait?.set(undefined); this.#drop('lost'); this.#tries = 0; this.#lose();
  }

  /** No place, and none asked for again from here. */
  #none(p: 'full' | 'idle') { this.o.secret.set(undefined); this.#stop(p); }

  /** Somebody is here. False: it can't be said just now. */
  active() { if (this.phase !== 'here') return false; this.#post({ type: 'active' }); return true; }
  /** How many are here, and in which rooms, as far as they may be shown. Undefined: the world hasn't said, on this line. */
  get crowd() { return this.phase === 'here' ? this.#crowd : undefined; }
  /** He has changed his mind about the map. (Without a line, it is said on the next.) */
  tellMap() { if (this.phase === 'here') this.#post({ type: 'map', on: this.o.onMap?.() ?? true }); }
  /** Out of the bunker, and his place is free at once. */
  leave() { if (this.phase === 'here') this.#post({ type: 'leave' }); this.#none('idle'); }

  // ---------- what the world says ----------

  #hear(m: FromServer) {
    switch (m.type) {
      case 'ping': this.#post({ type: 'pong', n: m.n }); return;
      case 'talk.place': case 'talk.offer': case 'talk.grant': case 'talk.reply': case 'talk.stalled': case 'talk.resumed': case 'talk.closed':
        if (m.visit === this.#visit) this.doris.hear(m); return;
      case 'fish.line': case 'fish.on': case 'fish.card': case 'fish.book': if (m.visit === this.#visit) this.fish.hear(m); return;
      case 'bottle': if (m.visit === this.#visit && m.room === this.room) for (const f of this.homes.pours) f(m.id, m.from); return;
      case 'swim': if (m.visit === this.#visit) this.fish.passing(); return;
      case 'home': case 'wing': case 'things': case 'homes': case 'salvage': if (m.visit === this.#visit) this.homes.hear(m); return;
      case 'welcome': this.#utc = { at: this.o.now(), is: m.clock.utc }; this.homes.hear(m); return;
      case 'waiting': this.o.wait?.set(m.wait); this.#none('full'); return;
      case 'queue': case 'offer': this.#none('full'); return; // (still in the line, after all)
      case 'idle': this.#none('idle'); return;
      case 'session': this.o.secret.set(m.resume); this.o.wait?.set(undefined); this.#fresh ||= m.fresh; this.#crowd = undefined; this.#post({ type: 'ready' }); this.#post({ type: 'map', on: this.o.onMap?.() ?? true }); return;
      case 'crowd': this.#crowd = { all: m.all, rooms: m.rooms }; this.o.crowd?.(); return;
      case 'version': this.#stop('version'); return;
      case 'taken': this.#taken(m); return;
      case 'replaced': this.#holder = m.holder; this.o.secret.set(undefined); this.#stop('replaced'); return;
      case 'gone': this.#over(); return;
      case 'stale': this.#lose(); return;
      case 'placed': this.#placed(m); return;
      case 'snapshot': case 'delta': if (m.visit === this.#visit) this.#frame(m); return;
      case 'refused': if (m.visit === this.#visit) this.#no(m); return;
      // At once, not a quarter of a second later like the rest of what they do.
      case 'left': if (m.visit === this.#visit) this.actors.delete(m.id); return;
      case 'line': if (m.visit === this.#visit) this.o.said?.(m.id, m.line); return;
      case 'morale':
        if (m.visit === this.#visit && m.room === this.room && isChoice(m.code) && this.#open && this.actors.get(m.id)?.kind === 'human') {
          if (m.id === this.self) this.cooldown.mark(m.code, this.o.now());
          this.onMorale?.(m.id, m.code);
        }
        return;
      case 'emote': if (m.visit === this.#visit) this.o.emoted?.(m.id, m.emote); return;
      case 'answer': { const ask = this.#ask; if (m.visit !== this.#visit || ask?.act !== m.act) return; this.#ask = undefined; ask.ok(m.line); return; }
      case 'bell': { const ring = this.#ring; if (m.visit !== this.#visit || ring?.seq !== m.seq) return; this.#ring = undefined; ring.ok(m.called); return; }
    }
  }

  #placed(m: Extract<FromServer, { type: 'placed' }>) {
    const now = this.o.now(), trip = this.#trip, door = this.#door, at = { x: m.x, y: m.y }, same = m.self === this.self && m.room === this.room;
    this.room = m.room; this.self = m.self; this.#visit = m.visit; this.pose = at;
    this.actors.clear(); this.whole = false; this.#rev = 0; this.#asked = false; this.#click = this.#holder = undefined;
    this.homes.hear(m);
    this.#sent = undefined; this.#refused = this.#settled = 0; this.#fix = undefined;
    const byTrip = trip?.seq !== undefined && m.seq === trip.seq, byDoor = !!door && m.seq === door.seq;
    this.#door = undefined;
    // Back in the same stay, and still on this screen: he had walked on before he knew the line was gone. That is said
    // again, and he stays where he stands unless the world says it is further than he could have come.
    const on = !byTrip && !byDoor && same ? this.#now : undefined;
    if (!byDoor) this.#now = undefined;
    if (byTrip) { this.#trip = undefined; this.#travelled = now; } else if (on) this.#move(this.#now = { ...on, moving: false }); else if (!byDoor) this.#fix = { ...at };
    const back = !byTrip && !byDoor;
    if (back) this.doris.back();
    this.fish.back(back && same && !this.#fresh);
    this.o.placed?.({ back, fresh: back && this.#been && this.#fresh });
    if (byTrip) trip!.ok({ room: m.room, at });
    // Only the same person, in the same stay, asks again.
    if (this.#ask) { if (back && !this.#fresh && this.#ask.visit === m.visit) this.#request(); else this.#drop('elsewhere'); }
  }

  #frame(m: Extract<FromServer, { type: 'snapshot' | 'delta' }>) {
    if (m.type === 'snapshot') {
      this.actors.clear();
      for (const a of m.actors) this.actors.set(a.id, a);
      this.whole = true; this.#asked = false;
    } else {
      if (!this.whole || m.base !== this.#rev) {
        // One is missing: a whole picture, asked for once, and nothing believed until it's here.
        this.whole = false;
        if (!this.#asked) { this.#asked = true; this.#post({ type: 'resync', visit: this.#visit }); }
        return;
      }
      for (const a of m.changed) {
        const known = this.actors.get(a.id);
        this.actors.set(a.id, a.kind === 'human' && !('look' in a) && known?.kind === 'human' ? { ...a, look: known.look } : a as FrameActor);
      }
      for (const id of m.gone) this.actors.delete(id);
    }
    if (m.rev > 1) this.doris.seen(); // (the first is sent with his place, ahead of anything said to him)
    this.#surface = !!m.surface;
    this.#rev = m.rev; this.pose = m.pose; this.#frameAt = this.o.now(); this.#excused = false;
    while (this.#steps.length && this.#steps[0].seq <= m.ack) this.#steps.shift();
    this.homes.dealt(m.ack);
    // A move was refused, and no later one has been taken since: he goes back to where the world has him.
    if (this.#refused && m.ack >= this.#refused) {
      if (m.moved < this.#refused) { this.#fix = { ...m.pose }; this.#settled = this.#seq; }
      this.#refused = 0;
    }
    if (this.phase !== 'here') { this.#since = this.o.now(); this.#been = true; this.#fresh = this.ended = false; this.#be('here'); }
    this.#stand(m);
    this.o.frame?.(m.tick, this.actors.values());
    this.tick();
  }

  #no(m: Extract<FromServer, { type: 'refused' }>) {
    if (this.doris.refused(m.seq, m.why) || this.fish.refused(m.seq, m.why) || this.homes.refused(m.seq, m.why)) return;
    if (this.#ask?.seq === m.seq) { this.#drop(m.why); return; }
    const ring = this.#ring;
    if (ring?.seq === m.seq) { this.#ring = undefined; ring.no(new Error(m.why)); return; }
    const trip = this.#trip;
    if (trip && m.seq === trip.seq) {
      if (m.why === 'too-fast' && ++trip.tries < 3) { trip.seq = undefined; this.#travelled = this.o.now(); return; }
      this.#trip = undefined; trip.no(new Error(m.why));
    } else if (m.seq === this.#door?.seq) this.#door = undefined; // the screen is a room ahead: see `correction`
    else if (m.at && m.seq > this.#settled) this.#refused = Math.max(this.#refused, m.seq);
  }

  // ---------- what this page says ----------

  #post(m: FromBrowser) { if ((this.#wire?.readyState ?? 1) > 1) return; try { this.#wire?.send(JSON.stringify(m)); } catch { /* closing: `onclose` says so */ } }
  #move(w: Pose) {
    this.#sent = { ...w, at: this.o.now() };
    this.#steps.push({ seq: this.#seq + 1, at: this.o.now() });
    this.#post({ type: 'move', seq: ++this.#seq, visit: this.#visit, x: w.x, y: w.y, facing: w.facing, moving: w.moving, ...(w.seat !== undefined && { seat: w.seat }) });
  }

  /** Now and then even if nothing is drawn: a silent line, a journey waiting its turn. */
  tick() {
    const now = this.o.now(), trip = this.#trip, stood = now - (this.#looked ?? now);
    this.#looked = now;
    // This page stood still (drawing a room): what came meanwhile hasn't been read, so nobody was silent. Once, until
    // something is heard: out of sight its timers are always slow, and a line that is gone has to be found out there too.
    if (stood > STOOD && !this.#excused) { this.#excused = true; this.#frameAt = Math.min(now, this.#frameAt + stood); for (const s of this.#steps) s.at = Math.min(now, s.at + stood); }
    if (this.phase === 'here' && now - this.#frameAt > DEAD) { this.#lose(); return; }
    this.doris.tick(); this.homes.tick();
    if (this.#ask && now > this.#ask.until) this.#drop('late');
    if (this.#ring && now > this.#ring.until) { const { no } = this.#ring; this.#ring = undefined; no(new Error('late')); }
    if (!trip) return;
    if (now > trip.until) { this.#trip = undefined; trip.no(new Error('late')); return; }
    if (trip.seq !== undefined || this.#door || !this.whole || this.silent || now < this.#travelled + (trip.by === 'door' ? STEP : REST)) return;
    if (this.#now) this.#move(this.#now = { ...this.#now, moving: false });
    trip.seq = ++this.#seq;
    this.#post({ type: 'travel', seq: trip.seq, visit: this.#visit, to: trip.to, ...(trip.by && { by: trip.by }) });
  }

  /** Once a frame, where he stands. It decides what's worth sending: starts, stops and turns
   * at once, the way between ten times a second, and always the last. */
  moved(here: string, at: Point | undefined, facing: Dir, moving: boolean, seat?: number) {
    // The room on screen may be a moment behind: its places mean nothing in the next one.
    this.#still = false; // something is drawn again: from here on, this says what he does
    if (here !== this.room && !this.#door) { this.tick(); return; }
    // The world has just put him somewhere else, and the screen hears of it later in this same frame: where he stood is nothing to say.
    if (this.#fix && !this.#door) { this.tick(); return; }
    this.#now = at ? { x: at.x, y: at.y, facing, moving, seat } : this.#now && { ...this.#now, moving: false, seat: undefined };
    const w = this.#now, s = this.#sent;
    this.tick();
    if (!w || this.silent || this.#door || this.#trip?.seq !== undefined) return;
    const turned = !s || s.facing !== w.facing || s.moving !== w.moving || s.seat !== w.seat;
    if (!turned && Math.hypot(w.x - s.x, w.y - s.y) < 0.001) { const me = this.actors.get(this.self); this.fish.tick(me?.kind === 'human' ? me.rod : undefined); return; }
    if (s && this.o.now() - s.at < (turned ? TURN : WALK)) return;
    this.#move(w);
  }
  /** The page is out of sight, so nothing more will be drawn or sent: he stops where he is. */
  still() {
    this.#still = true;
    if (!this.#now || this.silent || this.between) return;
    this.#move(this.#now = { ...this.#now, moving: false });
  }
  /** Still out of sight, and the world, having dealt with all this page said, has him walking: in a
   * doorway or a silence it couldn't be told, or it refused the step. He stops where it has him. */
  #stand(m: { ack: number; pose: Point }) {
    const me = this.actors.get(this.self);
    if (!this.#still || this.between || m.ack < this.#seq || me?.kind !== 'human' || !me.moving) return;
    this.#move(this.#now = { ...m.pose, facing: me.facing, moving: false });
  }

  /** Through a doorway: the step that led there, then the door. */
  walked(to: string) {
    if (!this.#now || this.phase !== 'here' || this.between) return;
    this.#move(this.#now);
    const after = this.#seq;
    this.#door = { seq: ++this.#seq, at: this.o.now() };
    this.#post({ type: 'door', seq: this.#seq, visit: this.#visit, to, after });
    this.#now = undefined; // that was the last room's
  }

  travel(to: string, by?: Trip['by']) {
    return new Promise<Place>((ok, no) => {
      if (this.#trip || this.silent) { no(new Error('down')); return; }
      this.#trip = { to, by, ok, no, tries: 0, until: this.o.now() + TRIP };
      this.tick();
    });
  }

  /** Whether anything can be asked of the world now. */
  get #open() { return !this.silent && !this.between && this.whole; }
  /** The world has him where he is on screen, before he asks for something within reach. */
  #upToDate() { const w = this.#now, s = this.#sent; if (w && (!s || s.x !== w.x || s.y !== w.y)) this.#move(w); }
  #request() {
    const ask = this.#ask!;
    ask.seq = ++this.#seq; ask.until = this.o.now() + ANSWER;
    this.#post({ type: 'talk.request', seq: ask.seq, visit: this.#visit, npc: ask.npc, act: ask.act });
  }
  /** Walking up to a colleague, who waits a moment. Null: gone somewhere else after all. */
  approach(npc: Npc | null) {
    if (!this.#open) return;
    if (npc) this.#upToDate();
    this.#post({ type: 'approach', seq: ++this.#seq, visit: this.#visit, npc });
  }
  /** What a colleague says, to him alone. Fails with the world's reason, or `down`, `lost`, `late`. */
  talk(npc: StaffId) {
    return new Promise<string>((ok, no) => {
      const act = this.o.act?.();
      if (!act || this.#ask || !this.#open) { no(new Error('down')); return; }
      this.#upToDate();
      this.#ask = { npc, act, visit: this.#visit, until: 0, ok, no };
      this.#request();
    });
  }
  /** Doris's bell. True: she's been called. False: she had been already, or she's back. */
  ring() {
    return new Promise<boolean>((ok, no) => {
      if (this.#ring || !this.#open) { no(new Error('down')); return; }
      this.#upToDate();
      this.#ring = { seq: ++this.#seq, until: this.o.now() + ANSWER, ok, no };
      this.#post({ type: 'bell', seq: this.#seq, visit: this.#visit });
    });
  }

  /** Open or shut the door to the surface, for everybody. What becomes of it is in the frames. */
  openSurface(open: boolean) {
    if (!this.#open) return;
    this.#upToDate();
    this.#post({ type: 'surface', seq: ++this.#seq, visit: this.#visit, open });
  }

  /** Somebody else sits there. */
  taken(seat: number) {
    for (const a of this.actors.values()) if (a.kind === 'human' && a.id !== this.self && a.seat === seat) return true;
    return false;
  }
  /** He sat down, and the world, having dealt with that, has him on his feet: somebody else was there first. */
  get upright() {
    const me = this.actors.get(this.self), said = this.#sent?.seat;
    return said !== undefined && this.whole && !this.#steps.length && me?.kind === 'human' && me.seat !== said;
  }

  correction(here: string): Place | undefined {
    if (this.phase !== 'here' || this.between || !this.whole) return undefined;
    const fix = this.room === here ? this.#fix : this.pose;
    this.#fix = undefined;
    return fix && { room: this.room, at: { ...fix } };
  }
}
