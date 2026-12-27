import logo from "@/assets/brand/rak3xh-logo.png";

/**
 * The original rak3xh wordmark, unmodified. The asset is white on
 * transparent, so it is used as a CSS mask and filled with the current text
 * colour: it then reads correctly in both the light and dark themes.
 */
export function BrandLogo({ className = "", label }: { className?: string; label?: string }) {
  const url = `url(${logo.src})`;
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`inline-block shrink-0 bg-current ${className}`}
      style={{
        aspectRatio: `${logo.width} / ${logo.height}`,
        WebkitMaskImage: url,
        maskImage: url,
        WebkitMaskSize: "contain",
        maskSize: "contain",
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        maskPosition: "center",
      }}
    />
  );
}
