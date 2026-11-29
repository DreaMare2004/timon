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
   - **"Add to all my profiles" turns on** (it is greyed out, "available as soon as the extension is published", until then): Timon
     writes the browsers' own external-extension entry pointing at the store (see below), so Chrome, Brave, Chromium, Vivaldi and
     Arc offer the extension in every profile, and each profile pairs by itself once the person enables it;
   - "Add to this profile" opens the store page of the extension instead of the contributors' help page;
   - the automatic pairing accepts the store's extension next to the development one (`knownExtensionIds`);
   - the "provisional" notice of Settings › Chrome disappears.
   An unpublished or private build can be tried without a commit: `TIMON_CHROME_EXTENSION_IDS=<id>` in the daemon's environment
   makes it accept that id for pairing, and `TIMON_CHROME_WEB_STORE_ID` also turns on "Add to all my profiles" (write the entry in
   a throwaway profile to try it; the store item must exist for Chrome to install anything).
6. **After the review**, check on a machine with a clean profile: install from the store page, the profile turns to "Connected" in
   Timon by itself, the welcome screen finds Timon when the extension is installed first.

### What becomes automatic once the id is set

"Add to all my profiles" writes, for each browser found on the person's computer, the entry Chrome calls an external extension:
a file `<id>.json` containing `{ "external_update_url": "https://clients2.google.com/service/update2/crx" }` in the browser's
`External Extensions` folder (macOS `~/Library/Application Support/Google/Chrome/External Extensions/`, Linux
`~/.config/google-chrome/External Extensions/`), or on Windows the value `update_url` under
`HKCU\Software\Google\Chrome\Extensions\<id>`. No administrator rights. Chrome then installs the extension in every profile after the
person accepts the "New extension added" notice (once per profile; Linux may install without a notice). It works only for a store-hosted
extension: a local `.crx` is refused on macOS and Windows.

- **Microsoft Edge** has its own store and its own id: submit the same package to Microsoft Edge Add-ons, then put that id in
  `EDGE_ADDONS_EXTENSION_ID`. Until then Edge is skipped.
- **Brave, Chromium, Vivaldi, Arc** read the same entry from their own user-data folder. Brave and Chromium are known to; Vivaldi and
  Arc are written to on a best-effort basis and must be checked on a real machine.
- If a person removed the extension from a profile, Chrome does not offer it again there; "Add to this profile" still works.
- Removing ("Remove from all my profiles") deletes the entry only; an installed extension stays until the person removes it from Chrome.

**Not verified before publication** (no store item exists to install from, and a local store is refused by stable Chrome): that Chrome
shows the "New extension added" notice for the entry in each profile, that it does on Vivaldi and Arc, and that the Windows `HKCU` key
(not shown in Google's documentation, which names `HKLM`) is read. Where and what Timon writes is covered by tests
(`orchestrator/src/host/chrome-external-extensions.test.ts`, including a throwaway profile folder). First check after publishing, on a
machine with two profiles: select "Add to all my profiles", open Chrome, accept the notice in each profile, and watch both rows turn to
"Connected". If a browser ignores the `HKCU` key, the key moves to `HKLM` (needs administrator rights) or that browser is documented as
"Add to this profile" only.

Keep the two ids straight: the development id (`TIMON_EXTENSION_ID`) comes from the manifest `key`, so a folder loaded unpacked has
the same id on every machine; the store id (`WEB_STORE_EXTENSION_ID`) is assigned by the store. Both stay accepted.

## For contributors: developer mode (provisional)

Until the extension is published, a contributor loads it from the source:

1. Open `chrome://extensions` in the profile, switch on **Developer mode**.
2. **Load unpacked**, choose the `extensions/chrome` folder of the Timon source.
3. In Timon › Settings › Chrome the profile turns to "Connected" by itself; if the extension was added before Timon was running,
   its welcome screen looks for Timon and connects in one click.

This path is for contributors only; users are sent to the store once it exists.
