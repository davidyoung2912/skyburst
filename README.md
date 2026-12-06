# Skyburst Defense

A balloon tower defense game built with React, TypeScript and Vite. It builds to a single self-contained `index.html`.

## Run it

```
npm install
npm run dev      # local dev server
npm run build    # writes dist/index.html (one file, no other assets)
```

Open `dist/index.html` in any browser, or host it anywhere static.

## Pre-computed maps

`npm run build` first runs `scripts/premaps.mjs`, which generates the default 50 maps and the large maps once and writes them to `src/game/premaps.json`. The game reads that file at launch instead of searching for track layouts, which is what used to make loading slow. Custom maps and the alternative map sets are unaffected. Run `npm run premaps` on its own after changing any map-generation code, and commit the updated JSON.
