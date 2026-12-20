# Employees and Lobby art

## Visual direction

Keep the round, expressive head and compact, volumetric uniform. At gameplay zoom, the silhouette, dark glasses, teal cloth, brass edging and badge should read before small details. Keep the boots grounded and the gaze steady as the shoulders swing. The default Swagger uses the relaxed walk. A rigid, evenly swinging gait made the earlier version look like a puppet.

The Lobby establishes the light and material reference. The inlaid floor ring centres the rug. Tight contact shadows ground fixtures, with softer shadows farther away and local colour around the lamps. Keep routes, signs and interactable objects readable. Deck shading in `src/polish.ts` uses fixed Lobby tile coordinates. Revisit these if moving furniture in `src/lobby.ts`.

## Runtime map

- `src/polish.ts` selects the visual defaults. Plain launch uses the active employee or the standard uniform. `?stride` shows the standard walk without reading the active hire. `?legacy` restores the original player and Lobby. The older `?studio`, `?optionC` and `?castPass` studies remain available. Compare with `?player=pixel`, `?as=toon` or `?compare=1` as needed.
- `src/main.ts` adds the editor link. `vite.config.ts` builds both HTML entries. `creator.html`, `src/creator.css` and `src/creator.ts` provide the intake form, preview and roster. Enter bunker saves and loads the Lobby. It does not restore a previous room position.
- `src/employee.ts` defines appearance, validation, scale, animation timing and material colours. `src/toon.ts` renders the head for the preview and game. `src/cast.ts` changes the painted eyes and cheeks on existing cast members. Those characters still have their own renderer.
- `src/dweller.ts` prepares the selected body texture and positions the head. `src/tailor.ts` registers directional frames and provides a procedural fallback. `src/stride-data.ts` stores baked neck anchors. Preserve direction order S, W, E, N, SW, NW, SE, NE. Each relaxed row has one standing pose and 24 walking frames at 152 × 184 pixels each.
- The editor tints individual frames. Phaser tints the whole selected material sheet once. Both call `paintSuit`. The red channel identifies the material, green controls brightness and blue carries highlights. Keep the palette and generator in sync. Walking styles currently change cadence and share the same poses.

## Save compatibility

The version 1 employee has a UUID, name, job and 21 integer trait indices. Append options to each list. Reordering entries changes existing saves. Migrate before adding required traits or changing meanings. Jobs are descriptive. Browser storage keys are `gfi.employee.active.v1` and `gfi.employee.roster.v1`. Storage is specific to scheme, host and port. Save updates the current ID and selects it. Use New or Copy before making a second hire. JSON import validates the file and assigns a fresh ID. Export before changing browsers or clearing local data.

`src/roster.ts` reads the latest stored list before each save or removal. It shows valid employees and keeps unreadable entries, including unknown versions, in storage. A malformed or non-array document blocks writes. Export any unsaved employee and back up the original stored value before attempting recovery.

## Regenerating original art

The default command reproduces the original 16-step Option C walk. The relaxed walk and four material sheets use 24 steps with a lower ankle lift. The six PNGs under `public/sprites` and neck data ship with the source. Only regenerate when changing geometry or animation. Run from the bunker directory with the existing Sharp dependency.

```sh
node tools/shift-suit.mjs
node tools/shift-suit.mjs --relaxed
for outfit in standard utility lab dress
do
  node tools/shift-suit.mjs --outfit="$outfit"
done
npm run build
```

Keep licensed PVGames files and local build output out of version control. The generator creates the uniforms procedurally. The older kit and room art retain their existing licence restrictions.

## Regression checks and next steps

From `bunker/`, run `npm run build` then `node --test scripts/check-employees.mjs`. This checks roster recovery, the production bundle and byte-for-byte regeneration in a temporary directory. Use the same Sharp version as the project lockfile.

With Playwright Chromium installed, run `node scripts/check-game.mjs` for a headless check of the production build. It uses a fresh browser profile, intercepts requests locally and checks the Lobby, a saved employee, emotes, room crossings and touch movement. It does not test licensed room art or replace visual review.

Additional checks

1. Launch with and without a saved employee. Check the Lobby floor, lamp pools and shadows. Compare with `?legacy`.
2. Rotate eight ways, try short and broad builds, change skin and uniform, then walk. Look for collar gaps, foot sliding, mismatched hands and head wobble.
3. Save, reload, copy, export and import. Check that a malformed file leaves the previous employee intact. Verify the in-game link opens the chosen hire.
4. Walk through a doorway and back. Check scene reuse, emotes on 1–3, click movement and touch controls on a phone. Check that overlays cover the editor link.
5. Before populating rooms with distinct residents, pass the appearance per actor and cache head and body textures by appearance. The current active player and Phaser texture keys are shared. Avoid a full material atlas per resident. Keep simulation state and persistent identities separate from cosmetic traits.
