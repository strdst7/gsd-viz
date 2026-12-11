// Content Security Policy (CSP) directives for production Fastify Helmet
// Permitting Web Workers, SSE streams, WebGL canvas, and Vite frontend bundles

export const PRODUCTION_CSP_DIRECTIVES = {
  defaultSrc: ["'self'"],
  scriptSrc: ["'self'", "'unsafe-inline'"], // Vite client scripts and bundles
  styleSrc: ["'self'", "'unsafe-inline'"], // Tailwind CSS & UI dynamic styles
  connectSrc: ["'self'", 'ws:', 'wss:'], // SSE event streams and WebSockets
  imgSrc: ["'self'", 'data:', 'blob:'], // SVG icons, canvas snapshots, data URLs
  workerSrc: ["'self'", 'blob:'], // Force simulation 3D physics Web Workers
  fontSrc: ["'self'", 'data:'],
  objectSrc: ["'none'"],
  frameAncestors: ["'none'"],
  upgradeInsecureRequests: [],
};
