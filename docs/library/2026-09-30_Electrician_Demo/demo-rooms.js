// Hide old ended test rooms from "past rooms" (backup first). --apply to write, --restore to undo.
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'beza-nexus' });
const db = admin.firestore();
const RUN = 'demo-switch-rooms-2026-09-30';
const MODE = process.argv.includes('--apply') ? 'apply' : process.argv.includes('--restore') ? 'restore' : 'dry';
(async () => {
  const bref = db.doc(`_backups/${RUN}`);
  if (MODE === 'restore') {
    const saved = await bref.collection('docs').get();
    const b = db.batch(); saved.docs.forEach(d => b.set(db.doc(d.get('path')), d.get('data'))); await b.commit();
    console.log('restored', saved.size); return;
  }
  const rooms = (await db.collection('rooms').where('status', '==', 'ended').get()).docs.filter(d => d.get('hidden') !== true);
  console.log(MODE, 'ended rooms to hide:', rooms.length, '|', rooms.slice(0, 6).map(d => d.get('title')).join(', '));
  if (MODE !== 'apply') return;
  if ((await bref.get()).exists) throw new Error('already applied');
  const b1 = db.batch(); rooms.forEach(d => b1.set(bref.collection('docs').doc(d.ref.path.replace(/\//g, '__')), { path: d.ref.path, data: d.data() })); await b1.commit();
  await bref.set({ count: rooms.length, createdAt: admin.firestore.FieldValue.serverTimestamp() });
  const b2 = db.batch(); rooms.forEach(d => b2.update(d.ref, { hidden: true })); await b2.commit();
  console.log('hidden', rooms.length);
})().then(() => process.exit(0)).catch(e => { console.error(e.message); process.exit(1); });
