import type { SVGProps } from "react";
import Image from "next/image";

export function MykywaLogo(props: React.HTMLAttributes<HTMLDivElement> & { showText?: boolean }) {
  const { showText = true, ...rest } = props;

  return (
    <div {...rest} className="flex items-center gap-2">
      <div className="h-10 w-10 bg-primary rounded-full flex items-center justify-center text-primary-foreground font-bold text-lg group-data-[collapsible=icon]:h-6 group-data-[collapsible=icon]:w-6 group-data-[collapsible=icon]:text-sm">
        M
      </div>
      {showText && (
        <span className="font-bold text-lg text-sidebar-foreground group-data-[collapsible=icon]:hidden">
          BEZA UnifiedAPP
        </span>
      )}
    </div>
  );
}

