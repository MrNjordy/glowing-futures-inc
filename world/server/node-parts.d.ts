// The few parts of Node used by node.ts, so nothing needs installing to type check.
declare const performance: { now(): number };
declare function setInterval(work: () => void, ms: number): number;
declare function clearInterval(timer: number): void;
declare function setTimeout(work: () => void, ms: number): { unref(): void };
declare class TextDecoder { constructor(as: 'utf-8', o: { fatal: true }); decode(bytes: Uint8Array): string }

declare module 'node:crypto' {
  export function randomBytes(n: number): { toString(as: 'base64url'): string };
  export function randomUUID(): string;
  export function createHmac(kind: 'sha256', secret: string): { update(text: string): { digest(as: 'base64url' | 'hex'): string } };
  export function createHash(kind: 'sha256'): { update(text: string): { digest(as: 'base64url'): string } };
}
declare module 'node:fs' {
  export function existsSync(path: string): boolean;
  export function readdirSync(path: string): string[];
  export function mkdirSync(path: string, o: { recursive: boolean }): void;
  export function readFileSync(path: string): Uint8Array;
  export function realpathSync(path: string): string;
  export function statSync(path: string): { isDirectory(): boolean; isFile(): boolean; ino: number; size: number; mtimeMs: number; ctimeMs: number };
  export function openSync(path: string, flags: 'r'): number;
  export function fsyncSync(file: number): void;
  export function closeSync(file: number): void;
  export function linkSync(from: string, to: string): void;
  export function renameSync(from: string, to: string): void;
  export function chmodSync(path: string, mode: number): void;
  export function writeFileSync(path: string, text: string, o: { mode: number }): void;
  export function rmSync(path: string, o: { force: boolean }): void;
}
declare module 'node:path' {
  export const sep: string;
  export function basename(path: string): string;
  export function dirname(path: string): string;
  export function extname(path: string): string;
  export function join(...parts: string[]): string;
  export function resolve(...parts: string[]): string;
}
declare module 'node:http' {
  export type Request = {
    method?: string; url?: string; headers: { host?: string; origin?: string; cookie?: string };
    on(event: 'data', heard: (part: { toString(): string }) => void): void; on(event: 'end', heard: () => void): void;
  };
  export type Response = { writeHead(code: number, headers: Record<string, string>): void; end(body?: string | Uint8Array): void; readonly writableEnded: boolean };
  type Raw = { on(event: 'error', heard: () => void): void; end(text: string): void };
  export function createServer(answer: (q: Request, r: Response) => void): {
    headersTimeout: number; requestTimeout: number; maxConnections: number;
    on(event: 'upgrade', heard: (q: Request, socket: Raw, head: unknown) => void): void;
    once(event: 'error', heard: (e: Error) => void): void; off(event: 'error', heard: (e: Error) => void): void;
    listen(port: number, host: string, ready: () => void): void;
    address(): { port: number };
    close(done?: () => void): void; closeAllConnections(): void;
  };
}
