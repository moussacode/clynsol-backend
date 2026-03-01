import { Injectable } from '@nestjs/common';
import { Resend } from 'resend';

@Injectable()
export class MailerService {
  private readonly mailer: Resend;
  private readonly fromEmail = 'Acme <onboarding@resend.dev>';

  constructor() {
    this.mailer = new Resend(process.env.RESEND_API_KEY);
  }

  async sendCreatedAccountEmail({
    recipient,
    name,
  }: {
    recipient: string;
    name: string;
  }) {
    const { data, error } = await this.mailer.emails.send({
      from: this.fromEmail,
      to: [recipient],
      subject: 'Bienvenue sur notre plateforme',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Bienvenue ${name} !</h2>
          <p>Votre compte a été créé avec succès.</p>
          <p>Vous pouvez maintenant vous connecter et profiter de tous nos services.</p>
          <br>
          <p>Cordialement,<br>L'équipe Clynsol</p>
        </div>
      `,
    });

    if (error) {
      console.error('Error sending welcome email:', error);
      throw new Error('Failed to send welcome email');
    }

    return data;
  }

  async sendPasswordResetEmail({
    recipient,
    name,
    resetToken,
  }: {
    recipient: string;
    name: string;
    resetToken: string;
  }) {
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;

    const { data, error } = await this.mailer.emails.send({
      from: this.fromEmail,
      to: [recipient],
      subject: 'Réinitialisation de votre mot de passe',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Bonjour ${name},</h2>
          <p>Vous avez demandé la réinitialisation de votre mot de passe.</p>
          <p>Cliquez sur le bouton ci-dessous pour créer un nouveau mot de passe :</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" 
               style="background-color: #4CAF50; 
                      color: white; 
                      padding: 12px 24px; 
                      text-decoration: none; 
                      border-radius: 4px;
                      display: inline-block;">
              Réinitialiser mon mot de passe
            </a>
          </div>
          <p style="color: #666; font-size: 14px;">
            Ce lien est valable pendant 1 heure.
          </p>
          <p style="color: #666; font-size: 14px;">
            Si vous n'avez pas demandé cette réinitialisation, ignorez cet email.
          </p>
          <br>
          <p>Cordialement,<br>L'équipe Clynsol</p>
        </div>
      `,
    });

    if (error) {
      console.error('Error sending password reset email:', error);
      throw new Error('Failed to send password reset email');
    }

    return data;
  }

  async sendPasswordChangedEmail({
    recipient,
    name,
  }: {
    recipient: string;
    name: string;
  }) {
    const { data, error } = await this.mailer.emails.send({
      from: this.fromEmail,
      to: [recipient],
      subject: 'Votre mot de passe a été modifié',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Bonjour ${name},</h2>
          <p>Votre mot de passe a été modifié avec succès.</p>
          <p style="color: #666; font-size: 14px;">
            Si vous n'êtes pas à l'origine de cette modification, 
            contactez-nous immédiatement.
          </p>
          <br>
          <p>Cordialement,<br>L'équipe Clynsol</p>
        </div>
      `,
    });

    if (error) {
      console.error('Error sending password changed email:', error);
      throw new Error('Failed to send password changed email');
    }

    return data;
  }
}
import { Module } from '@nestjs/common';
@Module({
  providers: [MailerService],
  exports: [MailerService],
})
export class MailerModule {}
