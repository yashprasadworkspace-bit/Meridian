'use client';

export const MERIDIAN_LOGO_SRC =
  '/assets/aistudio/Gemini_Generated_Image_16200734eef87051_737a37fc.png';

interface MeridianLogoProps {
  sizeClassName?: string;
  roundedClassName?: string;
  className?: string;
}

/** Exact Meridian brand icon image cropped clean with zero outer white border or frame. */
export function MeridianLogo({
  sizeClassName = 'w-7 h-7',
  roundedClassName = 'rounded-lg',
  className = '',
}: MeridianLogoProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${roundedClassName} ${sizeClassName} ${className}`.trim()}
    >
      <img
        src={MERIDIAN_LOGO_SRC}
        alt="Meridian"
        referrerPolicy="no-referrer"
        className="h-full w-full scale-[1.22] object-cover select-none"
      />
    </span>
  );
}


