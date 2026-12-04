export interface EmailSendInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface SendEmailOptions extends EmailSendInput {
  tenantId?: string | null;
}

export interface EmailSendResult {
  ok: boolean;
  error?: string;
  provider?: 'gmail' | 'console';
}

export interface EmailProvider {
  readonly name: 'gmail' | 'console';
  send(input: EmailSendInput): Promise<EmailSendResult>;
}
