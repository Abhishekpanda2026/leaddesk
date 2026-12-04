import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';
import {
  renderTemplateBody,
  type TemplateName,
} from '@/lib/whatsapp/templates';
import type {
  SendTemplateContext,
  SendTemplateResult,
  WhatsAppProvider,
} from '@/lib/whatsapp/types';

export class MockProvider implements WhatsAppProvider {
  readonly name = 'mock' as const;

  async sendTemplate(
    to: string,
    templateName: TemplateName,
    params: string[],
    context?: SendTemplateContext
  ): Promise<SendTemplateResult> {
    const body = renderTemplateBody(templateName, params);

    if (context?.tenantId) {
      try {
        const admin = createAdminClient();
        const { error } = await admin.from('message_logs').insert({
          tenant_id: context.tenantId,
          lead_id: context.leadId ?? null,
          to_number: to,
          template: templateName,
          body,
          provider: this.name,
          status: 'mocked',
          error: null,
        });

        if (error) {
          console.error('[MockProvider] failed to insert message_logs:', error);
        }
      } catch (err) {
        console.error('[MockProvider] unexpected error writing message_logs:', err);
      }
    }

    return {
      ok: true,
      provider: this.name,
      status: 'mocked',
    };
  }
}
