// scripts/migrate-roles-to-claims.ts
// One-time script to migrate existing user roles to Firebase Auth custom claims

import { config } from 'dotenv';
config(); // Load .env file

import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

async function main() {
    console.log('🔐 Starting Role Migration to Custom Claims...\n');

    // Initialize Firebase Admin
    if (getApps().length === 0) {
        const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
        if (!serviceAccountString) {
            console.error('❌ FIREBASE_SERVICE_ACCOUNT_JSON environment variable is not set.');
            process.exit(1);
        }

        const serviceAccount = JSON.parse(serviceAccountString);
        if (serviceAccount.private_key) {
            serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n');
        }

        initializeApp({
            credential: cert(serviceAccount),
        });
    }

    const db = getFirestore();
    const auth = getAuth();

    try {
        const usersSnapshot = await db.collection('users').get();
        console.log(`📊 Found ${usersSnapshot.size} users to migrate.\n`);

        let successCount = 0;
        let errorCount = 0;
        const errors: string[] = [];

        for (const userDoc of usersSnapshot.docs) {
            const userData = userDoc.data();
            const roleName = userData.role || 'pending';
            const email = userData.email || 'unknown';

            try {
                await auth.setCustomUserClaims(userDoc.id, {
                    role: roleName,
                    isAdmin: roleName === 'Admin',
                    isAdvisor: roleName === 'Advisor' || roleName === 'Admin',
                });
                console.log(`  ✅ ${email} → ${roleName}`);
                successCount++;
            } catch (err: any) {
                console.log(`  ❌ ${email} → Failed: ${err.message}`);
                errors.push(`${email}: ${err.message}`);
                errorCount++;
            }
        }

        console.log('\n' + '='.repeat(50));
        console.log(`✅ Migration Complete!`);
        console.log(`   Success: ${successCount}`);
        console.log(`   Errors:  ${errorCount}`);

        if (errors.length > 0) {
            console.log('\n⚠️  Errors:');
            errors.forEach(e => console.log(`   - ${e}`));
        }

        console.log('\n💡 Note: Users need to log out and back in for claims to take effect.');

    } catch (error: any) {
        console.error('❌ Migration failed:', error.message);
        process.exit(1);
    }
}

main();
