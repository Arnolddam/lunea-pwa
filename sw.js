const key='lunea-apple-a6-'+self.registration.scope
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','index.html','app.js','motion.js','communes.js','commune.js','astro.js','calendar.js','sky.js','usno.js','catalog.js',...Array.from({length:31},(_,i)=>'lune'+(i+1)+'.png'),'style.css','lac.webp','scenery.js',...Array.from({length:12},(_,i)=>'site'+i+'.webp'),'radar.js','vietnam.js','i192.png','i512.png','app.webmanifest'])))
self.onfetch=e=>{if(e.request.method==='GET')e.respondWith(caches.open(key).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))}
self.onactivate=e=>e.waitUntil(Promise.all(['a1','a2','a3','a4','a5'].map(v=>caches.delete('lunea-apple-'+v+'-'+self.registration.scope))))
