'use client';

import type { ReactNode } from 'react';
import { cn } from 'cn';

interface PhoneFrameProps {
  title?: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
  screenClassName?: string;
}

export function PhoneFrame({
  title = '9:41',
  subtitle = '4G',
  children,
  className,
  screenClassName,
}: PhoneFrameProps) {
  return (
    <div
      className={cn(
        'relative mx-auto w-full max-w-[292px] rounded-[2rem] border-[5px] border-zinc-800 bg-zinc-900 p-1.5 shadow-2xl shadow-black/25',
        className
      )}
    >
      {/* Top speaker notch */}
      <div className="mx-auto mb-1 flex h-4 w-24 items-center justify-center rounded-full bg-zinc-950">
        <span className="h-1 w-8 rounded-full bg-zinc-700" />
      </div>

      {/* Screen */}
      <div
        className={cn(
          'relative flex h-[360px] flex-col overflow-hidden rounded-[1.45rem] bg-white text-zinc-900 sm:h-[390px]',
          screenClassName
        )}
      >
        {/* Status bar */}
        <div className="flex items-center justify-between border-b border-zinc-100 bg-zinc-50/80 px-3.5 py-1.5 text-[10px] font-semibold text-zinc-500">
          <span>{title}</span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
            {subtitle}
          </span>
        </div>

        {/* Scene body */}
        <div className="relative flex-1 overflow-hidden">{children}</div>
      </div>

      {/* Home bar */}
      <div className="mx-auto mt-1.5 h-1 w-20 rounded-full bg-zinc-700" />
    </div>
  );
}
