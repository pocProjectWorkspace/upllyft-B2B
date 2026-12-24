'use client';

import { forwardRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input, type InputProps } from '@upllyft-b2b/ui';

/** The shared Input with a show/hide toggle, for every password field. */
export const PasswordInput = forwardRef<
  HTMLInputElement,
  Omit<InputProps, 'type'>
>(function PasswordInput({ className = '', ...props }, ref) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input
        ref={ref}
        type={visible ? 'text' : 'password'}
        className={`pr-11 ${className}`}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className={`absolute right-3.5 ${props.label ? 'top-[2.35rem]' : 'top-1/2 -translate-y-1/2'} text-gray-400 hover:text-gray-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 rounded transition-colors`}
      >
        {visible ? (
          <EyeOff className="w-[18px] h-[18px]" aria-hidden="true" />
        ) : (
          <Eye className="w-[18px] h-[18px]" aria-hidden="true" />
        )}
      </button>
    </div>
  );
});
