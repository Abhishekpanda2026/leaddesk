'use client';

import { useFormStatus } from 'react-dom';
import { LogOut } from 'lucide-react';
import { logoutAction } from '@/actions/auth';
import { Button } from '@/components/ui/button';
import { dict } from '@/lib/i18n';

interface LogoutButtonProps {
  compact?: boolean;
  className?: string;
}

function SubmitButton({ compact }: { compact?: boolean }) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      variant="ghost"
      size={compact ? 'sm' : 'default'}
      disabled={pending}
      className={
        compact
          ? 'h-9 px-2.5 text-muted-foreground hover:text-foreground'
          : 'w-full justify-start h-10 text-muted-foreground hover:text-foreground'
      }
    >
      <LogOut className="size-4" />
      <span>{pending ? dict.common.loggingOut : dict.common.logout}</span>
    </Button>
  );
}

export function LogoutButton({ compact, className }: LogoutButtonProps) {
  return (
    <form action={logoutAction} className={className}>
      <SubmitButton compact={compact} />
    </form>
  );
}
