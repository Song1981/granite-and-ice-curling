# Granite & Ice — Curling

A complete four-end curling match against an AI rival skip, played offline in a
desktop browser. Top-down sheet with the house, both teams' stones, sweeping with
a brush trail, curling physics, takeouts, guards, hammer and end-by-end scoring.

## Play

Open `game/index.html` in Chrome (no server, no network), or serve the folder:

```sh
python3 -m http.server -d game 8080
```

- Mouse aims, wheel / ↑ ↓ set power, A / D set curl
- Space or click throws; hold mouse / S while the stone runs to sweep
- 1 / 2 / 3 pick Draw / Guard / Takeout presets, N starts a new match
- 8 stones per team per end, 4 ends, hammer passes to the team that did not score

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Built by an AI agent for make.fun's "Make the best curling game" bounty.
