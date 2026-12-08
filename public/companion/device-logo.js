/* Her logo file, kept on her device only (Build 140, Claude). The founder's rule: her own things stay on her device.
   The file is never put in her plan, never sent to the server and never read by anything but this page. Her plan
   holds only what she decided about her logo (the engine's guide.brand.logo).

   window.MMDeviceLogo
     accept            'image/png,image/jpeg,image/webp', for the file input
     save(file)        keeps the picture, made no larger than 512 px on its long side. Resolves to
                       { ok: true, url } or { ok: false, reason, message }. reason: 'type' | 'size' | 'read' | 'storage'
     read()            resolves to a URL for an <img>, or '' when there is none
     remove()          forgets it. Resolves to true

   The sample practice and her own plan each keep their own logo, as they keep their own plan.
   Nothing here saves her plan: after a successful save the screen records her decision with
   G.choose(plan, K, 'dec:logo', 'other', day). */
(function (root) {
  'use strict';
  var DB = 'mm-device-files', STORE = 'files';
  var TYPES = ['image/png', 'image/jpeg', 'image/webp'], MAX_BYTES = 8 * 1024 * 1024, SIDE = 512;
  var MESSAGES = {
    type: 'Choose a PNG, JPG or WebP picture.',
    size: 'That file is over 8 MB. Choose a smaller picture.',
    read: 'That picture could not be opened. Try another file.',
    storage: 'This browser could not keep the logo on this device.'
  };
  var lastUrl = '';
  function key() { return 'logo:' + (/[?&]sample=/.test(root.location.search) ? 'sample' : 'plan'); }
  function fail(reason) { return { ok: false, reason: reason, message: MESSAGES[reason] }; }

  function store(mode, run) {
    return new Promise(function (resolve, reject) {
      var request;
      try { request = root.indexedDB.open(DB, 1); } catch (e) { reject(e); return; }
      request.onupgradeneeded = function () { request.result.createObjectStore(STORE); };
      request.onerror = function () { reject(request.error); };
      request.onsuccess = function () {
        var db = request.result, tx, result;
        try { tx = db.transaction(STORE, mode); result = run(tx.objectStore(STORE)); } catch (e) { db.close(); reject(e); return; }
        tx.oncomplete = function () { db.close(); resolve(result ? result.result : undefined); };
        tx.onerror = tx.onabort = function () { db.close(); reject(tx.error); };
      };
    });
  }

  /* The picture, decoded by the browser. A file that is not a picture fails here, whatever it calls itself. */
  function decode(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); if (img.naturalWidth && img.naturalHeight) resolve(img); else reject(new Error('empty')); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('decode')); };
      img.src = url;
    });
  }
  /* Drawn again at most 512 px wide or tall. This keeps it small, and leaves the camera's own details behind. */
  function shrink(img) {
    var scale = Math.min(1, SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    var canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) { if (blob) resolve(blob); else reject(new Error('encode')); }, 'image/png');
    });
  }
  function bytesOf(blob) {
    if (blob.arrayBuffer) return blob.arrayBuffer();
    return new Promise(function (resolve, reject) { var r = new FileReader(); r.onload = function () { resolve(r.result); }; r.onerror = function () { reject(r.error); }; r.readAsArrayBuffer(blob); });
  }
  function urlFor(record) {
    if (lastUrl) URL.revokeObjectURL(lastUrl);
    lastUrl = record && record.bytes ? URL.createObjectURL(new Blob([record.bytes], { type: 'image/png' })) : '';
    return lastUrl;
  }

  function save(file) {
    if (!file || TYPES.indexOf(file.type) < 0) return Promise.resolve(fail('type'));
    if (file.size > MAX_BYTES) return Promise.resolve(fail('size'));
    return decode(file).then(shrink).then(bytesOf).then(function (bytes) {
      var record = { bytes: bytes };
      return store('readwrite', function (files) { files.put(record, key()); }).then(function () { return { ok: true, url: urlFor(record) }; }, function () { return fail('storage'); });
    }, function () { return fail('read'); });
  }
  function read() {
    return store('readonly', function (files) { return files.get(key()); }).then(urlFor, function () { return urlFor(null); });
  }
  function remove() {
    return store('readwrite', function (files) { files.delete(key()); }).then(function () { urlFor(null); return true; }, function () { urlFor(null); return true; });
  }

  root.MMDeviceLogo = { accept: TYPES.join(','), save: save, read: read, remove: remove };
})(window);
