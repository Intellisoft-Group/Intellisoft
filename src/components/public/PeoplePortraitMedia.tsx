"use client";

import { useState } from "react";
import { mediaUrl } from "@/lib/public-media";

type Props = {
  src?: string;
  alt: string;
  initials?: string;
  className?: string;
  loading?: "lazy" | "eager";
};

export function PeoplePortraitMedia({
  src,
  alt,
  initials,
  className = "",
  loading = "lazy",
}: Props) {
  const url = mediaUrl(src);
  const [broken, setBroken] = useState(false);
  const showImage = Boolean(url) && !broken;
  const fallback = (initials || alt.slice(0, 2)).toUpperCase();

  return (
    <div
      className={`people-portrait-media${showImage ? "" : " is-placeholder"}${className ? ` ${className}` : ""}`}
    >
      {url ? (
        <img
          src={url}
          alt={showImage ? alt : ""}
          loading={loading}
          className={broken ? "is-broken" : undefined}
          onError={() => setBroken(true)}
        />
      ) : null}
      <div className="people-portrait-fallback" aria-hidden="true">
        {fallback}
      </div>
    </div>
  );
}
