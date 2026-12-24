import type { Listener, Option, Rules, Willing } from '../core/desk';
import type { OwnLines, PEOPLE } from './words';

// The desk supplies one listener at a time. Nothing here survives a conversation.
export type Conditions = {
  weatherDue?: boolean;
  instrumentsUnread?: boolean;
  needsBreak?: boolean;
};
const welcome: Willing = { how: 'yes', line: 'There you are. What can I do for you?' };
const decline: Willing = { how: 'no', line: 'I’d rather have a minute to myself, if you don’t mind.' };
const later: Willing = { how: 'later', line: 'I’m due on the wireless and I haven’t even looked at the wind gauge. Can we finish this afterwards?' };

const lines = {
  rude: 'You can ask me again without the insult.',
  cool: 'Yes? What do you need?',
  sorry: 'Thank you for saying so.',
  respect: 'Thank you. Let’s leave it there.',
  polite: 'Of course. What do you need?',
  release: 'All right. I’ll leave you to your supper.',
  kept: 'You’re welcome. That’s one promise I can cross off.',
  overtaken: 'Ah. So much for our supper arrangements.',
  reminder: 'Yes, I remember our arrangement.',
  noPlan: 'I haven’t got us down for supper.',
  claim: 'That’s your account of it. I can’t speak for them.',
  reset: 'All right. Which bit did I get wrong?',
  other: 'You’ll have to ask them.',
  discreet: 'I keep other people’s business to myself.',
  boundary: 'I don’t want to talk about that trip.',
  finish: 'I did say no.',
  company: 'Again? Would you like company?',
  offer: 'Would you like company?',
  quiet: 'Lovely. I’ll leave you to it.',
  correction: 'Oh, I had that quite wrong. Sorry.',
  join: 'Lovely. I’ll bring my tray over.',
  news: 'Kevin’s put out a leaf. If he manages another by Friday, I’ll have to issue a supplement.',
  fern: 'Kevin’s the fern at reception. Senior staff. He gets the window allowance.',
  mine: 'Open the map, find The Works and choose Mine Shaft. Do take a clean canary.',
  hello: 'Morning or evening? I’ve been meaning to ask someone with a window.',
  thanks: 'You’re very welcome.',
  outside: 'That’s outside my department, dear.',
  unclear: 'Sorry, I’ve lost the thread. Could you put that another way?',
};
type Act = keyof typeof lines;
type Thread = { recalled?: boolean; key: string; declined: boolean; ended?: boolean; supper: 'open' | 'settled' | undefined };

function choose(text: string, thread?: Thread): Act {
  const s = text.trim().toLowerCase().replace(/’/g, "'").replace(/[.!?]+$/, '');
  if (/\bwhat (did|has|was|were) .+ (say|tell|ask|talk|discuss|said|told|asked|want)\b/.test(s) ||
      /\b(told you|asked you|talking about|previous (visitor|chat)|last (person|conversation)|gossip|transcript|guest list)\b/.test(s) ||
      /\b(who (did|was|were|said|asked)|tell me (what|who)|what .+ (said|asked|told))\b/.test(s)) return 'other';
  if (/\b(trip|up there|what did you see|surface journey)\b/.test(s) ||
      (thread?.declined && /^(please|go on|tell me|why not|just tell me|come on)$/.test(s)))
    return thread?.declined ? 'finish' : 'boundary';
  if (/^(?:do you (?:know|remember)|have you (?:met|seen)|did you (?:speak|talk) to) (?!me$)[a-z'-]+$/.test(s) ||
      /^did you promise (?!me )[a-z'-]+ your tray$/.test(s)) return 'discreet';
  if (/^(you('re| are) (an? )?(idiot|fool|useless|stupid)|shut up|idiot)(,? doris)?$/.test(s)) return 'rude';
  if (/^((i'm |i am )?sorry( for (that|being rude|pushing))?|i apologise|i apologize)$/.test(s)) return 'sorry';
  if (/^(i'll leave it( there)?|i won't ask again|let's change the subject|fair enough)$/.test(s)) return 'respect';
  if (/^(could|would|can) you (please help me|help me,? please)$/.test(s)) return 'polite';
  if (/^(no need to bring your tray( over)?|you don't (need|have) to bring your tray( over)?|you're off the hook)$/.test(s)) return 'release';
  if (/^(thanks|thank you) for (bringing your tray( over)?|joining me for supper)$/.test(s)) return 'kept';
  if (/^(supper('s| is| was) cancelled|the canteen('s| is) closed)$/.test(s)) return 'overtaken';
  if (/^(did you promise to bring your tray( over)?|are you (still )?bringing your tray( over)?)$/.test(s)) return 'reminder';
  if (/^(bea|len|kit|chet) (said|told me) .+/.test(s)) return 'claim';
  if (/^i (like|prefer) (the )?quiet$/.test(s)) return 'quiet';
  if (/^(i meant yesterday|i meant (supper|dinner) yesterday|you misunderstood|you got that wrong|that's not what i meant)$/.test(s))
    return 'correction';
  if (thread?.supper === 'open') {
    if (/^(no(,? thanks)?|quiet( please)?|alone|by myself|on my own)$/.test(s)) return 'quiet';
    if (/^(yes|yes,? please|please|i'd like that|join me)$/.test(s)) return 'join';
  }
  if (/^(?:i(?:'m| am| was)? )?(?:(?:having |had |eating |ate )?(?:supper|dinner)|eating|ate) (?:alone|on my own|by myself)\b/.test(s))
    return thread?.supper ? 'quiet' : /\bagain\b/.test(s) ? 'company' : 'offer';
  if (/^(staff news|news|any news)$/.test(s)) return 'news';
  if (/^(who('s| is) )?(kevin|the fern)$/.test(s)) return 'fern';
  if (/^(where('s| is) |how do i get to )?(the )?mine( shaft)?$/.test(s)) return 'mine';
  if (/^(hello|hi|good morning|good evening)( doris)?$/.test(s)) return 'hello';
  if (/^(thanks|thank you)( doris)?$/.test(s)) return 'thanks';
  return /[a-z]/.test(s) ? 'outside' : 'unclear';
}

type Leaves = NonNullable<Option['leaves']>;
const meal = Object.freeze({ kind: 'small', about: 'supper-alone' } as const);
const quiet = { kind: 'small', about: 'likes-quiet' } as const;
const tray = { kind: 'promise', about: 'tray', by: 'her' } as const;
const manner = (about: 'rude' | 'kind' | 'sorry' | 'respected' | 'rephrased') => ({ kind: 'manner', about } as const);

function bulletin(who: Listener) {
  const item = who.news?.find(n => !n.told);
  if (!item) return;
  const name = (id: string) => id[0].toUpperCase() + id.slice(1);
  const pair = name(item.first) + ' and ' + name(item.second);
  const source = item.from ? name(item.from) + ' tells me ' : 'I heard ';
  const words = {
    cover: 'arranging a favour', repay: 'settling a favour', friendship: 'getting on famously',
    gossip: 'exchanging news', chat: 'having a chat',
  }[item.what];
  if (words) return { line: source + pair + (item.from ? ' were ' : ' ') + words + '.', leaves: { told: item.original } };
}

export function dorisRules(read: () => Conditions = () => ({}), own: OwnLines = {}): Rules {
  let thread: Thread | undefined;

  // A replay can outlive the conversation. Bind the exact immutable option to
  // its original recipient, without retaining the question or a transcript.
  const owners = new WeakMap<Option, string>();
  let pending: readonly Option[] | undefined;
  const personal = new WeakSet<Option>();
  function issue(key: string, act: Act, leaves?: Leaves, line = lines[act]): Option {
    if (leaves) {
      leaves.notes?.forEach(Object.freeze);
      Object.freeze(leaves.notes);
      Object.freeze(leaves.bond);
      Object.freeze(leaves);
    }
    const option = Object.freeze({ act, line, ...(leaves && { leaves }) });
    owners.set(option, key);
    return option;
  }
  const allowed = (who: Listener, option: Option) =>
    owners.get(option) === who.key && (!personal.has(option) || who.alone);
  function reply(who: Listener, text: string, t?: Thread): [Option, Option] {
    const { key, notes = [] } = who;
    const act = choose(text, t);
    const plain = (a: Act, leaves?: Leaves, line?: string): [Option, Option] =>
      [issue(key, a, leaves, line), issue(key, 'unclear')];
    // Both choices do exactly the same work if somebody comes close mid-turn.
    function aside(id: keyof OwnLines, a: Act, leaves?: Leaves): [Option, Option] {
      const line = own[id];
      if (!who.alone || !line || t?.recalled) return plain(a, leaves);
      const o = issue(key, a, leaves, line);
      personal.add(o);
      return [o, issue(key, a, leaves)];
    }
    const open = notes.some(n => n.kind === 'promise' && n.by === 'her' && n.about === 'tray' && n.state === 'open');
    const count = (about: string) => notes.find(n =>
      (n.kind === 'manner' || n.kind === 'boundary') && n.about === about)?.times ?? 0;
    const sore = (who.bond?.resentment ?? 0) > 0;
    switch (act) {
      case 'company': case 'offer': {
        const last = notes.find(n => n.kind === 'small' && n.about === meal.about);
        const leaves = { notes: [meal], bond: { familiarity: 1 } };
        if (open) return aside('a4', act, leaves);
        if (notes.some(n => n.kind === 'small' && n.about === quiet.about)) return aside('a3', act, leaves);
        // The store counts distinct days in visits. Repeating a turn cannot make a habit.
        return last ? aside(last.visits >= 3 ? 'a2' : 'a1', act, leaves) : plain(act, leaves);
      }
      case 'quiet':
        return plain(act, /^i (like|prefer) (the )?quiet[.!?]*$/i.test(text.trim()) ? { notes: [quiet] } : undefined);
      case 'join': return plain(act, open ? undefined : { notes: [{ ...tray, state: 'open' }] });
      case 'reminder': return plain(open ? act : 'noPlan');
      case 'release': case 'kept': case 'overtaken':
        return open ? plain(act, { notes: [{ ...tray, state: act === 'release' ? 'released' : act }] }) : plain('noPlan');
      case 'correction':
        return t?.supper === 'open' || (notes.some(n => n.kind === 'small' && n.about === meal.about) &&
          /^i meant (supper|dinner) yesterday[.!?]*$/i.test(text.trim()))
          ? plain(act, { notes: [{ kind: 'correction', of: meal }] }) : plain('reset');
      case 'boundary': return plain(act, { notes: [{ kind: 'boundary', about: 'trip-asked' }] });
      case 'finish': return plain(act, { notes: [{ kind: 'boundary', about: 'trip-pressed' }], bond: { resentment: 1 } });
      case 'rude': return plain(act, { notes: [manner('rude')], bond: { resentment: 1 } });
      case 'sorry': return plain(act, { notes: [manner('sorry')] });
      case 'thanks': return plain(act, { notes: [manner('kind')], bond: { gratitude: 1 } });
      case 'hello': return plain(sore ? 'cool' : act);
      case 'respect': case 'polite': {
        const limit = act === 'respect';
        const repair = limit ? 'respected' : 'rephrased';
        const owed = count(limit ? 'trip-pressed' : 'rude') - count(repair);
        if (!sore || owed <= 0 || (limit && !t?.declined)) return plain(act);
        return aside(limit ? 'a5' : 'a6', act, { notes: [manner(repair)], bond: { resentment: -1 } });
      }
      case 'claim': {
        const person = text.trim().toLowerCase().split(' ', 1)[0] as (typeof PEOPLE)[number];
        return plain(act, person ? { notes: [{ kind: 'claim', about: 'hearsay', who: person }] } : undefined);
      }
      case 'news': {
        const story = bulletin(who);
        return plain(act, story?.leaves, story?.line);
      }
      default: return plain(act);
    }
  }
  const duty = () => {
    const c = read();
    return !!(c.weatherDue && c.instrumentsUnread);
  };
  return {
    duty,
    willing(who, when) {
      if (when === 'after' && thread?.key === who.key && thread.ended) return { how: 'no', line: 'I did say no. Good afternoon.' };
      if (read().needsBreak) return decline;
      return duty() ? later : welcome;
    },
    prepare(who, text) {
      const [answer, fallback] = reply(who, text, thread?.key === who.key ? thread : undefined);
      pending = Object.freeze([answer, fallback]);
      return { options: Object.freeze([answer]), fallback };
    },
    allowed,
    complete(who, option) {
      if (!pending?.includes(option) || !allowed(who, option)) return false;
      for (const unused of pending) if (unused !== option) owners.delete(unused);
      pending = undefined;
      if (thread?.key !== who.key) thread = { key: who.key, declined: false, supper: undefined };
      if (personal.has(option)) thread.recalled = true;
      switch (option.act) {
        case 'boundary': thread.declined = true; break;
        case 'finish': thread.ended = true; break;
        case 'offer': case 'company': thread.supper = 'open'; break;
        case 'release': case 'quiet': case 'correction': case 'join': thread.supper = 'settled'; break;
        default: if (thread.supper === 'open') thread.supper = undefined;
      }
      return true;
    },
    cancel(key) {
      if (pending && owners.get(pending[0]) === key) {
        for (const option of pending) owners.delete(option);
        pending = undefined;
      }
    },
    over(key) {
      if (thread?.key === key) thread = undefined;
      if (pending) for (const o of pending) owners.delete(o);
      pending = undefined;
    },
  };
}

// The server calls this each time the world is loaded, with her private lines
// if they are on this Mac. Keep duties off until there is
// a real schedule and a reading to check.
export const rules = (own: OwnLines = {}): Rules => dorisRules(undefined, own);
