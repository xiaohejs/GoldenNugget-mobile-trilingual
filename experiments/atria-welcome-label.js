// @repo-id xiaohejs.atria-welcome-label
// @repo-name Atria Welcome Label
// @repo-description Editable Home Screen welcome label for Cyanide Terminus. JS approximation; off by default.
// @repo-version 1.0.8
// @repo-author @xiaohejs
// @repo-symbol textformat
// @repo-minIOS 27.0
// @repo-maxIOS 27.2.1
// @repo-compatibilityNote JS welcome label; diagnostic branch marker [L/A/F 1.0.8], hides on lock screen, can show a weather icon.
// @repo-unsupportedMessage Requires Cyanide Terminus on iOS 27.0-27.2.1.
//
// @param: switch | atriaWelcomeEnabled | Show editable welcome label | false
// @param: text | atriaWelcomeText | Welcome text | %GREETING%, user
// @param: switch | atriaWelcomeWeather | Show weather icon | true
// @param: slider | atriaWelcomeTop | Vertical position | 100 | 0-300

// Atria-style Home Screen welcome label for Cyanide Terminus.
//
// This is a JavaScript approximation of jinsb Atria's welcome label. It adds
// a UITextField to the first Home Screen page, lets the user tap and edit the
// text, and saves changes to SpringBoard's NSUserDefaults while Cyanide is
// running. It can also try to show the Weather conditions image as a left
// view. The primary path modifies the live first-page layout configuration's
// portrait top inset (+60pt), stores the base inset so repeated runs do not
// accumulate it, and restores it when disabled. The label goes at the original
// top inset, matching native Atria's 60pt reservation. If layout values cannot
// be read through JS, it falls back to anchoring above the first visible icon.
// It does not include Atria's native temperature/location replacement or the
// native Atria editor.
//
// Default is OFF. `atriaWelcomeText` is used until the text is edited on the
// Home Screen. After that, the edited value is stored under
// "xiaohejsAtriaWelcomeText" and takes precedence over the setting.
// The label is hidden while SpringBoard reports locked and when the first
// Home Screen page is not the current page. Cyanide must stay alive for the
// save and visibility timer. A respring removes the label; run the tweak
// again to add it back.

(() => {
  const TAG = "[AtriaWelcome]";
  const TAG_VALUE = 0x4174;
  const SAVED_KEY = "xiaohejsAtriaWelcomeText";
  const INSET_BASE_KEY = "xiaohejsAtriaInsetBase";
  const INSET_APPLIED_KEY = "xiaohejsAtriaInsetApplied";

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
  const responds = (obj, selector) => !isNil(obj) && !!r_responds(obj, selector);

  const BASE64_ALPHABET =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

  function base64Decode(text) {
    const clean = String(text).replace(/[^A-Za-z0-9+/=]/g, "")
      .replace(/=+$/, "");
    const out = [];
    for (let i = 0; i < clean.length; i += 4) {
      const c0 = BASE64_ALPHABET.indexOf(clean[i]);
      const c1 = BASE64_ALPHABET.indexOf(clean[i + 1]);
      const c2 = i + 2 < clean.length
        ? BASE64_ALPHABET.indexOf(clean[i + 2]) : -1;
      const c3 = i + 3 < clean.length
        ? BASE64_ALPHABET.indexOf(clean[i + 3]) : -1;
      if (c0 < 0 || c1 < 0) continue;
      out.push(((c0 << 2) | (c1 >> 4)) & 0xff);
      if (c2 >= 0) out.push((((c1 & 15) << 4) | (c2 >> 2)) & 0xff);
      if (c3 >= 0) out.push((((c2 & 3) << 6) | c3) & 0xff);
    }
    return out;
  }

  function base64Encode(bytes) {
    let out = "";
    for (let i = 0; i < bytes.length; i += 3) {
      const b0 = bytes[i];
      const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
      const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
      const n = (b0 << 16) | (b1 << 8) | b2;
      out += BASE64_ALPHABET[(n >> 18) & 63] +
        BASE64_ALPHABET[(n >> 12) & 63];
      out += i + 1 < bytes.length ? BASE64_ALPHABET[(n >> 6) & 63] : "=";
      out += i + 2 < bytes.length ? BASE64_ALPHABET[n & 63] : "=";
    }
    return out;
  }

  function targetStringToJS(target) {
    if (isNil(target)) return "";
    const length = Math.max(0, Math.min(512,
      toInt(msgMain(target, "length"))));
    let out = "";
    for (let i = 0; i < length; i++) {
      const code = toInt(msgMain(target, "characterAtIndex:", i)) & 0xffff;
      out += String.fromCharCode(code);
    }
    return out;
  }

  function readInsetState() {
    const defaultsClass = r_class("NSUserDefaults");
    if (isNil(defaultsClass)) return { base: NaN, applied: false };
    const defaults = msgMain(defaultsClass, "standardUserDefaults");
    if (isNil(defaults)) return { base: NaN, applied: false };
    const baseText = targetStringToJS(msgMain(defaults, "stringForKey:",
      r_nsstr(INSET_BASE_KEY)));
    const appliedText = targetStringToJS(msgMain(defaults, "stringForKey:",
      r_nsstr(INSET_APPLIED_KEY)));
    const base = baseText === "" ? NaN : Number(baseText);
    return {
      base: Number.isFinite(base) ? base : NaN,
      applied: appliedText === "1",
    };
  }

  function writeInsetState(base, applied) {
    const defaultsClass = r_class("NSUserDefaults");
    if (isNil(defaultsClass)) return;
    const defaults = msgMain(defaultsClass, "standardUserDefaults");
    if (isNil(defaults)) return;
    msgMain(defaults, "setObject:forKey:", r_nsstr(String(base)),
      r_nsstr(INSET_BASE_KEY));
    msgMain(defaults, "setObject:forKey:", r_nsstr(applied ? "1" : "0"),
      r_nsstr(INSET_APPLIED_KEY));
  }

  function readDoubleLE(bytes, offset) {
    const buffer = new ArrayBuffer(8);
    const view = new DataView(buffer);
    for (let i = 0; i < 8; i++) view.setUint8(i, bytes[offset + i]);
    return view.getFloat64(0, true);
  }

  function doubleToBytesLE(value) {
    const buffer = new ArrayBuffer(8);
    const view = new DataView(buffer);
    view.setFloat64(0, value, true);
    return Array.from(new Uint8Array(buffer));
  }

  function readInsetsFromConfig(config, key) {
    if (isNil(config) || !responds(config, "valueForKey:")) return null;
    const value = msgMain(config, "valueForKey:", r_nsstr(key));
    if (isNil(value)) return null;
    const mutableDataClass = r_class("NSMutableData");
    if (isNil(mutableDataClass)) return null;
    const data = msgMain(mutableDataClass, "dataWithLength:", 32);
    if (isNil(data)) return null;
    const bytes = msgMain(data, "mutableBytes");
    if (isNil(bytes) || !responds(value, "getValue:")) return null;
    msgMain(value, "getValue:", bytes);
    const encoded = msgMain(data, "base64EncodedStringWithOptions:", 0);
    const raw = base64Decode(targetStringToJS(encoded));
    if (raw.length < 32) return null;
    return [
      readDoubleLE(raw, 0),
      readDoubleLE(raw, 8),
      readDoubleLE(raw, 16),
      readDoubleLE(raw, 24),
    ];
  }

  function writeInsetsToConfig(config, key, insets) {
    if (isNil(config) || !insets || insets.length < 4) return false;
    const bytes = [];
    for (let i = 0; i < 4; i++) {
      const part = doubleToBytesLE(Number(insets[i]) || 0);
      for (let j = 0; j < 8; j++) bytes.push(part[j]);
    }
    const dataClass = r_class("NSData");
    const valueClass = r_class("NSValue");
    if (isNil(dataClass) || isNil(valueClass)) return false;
    const encoded = r_nsstr(base64Encode(bytes));
    const data = msgMain(dataClass, "dataWithBase64EncodedString:options:",
      encoded, 0);
    if (isNil(data)) return false;
    const bytesPtr = msgMain(data, "bytes");
    const type = msgMain(r_nsstr("{UIEdgeInsets=dddd}"), "UTF8String");
    if (isNil(bytesPtr) || isNil(type)) return false;
    const value = msgMain(valueClass, "valueWithBytes:objCType:",
      bytesPtr, type);
    if (isNil(value)) return false;
    msgMain(config, "setValue:forKey:", value, r_nsstr(key));
    return true;
  }

  const controllerClass = r_class("SBIconController");
  const iconController = msg(controllerClass, "sharedInstance");
  const manager = msg(iconController, "iconManager");
  const rootController = msg(manager, "rootFolderController");
  if (isNil(rootController)) {
    log(TAG + " rootFolderController is nil");
    return;
  }

  let page = 0;
  if (responds(rootController, "iconListViewAtIndex:")) {
    page = msgMain(rootController, "iconListViewAtIndex:", 0);
  }
  if (isNil(page) && responds(rootController, "currentIconListView")) {
    page = msgMain(rootController, "currentIconListView");
  }
  if (isNil(page)) {
    log(TAG + " no Home Screen list view found");
    return;
  }

  function stockProviderForPage() {
    if (responds(rootController, "rootFolderView")) {
      const rootView = msgMain(rootController, "rootFolderView");
      if (responds(rootView, "listLayoutProvider")) {
        const fromRootView = msgMain(rootView, "listLayoutProvider");
        if (!isNil(fromRootView)) return fromRootView;
      }
    }
    return msg(manager, "listLayoutProvider");
  }

  function stockLayoutForPage() {
    const provider = stockProviderForPage();
    if (!responds(provider, "layoutForIconLocation:")) return 0;
    let location = 0;
    if (responds(page, "iconLocation")) {
      location = msgMain(page, "iconLocation");
    }
    if (isNil(location)) location = r_nsstr("SBIconLocationRoot");
    return msgMain(provider, "layoutForIconLocation:", location);
  }

  function pageLayoutConfig() {
    if (!responds(page, "layout")) return 0;
    const layout = msgMain(page, "layout");
    if (isNil(layout) || !responds(layout, "layoutConfiguration")) return 0;
    return msgMain(layout, "layoutConfiguration");
  }

  function stockPortraitTop() {
    const stockLayout = stockLayoutForPage();
    if (isNil(stockLayout) || !responds(stockLayout, "layoutConfiguration")) {
      return NaN;
    }
    const stockConfig = msgMain(stockLayout, "layoutConfiguration");
    const insets = readInsetsFromConfig(stockConfig,
      "portraitLayoutInsets");
    return insets ? insets[0] : NaN;
  }

  function applyPageLayout() {
    if (responds(page, "layoutIconsNow")) {
      msgMain(page, "layoutIconsNow");
    }
    msgMain(page, "setNeedsLayout");
    if (responds(page, "layoutIfNeeded")) msgMain(page, "layoutIfNeeded");
  }

  function restoreStockLayout() {
    const stockProvider = stockProviderForPage();
    if (isNil(stockProvider) || !responds(page, "setLayoutProvider:")) {
      return false;
    }
    msgMain(page, "setLayoutProvider:", stockProvider);
    applyPageLayout();
    return true;
  }

  function restoreInset() {
    const config = pageLayoutConfig();
    if (isNil(config)) return false;
    const portrait = readInsetsFromConfig(config, "portraitLayoutInsets");
    if (!portrait || !Number.isFinite(portrait[0])) return false;
    const state = readInsetState();
    let baseTop = state.base;
    if (!Number.isFinite(baseTop)) {
      baseTop = stockPortraitTop();
    }
    if (!Number.isFinite(baseTop)) return false;
    let restored = false;
    if (Math.abs(portrait[0] - (baseTop + 60)) < 1.5) {
      portrait[0] = baseTop;
      if (writeInsetsToConfig(config, "portraitLayoutInsets", portrait)) {
        restored = true;
        applyPageLayout();
      }
    }
    if (state.applied) writeInsetState(baseTop, false);
    return restored;
  }

  function removeExistingLabel() {
    let removed = 0;
    if (!responds(page, "subviews")) return removed;
    const subviews = msgMain(page, "subviews");
    if (isNil(subviews) || !responds(subviews, "count")) return removed;
    const count = Math.max(0, Math.min(256, toInt(msgMain(subviews, "count"))));
    for (let i = 0; i < count; i++) {
      const view = msgMain(subviews, "objectAtIndex:", i);
      if (isNil(view)) continue;
      if (toInt(msgMain(view, "tag")) === TAG_VALUE) {
        msgMain(view, "removeFromSuperview");
        removed++;
      }
    }
    return removed;
  }

  const removedExisting = removeExistingLabel();
  if (!atriaWelcomeEnabled) {
    if (removedExisting > 0) {
      restoreStockLayout();
      restoreInset();
    }
    log(TAG + " disabled: atriaWelcomeEnabled=false (default)");
    return;
  }

  const textFieldClass = r_class("UITextField");
  const fontClass = r_class("UIFont");
  const colorClass = r_class("UIColor");
  const defaultsClass = r_class("NSUserDefaults");
  const constraintClass = r_class("NSLayoutConstraint");
  const dictionaryClass = r_class("NSMutableDictionary");
  const imageViewClass = r_class("UIImageView");
  const weatherClass = r_class("WALockscreenWidgetViewController");
  const lockScreenClass = r_class("SBLockScreenManager");
  if (isNil(textFieldClass) || isNil(defaultsClass) ||
      isNil(constraintClass) || isNil(dictionaryClass)) {
    log(TAG + " required UIKit classes unavailable");
    return;
  }

  let topInset = Number(atriaWelcomeTop);
  if (!Number.isFinite(topInset) || topInset < 0) topInset = 100;
  topInset = Math.max(0, Math.min(300, Math.round(topInset)));

  function prepareLayoutReservation() {
    const config = pageLayoutConfig();
    if (isNil(config)) return null;
    const portrait = readInsetsFromConfig(config, "portraitLayoutInsets");
    if (!portrait || !Number.isFinite(portrait[0])) return null;

    const state = readInsetState();
    let baseTop = portrait[0];
    let alreadyApplied = false;

    if (state.applied && Number.isFinite(state.base)) {
      if (Math.abs(portrait[0] - (state.base + 60)) < 1.5) {
        baseTop = state.base;
        alreadyApplied = true;
      } else if (Math.abs(portrait[0] - state.base) < 1.5) {
        baseTop = state.base;
      }
    }

    if (!alreadyApplied && !state.applied) {
      const stockTop = stockPortraitTop();
      if (Number.isFinite(stockTop) && portrait[0] > stockTop + 30) {
        baseTop = stockTop;
        alreadyApplied = true;
      }
    }

    if (!alreadyApplied) {
      const reserved = portrait.slice();
      reserved[0] = baseTop + 60;
      if (!writeInsetsToConfig(config, "portraitLayoutInsets", reserved)) {
        return null;
      }
      baseTop = portrait[0];
    }

    writeInsetState(baseTop, true);
    applyPageLayout();
    return { top: Math.max(0, Math.round(baseTop)) };
  }

  const layoutReservation = prepareLayoutReservation();
  const labelTop = layoutReservation ? layoutReservation.top : topInset;

  let greeting = "Welcome";
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 12) greeting = "Good morning";
  else if (hour >= 12 && hour < 18) greeting = "Good afternoon";
  else greeting = "Good evening";

  let rawText = String(atriaWelcomeText || "%GREETING%, user");
  rawText = rawText.split("%GREETING%").join(greeting);
  rawText = rawText.split("%TEMPERATURE%").join("--");
  rawText = rawText.split("%LOCATION%").join("Unknown");

  const savedKey = r_nsstr(SAVED_KEY);
  const defaults = msgMain(defaultsClass, "standardUserDefaults");
  let initialText = 0;
  if (!isNil(defaults) && !isNil(savedKey)) {
    initialText = msgMain(defaults, "stringForKey:", savedKey);
  }
  if (isNil(initialText)) {
    initialText = r_nsstr(rawText);
  }
  if (isNil(initialText)) {
    log(TAG + " could not create welcome text");
    return;
  }

  let field = msgMain(textFieldClass, "alloc");
  field = msgMain(field, "init");
  if (isNil(field)) {
    log(TAG + " UITextField creation failed");
    return;
  }
  msgMain(field, "setText:", initialText);
  if (!isNil(fontClass) &&
      responds(fontClass, "preferredFontForTextStyle:")) {
    const fontStyle = r_nsstr("UICTFontTextStyleTitle1");
    const font = msgMain(fontClass, "preferredFontForTextStyle:", fontStyle);
    if (!isNil(font)) msgMain(field, "setFont:", font);
  }
  if (!isNil(colorClass)) {
    const white = msgMain(colorClass, "whiteColor");
    const clear = msgMain(colorClass, "clearColor");
    if (!isNil(white)) msgMain(field, "setTextColor:", white);
    if (!isNil(clear)) msgMain(field, "setBackgroundColor:", clear);
  }
  msgMain(field, "setBorderStyle:", 0);
  msgMain(field, "setAdjustsFontSizeToFitWidth:", 1);
  msgMain(field, "setReturnKeyType:", 9);
  msgMain(field, "setTag:", TAG_VALUE);
  msgMain(field, "setTranslatesAutoresizingMaskIntoConstraints:", 0);
  msgMain(field, "addTarget:action:forControlEvents:", field,
          r_sel("resignFirstResponder"), 0x80000);
  msgMain(page, "addSubview:", field);
  msgMain(page, "bringSubviewToFront:", field);

  const views = msgMain(dictionaryClass, "new");
  const viewKey = r_nsstr("welcome");
  const formatH = r_nsstr("H:|-16-[welcome]-16-|");
  if (!isNil(views) && !isNil(viewKey)) {
    msgMain(views, "setObject:forKey:", field, viewKey);
    const constraintsH = msgMain(constraintClass,
        "constraintsWithVisualFormat:options:metrics:views:",
        formatH, 0, 0, views);
    if (!isNil(constraintsH)) msgMain(page, "addConstraints:", constraintsH);
  }

  function firstVisibleIconView() {
    const arrays = ["visibleIconViews", "iconViews"];
    for (const selector of arrays) {
      if (!responds(page, selector)) continue;
      const iconViews = msgMain(page, selector);
      if (isNil(iconViews) || !responds(iconViews, "count")) continue;
      const count = Math.max(0, Math.min(64,
        toInt(msgMain(iconViews, "count"))));
      if (!count) continue;
      const first = msgMain(iconViews, "objectAtIndex:", 0);
      if (!isNil(first) && responds(first, "topAnchor")) return first;
    }
    return 0;
  }

  function constrainAboveFirstIcon() {
    const firstIcon = firstVisibleIconView();
    if (isNil(firstIcon)) return false;
    const iconViews = msgMain(dictionaryClass, "new");
    const welcomeKey = r_nsstr("welcome");
    const iconKey = r_nsstr("icon");
    const verticalFormat = r_nsstr("V:[welcome]-10-[icon]");
    if (isNil(iconViews) || isNil(welcomeKey) || isNil(iconKey)) return false;
    msgMain(iconViews, "setObject:forKey:", field, welcomeKey);
    msgMain(iconViews, "setObject:forKey:", firstIcon, iconKey);
    const constraint = msgMain(constraintClass,
      "constraintsWithVisualFormat:options:metrics:views:",
      verticalFormat, 0, 0, iconViews);
    if (isNil(constraint)) return false;
    msgMain(page, "addConstraints:", constraint);
    return true;
  }

  let verticalAnchored = false;
  let fallbackConstraints = 0;
  if (layoutReservation) {
    const formatV = r_nsstr("V:|-" + labelTop + "-[welcome(50)]");
    const reservedViews = msgMain(dictionaryClass, "new");
    const reservedKey = r_nsstr("welcome");
    if (!isNil(reservedViews) && !isNil(reservedKey)) {
      msgMain(reservedViews, "setObject:forKey:", field, reservedKey);
      const constraint = msgMain(constraintClass,
        "constraintsWithVisualFormat:options:metrics:views:",
        formatV, 0, 0, reservedViews);
      if (!isNil(constraint)) msgMain(page, "addConstraints:", constraint);
    }
    verticalAnchored = true;
    log(TAG + " reserved 60pt layout and placed label top=" + labelTop);
  } else {
    verticalAnchored = constrainAboveFirstIcon();
    if (!verticalAnchored) {
      const formatV = r_nsstr("V:|-" + topInset + "-[welcome]");
      const fallbackViews = msgMain(dictionaryClass, "new");
      const fallbackKey = r_nsstr("welcome");
      if (!isNil(fallbackViews) && !isNil(fallbackKey)) {
        msgMain(fallbackViews, "setObject:forKey:", field, fallbackKey);
        fallbackConstraints = msgMain(constraintClass,
            "constraintsWithVisualFormat:options:metrics:views:",
            formatV, 0, 0, fallbackViews);
        if (!isNil(fallbackConstraints)) {
          msgMain(page, "addConstraints:", fallbackConstraints);
        }
      }
      log(TAG + " no layout data/icon view; using fallback top=" + topInset);
    }
  }

  const debugBranch = layoutReservation
    ? "L" : (verticalAnchored ? "A" : "F");
  const debugMarker = r_nsstr("[" + debugBranch + " 1.0.8] ");
  const currentLabelText = msgMain(field, "text");
  if (isNil(debugMarker) || isNil(currentLabelText)) {
    log(TAG + " branch=" + debugBranch);
  } else {
    const markedText = msgMain(debugMarker,
      "stringByAppendingString:", currentLabelText);
    if (!isNil(markedText)) msgMain(field, "setText:", markedText);
    log(TAG + " branch=" + debugBranch);
  }

  function addWeatherIcon() {
    if (atriaWelcomeWeather === false || isNil(weatherClass) ||
        isNil(imageViewClass)) {
      return;
    }
    let weather = msgMain(weatherClass, "alloc");
    weather = msgMain(weather, "init");
    if (isNil(weather)) return;
    msg(weather, "updateWeather");
    const conditionsImage = msg(weather, "_conditionsImage");
    if (isNil(conditionsImage)) return;

    let imageView = msgMain(imageViewClass, "alloc");
    imageView = msgMain(imageView, "initWithImage:", conditionsImage);
    if (isNil(imageView)) return;
    msgMain(imageView, "setTranslatesAutoresizingMaskIntoConstraints:", 0);

    const imageViews = msgMain(dictionaryClass, "new");
    const imageKey = r_nsstr("weatherIcon");
    const imageH = r_nsstr("H:[weatherIcon(30)]");
    const imageV = r_nsstr("V:[weatherIcon(30)]");
    if (!isNil(imageViews) && !isNil(imageKey)) {
      msgMain(imageViews, "setObject:forKey:", imageView, imageKey);
      const widthConstraint = msgMain(constraintClass,
          "constraintsWithVisualFormat:options:metrics:views:",
          imageH, 0, 0, imageViews);
      const heightConstraint = msgMain(constraintClass,
          "constraintsWithVisualFormat:options:metrics:views:",
          imageV, 0, 0, imageViews);
      if (!isNil(widthConstraint)) {
        msgMain(imageView, "addConstraints:", widthConstraint);
      }
      if (!isNil(heightConstraint)) {
        msgMain(imageView, "addConstraints:", heightConstraint);
      }
    }
    msgMain(field, "setLeftView:", imageView);
    msgMain(field, "setLeftViewMode:", 3);
  }
  addWeatherIcon();

  function syncVisibility() {
    let hidden = 0;
    if (!isNil(lockScreenClass)) {
      const lockScreen = msg(lockScreenClass, "sharedInstance");
      if (!isNil(lockScreen)) {
        let locked = 0;
        if (responds(lockScreen, "isLocked")) {
          locked = toInt(msgMain(lockScreen, "isLocked")) ? 1 : 0;
        }
        if (responds(lockScreen, "isUILocked")) {
          locked = locked || (toInt(msgMain(lockScreen, "isUILocked")) ? 1 : 0);
        }
        if (locked) hidden = 1;
      }
    }
    if (!hidden && responds(rootController, "currentIconListView")) {
      const currentPage = msgMain(rootController, "currentIconListView");
      if (!isNil(currentPage) && currentPage !== page) hidden = 1;
    }
    msgMain(field, "setHidden:", hidden);
  }
  syncVisibility();

  let baseline = msgMain(field, "text");
  if (!isNil(baseline)) baseline = msgMain(baseline, "retain");
  setInterval(() => {
    if (!verticalAnchored && constrainAboveFirstIcon()) {
      verticalAnchored = true;
      if (!isNil(fallbackConstraints)) {
        msgMain(page, "removeConstraints:", fallbackConstraints);
        fallbackConstraints = 0;
      }
      log(TAG + " anchored above first visible icon");
    }
    syncVisibility();
    msgMain(page, "bringSubviewToFront:", field);
    if (isNil(baseline)) return;
    const current = msgMain(field, "text");
    if (isNil(current)) return;
    const equal = toInt(msgMain(current, "isEqualToString:", baseline));
    if (equal === 0 && !isNil(defaults) && !isNil(savedKey)) {
      msgMain(defaults, "setObject:forKey:", current, savedKey);
      const old = baseline;
      baseline = msgMain(current, "retain");
      if (!isNil(old)) msgMain(old, "release");
    }
  }, 500);

  log(TAG + " enabled: " + rawText.split("\n")[0] +
    " top=" + topInset + " weather=" + (atriaWelcomeWeather !== false) +
    " (tap the label to edit; saved while Cyanide stays alive)");
})();
