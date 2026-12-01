# Screenshots and images to produce

Nothing here is produced yet: a maintainer takes them from a real install just before publishing (light and dark, 1280×800,
PNG without transparency, no personal data, a demo project and agent names).

Required by the store

1. 1 to 5 screenshots, 1280×800 (or 640×400). Suggested, in this order:
   1. The side panel beside a page: a conversation with an agent, the page attached as a chip.
   2. The home of the panel: recent conversations with the agents' mascots.
   3. "Ask Timon" from the right-click menu on a selection.
   4. Timon › Settings › Chrome: the profiles with "Connected" and one "Add to this profile".
   5. The agents' window and the approval card ("Allow this site, only this time, or refuse").
2. Small promotional tile 440×280.
3. Store icon 128×128: `../icons/icon128.png`.

Optional: marquee tile 1400×560, a video.

`../e2e/capture-views.mjs` (a fixture, no daemon) and `../e2e/onboarding.mjs` (the connection journey, with `CAPTURE_DIR`) take
screenshots of the panel and of the app in light and dark; start from those, then retake on a real install.
