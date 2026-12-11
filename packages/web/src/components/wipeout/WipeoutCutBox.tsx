import React from 'react';

export type WipeoutCutBoxVariant = 'default' | 'active' | 'red' | 'black' | 'hud-blue' | 'tab';
export type WipeoutCutCorner = 'bottom-right' | 'top-right' | 'both';
export type WipeoutCutBoxElement = 'div' | 'button' | 'article' | 'span' | 'section';

export interface WipeoutCutBoxProps extends React.HTMLAttributes<HTMLElement> {
  as?: WipeoutCutBoxElement;
  variant?: WipeoutCutBoxVariant;
  cutCorner?: WipeoutCutCorner;
  cutSize?: number;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
}

export const WipeoutCutBox: React.FC<WipeoutCutBoxProps> = ({
  as: Component = 'div',
  variant = 'default',
  cutCorner = 'bottom-right',
  cutSize = 10,
  className = '',
  style,
  children,
  disabled,
  type,
  ...restProps
}) => {
  // Compute safe, clamped clipPath polygon geometry
  const safeCut = Math.max(0, Math.min(32, cutSize));
  let clipPath = `polygon(0 0, 100% 0, 100% calc(100% - ${safeCut}px), calc(100% - ${safeCut}px) 100%, 0 100%)`;

  if (cutCorner === 'top-right') {
    clipPath = `polygon(0 0, calc(100% - ${safeCut}px) 0, 100% ${safeCut}px, 100% 100%, 0 100%)`;
  } else if (cutCorner === 'both') {
    clipPath = `polygon(0 0, calc(100% - ${safeCut}px) 0, 100% ${safeCut}px, 100% calc(100% - ${safeCut}px), calc(100% - ${safeCut}px) 100%, 0 100%)`;
  }

  // Preset variant styles matching sample_themes/wipeout_enterprise_dashboard.html
  const variantClasses: Record<WipeoutCutBoxVariant, string> = {
    default:
      'bg-[#0b0c10] text-white hover:bg-[#ff001e] hover:text-white',
    active:
      'bg-[#ff001e] text-white shadow-[0_4px_12px_rgba(255,0,30,0.35)]',
    red:
      'bg-[#ff001e] text-white shadow-[0_4px_12px_rgba(255,0,30,0.35)]',
    black:
      'bg-[#0b0c10] text-white hover:bg-[#ff001e] hover:text-white',
    'hud-blue':
      'bg-[#002244] text-white hover:bg-[#ff001e] hover:text-white',
    tab:
      'bg-[#eceff2] text-[#0b0c10] hover:bg-[#ff001e] hover:text-white',
  };

  const selectedVariantClass = variantClasses[variant] || variantClasses.default;
  const cutBoxBaseClass = cutCorner === 'top-right' ? 'wo-cut-box-top' : 'wo-cut-box';

  const combinedStyle: React.CSSProperties = {
    clipPath,
    ...style,
  };

  const extraProps: Record<string, unknown> = {};
  if (Component === 'button') {
    extraProps.type = type || 'button';
    extraProps.disabled = disabled;
  }

  return (
    <Component
      style={combinedStyle}
      className={`${cutBoxBaseClass} ${selectedVariantClass} ${className}`.trim()}
      {...extraProps}
      {...restProps}
    >
      {children}
    </Component>
  );
};
