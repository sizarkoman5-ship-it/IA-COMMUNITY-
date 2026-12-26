import { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';

interface AppImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function AppImage({ src, alt, className = '' }: AppImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-slate-100 text-slate-500 dark:bg-slate-800/80 dark:text-slate-400 ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageIcon className="h-6 w-6 stroke-[1.5]" />
        <span className="max-w-[85%] truncate px-2 text-xs">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
