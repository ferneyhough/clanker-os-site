const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync(__dirname + "/persistence.js", "utf8");

function makeContext(seed, store) {
  const docListeners = {};
  const winListeners = {};
  const document = {
    visibilityState: "visible",
    addEventListener(name, fn) { docListeners[name] = fn; },
    getElementById() { return null; },
    querySelector() { return null; }
  };
  const window = {
    localStorage: {
      getItem(key) { return store.has(key) ? store.get(key) : null; },
      setItem(key, value) { store.set(key, value); },
      removeItem(key) { store.delete(key); }
    },
    addEventListener(name, fn) { winListeners[name] = fn; }
  };
  const context = {
    window, document, STATE: seed,
    setTimeout(fn) { fn(); return 1; },
    clearTimeout() {},
    WeakMap, Proxy, Reflect, JSON, Object, Array
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  return context;
}

test("persists top-level and nested state mutations", () => {
  const store = new Map();
  const ctx = makeContext({ profile: "Jef", points: 1, activity: [], toggles: {} }, store);
  ctx.STATE.points = 5;
  ctx.STATE.activity.push({ t: "visited TV guide" });
  ctx.STATE.toggles.captions = true;

  const saved = JSON.parse(store.get("mom-gord-demo-v2-state"));
  assert.equal(saved.points, 5);
  assert.equal(saved.activity[0].t, "visited TV guide");
  assert.equal(saved.toggles.captions, true);
});

test("restores only keys already defined by the application", () => {
  const store = new Map([["mom-gord-demo-v2-state", JSON.stringify({
    profile: "Mom", points: 42, unknownInjectedKey: true
  })]]);
  const ctx = makeContext({ profile: "Jef", points: 1, activity: [] }, store);
  assert.equal(ctx.STATE.profile, "Mom");
  assert.equal(ctx.STATE.points, 42);
  assert.equal(Object.prototype.hasOwnProperty.call(ctx.STATE, "unknownInjectedKey"), false);
});

test("ignores oversized saved payloads without crashing", () => {
  const store = new Map([["mom-gord-demo-v2-state", "x".repeat(1800001)]]);
  const ctx = makeContext({ profile: "Jef", points: 1 }, store);
  assert.equal(ctx.STATE.profile, "Jef");
  assert.equal(ctx.window.ClankerDemoPersistence.available(), true);
});
