import Image from "next/image";

import { cn } from "@/lib/utils";

type ScreenshotFrameProps = {
  src: string;
  alt: string;
  /** Intrinsic pixel size of the file; only used to reserve the right aspect ratio. */
  width: number;
  height: number;
  className?: string;
};

/** App screenshot wrapped in a browser-style window so it reads as "the product". */
export function ScreenshotFrame({
  src,
  alt,
  width,
  height,
  className,
}: ScreenshotFrameProps) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-[var(--blue)]/15 bg-[var(--cream)]",
        "shadow-[0_24px_48px_-16px_rgba(4,56,93,0.35)]",
        className,
      )}
    >
      {/* Decorative window chrome, using the brand palette instead of macOS red/yellow/green */}
      <div
        aria-hidden
        className="flex items-center gap-1.5 border-b border-[var(--blue)]/10 bg-[var(--white)] px-4 py-3"
      >
        <span className="size-2.5 rounded-full bg-[var(--burgundy)]/70" />
        <span className="size-2.5 rounded-full bg-[var(--gold)]" />
        <span className="size-2.5 rounded-full bg-[var(--gray)]" />
      </div>

      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes="(min-width: 768px) 50vw, 100vw"
        className="h-auto w-full"
      />
    </div>
  );
}
