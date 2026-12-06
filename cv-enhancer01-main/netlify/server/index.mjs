// Netlify Server entry point: runs the existing Express app (server/index.js)
// as a long-running Node.js server on Netlify. Static files in public/ are
// served by the CDN first; every other request (/api/*, /register, etc.)
// reaches Express.
import app from "../../server/index.js";

export const config = {
  // Express reads these HTML files from disk with res.sendFile().
  includedFiles: ["../../public/**"],
};

export default app;
