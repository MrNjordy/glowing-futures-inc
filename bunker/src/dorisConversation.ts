import type { Exchange, Staff } from './social';

type Report = Exchange['event'] & { id: number };
const names = { bea: 'Bea', len: 'Len', kit: 'Kit' };
function bulletin(e: Report) {
  const a = names[e.first], b = names[e.second];
  switch (e.kind) {
    case 'cover': return 'I heard Bea tell Len she took his door watch. He finished a cup of tea while it was still hot.';
    case 'repay': return 'I heard Len tell Bea he’s done her roll call. That squares them up for the door watch.';
    case 'gossip': return `I heard ${a} tell Kit about Bea taking Len’s watch. I expect the tea will make the front page.`;
    case 'rivalry': return 'I heard Len and Kit disagree over a draught. Len says the door is fine. Kit lost a headline.';
    case 'truce': return 'I heard Len apologise to Kit. She’s giving his two-word report a whole column.';
    case 'friendship': return `I heard ${a} and ${b} chatting. I’d put them down for adjacent seats at the picnic.`;
    case 'chat': return `I heard ${a} and ${b} chatting in the Lobby. Lovely to hear voices over the ventilation.`;
  }
}

const answers = {
  mine: 'Open the map and pick Mine Shaft on The Works floor. The Shift Console is there. Do take a clean canary.',
  vault: 'Go through the Pension Office and out the west door. The Vault is just beyond it.',
  works: 'Look under The Works on the map. The two tunnels connect the Mine, Hydroponics and the Reactor Room in a loop.',
  breakroom: 'The East Corridor is still closed. I’ve put in a request for a tea trolley.',
  pension: 'From the Lobby, follow the West Corridor to the Pension Office. Or pick Pension Office on the map.',
  directions: 'Open the map and pick a lit room. Try the Mine for a shift or the Pension Office for some very long reading.',
  lobby: 'Choose Lobby on the map. If I’m out, ring the brass bell at reception. I’ll hear it.',
  kevin: 'Kevin is our senior fern. He’s been at reception longer than I have. He gets the window allowance.',
  bea: 'Bea would like my job. She’s starting with the hard part. Keeping Kevin cheerful.',
  len: 'Len checks the seals on the doors. He can hear a draught through a closed filing cabinet.',
  kit: 'Kit’s after a scoop for The Daily Glow. I keep a spare adjective in my drawer for her.',
  doris: 'Doris Atwell, Director of Morale. I do the weather, the notices and the difficult birthdays.',
  chet: 'Chet tests the chairs for me. He thinks those meetings are about expenditure.',
  cola: 'The Glow-Cola machine is in the Lobby by the lounge. Give it a tap. Stand back for the cork.',
  surface: 'My weather instruments stop at the ceiling, dear. Down here the outlook is warm with scattered paperwork.',
  rumour: 'I’ll pencil that in under “Things a visitor told me”. We save the ink for confirmed reports.',
  hello: 'Hello, dear. How’s the shift treating you?',
  thanks: 'How lovely of you to say so. I’ll put the kettle on.',
  rude: 'I’ll give you a moment to rephrase that. Kevin’s listening.',
  sorry: 'Apology accepted. I’ve already put the form through the shredder.',
  unknown: 'That’s outside my department, dear. Try me on the staff, the Mine or Kevin.',
};

const rules: [RegExp, keyof typeof answers | 'news' | 'remember'][] = [
  [/\b(i heard|i saw|rumou?rs?|they say|told me|apparently|claims?)\b/, 'rumour'],
  [/\b(surface|outside|weather|world|politics|price|bitcoin|internet|president)\b/, 'surface'],
  [/\b(remember|recognise|recognize)\b/, 'remember'],
  [/\b(stupid|idiot|shut up|useless)\b/, 'rude'],
  [/\b(sorry|apologi[sz]e)\b/, 'sorry'],
  [/\b(mine|shift|console)\b/, 'mine'],
  [/\bvault\b/, 'vault'], [/\b(reactor|rail|cooling|hydroponics|works)\b/, 'works'],
  [/\b(break ?room|east corridor)\b/, 'breakroom'],
  [/\bpensions?\b/, 'pension'], [/\b(lobby|bell|reception)\b/, 'lobby'],
  [/\b(map|directions|lost|rooms?)\b/, 'directions'],
  [/\b(news|gossip|staff|latest|happened|new|update|employees)\b/, 'news'],
  [/\b(kevin|fern)\b/, 'kevin'], [/\bbea\b/, 'bea'], [/\blen\b/, 'len'],
  [/\bkit\b/, 'kit'], [/\bchet\b/, 'chet'], [/\b(cola|drink)\b/, 'cola'],
  [/\b(who are you|morale)\b/, 'doris'],
  [/\b(thanks|thank you|kind|lovely)\b/, 'thanks'], [/\b(hi|hey|hello)\b/, 'hello'],
  [/\bdoris\b/, 'doris'],
];

function topic(s: string) {
  const lower = s.toLowerCase();
  return rules.find(([pattern]) => pattern.test(lower))?.[1] ?? 'unknown';
}

// Only structured, local context crosses this boundary. Keep directions and
// reports authored. A future provider can vary small talk without writing state.
type SmallTalk = 'hello' | 'thanks' | 'sorry' | 'rude';
export type ReplyProvider = (context: { topic: SmallTalk; opinion: number; returning: boolean },
  signal: AbortSignal) => Promise<string>;
const simulated: ReplyProvider = async ({ topic, opinion, returning }) => {
  if (topic === 'thanks' && opinion > 0) return 'Twice in one shift! I’m running out of gold stars.';
  if (topic === 'hello' && opinion < 0) return 'Good afternoon. Let’s try our indoor manners today.';
  if (topic === 'hello' && returning) return opinion > 0
    ? 'There you are! Your cup’s still warm.' : 'Back already? I’ll leave your number out.';
  return answers[topic];
};

export class Conversation {
  private heard = new Map<Staff | 'staff', Report>();
  private last = new Map<Staff | 'staff', number>();
  private opinion = 0;
  private returning = false;
  private pending?: AbortController;

  constructor(private provider = simulated, private timeout = 3500) {}

  overhear(event: Report) {
    this.heard.set('staff', event);
    for (const id of [event.first, event.second]) this.heard.set(id, event);
  }

  cancel() { this.pending?.abort(); }

  async ask(input: string): Promise<string | undefined> {
    const question = input.trim().slice(0, 180);
    if (!question || this.pending) return;
    const key = topic(question);
    let line: string;
    if (key === 'news' || key === 'bea' || key === 'len' || key === 'kit') {
      const who = key === 'news' ? 'staff' : key;
      const story = this.heard.get(who);
      const previous = this.last.get(who);
      this.last.set(who, story?.id ?? 0);
      if (story && previous === story.id) line = 'Still the same story, dear. Kit’s working on a larger headline.';
      else if (story) line = (previous === undefined ? '' : 'Since you asked last time… ') + bulletin(story);
      else line = key === 'news' ? 'Nothing for the bulletin yet. Ask me again after the staff have had a chat.' : answers[key];
    } else if (key === 'remember') {
      line = !this.returning ? 'We’ve only just met. I’m Doris.' : this.opinion < 0
        ? 'I remember you. Kevin would still like an apology.' : this.opinion > 0
        ? 'Of course. You’re the one with the lovely manners.' : this.last.size
        ? 'Of course. You were asking after the staff.' : 'Of course. Your number’s still on my desk.';
    } else if (key === 'hello' || key === 'thanks' || key === 'sorry' || key === 'rude') {
      const turn = this.pending = new AbortController();
      const { signal } = turn;
      const stopped = new Promise<undefined>(resolve => signal.addEventListener('abort', () => resolve(undefined)));
      let expired = false;
      const timer = setTimeout(() => { expired = true; turn.abort(); }, this.timeout);
      try {
        const reply = await Promise.race([stopped, this.provider({ topic: key, opinion: this.opinion, returning: this.returning }, signal)]);
        line = typeof reply === 'string' && reply.trim() && reply.length <= 280 ? reply : answers[key];
      } catch {
        line = answers[key];
      } finally {
        clearTimeout(timer);
        this.pending = undefined;
      }
      if (signal.aborted && !expired) return;
      if (key === 'rude') this.opinion = -1;
      if (key === 'thanks') this.opinion = 1;
      if (key === 'sorry') this.opinion = 0;
    } else line = answers[key];
    this.returning = true;
    return line;
  }
}

const sessions = new WeakMap<object, Conversation>();
export function conversation(game: object) {
  let session = sessions.get(game);
  if (!session) sessions.set(game, session = new Conversation());
  return session;
}
