import { activeKey, rosterKey, validate, type Employee } from './employee';
import { useEmployee } from './polish';

// The storage format changes independently of the version 1 employee export.
export const saveKey = 'gfi.employee.save.v2';
export class DuplicateEmployee extends Error {}

function legacyActive(storage: Storage) {
  const raw = storage.getItem(activeKey);
  if (raw === null) return;
  try { return validate(JSON.parse(raw)); } catch { return; }
}

function unpack(rows: unknown, activeId: unknown) {
  if (!Array.isArray(rows) || (activeId !== null && typeof activeId !== 'string')) {
    throw new Error('Unreadable employee save');
  }
  const employees: Employee[] = [];
  const preserved: unknown[] = [];
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const row of rows) {
    try {
      const employee = validate(row);
      if (seen.has(employee.id)) duplicates.add(employee.id);
      seen.add(employee.id);
      employees.push(employee);
    } catch {
      preserved.push(row);
    }
  }
  const selected = activeId && !duplicates.has(activeId)
    ? employees.find(e => e.id === activeId) : undefined;
  return { employees, preserved, duplicates, selected };
}

export function readRoster(storage: Storage) {
  const raw = storage.getItem(saveKey);
  if (raw !== null) {
    const save = JSON.parse(raw);
    if (save?.version !== 2) throw new Error('Unknown save version');
    return unpack(save.rows, save.activeId);
  }
  // A previously interrupted save can have a newer roster than active profile.
  // Prefer the matching row. Never revive a removed hire from the old selection.
  const legacy = storage.getItem(rosterKey);
  const previous = legacyActive(storage);
  const rows = legacy === null ? (previous ? [previous] : []) : JSON.parse(legacy);
  return unpack(rows, previous?.id ?? null);
}

export function active(): Employee | undefined {
  try { return readRoster(localStorage).selected; } catch {
    // A damaged legacy list can still have an exportable active profile.
    try { if (localStorage.getItem(saveKey) === null) return legacyActive(localStorage); } catch {}
  }
}
export const player = useEmployee ? active() : undefined;

export function updateRoster(storage: Storage, id: string, replacement?: Employee) {
  const { employees, preserved, duplicates, selected } = readRoster(storage);
  if (duplicates.has(id)) throw new DuplicateEmployee();
  const next = employees.filter(e => e.id !== id);
  if (replacement) {
    if (replacement.id !== id) throw new Error('Employee ID mismatch');
    next.unshift(validate(replacement));
  }
  const activeId = replacement ? id : selected && selected.id !== id ? selected.id : null;
  const rows = [...next, ...preserved];
  // A single setItem either commits both changes or leaves the last save intact.
  storage.setItem(saveKey, JSON.stringify({ version: 2, rows, activeId }));
  return unpack(rows, activeId);
}
