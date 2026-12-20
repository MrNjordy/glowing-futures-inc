import { rosterKey, validate, type Employee } from './employee';

// Unknown versions and damaged entries stay in storage, but only validated
// employees may be shown, edited or removed by this version of the creator.
export function readRoster(storage: Storage) {
  const raw = storage.getItem(rosterKey);
  const rows: unknown = raw === null ? [] : JSON.parse(raw);
  if (!Array.isArray(rows)) throw new Error('Unreadable employee roster');

  const employees: Employee[] = [];
  const preserved: unknown[] = [];
  for (const row of rows) {
    try {
      employees.push(validate(row));
    } catch {
      preserved.push(row);
    }
  }
  return { employees, preserved };
}

export function updateRoster(storage: Storage, id: string, replacement?: Employee) {
  // Read again just before each mutation, including removal. An unreadable
  // document must never be confused with an empty list on a subsequent save.
  const { employees, preserved } = readRoster(storage);
  const next = employees.filter(p => p.id !== id);
  if (replacement) next.unshift(replacement);
  storage.setItem(rosterKey, JSON.stringify([...next, ...preserved]));
  return { employees: next, preserved };
}
