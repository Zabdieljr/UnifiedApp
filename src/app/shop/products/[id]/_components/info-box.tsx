
'use client';

import Image from 'next/image';
import type { Product } from '@/lib/shop/products';

interface InfoBoxProps {
  infoBox: NonNullable<Product['infoBox']>;
}

export function InfoBox({ infoBox }: InfoBoxProps) {
  if (!infoBox || !infoBox.enabled) {
    return null;
  }

  return (
    <div className="rounded-lg border bg-muted/30 p-4 flex items-center gap-4">
      {infoBox.imageUrl && (
        <div className="relative h-16 w-16 flex-shrink-0 rounded-md overflow-hidden border">
          <Image
            src={infoBox.imageUrl}
            alt={infoBox.title || 'Info Box Image'}
            fill
            className="object-cover"
            data-ai-hint={infoBox.imageHint}
          />
        </div>
      )}
      <div className="flex-grow">
        {infoBox.title && <h4 className="font-semibold">{infoBox.title}</h4>}
        {infoBox.text && <p className="text-sm text-muted-foreground">{infoBox.text}</p>}
      </div>
    </div>
  );
}
