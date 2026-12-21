// The same build as harness.mjs, and any other file of it.
import { join } from 'node:path';
import { out, require } from './harness.mjs';
export * from './harness.mjs';
export const load = (file) => require(join(out, file));
