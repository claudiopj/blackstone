(function () {
  var cache = {};
  function load(src) {
    if (cache[src]) return cache[src];
    var p = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = function () { res(); };
      s.onerror = function (e) { rej(e); };
      document.head.appendChild(s);
    });
    cache[src] = p;
    return p;
  }
  var p3d = null, pset = null;
  window.BS_LOAD = {
    one: load,
    threeD: function () {
      if (!p3d) p3d = load('vendor/three.bundle.js').then(function () {
        var seq = ['js/museum3d/consolefit.js', 'js/museum3d/model.js', 'js/museum3d/inspect3d.js', 'js/museum3d/museum.js', 'js/museum3d/room.js', 'js/museum3d/models.js', 'js/museum3d/delivery.js', 'js/museum3d/shelfart.js', 'js/museum3d/movies.js', 'js/museum3d/tv.js', 'js/museum3d/reader.js', 'js/museum3d/loop.js', 'js/museum3d/api.js'];
        return seq.reduce(function (p, src) { return p.then(function () { return load(src); }); }, Promise.resolve());
      });
      return p3d;
    },
    settings: function () {
      if (!pset) pset = Promise.all([load('js/settings/setup.js'), (function () {
        var seq = ['js/settings/core.js', 'js/settings/devices.js', 'js/settings/accounts.js', 'js/settings/consoles.js', 'js/settings/pages.js', 'js/settings/engine.js', 'js/settings/updates.js', 'js/settings/previews.js', 'js/settings/shelf.js', 'js/settings/art.js', 'js/settings/artpick.js', 'js/settings/manual.js', 'js/settings/render.js', 'js/settings/ui.js'];
        return seq.reduce(function (p, src) { return p.then(function () { return load(src); }); }, Promise.resolve());
      })()]);
      return pset;
    }
  };
  function noop() { return null; }
  function makeStub(names, loader) {
    var o = {};
    names.forEach(function (n) {
      o[n] = function () {
        var args = arguments;
        return loader().then(function () {
          var real = window[o.__name];
          if (real && real !== o && typeof real[n] === 'function') return real[n].apply(real, args);
          return null;
        }).catch(function () { return null; });
      };
    });
    return o;
  }
  var MUSEUM_API = ['activate','available','back','bottomRow','close','consoleFit','current','fanLift','handState','handX','handY','isFilling','isHolding','isHoldingCase','isWide','jump','leanHand','lights','move','open','opened','panHand','pickAt','pickCol','preloadModel','readerPan','readerZoom','refreshArt','release','resealAll','setConsoleFit','setGuideView','setHoldA','setLibrary','setLighting','setPaused','setRoom','setRoomView','setRow','setShadows','showTv','skipDelivery','skipFill','toConsole','turn','turnPage','tvAvail','tvCard','tvMeta','tvOff','tvPower','tvPowered','tvShow','tvStatic','tvVolume','unwrapCol','unwrapHeld','wake','warm','watchTv','wrapPull','zoomHand'];
  var INSPECT_API = ['available','bump','busy','hitAt','isActive','leave','open','setManual','setPaused','setPose','setState'];
  var SETTINGS_API = ['show','close','key','input','prewarm','bindv','bindb','active','isOpen','repaint','setTheme','setUi'];
  var SETUP_API = ['open','close','key','pad','scroll','openLegacy','dismiss','legacyOpen','downloads'];
  function stub(global, names, loader) {
    var o = makeStub(names, loader);
    o.__name = global;
    o.available = function () { return false; };
    o.isOpen = function () { return false; };
    o.isActive = function () { return false; };
    o.isHoldingCase = function () { return false; };
    o.isWide = function () { return false; };
    o.opened = function () { return 0; };
    o.current = function () { return null; };
    o.tvMeta = function () { return null; };
    o.consoleFit = function () { return false; };
    o.setTheme = function () { return false; };
    o.setUi = function () { return false; };
    o.prewarm = function () {};
    o.tvVolume = function () {};
    o.tvOff = function () {};
    o.showTv = function () {};
    o.skipFill = function () {};
    o.skipDelivery = function () {};
    o.toConsole = function () {};
    o.setManual = function () {};
    o.setPaused = function () {};
    o.setPose = function () {};
    o.setState = function () {};
    o.bump = function () {};
    o.busy = function () { return false; };
    o.hitAt = function () { return false; };
    o.leave = function (t, d) { if (d) d(true); };
    o.kit = null;
    window[global] = o;
    return o;
  }
  stub('Museum', MUSEUM_API, window.BS_LOAD.threeD);
  stub('Inspect3D', INSPECT_API, window.BS_LOAD.threeD);
  stub('Settings', SETTINGS_API, window.BS_LOAD.settings);
  stub('Setup', SETUP_API, window.BS_LOAD.settings);
  window.BS_LOAD.find = function () { return load('js/features/find.js'); };
  window.BS_LOAD.tour = function () { return load('js/features/tour.js'); };
  window.BS_LOAD.whatsnew = function () { return load('js/features/whatsnew.js'); };
})();
