import React from 'react';

export interface HudBracketsProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
  className?: string;
  bracketSize?: number;
  bracketWidth?: number;
  bracketColor?: string;
  style?: React.CSSProperties;
}

export const HudBrackets: React.FC<HudBracketsProps> = ({
  children,
  className = '',
  bracketSize = 8,
  bracketWidth = 2,
  bracketColor = '#0b0c10',
  style,
  ...restProps
}) => {
  const safeSize = Math.max(4, Math.min(32, bracketSize));
  const safeWidth = Math.max(1, Math.min(8, bracketWidth));

  return (
    <div
      className={`hud-brackets relative ${className}`.trim()}
      style={style}
      {...restProps}
    >
      {/* Top-left bracket accent */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute"
        style={{
          top: -1,
          left: -1,
          width: safeSize,
          height: safeSize,
          borderTop: `${safeWidth}px solid ${bracketColor}`,
          borderLeft: `${safeWidth}px solid ${bracketColor}`,
          zIndex: 10,
        }}
      />
      {/* Bottom-right bracket accent */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute"
        style={{
          bottom: -1,
          right: -1,
          width: safeSize,
          height: safeSize,
          borderBottom: `${safeWidth}px solid ${bracketColor}`,
          borderRight: `${safeWidth}px solid ${bracketColor}`,
          zIndex: 10,
        }}
      />
      {children}
    </div>
  );
};
