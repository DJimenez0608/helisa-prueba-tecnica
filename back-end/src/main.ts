import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import {
  SWAGGER_PATH,
  setupSwagger,
} from './shared/infrastructure/http/swagger.setup.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  setupSwagger(app);

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  Logger.log(
    `Swagger disponible en http://localhost:${port}/${SWAGGER_PATH}`,
    'Bootstrap',
  );
}
await bootstrap();
