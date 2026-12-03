# Praga Północ in a snow globe

Day 3, "Snow globe", of [Advent of AI Slop](https://advent-of-slop.quesma.com/day/3/).

**[Open the page](https://stepowiec.github.io/advent-of-slop-03-snow-globe/)**

An eerie pixel-art snow globe of Praga Północ, Warsaw: St Florian's Cathedral, the Orthodox cathedral, tenement houses
with a courtyard shrine, Bazar Różyckiego, a mural that watches you, and the zoo. The snow is white, but yellowish.

Drag the globe to shake it, tap it, press space, or shake the phone. After three shakes, let the snow fall
and wait for the snowplough.
There is sound, and blue lights flash slowly near the end (softer with the "reduce motion" system setting).

## Sources

None. The pictures are drawn in code on a canvas, and the sounds are synthesised with Web Audio.

## How it was made

- Idea and direction: [stepowiec](https://github.com/stepowiec).
- Model: Claude Opus 5.5. Agent: Claude Code, in the Claude desktop app.
- Tokens: the session's context stood at about 147,000 tokens shortly before the first
  version was published, and a round of changes followed. The total billed was not
  measured.

## Commands

```sh
pnpm install
pnpm dev      # http://localhost:5173/
pnpm build
```
