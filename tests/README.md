# X regression checks

These checks use Node.js and Playwright with Chromium installed. From the repository root, run:

```sh
node tests/x-fan-personas.test.cjs
node tests/x-ai-tone.test.cjs
node tests/x-post-incident.test.cjs
```

Set `CHROMIUM_PATH` to use a specific Chromium binary. The checks run at mobile widths with a locally served game and a simulated AI provider; they do not send player data or call a live AI service.
