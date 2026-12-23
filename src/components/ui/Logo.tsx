import Image from "next/image";
import { site } from "@/lib/site";

/** White wordmark for the purple headers. The purple one is /logo.svg. */
export function Logo({ className }: { className?: string }) {
  return (
    <Image
      src="/logo-white.svg"
      alt={site.name}
      width={146}
      height={48}
      unoptimized
      loading="eager"
      className={className}
    />
  );
}
