'use client';

import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { dict } from '@/lib/i18n';

interface ConnectLeadSourcesProps {
  intakeKey: string;
  tenantName: string;
  appUrl: string;
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleCopy}
      aria-label={label}
      className="h-9 shrink-0 px-3"
    >
      {copied ? (
        <>
          <Check className="size-3.5 text-emerald-600" />
          <span>{dict.connectSources.copied}</span>
        </>
      ) : (
        <>
          <Copy className="size-3.5" />
          <span>{dict.connectSources.copy}</span>
        </>
      )}
    </Button>
  );
}

export function ConnectLeadSources({
  intakeKey,
  tenantName,
  appUrl,
}: ConnectLeadSourcesProps) {
  const baseUrl = appUrl.replace(/\/+$/, '');
  const formUrl = `${baseUrl}/f/${intakeKey}`;
  const endpointUrl = `${baseUrl}/api/intake/${intakeKey}`;

  const embedSnippet = `<form id="leaddesk-form" style="max-width:420px;font-family:sans-serif">
  <h3>Enquire with ${tenantName}</h3>
  <input type="text" name="_hp" style="display:none" tabindex="-1" autocomplete="off" />
  <input type="text" name="name" placeholder="Full name" required style="display:block;width:100%;padding:10px;margin:8px 0" />
  <input type="tel" name="phone" placeholder="Phone / WhatsApp" required style="display:block;width:100%;padding:10px;margin:8px 0" />
  <input type="text" name="course_interest" placeholder="Course interested in" style="display:block;width:100%;padding:10px;margin:8px 0" />
  <input type="hidden" name="source" value="landing_page" />
  <button type="submit" style="width:100%;padding:12px;font-weight:600">Request a callback</button>
  <p id="leaddesk-msg" style="margin-top:8px;font-size:14px"></p>
</form>
<script>
document.getElementById('leaddesk-form').addEventListener('submit', async function (e) {
  e.preventDefault();
  var form = e.target;
  var msg = document.getElementById('leaddesk-msg');
  var body = Object.fromEntries(new FormData(form).entries());
  var res = await fetch('${endpointUrl}', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  var data = await res.json();
  msg.textContent = data.ok ? 'Thank you! We will call you shortly.' : (data.error || 'Please check your details.');
  if (data.ok) form.reset();
});
</script>`;

  const curlSnippet = `curl -X POST "${endpointUrl}" \\
  -H "Content-Type: application/json" \\
  -d '{"name":"Aarav Sharma","phone":"9876543210","course_interest":"NEET 2027","source":"landing_page","campaign":"summer-ad"}'`;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{dict.connectSources.title}</CardTitle>
        <CardDescription>{dict.connectSources.desc}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* 1. Hosted form link */}
        <div className="space-y-1.5">
          <p className="text-sm font-medium">
            {dict.connectSources.hostedFormLabel}
          </p>
          <p className="text-xs text-muted-foreground">
            {dict.connectSources.hostedFormHint}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <code className="flex-1 overflow-x-auto rounded-lg border bg-muted/40 px-3 py-2 text-xs">
              {formUrl}
            </code>
            <div className="flex items-center gap-2">
              <CopyButton value={formUrl} label="Copy hosted form link" />
              <a
                href={`/f/${intakeKey}`}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({
                  variant: 'outline',
                  size: 'sm',
                  className: 'h-9 px-3',
                })}
              >
                <ExternalLink className="size-3.5" />
                <span>{dict.connectSources.openForm}</span>
              </a>
            </div>
          </div>
        </div>

        {/* 2. HTML embed snippet */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium">
                {dict.connectSources.embedLabel}
              </p>
              <p className="text-xs text-muted-foreground">
                {dict.connectSources.embedHint}
              </p>
            </div>
            <CopyButton value={embedSnippet} label="Copy HTML embed snippet" />
          </div>
          <pre className="max-h-48 overflow-auto rounded-lg border bg-muted/40 p-3 text-xs leading-relaxed">
            <code>{embedSnippet}</code>
          </pre>
        </div>

        {/* 3. Intake endpoint + curl */}
        <div className="space-y-2">
          <p className="text-sm font-medium">
            {dict.connectSources.endpointLabel}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <code className="flex-1 overflow-x-auto rounded-lg border bg-muted/40 px-3 py-2 text-xs">
              {endpointUrl}
            </code>
            <CopyButton value={endpointUrl} label="Copy intake endpoint URL" />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <p className="text-xs font-medium text-muted-foreground">
              {dict.connectSources.curlLabel}
            </p>
            <CopyButton value={curlSnippet} label="Copy curl command" />
          </div>
          <pre className="overflow-x-auto rounded-lg border bg-muted/40 p-3 text-xs leading-relaxed">
            <code>{curlSnippet}</code>
          </pre>
        </div>
      </CardContent>
    </Card>
  );
}
