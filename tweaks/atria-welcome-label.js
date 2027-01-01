// @repo-id xiaohejs.atria-welcome-label
// @repo-name Atria Welcome Label
// @repo-description Safe JS welcome label prototype for Cyanide Terminus. No layout changes, no weather image. Off by default.
// @repo-version 2.1.4
// @repo-author @xiaohejs
// @repo-symbol textformat
// @repo-minIOS 27.0
// @repo-maxIOS 27.2.1
// @repo-compatibilityNote Safe JS prototype: window-level overlay (above widgets), default X 16 / Y 20, custom X/Y/color/text, no layout changes.
// @repo-unsupportedMessage Requires Cyanide Terminus on iOS 27.0-27.2.1.
//
// @param: switch | atriaWelcomeEnabled | Show editable welcome label | false
// @param: text | atriaWelcomeText | Welcome text | %GREETING%, user
// @param: slider | atriaWelcomeHorizontal | Horizontal position | 16 | 0-300
// @param: slider | atriaWelcomeVertical | Vertical position | 20 | 0-400
// @param: color | atriaWelcomeColor | Text color | #FFFFFF

// Safe Atria-style Home Screen welcome label prototype.
//
// Deliberately does NOT modify SBIconListView layout configuration, layout
// providers, icon grid insets, or widget placement. The label is added at the
// window/root-view level so widgets cannot cover it, and is positioned by
// user-controlled X/Y sliders (relative to the root view's safe-area top) with a
// user-controlled text color. There is no weather image. The timer is only 2
// seconds and handles lock/page visibility plus saving edited text; it does not
// change any layout.

(() => {
  const TAG = "[AtriaWelcome]";
  const TAG_VALUE = 0x4174;
  const SAVED_KEY = "xiaohejsAtriaWelcomeText";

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

  let window = 0;
  if (responds(page, "window")) {
    window = msgMain(page, "window");
  }
  let windowRoot = 0;
  if (!isNil(window) && responds(window, "rootViewController")) {
    const rootViewController = msgMain(window, "rootViewController");
    if (!isNil(rootViewController) && responds(rootViewController, "view")) {
      windowRoot = msgMain(rootViewController, "view");
    }
  }
  const labelParent = isNil(windowRoot)
    ? (isNil(window) ? page : window)
    : windowRoot;

  function removeLabelFrom(container) {
    if (!responds(container, "subviews")) return;
    const subviews = msgMain(container, "subviews");
    if (isNil(subviews) || !responds(subviews, "count")) return;
    const count = Math.max(0, Math.min(256,
      toInt(msgMain(subviews, "count"))));
    for (let i = 0; i < count; i++) {
      const view = msgMain(subviews, "objectAtIndex:", i);
      if (isNil(view)) continue;
      if (toInt(msgMain(view, "tag")) === TAG_VALUE) {
        msgMain(view, "removeFromSuperview");
      }
    }
  }

  function removeExistingLabel() {
    removeLabelFrom(page);
    if (!isNil(window)) removeLabelFrom(window);
    if (labelParent !== page && labelParent !== window) {
      removeLabelFrom(labelParent);
    }
  }

  removeExistingLabel();
  if (!atriaWelcomeEnabled) {
    log(TAG + " disabled: atriaWelcomeEnabled=false (default)");
    return;
  }

  function setConstraintConstant(constraint, value) {
    if (isNil(constraint)) return false;
    const numberClass = r_class("NSNumber");
    if (isNil(numberClass) || !responds(constraint, "setValue:forKey:")) {
      return false;
    }
    const number = msgMain(numberClass, "numberWithInt:", Math.round(value));
    if (isNil(number)) return false;
    msgMain(constraint, "setValue:forKey:", number, r_nsstr("constant"));
    return true;
  }

  const textFieldClass = r_class("UITextField");
  const fontClass = r_class("UIFont");
  const colorClass = r_class("UIColor");
  const defaultsClass = r_class("NSUserDefaults");
  const constraintClass = r_class("NSLayoutConstraint");
  const dictionaryClass = r_class("NSMutableDictionary");
  const lockScreenClass = r_class("SBLockScreenManager");
  if (isNil(textFieldClass) || isNil(defaultsClass) ||
      isNil(constraintClass) || isNil(dictionaryClass)) {
    log(TAG + " required UIKit classes unavailable");
    return;
  }

  function makeTextColor(value) {
    let hex = String(value || "#FFFFFF").replace("#", "").trim();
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

  let posX = Number(
    typeof atriaWelcomeHorizontal !== "undefined"
      ? atriaWelcomeHorizontal : 16);
  if (!Number.isFinite(posX) || posX < 0) posX = 16;
  posX = Math.max(0, Math.min(300, Math.round(posX)));

  let posY = Number(
    typeof atriaWelcomeVertical !== "undefined" ? atriaWelcomeVertical : 20);
  if (!Number.isFinite(posY) || posY < 0) posY = 20;
  posY = Math.max(0, Math.min(400, Math.round(posY)));

  let greeting = "Welcome";
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 12) greeting = "Good morning";
  else if (hour >= 12 && hour < 18) greeting = "Good afternoon";
  else greeting = "Good evening";

  let rawText = String(
    typeof atriaWelcomeText !== "undefined" && atriaWelcomeText
      ? atriaWelcomeText : "%GREETING%, user");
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
    const textColor = makeTextColor(
      typeof atriaWelcomeColor !== "undefined"
        ? atriaWelcomeColor : "#FFFFFF");
    const white = msgMain(colorClass, "whiteColor");
    const clear = msgMain(colorClass, "clearColor");
    if (!isNil(textColor)) msgMain(field, "setTextColor:", textColor);
    else if (!isNil(white)) msgMain(field, "setTextColor:", white);
    if (!isNil(clear)) msgMain(field, "setBackgroundColor:", clear);
  }
  msgMain(field, "setBorderStyle:", 0);
  msgMain(field, "setAdjustsFontSizeToFitWidth:", 1);
  msgMain(field, "setReturnKeyType:", 9);
  msgMain(field, "setTag:", TAG_VALUE);
  msgMain(field, "setTranslatesAutoresizingMaskIntoConstraints:", 0);
  msgMain(field, "addTarget:action:forControlEvents:", field,
          r_sel("resignFirstResponder"), 0x80000);
  msgMain(labelParent, "addSubview:", field);

  function placeAtX() {
    if (!responds(labelParent, "leadingAnchor") ||
        !responds(field, "leadingAnchor")) {
      return false;
    }
    const parentLeading = msgMain(labelParent, "leadingAnchor");
    const fieldLeading = msgMain(field, "leadingAnchor");
    if (isNil(parentLeading) || isNil(fieldLeading)) return false;
    const constraint = msgMain(fieldLeading,
      "constraintEqualToAnchor:", parentLeading);
    if (isNil(constraint)) return false;
    setConstraintConstant(constraint, posX);
    msgMain(labelParent, "addConstraint:", constraint);
    return true;
  }

  function placeAtSafeTop() {
    if (!responds(labelParent, "safeAreaLayoutGuide") ||
        !responds(field, "topAnchor")) {
      return false;
    }
    const safeArea = msgMain(labelParent, "safeAreaLayoutGuide");
    if (isNil(safeArea) || !responds(safeArea, "topAnchor")) return false;
    const fieldTop = msgMain(field, "topAnchor");
    const safeTop = msgMain(safeArea, "topAnchor");
    if (isNil(fieldTop) || isNil(safeTop)) return false;
    const constraint = msgMain(fieldTop, "constraintEqualToAnchor:", safeTop);
    if (isNil(constraint)) return false;
    setConstraintConstant(constraint, posY);
    msgMain(labelParent, "addConstraint:", constraint);
    return true;
  }

  let xPlaced = placeAtX();
  if (!xPlaced) {
    const xViews = msgMain(dictionaryClass, "new");
    const xKey = r_nsstr("welcome");
    const formatH = r_nsstr("H:|-" + posX + "-[welcome]");
    if (!isNil(xViews) && !isNil(xKey)) {
      msgMain(xViews, "setObject:forKey:", field, xKey);
      const horizontal = msgMain(constraintClass,
        "constraintsWithVisualFormat:options:metrics:views:",
        formatH, 0, 0, xViews);
      if (!isNil(horizontal)) {
        msgMain(labelParent, "addConstraints:", horizontal);
      }
    }
  }

  let safePlaced = placeAtSafeTop();
  if (!safePlaced) {
    const formatV = r_nsstr("V:|-" + posY + "-[welcome]");
    const fallbackViews = msgMain(dictionaryClass, "new");
    const fallbackKey = r_nsstr("welcome");
    if (!isNil(fallbackViews) && !isNil(fallbackKey)) {
      msgMain(fallbackViews, "setObject:forKey:", field, fallbackKey);
      const vertical = msgMain(constraintClass,
        "constraintsWithVisualFormat:options:metrics:views:",
        formatV, 0, 0, fallbackViews);
      if (!isNil(vertical)) {
        msgMain(labelParent, "addConstraints:", vertical);
      }
    }
  }
  msgMain(labelParent, "bringSubviewToFront:", field);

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
          locked = locked ||
            (toInt(msgMain(lockScreen, "isUILocked")) ? 1 : 0);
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
    syncVisibility();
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
  }, 2000);

  log(TAG + " safe prototype: active; x=" + posX + " y=" + posY +
    " parent=" + (isNil(windowRoot) ? (isNil(window) ? "page" : "window")
      : "window-root") +
    " safeY=" + safePlaced + " timer=2000ms; no layout changes");
})();
