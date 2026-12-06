# WISH regression checks

These checks use Node.js and Playwright with Chromium installed. From the repository root, run:

```sh
node tests/x-fan-personas.test.cjs
node tests/x-ai-tone.test.cjs
node tests/x-post-incident.test.cjs
node tests/chat-input-only.test.cjs
node tests/member-voice-guide.test.cjs
node tests/kakao-reply-quality.test.cjs
node tests/kakao-conversation-context.test.cjs
node tests/instagram-dm-tone.test.cjs
node tests/kakao-canned-dialogue.test.cjs
node tests/kakao-voice-filler.test.cjs
node tests/wish-conversation-continuity.test.cjs
node tests/wish-reliability.test.cjs
node tests/wish-mobile-smoke.test.cjs
node tests/wish-meet-member.test.cjs
node tests/wish-social-activity.test.cjs
```

`x-fan-personas`, `x-ai-tone` and `x-post-incident` cover the X timeline and fan accounts.
`chat-input-only` and `member-voice-guide` load both `WISH.html` and `WISH2.html`: chat is typed input only
(no suggested-reply buttons; a story branch advances by typing its line), the notification banner never covers
the back button, offline chat shows the AI notice instead of an invented line, and the AI prompt carries the
member voice guide the user wrote (no invented accent or speech ending).
`kakao-reply-quality`, `kakao-conversation-context`, `instagram-dm-tone`, `kakao-canned-dialogue` and
`kakao-voice-filler` load `WISH2.html`; the rest check the original `WISH.html` flows.

Kakao, SMS, Instagram DM, X DM and calls carry only event dialogue (story arcs, dates, plans, breakup and the
schedule lookup); every ordinary line comes from the AI, so with no connection the room shows the AI notice
instead of a fixed answer. Bubble, Weverse, the Instagram/X feeds, news and the other apps keep their own content.

Set `CHROMIUM_PATH` to use a specific Chromium binary. The checks run at mobile widths with a locally served game and a simulated AI provider; they do not send player data or call a live AI service.
