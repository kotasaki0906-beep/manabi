/* まなびひろば オフライン用（通信できるときは最新を取り、できないときは保存した版を使う） */
var CACHE='manabi-v1';
var FILES=['./','./まなびひろば.html','./manifest.json','./icon-192.png','./icon-512.png'];
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(FILES.map(function(f){return c.add(new Request(f,{cache:'reload'})).catch(function(){});}));
  }).then(function(){return self.skipWaiting();}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});
function fromCache(req){
  return caches.match(req,{ignoreSearch:true}).then(function(r){
    if(r)return r;
    if(req.mode==='navigate')return caches.match('./まなびひろば.html').then(function(h){return h||caches.match('./');});
    return undefined;
  });
}
self.addEventListener('fetch',function(e){
  var req=e.request;
  if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return;
  e.respondWith(new Promise(function(resolve){
    var done=false;
    var timer=setTimeout(function(){fromCache(req).then(function(r){if(r&&!done){done=true;resolve(r);}});},4000);
    fetch(req).then(function(res){
      if(res&&res.ok){var cp=res.clone();caches.open(CACHE).then(function(c){c.put(req,cp);});}
      clearTimeout(timer);if(!done){done=true;resolve(res);}
    }).catch(function(){
      clearTimeout(timer);
      fromCache(req).then(function(r){if(!done){done=true;resolve(r||new Response('オフラインです',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}}));}});
    });
  }));
});
