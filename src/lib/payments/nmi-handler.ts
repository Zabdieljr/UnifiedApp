/**
 * NMI Payment Gateway Handler
 * Handles NMI recurring billing and subscription management
 */

import { GatewayHandler } from './gateway-router';

// NMI API configuration
const NMI_API_URL = 'https://secure.nmi.com/api/transact.php';

export class NMIHandler implements GatewayHandler {
    name = 'nmi' as const;
    private securityKey: string;

    constructor() {
        this.securityKey = process.env.NMI_SECURITY_KEY || '';
        if (!this.securityKey) {
            console.warn('NMI_SECURITY_KEY not configured');
        }
    }

    /**
     * Create a new subscription using NMI recurring billing
     */
    async createSubscription(params: {
        customerId?: string;
        paymentToken: string;
        planId: string;
        amount: number;
        userId: string;
        userEmail: string;
    }): Promise<{
        success: boolean;
        subscriptionId?: string;
        customerId?: string;
        error?: string;
    }> {
        try {
            // Step 1: Create or update customer vault
            const vaultResult = await this.createCustomerVault(params.paymentToken, params.userEmail);
            if (!vaultResult.success) {
                return { success: false, error: vaultResult.error };
            }

            // Step 2: Add recurring subscription
            const subscriptionResult = await this.addRecurringPlan({
                customerId: vaultResult.customerId!,
                planId: params.planId,
                amount: params.amount,
                userEmail: params.userEmail,
            });

            return subscriptionResult;
        } catch (error: any) {
            console.error('NMI createSubscription error:', error);
            return { success: false, error: error.message || 'Subscription creation failed' };
        }
    }

    /**
     * Create a customer vault entry (store payment method)
     */
    private async createCustomerVault(paymentToken: string, email: string): Promise<{
        success: boolean;
        customerId?: string;
        error?: string;
    }> {
        const formData = new URLSearchParams({
            security_key: this.securityKey,
            payment_token: paymentToken,
            customer_vault: 'add_customer',
            email: email,
        });

        try {
            const response = await fetch(NMI_API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData.toString(),
            });

            const responseText = await response.text();
            const result = this.parseNMIResponse(responseText);

            if (result.response === '1') {
                return {
                    success: true,
                    customerId: result.customer_vault_id
                };
            } else {
                return {
                    success: false,
                    error: result.responsetext || 'Failed to save payment method'
                };
            }
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Add a recurring billing plan to a customer
     */
    private async addRecurringPlan(params: {
        customerId: string;
        planId: string;
        amount: number;
        userEmail: string;
    }): Promise<{
        success: boolean;
        subscriptionId?: string;
        customerId?: string;
        error?: string;
    }> {
        // Calculate next billing date (start immediately, then monthly)
        const startDate = new Date();
        const formattedDate = startDate.toISOString().split('T')[0].replace(/-/g, '');

        const formData = new URLSearchParams({
            security_key: this.securityKey,
            recurring: 'add_subscription',
            customer_vault_id: params.customerId,
            plan_id: params.planId,
            start_date: formattedDate,
            order_description: `Subscription: ${params.planId}`,
        });

        try {
            const response = await fetch(NMI_API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData.toString(),
            });

            const responseText = await response.text();
            const result = this.parseNMIResponse(responseText);

            if (result.response === '1') {
                return {
                    success: true,
                    subscriptionId: result.subscription_id,
                    customerId: params.customerId,
                };
            } else {
                return {
                    success: false,
                    error: result.responsetext || 'Failed to create subscription'
                };
            }
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Cancel a subscription
     */
    async cancelSubscription(subscriptionId: string): Promise<{
        success: boolean;
        error?: string;
    }> {
        const formData = new URLSearchParams({
            security_key: this.securityKey,
            recurring: 'delete_subscription',
            subscription_id: subscriptionId,
        });

        try {
            const response = await fetch(NMI_API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData.toString(),
            });

            const responseText = await response.text();
            const result = this.parseNMIResponse(responseText);

            if (result.response === '1') {
                return { success: true };
            } else {
                return { success: false, error: result.responsetext || 'Failed to cancel subscription' };
            }
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Update subscription (change to different plan)
     */
    async updateSubscription(subscriptionId: string, newPlanId: string): Promise<{
        success: boolean;
        error?: string;
    }> {
        const formData = new URLSearchParams({
            security_key: this.securityKey,
            recurring: 'update_subscription',
            subscription_id: subscriptionId,
            plan_id: newPlanId,
        });

        try {
            const response = await fetch(NMI_API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData.toString(),
            });

            const responseText = await response.text();
            const result = this.parseNMIResponse(responseText);

            if (result.response === '1') {
                return { success: true };
            } else {
                return { success: false, error: result.responsetext || 'Failed to update subscription' };
            }
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Get subscription details
     */
    async getSubscription(subscriptionId: string): Promise<{
        status: string;
        currentPeriodEnd: Date;
        cancelAtPeriodEnd: boolean;
    } | null> {
        // NMI doesn't have a direct get subscription API
        // In a real implementation, you'd query the subscription or use webhooks
        // For now, return null to indicate we need to check our database
        return null;
    }

    /**
     * Process a one-time payment (for course purchases)
     */
    async chargeOneTime(params: {
        amount: number;
        currency: string;
        description: string;
        customerId: string;
        paymentToken?: string;
        metadata?: Record<string, any>;
    }): Promise<{
        success: boolean;
        transactionId?: string;
        error?: string;
        requiresAction?: boolean;
        clientSecret?: string;
    }> {
        const formData = new URLSearchParams({
            security_key: this.securityKey,
            type: 'sale',
            amount: (params.amount / 100).toFixed(2), // Convert cents to dollars
            order_description: params.description,
            ...(params.paymentToken && { payment_token: params.paymentToken }),
            ...(params.customerId && { customer_vault_id: params.customerId }),
        });

        try {
            const response = await fetch(NMI_API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData.toString(),
            });

            const responseText = await response.text();
            const result = this.parseNMIResponse(responseText);

            if (result.response === '1') {
                return { success: true, transactionId: result.transactionid };
            } else {
                return { success: false, error: result.responsetext || 'Payment failed' };
            }
        } catch (error: any) {
            console.error('NMI chargeOneTime error:', error);
            return { success: false, error: error.message || 'Payment failed' };
        }
    }

    /**
     * Parse NMI response (key=value&key2=value2 format)
     */
    private parseNMIResponse(responseText: string): Record<string, string> {
        const result: Record<string, string> = {};
        const pairs = responseText.split('&');
        for (const pair of pairs) {
            const [key, value] = pair.split('=');
            if (key) {
                result[key] = decodeURIComponent(value || '');
            }
        }
        return result;
    }

    /**
     * Get customer's saved payment methods
     */
    async getPaymentMethods(customerId: string): Promise<{
        id: string;
        brand: string;
        last4: string;
        expMonth: number;
        expYear: number;
        type: string;
        isDefault?: boolean;
    }[]> {
        // NMI payment method listing via API is limited/complex
        // For this implementation, we'll return empty list
        // Real implementation would query customer vault
        return [];
    }
}

/**
 * Process a one-time payment with NMI (for initial subscription charge)
 */
export async function processNMIPayment(params: {
    paymentToken: string;
    amount: number; // in cents
    orderId: string;
    description: string;
}): Promise<{
    success: boolean;
    transactionId?: string;
    error?: string;
}> {
    const securityKey = process.env.NMI_SECURITY_KEY || '';

    const formData = new URLSearchParams({
        security_key: securityKey,
        payment_token: params.paymentToken,
        type: 'sale',
        amount: (params.amount / 100).toFixed(2), // Convert cents to dollars
        orderid: params.orderId,
        order_description: params.description,
    });

    try {
        const response = await fetch(NMI_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData.toString(),
        });

        const responseText = await response.text();
        const result: Record<string, string> = {};
        responseText.split('&').forEach(pair => {
            const [key, value] = pair.split('=');
            if (key) result[key] = decodeURIComponent(value || '');
        });

        if (result.response === '1') {
            return { success: true, transactionId: result.transactionid };
        } else {
            return { success: false, error: result.responsetext || 'Payment failed' };
        }
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}
