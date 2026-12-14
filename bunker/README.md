# Bunker

A look test for the Glowing Futures Inc. bunker: one bright, slightly grimy isometric shelter room (10×10 tiles)
with bunks, ration shelves, a terminal, a generator and a leaking machine. It has warm
flickering lamps, a green radiation glow, and a placeholder character you can walk around.
Built with Phaser 3, TypeScript and Vite. There is no game logic, wallet or server.

## Run it

```bash
cd bunker
npm install
npm run dev
```

Then open http://localhost:5180. Walk with WASD or the arrow keys, or click a spot on the floor.

- `npm run build` writes a static build to `dist/`.
- `npm run shot` takes Playwright screenshots into `shots/`. Run `npx playwright install chromium` once first.
- Add `?noart` to the URL to preview the placeholder look.

## Posters

The posters on the walls are our own published visuals: every `propaganda-*`,
`glowcola-*` and `poster-*` image. Each visit picks a different set at random, never the
same poster twice, and a Glow-Cola poster always hangs by the vending machine. The
Company Notice Board shows the newest one. Stand in front of a poster and press E, or
click it, to read it full size. Esc or a click closes it.

To refresh them after posting new ones:

```bash
npm run posters                      # reads ~/Desktop/Glowing Futures Inc
npm run posters -- /path/to/folder   # or any other folder
```

This writes a small wall copy and a larger viewing copy of each poster (WebP) to
`public/posters/`, plus `manifest.json` (id, title, date, paths). Those copies are
committed. The source folder is only read, never changed or committed. Without
`public/posters/`, the room falls back to code-drawn posters.

## Art

The real art is the PVGames Doomsday Tiles pack (itch.io), bought separately. It is not
in this repository and must never be committed or redistributed. To use it, unzip
`Doomsday Tiles Bunker.zip` into `bunker/assets/pvgames/`, so that the files end up in
`bunker/assets/pvgames/Doomsday Tiles Bunker/*.png`.

Without that folder the game still runs and draws simple placeholder shapes instead.

### Character

The player is built from the PVGames Doomsday Character Creator Kit 1, also bought
separately. Unzip both parts (`Pt1`, `Pt2`) into `bunker/assets/pvgames/chars/`, then run:

```bash
npm run character
```

`tools/character.mjs` picks the outfit layers (body, trousers, long-sleeve top, hair),
keeps only the frames the game uses (walk and idle, 8 directions), crops them, and writes
small per-layer sheets plus `employee.json` into `assets/pvgames/chars/packed/`. That
folder is ignored by git like the rest of the pack. At load time the game recolours the
layers (teal jumpsuit, gold trim, chestnut hair) and stacks them. Without the packed
files, the code-drawn placeholder walks instead. `?noart` previews that too.

The pack files are never edited. Walls, floor and furniture are recoloured on canvases at
load time (`src/decor.ts`), and the posters, sign, incident board, clock, Glow-Cola machine
and CRT terminal are drawn in code.
