# WISH regression checks

These checks use Node.js and Playwright with Chromium installed. From the repository root, run:

```sh
node tests/x-fan-personas.test.cjs
node tests/x-ai-tone.test.cjs
node tests/x-post-incident.test.cjs
node tests/relationship-context.test.cjs
node tests/story-context-relationship.test.cjs
node tests/kakao-reply-quality.test.cjs
node tests/kakao-conversation-context.test.cjs
node tests/wish-mobile-smoke.test.cjs
node tests/wish-reliability.test.cjs
node tests/wish-social-activity.test.cjs
node tests/wish-conversation-continuity.test.cjs
node tests/wish-member-locations.test.cjs
node tests/wish-meet-member.test.cjs
node tests/instagram-dm-tone.test.cjs
node tests/kakao-canned-dialogue.test.cjs
node tests/kakao-voice-filler.test.cjs
node tests/kakao-farewell.test.cjs
```

The first three load `WISH.html`; `relationship-context` and `story-context-relationship` cover both versions. `kakao-reply-quality`, `kakao-canned-dialogue`, `kakao-voice-filler`, `kakao-farewell` and `instagram-dm-tone` load `WISH2.html`,
where the kakao reply quality and the member voice/DM changes live. `kakao-conversation-context` covers both versions and checks saved conversations, arrival versus departure, six character reactions, and a simulated AI retry. `kakao-voice-filler` keeps every fixed line, voice sample and
AI reply from opening a polite sentence with the filler "어, "; only a light affirmative 반말 may use "어" (or a surprised "어?"). To run the first three against `WISH2.html`, copy them and replace
`WISH.html` with `WISH2.html` in the file path and the served URL.

Set `CHROMIUM_PATH` to use a specific Chromium binary. The checks run at mobile widths with a locally served game and a simulated AI provider; they do not send player data or call a live AI service.

`wish-mobile-smoke`, `wish-reliability`, `wish-social-activity` and `wish-conversation-continuity` target only `WISH.html`. They exercise mobile navigation and connected app flows, check two separate browser saves, verify automatic social activity, and simulate AI service errors without using player data. The conversation check also covers saved Kakao choices, schedule meaning, cross-app private memory and the public Bubble/Weverse boundary.
