// Electrician demo content switch for beza-nexus (CurrentHire).
//   node demo-switch.js            -> dry run (prints what would change)
//   node demo-switch.js --apply    -> backup + hide old content + add demo content
//   node demo-switch.js --restore  -> put every backed-up document back and remove demo content
// Nothing is deleted without a backup: originals go to Firestore `_backups/<RUN_ID>` (server-only)
// and to a local JSON file next to this script.
const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');
admin.initializeApp({ projectId: 'beza-nexus' });
const db = admin.firestore();
const { FieldValue, Timestamp } = admin.firestore;

const RUN_ID = 'demo-switch-2026-09-30';
const MODE = process.argv.includes('--apply') ? 'apply' : process.argv.includes('--restore') ? 'restore' : 'dry';
const OWNER_EMAIL = 'zabdieljr2@gmail.com';
const cover = (text) => `https://placehold.co/1200x675/0b1220/facc15/png?text=${encodeURIComponent(text)}&font=montserrat`;

// Firestore values -> JSON-safe for the local file
const plain = (v) => JSON.parse(JSON.stringify(v, (k, x) => (x && typeof x.toDate === 'function' ? { __ts: x.toDate().toISOString() } : x)));

async function main() {
  const backupRef = db.doc(`_backups/${RUN_ID}`);

  if (MODE === 'restore') {
    const snap = await backupRef.get();
    if (!snap.exists) throw new Error('No backup found');
    const { demoPaths } = snap.data();
    const saved = await backupRef.collection('docs').get();
    const ops = [
      ...saved.docs.map(d => (b) => b.set(db.doc(d.get('path')), d.get('data'))), // full original
      ...(demoPaths || []).map(p => (b) => b.delete(db.doc(p))),
    ];
    for (let i = 0; i < ops.length; i += 400) { const b = db.batch(); ops.slice(i, i + 400).forEach(f => f(b)); await b.commit(); }
    console.log(`Restored ${saved.size} documents, removed ${(demoPaths || []).length} demo documents.`);
    return;
  }

  if ((await backupRef.get()).exists && MODE === 'apply') throw new Error('Already applied (backup exists). Use --restore first.');

  const changes = []; // { path, update }  (update applied with set merge)
  const deletes = []; // paths
  const backup = {};  // path -> original data

  const hideAll = async (col, update, filter = () => true) => {
    const s = await db.collection(col).get();
    s.docs.filter(filter).forEach(d => { backup[d.ref.path] = d.data(); changes.push({ path: d.ref.path, update: typeof update === 'function' ? update(d) : update }); });
    return s.docs.filter(filter).length;
  };

  const counts = {
    courses: await hideAll('courses', { isPublished: false }, d => d.get('isPublished') === true),
    library_documents: await hideAll('library_documents', { hidden: true }),
    products: await hideAll('products', { status: 'draft', featured: false }),
    categories: await hideAll('categories', { status: 'disabled' }),
    topics: await hideAll('topics', { status: 'Draft' }, d => d.get('status') === 'Published'),
    posts: await hideAll('posts', { hidden: true }),
  };

  // Shop page wording (site_config/global): neutral, trade-friendly
  const site = await db.doc('site_config/global').get();
  if (site.exists) {
    backup[site.ref.path] = site.data();
    const g = site.data();
    const home = g.homepage || {};
    changes.push({ path: site.ref.path, update: {
      homepage: {
        ...home,
        hero: { ...(home.hero || {}), title: 'Gear Up for Every Job.', subtitle: 'Tools, safety gear and training picked by working electricians.' },
        features: { ...(home.features || {}), title: 'Built for the trade.', subtitle: 'Every item is chosen by professionals, tested on real job sites, and backed by our team.' },
        newsletter: { ...(home.newsletter || {}), subtitle: 'Get code updates, safety tips and new gear in your inbox.' },
        ctaBanner: { ...(home.ctaBanner || {}), title: 'Ready to Level Up Your Career?', subtitle: 'Join electricians and contractors growing their skills with CurrentHire.' },
      },
      footer: { ...(g.footer || {}), copyright: '© {year} CurrentHire. All Rights Reserved.',
        columns: (g.footer?.columns || []).map(col => ({ ...col, links: (col.links || []).filter(l => !String(l.href || '').startsWith('tel:')) })) },
    }});
  }

  // Plan display name (id and prices unchanged)
  const plan = await db.doc('subscriptionPlans/bloom').get();
  if (plan.exists && plan.get('name') === 'Bloom') { backup[plan.ref.path] = plan.data(); changes.push({ path: plan.ref.path, update: { name: 'Business' } }); }

  // Retire the unused "Farmer" role ("Member" replaces it; nobody holds Farmer)
  const farmer = await db.doc('roles/Farmer').get();
  const farmerUsers = await db.collection('users').where('role', '==', 'Farmer').get();
  if (farmer.exists && farmerUsers.empty) { backup[farmer.ref.path] = farmer.data(); deletes.push(farmer.ref.path); }

  // ---- Demo content (marked demo: true) ----
  const owner = await admin.auth().getUserByEmail(OWNER_EMAIL);
  const ownerDoc = (await db.doc(`users/${owner.uid}`).get()).data() || {};
  const now = Timestamp.now();
  const demo = [];
  const topics = [
    ['demo-topic-code', 'Code & Compliance', 'NEC updates, inspections and code questions', 'Code & Compliance'],
    ['demo-topic-safety', 'Safety & PPE', 'Arc flash, lockout/tagout and staying safe on the job', 'Safety'],
    ['demo-topic-tools', 'Tools & Gear', 'Reviews, recommendations and must-have gear', 'Tools & Gear'],
    ['demo-topic-careers', 'Jobs & Careers', 'Apprenticeships, licensing and career moves', 'Careers'],
    ['demo-topic-business', 'Running a Contracting Business', 'Estimating, bidding, crews and customers', 'Business'],
  ];
  for (const [id, title, description, category] of topics) {
    demo.push({ path: `topics/${id}`, data: { title, description, category, coverImageUrl: cover(title), status: 'Published', demo: true, createdAt: now, updatedAt: now } });
  }
  const courses = [
    { id: 'nec-code-update-essentials', title: 'NEC Code Update Essentials', description: 'The code changes that matter on the job: what changed, why it changed, and how to pass inspection the first time.', price: 0, level: 'Beginner', duration: '2h 15m', instructor: { name: 'Mike Reynolds, Master Electrician', avatarUrl: 'https://github.com/shadcn.png' }, tags: ['NEC', 'Code'],
      modules: [{ id: 'm1', title: 'What Changed', lessons: [
        { id: 'l1', title: 'Why Code Updates Matter', type: 'video', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4', duration: '10:00', isFree: true },
        { id: 'l2', title: 'GFCI and AFCI Requirements', type: 'video', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4', duration: '15:20', isFree: true },
        { id: 'l3', title: 'Code Change Checklist', type: 'pdf', url: '#', duration: '5 min read' }] },
        { id: 'm2', title: 'On the Job', lessons: [
        { id: 'l4', title: 'Services and Panels', type: 'video', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4', duration: '8:45' },
        { id: 'l5', title: 'Passing Inspection the First Time', type: 'video', url: '#', duration: '12:00' }] }] },
    { id: 'arc-flash-safety', title: 'Arc Flash & Electrical Safety', description: 'Recognize arc flash hazards, choose the right PPE, and apply lockout/tagout so every crew member goes home safe.', price: 49, level: 'Intermediate', duration: '4h 30m', instructor: { name: 'Dana Brooks, Safety Director', avatarUrl: 'https://github.com/shadcn.png' }, tags: ['Safety', 'PPE'],
      modules: [{ id: 'm1', title: 'Hazard Awareness', lessons: [{ id: 'l1', title: 'Understanding Arc Flash', type: 'video', url: '#', duration: '12:00', isFree: true }] }] },
    { id: 'ev-charger-installation', title: 'EV Charger Installation for Contractors', description: 'Load calculations, permits, and step-by-step installation of residential and commercial EV chargers.', price: 199, level: 'Advanced', duration: '8h 00m', instructor: { name: 'Carlos Mendez, Electrical Contractor', avatarUrl: 'https://github.com/shadcn.png' }, tags: ['EV', 'Installation'], modules: [] },
  ];
  for (const c of courses) demo.push({ path: `courses/${c.id}`, data: { ...c, thumbnailUrl: cover(c.title), currency: 'USD', isPublished: true, demo: true, createdAt: now, updatedAt: now } });
  const posts = [
    ['demo-post-welcome', 'demo-topic-careers', 'Welcome to CurrentHire! ⚡ This is our space for electricians, contractors and apprentices to share knowledge, find work and grow. Introduce yourself below: what kind of work do you do?'],
    ['demo-post-code', 'demo-topic-code', 'Code question of the week: where are you seeing the most inspection callbacks right now, GFCI/AFCI or service upgrades? Share what inspectors in your area focus on.'],
    ['demo-post-safety', 'demo-topic-safety', 'Safety reminder before the weekend: verify de-energized with a tested meter every single time. Test-before-touch takes 30 seconds. What\'s your go-to voltage tester?'],
    ['demo-post-live', 'demo-topic-business', 'Next week we\'re hosting a live room on estimating residential service upgrades. Bring your questions on pricing, permits and scheduling crews.'],
  ];
  posts.forEach(([id, topicId, content], i) => demo.push({ path: `posts/${id}`, data: {
    content, topicId, topicPath: [topicId], authorId: owner.uid, authorName: ownerDoc.displayName || owner.displayName || 'CurrentHire Team',
    authorAvatarUrl: ownerDoc.photoURL || owner.photoURL || '', authorTitle: 'CurrentHire Team', likedBy: [], reactions: {}, commentsCount: 0, reshareCount: 0,
    media: [], views: 0, demo: true, createdAt: Timestamp.fromMillis(now.toMillis() - i * 3600_000) } }));
  for (const d of demo) { const ex = await db.doc(d.path).get(); if (ex.exists) backup[d.path] = ex.data(); }

  console.log(`Mode: ${MODE}`);
  console.log('Hide:', JSON.stringify(counts));
  console.log('Other updates:', changes.filter(c => /site_config|subscriptionPlans/.test(c.path)).map(c => c.path).join(', '));
  console.log('Delete (backed up):', deletes.join(', ') || 'none');
  console.log('Add demo:', demo.map(d => d.path).join(', '));
  if (MODE !== 'apply') return;

  // 1) backup first (Firestore + local file)
  const docsForBackup = { ...backup };
  for (const d of demo) if (!(d.path in docsForBackup)) docsForBackup[d.path] = null;
  fs.writeFileSync(path.join(__dirname, `${RUN_ID}.backup.json`), JSON.stringify(plain({ docs: docsForBackup }), null, 1));
  const backupOps = Object.entries(backup).map(([p, data]) => (b) => b.set(backupRef.collection('docs').doc(p.replace(/\//g, '__')), { path: p, data }));
  for (let i = 0; i < backupOps.length; i += 400) { const b = db.batch(); backupOps.slice(i, i + 400).forEach(f => f(b)); await b.commit(); }
  await backupRef.set({ count: backupOps.length, demoPaths: demo.filter(d => !(d.path in backup)).map(d => d.path), createdAt: FieldValue.serverTimestamp() });

  // 2) apply in batches
  const ops = [
    ...changes.map(c => (b) => b.set(db.doc(c.path), c.update, { merge: true })),
    ...deletes.map(p => (b) => b.delete(db.doc(p))),
    ...demo.map(d => (b) => b.set(db.doc(d.path), d.data)),
  ];
  for (let i = 0; i < ops.length; i += 400) { const b = db.batch(); ops.slice(i, i + 400).forEach(f => f(b)); await b.commit(); }
  console.log(`Applied ${ops.length} writes. Backup: _backups/${RUN_ID} and ${RUN_ID}.backup.json`);
}

main().then(() => process.exit(0)).catch(e => { console.error('FAILED:', e.message); process.exit(1); });
