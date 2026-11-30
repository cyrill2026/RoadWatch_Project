/* RoadWatch v26 — same-origin application shell only.
 * Never cache cross-origin requests, FastAPI API data, authentication
 * responses, OSM road tiles, or private detection records.
 */
const CACHE='rw-v31-mobile-app-premium-2026-11-26';
const SHELL=["./","./index.html","./mobile-app.html","./components/mobile-app.html","./css/roadwatch-app-download.css","./js/roadwatch-app-experience.js","./assets/mobile-ui/roadwatch-apk-qr.png","./assets/branding/emblem-1024.webp","./assets/branding/emblem-128.webp","./assets/branding/emblem-256.webp","./assets/branding/emblem-512.webp","./assets/branding/emblem-original.png","./assets/branding/icon-16.png","./assets/branding/icon-180.png","./assets/branding/icon-192.png","./assets/branding/icon-256.png","./assets/branding/icon-32.png","./assets/branding/icon-48.png","./assets/branding/icon-512.png","./assets/branding/icon-64.png","./assets/branding/icon-96.png","./assets/branding/lockup-1385.webp","./assets/branding/lockup-1662.webp","./assets/branding/lockup-480.webp","./assets/branding/lockup-900.webp","./assets/branding/lockup-original.png","./assets/branding/mark-1024.webp","./assets/branding/mark-128.webp","./assets/branding/mark-256.webp","./assets/branding/mark-512.webp","./assets/branding/mark-original.png","./assets/icons/22.png","./assets/icons/roadwatch-logo.png","./assets/icons/roadwatch-logo1.png","./assets/icons/roadwatch-logo2.png","./assets/mobile-ui/roadwatch-drive.jpg","./assets/mobile-ui/roadwatch-insights.jpg","./assets/mobile-ui/roadwatch-map.jpg","./assets/mobile-ui/roadwatch-saved.jpg","./assets/roadwatch-mobile-capture.js","./assets/roadwatch-scene-3d.js","./assets/roadwatch-scene.svg","./assets/roadwatch-vehicle-models.js","./components/activity.html","./components/analytics.html","./components/detection-map.html","./components/detection-records.html","./components/home.html","./components/navbar.html","./components/overview.html","./components/web-yolo.html","./components/reports.html","./components/settings.html","./components/sidebar.html","./components/statistics.html","./components/subscriptions.html","./components/sync-center.html","./css/activity.css","./css/animations.css","./css/auth.css","./css/cards.css","./css/charts.css","./css/experience-2026.css","./css/layout.css","./css/main.css","./css/map.css","./css/navbar.css","./css/overview.css","./css/polish-2026.css","./css/responsive.css","./css/roadwatch-aurora.css","./css/roadwatch-cinematic.css","./css/roadwatch-final.css","./css/roadwatch-map-interactions-v23.css","./css/roadwatch-motion-upgrade.css","./css/roadwatch-precision-motion.css","./css/roadwatch-refined-v14.css","./css/roadwatch-scroll-motion.css","./css/roadwatch-showcase.css","./css/roadwatch-signature.css","./css/roadwatch-v10.css","./css/roadwatch-v17-marketing.css","./css/roadwatch-v17-premium.css","./css/roadwatch-v18-orbit.css","./css/roadwatch-v19-precision.css","./css/roadwatch-v20-cinematic.css","./css/roadwatch-v21-system.css","./css/roadwatch-v24-stability.css","./css/roadwatch-v25-offline.css","./css/roadwatch-v26-stability.css","./css/roadwatch-v26-cinematic-scroll.css","./css/roadwatch-web-yolo-v27.css","./css/roadwatch-gsap-starter-v26.css","./css/roadwatch-v26-motion-phase2.css","./css/roadwatch-v8.css","./css/roadwatch-v9.css","./css/settings.css","./css/sidebar.css","./css/tables.css","./css/topnav.css","./css/variables.css","./css/vehicle-3d-polish.css","./css/vision-final.css","./css/roadwatch-v28-finale.css","./css/roadwatch-v29-motion.css","./js/roadwatch-v28-finale.js","./js/roadwatch-v29-motion.js","./home-experience/roadwatch-v28-home.css","./home-experience/roadwatch-v28-home.js","./favicon.ico","./home-experience/index.html","./home-experience/vision-home.css","./home-experience/vision-home.js","./js/activity.js","./js/analytics.js","./js/api.js","./js/app.js","./js/auth.js","./js/dashboard.js","./js/detections.js","./js/experience-2026.js","./js/map.js","./js/polish-2026.js","./js/roadwatch-cinematic.js","./js/roadwatch-cluster-fallback.js","./js/roadwatch-final-home.js","./js/roadwatch-final.js","./js/roadwatch-guest.js","./js/roadwatch-motion-upgrade.js","./js/roadwatch-precision-motion.js","./js/roadwatch-scroll-motion.js","./js/roadwatch-showcase.js","./js/roadwatch-signature.js","./js/roadwatch-ux.js","./js/roadwatch-v10-workspaces.js","./js/roadwatch-v15-interactions.js","./js/roadwatch-v16-vision.js","./js/roadwatch-v17-premium.js","./js/roadwatch-v18-motion.js","./js/roadwatch-v18-webgl.js","./js/roadwatch-v19-presentation.js","./js/roadwatch-v20-cinematic.js","./js/roadwatch-v21-design.js","./js/roadwatch-v21-map.js","./js/roadwatch-v21-reports.js","./js/roadwatch-v21-sync.js","./js/roadwatch-v21-twin.js","./js/roadwatch-v25-offline.js","./js/roadwatch-v26-stability.js","./js/roadwatch-gsap-starter-v26.js","./js/roadwatch-v26-motion-phase2.js","./js/roadwatch-v26-scroll-restore.js","./js/roadwatch-web-yolo-v27.js","./js/roadwatch-v8.js","./js/roadwatch-v9-showcase.js","./js/roadwatch-v9.js","./js/settings.js","./js/statistics.js","./js/vision-final.js","./preview-3d-road-lab.html","./preview-mobile-demo.html","./site.webmanifest","./vendor/gsap/gsap.min.js","./vendor/chartjs/chart.umd.min.js","./vendor/leaflet/images/marker-icon-2x.png","./vendor/leaflet/images/marker-icon.png","./vendor/leaflet/images/marker-shadow.png","./vendor/leaflet/leaflet.css","./vendor/leaflet/leaflet.js"];
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  // Individual failures must not prevent installation; core files are checked.
  await Promise.allSettled(SHELL.map(path=>cache.add(new Request(path,{cache:'reload'}))));
  const key=await cache.match('./index.html');if(!key)throw new Error('RoadWatch index missing from offline cache');
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith('rw-v')&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return; // Never intercept FastAPI (different port) or external tiles.
 if(/\/auth\b|\/api\b|\/detections\b/i.test(url.pathname))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  const stored=await cache.match(request,{ignoreSearch:true});
  // Route definitions, HTML components and UI scripts must refresh when online.
  // Preserve cached copies as the fallback when local HTTP is unavailable.
  const critical = request.mode==='navigate' || /\/(?:components\/[^/]+\.html|home-experience\/(?:index\.html|roadwatch-v28-home\.(?:css|js))|js\/(?:app|auth|roadwatch-v9|roadwatch-web-yolo-v27|roadwatch-guest|roadwatch-v28-finale|roadwatch-v29-motion|roadwatch-app-experience)\.js|css\/(?:auth|roadwatch-v9|roadwatch-aurora|roadwatch-web-yolo-v27|roadwatch-v28-finale|roadwatch-v29-motion|roadwatch-app-download)\.css)$/.test(url.pathname);
  if(!critical && stored)return stored;
  try{
    const response=await fetch(request);
    if(response.ok && (critical || /\/vendor\/gsap\/gsap\.min\.js$/.test(url.pathname))){
      cache.put(request,response.clone()).catch(()=>{});
    }
    return response;
  }catch(e){
   if(stored)return stored;
   if(request.mode==='navigate')return await cache.match('./index.html') || Response.error();
   return Response.error();
  }
 })());
});
