import { cn } from "cn";

/**
 * A plain <img> for NextPress media. Files come from /media/... with
 * immutable caching and smaller copies made at upload time, so Next.js
 * image optimisation (which needs the LGPL-licensed sharp) is not used.
 * Always lazy and asynchronously decoded; `alt` is required ("" for
 * decoration).
 */
export function Img({
  className,
  alt,
  ...props
}: React.ComponentProps<"img"> & { alt: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- see above
    <img
      alt={alt}
      loading="lazy"
      decoding="async"
      className={cn("block", className)}
      {...props}
    />
  );
}
