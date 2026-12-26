import React, { useState } from 'react';
import { usePlanner } from '../context/PlannerContext';

const DEFAULT_LOGO_SRC = '/assets/aistudio/WhatsApp_Image_2026-12-26_at_2.05.08_PM_eb35d19b.jpeg';

interface BrandLogoProps {
  size?: number;
  className?: string;
  rounded?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 36,
  className = '',
  rounded = 'rounded-xl',
}) => {
  const { data } = usePlanner();
  const [imgFailed, setImgFailed] = useState(false);

  const src = data.profile.customLogoUrl || DEFAULT_LOGO_SRC;

  if (imgFailed && !data.profile.customLogoUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`flex items-center justify-center bg-[#141414] border border-white/10 shrink-0 select-none ${rounded} ${className}`}
        aria-label="SIDS logo"
      >
        <svg viewBox="0 0 64 64" width={size * 0.72} height={size * 0.72}>
          <polygon points="16,12 50,12 45,21 16,21" fill="#FFFFFF" />
          <rect x="14" y="16" width="9" height="17" fill="#FFFFFF" />
          <rect x="14" y="28" width="36" height="8" fill="#00C853" />
          <rect x="41" y="31" width="9" height="17" fill="#FFFFFF" />
          <polygon points="19,43 48,43 48,52 14,52" fill="#FFFFFF" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt="SIDS app logo"
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      style={{ width: size, height: size }}
      className={`object-contain shrink-0 bg-[#0D0E12] ${rounded} ${className}`}
    />
  );
};
