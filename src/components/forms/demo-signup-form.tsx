'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { CheckCircle2 } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { dict } from '@/lib/i18n';
import {
  DEMO_BUSINESS_TYPES,
  DEMO_BUSINESS_TYPE_LABELS,
  type DemoBusinessType,
} from '@/lib/validators/demo';

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opts: { sitekey: string; callback: (token: string) => void }
      ) => string;
    };
  }
}

export function DemoSignupForm({
  turnstileSiteKey,
}: {
  turnstileSiteKey?: string;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [businessType, setBusinessType] =
    useState<DemoBusinessType>('coaching');
  const [honeypot, setHoneypot] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const turnstileRef = useRef<HTMLDivElement>(null);

  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [emailSent, setEmailSent] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!turnstileSiteKey || !turnstileRef.current) return;
    if (window.turnstile && turnstileRef.current.childElementCount === 0) {
      window.turnstile.render(turnstileRef.current, {
        sitekey: turnstileSiteKey,
        callback: (token) => setTurnstileToken(token),
      });
    }
  }, [turnstileSiteKey]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});

    try {
      const res = await fetch('/api/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          whatsapp,
          business_type: businessType,
          _hp: honeypot,
          turnstile_token: turnstileToken,
        }),
      });

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        emailSent?: boolean;
        error?: string;
        fieldErrors?: Record<string, string>;
      } | null;

      if (!res.ok || !data?.ok) {
        setError(data?.error || 'Could not create your demo. Please try again.');
        if (data?.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        return;
      }

      setEmailSent(data.emailSent !== false);
      setSuccess(true);
    } catch {
      setError('Network error. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <div className="space-y-4 py-3 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600">
          <CheckCircle2 className="size-6" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-xl font-bold">{dict.demo.successTitle}</h2>
          {emailSent ? (
            <p className="text-sm font-medium text-foreground">
              {dict.demo.successBody}
            </p>
          ) : (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-800 dark:text-amber-300">
              Account created, but the email could not be sent. Please check
              your WhatsApp or contact support for your login link.
            </p>
          )}
          <p className="text-xs leading-relaxed text-muted-foreground">
            {dict.demo.successHint}
          </p>
        </div>
        <Link
          href="/login"
          className={buttonVariants({
            className: 'h-11 w-full text-base font-semibold',
          })}
        >
          {dict.demo.goToLogin}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {turnstileSiteKey ? (
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js"
          strategy="afterInteractive"
          onLoad={() => {
            if (
              turnstileRef.current &&
              window.turnstile &&
              turnstileRef.current.childElementCount === 0
            ) {
              window.turnstile.render(turnstileRef.current, {
                sitekey: turnstileSiteKey,
                callback: (token) => setTurnstileToken(token),
              });
            }
          }}
        />
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          {error}
        </div>
      ) : null}

      {/* Honeypot */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="demo_hp">Website</label>
        <input
          id="demo_hp"
          name="_hp"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="demo_name">{dict.demo.nameLabel} *</Label>
        <Input
          id="demo_name"
          name="name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={dict.demo.namePlaceholder}
          className="h-11 text-base"
          aria-invalid={Boolean(fieldErrors.name)}
        />
        {fieldErrors.name ? (
          <p className="text-xs text-destructive">{fieldErrors.name}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="demo_email">{dict.demo.emailLabel} *</Label>
        <Input
          id="demo_email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={dict.demo.emailPlaceholder}
          className="h-11 text-base"
          aria-invalid={Boolean(fieldErrors.email)}
        />
        {fieldErrors.email ? (
          <p className="text-xs text-destructive">{fieldErrors.email}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="demo_whatsapp">{dict.demo.whatsappLabel} *</Label>
        <Input
          id="demo_whatsapp"
          name="whatsapp"
          type="tel"
          inputMode="tel"
          required
          value={whatsapp}
          onChange={(e) => setWhatsapp(e.target.value)}
          placeholder={dict.demo.whatsappPlaceholder}
          className="h-11 text-base"
          aria-invalid={Boolean(fieldErrors.whatsapp)}
        />
        {fieldErrors.whatsapp ? (
          <p className="text-xs text-destructive">{fieldErrors.whatsapp}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="demo_business_type">
          {dict.demo.businessTypeLabel}
        </Label>
        <select
          id="demo_business_type"
          name="business_type"
          value={businessType}
          onChange={(e) =>
            setBusinessType(e.target.value as DemoBusinessType)
          }
          className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base outline-none focus:border-ring focus:ring-3 focus:ring-ring/50"
        >
          {DEMO_BUSINESS_TYPES.map((type) => (
            <option key={type} value={type}>
              {DEMO_BUSINESS_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </div>

      {turnstileSiteKey ? (
        <div ref={turnstileRef} className="pt-1" />
      ) : null}

      <Button
        type="submit"
        disabled={submitting}
        className="h-12 w-full text-base font-semibold"
      >
        {submitting ? dict.demo.submitting : dict.demo.submitButton}
      </Button>

      <p className="text-center text-xs text-muted-foreground">
        Already have a LeadDesk account?{' '}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
