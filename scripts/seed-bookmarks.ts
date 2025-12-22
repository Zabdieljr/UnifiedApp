
import * as dotenv from 'dotenv';
dotenv.config();

import { adminAuth, adminDb } from '../src/firebase/admin';

async function main() {
    console.log('Seeding bookmarks...');
    try {
        // Get the first user to seed bookmarks for
        const usersResult = await adminAuth.listUsers(1);
        if (usersResult.users.length === 0) {
            console.error('No users found to seed bookmarks for.');
            process.exit(1);
        }

        const userId = usersResult.users[0].uid;
        console.log(`Seeding bookmarks for user: ${userId} (${usersResult.users[0].email})`);

        const BOOKMARKS = [
            {
                type: 'post',
                title: 'Understanding Soil Nutrition',
                subtitle: 'A comprehensive guide to NPK values.',
                url: '/community/post/123',
                savedAt: new Date(),
            },
            {
                type: 'course',
                title: 'Mastering Hydroponics 101',
                subtitle: 'From beginner to expert in 6 weeks.',
                url: '/academy/course/hydro-101',
                savedAt: new Date(),
            },
            {
                type: 'product',
                title: 'Smart Moisture Sensor',
                subtitle: 'Automated irrigation control system.',
                url: '/shop/product/moisture-sensor-x2000',
                savedAt: new Date(),
            }
        ];

        const batch = adminDb.batch();

        for (const b of BOOKMARKS) {
            const ref = adminDb.collection('users').doc(userId).collection('bookmarks').doc();
            batch.set(ref, b);
        }

        await batch.commit();
        console.log(`Successfully seeded ${BOOKMARKS.length} bookmarks!`);
        process.exit(0);
    } catch (error) {
        console.error('Error seeding bookmarks:', error);
        process.exit(1);
    }
}

main();
