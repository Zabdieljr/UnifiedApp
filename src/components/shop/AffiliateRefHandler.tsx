"use client";

import { useSearchParams } from 'next/navigation';
import { useEffect, Suspense } from 'react';
import { useCart } from '@/lib/shop/cart-context';

function AffiliateRefHandlerContent() {
    const searchParams = useSearchParams();
    const { setAffiliateRef } = useCart();

    useEffect(() => {
        const ref = searchParams.get('ref');
        if (ref) {
            sessionStorage.setItem('aetheria_affiliate_ref', ref);
            // Also update context if exposed
            if (setAffiliateRef) {
                setAffiliateRef(ref);
            }
        }
    }, [searchParams, setAffiliateRef]);

    return null;
}

export function AffiliateRefHandler() {
    return (
        <Suspense fallback={null}>
            <AffiliateRefHandlerContent />
        </Suspense>
    );
}

