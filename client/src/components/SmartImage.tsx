import React, { useState } from 'react';
import { Smartphone } from 'lucide-react';

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function SmartImage({
  src,
  alt,
  className = '',
  fallbackTitle,
}: SmartImageProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F2EFE9] text-[#666560] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Smartphone className="w-8 h-8 mb-2 text-[#9E1B1E]/70 stroke-[1.25]" />
        <span className="text-xs font-medium tracking-wide uppercase text-[#1A1A18]">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
