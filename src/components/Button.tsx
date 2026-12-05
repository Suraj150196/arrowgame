import React from 'react';
import { soundManager } from '../audio/soundManager';
import { haptics } from '../audio/haptics';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'emerald' | 'amber' | 'violet' | 'glass';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  style,
  onClick,
  children,
  ...rest
}) => {
  const sizeStyles: Record<string, React.CSSProperties> = {
    sm: { padding: '9px 14px', fontSize: 13, minHeight: 40 },
    md: { padding: '12px 20px', fontSize: 15, minHeight: 46 },
    lg: { padding: '15px 24px', fontSize: 16, minHeight: 54 },
  };

  return (
    <button
      className={`btn-3d btn-${variant} ${className}`}
      style={{
        width: fullWidth ? '100%' : undefined,
        ...sizeStyles[size],
        ...style,
      }}
      onClick={(e) => {
        soundManager.unlockAudio();
        soundManager.playButton();
        haptics.tap();
        onClick?.(e);
      }}
      {...rest}
    >
      {children}
    </button>
  );
};
