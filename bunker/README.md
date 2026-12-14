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

## Art

The real art is the PVGames Doomsday Tiles pack (itch.io), bought separately. It is not
in this repository and must never be committed or redistributed. To use it, unzip
`Doomsday Tiles Bunker.zip` into `bunker/assets/pvgames/`, so that the files end up in
`bunker/assets/pvgames/Doomsday Tiles Bunker/*.png`.

Without that folder the game still runs and draws simple placeholder shapes instead.

The pack files are never edited. Walls, floor and furniture are recoloured on canvases at
load time (`src/decor.ts`), and the posters, sign, incident board, clock, Glow-Cola machine
and CRT terminal are drawn in code.
