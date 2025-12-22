/**
 * Gateway Router - Routes payment requests to the active payment gateway
 */

import { PaymentGateway, PaymentConfig, DEFAULT_PAYMENT_CONFIG } from '@/types/payment-config';

// Gateway handler interface
export interface GatewayHandler {
    name: PaymentGateway;

    // Create a new subscription
    createSubscription(params: {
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
        requiresAction?: boolean;
        clientSecret?: string;
    }>;

    // Cancel a subscription
    cancelSubscription(subscriptionId: string): Promise<{
        success: boolean;
        error?: string;
    }>;

    // Update subscription (change plan)
    updateSubscription(subscriptionId: string, newPlanId: string): Promise<{
        success: boolean;
        error?: string;
    }>;

    // Get subscription status
    getSubscription(subscriptionId: string): Promise<{
        status: string;
        currentPeriodEnd: Date;
        cancelAtPeriodEnd: boolean;
    } | null>;

    // Pause/Resume subscription
    pauseSubscription?(subscriptionId: string): Promise<{ success: boolean; error?: string }>;
    resumeSubscription?(subscriptionId: string): Promise<{ success: boolean; error?: string }>;

    // One-time payment (for course purchases)
    chargeOneTime(params: {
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
    }>;

    // Get customer's saved payment methods
    getPaymentMethods(customerId: string): Promise<{
        id: string;
        brand: string;
        last4: string;
        expMonth: number;
        expYear: number;
        type: string;
        isDefault?: boolean;
    }[]>;
}

// In-memory cache for payment config (refreshed from Firestore)
let cachedConfig: PaymentConfig | null = null;
let cacheExpiry: number = 0;
const CACHE_TTL = 60000; // 1 minute

/**
 * Get the current payment configuration
 * In a real implementation, this would fetch from Firestore
 */
export async function getPaymentConfig(): Promise<PaymentConfig> {
    // Check cache
    if (cachedConfig && Date.now() < cacheExpiry) {
        return cachedConfig;
    }

    // For now, return default config
    // TODO: Fetch from Firestore settings/payment-config
    cachedConfig = DEFAULT_PAYMENT_CONFIG;
    cacheExpiry = Date.now() + CACHE_TTL;

    return cachedConfig;
}

/**
 * Clear the config cache (call after admin updates)
 */
export function clearConfigCache(): void {
    cachedConfig = null;
    cacheExpiry = 0;
}

/**
 * Get the active gateway name
 */
export async function getActiveGateway(): Promise<PaymentGateway> {
    const config = await getPaymentConfig();
    return config.activeGateway;
}

/**
 * Check if a specific gateway is enabled
 */
export async function isGatewayEnabled(gateway: PaymentGateway): Promise<boolean> {
    const config = await getPaymentConfig();
    return gateway === 'stripe'
        ? config.stripe.enabled
        : config.nmi.enabled;
}

/**
 * Get the handler for a specific gateway
 * This is a factory function that returns the appropriate handler
 */
export async function getGatewayHandler(gateway?: PaymentGateway): Promise<GatewayHandler> {
    const activeGateway = gateway || await getActiveGateway();

    if (activeGateway === 'stripe') {
        // Dynamically import Stripe handler
        const { StripeHandler } = await import('./stripe-handler');
        return new StripeHandler();
    } else {
        // Dynamically import NMI handler
        const { NMIHandler } = await import('./nmi-handler');
        return new NMIHandler();
    }
}

/**
 * Get client-side config for payment forms
 * This returns only the public keys needed for tokenization
 */
export function getClientPaymentConfig(gateway: PaymentGateway): {
    gateway: PaymentGateway;
    publicKey: string;
} {
    if (gateway === 'stripe') {
        return {
            gateway: 'stripe',
            publicKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '',
        };
    } else {
        return {
            gateway: 'nmi',
            publicKey: process.env.NEXT_PUBLIC_NMI_PUBLIC_KEY || '',
        };
    }
}
