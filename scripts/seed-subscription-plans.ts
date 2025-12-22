
import * as dotenv from 'dotenv';
dotenv.config();

import { adminDb } from '../src/firebase/admin';

const PLANS = [
    {
        id: 'seed',
        name: 'Seed',
        price: 0,
        interval: 'month',
        features: ['Community Access', 'browse Academy', 'Watch Live Streams'],
        stripePriceId: '', // Free
    },
    {
        id: 'sprout',
        name: 'Sprout',
        price: 9.99,
        interval: 'month',
        features: ['Community Access', 'Browse Academy', 'Watch Live Streams', 'Edit Profile', 'Basic Analytics'],
        stripePriceId: 'price_sprout_monthly',
    },
    {
        id: 'bloom',
        name: 'Bloom',
        price: 29.99,
        interval: 'month',
        features: ['Everything in Sprout', 'Live Studio Access', 'Zero Transaction Fees', 'Advanced Analytics', 'Priority Support'],
        stripePriceId: 'price_bloom_monthly',
    },
    {
        id: 'harvest',
        name: 'Harvest',
        price: 99.99,
        interval: 'month',
        features: ['Everything in Bloom', 'White-label Solution', 'Dedicated Account Manager', 'Custom Integrations'],
        stripePriceId: 'price_harvest_monthly',
    }
];

async function main() {
    console.log('Seeding subscription plans...');
    try {
        const batch = adminDb.batch();

        for (const plan of PLANS) {
            const ref = adminDb.collection('subscriptionPlans').doc(plan.id);
            batch.set(ref, plan, { merge: true }); // Use merge to update if exists
        }

        await batch.commit();
        console.log('Successfully seeded subscription plans!');
        process.exit(0);
    } catch (error) {
        console.error('Error seeding plans:', error);
        process.exit(1);
    }
}

main();
