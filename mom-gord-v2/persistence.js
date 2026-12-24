/* Mom & Gord V2 — browser-local prototype persistence.
 * Load after the mock-up's STATE object has been fully initialized and before go("home").
 * This preserves demo state in this browser only; it is not account sync or backend storage.
 */
(function installDemoPersistence(){
  var STORAGE_KEY = "mom-gord-demo-v2-state";
  var MAX_STATE_BYTES = 1800000;
  var persistTimer = null;
  var persistenceAvailable = true;

  try {
    var raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw && raw.length <= MAX_STATE_BYTES) {
      var restored = JSON.parse(raw);
      if (restored && typeof restored === "object" && !Array.isArray(restored)) {
        Object.keys(restored).forEach(function(key){
          if (key !== "__proto__" && key !== "prototype" && key !== "constructor" &&
              Object.prototype.hasOwnProperty.call(STATE, key)) {
            STATE[key] = restored[key];
          }
        });
      }
    }
  } catch (err) {
    persistenceAvailable = false;
  }

  function persistNow(){
    if (!persistenceAvailable) return false;
    try {
      var snapshot = JSON.stringify(STATE);
      if (snapshot.length > MAX_STATE_BYTES) {
        persistenceAvailable = false;
        return false;
      }
      window.localStorage.setItem(STORAGE_KEY, snapshot);
      var status = document.getElementById("demoSaveStatus");
      if (status) status.textContent = "Saved on this browser";
      return true;
    } catch (err) {
      persistenceAvailable = false;
      var status = document.getElementById("demoSaveStatus");
      if (status) status.textContent = "Browser storage unavailable";
      return false;
    }
  }

  function schedulePersist(){
    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = setTimeout(persistNow, 180);
  }

  var proxyCache = new WeakMap();
  function observe(value){
    if (!value || typeof value !== "object") return value;
    if (proxyCache.has(value)) return proxyCache.get(value);
    var proxy = new Proxy(value, {
      get: function(target, key, receiver){
        return observe(Reflect.get(target, key, receiver));
      },
      set: function(target, key, next, receiver){
        var result = Reflect.set(target, key, next, receiver);
        schedulePersist();
        return result;
      },
      deleteProperty: function(target, key){
        var result = Reflect.deleteProperty(target, key);
        schedulePersist();
        return result;
      }
    });
    proxyCache.set(value, proxy);
    return proxy;
  }

  STATE = observe(STATE);
  window.addEventListener("pagehide", persistNow);
  document.addEventListener("visibilitychange", function(){
    if (document.visibilityState === "hidden") persistNow();
  });
  window.ClankerDemoPersistence = {
    save: persistNow,
    available: function(){ return persistenceAvailable; },
    clear: function(){
      try { window.localStorage.removeItem(STORAGE_KEY); return true; }
      catch (err) { return false; }
    }
  };
  document.addEventListener("DOMContentLoaded", function(){
    var foot = document.querySelector(".foot");
    if (foot && !document.getElementById("demoSaveStatus")) {
      var status = document.createElement("span");
      status.id = "demoSaveStatus";
      status.style.cssText = "display:block;margin-top:5px;color:var(--muted);font-size:12px";
      status.textContent = persistenceAvailable
        ? "Demo progress saves on this browser only — external services are not connected by this save."
        : "Browser storage unavailable — progress may reset on refresh.";
      foot.appendChild(status);
    }
  });
  schedulePersist();
})();
