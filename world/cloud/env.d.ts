// What the config (wrangler.jsonc) and the secrets give this server.
import type { World } from './world';
import type { Records } from './records';

declare global {
  interface Env {
    WORLD: DurableObjectNamespace<World>; RECORDS: DurableObjectNamespace<Records>;
    /** The website's files and the game's. */
    ASSETS: Fetcher;
    /** The employees that wallets keep: the website's own storage. */
    EMPLOYEES?: KVNamespace;
    /** The addresses this answers at, and no other. */
    SITES: string[];
    /** Which world. Another name would be another, empty one: it isn't changed. */
    NAME: string;
    /** The chain's public address, for smart wallets when the private ones (below) don't answer. */
    RPC_PUBLIC: string;
    /** How much of each a day (usage.ts). */
    DAILY: import('./usage').Spent;
    // Secrets: entered by hand, in no file that Git sees, and never in a log.
    WALLETS_KEY?: string; LINES?: string; /** Of the keeper's key, only the hash. */ KEEPER?: string;
    /** Who is invited: a JSON list of hashes (door.ts). */
    INVITES?: string;
    /** Where alerts go: a Discord webhook. */
    ALERTS?: string;
    /** To read how much the whole account has used, and nothing else. */
    ACCOUNT?: string; USAGE_TOKEN?: string; RPC_URL?: string; RPC_URL_2?: string;
  }
}
