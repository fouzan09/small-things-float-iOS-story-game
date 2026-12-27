<p align="center"><img src="docs/hero.jpg" alt="Small Things Float. A paper boat folded from a letter carries a candle across a night sea." width="100%"></p>

<p align="center">
<b>A short cinematic story game for iPhone and iPad, played with one finger.</b><br>
<sub>Swift · WebGL 2 · Web Audio · no ads · no tracking · plays offline</sub><br>
<sub>In development for the App Store</sub>
</p>

> *My grandad lives across the water. Every night, his light comes in through my window. It's how he says goodnight.*
>
> *Tonight, it didn't come.*

So you take one of his letters, fold it the way he taught you, and light the last match in the house. Then you sail it to him.

<p align="center"><img src="docs/whale.gif" alt="Gameplay: the paper boat sails between icebergs as a whale leaps under the northern lights" width="100%"></p>

## The voyage

| | |
|:---:|:---:|
| <img src="docs/harbour.jpg" alt="A golden harbour at sunset"><br>**The Harbour**<br>He knew every boat by its bell. | <img src="docs/drowned-street.jpg" alt="Rooftops and an arch standing in green fog and floodwater"><br>**The Drowned Street**<br>Then whole streets went under. |
| <img src="docs/whale-road.jpg" alt="Icebergs, glowing jellyfish and a whale under an aurora"><br>**The Whale Road**<br>He told me a whale followed him home once. | <img src="docs/weather.jpg" alt="A storm among sea stacks, lit only by the boat's candle"><br>**The Weather**<br>I told him my name. |
| <img src="docs/still.jpg" alt="A mirror-calm sea full of floating lanterns"><br>**The Still**<br>Nearly there, Grandad. | <img src="docs/lighthouse.jpg" alt="The lighthouse beam sweeping over a sky of lanterns"><br>**The Light**<br>You'll have to see this one yourself. |

## How to play

- **Drag** to steer the boat.
- **Tap** to shine. It costs a little of your flame and lights every lantern near you.
- **Press and hold** when the story asks you to.

The story takes about nine minutes, with 15 handwritten letters to find along the way. Finish it to open **The Long Night**, an endless voyage that keeps getting harder.

## Everything is made of code

There are no image, model or music files in the game. The sea, the sky, every rock and every note is generated when it runs. The whole game is one file of about 0.7 MB.

| Light and sky | Surfaces | Camera and sound |
|---|---|---|
| Procedural HDR sky that lights the scene | Normal, roughness and occlusion maps built from noise | Camera motion blur that keeps the boat sharp |
| Volumetric light with real shadows | Subsurface scattering in paper, ice and waves | Bloom, film tone mapping and a colour grade per chapter |
| Soft shadows and screen-space ambient occlusion | Planar water reflections | GPU rain, snow and aurora, plus embers and spray |
| A lighthouse beam that cuts through haze | Real-time waves the boat actually rides | A synthesised score that follows the story |

It watches its own frame rate and lowers its quality if a device struggles.

## Run it

**On an iPhone or iPad** (iOS 16 or later, needs a Mac with Xcode 26 or later)

1. Open `ios/SmallThingsFloat.xcodeproj`.
2. Under Signing & Capabilities, choose your team and set your own bundle identifier.
3. Pick your device and press Run.

**In a browser**, open `web/dist/index.html`.

**After changing the code**

```sh
cd web
npm install
npm run build
cp dist/index.html ../ios/SmallThingsFloat/Web/index.html
```

<details>
<summary><b>What's in the project</b></summary>

| Path | What it is |
|---|---|
| `web/src/story.js` | Every line of the script, and each chapter's colours and weather |
| `web/src/game.js` | Controls, levels, cutscenes, saving |
| `web/src/water.js`, `sky.js`, `post.js` | The sea, the sky, and the lens |
| `web/src/models.js`, `textures.js` | Boats, whale, lighthouse and materials, all generated |
| `web/src/audio.js` | The instruments and the score |
| `ios/` | The native app: haptics, saves and the Xcode project |
| `store/`, `site/` | App Store screenshots, listing and support pages |

</details>

## Privacy

The game collects nothing. No accounts, no analytics, no internet connection. Progress stays on your device.

## Credits

Built with [three.js](https://threejs.org) (MIT). Lettering in IM Fell English and La Belle Aurore. Full licences are in [`LICENSES.txt`](ios/SmallThingsFloat/Web/LICENSES.txt).

Made for my nephew.

© 2026. All rights reserved. The code is here to read, not to republish.
