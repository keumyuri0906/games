# WISH regression checks

These checks use Node.js and Playwright with Chromium installed. From the repository root, run:

```sh
node tests/x-fan-personas.test.cjs
node tests/x-ai-tone.test.cjs
node tests/x-post-incident.test.cjs
node tests/kakao-reply-quality.test.cjs
node tests/instagram-dm-tone.test.cjs
node tests/kakao-canned-dialogue.test.cjs
node tests/kakao-farewell.test.cjs
```

The first three load `WISH.html`; `kakao-reply-quality`, `kakao-canned-dialogue`, `kakao-farewell` and `instagram-dm-tone` load `WISH2.html`,
where the kakao reply quality and the member voice/DM changes live. To run the first three against `WISH2.html`, copy them and replace
`WISH.html` with `WISH2.html` in the file path and the served URL.

Set `CHROMIUM_PATH` to use a specific Chromium binary. The checks run at mobile widths with a locally served game and a simulated AI provider; they do not send player data or call a live AI service.
