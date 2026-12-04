'use client';

import { useActionState, useEffect, useRef, useState, useTransition } from 'react';
import { Trash2, UserPlus } from 'lucide-react';
import {
  createStaffAction,
  removeStaffAction,
  type CreateStaffActionState,
} from '@/actions/staff';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { dict } from '@/lib/i18n';

export interface StaffMemberItem {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  created_at: string;
}

interface StaffManagerProps {
  staff: StaffMemberItem[];
}

const initialCreateState: CreateStaffActionState = {};

function StaffRow({
  member,
  onError,
}: {
  member: StaffMemberItem;
  onError: (message: string | null) => void;
}) {
  const [isPending, startTransition] = useTransition();

  function handleRemove() {
    onError(null);
    const formData = new FormData();
    formData.set('staff_id', member.id);

    startTransition(async () => {
      const result = await removeStaffAction(formData);
      if (result.error) {
        onError(result.error);
      }
    });
  }

  return (
    <li className="flex flex-col gap-3 rounded-lg border bg-background p-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-0.5">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-medium">{member.full_name}</p>
          <Badge variant="secondary">{dict.settings.roleStaff}</Badge>
        </div>
        {member.email ? (
          <p className="truncate text-xs text-muted-foreground">{member.email}</p>
        ) : null}
        {member.phone ? (
          <p className="text-xs text-muted-foreground">{member.phone}</p>
        ) : null}
      </div>

      <Button
        type="button"
        variant="destructive"
        size="sm"
        disabled={isPending}
        onClick={handleRemove}
        className="h-9 w-full sm:w-auto"
      >
        <Trash2 className="size-4" />
        <span>{isPending ? dict.common.removing : dict.common.remove}</span>
      </Button>
    </li>
  );
}

export function StaffManager({ staff }: StaffManagerProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [state, formAction, isPending] = useActionState(
    createStaffAction,
    initialCreateState
  );

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{dict.settings.staffSectionTitle}</CardTitle>
        <CardDescription>{dict.settings.staffSectionDesc}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {removeError ? (
          <div
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
          >
            {removeError}
          </div>
        ) : null}

        {staff.length === 0 ? (
          <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
            {dict.settings.noStaffYet}
          </p>
        ) : (
          <ul className="space-y-2.5">
            {staff.map((member) => (
              <StaffRow
                key={member.id}
                member={member}
                onError={setRemoveError}
              />
            ))}
          </ul>
        )}

        <div className="border-t pt-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <UserPlus className="size-4" />
            <span>{dict.settings.addStaffTitle}</span>
          </h3>

          <form ref={formRef} action={formAction} className="space-y-4">
            {state.error ? (
              <div
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
              >
                {state.error}
              </div>
            ) : null}

            {state.success && state.message ? (
              <div
                role="status"
                className={`space-y-1.5 rounded-lg border px-3.5 py-2.5 text-sm ${
                  state.emailSent === false
                    ? 'border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-300'
                    : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                }`}
              >
                <p className="font-medium">{state.message}</p>
                {state.credentials ? (
                  <div className="space-y-0.5 text-xs">
                    <p>Login URL: {state.credentials.loginUrl}</p>
                    <p>Email: {state.credentials.email}</p>
                    <p>
                      Password:{' '}
                      <code className="font-mono font-semibold">
                        {state.credentials.password}
                      </code>
                    </p>
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="staff_full_name">
                  {dict.settings.fullNameLabel}
                </Label>
                <Input
                  id="staff_full_name"
                  name="full_name"
                  required
                  placeholder="Priya Sharma"
                  className="h-11 text-base"
                  aria-invalid={Boolean(state.fieldErrors?.full_name)}
                />
                {state.fieldErrors?.full_name ? (
                  <p className="text-xs text-destructive">
                    {state.fieldErrors.full_name}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="staff_email">{dict.settings.emailLabel}</Label>
                <Input
                  id="staff_email"
                  name="email"
                  type="email"
                  required
                  placeholder="priya@institute.com"
                  className="h-11 text-base"
                  aria-invalid={Boolean(state.fieldErrors?.email)}
                />
                {state.fieldErrors?.email ? (
                  <p className="text-xs text-destructive">
                    {state.fieldErrors.email}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="staff_password">
                  {dict.settings.passwordLabel}
                </Label>
                <Input
                  id="staff_password"
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  placeholder="At least 8 characters"
                  className="h-11 text-base"
                  aria-invalid={Boolean(state.fieldErrors?.password)}
                />
                {state.fieldErrors?.password ? (
                  <p className="text-xs text-destructive">
                    {state.fieldErrors.password}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="staff_phone">
                  {dict.settings.phoneOptionalLabel}
                </Label>
                <Input
                  id="staff_phone"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  placeholder="9876543210"
                  className="h-11 text-base"
                  aria-invalid={Boolean(state.fieldErrors?.phone)}
                />
                {state.fieldErrors?.phone ? (
                  <p className="text-xs text-destructive">
                    {state.fieldErrors.phone}
                  </p>
                ) : null}
              </div>
            </div>

            <Button
              type="submit"
              disabled={isPending}
              className="h-11 w-full sm:w-auto sm:px-6"
            >
              {isPending
                ? dict.settings.addingStaff
                : dict.settings.addStaffButton}
            </Button>
          </form>
        </div>
      </CardContent>
    </Card>
  );
}
