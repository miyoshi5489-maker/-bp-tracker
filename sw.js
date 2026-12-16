// ネット優先（新しい版をすぐ反映）＋オフライン時はキャッシュ
const CACHE='yohei-training-v1563';
const CORE=['./','./index.html','./app.js','./runstats.js','./tstatus.js','./rundetail.js','./runner.js','./body.js','./cond.js','./plan.js','./exercises.js','./theme.js','./actual.js','./voice.js','./study.js','./auth.js','./rounds.js','./holemaps.js','./hazards.js','./golfguide.js','./yardage.js','./gps.js','./d300.js','./resume.js','./clubs.js','./swing.js','./swingcard.js','./gmapdata.js','./gmap.js','./golfcourses.json','./golfhome.js','./app.css','./manifest.json','./icon-192.png','./apple-touch-icon.png','./favicon.svg','./favicon-32.png'];
// 12/14 評価：addAll は1つでも取れないと全部あきらめるので、1つずつ入れる。
//            古いキャッシュは、新しい方に大事なファイルがそろってから消す（版を上げた直後に圏外になっても真っ白にならない）
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(CORE.map(u=>c.add(u).catch(()=>{})))).catch(()=>{}));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.open(CACHE)
  .then(c=>Promise.all(['./index.html','./app.js','./yardage.js','./rounds.js','./holemaps.js'].map(u=>c.match(u))))
  .then(r=>r.every(Boolean)?caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))):null).catch(()=>{}));self.clients.claim();});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.hostname.endsWith('supabase.co'))return; // 記録データは常にネットから
  const isImg=(url.origin===location.origin&&url.pathname.includes('/img/'))||(url.hostname==='i.gimg.jp'&&req.destination==='image'); // 12/14：ホール図（GDO）も<img>で見た分は圏外で出す。hazards.js の cors の fetch はネットへ（opaque を返すと失敗するため）
  if(url.origin!==location.origin&&req.destination==='image'&&!isImg)return; // ほかの外の画像はそのまま
  if(isImg){ // 写真はキャッシュ優先
    e.respondWith(caches.match(req).then(r=>r||fetch(req).then(res=>{if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open(CACHE).then(c=>c.put(req,cp));}return res;})));
    return;
  }
  e.respondWith(fetch(req).then(res=>{if(res.ok&&(url.origin===location.origin||url.hostname.includes('tailwindcss')||url.hostname.includes('gstatic')||url.hostname.includes('googleapis'))){const cp=res.clone();caches.open(CACHE).then(c=>c.put(req,cp));}return res;}).catch(()=>caches.match(req)));
});
