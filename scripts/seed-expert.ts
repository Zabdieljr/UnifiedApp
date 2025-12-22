
import { promoteToExpertAction } from '@/app/actions/consultation-actions';
import { adminDb, adminAuth } from '@/firebase/admin';

async function seedExpert() {
    try {
        console.log('Finding a user to promote...');
        const usersSnapshot = await adminDb.collection('users').limit(1).get();

        if (usersSnapshot.empty) {
            console.error('No users found to promote.');
            return;
        }

        const userId = usersSnapshot.docs[0].id;
        const userEmail = usersSnapshot.docs[0].data().email;
        console.log(`Promoting user ${userEmail} (${userId}) to Expert...`);

        const result = await promoteToExpertAction(userId, {
            title: 'Senior Agricultural Consultant',
            specialty: ['Crop Disease', 'Soil Health', 'Organic Farming'],
            bio: 'Certified agronomist with 20 years of experience in sustainable farming practices.',
            hourlyRate: 150,
            availability: [
                { dayOfWeek: 1, startTime: '09:00', endTime: '12:00', isAvailable: true },
                { dayOfWeek: 3, startTime: '14:00', endTime: '17:00', isAvailable: true },
            ]
        });

        if (result.success) {
            console.log('✅ User successfully promoted to Expert!');

            // Verify fetch
            const expertDoc = await adminDb.collection('users').doc(userId).get();
            const expertData = expertDoc.data();
            console.log('Expert Profile:', JSON.stringify(expertData?.expertProfile, null, 2));
            console.log('Role:', expertData?.role);
        } else {
            console.error('❌ Failed to promote user:', result.error);
        }

    } catch (error) {
        console.error('Script error:', error);
    }
}

seedExpert();
