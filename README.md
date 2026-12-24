# World of Tanks Miniatures Game tool

Free fan-made web tool for the World of Tanks Miniatures Game by Gale Force Nine: https://wot.skirmishgames.app

- Platoon builder: pick tanks, fit Crew, Module and Upgrade cards, watch the Cost add up against your limit. Effective Firepower, Survivability, Mobility, Initiative and Hit Points update as you go, with warnings for Unique Crew, nation and card restrictions.
- Printable platoon sheet (PDF, US Letter, print at 100%) with Hit Point boxes to tick.
- Card browser for 65 tanks and 201 Crew, Module and Upgrade cards, with an owned-tanks filter.
- Rules index with page references, a two-page printable quick reference, official Battle Modes and fan-made scenarios and rules.

Platoons are saved in your browser. Export a backup to move them to another device.

Stats, costs and keywords come from the printed cards. Effects are short summaries, so check the card or the rulebook when it matters. No card art, logos or rulebook text are reproduced. The tank drawings (`js/art.js`), icons and share image were made for this site.

## Running locally

```
python3 -m http.server 8765
```

Then open http://localhost:8765. Smoke test: `node test/smoke.js` with Playwright installed.

## Contact

Made by Ivan (https://boardgamegeek.com/profile/slyfoxbgg). Corrections and new scenarios: skirmishgames.app@gmail.com

The tool is free. If it helps your games, you can support it at https://buymeacoffee.com/skirmishgames

World of Tanks is a trademark of Wargaming. The miniatures game is published by Gale Force Nine. This site is not endorsed by or affiliated with either.
