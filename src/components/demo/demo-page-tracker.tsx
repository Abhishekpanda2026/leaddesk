'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { trackDemoPageVisitAction } from '@/actions/demo';

export function DemoPageTracker() {
  const pathname = usePathname();
  const lastTrackedPathRef = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || pathname === lastTrackedPathRef.current) {
      return;
    }
    lastTrackedPathRef.current = pathname;
    void trackDemoPageVisitAction(pathname);
  }, [pathname]);

  return null;
}
