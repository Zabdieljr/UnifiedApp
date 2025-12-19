import 'dotenv/config';
import { adminDb } from './src/firebase/admin';

const userId = 'QXIiq0KRMMTf72oLL3IvJLrRnGk1';

async function setAdminRole() {
    console.log(`Updating role for user: ${userId}...`);

    try {
        const userDocRef = adminDb.collection('users').doc(userId);
        await userDocRef.update({
            role: 'Admin',
            updatedAt: new Date()
        });
        console.log('Successfully updated role to Admin!');
        process.exit(0);
    } catch (error: any) {
        console.error('Error updating role:', error);
        process.exit(1);
    }
}

setAdminRole();
