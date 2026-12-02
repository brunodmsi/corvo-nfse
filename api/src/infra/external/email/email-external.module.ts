import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EMAIL_PROVIDER, type EmailProvider } from './email-provider';
import { MillionSendEmailProvider } from './mmsend-email.provider';
import { SmtpEmailProvider } from './smtp-email.provider';

@Global()
@Module({
  providers: [
    {
      provide: EMAIL_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService): EmailProvider =>
        config.get('EMAIL_PROVIDER') === 'smtp'
          ? new SmtpEmailProvider(config)
          : new MillionSendEmailProvider(config),
    },
  ],
  exports: [EMAIL_PROVIDER],
})
export class EmailExternalModule {}
