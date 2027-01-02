// @repo-id xiaohejs.air-snow
// @repo-name Air Snow
// @repo-description Falling text or snowflake overlay, JS port of Air Snow.
// @repo-version 1.0.0
// @repo-author @xiaohejs
// @repo-symbol snowflake
// @repo-minIOS 27.0
// @repo-maxIOS 27.2.1
// @repo-compatibilityNote Pure JS setup of CAEmitterLayer in SpringBoard; no JS timer after setup.
// @repo-unsupportedMessage Requires Cyanide Terminus on iOS 27.0-27.2.1.
//
// @param: switch | snowEnabled | Show snow overlay | false
// @param: switch | snowUseText | Use text style (off = snowflake) | true
// @param: slider | snowColumns | Columns | 8 | 4-8
// @param: slider | snowInstances | Instances per column | 8 | 4-10
// @param: slider | snowFallDuration | Fall duration | 16 | 8-30
// @param: slider | snowSpinDuration | Spin duration | 32 | 8-60

// Air Snow (JS): a native CAEmitterLayer is installed once in a dedicated
// SpringBoard UIWindow. There is no JS timer; Core Animation does the rest.
// The two PNG samples below are the same 63x15 @xiaohejs card and 24x24
// snowflake used by Air Snow (3x images, contentsScale 3).

(() => {
  const TAG = "[AirSnow]";
  const SNOW_TAG = 0x5353;
  const SNOW_TEXT_B64 = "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";
  const SNOW_FLAKE_B64 = "iVBORw0KGgoAAAANSUhEUgAAAEgAAABICAYAAABV7bNHAAAFO0lEQVR4nO2aeehVRRTHv8fMVsUyqSgrLDIJTaisKCpbpA0rWjCsPyK3sEUhoxDSSqTEqBQ0sKBNo8iMFslKWkxMW7BCSTQTDNxaTIsixU+cPD+4Xt9yf/Z+vdvP+cDAuzNzz71z3syZc85cKZFIJBKJRCKRSCQSicT/C1NJAO6QNCAufzKz4SoBHVUeekk6P36vV0no0OwXKDtJQWVVEHB8K/qeoH1JQcARkj4AXgN61+h3OPCopE+By7WvADwObI6yAZgCzMrULQdGAKszdUuBTu1+mweOkvSFpL0Z7O1m9qrai4KA7pJGZqrmmNmKWFYPS7qgoKi1kh40s7eAgyTdk2mbb2ZLVWaADkCPCvW9M0vEy7W59sti6WyuUtYAd2WXVtilbJ8RFZ57SNi50hjpIWFIxwEHF73JzN6RdJ6kCZK2ZZp2SnpRUn8zm2pmfxWRBxhwg7+LpMkqA0AX4NvMP/o1cH2RGZSTMy0ro0a/ijMI6AfMy7WdU4YZdIukbpnroyXNAN6W1FdtT3fgSUnvSjoz1za6DLHYDElbJI3zl83U94/S1txdoc6X5ExJU5o+g8xsp5nNknSWpOmStqu5vO9Br5lNMLPfSuNJm9k2MxsfEfmCKt3uAwbu7TOAUyQ9VaX5O0k3mZkX/13aUGOrpE1V2npKco/5FeDkogLDMD/i4UkmZ5TnF88jqcE0TEFAJ+BOSUv8n6zT3Qf5ETAJ6FpDZkdgWMi8rY7NPMOdxtgNj1QJZ9Bjkh6QdGiu3pfbFZKeD/+mBR/sP4MHbpW0X/Ym4GJJH0uaJCmvxMWSBlWweR4ZDA5FlSkZqBafZ0PGB1kcg8z2ORWYW8Vr3lTDo24pXwKDcjJ7ArPredelAJgcEfhIYP8a/a4EPi+gkJayFhgDHFBD5gBgUfwxVZ/dVICublBbYbM8zvq+hmI2tcamhM06Tg2k0bvYVjP7uUjHiK88Cv+hRjePzz6TtLmgzB115DVdQUOB193W1OoEHAO4p/umJPdtqtEljP8C4OwCroAHqC+ojLDrBVfF0tgYWcJuuT4HAmOBda2wP9nyNHBshWU1PJd93G1zKEXCjF2OnPsqWX6NeOiZ2Oo9rbHbAIM3JHXOOIE/hlswSlLeMP8paZqkqZI8Wp8oKe90ropww5dcaRTUK7KEA6p4175c8iyXdL+Z+c4zLXwYZ72Z9Y0k3EOSrmqFTM8+jjezeWoAjYzFVprZjZE8y8dC+YG4IR8r6SJXTg2Z68zMnchrJK2oI3NbKPPcRimnrWKxDyW9XKXNp/zMyBQ+65mAIgLNbJErU9K9odxKfOLPLZp9bArApcCSGkb25gZkFHvUyWGPaqSj2JAZBJwE+KyZHRF7NX5vwONqyegcG8FC4JJSKAgYHEGlL4G8EfXdq61xX2p1ru5ESS8BvtM1fQYtdT1lrt2uzIp063Nqe5ZEkm587mSkpa3pKdc1YXgVYcFAMxttZoWTV0AfSadnqg4Drm7FO2w3s+mR9p0df9g3PotUBoDOlY50Chwc+onEE+F5VzK6fpJ6Wu6eIgeH/fL37S0dG5WPljS3QtMfkr7KXG9pieTjSHpMhQRbFp8R78UGMNHMNoarkJW5RyBrZsv+1YCysvQfw67UhZ+ZFf4+KLN7DTUzP7Vov98H2a5ZkP8GcaWkZbmZNj/Xh9zMab8AfcLuePQ/LCLyPRxF4EJgYdT5gcC+A3BdNvtYzZMO5Q1pxsdTTtMy/2Y2p2C/HeFXNYX0lWsdkoLqkBSUSCQSiUQikUgkEolEQu2LvwGosbLCbxYm6AAAAABJRU5ErkJggg==";

  const toInt = value => {
    if (typeof value === "number") return value;
    if (typeof value !== "string") return 0;
    const text = value.trim();
    if (!text) return 0;
    const n = /^0x/i.test(text) ? parseInt(text, 16) : parseInt(text, 10);
    return Number.isFinite(n) ? n : 0;
  };
  const isNil = value => toInt(value) === 0;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const msg = (obj, selector, ...args) =>
    isNil(obj) ? 0 : r_msg2(obj, selector, ...args);
  const msgMain = (obj, selector, ...args) =>
    isNil(obj) ? 0 : r_msg2_main(obj, selector, ...args);
  const responds = (obj, selector) =>
    !isNil(obj) && !!r_responds(obj, selector);

  const nsNumberClass = r_class("NSNumber");
  const nsDecimalClass = r_class("NSDecimalNumber");
  const nsArrayClass = r_class("NSMutableArray");
  const nsDataClass = r_class("NSData");
  const uiImageClass = r_class("UIImage");
  const uiApplicationClass = r_class("UIApplication");
  const uiWindowClass = r_class("UIWindow");
  const uiViewControllerClass = r_class("UIViewController");
  const uiStackViewClass = r_class("UIStackView");
  const uiLabelClass = r_class("UILabel");
  const uiColorClass = r_class("UIColor");
  const emitterLayerClass = r_class("CAEmitterLayer");
  const emitterCellClass = r_class("CAEmitterCell");

  function integer(value) {
    if (isNil(nsNumberClass)) return 0;
    return msgMain(nsNumberClass, "numberWithInt:", Math.round(value));
  }

  function decimal(value) {
    if (isNil(nsDecimalClass)) return 0;
    return msgMain(nsDecimalClass, "decimalNumberWithString:",
      r_nsstr(String(value)));
  }

  function setKVC(obj, key, value) {
    if (isNil(obj) || isNil(value) ||
        !responds(obj, "setValue:forKey:")) return false;
    msgMain(obj, "setValue:forKey:", value, r_nsstr(key));
    return true;
  }

  function getKVC(obj, key) {
    if (isNil(obj) || !responds(obj, "valueForKey:")) return 0;
    return msgMain(obj, "valueForKey:", r_nsstr(key));
  }

  function getAppWindowList(app) {
    return responds(app, "windows") ? msgMain(app, "windows") : 0;
  }

  function listWindows(list) {
    const out = [];
    if (isNil(list) || !responds(list, "count")) return out;
    const count = clamp(toInt(msgMain(list, "count")), 0, 64);
    for (let i = 0; i < count; i++) {
      const win = msgMain(list, "objectAtIndex:", i);
      if (!isNil(win)) out.push(win);
    }
    return out;
  }

  function collectWindows(app, scene) {
    const out = [];
    const seen = {};
    function add(list) {
      const wins = listWindows(list);
      for (let i = 0; i < wins.length; i++) {
        const key = String(wins[i]);
        if (!seen[key]) {
          seen[key] = true;
          out.push(wins[i]);
        }
      }
    }
    add(getAppWindowList(app));
    if (!isNil(scene) && responds(scene, "windows")) {
      add(msgMain(scene, "windows"));
    }
    return out;
  }

  function getTag(win) {
    if (!responds(win, "tag")) return 0;
    return toInt(msgMain(win, "tag"));
  }

  function cleanupOldSnow() {
    const app = msgMain(uiApplicationClass, "sharedApplication");
    if (isNil(app)) return;
    let scene = 0;
    if (responds(app, "keyWindow")) {
      const key = msgMain(app, "keyWindow");
      if (!isNil(key) && responds(key, "windowScene")) {
        scene = msgMain(key, "windowScene");
      }
    }
    const wins = collectWindows(app, scene);
    for (let i = 0; i < wins.length; i++) {
      const win = wins[i];
      if (getTag(win) !== SNOW_TAG) continue;
      msgMain(win, "setHidden:", 1);
      msgMain(win, "setRootViewController:", 0);
      msgMain(win, "setTag:", 0);
    }
  }

  cleanupOldSnow();

  const enabled = typeof snowEnabled !== "undefined" && !!snowEnabled;
  if (!enabled) {
    log(TAG + " disabled: snowEnabled=false");
    return;
  }

  const columns = clamp(typeof snowColumns === "undefined"
    ? 8 : Math.round(Number(snowColumns)), 4, 8);
  const instances = clamp(typeof snowInstances === "undefined"
    ? 8 : Math.round(Number(snowInstances)), 4, 10);
  const fallDuration = clamp(typeof snowFallDuration === "undefined"
    ? 16 : Number(snowFallDuration), 8, 30);
  const spinDuration = clamp(typeof snowSpinDuration === "undefined"
    ? 32 : Number(snowSpinDuration), 8, 60);
  const useText = typeof snowUseText === "undefined" ? true : !!snowUseText;

  if (isNil(emitterLayerClass) || isNil(emitterCellClass) ||
      isNil(uiImageClass) || isNil(uiWindowClass) ||
      isNil(uiViewControllerClass) || isNil(uiStackViewClass) ||
      isNil(uiLabelClass) || isNil(uiColorClass) ||
      isNil(nsArrayClass)) {
    log(TAG + " missing required classes");
    return;
  }

  const app = msgMain(uiApplicationClass, "sharedApplication");
  if (isNil(app)) {
    log(TAG + " sharedApplication is nil");
    return;
  }
  const keyWindow = msgMain(app, "keyWindow");
  const scene = !isNil(keyWindow) && responds(keyWindow, "windowScene")
    ? msgMain(keyWindow, "windowScene") : 0;
  if (isNil(keyWindow) || isNil(scene)) {
    log(TAG + " no key window/window scene");
    return;
  }

  function makeImage(base64) {
    if (isNil(nsDataClass) || isNil(uiImageClass)) return 0;
    const alloc = msgMain(nsDataClass, "alloc");
    if (isNil(alloc)) return 0;
    const data = msgMain(alloc, "initWithBase64EncodedString:options:",
      r_nsstr(base64), 0);
    if (isNil(data)) return 0;
    const image = msgMain(uiImageClass, "imageWithData:", data);
    return isNil(image) ? 0 : image;
  }

  function makeSnowflakeImage() {
    if (isNil(uiImageClass)) return 0;
    const symbol = msgMain(uiImageClass, "systemImageNamed:", r_nsstr("snowflake"));
    if (isNil(symbol)) return 0;
    if (isNil(uiColorClass) || !responds(symbol, "imageWithTintColor:renderingMode:")) {
      return 0;
    }
    const white = msgMain(uiColorClass, "whiteColor");
    if (isNil(white)) return 0;
    const tinted = msgMain(symbol, "imageWithTintColor:renderingMode:", white, 1);
    return isNil(tinted) ? 0 : tinted;
  }

  const image = useText ? makeImage(SNOW_TEXT_B64)
    : (makeSnowflakeImage() || makeImage(SNOW_FLAKE_B64));
  if (isNil(image)) {
    log(TAG + " image decode failed (style=" + (useText ? "text" : "flake") + ")");
    return;
  }
  const cgImage = msgMain(image, "CGImage");
  if (isNil(cgImage)) {
    log(TAG + " CGImage unavailable");
    return;
  }

  const window = msgMain(msgMain(uiWindowClass, "alloc"),
    "initWithWindowScene:", scene);
  if (isNil(window)) {
    log(TAG + " UIWindow init failed");
    return;
  }
  const bounds = getKVC(keyWindow, "bounds");
  if (!isNil(bounds)) setKVC(window, "frame", bounds);
  const rootVC = msgMain(msgMain(uiViewControllerClass, "alloc"), "init");
  if (isNil(rootVC)) {
    log(TAG + " UIViewController init failed");
    return;
  }
  msgMain(window, "setRootViewController:", rootVC);
  const rootView = msgMain(rootVC, "view");
  if (isNil(rootView)) {
    log(TAG + " root view is nil");
    return;
  }
  const clear = msgMain(uiColorClass, "clearColor");
  if (!isNil(clear)) {
    msgMain(window, "setBackgroundColor:", clear);
    msgMain(rootView, "setBackgroundColor:", clear);
  }
  msgMain(window, "setOpaque:", 0);
  msgMain(window, "setTag:", SNOW_TAG);
  setKVC(window, "windowLevel", integer(999998));
  msgMain(window, "setUserInteractionEnabled:", 0);
  msgMain(window, "setHidden:", 1);
  msgMain(rootView, "setUserInteractionEnabled:", 0);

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
    if (responds(constraint, "setValue:forKey:")) {
      msgMain(constraint, "setValue:forKey:", integer(value), r_nsstr("constant"));
    }
    msgMain(parent, "addConstraint:", constraint);
    return true;
  }

  // Column anchors: hidden-by-content labels in one horizontal stack view.
  // Their center values give CAEmitterLayer emitterPosition points.
  const stack = msgMain(msgMain(uiStackViewClass, "alloc"), "init");
  if (isNil(stack)) {
    log(TAG + " UIStackView init failed");
    return;
  }
  msgMain(stack, "setTranslatesAutoresizingMaskIntoConstraints:", 0);
  setKVC(stack, "axis", integer(0));          // horizontal
  setKVC(stack, "distribution", integer(1));  // fillEqually
  setKVC(stack, "alignment", integer(2));     // center
  setKVC(stack, "spacing", decimal(0));
  msgMain(rootView, "addSubview:", stack);

  const leading = responds(rootView, "leadingAnchor")
    ? msgMain(rootView, "leadingAnchor") : 0;
  const trailing = responds(rootView, "trailingAnchor")
    ? msgMain(rootView, "trailingAnchor") : 0;
  const top = responds(rootView, "topAnchor")
    ? msgMain(rootView, "topAnchor") : 0;
  addAnchorConstraint(rootView, stack, "leadingAnchor", leading, 0);
  addAnchorConstraint(rootView, stack, "trailingAnchor", trailing, 0);
  addAnchorConstraint(rootView, stack, "topAnchor", top, 0);

  const columnViews = [];
  for (let i = 0; i < columns; i++) {
    const label = msgMain(msgMain(uiLabelClass, "alloc"), "init");
    if (isNil(label)) continue;
    msgMain(label, "setText:", r_nsstr(" "));
    msgMain(label, "setTranslatesAutoresizingMaskIntoConstraints:", 0);
    msgMain(stack, "addArrangedSubview:", label);
    columnViews.push(label);
  }
  if (!columnViews.length) {
    log(TAG + " no column anchor views");
    return;
  }
  msgMain(rootView, "layoutIfNeeded");

  const rootLayer = responds(rootView, "layer")
    ? msgMain(rootView, "layer") : 0;
  if (isNil(rootLayer)) {
    log(TAG + " root layer is nil");
    return;
  }

  const layerBounds = getKVC(rootView, "bounds");
  const birthRate = instances / fallDuration;
  const velocity = 900 / fallDuration;
  const spin = (Math.PI * 2) / spinDuration;
  const scale = useText ? 1.1 : 0.65;
  const scaleRange = useText ? 0.22 : 0.18;
  let made = 0;

  for (let i = 0; i < columnViews.length; i++) {
    const center = getKVC(columnViews[i], "center");
    if (isNil(center)) continue;

    const cell = msgMain(emitterCellClass, "emitterCell");
    if (isNil(cell)) continue;
    msgMain(cell, "setContents:", cgImage);
    setKVC(cell, "birthRate", decimal(birthRate));
    setKVC(cell, "lifetime", decimal(fallDuration));
    setKVC(cell, "lifetimeRange", decimal(fallDuration * 0.12));
    setKVC(cell, "velocity", decimal(velocity));
    setKVC(cell, "velocityRange", decimal(12));
    setKVC(cell, "emissionLongitude", decimal(Math.PI / 2));
    setKVC(cell, "emissionRange", decimal(0.04));
    setKVC(cell, "yAcceleration", decimal(0));
    setKVC(cell, "scale", decimal(scale));
    setKVC(cell, "scaleRange", decimal(scaleRange));
    setKVC(cell, "spin", decimal(spin));
    setKVC(cell, "spinRange", decimal(0.5));
    setKVC(cell, "alphaSpeed", decimal(-1.0 / fallDuration));
    setKVC(cell, "contentsScale", decimal(3));

    const cells = msgMain(msgMain(nsArrayClass, "alloc"), "init");
    if (isNil(cells)) continue;
    msgMain(cells, "addObject:", cell);

    const emitter = msgMain(msgMain(emitterLayerClass, "alloc"), "init");
    if (isNil(emitter)) continue;
    if (!isNil(layerBounds)) setKVC(emitter, "frame", layerBounds);
    setKVC(emitter, "emitterPosition", center);
    setKVC(emitter, "emitterShape", r_nsstr("point"));
    setKVC(emitter, "renderMode", r_nsstr("unordered"));
    setKVC(emitter, "birthRate", decimal(1.0));
    msgMain(emitter, "setEmitterCells:", cells);
    msgMain(rootLayer, "addSublayer:", emitter);
    made++;
  }

  if (!made) {
    log(TAG + " no emitter layers created");
    return;
  }

  msgMain(window, "setHidden:", 0);
  log(TAG + " active; style=" + (useText ? "text" : "flake") +
    " columns=" + columns + " instances=" + instances +
    " fall=" + fallDuration + "s spin=" + spinDuration + "s" +
    " emitters=" + made + " timer=none");
})();
