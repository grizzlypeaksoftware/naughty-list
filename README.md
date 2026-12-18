# Naughty List

A two-thumb Christmas Eve arcade game for your phone. Santa's sleigh flies itself; you handle the cargo.

**Play it:** https://grizzlypeaksoftware.github.io/naughty-list/

Built live in 60 minutes. [Watch how](https://www.youtube.com/watch?v=wDwFtABlA0w).

## How to play

Houses scroll by under the sleigh, each with a name on it. The naughty list is at the top of the screen. Nobody shares a name within a level, so every name on the list belongs to exactly one house.

- **Name on the list?** Left thumb drops **coal**.
- **Everyone else?** Right thumb drops a **present**.

The first few houses of every game coach you: a banner says whether the name is on the list and which button to press, and the matching name lights up on the list.

There is no auto-aim. Cargo falls straight down, so let go when the chimney reaches the ring (it turns green when the timing is right). A dead-centre drop is a PERFECT for double points.

Wrong cargo, a missed house or a drop that bounces off the roof costs Christmas spirit, and the spirit also fades slowly on its own. If it reaches zero, Christmas is cancelled.

It gets harder as you go:

- The list starts with 3 names and grows to 8 by level 10.
- The list changes every level, and sometimes mid-level.
- Names start to look alike (Tim, Tom, Tam).
- Blizzards speed everything up.
- An evil snowman throws a snowball that freezes one of your buttons. Drop anything into its path to block it, then hit him with coal. If he gets past you, he buries the list in snow.

### Controls

| | Phone | Keyboard |
|---|---|---|
| Coal | left button | `A` or `←` |
| Present | right button | `D` or `→` |
| Start / play again | tap | `Enter` or `Space` |
| Sound on/off | ♪ button | `M` |

## Install it on your phone

The game can be added to your home screen so it opens full screen like an app.

- **iPhone (Safari or Chrome):** open the game, tap **Share**, then **Add to Home Screen**.
- **Android (Chrome):** open the game, tap the **⋮** menu, then **Add to Home screen** or **Install app**.

It still needs a connection to load; there is no offline mode.

## How it is made

Plain HTML, CSS and JavaScript. No build step, no frameworks, no image or audio assets for the game itself.

| File | What it does |
|---|---|
| `index.html` | Page shell, title and game-over screens |
| `style.css` | Buttons, screens and layout |
| `game.js` | Rules, physics and all the art, drawn on a canvas |
| `audio.js` | Every sound and the music, synthesised with the Web Audio API |
| `manifest.json`, `icon*.png`, `icon.svg` | Home-screen install support |

The only outside dependency is two Google Fonts (Lilita One and Fredoka); the game falls back to system fonts without them.

### Run it locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Adding `#debug` to the address shows the audio state at the bottom of the screen, which helps when a phone refuses to play sound.

## Version

The version number shows in the bottom-right corner of the title and game-over screens. It is the `?v=` number on the script and style tags in `index.html`; bump all three together with each release.

## License

MIT. Copyright (c) 2026 Shane Larson, Grizzly Peak Software. See [LICENSE](LICENSE).
