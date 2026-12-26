# Slow Miles

A calm 3D motorbike game for the browser. Ride a 25 km loop through seven climates while someone reads you a story: Stoic philosophy, King Arthur, Japanese folklore and more. Run small errands for people on the way, or switch to a fast night ride through the rain.

**Play it here: [tinytrex02.github.io/slow-miles](https://tinytrex02.github.io/slow-miles/)** (computer with a keyboard, nothing to install)

![Riding past pink cherry trees in Blossom Valley while a Japanese folk tale plays](docs/screenshot.jpg)

| | |
| --- | --- |
| ![First-person view over the handlebars on a wet city highway at night](docs/fast-ride.jpg) **Fast ride.** First person, night rain, and points for close passes. | ![Riding through a snowy valley between dark mountains](docs/whitehorn-pass.jpg) **Whitehorn Pass.** One of seven climates on the loop. |
| ![Stopped beside a tea house while Sumi hands over a tin of tea](docs/errand.jpg) **Errands.** Pull over for someone who waves, and carry a parcel to the next person. | ![Riding along the coast road under a purple and orange sunset](docs/lantern-coast.jpg) **Lantern Coast.** Always sunset here. |

## Controls

| Action | Key |
| --- | --- |
| Ride and steer | W A S D or arrow keys |
| Cruise by itself | E |
| Change camera | C |
| Pull over for someone | F |
| Look around | Drag with the mouse |
| Play or pause the story | Space |
| Map | M |
| Stories | L |
| Sound | O |
| Menu | Esc |

There are no phone controls yet.

## How it works

- **Story ride:** pick a story and the bike cruises while you listen. The game remembers where you stopped.
- **Free ride:** the road, the music and the errands, with light traffic.
- **Fast ride:** up to about 240 km/h. Pass close to traffic to score, and chain passes to multiply it.
- **Errands:** seven people, one chain of deliveries. Each one leads to the next, all the way around the loop.
- **Traffic:** touching a car slows you down. There is no game over.
- **Map:** click the road, or pick a region, to start there.
- **Your own audio:** add music or narrations from **Sound and music** in the menu. They stay on your computer.

The stories stream from the Internet Archive, so you need to be online to hear them.

## Run locally

There is no build step and nothing to install. You need [Node.js](https://nodejs.org):

```sh
git clone https://github.com/TinyTrex02/slow-miles.git
cd slow-miles
npm start
```

Then go to http://localhost:5178.

To keep your own audio in the game, put music in `music/` and narrations in `stories/`, then reload the page.

## Code

| File | Purpose |
| --- | --- |
| `index.html`, `src/style.css` | Page, menus and HUD |
| `src/main.js` | Riding, cameras, menus and game loop |
| `src/world.js` | Road shape, climates and terrain |
| `src/scenery.js`, `src/trees.js` | Land, road surface, grass, trees and buildings |
| `src/sky.js` | Sky, light, sea and weather |
| `src/bike.js`, `src/vehicles.js`, `src/models.js` | Bike and rider, traffic, people and places |
| `src/shapes.js` | Modelling helpers, materials and reflections |
| `src/traffic.js`, `src/errands.js` | How traffic drives, and the delivery chain |
| `src/stories.js`, `src/audio.js` | Story library, narrator, music and bike sound |
| `src/map.js` | The paper map |
| `server.js` | Small local server that also lists your own audio |

The models, textures, built-in music and sound effects are all generated in code.

## Credits

- [Three.js](https://threejs.org) for 3D (MIT licence).
- [Overpass](https://overpassfont.org) typeface (SIL Open Font Licence).
- Narration by [LibriVox](https://librivox.org) volunteers, in the public domain, hosted by the [Internet Archive](https://archive.org).
- Inspired by a bike travel game shown by minerstudios on Instagram, and by QuietRiders on Roblox.
