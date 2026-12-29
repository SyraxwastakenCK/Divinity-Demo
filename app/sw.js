/* The game as an app: every file is kept on the device, so that it opens without the internet. The list of files with their fingerprints is files.json (tools/app.py).
   A new edition fetches only what has changed. Saved worlds lie elsewhere (IndexedDB) and are never touched here. */
const C='divinity-files';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||/files\.json$/.test(u.pathname)||/^\?[0-9a-z]{12}$/.test(u.search)/* a new edition being fetched */)return;
  e.respondWith((async()=>{const c=await caches.open(C),k=u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname,own=await c.match(k);if(!own)return fetch(e.request);
    /* sound and pictures may be asked for in parts */const r=/^bytes=(\d+)-(\d*)$/.exec(e.request.headers.get('range')||'');if(!r)return own;const b=await own.arrayBuffer(),a=+r[1],z=r[2]?Math.min(+r[2],b.byteLength-1):b.byteLength-1;
    return new Response(b.slice(a,z+1),{status:206,headers:{'content-type':own.headers.get('content-type')||'application/octet-stream','content-range':'bytes '+a+'-'+z+'/'+b.byteLength,'content-length':String(z+1-a)}})})())});
