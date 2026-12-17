import { createApp } from '../server.ts';

let appPromise: ReturnType<typeof createApp> | undefined;

export default async function handler(req: any, res: any) {
  try {
    appPromise ??= createApp();
    const app = await appPromise;
    return app(req, res);
  } catch (error) {
    console.error('[NicheHaven API] Failed to initialize Express app:', error);
    if (!res.headersSent) {
      return res.status(500).json({
        error: 'NicheHaven API failed to initialize.',
        detail: error instanceof Error ? error.message : 'Unknown server error.',
      });
    }
    return res.end();
  }
}

// Express needs access to the raw request stream for express.json().
export const config = {
  api: {
    bodyParser: false,
  },
};
