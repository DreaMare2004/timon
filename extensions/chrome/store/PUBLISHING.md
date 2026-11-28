# How maintainers publish the extension

Nothing here publishes by itself. The upload is a person's gesture, from the maintainers' own developer account.

1. **Bump the version.** `manifest.json` `version` must be higher than the published one (the store refuses an equal one).
2. **Run the checks.** `node --test extensions/chrome/test/*.test.mjs`, and in `orchestrator/` `npm test -- tests/chrome-extension-suite.test.ts`.
3. **Build the package.** `node extensions/chrome/store/package.mjs` writes `timon-chrome-<version>.zip` without `e2e/`, `test/`,
   `store/`, the Markdown documents and the manifest's development `key` (the store gives the item its own).
4. **Upload it** in the Chrome Web Store developer dashboard (new item the first time, "Package" › "Upload new package" after).
   Fill the listing from `description.en.md` and `description.fr.md`, the permission fields from `permissions.md`, the privacy
   address from `privacy-policy.md`, and the images from `screenshots.md`.
5. **Record the store id.** Once the item exists, its id (32 letters) is shown in the dashboard. Put it in
   `WEB_STORE_EXTENSION_ID` in `orchestrator/src/chrome-extension/extension-id.ts` and commit it through a pull request. From
   then on, in Timon:
   - "Add to this profile" opens the store page of the extension instead of the contributors' help page;
   - the automatic pairing accepts the store's extension next to the development one (`knownExtensionIds`);
   - the "provisional" notice of Settings › Chrome disappears.
   An unpublished or private build can be tried without a commit: `TIMON_CHROME_EXTENSION_IDS=<id>` in the daemon's environment
   makes it accept that id for pairing.
6. **After the review**, check on a machine with a clean profile: install from the store page, the profile turns to "Connected" in
   Timon by itself, the welcome screen finds Timon when the extension is installed first.

Keep the two ids straight: the development id (`TIMON_EXTENSION_ID`) comes from the manifest `key`, so a folder loaded unpacked has
the same id on every machine; the store id (`WEB_STORE_EXTENSION_ID`) is assigned by the store. Both stay accepted.

## For contributors: developer mode (provisional)

Until the extension is published, a contributor loads it from the source:

1. Open `chrome://extensions` in the profile, switch on **Developer mode**.
2. **Load unpacked**, choose the `extensions/chrome` folder of the Timon source.
3. In Timon › Settings › Chrome the profile turns to "Connected" by itself; if the extension was added before Timon was running,
   its welcome screen looks for Timon and connects in one click.

This path is for contributors only; users are sent to the store once it exists.
