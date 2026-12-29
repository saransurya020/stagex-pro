import React from 'react';
import { BRAND } from '../brand';

interface BrandLogoProps {
  variant?: 'primary' | 'compact' | 'icon' | 'monochrome';
  height?: number;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ variant = 'primary', height, onClick, className }) => {
  const compact = variant !== 'primary';
  const src = variant === 'icon' || variant === 'compact' ? BRAND.logo.icon : variant === 'monochrome' ? BRAND.logo.monochrome : BRAND.logo.primary;
  const defaultHeight = variant === 'primary' ? 40 : 34;
  return (
    <a
      href={import.meta.env.BASE_URL}
      onClick={onClick}
      aria-label="STAGEX PRO home"
      className={className}
      style={{ display: 'inline-flex', alignItems: 'center', flex: '0 0 auto', lineHeight: 0 }}
    >
      {variant === 'primary' ? <>
        <img className="stagex-logo-full" src={BRAND.logo.primary} alt="" width={Math.round((258 / 64) * (height ?? defaultHeight))} height={height ?? defaultHeight} style={{ width: 'auto', height: height ?? defaultHeight, objectFit: 'contain' }} />
        <img className="stagex-logo-compact" src={BRAND.logo.icon} alt="" width={height ?? defaultHeight} height={height ?? defaultHeight} />
      </> : <img src={src} alt={compact ? 'STAGEX PRO' : ''} width={height ?? defaultHeight} height={height ?? defaultHeight} style={{ display: 'block', width: height ?? defaultHeight, height: height ?? defaultHeight, objectFit: 'contain' }} />}
    </a>
  );
};
