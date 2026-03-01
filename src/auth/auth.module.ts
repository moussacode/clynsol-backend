import { Module } from '@nestjs/common';
import 'dotenv/config';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UsersModule } from 'src/users/users.module';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { JwtStrategy } from './startegies/jwt.strategy';
import { DatabaseModule } from 'src/database/database.module';
import { MailerModule, MailerService } from 'src/mailer_service';
console.log('JWT secret env:', process.env.JWT_SECRET_KEY);
@Module({
  imports: [
    UsersModule,
    DatabaseModule,
    MailerModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.register({
      secret: process.env.JWT_SECRET_KEY,
      signOptions: { expiresIn: '24h' },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, MailerService],
})
export class AuthModule {}
