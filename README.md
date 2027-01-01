# Cyanide Terminus RepoTweaks Source

A public JavaScript tweak source for Cyanide Terminus **RepoTweaks Store**.

Add this URL in Cyanide:

```text
https://raw.githubusercontent.com/xiaohejs/GoldenNugget-mobile-trilingual/refs/heads/cyanide-repotweaks/repotweaks.json
```

In Cyanide: **Sources → add source → paste URL → refresh**.

## Included

- **Atria Home Screen Layout** (`xiaohejs.atria-home-layout`)
  - Atria-style Home Screen columns/rows and icon-name switches
  - Off by default
  - Cyanide Terminus / iOS 27.0–27.2.1
  - This is a JavaScript layout subset, not jinsb's native Atria tweak.
- **Atria Welcome Label** (`xiaohejs.atria-welcome-label`)
  - Editable welcome text on the first Home Screen page
  - Off by default
  - Tap the label to edit; the edited text is saved while Cyanide is running
  - Hides on the lock screen and when the first Home Screen page is not current
  - Adds 60pt to the live first-page layout top inset and stores the base inset
  - Restores the inset when disabled
  - Falls back to a 10pt anchor above the first visible icon/widget if the layout config cannot be read
  - Can show the Weather conditions image

### Atria Welcome Label details

Parameters:

- `atriaWelcomeEnabled` — default `false`
- `atriaWelcomeText` — default `%GREETING%, user`
- `atriaWelcomeWeather` — default `true`; show the Weather conditions image
- `atriaWelcomeTop` — default `100`; fallback top offset in points (0–300) when neither the layout config nor a visible icon view is available

The module adds a `UITextField` to the first Home Screen page, computes
`%GREETING%` from the device clock, and adds the text. Tap the label, edit it,
and press the keyboard's Done key. While Cyanide is alive, the script checks the
field and writes edited text to SpringBoard's `NSUserDefaults` under
`xiaohejsAtriaWelcomeText`. The label is hidden while SpringBoard reports the
screen locked and when the first Home Screen page is not the current page.

Version 1.0.8 temporarily prefixes the label with a diagnostic branch marker:
`[L 1.0.8]` means the layout-config path ran, `[A 1.0.8]` means the first-icon
anchor path ran, and `[F 1.0.8]` means the fixed fallback ran. This marker will
be removed once the path is confirmed.

Primary loading path: it reads `portraitLayoutInsets` from the live first-page
layout configuration through KVC, converts the value to bytes with
`NSMutableData` and back through `NSValue`, and adds 60pt to the top inset in
place. The original top inset is saved under `xiaohejsAtriaInsetBase` and an
applied flag under `xiaohejsAtriaInsetApplied` so repeated runs do not
accumulate 60pt and disabling can restore the base. The label is then placed at
the original top inset with a 50pt height, matching Atria's `topInset += 60`
reservation. If a provider-created layout was left from an earlier build, the
script detects the extra 60pt by comparing against the stock provider and uses
the stock top as the base.

Fallback path: if the layout config cannot be read, a vertical Auto Layout
constraint places the label 10pt above the first visible
`visibleIconViews`/`iconViews` view. If that is also unavailable, it falls back
to `atriaWelcomeTop`. The label is brought to the front of the page on each
timer tick.

- `%TEMPERATURE%` becomes `--` and `%LOCATION%` becomes `Unknown`; this JS
  version does not read Weather temperature/location.
- The Weather conditions image is attempted through
  `WALockscreenWidgetViewController`; if unavailable, the text still appears.
- Once the label has been edited, the saved text takes precedence over
  `atriaWelcomeText`.
- Cyanide must remain running for the save and visibility timer.
- A respring removes the label; run the tweak again to add it.
- This is a JS approximation, not Atria's native UITextField delegate or
  native Atria editor.

## Repository layout

```text
.
├── repotweaks.json                 generated feed; do not edit by hand
├── source-config.json              repo name, author, raw URL base
├── tools/
│   └── build_source.py             scans tweaks/*.js and metadata
├── tweaks/
│   └── atria-home-layout.js
└── .github/workflows/build-source.yml
```

## Adding a tweak

1. Drop a `.js` file in `tweaks/`.
2. Add the metadata comments at the top of the file (see below).
3. Commit and push to the `cyanide-repotweaks` branch.
4. The GitHub Action regenerates `repotweaks.json` and commits it.
5. Cyanide's Sources tab refresh picks up the new tweak.

Metadata block:

```js
// @repo-id xiaohejs.example
// @repo-name Example Tweak
// @repo-description What it does.
// @repo-version 1.0.0
// @repo-author @xiaohejs
// @repo-symbol sparkle
// @repo-minIOS 27.0
// @repo-maxIOS 27.2.1
// @repo-compatibilityNote Optional note shown in Cyanide.
// @repo-unsupportedMessage Optional message shown when blocked.
```

The build script also defaults some values, but fill all four main fields for a
proper source listing:

- `@repo-id` — stable, unique id
- `@repo-name` — display name
- `@repo-description` — short description
- `@repo-version` — semver; bump it whenever the JS changes
- `@repo-symbol` — optional SF Symbol name
- `@repo-author` — optional, overrides the repo author
- `@repo-minIOS` / `@repo-maxIOS` — optional compatibility bounds
- `@repo-compatibilityNote` / `@repo-unsupportedMessage` — optional
- `scriptURL` is generated from `source-config.json` and the filename

The JS `@param:` lines are read separately by Cyanide QuickLoader/RepoTweaks for
the tweak's settings UI. They are not source metadata.

## GitHub Actions

`.github/workflows/build-source.yml` runs on pushes touching `tweaks/`,
`source-config.json`, the build script, or itself:

1. Regenerate `repotweaks.json`.
2. Validate JSON (`python -m json.tool`).
3. Check every JS file with `node --check`.
4. Commit `repotweaks.json` if it changed.

The workflow needs **Read and write permissions** under
**Settings → Actions → General → Workflow permissions** (the workflow requests
`contents: write`).

## Updating

Edit the JS and bump `@repo-version` in the same file. Push. After the Action
finishes, refresh the source in Cyanide. Cyanide compares the source version and
shows an update badge when it is newer than the installed copy.

If the feed does not change, the workflow does not create a commit.

## Source URL options

Raw GitHub URL (currently used):

```text
https://raw.githubusercontent.com/xiaohejs/GoldenNugget-mobile-trilingual/refs/heads/cyanide-repotweaks/repotweaks.json
```

The script URLs inside `repotweaks.json` use the raw URL from
`source-config.json`. If this feed is later moved to a dedicated repository,
update `repository`, `branch` and `baseURL` in `source-config.json`; the Action
then regenerates the script URLs. GitHub Pages is optional; the current branch
feed does not require it.

## Notes and limits

- Cyanide RepoTweaks Store only hosts **JavaScript tweaks**. Native SpringBoard
  tweaks and IPA files are not supported by this feed.
- No custom source/tweak PNG icons: use SF Symbols for `symbol`.
- `scriptURL` must be absolute HTTPS. Cyanide rejects HTTP.
- `id` must be unique and stable.
- The feed requires at least one valid tweak.
- The Atria Welcome Label is a JS approximation. It can use the Weather
  conditions image, but does not include Atria's temperature/location lookups
  or full editor.
- Only publish code you trust; repository JS can call Cyanide RemoteCall helpers
  and run with SpringBoard-level power.

## Credits

- Atria — ren7995
- jinsb — 34306
- Cyanide Terminus — kolbicz
- Home-grid mechanics referenced from Cyanide's SBCustomizer implementation.

Official Cyanide documentation:
[Set Up a Tweak Repository](https://github.com/kolbicz/Cyanide-terminus/blob/beta-12/Cyanide/installer/JSTweakDocsViewController.m)
and
[RepoTweaks validation](https://github.com/kolbicz/Cyanide-terminus/blob/beta-12/Cyanide/tweaks/RepoTweaks.m).
