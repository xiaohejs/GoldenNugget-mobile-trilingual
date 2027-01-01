// @repo-id xiaohejs.atria-home-layout
// @repo-name Atria Home Screen Layout
// @repo-description Atria-style Home Screen grid and icon labels for Cyanide Terminus. Off by default.
// @repo-version 1.0.1
// @repo-author @xiaohejs
// @repo-symbol square.grid.3x3.fill
// @repo-minIOS 27.0
// @repo-maxIOS 27.2.1
// @repo-compatibilityNote Atria-style Home Screen layout subset; Cyanide Terminus on iOS 27.0-27.2.1.
// @repo-unsupportedMessage Requires Cyanide Terminus on iOS 27.0-27.2.1.
//
// @param: switch | atriaEnabled | Enable Atria home screen layout | false
// @param: slider | atriaColumns | Columns (portrait) | 4 | 2-8
// @param: slider | atriaRows | Rows (portrait) | 6 | 2-8
// @param: switch | atriaHideLabels | Hide Home Screen icon names | true
// @param: switch | atriaHideFolderLabels | Hide folder icon names | true
// @param: switch | atriaHideAppLibraryLabels | Hide App Library icon names | true

// Atria home screen layout for Cyanide Terminus (QuickLoader / RepoTweaks JS).
//
// Based on the layout behaviour of jinsb's Atria tweak (jinsb by 34306,
// Atria by ren7995). Cyanide's JavaScript API is RemoteCall-only and cannot
// inject a SpringBoard dylib or swizzle methods, so this is the layout subset:
// Home Screen columns/rows, landscape swap, and Home Screen / folder /
// App Library icon-name switches. It is not Atria's full editor (per-page
// layouts, icon scaling, welcome text, page labels and the Atria gesture
// editor are not included).
//
// Default is OFF. Turn `atriaEnabled` on, set the grid, then reload/run the tweak.
// Changes are in-memory and come off on a respring. Cyanide must stay alive
// for QuickLoader timers; this script uses no timers.

(() => {
  const TAG = "[Atria]";

  if (!atriaEnabled) {
    log(TAG + " disabled: atriaEnabled=false (default)");
    return;
  }

  const toInt = value => {
    if (typeof value === "number") return value;
    if (typeof value !== "string") return 0;
    const text = value.trim();
    if (!text) return 0;
    const n = /^0x/i.test(text) ? parseInt(text, 16) : parseInt(text, 10);
    return Number.isFinite(n) ? n : 0;
  };
  const isNil = value => toInt(value) === 0;

  let cols = Number(atriaColumns);
  let rowCount = Number(atriaRows);
  if (!Number.isFinite(cols)) cols = 4;
  if (!Number.isFinite(rowCount)) rowCount = 6;
  cols = Math.max(2, Math.min(8, Math.round(cols)));
  rowCount = Math.max(2, Math.min(8, Math.round(rowCount)));
  const hide = !!atriaHideLabels;
  const hideFolderLabels = !!atriaHideFolderLabels;
  const hideAppLibraryLabels = !!atriaHideAppLibraryLabels;

  const msg = (obj, selector, ...args) =>
    isNil(obj) ? 0 : r_msg2(obj, selector, ...args);
  const msgMain = (obj, selector, ...args) =>
    isNil(obj) ? 0 : r_msg2_main(obj, selector, ...args);
  const responds = (obj, selector) => !isNil(obj) && !!r_responds(obj, selector);

  function setShowsLabels(cfg, show) {
    if (responds(cfg, "setShowsLabels:")) {
      msgMain(cfg, "setShowsLabels:", show ? 1 : 0);
      return true;
    }
    return false;
  }

  function applyLayoutConfiguration(cfg) {
    if (isNil(cfg)) return false;
    let changed = false;
    if (responds(cfg, "setNumberOfPortraitColumns:")) {
      msgMain(cfg, "setNumberOfPortraitColumns:", cols);
      changed = true;
    }
    if (responds(cfg, "setNumberOfPortraitRows:")) {
      msgMain(cfg, "setNumberOfPortraitRows:", rowCount);
      changed = true;
    }
    if (responds(cfg, "setNumberOfLandscapeColumns:")) {
      msgMain(cfg, "setNumberOfLandscapeColumns:", rowCount);
      changed = true;
    }
    if (responds(cfg, "setNumberOfLandscapeRows:")) {
      msgMain(cfg, "setNumberOfLandscapeRows:", cols);
      changed = true;
    }
    if (setShowsLabels(cfg, !hide)) changed = true;
    return changed;
  }

  function modelForPage(page) {
    const selectors = ["model", "iconListModel", "displayedModel"];
    for (const selector of selectors) {
      if (responds(page, selector)) {
        const model = msgMain(page, selector);
        if (!isNil(model)) return model;
      }
    }
    return 0;
  }

  const controllerClass = r_class("SBIconController");
  if (isNil(controllerClass)) {
    log(TAG + " SBIconController not found");
    return;
  }
  const iconController = msg(controllerClass, "sharedInstance");
  if (isNil(iconController)) {
    log(TAG + " SBIconController.sharedInstance is nil");
    return;
  }
  const manager = msg(iconController, "iconManager");
  if (isNil(manager)) {
    log(TAG + " iconManager is nil");
    return;
  }
  const rootController = msg(manager, "rootFolderController");
  if (isNil(rootController)) {
    log(TAG + " rootFolderController is nil");
    return;
  }

  let provider = msg(manager, "listLayoutProvider");
  if (isNil(provider)) {
    const rootView = msgMain(rootController, "rootFolderView");
    provider = rootView ? msgMain(rootView, "listLayoutProvider") : 0;
  }

  function applyLocationLabels(locationName, showLabels) {
    if (isNil(provider) || !responds(provider, "layoutForIconLocation:")) {
      return false;
    }
    // String constants such as SBIconLocationFolder are compared by value
    // by the layout provider. Use an NSString with the same contents; the
    // root page still uses its own SBIconLocationRoot object above.
    const location = r_nsstr(locationName);
    if (isNil(location)) return false;
    let layout = 0;
    if (responds(provider, "layoutForIconLocation:")) {
      layout = msgMain(provider, "layoutForIconLocation:", location);
    }
    const cfg = layout ? msgMain(layout, "layoutConfiguration") : 0;
    const changed = setShowsLabels(cfg, !!showLabels);
    msg(location, "release");
    return changed;
  }

  const pages = [];
  if (responds(rootController, "iconListViewCount") &&
      responds(rootController, "iconListViewAtIndex:")) {
    const count = Math.max(0, Math.min(64,
      toInt(msg(rootController, "iconListViewCount"))));
    for (let i = 0; i < count; i++) {
      const page = msgMain(rootController, "iconListViewAtIndex:", i);
      if (!isNil(page)) pages.push(page);
    }
  } else if (responds(rootController, "currentIconListView")) {
    const page = msgMain(rootController, "currentIconListView");
    if (!isNil(page)) pages.push(page);
  }
  if (!pages.length) {
    log(TAG + " no Home Screen list views found");
    return;
  }

  // The first root page carries the real SBIconLocationRoot string. Using
  // that exact object avoids needing a private CFString symbol in JS.
  let rootLocation = 0;
  let ownsLocation = false;
  if (responds(pages[0], "iconLocation")) {
    rootLocation = msgMain(pages[0], "iconLocation");
  }
  if (isNil(rootLocation)) {
    rootLocation = r_nsstr("SBIconLocationRoot");
    ownsLocation = true;
  }

  let rootConfigChanged = false;
  if (!isNil(provider) && responds(provider, "layoutForIconLocation:") &&
      !isNil(rootLocation)) {
    const layout = msgMain(provider, "layoutForIconLocation:", rootLocation);
    const cfg = layout ? msgMain(layout, "layoutConfiguration") : 0;
    rootConfigChanged = applyLayoutConfiguration(cfg);
  }
  if (ownsLocation && !isNil(rootLocation)) msg(rootLocation, "release");

  let pagesTouched = 0;
  let modelsTouched = 0;
  let configsTouched = 0;
  const targetGrid = ((rowCount & 0xffff) << 16) | (cols & 0xffff);

  for (const page of pages) {
    if (responds(page, "setAutomaticallyAdjustsLayoutMetricsToFit:")) {
      msgMain(page, "setAutomaticallyAdjustsLayoutMetricsToFit:", 0);
    }

    const layout = responds(page, "layout") ? msgMain(page, "layout") : 0;
    const cfg = layout && responds(layout, "layoutConfiguration")
      ? msgMain(layout, "layoutConfiguration") : 0;
    if (applyLayoutConfiguration(cfg)) configsTouched++;

    const model = modelForPage(page);
    if (isNil(model)) {
      log(TAG + " page model missing");
      continue;
    }
    const oldGrid = responds(model, "gridSize")
      ? toInt(msgMain(model, "gridSize")) & 0xffffffff : 0;
    if (responds(model, "setGridSize:")) {
      msgMain(model, "setGridSize:", targetGrid);
    } else if (responds(model, "changeGridSize:options:")) {
      msgMain(model, "changeGridSize:options:", targetGrid, 0);
    } else {
      log(TAG + " model has no grid setter");
      continue;
    }
    const newGrid = responds(model, "gridSize")
      ? toInt(msgMain(model, "gridSize")) & 0xffffffff : 0;
    if (newGrid === targetGrid) {
      modelsTouched++;
      pagesTouched++;
      log(TAG + " page " + pagesTouched + ": 0x" + oldGrid.toString(16) +
        " -> 0x" + newGrid.toString(16));
    } else {
      log(TAG + " page grid verify failed: wanted 0x" + targetGrid.toString(16) +
        " got 0x" + newGrid.toString(16));
    }
  }

  // Folder and App Library labels live in separate layout configurations.
  // Match Atria's defaults: hide both, and let the user switch them separately.
  const folderLocations = ["SBIconLocationFolder"];
  const appLibraryLocations = [
    "SBIconLocationAppLibrary",
    "SBIconLocationAppLibraryCategoryPod",
    "SBIconLocationAppLibraryCategoryPodAdditionalItems",
    "SBIconLocationAppLibraryCategoryPodExpanded",
    "SBIconLocationAppLibraryCategoryPodRecents",
    "SBIconLocationAppLibraryCategoryPodSuggestions",
  ];
  let folderTouched = 0;
  let appLibraryTouched = 0;
  for (const location of folderLocations) {
    if (applyLocationLabels(location, !hideFolderLabels)) folderTouched++;
  }
  for (const location of appLibraryLocations) {
    if (applyLocationLabels(location, !hideAppLibraryLabels)) appLibraryTouched++;
  }

  if (responds(manager, "setNeedsRelayout:")) {
    msgMain(manager, "setNeedsRelayout:", 1);
  }

  log(TAG + " enabled: " + cols + "x" + rowCount +
    " labels=" + (hide ? "hidden" : "shown") +
    " folders=" + (hideFolderLabels ? "hidden" : "shown") +
    " appLibrary=" + (hideAppLibraryLabels ? "hidden" : "shown") +
    " pages=" + pagesTouched + "/" + pages.length +
    " models=" + modelsTouched +
    " configs=" + configsTouched +
    " folderConfigs=" + folderTouched +
    " appLibraryConfigs=" + appLibraryTouched +
    " provider=" + (rootConfigChanged ? "yes" : "no"));
})();
