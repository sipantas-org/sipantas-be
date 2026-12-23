import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DocumentBuilder,
  SwaggerModule,
  type SwaggerCustomOptions,
} from '@nestjs/swagger';

/**
 * Opsi UI Swagger. Kredensial default (BASIC_AUTH_USER/PASS, JWT_TOKEN)
 * diisikan otomatis ke dialog Authorize untuk memudahkan pengujian.
 */
function getSwaggerCustomOptions(
  configService: ConfigService,
): SwaggerCustomOptions {
  const defaultUser = configService.get<string>('BASIC_AUTH_USER');
  const defaultPass = configService.get<string>('BASIC_AUTH_PASS');
  const defaultJwtToken = configService.get<string>('JWT_TOKEN');

  return {
    swaggerOptions: {
      persistAuthorization: true, // Menyimpan token di localStorage agar tidak hilang saat di-refresh
    },
    // Injeksi JavaScript untuk mengisi kredensial otomatis saat halaman dimuat
    customJsStr: `
      window.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => {
          if (window.ui && window.ui.authActions) {
            window.ui.authActions.authorize({
              'basic-auth': {
                name: 'basic-auth',
                schema: { type: 'http', scheme: 'basic' },
                value: {
                username: '${defaultUser}',
                password: '${defaultPass}'
              }
              },
              'bearer-auth': {
                name: 'bearer-auth',
                schema: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
                value: '${defaultJwtToken}'
              }
            });
          }
        }, 800);
      });
    `,
    jsonDocumentUrl: 'swagger/json',
  };
}

export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('SIPANTAS API')
    .setDescription('SIPANTAS API Documentation')
    .setVersion('1.0')
    .addTag('SIPANTAS')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Enter Bearer token',
        in: 'header',
      },
      'access-token',
    )
    .addBasicAuth(
      {
        type: 'http',
        scheme: 'basic',
        description: 'Enter username & password',
      },
      'basic-auth',
    )
    .build();

  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup(
    'swagger',
    app,
    documentFactory,
    getSwaggerCustomOptions(app.get(ConfigService)),
  );
}
