
import { cn } from '@/lib/utils';
import { HTMLAttributes } from 'react';

interface MoonIconProps {
  emoji: string;
  className?: string;
}

export function MoonIcon({ emoji, className }: MoonIconProps) {
  return (
    <div className={cn(className)} style={{ fontSize: '6rem', lineHeight: 1 }}>
      {emoji}
    </div>
  );
}

