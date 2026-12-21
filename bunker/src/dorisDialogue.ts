import type { Exchange, Staff } from './social';

export type Report = Exchange['event'] & { id: number };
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

export const answers = {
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

export function topic(s: string) {
  const lower = s.toLowerCase();
  return rules.find(([pattern]) => pattern.test(lower))?.[1] ?? 'unknown';
}

export type SmallTalk = 'hello' | 'thanks' | 'sorry' | 'rude';
export type Context = { topic: SmallTalk; opinion: number; returning: boolean };
export function smallTalk({ topic, opinion, returning }: Context) {
  if (topic === 'thanks' && opinion > 0) return 'Twice in one shift! I’m running out of gold stars.';
  if (topic === 'hello' && opinion < 0) return 'Good afternoon. Let’s try our indoor manners today.';
  if (topic === 'hello' && returning) return opinion > 0
    ? 'There you are! Your cup’s still warm.' : 'Back already? I’ll leave your number out.';
  return answers[topic];
}

type Subject = Staff | 'staff';
export class Reports {
  private heard = new Map<Subject, Report>();

  saveState() { return [...this.heard]; }

  restoreState(entries: ReturnType<Reports['saveState']>) {
    this.heard = new Map(entries);
  }

  overhear(event: Report) {
    this.heard.set('staff', event);
    for (const id of [event.first, event.second]) this.heard.set(id, event);
  }

  // The caller supplies a private copy and commits it only on delivery.
  answer(key: ReturnType<typeof topic>, last: Map<Subject, number>, returning: boolean, opinion: number) {
    let line: string;
    if (key === 'news' || key === 'bea' || key === 'len' || key === 'kit') {
      const who = key === 'news' ? 'staff' : key;
      const story = this.heard.get(who);
      const previous = last.get(who);
      last.set(who, story?.id ?? 0);
      if (story && previous === story.id) line = 'Still the same story, dear. Kit’s working on a larger headline.';
      else if (story) line = (previous === undefined ? '' : 'Since you asked last time… ') + bulletin(story);
      else line = key === 'news' ? 'Nothing for the bulletin yet. Ask me again after the staff have had a chat.' : answers[key];
    } else if (key === 'remember') {
      line = !returning ? 'We’ve only just met. I’m Doris.' : opinion < 0
        ? 'I remember you. Kevin would still like an apology.' : opinion > 0
        ? 'Of course. You’re the one with the lovely manners.' : last.size
        ? 'Of course. You were asking after the staff.' : 'Of course. Your number’s still on my desk.';
    } else if (key === 'hello' || key === 'thanks' || key === 'sorry' || key === 'rude') {
      line = smallTalk({ topic: key, opinion, returning });
    } else line = answers[key];
    return line;
  }
}
