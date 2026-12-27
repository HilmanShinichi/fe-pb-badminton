import { useEffect, useRef, useState } from "react";
import { useI18n } from "../../../i18n";

interface GalleryPhoto {
  id: string;
  src: string;
  full: string;
  width: number;
  height: number;
}

const PHOTOS: GalleryPhoto[] = [
  { id: "mabar-01", src: "/gallery/mabar-01.webp", full: "/gallery/mabar-01-full.webp", width: 800, height: 600 },
  { id: "mabar-02", src: "/gallery/mabar-02.webp", full: "/gallery/mabar-02-full.webp", width: 600, height: 800 },
  { id: "mabar-03", src: "/gallery/mabar-03.webp", full: "/gallery/mabar-03-full.webp", width: 800, height: 600 },
  { id: "mabar-04", src: "/gallery/mabar-04.webp", full: "/gallery/mabar-04-full.webp", width: 800, height: 600 },
  { id: "mabar-05", src: "/gallery/mabar-05.webp", full: "/gallery/mabar-05-full.webp", width: 600, height: 800 },
  { id: "mabar-06", src: "/gallery/mabar-06.webp", full: "/gallery/mabar-06-full.webp", width: 800, height: 600 },
  { id: "mabar-07", src: "/gallery/mabar-07.webp", full: "/gallery/mabar-07-full.webp", width: 800, height: 600 },
  { id: "mabar-08", src: "/gallery/mabar-08.webp", full: "/gallery/mabar-08-full.webp", width: 800, height: 600 },
  { id: "mabar-09", src: "/gallery/mabar-09.webp", full: "/gallery/mabar-09-full.webp", width: 800, height: 600 },
  { id: "mabar-10", src: "/gallery/mabar-10.webp", full: "/gallery/mabar-10-full.webp", width: 800, height: 600 },
  { id: "mabar-11", src: "/gallery/mabar-11.webp", full: "/gallery/mabar-11-full.webp", width: 800, height: 600 },
  { id: "mabar-12", src: "/gallery/mabar-12.webp", full: "/gallery/mabar-12-full.webp", width: 800, height: 600 },
];

export function GallerySection() {
  const { t } = useI18n();
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const isOpen = openIndex !== null;
  const current = openIndex !== null ? PHOTOS[openIndex] : null;

  function step(delta: number) {
    setOpenIndex((i) => (i === null ? i : (i + delta + PHOTOS.length) % PHOTOS.length));
  }

  useEffect(() => {
    if (!isOpen) return;
    closeRef.current?.focus();

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenIndex(null);
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "ArrowRight") step(1);
    }
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  return (
    <section id="galeri" aria-labelledby="gallery-heading" className="border-t border-line bg-white py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <h2 id="gallery-heading" className="text-2xl sm:text-3xl font-black tracking-tight text-ink">
            {t("landing.galleryTitle")}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-ink-soft leading-relaxed">{t("landing.gallerySubtitle")}</p>
        </div>

        <div className="mt-6 columns-2 gap-3 sm:columns-3">
          {PHOTOS.map((photo, index) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setOpenIndex(index)}
              aria-label={`${t("landing.galleryView")} ${index + 1}`}
              className="group relative mb-3 block w-full break-inside-avoid overflow-hidden rounded-xl border border-line bg-court/30 text-left focus:outline-hidden focus-visible:ring-2 focus-visible:ring-pine focus-visible:ring-offset-2"
            >
              <img
                src={photo.src}
                alt={t("landing.galleryAlt", { n: index + 1 })}
                width={photo.width}
                height={photo.height}
                loading="lazy"
                decoding="async"
                className="h-auto w-full transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
              <span className="pointer-events-none absolute inset-0 flex items-end bg-gradient-to-t from-ink/65 via-ink/0 to-ink/0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none">
                <span className="p-3 text-xs font-semibold text-white">{t("landing.galleryView")}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      {isOpen && current && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("landing.galleryTitle")}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/90 p-4"
          onClick={() => setOpenIndex(null)}
        >
          <button
            ref={closeRef}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpenIndex(null);
            }}
            aria-label={t("landing.galleryClose")}
            className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-2xl leading-none text-white hover:bg-white/20 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-white sm:right-5 sm:top-5"
          >
            ×
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              step(-1);
            }}
            aria-label={t("landing.galleryPrev")}
            className="absolute left-2 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-3xl leading-none text-white hover:bg-white/20 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-white sm:left-4"
          >
            ‹
          </button>

          <img
            src={current.full}
            alt={t("landing.galleryAlt", { n: (openIndex ?? 0) + 1 })}
            width={current.width}
            height={current.height}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[82vh] max-w-[92vw] rounded-xl object-contain shadow-2xl"
          />

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              step(1);
            }}
            aria-label={t("landing.galleryNext")}
            className="absolute right-2 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-3xl leading-none text-white hover:bg-white/20 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-white sm:right-4"
          >
            ›
          </button>

          <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tabular-nums text-white">
            {(openIndex ?? 0) + 1} / {PHOTOS.length}
          </span>
        </div>
      )}
    </section>
  );
}