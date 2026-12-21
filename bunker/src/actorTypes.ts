export const DIRS = ['S', 'W', 'E', 'N', 'SW', 'NW', 'SE', 'NE'] as const;
export type Dir = (typeof DIRS)[number];
export const EMOTES = ['rad', 'bang', 'heart'] as const;
export type Emote = (typeof EMOTES)[number];
