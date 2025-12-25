import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/firebase/admin';

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get('q') || '';
    const limit = parseInt(searchParams.get('limit') || '50', 10);

    try {
        // Always fetch users, optionally filter by search query
        const snapshot = await adminDb.collection('users')
            .limit(limit)
            .get();

        let users = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                name: data.name || data.displayName || 'Unknown',
                displayName: data.displayName,
                photoURL: data.photoURL || data.avatarUrl,
                avatarUrl: data.avatarUrl,
                role: data.role,
            };
        });

        // Filter by search query if provided (case-insensitive)
        if (query.trim()) {
            const queryLower = query.toLowerCase();
            users = users.filter(user =>
                user.name?.toLowerCase().includes(queryLower) ||
                user.displayName?.toLowerCase().includes(queryLower)
            );
        }

        return NextResponse.json({ users });
    } catch (error) {
        console.error('[GET /api/users/search] Error:', error);
        return NextResponse.json({ users: [], error: 'Failed to fetch users' }, { status: 500 });
    }
}
