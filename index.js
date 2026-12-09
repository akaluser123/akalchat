const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const admin = require('firebase-admin');
admin.initializeApp();

/* callPush/{id} ban-di hai -> samne wale da token labh ke "call" push bhejo */
exports.sendCallPush = onDocumentCreated('callPush/{id}', async (event) => {
  const snap = event.data;
  if (!snap) return;
  const d = snap.data() || {};
  const db = admin.firestore();
  try {
    if (!d.to || !d.from || Date.now() - (d.ts || 0) > 60000) return;
    const tref = db.collection('pushTokens').doc(String(d.to));
    const t = await tref.get();
    if (!t.exists) return;
    const td = t.data();
    if (Date.now() - (td.lastPush || 0) < 8000) return;      /* spam ton bachaa */
    await tref.update({ lastPush: Date.now() });
    try {
      await admin.messaging().send({
        token: td.token,
        data: {
          type: 'call',
          from: String(d.from),
          name: String(d.name || 'Akal Chat').slice(0, 60),
          kind: d.kind === 'video' ? 'video' : 'voice'
        },
        webpush: { headers: { Urgency: 'high', TTL: '60' } }
      });
    } catch (e) {
      if (e.code === 'messaging/registration-token-not-registered' ||
          e.code === 'messaging/invalid-registration-token') {
        await tref.delete();
      } else {
        console.error('push failed', e);
      }
    }
  } finally {
    await snap.ref.delete().catch(() => {});
  }
});
