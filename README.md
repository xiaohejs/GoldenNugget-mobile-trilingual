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
- **Cyanide Status HUD** (`xiaohejs.status-hud`) 1.0.8
  - One JS, always-on-top status overlay; off by default
  - CPU, RAM, network and optional battery temperature
  - FPS measured with a SpringBoard `CADisplayLink`
  - Nine position switches, text/background colors, per-item toggles
  - CPU/RAM/network data requires Cyanide's built-in StatBar to be enabled;
    the HUD reads its label and hides the native label visually
  - Keep Alive must stay enabled for the Cyanide app's JS timer to keep running
  - No layout, icon, widget or provider changes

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

## Status HUD data source

Beta 11's built-in StatBar computes CPU, free RAM, network speed and battery
temperature in app-side native code (`host_statistics`, `host_statistics64`,
`getifaddrs`, IOKit). The QuickLoader/RepoTweaks JS context only exposes
`r_msg2` / `r_msg2_main` / `r_class` / `r_sel` / `r_responds` / `r_nsstr` and
timers; it does not expose `dlsym`, raw memory or a C-call API. Those native
functions therefore cannot be called directly from a JS tweak.

The Status HUD reads the built-in StatBar's result from its SpringBoard label
(tag `99421`), parses the CPU/RAM/network/temperature values, and renders its
own dedicated high-level `UIWindow`. When `hudHideNative` is enabled it sets the
native **label's** alpha to 0 while keeping its window in the window list and
its label updating, so there is only one visible HUD.

The built-in StatBar must be enabled in Cyanide and configured to show CPU and
network for those values to appear. On iOS 27, Beta 11 retires the built-in
StatBar, NSBar and NiceBar Lite, so CPU/RAM/network will show `--` there; FPS
still works. A retained CADisplayLink installed in SpringBoard appends each
callback to an NSMutableArray; the JS timer reads and clears that count once
per second, so 120Hz can be shown on ProMotion devices.

RepoTweaks JS timers run in Cyanide and do not keep SpringBoard's main run loop
pumping. The HUD therefore builds a one-second future NSDate with
NSDateComponents/NSCalendar and calls `[NSRunLoop.mainRunLoop runUntilDate:]`
at the start of each tick. That runs SpringBoard's main loop so the
CADisplayLink callbacks can arrive; the FPS counter is then read. This is the
JS equivalent of Cyanide's native live-tweak pump. Cyanide's **Keep app alive
in background** (Keep Alive) must remain enabled: without it iOS can suspend
Cyanide and the JS timer cannot update the HUD window.

1.0.8 also looks for the optional native bridge global
`r_hud_metrics_json()` (present in the custom Cyanide 2.0.14 build in the
`js-metrics-bridge` branch). It returns a JSON snapshot with `cpu`, `ram`,
`temp`, `netDown`, and `netUp`, sourced from Cyanide's native
host_statistics/getifaddrs/IOKit code. When present, the JS HUD uses that
bridge instead of scanning for the retired StatBar label; on stock Cyanide the
bridge is absent and CPU/RAM/NET/TEMP remain `--`.

### Status HUD parameters

- `hudEnabled` — default `false`; whole overlay
- `hudShowCpu`, `hudShowRam`, `hudShowNet`, `hudShowFps` — default `true`
- `hudShowTemp` — default `false`
- `hudUseNative` — default `true`; read native StatBar metrics
- `hudHideNative` — default `true`; hide native StatBar label visually
- Position switches (enable one; top-left is the fallback if none is on):
  - `hudPosTopLeft`, `hudPosTopCenter`, `hudPosTopRight`
  - `hudPosMiddleLeft`, `hudPosCenter`, `hudPosMiddleRight`
  - `hudPosBottomLeft`, `hudPosBottomCenter`, `hudPosBottomRight`
- `hudTextColor` — default `#FFFFFF`
- `hudBackground` — default `#000000A0`

Cyanide's settings UI has no dropdown row type, so position is nine independent
switches. It is not a text field and requires no typing or dragging. If several
switches are on, the highest row wins. Changing HUD settings or disabling it
should be followed by a respring if the built-in StatBar needs its native label
alpha restored.

## Repository layout

```text
.
├── repotweaks.json                 generated feed; do not edit by hand
├── source-config.json              repo name, author, raw URL base
├── tools/
│   └── build_source.py             scans tweaks/*.js and metadata
├── tweaks/
│   ├── atria-home-layout.js
│   ├── atria-welcome-label.js
│   └── status-hud.js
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
