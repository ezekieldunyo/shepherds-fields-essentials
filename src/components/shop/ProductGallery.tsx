"use client";

import Image from "next/image";
import { useRef, useState } from "react";

type Props = { images: { src: string; alt: string }[] };

/** Swipeable photos (native scroll-snap) with tappable thumbnails. */
export function ProductGallery({ images }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  function onScroll() {
    const el = track.current;
    if (el) setCurrent(Math.round(el.scrollLeft / el.clientWidth));
  }

  function showPhoto(index: number) {
    const el = track.current;
    el?.scrollTo({ left: index * el.clientWidth });
  }

  return (
    <div className="min-w-0">
      <div
        ref={track}
        onScroll={onScroll}
        className="flex aspect-square snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto rounded-2xl bg-white shadow-sm motion-safe:scroll-smooth"
      >
        {images.map((image, i) => (
          <div
            key={image.src}
            className="relative size-full shrink-0 snap-center"
          >
            <Image
              src={image.src}
              alt={image.alt}
              fill
              sizes="(min-width: 1152px) 548px, (min-width: 768px) 50vw, 100vw"
              // The first photo is the largest thing on the page: load it first.
              preload={i === 0}
              fetchPriority={i === 0 ? "high" : undefined}
              className="object-contain"
            />
          </div>
        ))}
      </div>

      {images.length > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto p-1">
          {images.map((image, i) => (
            <li key={image.src} className="shrink-0">
              <button
                type="button"
                onClick={() => showPhoto(i)}
                aria-label={`Show photo ${i + 1} of ${images.length}`}
                aria-current={i === current}
                className="relative block size-16 overflow-hidden rounded-lg bg-white outline-offset-2 focus-visible:outline-2 focus-visible:outline-brand aria-[current=true]:ring-2 aria-[current=true]:ring-brand"
              >
                <Image
                  src={image.src}
                  alt=""
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
