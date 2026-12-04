import type { TemplateName } from '@/lib/whatsapp/templates';

export type WhatsAppProviderName = 'mock' | 'cloud';

export interface SendTemplateContext {
  tenantId: string;
  leadId?: string | null;
}

export interface SendTemplateResult {
  ok: boolean;
  provider: WhatsAppProviderName;
  status: 'mocked' | 'sent' | 'failed';
  messageId?: string;
  error?: string;
}

export interface WhatsAppProvider {
  readonly name: WhatsAppProviderName;
  sendTemplate(
    to: string,
    templateName: TemplateName,
    params: string[],
    context?: SendTemplateContext
  ): Promise<SendTemplateResult>;
}
