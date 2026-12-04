import 'server-only';

import { CloudApiProvider } from '@/lib/whatsapp/cloud-api-provider';
import { MockProvider } from '@/lib/whatsapp/mock-provider';
import type {
  WhatsAppProvider,
  WhatsAppProviderName,
} from '@/lib/whatsapp/types';

export function getActiveWhatsAppProviderMode(): WhatsAppProviderName {
  const configured = process.env.WHATSAPP_PROVIDER?.trim().toLowerCase();
  const token = process.env.WHATSAPP_TOKEN?.trim();
  const phoneId = process.env.WHATSAPP_PHONE_ID?.trim();

  if (configured === 'cloud' && token && phoneId) {
    return 'cloud';
  }
  return 'mock';
}

export function getWhatsAppProvider(): WhatsAppProvider {
  const configured = process.env.WHATSAPP_PROVIDER?.trim().toLowerCase();
  const token = process.env.WHATSAPP_TOKEN?.trim();
  const phoneId = process.env.WHATSAPP_PHONE_ID?.trim();

  if (configured === 'cloud') {
    if (token && phoneId) {
      return new CloudApiProvider({ token, phoneId });
    }
    console.warn(
      '[WhatsApp] WHATSAPP_PROVIDER=cloud is set, but WHATSAPP_TOKEN or WHATSAPP_PHONE_ID is missing. Falling back to MockProvider.'
    );
  }

  return new MockProvider();
}
