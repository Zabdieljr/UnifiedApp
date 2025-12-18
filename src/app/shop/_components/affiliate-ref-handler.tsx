'use client';

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';

export function AffiliateRefHandler() {
  const searchParams = useSearchParams();

  useEffect(() => {
    const refCode = searchParams.get('ref');
    if (refCode) {
      try {
        // Use sessionStorage to ensure this is only stored per-tab and not across windows.
        sessionStorage.setItem('aetheria_affiliate_ref', refCode);
      } catch (error) {
        // sessionStorage may not be available in all environments (e.g., server-side rendering).
        console.error("Could not save affiliate ref to sessionStorage", error);
      }
    }
  }, [searchParams]);

  // This component does not render anything.
  return null;
}

