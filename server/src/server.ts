import app from './app';
import { env } from './config/env';
import { prisma } from './config/database';

function start() {
  app.listen(env.PORT, () => {
    console.log(`FurniHome API server listening on http://localhost:${env.PORT}/api/v1`);
    console.log(`Swagger Docs available at http://localhost:${env.PORT}/api-docs`);
  });

  prisma
    .$connect()
    .then(() => {
      console.log('PostgreSQL connected via Prisma');
    })
    .catch((err) => {
      console.warn(
        'Warning: PostgreSQL connection failed on startup. Check DATABASE_URL / Docker PostgreSQL.',
        err instanceof Error ? err.message : err
      );
    });
}

start();
