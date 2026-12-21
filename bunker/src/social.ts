// Session data only. Events use cast identities and sequence numbers so the
// same history can be read independently of sprites, saves and dialogue.
export type Staff = 'bea' | 'len' | 'kit';
type Kind = 'cover' | 'repay' | 'gossip' | 'rivalry' | 'truce' | 'friendship' | 'chat';
type Fact = { id: number; actor: Staff; recipient: Staff };
type Encounter = { kind: Kind; first: Staff; second: Staff; source?: Fact };
type Memory = Encounter & { id: number };
type Dialogue = [string, string];
export type Exchange = { event: Encounter; lines: Dialogue };
const memoryLimit = 8;

function journal() {
  return {
    recent: [] as Memory[],
    opinion: { bea: 0, len: 0, kit: 0 },
    visits: 0,
  };
}

function latest<T>(items: T[], match: (item: T) => boolean) {
  for (let i = items.length - 1; i >= 0; i--) if (match(items[i])) return items[i];
}

// Opinion changes in speaker order. A dispute always leaves Len wanting
// to clear the air, even if they were on excellent terms beforehand.
const reactions: Record<Kind, [number, number]> = {
  cover: [1, 2], repay: [2, 1], gossip: [1, 2], rivalry: [-5, -1],
  truce: [3, 1], friendship: [1, 1], chat: [1, 1],
};

const greetings = {
  bea: ['You’re back! I saved you a seat by Kevin.', 'Kevin remembers you. He’s waving.'],
  len: ['You again. Good. Hold this end of the tape.', 'Back for the results? Still airtight.'],
  kit: ['My regular reader! That makes circulation two.', 'Back for the late edition? So am I.'],
};

export class SocialLife {
  readonly journals = { bea: journal(), len: journal(), kit: journal() };
  private sequence = 0;
  // An outstanding obligation survives eviction from short-term memory.
  private owed?: Fact;
  private lastReported = 0;

  bond(who: Staff, other: Staff) {
    const score = this.journals[who].opinion[other];
    return score >= 2 ? 'friend' : score <= -2 ? 'rival' : 'colleague';
  }

  invitation(who: Staff, host: Staff) {
    if (this.owed?.recipient === who && this.owed.actor === host) return 24;
    return this.journals[who].opinion[host] * 4;
  }

  // Solo keeps its original counters. Shared histories use opaque world keys.
  #visits = new Map<string, Record<Staff, number>>();

  saveState(keep: (key: string) => boolean) {
    const { journals, sequence, owed, lastReported } = this;
    return { journals, sequence, owed, lastReported, visits: [...this.#visits].filter(([key]) => keep(key)) };
  }

  restoreState(state: ReturnType<SocialLife['saveState']>) {
    for (const id of ['bea', 'len', 'kit'] as const) this.journals[id] = state.journals[id];
    this.sequence = state.sequence;
    this.owed = state.owed;
    this.lastReported = state.lastReported;
    this.#visits = new Map(state.visits);
  }

  recognition(key: string) {
    return { ...(this.#visits.get(key) ?? { bea: 0, len: 0, kit: 0 }) };
  }

  forget(key: string) { this.#visits.delete(key); }

  visit(who: Staff, key?: string) {
    const j = this.journals[who];
    let previous: number;
    if (key === undefined) previous = j.visits++;
    else {
      const counts = this.recognition(key);
      previous = counts[who]++;
      this.#visits.set(key, counts);
    }
    // Leave room for the changing station lines between greetings.
    if (previous % 3 === 0) return;
    if (who === 'kit') {
      const report = latest(j.recent, e => e.kind === 'gossip');
      if (report && previous % 3 === 1) return report.first === 'bea'
        ? 'Welcome back! Bea says she took Len’s watch.'
        : 'You again! Len says Bea took his watch.';
    }
    return greetings[who][(previous % 3) - 1];
  }

  // Cast order is also speaking order. Only an eyewitness can tell Kit,
  // and only about a specific watch that Kit hasn't heard about yet.
  plan(first: Staff, second: Staff): Exchange {
    const exchange = (kind: Kind, lines: Dialogue, source?: Fact): Exchange =>
      ({ event: { first, second, kind, source }, lines });
    const recent = this.journals[first].recent;
    const last = latest(recent, e => e.first === first && e.second === second);
    if (second === 'len') {
      if (this.owed) return exchange('repay', [
        'I’ve still got the whole morale roll to call.',
        'You took my watch, Bea. I’ve done your roll.',
      ], this.owed);
      if (this.bond(first, second) === 'friend' && last?.kind !== 'friendship')
        return exchange('friendship', ['Same table, Len?', 'I bolted it down for us.']);
      return exchange('cover', [
        'Len, I took the first door watch for you.',
        'A whole cup of tea. Still hot at the bottom.',
      ]);
    }

    if (first === 'len' && this.bond(first, second) === 'rival') return exchange('truce', [
      'I was short with you. Here’s the seal report.',
      'I’ll print it in full. Both words.',
    ]);
    const watch = latest(recent, e => e.kind === 'cover');
    if (watch && watch.id > this.lastReported) {
      return exchange('gossip', first === 'bea'
        ? ['I took Len’s watch. He had tea sitting down.', 'Sitting down? I’ll need a second source.']
        : ['Bea took my watch. I got a hot cup of tea.', 'Local man reaches bottom of cup. Page one.'],
      { id: watch.id, actor: watch.first, recipient: watch.second });
    }
    if (first === 'len') {
      if (!last || last.kind === 'chat') return exchange('rivalry', [
        'Kit, a draught is not a breach.',
        'It took my headline clean off the desk.',
      ]);
      return exchange('chat', ['No daylight round the seal.', 'Lovely. I can reuse yesterday’s photo.']);
    }
    if (this.bond(first, second) === 'friend' && last?.kind !== 'friendship')
      return exchange('friendship', ['My favourite reporter! Any news?', 'Saved you the first copy, Bea.']);
    return exchange('chat', last?.kind === 'chat'
      ? ['Doris wants more local news.', 'I’ve narrowed it down to this floor.']
      : ['Kevin’s grown a third leaf.', 'Can I quote him?']);
  }

  complete(event: Encounter) {
    const memory = { ...event, id: ++this.sequence };
    const { first, second, kind } = event;
    if (kind === 'cover') this.owed = { id: memory.id, actor: first, recipient: second };
    if (kind === 'repay') this.owed = undefined;
    if (kind === 'gossip' && event.source) this.lastReported = event.source.id;
    const remember = (who: Staff, other: Staff, change: number) => {
      const j = this.journals[who];
      j.recent.push(memory);
      if (j.recent.length > memoryLimit) j.recent.shift();
      j.opinion[other] = Math.max(-3, Math.min(3, j.opinion[other] + change));
    };
    // Len takes inaccurate reporting personally. Kit values a good source.
    const [a, b] = reactions[kind];
    remember(first, second, a);
    remember(second, first, b);
    return memory;
  }
}
