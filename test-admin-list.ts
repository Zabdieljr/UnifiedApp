import 'dotenv/config';
import { adminAuth } from './src/firebase/admin';

async function testListUsers() {
    console.log('Attempting to list users...');
    try {
        const listUsersResult = await adminAuth.listUsers(10);
        console.log(`Successfully fetched ${listUsersResult.users.length} users.`);
        listUsersResult.users.forEach(u => {
            console.log(`- ${u.email} (${u.uid})`);
        });
        process.exit(0);
    } catch (error: any) {
        console.error('Error listing users:', error);
        process.exit(1);
    }
}

testListUsers();
