// @repo-id xiaohejs.status-hud
// @repo-name Cyanide Status HUD
// @repo-description Always-on-top FPS HUD. FPS measured in SpringBoard with CADisplayLink.
// @repo-version 2.2.0
// @repo-author @xiaohejs
// @repo-symbol speedometer
// @repo-minIOS 27.0
// @repo-maxIOS 27.2.1
// @repo-compatibilityNote One JS overlay; FPS only. CPU/RAM/network/temperature were removed. FPS pauses while the screen is locked. Position uses nine selectable switches.
// @repo-unsupportedMessage Requires Cyanide Terminus on iOS 27.0-27.2.1.
//
// @param: switch | hudEnabled | Show FPS HUD | false
// @param: switch | hudPosTopLeft | Position: Top Left | true
// @param: switch | hudPosTopCenter | Position: Top Center | false
// @param: switch | hudPosTopRight | Position: Top Right | false
// @param: switch | hudPosMiddleLeft | Position: Middle Left | false
// @param: switch | hudPosCenter | Position: Center | false
// @param: switch | hudPosMiddleRight | Position: Middle Right | false
// @param: switch | hudPosBottomLeft | Position: Bottom Left | false
// @param: switch | hudPosBottomCenter | Position: Bottom Center | false
// @param: switch | hudPosBottomRight | Position: Bottom Right | false
// @param: color | hudTextColor | Text color | #FFFFFF
// @param: color | hudBackground | Background color | #000000A0

// Cyanide Status HUD - one JavaScript FPS-only overlay.
//
// FPS is measured with a real CADisplayLink installed in SpringBoard. Its target
// is an NSMutableArray; each frame appends the display-link object, and the JS
// timer reads count once per second. CPU/RAM/network/temperature fields and
// their native StatBar scanning were removed in 2.0.0.
//
// No SpringBoard tweak, hook, layout, icon or widget mutation is performed.

(() => {
  const TAG = "[StatusHUD]";
  const HUD_TAG = 0x4855;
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
  const positionSwitches = [
    typeof hudPosTopLeft === "undefined" ? true : !!hudPosTopLeft,
    typeof hudPosTopCenter === "undefined" ? false : !!hudPosTopCenter,
    typeof hudPosTopRight === "undefined" ? false : !!hudPosTopRight,
    typeof hudPosMiddleLeft === "undefined" ? false : !!hudPosMiddleLeft,
    typeof hudPosCenter === "undefined" ? false : !!hudPosCenter,
    typeof hudPosMiddleRight === "undefined" ? false : !!hudPosMiddleRight,
    typeof hudPosBottomLeft === "undefined" ? false : !!hudPosBottomLeft,
    typeof hudPosBottomCenter === "undefined" ? false : !!hudPosBottomCenter,
    typeof hudPosBottomRight === "undefined" ? false : !!hudPosBottomRight
  ];
  let placement = 0;
  for (let i = 0; i < positionSwitches.length; i++) {
    if (positionSwitches[i]) placement = i;
  }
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

  const lockScreenClass = r_class("SBLockScreenManager");
  const lockScreenManager = isNil(lockScreenClass)
    ? 0 : msgMain(lockScreenClass, "sharedInstance");

  function isScreenLocked() {
    if (isNil(lockScreenManager)) return false;
    if (responds(lockScreenManager, "isLocked") &&
        toInt(msgMain(lockScreenManager, "isLocked"))) return true;
    if (responds(lockScreenManager, "isUILocked") &&
        toInt(msgMain(lockScreenManager, "isUILocked"))) return true;
    return false;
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

  function parseMeta(win) {
    if (!responds(win, "accessibilityIdentifier")) return null;
    const rawObj = msgMain(win, "accessibilityIdentifier");
    if (isNil(rawObj)) return null;
    const raw = readRemoteString(rawObj, 240);
    const parts = raw.split("|");
    if (parts.length < 3 || parts[0] !== HUD_META_PREFIX) return null;
    return { link: toInt(parts[1]), set: toInt(parts[2]) };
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
  const frameArrayClass = r_class("NSCountedSet");
  const displayLinkClass = r_class("CADisplayLink");
  const runLoopClass = r_class("NSRunLoop");
  if (!isNil(frameArrayClass) && !isNil(displayLinkClass)) {
    const setAlloc = msgMain(frameArrayClass, "alloc");
    fpsSet = msgMain(setAlloc, "init");
    if (!isNil(fpsSet)) {
      fpsLink = msgMain(displayLinkClass,
        "displayLinkWithTarget:selector:",
        fpsSet, r_sel("addObject:"));
      if (!isNil(fpsLink)) {
        // Keep the display link alive independently of the run loop's
        // internal retention; the meta identifier lets a reload invalidate it.
        msgMain(fpsLink, "retain");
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

  const meta = HUD_META_PREFIX + "|" + toInt(fpsLink) + "|" + toInt(fpsSet);
  setRemoteString(hudWindow, "setAccessibilityIdentifier:", meta);
  msgMain(hudWindow, "setHidden:", 0);

  let fps = null;
  let lastLabelText = "";

  function setFpsPaused(paused) {
    if (!isNil(fpsLink) && responds(fpsLink, "setPaused:")) {
      msgMain(fpsLink, "setPaused:", paused ? 1 : 0);
    }
  }

  function resetFpsWindow() {
    if (!isNil(fpsSet) && responds(fpsSet, "removeAllObjects")) {
      msgMain(fpsSet, "removeAllObjects");
    }
    lastFpsTime = Date.now();
    fps = null;
  }

  let screenActive = !isScreenLocked();
  if (!screenActive) setFpsPaused(true);

  function readFps() {
    if (isNil(fpsLink) || isNil(fpsSet) ||
        !responds(fpsSet, "countForObject:")) {
      return;
    }
    // Do not let an old screen-off pause state survive a script reload.
    if (responds(fpsLink, "setPaused:")) {
      msgMain(fpsLink, "setPaused:", 0);
    }
    const now = Date.now();
    const elapsed = (now - lastFpsTime) / 1000;
    if (elapsed <= 0.2) return;
    if (elapsed > 5.0) {
      // The timer was suspended during screen sleep; start a fresh window.
      msgMain(fpsSet, "removeAllObjects");
      lastFpsTime = now;
      fps = null;
      return;
    }
    const count = toInt(msgMain(fpsSet, "countForObject:", fpsLink));
    msgMain(fpsSet, "removeAllObjects");
    lastFpsTime = now;
    fps = count / elapsed;
  }

  function buildLabelText() {
    return " FPS " + (fps === null ? "--" : String(Math.round(fps))) + " ";
  }

  function updateLabelText() {
    const text = buildLabelText();
    if (text === lastLabelText) return;
    lastLabelText = text;
    setRemoteString(label, "setText:", text);
  }

  updateLabelText();

  setInterval(() => {
    const locked = isScreenLocked();
    if (locked) {
      if (screenActive) {
        screenActive = false;
        setFpsPaused(true);
        resetFpsWindow();
        updateLabelText();
        log(TAG + " screen locked: FPS paused");
      }
      return;
    }
    if (!screenActive) {
      screenActive = true;
      setFpsPaused(false);
      resetFpsWindow();
      updateLabelText();
      log(TAG + " screen unlocked: FPS resumed");
    }
    readFps();
    updateLabelText();
  }, 1000);

  log(TAG + " 2.2.0 active; placement=" + placement +
    " fpsLink=" + (isNil(fpsLink) ? 0 : 1) +
    " counter=NSCountedSet lockGating=" + (isNil(lockScreenManager) ? 0 : 1) +
    " timer=1000ms");
})();
