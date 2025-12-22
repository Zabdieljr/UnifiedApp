
import { NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/firebase/admin';

export const dynamic = 'force-dynamic';

export async function GET() {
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
                match: user.customClaims?.role === (fsUser?.role || 'pending'), // Assuming pending default
                disabled: user.disabled,
            };
        });

        const pendingReverts = analysis.filter(a => a.authRole !== a.firestoreRole);

        return NextResponse.json({
            totalAuth: authUsers.length,
            totalFirestore: usersSnapshot.size,
            analysis,
            pendingReverts
        });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
