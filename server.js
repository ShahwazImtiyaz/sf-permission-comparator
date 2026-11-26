// Single source of truth is server.cjs (also what the packaged binary runs).
import { createRequire } from 'node:module';
createRequire(import.meta.url)('./server.cjs');
