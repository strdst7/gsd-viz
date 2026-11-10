import React from 'react';

export interface TechBorderCornersProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
  className?: string;
  topLeftChar?: string;
  bottomRightChar?: string;
  cornerClass?: string;
  style?: React.CSSProperties;
}

export const TechBorderCorners: React.FC<TechBorderCornersProps> = ({
  children,
  className = '',
  topLeftChar = '┌',
  bottomRightChar = '┘',
  cornerClass = 'text-[#777777] font-mono text-[14px] font-black',
  style,
  ...restProps
}) => {
  return (
    <div
      className={`tech-border-corners relative ${className}`.trim()}
      style={style}
      {...restProps}
    >
      {/* Top-left tick symbol */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 left-0 select-none leading-none z-10 ${cornerClass}`.trim()}
      >
        {topLeftChar}
      </span>
      {/* Bottom-right tick symbol */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-0 right-0 select-none leading-none z-10 ${cornerClass}`.trim()}
      >
        {bottomRightChar}
      </span>
      {children}
    </div>
  );
};
