'use client';

import { useEffect, useRef } from 'react';
import { markDemoStorySeenAction } from '@/actions/story';
import { StoryPlayer } from '@/components/story/StoryPlayer';

interface DemoStoryModalProps {
  open: boolean;
  onClose: () => void;
  isDemoTenant?: boolean;
  markSeenOnOpen?: boolean;
}

export function DemoStoryModal({
  open,
  onClose,
  isDemoTenant = false,
  markSeenOnOpen = false,
}: DemoStoryModalProps) {
  const markedRef = useRef(false);

  useEffect(() => {
    if (open && markSeenOnOpen && !markedRef.current) {
      markedRef.current = true;
      void markDemoStorySeenAction();
    }
  }, [open, markSeenOnOpen]);

  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="LeadDesk Story"
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/75 p-2 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="my-auto w-full max-w-4xl">
        <StoryPlayer
          isDemoTenant={isDemoTenant}
          isLoggedInApp
          onClose={onClose}
        />
      </div>
    </div>
  );
}
