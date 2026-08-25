export const logger = {
  info: (msg: string, meta?: any) => {
    console.log(`[${new Date().toISOString()}] [INFO] ${msg}`, meta ? JSON.stringify(meta) : '');
  },
  warn: (msg: string, meta?: any) => {
    console.warn(`[${new Date().toISOString()}] [WARN] ${msg}`, meta ? JSON.stringify(meta) : '');
  },
  error: (msg: string, meta?: any) => {
    console.error(`[${new Date().toISOString()}] [ERROR] ${msg}`, meta ? JSON.stringify(meta) : '');
  },
  debug: (msg: string, meta?: any) => {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[${new Date().toISOString()}] [DEBUG] ${msg}`, meta ? JSON.stringify(meta) : '');
    }
  }
};
