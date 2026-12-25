"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useRef, useState } from "react";

import { CloseIcon, ZoomIcon } from "@/components/ui/icons";
import { useDialog } from "@/components/ui/use-dialog";
import { cn } from "@/lib/cn";

import type { ProductImage } from "../types";
import { EASE } from "@/lib/motion";

export function ProductGallery({ images, name }: { images: ProductImage[]; name: string }) {
  const [zoomAt, setZoomAt] = useState<number | null>(null);
  const [active, setActive] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  return (
    <>
      {/* Mobile: swipe carousel with snap */}
      <div className="relative lg:hidden" data-fly-source>
        <div
          ref={track}
          onScroll={(e) => setActive(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label={`${name} images`}
        >
          {images.map((img, i) => (
            <button
              key={img.src}
              onClick={() => setZoomAt(i)}
              className="relative aspect-[4/5] w-full shrink-0 snap-center bg-sand-2"
              aria-label={`Zoom ${img.view.toLowerCase()} view`}
            >
              <Image src={img.src} alt={img.alt} fill loading={i === 0 ? "eager" : undefined} fetchPriority={i === 0 ? "high" : undefined} sizes="100vw" className="object-contain p-[8%]" />
            </button>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-4 flex items-center justify-center gap-2">
          {images.map((img, i) => (
            <span key={img.src} className={cn("h-1 rounded-full bg-chocolate transition-all duration-500", i === active ? "w-6" : "w-1.5 opacity-25")} />
          ))}
        </div>
        <span className="eyebrow absolute right-4 top-4 bg-sand/90 px-2 py-1 text-[10px]">{images[active]?.view}</span>
      </div>

      {/* Desktop: editorial stack, first image full width, and an unpaired last one too. Left lazy: phones hide
          this grid, and a lazy image under display:none is never fetched. */}
      <div className="hidden grid-cols-2 gap-2 lg:grid" data-fly-source>
        {images.map((img, i) => (
          <button
            key={img.src}
            onClick={() => setZoomAt(i)}
            className={cn("group relative aspect-[4/5] cursor-zoom-in overflow-hidden bg-sand-2", i === 0 && "col-span-2 aspect-[5/5]", i > 0 && i === images.length - 1 && i % 2 === 1 && "col-span-2 aspect-[5/5]")}
            aria-label={`Zoom ${img.view.toLowerCase()} view`}
          >
            <Image
              src={img.src}
              alt={img.alt}
              fill
              sizes={i === 0 || (i === images.length - 1 && i % 2 === 1) ? "60vw" : "30vw"}
              className="object-contain p-[8%] transition-transform duration-1000 ease-out-expo group-hover:scale-[1.04]"
            />
            <span className="eyebrow absolute left-4 top-4 text-[10px] text-stone">{img.view}</span>
            <span className="absolute bottom-4 right-4 grid size-10 place-items-center rounded-full bg-sand opacity-0 transition-opacity duration-300 group-hover:opacity-100">
              <ZoomIcon className="size-4" />
            </span>
          </button>
        ))}
      </div>

      <Lightbox images={images} index={zoomAt} onIndex={setZoomAt} onClose={() => setZoomAt(null)} />
    </>
  );
}

function Lightbox({
  images,
  index,
  onIndex,
  onClose,
}: {
  images: ProductImage[];
  index: number | null;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const open = index !== null;
  const ref = useDialog<HTMLDivElement>(open, onClose);
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const img = index !== null ? images[index] : null;

  return (
    <AnimatePresence onExitComplete={() => setZoomed(false)}>
      {open && img && (
        <motion.div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-label="Image zoom"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          className="fixed inset-0 z-50 flex flex-col bg-sand"
        >
          <div className="flex h-16 items-center justify-between px-5">
            <p className="eyebrow text-stone">
              {img.view} · {index! + 1} / {images.length}
            </p>
            <button onClick={onClose} aria-label="Close zoom" className="-mr-2 inline-flex size-11 items-center justify-center" data-autofocus>
              <CloseIcon />
            </button>
          </div>
          <button
            className={cn("relative flex-1 overflow-hidden", zoomed ? "cursor-zoom-out" : "cursor-zoom-in")}
            aria-label={zoomed ? "Zoom out" : "Zoom in"}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
              setZoomed((z) => !z);
            }}
            onPointerMove={(e) => {
              if (!zoomed || e.pointerType !== "mouse") return;
              const r = e.currentTarget.getBoundingClientRect();
              setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
            }}
          >
            <motion.div
              key={img.src}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: zoomed ? 2.2 : 1 }}
              transition={{ duration: 0.6, ease: EASE }}
              style={{ transformOrigin: origin }}
              className="absolute inset-0"
            >
              <Image src={img.src} alt={img.alt} fill sizes="100vw" className="object-contain p-6" quality={90} />
            </motion.div>
          </button>
          <div className="flex justify-center gap-2 p-4">
            {images.map((im, i) => (
              <button
                key={im.src}
                onClick={() => {
                  setZoomed(false);
                  onIndex(i);
                }}
                aria-label={`Show ${im.view.toLowerCase()} view`}
                aria-current={i === index}
                className="relative size-16 border border-transparent bg-sand-2 aria-[current=true]:border-ink"
              >
                <Image src={im.src} alt="" fill sizes="64px" className="object-contain p-1" />
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
