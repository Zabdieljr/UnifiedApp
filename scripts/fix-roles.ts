
import * as dotenv from 'dotenv';
dotenv.config();

import { adminAuth, adminDb } from '../src/firebase/admin';

async function main() {
    console.log('Starting role repair...');
    try {
        const listUsersResult = await adminAuth.listUsers(1000);
        const authUsers = listUsersResult.users;

        const usersSnapshot = await adminDb.collection('users').get();
        const firestoreUsers = new Map(usersSnapshot.docs.map(doc => [doc.id, doc.data()]));

        let updatedCount = 0;

        for (const user of authUsers) {
            const fsUser = firestoreUsers.get(user.uid);
            const authRole = user.customClaims?.role;
            const fsRole = fsUser?.role || 'pending';

            if (authRole && authRole !== fsRole) {
                console.log(`Fixing user ${user.email} (${user.uid}): Firestore '${fsRole}' -> Auth '${authRole}'`);
                await adminDb.collection('users').doc(user.uid).update({
                    role: authRole
                });
                updatedCount++;
            }
        }

        console.log(`\nRepair complete. Updated ${updatedCount} users.`);
        process.exit(0);
    } catch (error: any) {
        console.error('Error:', error);
        process.exit(1);
    }
}

main();
