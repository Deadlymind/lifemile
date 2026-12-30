const cacheName = 'lifemile-5'
const assets = [
  './','./index.html','./start.webp','./start-small.webp','./404.html','./app.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png','./style.css','./icon.svg','./fonts/atkinson.woff2',
  ...['en','words','page','art','book','gps','main','map','planner','tiles','walk'].map(name => './src/'+name+'.js')
]
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(assets)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('lifemile-') && key !== cacheName) await caches.delete(key)
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  if (url.origin !== location.origin || event.request.method !== 'GET') return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    return await cache.match(event.request,{ignoreSearch:true}) ?? fetch(event.request)
  })())
})
