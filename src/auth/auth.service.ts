import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { RegisterDto } from './dto/register.dto';
import { UsersService } from 'src/users/users.service';
import { JwtService } from '@nestjs/jwt';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { LoginDto } from './dto/login.dto';
import * as bcrypt from 'bcrypt';
import { JWTPayload } from './startegies/jwt.strategy';
import { MailerService } from 'src/mailer_service';
import { DatabaseService } from 'src/database/database.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly mailerService: MailerService,
    private readonly database: DatabaseService,
  ) {}

  async register(registerDto: RegisterDto) {
    const existingUser = await this.usersService.findByEmail(registerDto.email);

    if (existingUser) {
      throw new BadRequestException('Email already in use');
    }

    const user = await this.usersService.createUser(registerDto);
    const token = this.generateToken(user.id, user.email, user.role);
    // Envoyer l'email de bienvenue
    try {
      await this.mailerService.sendCreatedAccountEmail({
        recipient: user.email,
        name: user.name || 'Utilisateur',
      });
    } catch (error) {
      console.error('Failed to send welcome email:', error);
      // Ne pas bloquer l'inscription si l'email échoue
    }

    const { password, ...userWithoutPassword } = user;

    return {
      user: userWithoutPassword,
      access_token: token,
    };
  }
  async login(LoginDto: LoginDto) {
    const user = await this.usersService.findByEmail(LoginDto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const isPasswordValid = await bcrypt.compare(
      LoginDto.password,
      user.password,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const token = this.generateToken(user.id, user.email, user.role);
    const { password, ...userWithoutPassword } = user;
    return { user: userWithoutPassword, access_token: token };
  }

  async forgotPassword(forgotPasswordDto: ForgotPasswordDto) {
    const user = await this.usersService.findByEmail(forgotPasswordDto.email);

    // Ne pas révéler si l'email existe ou non pour des raisons de sécurité
    if (!user) {
      return {
        message:
          'Si cet email existe, un lien de réinitialisation a été envoyé.',
      };
    }

    // Générer un token sécurisé
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    // Expiration dans 1 heure
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    // Invalider les anciens tokens non utilisés
    await this.database.passwordResetToken.updateMany({
      where: {
        userId: user.id,
        used: false,
      },
      data: {
        used: true,
      },
    });

    // Créer le nouveau token
    await this.database.passwordResetToken.create({
      data: {
        token: hashedToken,
        userId: user.id,
        expiresAt,
      },
    });

    // Envoyer l'email
    try {
      await this.mailerService.sendPasswordResetEmail({
        recipient: user.email,
        name: user.name || 'Utilisateur',
        resetToken,
      });
    } catch (error) {
      console.error('Failed to send password reset email:', error);
      throw new BadRequestException('Failed to send reset email');
    }

    return {
      message: 'Si cet email existe, un lien de réinitialisation a été envoyé.',
    };
  }

  async resetPassword(resetPasswordDto: ResetPasswordDto) {
    // Hasher le token pour le comparer avec celui en base
    const hashedToken = crypto
      .createHash('sha256')
      .update(resetPasswordDto.token)
      .digest('hex');

    // Trouver le token
    const resetToken = await this.database.passwordResetToken.findUnique({
      where: {
        token: hashedToken,
      },
      include: {
        user: true,
      },
    });

    if (!resetToken) {
      throw new BadRequestException('Token invalide ou expiré');
    }

    // Vérifier si le token est déjà utilisé
    if (resetToken.used) {
      throw new BadRequestException('Ce token a déjà été utilisé');
    }

    // Vérifier si le token est expiré
    if (resetToken.expiresAt < new Date()) {
      throw new BadRequestException('Ce token a expiré');
    }

    // Hasher le nouveau mot de passe
    const hashedPassword = await bcrypt.hash(resetPasswordDto.newPassword, 10);

    // Mettre à jour le mot de passe et marquer le token comme utilisé
    await this.database.$transaction([
      this.database.user.update({
        where: { id: resetToken.userId },
        data: { password: hashedPassword },
      }),
      this.database.passwordResetToken.update({
        where: { id: resetToken.id },
        data: { used: true },
      }),
    ]);

    // Envoyer un email de confirmation
    try {
      await this.mailerService.sendPasswordChangedEmail({
        recipient: resetToken.user.email,
        name: resetToken.user.name || 'Utilisateur',
      });
    } catch (error) {
      console.error('Failed to send password changed email:', error);
      // Ne pas bloquer la réinitialisation si l'email échoue
    }

    return {
      message: 'Mot de passe réinitialisé avec succès',
    };
  }

  private generateToken(userId: number, email: string, role: string): string {
    const payload: JWTPayload = { sub: userId, email, role };
    return this.jwtService.sign(payload);
  }
}
