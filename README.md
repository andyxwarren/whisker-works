# Whisker Works
A contraption-building game for tablets and phones held sideways. Drag wheels, fans, balloons, rockets and boxing gloves onto a grid to build a silly machine, then ride it to the giant sunflower with a cheeky hamster aboard. Forty levels and four free-play lands across a meadow, a junkyard, snowy mountains and a land of sweets. Easy, Medium and Hard. No adverts, no purchases, no accounts, no other players. Progress stays on the device.

Open `index.html` through any web server, for example `python3 -m http.server`.

- `js/data.js` holds the parts, difficulty settings and meadow levels; `js/levels.js` the other worlds; `js/tuned.js` star crates, times and the mole's timings.
- `js/sim.js` is the physics of the machines, `js/art.js` the pictures, `js/main.js` the game and its menus, `js/sound.js` the sounds (all made in code), `js/update.js` new versions and playing offline.

Drawn with [PixiJS](https://pixijs.com) and [Planck.js](https://piqnt.com/planck.js) (both MIT licence, see `lib/`), with our own painted pictures.
