// @repo-id xiaohejs.status-hud
// @repo-name Cyanide Status HUD
// @repo-description Always-on-top CPU/RAM/network/FPS HUD. CPU/RAM/network read from Cyanide's built-in StatBar; FPS measured in SpringBoard.
// @repo-version 1.0.4
// @repo-author @xiaohejs
// @repo-symbol speedometer
// @repo-minIOS 27.0
// @repo-maxIOS 27.2.1
// @repo-compatibilityNote One JS overlay; CPU/RAM/network require Cyanide's built-in StatBar enabled (the HUD reads its label and hides the label with alpha 0). FPS uses a SpringBoard CADisplayLink that pauses while the screen is off/locked. Position is an English name.
// @repo-unsupportedMessage Requires Cyanide Terminus on iOS 27.0-27.2.1.
//
// @param: switch | hudEnabled | Show status HUD | false
// @param: switch | hudShowCpu | Show CPU | true
// @param: switch | hudShowRam | Show RAM | true
// @param: switch | hudShowNet | Show network | true
// @param: switch | hudShowFps | Show FPS | true
// @param: switch | hudShowTemp | Show battery temperature | false
// @param: switch | hudUseNative | Read metrics from built-in StatBar | true
// @param: switch | hudHideNative | Hide built-in StatBar while HUD runs | true
// @param: text | hudAnchor | Position (Top Left, Top Center, Top Right, Middle Left, Center, Middle Right, Bottom Left, Bottom Center, Bottom Right) | Top Left
// @param: color | hudTextColor | Text color | #FFFFFF
// @param: color | hudBackground | Background color | #000000A0

// Cyanide Status HUD - one JavaScript overlay.
//
// Findings from beta-11:
// - CPU, RAM, network speed and battery temperature are computed in the app-side
//   native StatBar (host_statistics, host_statistics64, getifaddrs, IOKit).
// - QuickLoader/RepoTweaks only expose r_msg2/r_msg2_main/r_class/r_sel/
//   r_responds/r_nsstr and timers. There is no dlsym, raw memory or C-call API
//   in the JS context, so those native functions cannot be called directly.
// - The native StatBar publishes its result as a UILabel (tag 99421) inside a
//   dedicated SpringBoard UIWindow. This HUD reads that label, parses the
//   values, hides the native label with alpha=0 (the window stays in the
//   window list), and renders its own compact always-on-top UIWindow with
//   placement, colors and toggles.
// - FPS is measured independently with a real CADisplayLink installed in
//   SpringBoard. Its target is an NSCountedSet; each frame adds the display-link
//   object, and the JS timer reads countForObject: once per second. This counts
//   actual SpringBoard display-link callbacks, including 120Hz ProMotion.
//
// No SpringBoard tweak, hook, layout, icon or widget mutation is performed.

(() => {
  const TAG = "[StatusHUD]";
  const HUD_TAG = 0x4855;
  const NATIVE_STATBAR_LABEL_TAG = 99421;
  const HUD_META_PREFIX = "xiaohejs.hud.v1";

  const toInt = value => {
    if (typeof value === "number") return value;
    if (typeof value !== "string") return 0;
    const text = value.trim();
    if (!text) return 0;
    const n = /^0x/i.test(text) ? parseInt(text, 16) : parseInt(text, 10);
    return Number.isFinite(n) ? n : 0;
  };
  const isNil = value => toInt(value) === 0;
  const msg = (obj, selector, ...args) =>
    isNil(obj) ? 0 : r_msg2(obj, selector, ...args);
  const msgMain = (obj, selector, ...args) =>
    isNil(obj) ? 0 : r_msg2_main(obj, selector, ...args);
  const responds = (obj, selector) =>
    !isNil(obj) && !!r_responds(obj, selector);

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function readNumber(value, fallback) {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }

  function setKVC(obj, key, value) {
    if (isNil(obj) || isNil(value) ||
        !responds(obj, "setValue:forKey:")) {
      return false;
    }
    msgMain(obj, "setValue:forKey:", value, r_nsstr(key));
    return true;
  }

  const nsNumberClass = r_class("NSNumber");
  function number(value) {
    if (isNil(nsNumberClass)) return 0;
    return msgMain(nsNumberClass, "numberWithInt:", Math.round(value));
  }

  function setConstraintConstant(constraint, value) {
    if (isNil(constraint)) return false;
    const num = number(value);
    if (isNil(num) || !responds(constraint, "setValue:forKey:")) return false;
    msgMain(constraint, "setValue:forKey:", num, r_nsstr("constant"));
    return true;
  }

  function makeColor(hexSetting) {
    let hex = String(hexSetting || "#FFFFFF").replace("#", "").trim();
    if (/^[0-9a-fA-F]{6}$/.test(hex)) hex += "FF";
    if (!/^[0-9a-fA-F]{8}$/.test(hex)) hex = "FFFFFFFF";
    const r = parseInt(hex.slice(0, 2), 16) / 255;
    const g = parseInt(hex.slice(2, 4), 16) / 255;
    const b = parseInt(hex.slice(4, 6), 16) / 255;
    const a = parseInt(hex.slice(6, 8), 16) / 255;
    const ciClass = r_class("CIColor");
    const uiClass = r_class("UIColor");
    if (isNil(ciClass) || isNil(uiClass)) return 0;
    const ci = msgMain(ciClass, "colorWithString:",
      r_nsstr(r + " " + g + " " + b + " " + a));
    if (isNil(ci)) return 0;
    return msgMain(uiClass, "colorWithCIColor:", ci);
  }

  // QuickLoader does not expose a remote NSString -> JS string helper. For the
  // two small strings needed here (the native StatBar label and our own cleanup
  // metadata) read UTF-16 code units one at a time. This is deliberately capped.
  function readRemoteString(obj, maxLength) {
    if (isNil(obj) || !responds(obj, "length")) return "";
    const length = clamp(toInt(msg(obj, "length")),
      0, Math.max(1, maxLength || 160));
    if (length === 0 || !responds(obj, "characterAtIndex:")) return "";
    let text = "";
    for (let i = 0; i < length; i++) {
      const code = toInt(msg(obj, "characterAtIndex:", i));
      if (code > 0) text += String.fromCharCode(code);
    }
    return text;
  }

  function setRemoteString(obj, selector, text) {
    if (isNil(obj) || !responds(obj, selector)) return false;
    const value = r_nsstr(text);
    if (isNil(value)) return false;
    msgMain(obj, selector, value);
    msg(value, "release");
    return true;
  }

  const enabled = typeof hudEnabled !== "undefined" && !!hudEnabled;
  const showCpu = typeof hudShowCpu === "undefined" ? true : !!hudShowCpu;
  const showRam = typeof hudShowRam === "undefined" ? true : !!hudShowRam;
  const showNet = typeof hudShowNet === "undefined" ? true : !!hudShowNet;
  const showFps = typeof hudShowFps === "undefined" ? true : !!hudShowFps;
  const showTemp = typeof hudShowTemp === "undefined" ? false : !!hudShowTemp;
  const useNative = typeof hudUseNative === "undefined"
    ? true : !!hudUseNative;
  const hideNative = typeof hudHideNative === "undefined"
    ? true : !!hudHideNative;
  const anchorSetting = typeof hudAnchor === "undefined"
    ? "Top Left" : String(hudAnchor);
  let anchorKey = anchorSetting.trim().toLowerCase()
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^screen\s+/, "")
    .replace(/\s+corner$/, "");
  const anchorMap = {
    "top left": 0, "topleft": 0, "left top": 0, "tl": 0,
    "top center": 1, "topcentre": 1, "topcenter": 1,
    "top middle": 1, "topmiddle": 1, "tc": 1,
    "top right": 2, "topright": 2, "right top": 2, "tr": 2,
    "middle left": 3, "middleleft": 3, "center left": 3,
    "centerleft": 3, "centre left": 3, "centreleft": 3, "ml": 3,
    "center": 4, "centre": 4, "middle": 4, "middle center": 4,
    "middlecenter": 4, "middle centre": 4, "middlecentre": 4, "c": 4,
    "middle right": 5, "middleright": 5, "center right": 5,
    "centerright": 5, "centre right": 5, "centreright": 5, "mr": 5,
    "bottom left": 6, "bottomleft": 6, "left bottom": 6, "bl": 6,
    "bottom center": 7, "bottomcentre": 7, "bottomcenter": 7,
    "bottom middle": 7, "bottommiddle": 7, "bc": 7,
    "bottom right": 8, "bottomright": 8, "right bottom": 8, "br": 8
  };
  let placement = Object.prototype.hasOwnProperty.call(anchorMap, anchorKey)
    ? anchorMap[anchorKey] : 0;
  if (/^[0-8]$/.test(anchorKey)) placement = Number(anchorKey);
  const textColorSetting = typeof hudTextColor === "undefined"
    ? "#FFFFFF" : hudTextColor;
  const backgroundSetting = typeof hudBackground === "undefined"
    ? "#000000A0" : hudBackground;

  const UIApplicationClass = r_class("UIApplication");
  const app = msgMain(UIApplicationClass, "sharedApplication");
  if (isNil(app)) {
    log(TAG + " UIApplication.sharedApplication is nil");
    return;
  }

  function getAppWindowList() {
    if (!responds(app, "windows")) return 0;
    return msgMain(app, "windows");
  }

  function listWindowsFromList(list) {
    const out = [];
    if (isNil(list) || !responds(list, "count")) return out;
    const count = clamp(toInt(msgMain(list, "count")), 0, 64);
    for (let i = 0; i < count; i++) {
      const win = msgMain(list, "objectAtIndex:", i);
      if (!isNil(win)) out.push(win);
    }
    return out;
  }

  function getKeyWindow() {
    if (responds(app, "keyWindow")) {
      const key = msgMain(app, "keyWindow");
      if (!isNil(key)) return key;
    }
    const appWindows = listWindowsFromList(getAppWindowList());
    return appWindows.length ? appWindows[0] : 0;
  }

  function getScene() {
    const key = getKeyWindow();
    if (!isNil(key) && responds(key, "windowScene")) {
      const scene = msgMain(key, "windowScene");
      if (!isNil(scene)) return scene;
    }
    const appWindows = listWindowsFromList(getAppWindowList());
    for (let i = 0; i < appWindows.length; i++) {
      if (responds(appWindows[i], "windowScene")) {
        const scene = msgMain(appWindows[i], "windowScene");
        if (!isNil(scene)) return scene;
      }
    }
    return 0;
  }

  function collectWindows() {
    const out = [];
    const seen = {};
    function addList(list) {
      const windows = listWindowsFromList(list);
      for (let i = 0; i < windows.length; i++) {
        const key = String(windows[i]);
        if (!seen[key]) {
          seen[key] = true;
          out.push(windows[i]);
        }
      }
    }
    addList(getAppWindowList());
    const scene = getScene();
    if (!isNil(scene) && responds(scene, "windows")) {
      addList(msgMain(scene, "windows"));
    }
    return out;
  }

  function getTag(win) {
    if (!responds(win, "tag")) return 0;
    return toInt(msgMain(win, "tag"));
  }

  function setViewAlpha(view, alpha) {
    if (!isNil(view)) setKVC(view, "alpha", number(alpha));
  }

  function parseMeta(win) {
    if (!responds(win, "accessibilityIdentifier")) return null;
    const rawObj = msgMain(win, "accessibilityIdentifier");
    if (isNil(rawObj)) return null;
    const raw = readRemoteString(rawObj, 240);
    const parts = raw.split("|");
    if (parts.length < 3 || parts[0] !== HUD_META_PREFIX) return null;
    return { link: toInt(parts[1]), set: toInt(parts[2]) };
  }

  function findNativeStatBar() {
    const wins = collectWindows();
    let hiddenCandidate = null;
    for (let i = 0; i < wins.length; i++) {
      const win = wins[i];
      if (getTag(win) === HUD_TAG) continue;
      if (!responds(win, "viewWithTag:")) continue;
      const label = msgMain(win, "viewWithTag:", NATIVE_STATBAR_LABEL_TAG);
      if (isNil(label)) continue;
      let hidden = 0;
      if (responds(win, "isHidden")) {
        hidden = toInt(msgMain(win, "isHidden")) ? 1 : 0;
      }
      const info = { window: win, label: label, hidden: hidden };
      if (!hidden) return info;
      if (!hiddenCandidate) hiddenCandidate = info;
    }
    return hiddenCandidate;
  }

  function restoreNativeAlpha() {
    const info = findNativeStatBar();
    if (info && !info.hidden) setViewAlpha(info.label, 1);
  }

  function cleanupOldHud() {
    const wins = collectWindows();
    for (let i = 0; i < wins.length; i++) {
      const win = wins[i];
      if (getTag(win) !== HUD_TAG) continue;
      const meta = parseMeta(win);
      if (meta) {
        if (!isNil(meta.set) && responds(meta.set, "removeAllObjects")) {
          msg(meta.set, "removeAllObjects");
        }
        if (!isNil(meta.link) && responds(meta.link, "invalidate")) {
          msgMain(meta.link, "invalidate");
        }
      }
      msgMain(win, "setHidden:", 1);
      msgMain(win, "setTag:", 0);
      setRemoteString(win, "setAccessibilityIdentifier:", "");
    }
    restoreNativeAlpha();
  }

  cleanupOldHud();

  if (!enabled) {
    log(TAG + " disabled: hudEnabled=false (default)");
    return;
  }

  const keyWindow = getKeyWindow();
  const scene = getScene();
  const UIWindowClass = r_class("UIWindow");
  const UIViewControllerClass = r_class("UIViewController");
  const UILabelClass = r_class("UILabel");
  const UIFontClass = r_class("UIFont");
  const UIColorClass = r_class("UIColor");
  if (isNil(keyWindow) || isNil(scene) || isNil(UIWindowClass) ||
      isNil(UIViewControllerClass) || isNil(UILabelClass) ||
      isNil(UIColorClass)) {
    log(TAG + " missing scene/window/label class");
    return;
  }

  const windowAlloc = msgMain(UIWindowClass, "alloc");
  const hudWindow = msgMain(windowAlloc, "initWithWindowScene:", scene);
  if (isNil(hudWindow)) {
    log(TAG + " initWithWindowScene failed");
    return;
  }

  // Same full-screen geometry as the host window.
  if (responds(keyWindow, "valueForKey:")) {
    const boundsValue = msgMain(keyWindow, "valueForKey:", r_nsstr("bounds"));
    if (!isNil(boundsValue)) setKVC(hudWindow, "frame", boundsValue);
  }

  const viewControllerAlloc = msgMain(UIViewControllerClass, "alloc");
  const rootViewController = msgMain(viewControllerAlloc, "init");
  if (isNil(rootViewController)) {
    log(TAG + " UIViewController init failed");
    return;
  }
  msgMain(hudWindow, "setRootViewController:", rootViewController);
  const rootView = msgMain(rootViewController, "view");
  if (isNil(rootView)) {
    log(TAG + " root view is nil");
    return;
  }

  const clearColor = msgMain(UIColorClass, "clearColor");
  if (!isNil(clearColor)) {
    msgMain(hudWindow, "setBackgroundColor:", clearColor);
    msgMain(rootView, "setBackgroundColor:", clearColor);
  }
  msgMain(hudWindow, "setTag:", HUD_TAG);
  setKVC(hudWindow, "windowLevel", number(999999));
  msgMain(hudWindow, "setUserInteractionEnabled:", 0);
  msgMain(hudWindow, "setHidden:", 1);

  const labelAlloc = msgMain(UILabelClass, "alloc");
  const label = msgMain(labelAlloc, "init");
  if (isNil(label)) {
    log(TAG + " UILabel init failed");
    return;
  }
  msgMain(label, "setNumberOfLines:", 1);
  msgMain(label, "setTextAlignment:", 0);
  msgMain(label, "setAdjustsFontSizeToFitWidth:", 0);
  if (!isNil(UIFontClass) && responds(UIFontClass,
      "preferredFontForTextStyle:")) {
    const font = msgMain(UIFontClass, "preferredFontForTextStyle:",
      r_nsstr("UICTFontTextStyleFootnote"));
    if (!isNil(font)) msgMain(label, "setFont:", font);
  }
  const textColor = makeColor(textColorSetting);
  if (!isNil(textColor)) {
    msgMain(label, "setTextColor:", textColor);
  } else {
    const white = msgMain(UIColorClass, "whiteColor");
    if (!isNil(white)) msgMain(label, "setTextColor:", white);
  }
  const backgroundColor = makeColor(backgroundSetting);
  if (!isNil(backgroundColor)) {
    msgMain(label, "setBackgroundColor:", backgroundColor);
  }
  msgMain(label, "setTranslatesAutoresizingMaskIntoConstraints:", 0);
  msgMain(rootView, "addSubview:", label);

  function addAnchorConstraint(parent, child, childAnchorName,
                               targetAnchor, value) {
    if (isNil(parent) || isNil(child) || isNil(targetAnchor) ||
        !responds(child, childAnchorName)) {
      return false;
    }
    const childAnchor = msgMain(child, childAnchorName);
    if (isNil(childAnchor) ||
        !responds(childAnchor, "constraintEqualToAnchor:")) {
      return false;
    }
    const constraint = msgMain(childAnchor,
      "constraintEqualToAnchor:", targetAnchor);
    if (isNil(constraint)) return false;
    setConstraintConstant(constraint, value);
    msgMain(parent, "addConstraint:", constraint);
    return true;
  }

  let safeGuide = 0;
  if (responds(rootView, "safeAreaLayoutGuide")) {
    safeGuide = msgMain(rootView, "safeAreaLayoutGuide");
  }
  function anchorOf(container, anchorName) {
    if (isNil(container) || !responds(container, anchorName)) return 0;
    return msgMain(container, anchorName);
  }

  const parentLeading = anchorOf(safeGuide, "leadingAnchor") ||
    anchorOf(rootView, "leadingAnchor");
  const parentTrailing = anchorOf(safeGuide, "trailingAnchor") ||
    anchorOf(rootView, "trailingAnchor");
  const parentTop = anchorOf(safeGuide, "topAnchor") ||
    anchorOf(rootView, "topAnchor");
  const parentBottom = anchorOf(safeGuide, "bottomAnchor") ||
    anchorOf(rootView, "bottomAnchor");
  const parentCenterX = anchorOf(rootView, "centerXAnchor");
  const parentCenterY = anchorOf(rootView, "centerYAnchor");

  const horizontalMode = placement % 3;
  if (horizontalMode === 0) {
    addAnchorConstraint(rootView, label, "leadingAnchor",
      parentLeading, 16);
  } else if (horizontalMode === 1) {
    addAnchorConstraint(rootView, label, "centerXAnchor",
      parentCenterX, 0);
  } else {
    addAnchorConstraint(rootView, label, "trailingAnchor",
      parentTrailing, -16);
  }

  if (placement < 3) {
    addAnchorConstraint(rootView, label, "topAnchor", parentTop, 0);
  } else if (placement < 6) {
    addAnchorConstraint(rootView, label, "centerYAnchor",
      parentCenterY, 0);
  } else {
    addAnchorConstraint(rootView, label, "bottomAnchor",
      parentBottom, -16);
  }

  const labelLayer = responds(label, "layer") ? msgMain(label, "layer") : 0;
  if (!isNil(labelLayer)) {
    setKVC(labelLayer, "cornerRadius", number(7));
    msgMain(labelLayer, "setMasksToBounds:", 1);
  }

  // FPS measurement in SpringBoard's UI process.
  let fpsLink = 0;
  let fpsSet = 0;
  let lastFpsTime = Date.now();
  if (showFps) {
    const countedSetClass = r_class("NSCountedSet");
    const displayLinkClass = r_class("CADisplayLink");
    const runLoopClass = r_class("NSRunLoop");
    if (!isNil(countedSetClass) && !isNil(displayLinkClass)) {
      const setAlloc = msgMain(countedSetClass, "alloc");
      fpsSet = msgMain(setAlloc, "init");
      if (!isNil(fpsSet)) {
        fpsLink = msgMain(displayLinkClass,
          "displayLinkWithTarget:selector:",
          fpsSet, r_sel("addObject:"));
        if (!isNil(fpsLink)) {
          if (responds(fpsLink, "setPreferredFramesPerSecond:")) {
            msgMain(fpsLink, "setPreferredFramesPerSecond:", 120);
          }
          if (!isNil(runLoopClass)) {
            const mainRunLoop = msgMain(runLoopClass, "mainRunLoop");
            if (!isNil(mainRunLoop)) {
              msgMain(fpsLink, "addToRunLoop:forMode:",
                mainRunLoop, r_nsstr("kCFRunLoopCommonModes"));
            }
          }
          lastFpsTime = Date.now();
        }
      }
    }
    if (isNil(fpsLink)) {
      log(TAG + " CADisplayLink setup failed; FPS will show --");
    }
  }

  const meta = HUD_META_PREFIX + "|" + toInt(fpsLink) + "|" + toInt(fpsSet);
  setRemoteString(hudWindow, "setAccessibilityIdentifier:", meta);
  msgMain(hudWindow, "setHidden:", 0);

  const backlightClass = r_class("SBBacklightController");
  const lockScreenClass = r_class("SBLockScreenManager");

  function screenIsOn() {
    if (!isNil(backlightClass) &&
        responds(backlightClass, "sharedInstance")) {
      const backlight = msgMain(backlightClass, "sharedInstance");
      if (!isNil(backlight) && responds(backlight, "screenIsOn")) {
        return !!toInt(msgMain(backlight, "screenIsOn"));
      }
    }
    if (!isNil(lockScreenClass) &&
        responds(lockScreenClass, "sharedInstance")) {
      const lock = msgMain(lockScreenClass, "sharedInstance");
      if (!isNil(lock)) {
        if (responds(lock, "isLocked") &&
            toInt(msgMain(lock, "isLocked"))) return false;
        if (responds(lock, "isUILocked") &&
            toInt(msgMain(lock, "isUILocked"))) return false;
      }
    }
    return true;
  }

  function setFpsPaused(paused) {
    if (!isNil(fpsLink) && responds(fpsLink, "setPaused:")) {
      msgMain(fpsLink, "setPaused:", paused ? 1 : 0);
    }
  }

  let metrics = { cpu: "", ram: "", net: "", temp: "" };
  let lastNativeHash = 0;
  let fps = null;
  let lastLabelText = "";
  let screenWasOn = screenIsOn();
  if (!screenWasOn) setFpsPaused(true);

  function emptyMetrics() {
    return { cpu: "", ram: "", net: "", temp: "" };
  }

  function parseNativeStatBarText(text) {
    const out = emptyMetrics();
    const normalized = String(text || "").replace(/\u2007/g, " ");
    const segments = normalized.split("|");
    for (let i = 0; i < segments.length; i++) {
      const segment = segments[i].replace(/\s+/g, " ").trim();
      if (!segment) continue;
      if (/[°][CF]/i.test(segment)) {
        out.temp = segment;
      } else if (/[↓↑]/.test(segment)) {
        out.net = segment;
      } else if (/%/.test(segment)) {
        out.cpu = segment.replace(/\s*CPU\s*$/i, "").trim();
      } else if (/\d\s*(?:GB|MB)/i.test(segment)) {
        out.ram = segment.replace(/\s*RAM\s*$/i, "").trim();
      }
    }
    return out;
  }

  function readNativeMetrics() {
    if (!useNative) {
      metrics = emptyMetrics();
      lastNativeHash = 0;
      return;
    }
    const info = findNativeStatBar();
    if (!info || info.hidden) {
      metrics = emptyMetrics();
      lastNativeHash = 0;
      return;
    }
    if (hideNative) setViewAlpha(info.label, 0);
    if (!responds(info.label, "text")) {
      metrics = emptyMetrics();
      lastNativeHash = 0;
      return;
    }
    const rawText = msgMain(info.label, "text");
    if (isNil(rawText) || !responds(rawText, "hash")) {
      metrics = emptyMetrics();
      lastNativeHash = 0;
      return;
    }
    const textObj = msg(rawText, "retain");
    if (isNil(textObj)) {
      metrics = emptyMetrics();
      lastNativeHash = 0;
      return;
    }
    const hash = toInt(msg(textObj, "hash"));
    if (hash === lastNativeHash) {
      msg(textObj, "release");
      return;
    }
    const text = readRemoteString(textObj, 220);
    msg(textObj, "release");
    lastNativeHash = hash;
    metrics = parseNativeStatBarText(text);
  }

  function readFps() {
    if (isNil(fpsLink) || isNil(fpsSet) ||
        !responds(fpsSet, "countForObject:")) {
      return;
    }
    const now = Date.now();
    const elapsed = (now - lastFpsTime) / 1000;
    if (elapsed <= 0.2) return;
    const count = toInt(msgMain(fpsSet, "countForObject:", fpsLink));
    msgMain(fpsSet, "removeAllObjects");
    lastFpsTime = now;
    fps = count / elapsed;
  }

  function buildLabelText() {
    const parts = [];
    if (showFps) {
      parts.push("FPS " + (fps === null ? "--" : String(Math.round(fps))));
    }
    if (showCpu) parts.push("CPU " + (metrics.cpu || "--"));
    if (showRam) parts.push("RAM " + (metrics.ram || "--"));
    if (showNet) parts.push("NET " + (metrics.net || "--"));
    if (showTemp) parts.push("TEMP " + (metrics.temp || "--"));
    if (!parts.length) return " ";
    return " " + parts.join("  ") + " ";
  }

  function updateLabelText() {
    const text = buildLabelText();
    if (text === lastLabelText) return;
    lastLabelText = text;
    setRemoteString(label, "setText:", text);
  }

  readNativeMetrics();
  const nativeInfo = findNativeStatBar();
  log(TAG + " native StatBar " +
    (nativeInfo && !nativeInfo.hidden ? "detected" :
      "not found; CPU/RAM/NET will show --"));
  updateLabelText();

  let tick = 0;
  setInterval(() => {
    const on = screenIsOn();
    if (!on) {
      if (screenWasOn) {
        screenWasOn = false;
        setFpsPaused(true);
        lastFpsTime = Date.now();
        log(TAG + " screen off: HUD updates paused");
      }
      return;
    }
    if (!screenWasOn) {
      screenWasOn = true;
      setFpsPaused(false);
      if (!isNil(fpsSet) && responds(fpsSet, "removeAllObjects")) {
        msgMain(fpsSet, "removeAllObjects");
      }
      lastFpsTime = Date.now();
      fps = null;
      readNativeMetrics();
      updateLabelText();
      log(TAG + " screen on: HUD updates resumed");
    }
    tick++;
    readFps();
    if ((tick % 2) === 0) readNativeMetrics();
    updateLabelText();
  }, 1000);

  log(TAG + " active; placement=" + placement +
    " anchor=" + anchorSetting +
    " native=" + useNative + " hideNative=" + hideNative +
    " fpsLink=" + (isNil(fpsLink) ? 0 : 1) +
    " timer=1000ms");
})();
