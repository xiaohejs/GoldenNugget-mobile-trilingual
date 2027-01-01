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
  - Safe prototype 2.1.7, off by default
  - **No** layout/provider/inset changes and **no** weather image
  - First-page-only label with layer zPosition raised above widget layers
  - User X/Y position sliders (relative to page safe-area top) and color picker
  - Tap-to-edit; 2-second visibility/save timer only
  - Withdrawn experimental builds 1.0.5–1.0.8 remain under `experiments/` and are
    not part of `repotweaks.json`

The earlier layout-mutating builds were withdrawn after reports of lock-screen
lag/freezing and incorrect placement. If an old override is installed, refresh
the source, remove/uninstall it, and respring before enabling 2.1.7.

### Safe prototype parameters

- `atriaWelcomeEnabled` — default `false`
- `atriaWelcomeText` — default `%GREETING%, user`
- `atriaWelcomeHorizontal` — default `16`; leading offset from the page's left (0–300). Renamed so the default applies to existing installs.
- `atriaWelcomeTopInset` — default `0`; slider range 0–400, with a fixed upward bias of 10pt in the script (effective default Y = -10). Renamed so the new default applies to existing installs.
- `atriaWelcomeColor` — default `#FFFFFF`; text color (#RRGGBB or #RRGGBBAA)

The label is added to the first Home Screen page only and positioned at (page
left + X, page safe-area top + Y) using Auto Layout constraint constants. Its
CALayer `zPosition` is raised so Home Screen widget layers cannot cover it;
because it remains a page subview it does not follow other pages. It does not
reserve Atria's 60pt grid space. `%TEMPERATURE%` and `%LOCATION%` become `--`
and `Unknown`. There is no weather image. Cyanide must stay alive for the
2-second visibility/save timer; a respring removes the label and it returns when
the tweak runs again.

## Repository layout

```text
.
├── repotweaks.json                 generated feed; do not edit by hand
├── source-config.json              repo name, author, raw URL base
├── tools/
│   └── build_source.py             scans tweaks/*.js and metadata
├── tweaks/
│   ├── atria-home-layout.js
│   └── atria-welcome-label.js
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
