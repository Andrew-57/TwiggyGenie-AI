"use client";

import React, { useState } from "react";

interface FoodImageProps {
  src?: string | null;
  alt: string;
  fallbackSrc?: string;
  className?: string;
  eager?: boolean;
}

export function FoodImage({
  src,
  alt,
  fallbackSrc = "/images/indian-feast.jpg",
  className = "w-full h-full object-cover",
  eager = false,
}: FoodImageProps) {
  const initial = src || fallbackSrc;
  const [imgSrc, setImgSrc] = useState(initial);

  React.useEffect(() => {
    setImgSrc(src || fallbackSrc);
  }, [src, fallbackSrc]);

  return (
    <img
      src={imgSrc}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onError={() => {
        if (imgSrc !== fallbackSrc) {
          setImgSrc(fallbackSrc);
        } else if (imgSrc !== "/images/indian-feast.jpg") {
          setImgSrc("/images/indian-feast.jpg");
        }
      }}
      className={className}
    />
  );
}
