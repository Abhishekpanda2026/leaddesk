import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';
import {
  getTemplateConfig,
  renderTemplateBody,
  type TemplateName,
} from '@/lib/whatsapp/templates';
import type {
  SendTemplateContext,
  SendTemplateResult,
  WhatsAppProvider,
} from '@/lib/whatsapp/types';

interface CloudApiOptions {
  token: string;
  phoneId: string;
}

function normalizeWhatsAppDigits(to: string): string {
  const digits = to.replace(/\D/g, '');
  return digits.length === 10 ? `91${digits}` : digits;
}

export class CloudApiProvider implements WhatsAppProvider {
  readonly name = 'cloud' as const;
  private readonly token: string;
  private readonly phoneId: string;

  constructor(options: CloudApiOptions) {
    this.token = options.token;
    this.phoneId = options.phoneId;
  }

  private async writeMessageLog(input: {
    context?: SendTemplateContext;
    to: string;
    templateName: TemplateName;
    body: string;
    status: 'sent' | 'failed';
    error: string | null;
  }) {
    if (!input.context?.tenantId) {
      return;
    }

    try {
      const admin = createAdminClient();
      const { error } = await admin.from('message_logs').insert({
        tenant_id: input.context.tenantId,
        lead_id: input.context.leadId ?? null,
        to_number: input.to,
        template: input.templateName,
        body: input.body,
        provider: this.name,
        status: input.status,
        error: input.error,
      });

      if (error) {
        console.error('[CloudApiProvider] failed to write message_logs:', error);
      }
    } catch (err) {
      console.error(
        '[CloudApiProvider] unexpected error writing message_logs:',
        err
      );
    }
  }

  async sendTemplate(
    to: string,
    templateName: TemplateName,
    params: string[],
    context?: SendTemplateContext
  ): Promise<SendTemplateResult> {
    const template = getTemplateConfig(templateName);
    const body = renderTemplateBody(templateName, params);
    const recipientDigits = normalizeWhatsAppDigits(to);

    if (!recipientDigits) {
      const errorMsg = 'Invalid recipient phone number.';
      await this.writeMessageLog({
        context,
        to,
        templateName,
        body,
        status: 'failed',
        error: errorMsg,
      });
      return {
        ok: false,
        provider: this.name,
        status: 'failed',
        error: errorMsg,
      };
    }

    const endpoint = `https://graph.facebook.com/v21.0/${encodeURIComponent(
      this.phoneId
    )}/messages`;

    const payload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: recipientDigits,
      type: 'template',
      template: {
        name: template.name,
        language: { code: template.language },
        components:
          params.length > 0
            ? [
                {
                  type: 'body',
                  parameters: params.map((value) => ({
                    type: 'text',
                    text: value.trim() || '-',
                  })),
                },
              ]
            : undefined,
      },
    };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10_000),
      });

      const data = (await response.json().catch(() => null)) as {
        messages?: { id?: string }[];
        error?: { message?: string };
      } | null;

      if (!response.ok) {
        const errorMsg =
          data?.error?.message ||
          `WhatsApp Cloud API returned HTTP ${response.status}`;
        await this.writeMessageLog({
          context,
          to,
          templateName,
          body,
          status: 'failed',
          error: errorMsg,
        });
        return {
          ok: false,
          provider: this.name,
          status: 'failed',
          error: errorMsg,
        };
      }

      const messageId = data?.messages?.[0]?.id;
      await this.writeMessageLog({
        context,
        to,
        templateName,
        body,
        status: 'sent',
        error: null,
      });

      return {
        ok: true,
        provider: this.name,
        status: 'sent',
        messageId,
      };
    } catch (err) {
      const errorMsg =
        err instanceof Error ? err.message : 'WhatsApp Cloud API request failed.';
      await this.writeMessageLog({
        context,
        to,
        templateName,
        body,
        status: 'failed',
        error: errorMsg,
      });
      return {
        ok: false,
        provider: this.name,
        status: 'failed',
        error: errorMsg,
      };
    }
  }
}
