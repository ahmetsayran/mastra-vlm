import { getStoragePath } from '#core/storage.ts';
import { auth, authSwagger } from '#modules/auth/authentication/plugin';
import cors from '@elysiajs/cors';
import staticPlugin from '@elysiajs/static';
import swagger from '@elysiajs/swagger';
import { createSeederServer } from '@onlyjs/db/seeder/server';
import { Elysia } from 'elysia';
import { loadEnv } from './config/env';
import { handleElysiaError } from './config/error-handler';
import { prepareSwaggerConfig } from './config/swagger.config';
import { setupGracefulShutdown } from './core/graceful-shutdown';
import { ServerInstance } from './core/server-instance';
import routes, { swaggerTags } from './modules';
import { VLM_ANALYSIS_UUID_HEADER } from './modules/vlm-analyses';
import { PERMISSIONS } from './modules/auth';

loadEnv();

const seederServer = await createSeederServer({
  silent: true,
});

const app = new Elysia({
  // Websocket configuration should be set in this Elysia instance, others will be ignored
  websocket: {
    perMessageDeflate: {
      compress: 'disable',
      decompress: 'disable',
    },
    sendPings: false,
    idleTimeout: 120,
  },
})
  .use(cors({ origin: process.env.APP_URL, exposeHeaders: [VLM_ANALYSIS_UUID_HEADER] }))
  .onError(handleElysiaError)
  .use(
    staticPlugin({
      assets: getStoragePath(),
      prefix: '/storage',
    }),
  )
  .use(routes)
  .group('', (app) =>
    app.guard(authSwagger, (app) =>
      app.use(auth(PERMISSIONS.SYSTEM_ADMINISTRATION.SEED_DATA)).use(seederServer),
    ),
  );

app.listen({
  hostname: process.env.HOSTNAME || 'localhost',
  port: process.env.PORT ? parseInt(process.env.PORT) : 3000,
  // Tüm analizlerin özeti ilk metni geç ürettiği için varsayılan 30 saniye yetmez
  idleTimeout: 120,
});

if (process.env.NODE_ENV === 'development') {
  const swaggerConfig = await prepareSwaggerConfig({ tags: swaggerTags });

  app.use(swagger(swaggerConfig));
}

if (app.server) {
  ServerInstance.server = app.server;
}

console.log(
  `🦊 Elysia is running at ${app.server?.url.protocol}//${app.server?.hostname}:${app.server?.port} in ${process.env.NODE_ENV} mode`,
);

setupGracefulShutdown(app);

export type App = typeof app;
