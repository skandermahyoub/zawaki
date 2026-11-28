import React from 'react';

export const LIGHT_LOGO_SRC = '/assets/aistudio/file_00000000aaf08211aaf5fef08d8f460c_b3de0cc5.png';
export const DARK_LOGO_SRC = '/assets/aistudio/file_0000000088608211995b42c81c22d95a_a5627c10.png';

interface BrandLogoProps {
  variant?: 'light-bg' | 'dark-bg' | 'auto';
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ variant = 'auto', className = 'h-11 w-auto' }) => {
  if (variant === 'light-bg') {
    return (
      <img
        src={LIGHT_LOGO_SRC}
        alt="ZAWAKI — زواكي"
        referrerPolicy="no-referrer"
        className={`object-contain select-none ${className}`}
      />
    );
  }
  if (variant === 'dark-bg') {
    return (
      <img
        src={DARK_LOGO_SRC}
        alt="ZAWAKI — زواكي"
        referrerPolicy="no-referrer"
        className={`object-contain select-none ${className}`}
      />
    );
  }
  return (
    <>
      <img
        src={LIGHT_LOGO_SRC}
        alt="ZAWAKI — زواكي"
        referrerPolicy="no-referrer"
        className={`object-contain select-none dark:hidden ${className}`}
      />
      <img
        src={DARK_LOGO_SRC}
        alt="ZAWAKI — زواكي"
        referrerPolicy="no-referrer"
        className={`hidden dark:block object-contain select-none ${className}`}
      />
    </>
  );
};
