const CACHE = 'dibuja-final-v1';
const ASSETS = ['./','index.html','style.css','app.js','manifest.json'];
self.addEventListener('install', e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))); self.skipWaiting(); });
self.addEventListener('fetch', e=>{ e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request))); });

files = {"index.html": index, "style.css": style, "app.js": appjs, "manifest.json": manifest, "sw.js": sw}

forfname, content in files.items() 
    withopen(os.path.join(base, fname), "w", encoding="utf-8") as f;
        f.write(content) 

zip_path = "/mnt/data/dibuja_app_final.zip"
withzipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as z;
         forfname in files.keys()
        z.write(os.path.join(base, fname), arcname=fname)
zip_pathtype 