import 'dotenv/config';
import { adminAuth, adminDb } from './src/firebase/admin';

const TARGET_EMAIL = 'zabdieljr2@gmail.com';

async function promoteToAdmin() {
    console.log(`Looking for user with email: ${TARGET_EMAIL}...`);

    try {
        const userRecord = await adminAuth.getUserByEmail(TARGET_EMAIL);
        const uid = userRecord.uid;
        console.log(`Found user: ${uid}`);

        // Update Custom Claims (if used)
        await adminAuth.setCustomUserClaims(uid, { role: 'Admin' });
        console.log('Updated custom claims to { role: "Admin" }');

        // Update Firestore Document
        const userDocRef = adminDb.collection('users').doc(uid);
        const doc = await userDocRef.get();

        if (doc.exists) {
            await userDocRef.update({
                role: 'Admin',
                updatedAt: new Date()
            });
            console.log('Updated existing Firestore document.');
        } else {
            await userDocRef.set({
                email: TARGET_EMAIL,
                role: 'Admin',
                createdAt: new Date(),
                updatedAt: new Date()
            });
            console.log('Created new Firestore document with admin role.');
        }

        console.log('Successfully promoted user to Super Admin!');
        process.exit(0);
    } catch (error: any) {
        console.error('Error promoting user:', error);
        if (error.code === 'auth/user-not-found') {
            console.error('User not found. Please ensure the user has registered/logged in at least once.');
        }
        process.exit(1);
    }
}

promoteToAdmin();
