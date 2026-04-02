# THE PIT: 30 Minutes to Burn

A playable 2D pixel-art prototype about escaping a colossal industrial trash pit before the incinerator restarts.

## Stack

- `Phaser 3` for the 2D game loop, input, physics, camera, particles, and scene flow
- `TypeScript` for clean, expandable gameplay code
- `Vite` for fast desktop iteration

## How to Run

```bash
npm install
npm run dev
```

To build a production version:

```bash
npm run build
```

## GitHub Pages Deploy

This project is set up to deploy to a GitHub Pages URL through GitHub Actions.

1. Create a GitHub repo and push this project to the `main` branch.
2. In GitHub, open `Settings > Pages`.
3. Set the source to `GitHub Actions`.
4. Push to `main` again, or run the `Deploy GitHub Pages` workflow manually.
5. GitHub will publish the game at a URL like:
   `https://YOUR_USERNAME.github.io/YOUR_REPO_NAME/`

Files added for deployment:

- `.github/workflows/deploy-pages.yml`
- `vite.config.ts`

## Controls

- `A / D` or `Left / Right`: move
- `W` / `Up` / `Space`: jump
- `W / S`: climb ladders and ropes
- `Shift`: cling to walls when you have old ice picks
- `E`: pull nearby settled junk sideways
- `Q`: use active tool
- `Mouse click` or `Space` on menu screens: start / restart

## Mobile Controls

- Left and right touch buttons move the player
- `JUMP` performs a jump tap
- `CLMB` climbs ladders and also acts as a cling hold near walls
- `PULL` drags nearby settled junk sideways
- `TOOL` activates the current rare tool
- Tap the title screen to start

## What Is Implemented

- Title, gameplay, and end scenes
- Large vertical pit with industrial pixel-art atmosphere
- Responsive platformer movement with air control, coyote time, and jump buffering
- Follow camera tuned for upward traversal
- Modular junk drop table with weighted common and rare drops
- Semi-random drop waves with warning markers
- Stackable junk pieces using controlled arcade physics
- Unstable junk wobble for risk and texture
- Climbable ladder and rope-type junk
- Rare pickups: grappling device, heat shield, magnetic boots, extendable ladder, and old ice picks
- Ice pick wall-cling mechanic with durability and slip chance
- 30-minute countdown with escalating sirens, smoke, and red heat pressure
- Height tracking, tool display, warning UI, and run summary
- Local save for best height and best remaining time
- Generated placeholder pixel-art textures in code
- Placeholder synth-like sound effects through Web Audio

## Project Structure

```text
src/
  game/
    audio/
      SfxController.ts
    data/
      dropTable.ts
    entities/
      Junk.ts
      Player.ts
    scenes/
      BootScene.ts
      EndScene.ts
      GameScene.ts
      TitleScene.ts
    utils/
      storage.ts
    config.ts
    Game.ts
    types.ts
  main.ts
  style.css
```

## Good Next Improvements

- Add active furnace hazards and collapsing trash flows
- Give each pit band a stronger tileset and distinct traversal rules
- Add seeded daily modifiers and run generation
- Expand the tool system into multiple inventory slots
- Replace generated art with full sprite sheets and animation frames
