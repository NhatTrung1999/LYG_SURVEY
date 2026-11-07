import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Express defaults to 100kb — too small for large forms (PUT /surveys) and
  // signature answers, which are sent as base64 image data.
  app.useBodyParser('json', { limit: '10mb' });
  app.enableCors();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  const configservice = app.get(ConfigService);
  const port = configservice.get('PORT') || 3000;
  await app.listen(port);
}
bootstrap();
