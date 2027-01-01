// @repo-id xiaohejs.atria-welcome-label
// @repo-name Atria Welcome Label
// @repo-description Editable Home Screen welcome label for Cyanide Terminus. JS approximation; off by default.
// @repo-version 1.0.0
// @repo-author @xiaohejs
// @repo-symbol textformat
// @repo-minIOS 27.0
// @repo-maxIOS 27.2.1
// @repo-compatibilityNote JS welcome label; no native weather icon or native Atria editor.
// @repo-unsupportedMessage Requires Cyanide Terminus on iOS 27.0-27.2.1.
//
// @param: switch | atriaWelcomeEnabled | Show editable welcome label | false
// @param: text | atriaWelcomeText | Welcome text | %GREETING%, user

// Atria-style Home Screen welcome label for Cyanide Terminus.
//
// This is a JavaScript approximation of jinsb Atria's welcome label. It adds
// a UITextField to the first Home Screen page, lets the user tap and edit the
// text, and saves changes to SpringBoard's NSUserDefaults while Cyanide is
// running. It does not include Atria's native weather image, native
// temperature/location replacement, or the native Atria editor.
//
// Default is OFF. `atriaWelcomeText` is used until the text is edited on the
// Home Screen. After that, the edited value is stored under
// "xiaohejsAtriaWelcomeText" and takes precedence over the setting.
// Cyanide must stay alive for the save timer. A respring removes the label;
// run the tweak again to add it back.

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

  function removeExistingLabel() {
    if (!responds(page, "subviews")) return;
    const subviews = msgMain(page, "subviews");
    if (isNil(subviews) || !responds(subviews, "count")) return;
    const count = Math.max(0, Math.min(256, toInt(msgMain(subviews, "count"))));
    for (let i = 0; i < count; i++) {
      const view = msgMain(subviews, "objectAtIndex:", i);
      if (isNil(view)) continue;
      if (toInt(msgMain(view, "tag")) === TAG_VALUE) {
        msgMain(view, "removeFromSuperview");
      }
    }
  }

  removeExistingLabel();
  if (!atriaWelcomeEnabled) {
    log(TAG + " disabled: atriaWelcomeEnabled=false (default)");
    return;
  }

  const textFieldClass = r_class("UITextField");
  const fontClass = r_class("UIFont");
  const colorClass = r_class("UIColor");
  const defaultsClass = r_class("NSUserDefaults");
  const constraintClass = r_class("NSLayoutConstraint");
  const dictionaryClass = r_class("NSMutableDictionary");
  if (isNil(textFieldClass) || isNil(defaultsClass) ||
      isNil(constraintClass) || isNil(dictionaryClass)) {
    log(TAG + " required UIKit classes unavailable");
    return;
  }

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
    const fontStyle = r_nsstr("UICTFontTextStyleHeadline");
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

  const views = msgMain(dictionaryClass, "new");
  const viewKey = r_nsstr("welcome");
  const formatH = r_nsstr("H:|-16-[welcome]-16-|");
  const formatV = r_nsstr("V:|-8-[welcome]");
  if (!isNil(views) && !isNil(viewKey)) {
    msgMain(views, "setObject:forKey:", field, viewKey);
    const constraintsH = msgMain(constraintClass,
        "constraintsWithVisualFormat:options:metrics:views:",
        formatH, 0, 0, views);
    const constraintsV = msgMain(constraintClass,
        "constraintsWithVisualFormat:options:metrics:views:",
        formatV, 0, 0, views);
    if (!isNil(constraintsH)) msgMain(page, "addConstraints:", constraintsH);
    if (!isNil(constraintsV)) msgMain(page, "addConstraints:", constraintsV);
  }

  let baseline = msgMain(field, "text");
  if (!isNil(baseline)) baseline = msgMain(baseline, "retain");
  if (!isNil(baseline)) {
    setInterval(() => {
      const current = msgMain(field, "text");
      if (isNil(current)) return;
      let equal = 0;
      if (!isNil(baseline)) {
        equal = toInt(msgMain(current, "isEqualToString:", baseline));
      }
      if (equal === 0 && !isNil(defaults) && !isNil(savedKey)) {
        msgMain(defaults, "setObject:forKey:", current, savedKey);
        const old = baseline;
        baseline = msgMain(current, "retain");
        if (!isNil(old)) msgMain(old, "release");
      }
    }, 500);
  }

  log(TAG + " enabled: " + rawText.split("\n")[0] +
    " (tap the label to edit; saved while Cyanide stays alive)");
})();
