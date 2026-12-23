import type { Employee } from './employeeData';

// Manual switch. The player's Gear choice remains available when the event ends.
export const CHRISTMAS = true;
export const SANTA_HAT = 4;

export function staffLook(profile: Employee): Employee {
  return CHRISTMAS ? { ...profile, traits: { ...profile.traits, hat: SANTA_HAT } } : profile;
}
