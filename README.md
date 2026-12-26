# Slow Miles

A calm motorbike game: ride a 25 km loop through seven climates while someone reads you a story.

Run `npm install` once, then `npm start`, and open http://localhost:5178.

- **Your music:** put audio files in `music/`. They replace the built-in ambient music.
- **Your stories:** put narrations in `stories/`. They appear in the library under Yours.
- **Built-in stories:** public domain LibriVox recordings streamed from archive.org, so they need internet. The list is in `src/stories.js`.

| File | What it holds |
| --- | --- |
| `src/world.js` | Road shape, climates, terrain |
| `src/scenery.js`, `src/sky.js` | Land, trees, grass, city, weather, light |
| `src/bike.js`, `src/vehicles.js`, `src/trees.js` | Bike and rider, traffic models, trees |
| `src/shapes.js` | Modelling helpers, materials and sky reflections |
| `src/models.js` | People and places |
| `src/traffic.js`, `src/errands.js` | Other vehicles, and the delivery chain |
| `src/stories.js`, `src/audio.js` | Story library, narrator, music, bike sound |
| `src/main.js` | Riding, cameras, menus |
