import { env } from './config/env';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { connection, prisma } from './DB/conection';
import routerhandellar from './utils/router-handrller.utils';
import { UPLOAD_DIR } from './Middleware/upload.middleware';

const bootstrab = (): void => {
    const app = express();

    if (env.NODE_ENV === 'production') {
        app.set('trust proxy', 1);
    }
    app.disable('x-powered-by');
    app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
    app.use(
        cors({
            origin:
                env.CORS_ORIGINS === '*'
                    ? true
                    : env.CORS_ORIGINS.split(',').map((origin) => origin.trim()),
        }),
    );
    app.use(express.json({ limit: '1mb' }));

    app.use('/uploads', express.static(UPLOAD_DIR));


    app.get('/health', (_req, res) => {
        res.json({ status: 'ok', uptimeSeconds: Math.round(process.uptime()) });
    });

    connection()
        .then(() => {
            routerhandellar(app)
            const server = app.listen(env.PORT, () => {
                console.info(`Server listening on port ${env.PORT} (${env.NODE_ENV})`);
            });
            const shutdown = (signal: string): void => {
                console.info(`${signal} received, closing the server`);
                server.close(() => {
                    void prisma.$disconnect().finally(() => process.exit(0));
                });
                setTimeout(() => process.exit(1), 10_000).unref();
            };

            process.on('SIGINT', () => shutdown('SIGINT'));
            process.on('SIGTERM', () => shutdown('SIGTERM'));
        })
        .catch((error: Error) => {
            console.error('Database connection failed, stopping:', error.message);
            process.exit(1);
        });
};

export default bootstrab;