export interface MembershipPlan {
    id: 'free' | 'premium';
    name: string;
    price: number;
    interval: 'month' | 'year' | null;
    features: string[];
}

export const MEMBERSHIP_PLANS: MembershipPlan[] = [
    {
        id: 'free',
        name: 'Standard Access',
        price: 0,
        interval: null,
        features: [
            'Browse Products',
            'Guest Checkout',
            'Order History',
            'Email Support'
        ]
    },
    {
        id: 'premium',
        name: 'Aetheria Premium',
        price: 9.99,
        interval: 'month',
        features: [
            'Everything in Standard',
            'Free Shipping on All Orders',
            'Exclusive Member Discounts (15%)',
            'Priority Support',
            'Early Access to New Products'
        ]
    }
];

export function getPlanById(id: string): MembershipPlan | undefined {
    return MEMBERSHIP_PLANS.find(plan => plan.id === id);
}

