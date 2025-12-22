
import * as dotenv from 'dotenv';
dotenv.config();

import { adminAuth, adminDb } from '../src/firebase/admin';

async function main() {
    console.log('Starting debug analysis...');
    try {
        const listUsersResult = await adminAuth.listUsers(100);
        const authUsers = listUsersResult.users;

        const usersSnapshot = await adminDb.collection('users').get();
        const firestoreUsers = new Map(usersSnapshot.docs.map(doc => [doc.id, doc.data()]));

        const analysis = authUsers.map(user => {
            const fsUser = firestoreUsers.get(user.uid);
            return {
                uid: user.uid,
                email: user.email,
                authRole: user.customClaims?.role,
                firestoreRole: fsUser?.role,
                firestoreDocExists: !!fsUser,
                match: user.customClaims?.role === (fsUser?.role || 'pending'),
                fsUser: fsUser // debug
            };
        });

        console.log(JSON.stringify(analysis, null, 2));

        const pendingReverts = analysis.filter(a => a.authRole !== a.firestoreRole);
        if (pendingReverts.length > 0) {
            console.log("\nMISMATCHES FOUND:", pendingReverts.length);
            console.log(JSON.stringify(pendingReverts, null, 2));
        } else {
            console.log("\nNo mismatches found between Auth custom claims and Firestore roles.");
        }

        process.exit(0);
    } catch (error: any) {
        console.error('Error:', error);
        process.exit(1);
    }
}

main();
