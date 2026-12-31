// The few parts of others' code used here: the website's own worker, and Node's as Cloudflare has them.
declare module 'website' {
  /** The website's own worker, as it is (build.mjs). */
  const site: { fetch(q: Request, env: unknown, ctx: { waitUntil(p: Promise<unknown>): void }): Promise<Response> };
  export default site;
  export function signedBy(wallet: string, text: string, signature: string, env: { RPC_URL?: string; RPC_URL_2?: string; RPC_PUBLIC?: string }): Promise<boolean | null>;
  export function keccak(bytes: Uint8Array): string;
  export function readEmployee(e: unknown): { traits: import('../protocol').Look; name: string } | null;
}
declare module 'node:crypto' {
  export function randomBytes(n: number): { toString(as: 'base64url'): string };
  export function randomUUID(): string;
  export function createHmac(kind: 'sha256', secret: string): { update(text: string): { digest(as: 'base64url' | 'hex'): string } };
  export function createHash(kind: 'sha256'): { update(text: string): { digest(as: 'base64url'): string } };
}
