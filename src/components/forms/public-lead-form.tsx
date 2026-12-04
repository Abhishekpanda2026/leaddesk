'use client';

import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { dict } from '@/lib/i18n';

interface PublicLeadFormProps {
  intakeKey: string;
  tenantName: string;
  defaultSource: string;
  defaultCampaign: string;
  defaultCourse: string;
}

export function PublicLeadForm({
  intakeKey,
  tenantName,
  defaultSource,
  defaultCampaign,
  defaultCourse,
}: PublicLeadFormProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [course, setCourse] = useState(defaultCourse);
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});

    try {
      const res = await fetch(`/api/intake/${encodeURIComponent(intakeKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          phone,
          course_interest: course,
          source: defaultSource,
          campaign: defaultCampaign,
          _hp: honeypot,
        }),
      });

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        fieldErrors?: Record<string, string>;
      } | null;

      if (!res.ok || !data?.ok) {
        setError(data?.error || 'Could not submit your enquiry. Please try again.');
        if (data?.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        return;
      }

      setSubmitted(true);
      setName('');
      setPhone('');
      setCourse(defaultCourse);
    } catch {
      setError('Network error. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="space-y-4 py-4 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600">
          <CheckCircle2 className="size-6" />
        </div>
        <div className="space-y-1">
          <h2 className="text-xl font-bold">{dict.publicForm.thankYouTitle}</h2>
          <p className="text-sm text-muted-foreground">
            {dict.publicForm.thankYouBody}
          </p>
          <p className="text-xs font-medium text-muted-foreground">
            {tenantName}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => setSubmitted(false)}
          className="h-11 w-full sm:w-auto sm:px-6"
        >
          {dict.publicForm.submitAnother}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          {error}
        </div>
      ) : null}

      {/* Honeypot field hidden from real visitors */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website_url">Website</label>
        <input
          id="website_url"
          name="_hp"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="enquiry_name">{dict.publicForm.nameLabel} *</Label>
        <Input
          id="enquiry_name"
          name="name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={dict.publicForm.namePlaceholder}
          className="h-12 text-base"
          aria-invalid={Boolean(fieldErrors.name)}
        />
        {fieldErrors.name ? (
          <p className="text-xs text-destructive">{fieldErrors.name}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="enquiry_phone">{dict.publicForm.phoneLabel} *</Label>
        <Input
          id="enquiry_phone"
          name="phone"
          type="tel"
          inputMode="tel"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder={dict.publicForm.phonePlaceholder}
          className="h-12 text-base"
          aria-invalid={Boolean(fieldErrors.phone)}
        />
        {fieldErrors.phone ? (
          <p className="text-xs text-destructive">{fieldErrors.phone}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="enquiry_course">{dict.publicForm.courseLabel}</Label>
        <Input
          id="enquiry_course"
          name="course_interest"
          value={course}
          onChange={(e) => setCourse(e.target.value)}
          placeholder={dict.publicForm.coursePlaceholder}
          className="h-12 text-base"
        />
      </div>

      <Button
        type="submit"
        disabled={submitting}
        className="h-12 w-full text-base font-semibold"
      >
        {submitting ? dict.publicForm.submitting : dict.publicForm.submitButton}
      </Button>
    </form>
  );
}
