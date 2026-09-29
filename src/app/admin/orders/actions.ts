'use server';

import { adminDb } from '@/firebase/admin';
import { shipstation } from '@/lib/shop/shipstation';
import { FieldValue } from 'firebase-admin/firestore';
import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';

export type RateQuote = {
    carrierCode: string;
    serviceCode: string;
    serviceName: string;
    shipmentCost: number;
    otherCost: number;
    shippingAmount: number; // Total
};

export async function getRates(idToken: string, orderId: string) {
    const caller = await requirePermission(idToken, 'Shop', 'edit');
    if ('error' in caller) return { error: caller.error };
    // In a real app, we would fetch the order, get address/weight, and call shipstation.getRates()
    // Here we simulate it.

    // Verify order exists
    const orderRef = adminDb.collection('orders').doc(orderId);
    // Also check user orders if global not found? For now assume global/public ID access pattern from research.
    // Actually, let's just return mock rates regardless of order state for the demo if ID is provided.

    // Mock Rates
    const mockRates: RateQuote[] = [
        {
            carrierCode: 'stamps_com',
            serviceCode: 'usps_priority_mail',
            serviceName: 'USPS Priority Mail',
            shipmentCost: 7.50,
            otherCost: 0,
            shippingAmount: 7.50
        },
        {
            carrierCode: 'ups',
            serviceCode: 'ups_ground',
            serviceName: 'UPS Ground',
            shipmentCost: 12.45,
            otherCost: 1.20,
            shippingAmount: 13.65
        },
        {
            carrierCode: 'fedex',
            serviceCode: 'fedex_2day',
            serviceName: 'FedEx 2Day',
            shipmentCost: 22.10,
            otherCost: 0,
            shippingAmount: 22.10
        }
    ];

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    return { success: true, rates: mockRates };
}

export async function createLabel(idToken: string, orderId: string, rate: RateQuote) {
    // SECURITY: shipping labels cost money
    const caller = await requirePermission(idToken, 'Shop', 'edit');
    if ('error' in caller) return { error: caller.error };
    // Simulate label creation

    // 1. Authenticate & Verify (Simulated)

    // 2. Call ShipStation API (Simulated via our client)
    // We use the client to ensure it logs the "Simulation Mode" message
    // Construct a mock payload
    const mockOrderPayload: any = {
        orderNumber: orderId,
        carrierCode: rate.carrierCode,
        serviceCode: rate.serviceCode,
        // ... other required fields mocked ...
    };

    // We can't really call 'createOrder' effectively without full data, 
    // but for the demo we want to update the DB status.

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    // 3. Update Firestore Order
    const trackingNumber = `1Z${Math.floor(Math.random() * 10000000000).toString().padStart(16, '0')}`;

    try {
        // Try global orders first
        let orderRef = adminDb.collection('orders').doc(orderId);
        let orderDoc = await orderRef.get();

        if (!orderDoc.exists) {
            // Search in users groups
            const querySnapshot = await adminDb.collectionGroup('orders').where('id', '==', orderId).limit(1).get();
            if (!querySnapshot.empty) {
                orderRef = querySnapshot.docs[0].ref;
            } else {
                return { success: false, error: "Order not found" };
            }
        }

        await orderRef.update({
            status: 'Shipped',
            trackingNumber: trackingNumber,
            carrier: rate.carrierCode,
            shippingMethod: rate.serviceName,
            labelUrl: 'https://placehold.co/600x400/png?text=Shipping+Label+Demo', // Mock Label
            shippedDate: FieldValue.serverTimestamp(),
            shipStationSync: {
                status: 'Label Created',
                simulated: true,
                syncedAt: new Date().toISOString()
            }
        });

        return {
            success: true,
            trackingNumber,
            labelUrl: 'https://placehold.co/600x400/png?text=Shipping+Label+Demo'
        };

    } catch (e: any) {
        console.error("Create Label Error", e);
        return { success: false, error: e.message };
    }
}
