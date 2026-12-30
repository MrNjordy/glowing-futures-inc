// A number from 0 up to 1 that nobody can work out from the ones before: what a cast at the pool is settled by.
import { randomUUID } from 'node:crypto';

/** (The first twelve digits of one are all chance.) */
export const chance = () => parseInt(randomUUID().replace(/-/g, '').slice(0, 12), 16) / 2 ** 48;
