"use client";

import { useEffect } from "react";

/**
 * Shown when the whole site fails, even the header. It replaces the root
 * layout, so none of the site's styles are there: everything is inline.
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => console.error(error), [error]);

  const button = {
    display: "inline-block",
    boxSizing: "border-box",
    minHeight: 44,
    margin: 6,
    padding: "10px 24px",
    borderRadius: 999,
    border: "1px solid #64198b",
    font: "inherit",
    fontWeight: 600,
    textDecoration: "none",
    cursor: "pointer",
  } as const;

  return (
    <html lang="en-GH">
      <body
        style={{
          margin: 0,
          background: "#ffe4ec",
          color: "#111827",
          fontFamily: "system-ui, sans-serif",
          lineHeight: 1.5,
        }}
      >
        <title>Sorry, something went wrong</title>
        <div
          style={{
            background: "#64198b",
            color: "#fff",
            padding: 18,
            fontWeight: 700,
          }}
        >
          Shepherd&apos;s Fields Essentials
        </div>
        <main
          style={{
            maxWidth: 480,
            margin: "24px 16px",
            marginInline: "auto",
            padding: "40px 24px",
            textAlign: "center",
          }}
        >
          <h1 style={{ color: "#64198b", fontSize: 22, margin: 0 }}>
            Sorry, something went wrong
          </h1>
          <p>
            Our shop page didn&apos;t open. Please wait a moment and try again.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ ...button, background: "#64198b", color: "#fff" }}
          >
            Try again
          </button>
          {/* A full page load, because the app itself has failed. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/"
            style={{ ...button, background: "#fff", color: "#64198b" }}
          >
            Go to the home page
          </a>
        </main>
      </body>
    </html>
  );
}
