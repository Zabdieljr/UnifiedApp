// Electrician demo extras: posts with video/PDF/link, a YouTube course with chapters, library PDFs,
// shop categories + products. Everything is marked `demo: true`.
//   NODE_PATH=./node_modules node docs/library/2026-09-30_Electrician_Demo/demo-extras.js           (dry run)
//   ... --apply     add everything (records created paths in _backups/demo-extras-2026-09-30)
//   ... --restore   remove everything this script added
const admin = require('firebase-admin');
const crypto = require('crypto');
const { jsPDF } = require('jspdf');
admin.initializeApp({ projectId: 'beza-nexus', storageBucket: 'beza-nexus.firebasestorage.app' });
const db = admin.firestore();
const bucket = admin.storage().bucket();
const { Timestamp, FieldValue } = admin.firestore;

const RUN = 'demo-extras-2026-09-30';
const MODE = process.argv.includes('--apply') ? 'apply' : process.argv.includes('--restore') ? 'restore' : 'dry';
const OWNER_EMAIL = 'zabdieljr2@gmail.com';
const img = (text, w = 1200, h = 675) =>
  `https://placehold.co/${w}x${h}/0b1220/facc15/png?text=${encodeURIComponent(text)}&font=montserrat`;
const yt = (id) => `https://www.youtube.com/watch?v=${id}`;

function checklistPdf(title, subtitle, sections) {
  const doc = new jsPDF();
  doc.setFillColor(11, 18, 32); doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(250, 204, 21); doc.setFontSize(20); doc.text(title, 14, 16);
  doc.setTextColor(255, 255, 255); doc.setFontSize(10); doc.text(subtitle, 14, 25);
  let y = 44; doc.setTextColor(20, 20, 20);
  for (const [heading, items] of sections) {
    doc.setFontSize(13); doc.setFont('helvetica', 'bold'); doc.text(heading, 14, y); y += 7;
    doc.setFontSize(11); doc.setFont('helvetica', 'normal');
    for (const item of items) { doc.rect(16, y - 4, 4, 4); doc.text(item, 24, y); y += 7; }
    y += 4;
  }
  doc.setFontSize(8); doc.setTextColor(120, 120, 120);
  doc.text('Demo checklist. Always follow the NEC, NFPA 70E, OSHA and your local code authority.', 14, 285);
  return Buffer.from(doc.output('arraybuffer'));
}

async function upload(path, buffer) {
  const token = crypto.randomUUID();
  await bucket.file(path).save(buffer, { contentType: 'application/pdf', metadata: { metadata: { firebaseStorageDownloadTokens: token } } });
  return `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(path)}?alt=media&token=${token}`;
}

(async () => {
  const bref = db.doc(`_backups/${RUN}`);
  if (MODE === 'restore') {
    const snap = await bref.get();
    if (!snap.exists) throw new Error('nothing to restore');
    const { docPaths = [], filePaths = [] } = snap.data();
    const b = db.batch(); docPaths.forEach(p => b.delete(db.doc(p))); await b.commit();
    for (const f of filePaths) await bucket.file(f).delete({ ignoreNotFound: true });
    await bref.delete();
    console.log(`removed ${docPaths.length} documents and ${filePaths.length} files`); return;
  }
  if (MODE === 'apply' && (await bref.get()).exists) throw new Error('already applied; --restore first');

  const owner = await admin.auth().getUserByEmail(OWNER_EMAIL);
  const od = (await db.doc(`users/${owner.uid}`).get()).data() || {};
  const now = Date.now();
  const ts = (minsAgo) => Timestamp.fromMillis(now - minsAgo * 60_000);

  const safetySections = [
    ['Before You Start', ['Job hazard analysis reviewed with the crew', 'Correct PPE for the arc flash category', 'Tested voltage tester (live-dead-live)']],
    ['De-energize', ['Identify every source, including backfeeds', 'Lockout/tagout applied and verified', 'Absence of voltage confirmed on all conductors']],
    ['Work Area', ['Barricades and signage in place', 'Ladders inspected, non-conductive', 'Emergency contact and nearest hospital posted']],
    ['Close Out', ['Covers and dead-fronts reinstalled', 'Circuits labeled at the panel', 'LOTO removed by the person who applied it']],
  ];
  const serviceSections = [
    ['Planning', ['Load calculation completed', 'Permit pulled and utility coordinated', 'Meter base and panel rating match the service']],
    ['Installation', ['Grounding electrode system per code', 'Bonding of water and gas piping', 'Proper conductor size and torque specs']],
    ['Inspection Ready', ['Panel schedule filled in', 'AFCI/GFCI protection where required', 'Clearances in front of the panel maintained']],
  ];

  const files = [
    { path: `library/documents/${now}_pre-job-electrical-safety-checklist.pdf`, buf: () => checklistPdf('Pre-Job Electrical Safety Checklist', 'CurrentHire field series', safetySections) },
    { path: `library/documents/${now}_residential-service-upgrade-checklist.pdf`, buf: () => checklistPdf('Residential Service Upgrade Checklist', 'CurrentHire field series', serviceSections) },
    { path: `posts/${owner.uid}/${now}_toolbox-talk-checklist.pdf`, buf: () => checklistPdf('Toolbox Talk: Test Before Touch', 'Share with your crew', safetySections.slice(0, 2)) },
  ];

  const docs = []; // { path, data }
  const libDoc = (id, title, url, tagline, description, pages) => ({
    path: `library_documents/${id}`, data: {
      title, url, description, longDescription: description, tagline, language: 'English', category: 'Guides',
      highlights: ['Printable', 'Field-tested', 'Crew-ready'], author: 'CurrentHire Team', pageCount: pages, readingTime: '5 min',
      fileSize: '', thumbnailUrl: img(title, 800, 1000), heroImageUrl: '', heroVideoUrl: '', heroStyle: 'gradient',
      gradientPreset: 'ocean', customGradient: null, heroEffect: 'none', cardEffect: 'lift', accessType: 'free', price: 0,
      currency: 'USD', requiredSubscription: '', allowedRoles: [], showTeaser: false, viewCount: 0, createdBy: owner.uid,
      demo: true, createdAt: ts(30), updatedAt: ts(30) } });

  const courseId = 'residential-wiring-fundamentals';
  docs.push({ path: `courses/${courseId}`, data: {
    id: courseId, title: 'Residential Wiring Fundamentals',
    description: 'From the panel to the switch: how home circuits work, how to wire 3-way switches, and how professionals wire a house, taught through hand-picked videos from working electricians.',
    thumbnailUrl: img('Residential Wiring Fundamentals'), price: 0, currency: 'USD', level: 'Beginner', duration: '2h 40m',
    instructor: { name: 'CurrentHire Academy (curated videos)', avatarUrl: 'https://github.com/shadcn.png' }, tags: ['Wiring', 'Residential', 'Video'],
    isPublished: true, demo: true, createdAt: ts(20), updatedAt: ts(20),
    modules: [
      { id: 'ch1', title: 'Chapter 1: Circuits & Panels', lessons: [
        { id: 'l1', title: 'Electrical Wiring Basics', type: 'video', url: yt('syaGf_XUMxA'), duration: '15:00', isFree: true },
        { id: 'l2', title: 'How Circuit Breakers and Panels Work', type: 'video', url: yt('t2de7A2d3gE'), duration: '20:00', isFree: true },
        { id: 'l3', title: 'Panel Basics: Breaker Box 101', type: 'video', url: yt('CRdGFyP3izM'), duration: '18:00' } ] },
      { id: 'ch2', title: 'Chapter 2: Switching', lessons: [
        { id: 'l4', title: 'How to Wire a 3-Way Switch', type: 'video', url: yt('Ba8aJoxGmzs'), duration: '12:00' },
        { id: 'l5', title: '3-Way Switches, Explained Simply', type: 'video', url: yt('PkzOXT2Oaqw'), duration: '16:00' } ] },
      { id: 'ch3', title: 'Chapter 3: Wiring a House', lessons: [
        { id: 'l6', title: 'Basic Residential Wiring', type: 'video', url: yt('5T6de1Mfq04'), duration: '25:00' },
        { id: 'l7', title: 'How to Properly Wire a House', type: 'video', url: yt('H5ZTYLSk7TQ'), duration: '30:00' },
        { id: 'l8', title: 'Pre-Job Safety Checklist', type: 'pdf', url: '__SAFETY_PDF__', duration: '5 min read' } ] },
    ] } });

  const post = (id, topicId, content, media, minsAgo) => ({ path: `posts/${id}`, data: {
    content, topicId, topicPath: [topicId], authorId: owner.uid, authorName: od.displayName || owner.displayName || 'CurrentHire Team',
    authorAvatarUrl: od.photoURL || owner.photoURL || '', authorTitle: 'CurrentHire Team', likedBy: [], reactions: {},
    commentsCount: 0, reshareCount: 0, media, views: 0, demo: true, createdAt: ts(minsAgo) } });
  docs.push(post('demo-post-video', 'demo-topic-tools', '🎥 Great refresher on 3-way switches: the travelers finally make sense after this one. Share it with your apprentices!', [{ url: yt('Ba8aJoxGmzs'), type: 'embed' }], 10));
  docs.push(post('demo-post-pdf', 'demo-topic-safety', '📋 Free toolbox talk checklist: "Test Before Touch". Print it, go over it at the morning huddle, and have everyone sign it.', [{ url: '__POST_PDF__', type: 'pdf' }], 25));
  docs.push(post('demo-post-link', 'demo-topic-safety', '🔗 OSHA\'s electrical safety hub has the rules, hazard fact sheets and training resources in one place: https://www.osha.gov/electrical Bookmark it for your next safety meeting.', [], 45));

  // Shop: categories + products
  const cat = (id, name) => ({ path: `categories/${id}`, data: { id, name, status: 'enabled', demo: true } });
  docs.push(cat('demo-cat-tools', 'Tools'), cat('demo-cat-safety', 'Safety Gear'));
  const product = (id, name, description, price, categoryId, featured, sku) => ({ path: `products/${id}`, data: {
    id, name, description, price, affiliatePrice: price, image: img(name, 800, 800), sku, categoryId, status: 'active', featured,
    stockQuantity: 25, badges: [], form: '', size: '', availableIn: [], primaryIngredients: [],
    infoBox: { enabled: false, title: '', text: '', imageUrl: '', imageHint: '' }, demo: true } });
  docs.push(
    product('demo-product-tester', 'Non-Contact Voltage Tester', 'Pocket-size tester with audible and visual alerts. Verify before you touch, every time.', 24.99, 'demo-cat-tools', true, 'CH-TOOL-001'),
    product('demo-product-screwdrivers', 'Insulated Screwdriver Set (1000V)', 'Seven-piece VDE-rated set for live-work protection, with a roll-up case.', 49.99, 'demo-cat-tools', true, 'CH-TOOL-002'),
    product('demo-product-gloves', 'Class 0 Insulating Gloves Kit', 'Rubber insulating gloves with leather protectors and a storage bag. Rated for 1,000V AC.', 89.0, 'demo-cat-safety', true, 'CH-SAFE-001'),
  );

  console.log(`${MODE}: ${files.length} PDFs, ${docs.length} documents ->`, docs.map(d => d.path).join(', '));
  for (const d of docs) if ((await db.doc(d.path).get()).exists) throw new Error(`${d.path} already exists`);
  if (MODE !== 'apply') return;

  await bref.set({ docPaths: [], filePaths: files.map(f => f.path), createdAt: FieldValue.serverTimestamp() });
  const urls = [];
  for (const f of files) urls.push(await upload(f.path, f.buf()));
  docs.push(libDoc('demo-lib-safety-checklist', 'Pre-Job Electrical Safety Checklist', urls[0], 'Go home safe, every day', 'A one-page checklist to run before every job: hazard review, LOTO, absence of voltage and close-out.', 1));
  docs.push(libDoc('demo-lib-service-upgrade', 'Residential Service Upgrade Checklist', urls[1], 'Pass inspection the first time', 'Planning, installation and inspection checkpoints for residential service upgrades.', 1));
  const fill = (v) => JSON.parse(JSON.stringify(v).replaceAll('__SAFETY_PDF__', urls[0]).replaceAll('__POST_PDF__', urls[2]));
  const batch = db.batch();
  for (const d of docs) {
    const { createdAt, updatedAt, ...rest } = d.data; // keep Timestamps out of the JSON round-trip
    const data = fill(rest);
    if (createdAt) data.createdAt = createdAt;
    if (updatedAt) data.updatedAt = updatedAt;
    batch.set(db.doc(d.path), data);
  }
  await batch.commit();
  await bref.set({ docPaths: docs.map(d => d.path) }, { merge: true });
  console.log(`added ${docs.length} documents and ${files.length} files`);
})().then(() => process.exit(0)).catch(e => { console.error('FAILED:', e.message); process.exit(1); });
