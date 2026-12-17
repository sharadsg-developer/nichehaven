import { useState } from 'react';

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
  aspectClass?: string;
  contain?: boolean;
  hideWhenEmpty?: boolean;
}

export function ProductImage({
  src,
  alt,
  className = '',
  aspectClass = 'aspect-[4/3]',
  contain = false,
  hideWhenEmpty = true,
}: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    if (hideWhenEmpty) return null;
    return null;
  }

  return (
    <div
      className={`${aspectClass} w-full overflow-hidden ${
        contain ? 'bg-white p-4' : 'bg-[#F3F1ED]'
      } ${className}`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={`w-full h-full ${
          contain ? 'object-contain' : 'object-cover'
        } transition-transform duration-300 ease-out group-hover:scale-[1.03]`}
      />
    </div>
  );
}
