import React, { useState } from 'react';

export const SafeImage: React.FC<{
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}> = ({ src, alt, className = 'w-full h-full object-cover', fallbackTitle }) => {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return <div role="img" aria-label={alt} className={`flex items-center justify-center bg-slate-100 text-slate-500 text-xs text-center p-3 ${className}`}>{fallbackTitle || alt}</div>;
  }
  return <img src={src} alt={alt} className={className} onError={() => setFailed(true)} referrerPolicy="no-referrer" />;
};
