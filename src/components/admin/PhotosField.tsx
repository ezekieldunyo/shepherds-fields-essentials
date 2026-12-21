"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { outlineButton } from "@/components/ui/styles";
import { MAX_PHOTOS, shrinkPhoto } from "@/lib/photos";
import { startPhotoUpload } from "@/server/actions/admin/products";
import { ErrorMessage } from "./Message";

export type Photo = { publicId: string; src: string | null };

async function upload(file: File): Promise<Photo> {
  const [photo, { url, publicId, fields }] = await Promise.all([
    shrinkPhoto(file),
    startPhotoUpload(),
  ]);
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) body.set(key, value);
  body.set("file", photo, "photo");
  const response = await fetch(url, { method: "POST", body });
  if (!response.ok) throw new Error(`Upload failed: ${response.status}`);
  const { secure_url } = (await response.json()) as { secure_url: string };
  return { publicId, src: secure_url };
}

const small =
  "flex min-h-11 flex-1 items-center justify-center text-lg font-semibold text-brand hover:bg-brand-light disabled:text-gray-400 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand";

/** Add, reorder and remove a product's photos. The first is the main one. */
export function PhotosField({
  photos,
  onChange,
  onBusyChange,
}: {
  photos: Photo[];
  onChange: (update: (photos: Photo[]) => Photo[]) => void;
  /** Saving has to wait for uploads. */
  onBusyChange: (isBusy: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function add(files: File[]) {
    const room = MAX_PHOTOS - photos.length;
    const chosen = files.slice(0, room);
    if (chosen.length === 0) return;
    setError(null);
    onBusyChange(true);
    let failed = 0;
    // One at a time: steadier on a slow connection.
    for (const [index, file] of chosen.entries()) {
      setProgress(`Uploading photo ${index + 1} of ${chosen.length}…`);
      try {
        const photo = await upload(file);
        onChange((current) => [...current, photo]);
      } catch (cause) {
        console.error(cause);
        failed++;
      }
    }
    setProgress(null);
    onBusyChange(false);
    if (failed > 0) {
      setError(
        `${failed === 1 ? "1 photo" : `${failed} photos`} didn't upload. Check your internet connection and add ${failed === 1 ? "it" : "them"} again.`,
      );
    } else if (files.length > room) {
      setError(
        `A product can have ${MAX_PHOTOS} photos. The rest weren't added.`,
      );
    }
  }

  /** Swaps a photo with the one before it. */
  function moveEarlier(index: number) {
    onChange((current) => {
      const next = [...current];
      [next[index - 1], next[index]] = [next[index], next[index - 1]];
      return next;
    });
  }

  return (
    <div className="space-y-3">
      {photos.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {photos.map(({ publicId, src }, index) => (
            <li
              key={publicId}
              className="overflow-hidden rounded-lg border border-gray-300"
            >
              <span className="relative block aspect-square bg-brand-light">
                {src && (
                  <Image
                    src={src}
                    alt={`Photo ${index + 1}`}
                    fill
                    sizes="180px"
                    className="object-cover"
                  />
                )}
                {index === 0 && (
                  <span className="absolute top-1 left-1 rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-white">
                    Main photo
                  </span>
                )}
              </span>
              <span className="flex divide-x divide-gray-300">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => moveEarlier(index)}
                  aria-label={`Move photo ${index + 1} earlier`}
                  className={small}
                >
                  ←
                </button>
                <button
                  type="button"
                  disabled={index === photos.length - 1}
                  onClick={() => moveEarlier(index + 1)}
                  aria-label={`Move photo ${index + 1} later`}
                  className={small}
                >
                  →
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange((current) =>
                      current.filter((photo) => photo.publicId !== publicId),
                    )
                  }
                  aria-label={`Remove photo ${index + 1}`}
                  className={`${small} text-red-700`}
                >
                  ✕
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        aria-label="Choose photos"
        className="hidden"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = ""; // So the same photo can be picked again.
          void add(files);
        }}
      />
      <button
        type="button"
        disabled={progress !== null || photos.length >= MAX_PHOTOS}
        onClick={() => input.current?.click()}
        className={`${outlineButton} w-full disabled:opacity-60`}
      >
        <span role="status">
          {progress ?? (photos.length > 0 ? "Add more photos" : "Add photos")}
        </span>
      </button>
      <ErrorMessage>{error}</ErrorMessage>
    </div>
  );
}
