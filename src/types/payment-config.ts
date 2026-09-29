/**
 * Payment Gateway Configuration Types
 * Supports dual gateway (Stripe + NMI) with admin-switchable active gateway
 */

import { SubscriptionTierId } from './subscription';

// Supported payment gateways
export type PaymentGateway = 'stripe' | 'nmi';

// Payment configuration stored in Firestore
export interface PaymentConfig {
    activeGateway: PaymentGateway;
    stripe: {
        enabled: boolean;
        testMode: boolean;
    };
    nmi: {
        enabled: boolean;
        testMode: boolean;
    };
    /** Whether subscription upgrades are available to users */
    upgradesEnabled: boolean;
    updatedAt: Date;
    updatedBy: string;
}

// Default payment config
export const DEFAULT_PAYMENT_CONFIG: PaymentConfig = {
    activeGateway: 'nmi', // NMI is already configured
    stripe: {
        enabled: false,
        testMode: true,
    },
    nmi: {
        enabled: true,
        testMode: true,
    },
    upgradesEnabled: true, // Subscription upgrades available by default
    updatedAt: new Date(),
    updatedBy: 'system',
};

// Subscription status
export type SubscriptionStatus =
    | 'active'
    | 'paused'
    | 'canceled'
    | 'past_due'
    | 'trialing'
    | 'incomplete'
    | 'incomplete_expired'
    | 'unpaid';

// Billing cycle
export type BillingCycle = 'monthly' | 'yearly';

// Subscription record stored in Firestore
export interface SubscriptionRecord {
    userId: string;
    userEmail: string;
    tierId: SubscriptionTierId;
    tierName: string;
    status: SubscriptionStatus;
    billingCycle: BillingCycle;

    // Gateway info
    gateway: PaymentGateway;
    gatewayCustomerId: string; // Stripe customer ID or NMI vault ID
    gatewaySubscriptionId: string; // Stripe sub ID or NMI subscription ID

    // Billing period
    currentPeriodStart: Date;
    currentPeriodEnd: Date;

    // Pricing
    amount: number; // Amount in cents
    currency: string;

    // Payment method info
    paymentMethodLast4?: string;
    paymentMethodBrand?: string;

    // Metadata
    createdAt: Date;
    updatedAt: Date;
    canceledAt?: Date;
    cancelReason?: string;
}

// Payload for creating a new subscription
export interface CreateSubscriptionPayload {
    tierId: SubscriptionTierId;
    /** Firebase ID token of the buyer. The server derives the user id from it. */
    idToken: string;
    userEmail: string;
    billingCycle: BillingCycle;
    paymentToken: string; // Token from payment form (Stripe payment method ID or NMI token)
    promoCode?: string;
}

// Result from subscription creation
export interface SubscriptionResult {
    success: boolean;
    subscriptionId?: string;
    error?: string;
    requiresAction?: boolean; // For 3D Secure
    clientSecret?: string; // For Stripe confirmPayment
}

// Payment method for saved cards
export interface PaymentMethod {
    id: string;
    gateway: PaymentGateway;
    type: 'card';
    card: {
        brand: string;
        last4: string;
        expMonth: number;
        expYear: number;
    };
    isDefault: boolean;
}

// Invoice record
export interface Invoice {
    id: string;
    subscriptionId: string;
    userId: string;
    amount: number;
    currency: string;
    status: 'paid' | 'pending' | 'failed' | 'void';
    gateway: PaymentGateway;
    gatewayInvoiceId: string;
    paidAt?: Date;
    createdAt: Date;
    pdfUrl?: string;
}

// Webhook event types we handle
export type WebhookEventType =
    | 'subscription.created'
    | 'subscription.updated'
    | 'subscription.canceled'
    | 'subscription.trial_ending'
    | 'invoice.paid'
    | 'invoice.payment_failed'
    | 'customer.subscription.deleted';

// Webhook payload
export interface WebhookPayload {
    gateway: PaymentGateway;
    eventType: WebhookEventType;
    eventId: string;
    data: Record<string, unknown>;
    timestamp: Date;
}

// Pricing tier mapping for gateways
export interface GatewayPricing {
    tierId: SubscriptionTierId;
    stripe?: {
        monthlyPriceId: string;
        yearlyPriceId: string;
    };
    nmi?: {
        planId: string;
        monthlyAmount: number;
        yearlyAmount: number;
    };
}

// Gateway pricing configuration
export const GATEWAY_PRICING: GatewayPricing[] = [
    {
        tierId: 'seed',
        // Seed is free, no gateway pricing needed
    },
    {
        tierId: 'sprout',
        stripe: {
            monthlyPriceId: 'price_sprout_monthly', // Replace with actual Stripe price IDs
            yearlyPriceId: 'price_sprout_yearly',
        },
        nmi: {
            planId: 'sprout',
            monthlyAmount: 999, // $9.99 in cents
            yearlyAmount: 9999, // $99.99 in cents
        },
    },
    {
        tierId: 'bloom',
        stripe: {
            monthlyPriceId: 'price_bloom_monthly',
            yearlyPriceId: 'price_bloom_yearly',
        },
        nmi: {
            planId: 'bloom',
            monthlyAmount: 2999, // $29.99 in cents
            yearlyAmount: 29999, // $299.99 in cents
        },
    },
    {
        tierId: 'harvest',
        stripe: {
            monthlyPriceId: 'price_harvest_monthly',
            yearlyPriceId: 'price_harvest_yearly',
        },
        nmi: {
            planId: 'harvest',
            monthlyAmount: 9999, // $99.99 in cents
            yearlyAmount: 99999, // $999.99 in cents
        },
    },
];

// Get pricing for a tier
export function getTierPricing(tierId: SubscriptionTierId): GatewayPricing | undefined {
    return GATEWAY_PRICING.find(p => p.tierId === tierId);
}

// Format amount from cents to display
export function formatAmount(cents: number, currency: string = 'USD'): string {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
    }).format(cents / 100);
}
