import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';
import type SMTPTransport from 'nodemailer/lib/smtp-transport';
import {
  emailFrom,
  PermanentEmailError,
  type EmailProvider,
  type SendEmailInput,
  type SendEmailOutput,
} from './email-provider';
import { parseSmtpUrl } from './smtp-url';

export class SmtpEmailProvider implements EmailProvider {
  private readonly transport: Transporter<
    SMTPTransport.SentMessageInfo,
    SMTPTransport.Options
  >;
  private readonly from: string;

  constructor(config: ConfigService) {
    const url = parseSmtpUrl(config.get<string>('SMTP_URL', ''));
    if (!url) throw new Error('A valid SMTP_URL is required for SMTP');

    const secure = url.protocol === 'smtps:';
    this.transport = createTransport({
      host: url.hostname.replace(/^\[|\]$/g, ''),
      port: url.port ? Number(url.port) : secure ? 465 : 587,
      secure,
      requireTLS: !secure,
      ...(url.username && {
        auth: {
          user: decodeURIComponent(url.username),
          pass: decodeURIComponent(url.password),
        },
      }),
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 30_000,
      disableFileAccess: true,
      disableUrlAccess: true,
    });
    this.from = config.get<string>('EMAIL_FROM', 'Corvo <noreply@corvo.tech>');
  }

  async send(input: SendEmailInput): Promise<SendEmailOutput> {
    try {
      const result = await this.transport.sendMail({
        from: emailFrom(input, this.from),
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
        replyTo: input.replyTo,
        headers: input.headers,
        attachments: input.attachments?.map((attachment) => ({
          ...attachment,
          content:
            typeof attachment.content === 'string'
              ? Buffer.from(attachment.content, 'base64')
              : attachment.content,
        })),
      });
      return { id: result.messageId };
    } catch (error) {
      const { responseCode, command } = (error ?? {}) as {
        responseCode?: number;
        command?: string;
      };
      if (
        responseCode &&
        responseCode >= 500 &&
        ['RCPT TO', 'DATA'].includes(command ?? '')
      ) {
        throw new PermanentEmailError(
          'SMTP rejected the message (' + responseCode + ')',
        );
      }
      throw new Error(
        responseCode
          ? 'SMTP delivery failed (' + responseCode + ')'
          : 'SMTP delivery failed',
      );
    }
  }
}
