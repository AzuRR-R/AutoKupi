import { HTMLAttributes } from 'react';

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'info' | 'success' | 'warning' | 'danger';
}

export function Alert({ 
  className = '', 
  variant = 'info',
  children, 
  ...props 
}: AlertProps) {
  const variants = {
    info: 'bg-blue-50 border-blue-200 text-blue-800',
    success: 'bg-green-50 border-green-200 text-green-800',
    warning: 'bg-amber-50 border-amber-200 text-amber-800',
    danger: 'bg-red-50 border-red-200 text-red-800',
  };
  
  const icons = {
    info: 'ℹ️',
    success: '✅',
    warning: '⚠️',
    danger: '❌',
  };
  
  return (
    <div
      className={`border rounded-lg p-4 ${variants[variant]} ${className}`}
      {...props}
    >
      <div className="flex items-start">
        <span className="text-lg mr-3">{icons[variant]}</span>
        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}
