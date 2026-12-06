// Netlify Server entry point: runs the existing Express app (server/index.js)
// as a long-running Node.js server on Netlify. Static files in public/ are
// served by the CDN first; every other request reaches Express.

import fs from 'node:fs';
import path from 'node:path';

// Explicitly import dependencies so @vercel/nft traces and bundles them into the server archive.
import '@anthropic-ai/sdk';
import 'cors';
import 'dotenv';
import 'express';
import 'mammoth';
import 'multer';
import 'pdf-parse';
import 'xlsx';

// Ensure the server can locate the static public directory when res.sendFile() is called.
// In the deployed container, includedFiles ("../../public/**") are extracted to `/opt/user/public`,
// while inlined code using path.join(__dirname, '..', 'public') resolves to `/opt/user/netlify/public`.
try {
  const serverDir = import.meta.dirname || path.dirname(new URL(import.meta.url).pathname);
  const userRoot = path.resolve(serverDir, '..', '..');
  const bundlePublic = path.join(userRoot, 'public');
  const netlifyDir = path.join(userRoot, 'netlify');
  const expectedPublic = path.join(netlifyDir, 'public');

  if (fs.existsSync(bundlePublic) && !fs.existsSync(expectedPublic)) {
    if (!fs.existsSync(netlifyDir)) {
      fs.mkdirSync(netlifyDir, { recursive: true });
    }
    fs.symlinkSync(bundlePublic, expectedPublic);
  }
} catch (err) {
  // Non-fatal if filesystem operation cannot be completed
}

import app from '../../server/index.js';

export const config = {
  // Express reads these HTML files from disk with res.sendFile().
  includedFiles: ['../../public/**'],
};

export default app;
