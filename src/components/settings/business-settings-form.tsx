'use client';

import { useActionState } from 'react';
import {
  updateBusinessSettingsAction,
  type BusinessSettingsActionState,
} from '@/actions/settings';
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

interface BusinessSettingsFormProps {
  initialName: string;
  initialOwnerWhatsapp: string;
}

const initialState: BusinessSettingsActionState = {};

export function BusinessSettingsForm({
  initialName,
  initialOwnerWhatsapp,
}: BusinessSettingsFormProps) {
  const [state, formAction, isPending] = useActionState(
    updateBusinessSettingsAction,
    initialState
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{dict.settings.businessSectionTitle}</CardTitle>
        <CardDescription>{dict.settings.businessSectionDesc}</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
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
              className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-700 dark:text-emerald-400"
            >
              {state.message}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="name">{dict.settings.businessNameLabel}</Label>
            <Input
              id="name"
              name="name"
              defaultValue={initialName}
              required
              className="h-11 text-base"
              aria-invalid={Boolean(state.fieldErrors?.name)}
            />
            {state.fieldErrors?.name ? (
              <p className="text-xs text-destructive">
                {state.fieldErrors.name}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="owner_whatsapp">
              {dict.settings.ownerWhatsappLabel}
            </Label>
            <Input
              id="owner_whatsapp"
              name="owner_whatsapp"
              type="tel"
              inputMode="tel"
              placeholder="+919876543210"
              defaultValue={initialOwnerWhatsapp}
              required
              className="h-11 text-base"
              aria-invalid={Boolean(state.fieldErrors?.owner_whatsapp)}
            />
            <p className="text-xs text-muted-foreground">
              {dict.settings.ownerWhatsappHint}
            </p>
            {state.fieldErrors?.owner_whatsapp ? (
              <p className="text-xs text-destructive">
                {state.fieldErrors.owner_whatsapp}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            disabled={isPending}
            className="h-11 w-full sm:w-auto sm:px-6"
          >
            {isPending ? dict.common.saving : dict.settings.saveChanges}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
