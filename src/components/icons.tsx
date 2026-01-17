'use client';

import { useBrand } from "@/context/brand-context";
import Image from "next/image";

export function MykywaLogo(props: React.HTMLAttributes<HTMLDivElement> & { showText?: boolean }) {
  const { showText = true, ...rest } = props;
  const { brand, isLoading } = useBrand();

  const name = brand?.identity?.name || 'Community';
  const logoUrl = brand?.identity?.logoUrl;
  const initial = name.charAt(0).toUpperCase();

  return (
    <div {...rest} className="flex items-center gap-2">
      {logoUrl ? (
        <div className="relative h-10 w-10 group-data-[collapsible=icon]:h-6 group-data-[collapsible=icon]:w-6 overflow-hidden rounded-full">
          <Image
            src={logoUrl}
            alt={`${name} logo`}
            fill
            sizes="40px"
            className="object-cover"
          />
        </div>
      ) : (
        <div className="h-10 w-10 bg-primary rounded-full flex items-center justify-center text-primary-foreground font-bold text-lg group-data-[collapsible=icon]:h-6 group-data-[collapsible=icon]:w-6 group-data-[collapsible=icon]:text-sm">
          {initial}
        </div>
      )}
      {showText && (
        <span className="font-bold text-lg text-sidebar-foreground group-data-[collapsible=icon]:hidden truncate max-w-[150px]">
          {name}
        </span>
      )}
    </div>
  );
}
