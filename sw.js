self.addEventListener('install',function(){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',function(){});

/* PUSH: Firebase ton call aayi (app band / background hove tan vi) */
self.addEventListener('push',function(e){
  var j={};
  try{j=e.data?e.data.json():{}}catch(x){j={}}
  var d=j.data||j||{};
  if(d.type!=='call')return;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(list){
    /* app khulli te saamne hai: app khud ring karegi, notification nahi chahidi */
    if(list.some(function(c){return c.visibilityState==='visible'}))return;
    var nm=d.name||'Akal Chat';
    return self.registration.showNotification('📞 '+nm,{
      body:(d.kind==='video'?'📹 Video':'📞 Voice')+' call · tap to answer',
      tag:'akcall',renotify:true,requireInteraction:true,silent:false,
      vibrate:[400,200,400,200,400],icon:'icon-192.png',badge:'icon-192.png',
      data:{url:'./',call:1},
      actions:[{action:'answer',title:'✅ Answer'},{action:'decline',title:'❌ Decline'}]
    });
  }));
});

self.addEventListener('notificationclick',function(e){
  var d=e.notification.data||{},act=e.action;
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(list){
    var msg=act==='answer'?{akcall:'answer'}:act==='decline'?{akcall:'decline'}:null;
    if(act==='decline'){list.forEach(function(c){c.postMessage(msg)});return}
    if(list.length){var c=list[0];if(msg)c.postMessage(msg);return c.focus()}
    return self.clients.openWindow(d.url||'./');
  }));
});
