import React from 'react';

export interface BrandIconProps extends React.SVGProps<SVGSVGElement> {
  variant?: 'mark' | 'lockup';
  size?: number | string;
  className?: string;
}

export const BrandIcon: React.FC<BrandIconProps> = ({
  variant = 'mark',
  size = 24,
  className = '',
  ...props
}) => {
  if (variant === 'lockup') {
    return (
      <svg
        viewBox="0 0 280 48"
        width={typeof size === 'number' ? size * (280 / 48) : size}
        height={size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        shapeRendering="geometricPrecision"
        role="img"
        aria-label={props['aria-label'] || 'GSD-VIZ Brand Lockup'}
        {...props}
      >
        <g transform="translate(6, 6) scale(0.0703125)">
          <path d="M32,61.1L107.27,61.1L198.54,319.95L288.94,61.39L359.06,61.57L235.01,401.16L157.52,401.16L32,61.1Z" fill="#302f2d" />
          <path d="M391.82,94L372.25,94L253.69,418.32L272.9,418.32L391.82,94Z" fill="#302c2b" />
          <path d="M60.33,94.65L135.59,94.65L229.93,353.99L321.36,93.91L391.48,94.09L266.41,435.24L188.92,435.24L60.33,94.65Z" fill="#cf5030" />
          <path d="M145.97,94.51L213.54,94.51L245.51,186.15L212.08,281.76L145.97,94.51Z" fill="#cd4a2e" />
          <path d="M135.71,94.51L206.77,296.4L198.74,318.79L119.26,94.57L135.71,94.51Z" fill="#cd4a2e" stroke="#cd4a2e" strokeWidth={0.5} />
          <path d="M450.2,94L391.67,94L272.53,418.32L330.92,418.32L450.2,94Z" fill="#4e472b" />
          <path d="M437.02,127.53L480,128.32L362.73,452.17L286.08,452.17L273.65,418.35L330.49,418.35L437.02,127.53Z" fill="#75714b" />
          <g fill="#75714b">
            <rect x="103.99" y="375.75" width="4.62" height="4.64" />
            <rect x="111.21" y="375.75" width="4.62" height="4.64" />
            <rect x="117.82" y="375.75" width="5.12" height="4.64" />
            <rect x="125.02" y="375.75" width="5.08" height="4.64" />
            <rect x="103.99" y="383.00" width="4.62" height="4.58" />
            <rect x="111.21" y="383.00" width="4.62" height="4.58" />
            <rect x="117.82" y="383.00" width="5.16" height="4.58" />
            <rect x="125.02" y="383.00" width="5.08" height="4.58" />
            <rect x="103.99" y="389.76" width="4.62" height="4.64" />
            <rect x="111.21" y="389.76" width="4.62" height="4.64" />
            <rect x="117.82" y="389.76" width="5.12" height="4.64" />
            <rect x="125.02" y="389.76" width="5.08" height="4.64" />
            <rect x="103.99" y="397.00" width="4.62" height="4.58" />
            <rect x="111.21" y="397.00" width="4.62" height="4.58" />
            <rect x="117.82" y="397.00" width="5.16" height="4.58" />
            <rect x="125.02" y="397.00" width="5.08" height="4.58" />
          </g>
        </g>
        <text x="48" y="32" className="select-none font-mono" fontSize="20" fontWeight="700" letterSpacing="1.5">
          <tspan fill="#75714b">://</tspan>
          <tspan fill="currentColor" fontWeight="800">GSD-VIZ</tspan>
        </text>
      </svg>
    );
  }

  // Mark variant (512x512)
  return (
    <svg
      viewBox="0 0 512 512"
      width={size}
      height={size}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      shapeRendering="geometricPrecision"
      role="img"
      aria-label={props['aria-label'] || 'GSD-VIZ Brand Mark'}
      {...props}
    >
      <path d="M32,61.1L107.27,61.1L198.54,319.95L288.94,61.39L359.06,61.57L235.01,401.16L157.52,401.16L32,61.1Z" fill="#302f2d" />
      <path d="M391.82,94L372.25,94L253.69,418.32L272.9,418.32L391.82,94Z" fill="#302c2b" />
      <path d="M60.33,94.65L135.59,94.65L229.93,353.99L321.36,93.91L391.48,94.09L266.41,435.24L188.92,435.24L60.33,94.65Z" fill="#cf5030" />
      <path d="M145.97,94.51L213.54,94.51L245.51,186.15L212.08,281.76L145.97,94.51Z" fill="#cd4a2e" />
      <path d="M135.71,94.51L206.77,296.4L198.74,318.79L119.26,94.57L135.71,94.51Z" fill="#cd4a2e" stroke="#cd4a2e" strokeWidth={0.5} />
      <path d="M450.2,94L391.67,94L272.53,418.32L330.92,418.32L450.2,94Z" fill="#4e472b" />
      <path d="M437.02,127.53L480,128.32L362.73,452.17L286.08,452.17L273.65,418.35L330.49,418.35L437.02,127.53Z" fill="#75714b" />
      <g fill="#75714b">
        <rect x="103.99" y="375.75" width="4.62" height="4.64" />
        <rect x="111.21" y="375.75" width="4.62" height="4.64" />
        <rect x="117.82" y="375.75" width="5.12" height="4.64" />
        <rect x="125.02" y="375.75" width="5.08" height="4.64" />
        <rect x="103.99" y="383.00" width="4.62" height="4.58" />
        <rect x="111.21" y="383.00" width="4.62" height="4.58" />
        <rect x="117.82" y="383.00" width="5.16" height="4.58" />
        <rect x="125.02" y="383.00" width="5.08" height="4.58" />
        <rect x="103.99" y="389.76" width="4.62" height="4.64" />
        <rect x="111.21" y="389.76" width="4.62" height="4.64" />
        <rect x="117.82" y="389.76" width="5.12" height="4.64" />
        <rect x="125.02" y="389.76" width="5.08" height="4.64" />
        <rect x="103.99" y="397.00" width="4.62" height="4.58" />
        <rect x="111.21" y="397.00" width="4.62" height="4.58" />
        <rect x="117.82" y="397.00" width="5.16" height="4.58" />
        <rect x="125.02" y="397.00" width="5.08" height="4.58" />
      </g>
    </svg>
  );
};

export default BrandIcon;
