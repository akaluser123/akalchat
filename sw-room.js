/* sw.js di pehli line ch eh paao:  importScripts('sw-room.js');  */
self.addEventListener('notificationclick',function(e){
  e.notification.close();
  var exit=e.action==='exit';
  e.waitUntil((async function(){
    var cl=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    if(exit){cl.forEach(function(c){c.postMessage({t:'akexit'})});return}
    if(cl.length)return cl[0].focus();
    return self.clients.openWindow('./');
  })());
});
