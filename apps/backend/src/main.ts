import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { setupApp } from './config/app/app.config';
import { applyConsolePolicy } from './config/app/console-policy';

async function bootstrap() {
  applyConsolePolicy(process.env);
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  setupApp(app);
  await app.listen(process.env.PORT ?? 3000,'0.0.0.0');
}

bootstrap();
