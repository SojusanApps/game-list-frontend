import { Box, Skeleton } from "@mantine/core";
import React, { useState, useEffect, useRef } from "react";

import { canRetryImage, getImageAttemptUrl, IMAGE_RETRY_DELAYS_MS, markImageLoaded } from "@/utils/imageLoading";

import { ImageFallback } from "./ImageFallback";

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallback?: React.ReactNode;
  loader?: React.ReactNode;
  objectFit?: "cover" | "contain" | "fill" | "none" | "scale-down";
  containerStyle?: React.CSSProperties;
}

export function SafeImage({
  src,
  alt,
  className,
  fallback = <ImageFallback />,
  loader,
  objectFit = "cover",
  containerStyle,
  style,
  ...props
}: Readonly<SafeImageProps>) {
  const [isLoading, setIsLoading] = useState(!!src);
  const [isError, setIsError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [isRetryDue, setIsRetryDue] = useState(false);
  const [prevSrc, setPrevSrc] = useState(src);
  const imgRef = useRef<HTMLImageElement>(null);

  if (src !== prevSrc) {
    setPrevSrc(src);
    setIsLoading(!!src);
    setIsError(false);
    setAttempt(0);
    setIsRetryDue(false);
  }

  useEffect(() => {
    const img = imgRef.current;
    if (src && img?.complete && img.naturalWidth > 0) {
      // Already cached; a broken image is "complete" too, but has no width
      setIsLoading(false);
    }
  }, [src]);

  useEffect(() => {
    if (!isRetryDue) return;
    const timeout = setTimeout(() => {
      setIsRetryDue(false);
      setAttempt(attempt + 1);
    }, IMAGE_RETRY_DELAYS_MS[attempt]);
    return () => clearTimeout(timeout);
  }, [isRetryDue, attempt]);

  const handleLoad = () => {
    setIsLoading(false);
    setIsRetryDue(false);
    if (src) markImageLoaded(src, attempt);
  };

  const handleError = () => {
    if (src && canRetryImage(src, attempt)) {
      setIsLoading(true);
      setIsRetryDue(true);
      return;
    }
    setIsLoading(false);
    setIsError(true);
  };

  const showFallback = isError || !src;

  return (
    <Box pos="relative" style={{ overflow: "hidden", ...style, ...containerStyle }} className={className}>
      {isLoading &&
        (loader || <Skeleton style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 10 }} />)}

      {showFallback ? (
        <Box w="100%" h="100%">
          {fallback}
        </Box>
      ) : (
        <img
          ref={imgRef}
          src={getImageAttemptUrl(src, attempt)}
          alt={alt}
          style={{
            display: "block",
            width: "100%",
            height: "100%",
            transition: "opacity 300ms",
            objectFit: objectFit,
            opacity: isLoading ? 0 : 1,
          }}
          onLoad={handleLoad}
          onError={handleError}
          {...props}
        />
      )}
    </Box>
  );
}
