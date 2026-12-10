self.addEventListener('install',function(){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',function(){});

/* helpers */
function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}
function appVisible(){
  return self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(list){
    return list.some(function(c){return c.visibilityState==='visible'});
  });
}

/* CALL: ring jehi notification. Har 5 sec wapas dikhdi hai (awaaz + vibration), 25 sec tak,
   jad tak notification band na ho jaave (Answer / Decline / tap). */
function ringCall(d){
  var title='📞 '+(d.name||'Akal Chat');
  var opts={
    body:(d.kind==='video'?'📹 Video':'📞 Voice')+' call · tap to answer',
    tag:'akcall',renotify:true,requireInteraction:true,silent:false,
    vibrate:[800,300,800,300,800,300,800],
    icon:'icon-192.png',badge:'icon-192.png',
    data:{url:'./',call:1},
    actions:[{action:'answer',title:'✅ Answer'},{action:'decline',title:'❌ Decline'}]
  };
  var n=0;
  function again(){
    return wait(5000).then(function(){
      return self.registration.getNotifications({tag:'akcall'});
    }).then(function(l){
      if(!l.length||n>=5)return;
      n++;
      return self.registration.showNotification(title,opts).then(again);
    });
  }
  return self.registration.showNotification(title,opts).then(again);
}

/* PUSH: Firebase ton aayi (app band / screen lock hove tan vi)
   type: call | msg | story | callend */
self.addEventListener('push',function(e){
  var j={};
  try{j=e.data?e.data.json():{}}catch(x){j={}}
  var d=j.data||j||{};
  var t=d.type;
  if(t!=='call'&&t!=='msg'&&t!=='story'&&t!=='callend')return;

  e.waitUntil(appVisible().then(function(vis){
    /* caller ne call kat ditti: ring band */
    if(t==='callend'){
      return self.registration.getNotifications({tag:'akcall'}).then(function(l){l.forEach(function(n){n.close()})});
    }
    /* app khulli te saamne hai: app khud awaaz/ring karegi */
    if(vis)return;

    var nm=d.name||'Akal Chat';
    if(t==='call')return ringCall(d);

    if(t==='msg'){
      return self.registration.showNotification('💬 '+nm,{
        body:String(d.text||'Nawan message').slice(0,140),
        tag:'akmsg-'+(d.from||nm),renotify:true,silent:false,
        vibrate:[250,120,250],icon:'icon-192.png',badge:'icon-192.png',
        data:{url:'./',from:d.from||''}
      });
    }
    if(t==='story'){
      return self.registration.showNotification('📸 '+nm,{
        body:String(d.text||'ne nawi story/post paayi'),
        tag:'akstory-'+(d.from||nm),renotify:true,silent:false,
        vibrate:[200,100,200],icon:'icon-192.png',badge:'icon-192.png',
        data:{url:'./',from:d.from||''}
      });
    }
  }));
});

self.addEventListener('notificationclick',function(e){
  var d=e.notification.data||{},act=e.action;
  e.notification.close();
  /* call di baaki ring band */
  e.waitUntil(self.registration.getNotifications({tag:'akcall'}).then(function(l){
    if(d.call||act)l.forEach(function(n){n.close()});
  }).then(function(){
    return self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(list){
      var msg=act==='answer'?{akcall:'answer'}:act==='decline'?{akcall:'decline'}:null;
      if(act==='decline'){list.forEach(function(c){c.postMessage(msg)});return}
      if(list.length){var c=list[0];if(msg)c.postMessage(msg);return c.focus()}
      return self.clients.openWindow(d.url||'./');
    });
  }));
});
