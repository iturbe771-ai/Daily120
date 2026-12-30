# The 120

120 seconds, as many sums as you can. A daily mental arithmetic game. Stage 1 prototype.

Numbat, the moonlit version being tested beside it, is a separate repository: iturbe771-ai/Numbat.

**Play it:** https://iturbe771-ai.github.io/Daily120/

The website is the single file `index.html` in this folder, served by GitHub Pages from the main branch.

## For developers

Needs Node 22.18 or later.

```
npm install
npm run dev           # http://localhost:5120, rebuilt on each refresh
npm run check         # types, engine tests, build
npm run test:screens  # plays the built page in a browser, about 5 minutes
```

`test:screens` needs a browser: `npx playwright install chromium`, or `CHROME=/path/to/chrome`.

## Updating the website

1. `npm run check` and `npm run test:screens`
2. `npm run release`, which copies the built page to `index.html`
3. Commit and push to main. The site updates within about 10 minutes.

To undo a bad update, revert the commit and push. Scores stay on each player's device.

Read next: PRODUCT.md, ARCHITECTURE.md, STATUS.md, TESTING.md.
