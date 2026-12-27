# c3noc

**Build the congress network.** A free cartoon browser game: seven days to wire up the halls of a hacker congress, four
days to keep the network alive, one night to pack it all away again. No money and no deals, only borrowed gear, club
mate, food vouchers and volunteers.

Play it at **https://c3noc.seriesoftub.es**, on a phone or a computer. It lives there around 40C3 and goes away some
time after. The real thing, all year round, is [Series of Tubes](https://seriesoftub.es).

This is a fan game. It is not run by the CCC or the C3NOC. The map of the halls is our own simplified drawing; who sits where, and the grid squares, follow the public map at [40c3.c3nav.de](https://40c3.c3nav.de). The names of
vendors and networks are puns; the real gear at the congress comes from pools such as [eventinfra.org](https://eventinfra.org/equipment).

## How it is made

One static page without a framework. The files in `src/` share one scope and are pasted together into `dist/index.html`
in the order given in `build.js`.

| File | What is in it |
|---|---|
| `data.js` | halls, spots, switches, stock, services, all numbers to tune |
| `engine.js` | the network, jobs, tickets, incidents, saves |
| `life.js` | people, food, sleep, visitors, goals |
| `teams.js` | the video team, the phone team, pulled cables |
| `friends.js` | the other long-standing teams and their favours |
| `content.js`, `more.js`, `again.js`, `story.js` | texts |
| `mini.js`, `mini2.js` | the hands-on tasks |
| `map.js`, `crowd.js`, `art.js`, `ui.js` | what you see and hear |

The game stays in the player's browser (`localStorage`). The big screen next to hall A4 loads the public picture of
[Pixelpings](https://pixelpings.ffmuc.net/) by Freifunk München, at the start and then every ten minutes. Zoom in on it, or
open it in the dashboard, and it shows their live embed. Nothing else is loaded or sent.

```bash
npm ci
npm run build      # dist/index.html, open it in a browser
npm test           # two played games, a fuzzer, and the page clicked through on a phone screen
```

The browser tests need Chromium once: `npx playwright install chromium`.

## Releases

A pushed version tag goes live. Set `version` in `package.json`, add a section to `CHANGELOG.md`, commit, then:

```bash
git tag v1.0.1 && git push origin v1.0.1
```

The workflow checks that the tag fits the version, runs all tests, writes the GitHub release from the changelog and
deploys to GitHub Pages. To go back to an older version, start the Release workflow by hand with its tag.

## Licence

MIT, see [LICENSE](LICENSE). The fonts Baloo 2 and Nunito are under the SIL Open Font License, see `fonts/`.
