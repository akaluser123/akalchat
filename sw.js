self.addEventListener('install',function(){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',function(){});
self.addEventListener('notificationclick',function(e){
  var d=e.notification.data||{},act=e.action;
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(list){
    var msg=act==='answer'?{akcall:'answer'}:act==='decline'?{akcall:'decline'}:null;
    if(act==='decline'&&list.length){list.forEach(function(c){c.postMessage(msg)});return}
    if(list.length){var c=list[0];if(msg)c.postMessage(msg);return c.focus()}
    return self.clients.openWindow(d.url||'./');
  }));
});
