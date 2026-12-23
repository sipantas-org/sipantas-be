import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class BasicAuthGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Basic ')) {
      throw new UnauthorizedException('Basic authentication header is missing');
    }

    // Dekode string Base64 "username:password"
    const base64Credentials = authHeader.split(' ')[1];
    const credentials = Buffer.from(base64Credentials, 'base64').toString(
      'utf-8',
    );
    const [username, password] = credentials.split(':');

    const expectedUser = this.configService.get<string>('BASIC_AUTH_USER');
    const expectedPass = this.configService.get<string>('BASIC_AUTH_PASS');

    if (username === expectedUser && password === expectedPass) {
      // Tempelkan data identitas dasar ke request
      request['user'] = { username, role: 'system', authType: 'basic' };
      return true;
    }

    throw new UnauthorizedException('Invalid basic authentication credentials');
  }
}
