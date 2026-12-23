import type { Listener, Option, Rules, Willing } from '../core/desk';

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
  other: 'You’ll have to ask them.',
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
type Thread = { key: string; declined: boolean; ended?: boolean; supper: 'open' | 'settled' | undefined };

function choose(text: string, thread?: Thread): Act {
  const s = text.trim().toLowerCase().replace(/’/g, "'").replace(/[.!?]+$/, '');
  if (/\bwhat (did|has|was|were) .+ (say|tell|ask|talk|discuss|said|told|asked|want)\b/.test(s) ||
      /\b(told you|asked you|talking about|previous (visitor|chat)|last (person|conversation)|gossip|transcript|guest list)\b/.test(s) ||
      /\b(who (did|was|were|said|asked)|tell me (what|who)|what .+ (said|asked|told))\b/.test(s)) return 'other';
  if (/\b(trip|up there|what did you see|surface journey)\b/.test(s) ||
      (thread?.declined && /^(please|go on|tell me|why not|just tell me|come on)$/.test(s)))
    return thread?.declined ? 'finish' : 'boundary';
  if (/\b(i meant|i mean |you misunderstood|you got that wrong|that's not what i meant)\b/.test(s)) return 'correction';
  if (thread?.supper === 'open') {
    if (/\b(quiet|no|alone|by myself|on my own)\b/.test(s)) return 'quiet';
    if (/^(yes|yes please|please|i'd like that|join me)$/.test(s)) return 'join';
  }
  if (/\b(supper|dinner|eating|ate)\b/.test(s) && /\b(alone|on my own|by myself)\b/.test(s))
    return thread?.supper === 'settled' ? 'quiet' : /\bagain\b/.test(s) ? 'company' : 'offer';
  if (/^(staff news|news|any news)$/.test(s)) return 'news';
  if (/^(who('s| is) )?(kevin|the fern)$/.test(s)) return 'fern';
  if (/^(where('s| is) |how do i get to )?(the )?mine( shaft)?$/.test(s)) return 'mine';
  if (/^(hello|hi|good morning|good evening)( doris)?$/.test(s)) return 'hello';
  if (/^(thanks|thank you)( doris)?$/.test(s)) return 'thanks';
  return /[a-z]/.test(s) ? 'outside' : 'unclear';
}

export function dorisRules(read: () => Conditions = () => ({})): Rules {
  let thread: Thread | undefined;

  // A replay can outlive the conversation. Bind the exact immutable option to
  // its original recipient, without retaining the question or a transcript.
  const owners = new WeakMap<Option, string>();
  let pending: readonly Option[] | undefined;
  function issue(key: string, act: Act): Option {
    const option = Object.freeze({ act, line: lines[act] });
    owners.set(option, key);
    return option;
  }
  const allowed = (who: Listener, option: Option) => owners.get(option) === who.key;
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
    prepare({ key }, text) {
      const act = choose(text, thread?.key === key ? thread : undefined);
      const fallback = issue(key, 'unclear');
      // Use a private closing message for the final word. The panel clears
      // its conversation log as soon as the desk hands over.
      const answer = issue(key, act);
      pending = Object.freeze([answer, fallback]);
      return { options: Object.freeze([answer]), fallback };
    },
    allowed,
    complete(who, option) {
      if (!pending?.includes(option) || !allowed(who, option)) return false;
      for (const unused of pending) if (unused !== option) owners.delete(unused);
      pending = undefined;
      if (thread?.key !== who.key) thread = { key: who.key, declined: false, supper: undefined };
      switch (option.act) {
        case 'boundary': thread.declined = true; break;
        case 'finish': thread.ended = true; break;
        case 'offer': case 'company': thread.supper = 'open'; break;
        case 'quiet': case 'correction': case 'join': thread.supper = 'settled'; break;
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

// World.open calls its factory with the simulation. Keep duties off until
// there is a real schedule and a reading to check.
export const rules = (): Rules => dorisRules();
