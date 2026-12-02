// ------------------------------------------------------------
// VV Login - server.ts
// This is the starting point of our application.
// It does 4 things:
//   1. Connects to MongoDB Atlas (our cloud database)
//   2. Serves the web pages in the "public" folder
//   3. Turns our browser TypeScript (client/*.ts) into JavaScript
//   4. Handles the /api/signup and /api/login requests
// ------------------------------------------------------------

// NOTE: Bun automatically reads the .env file, so values like
// process.env.MONGODB_URI are ready to use. No extra package needed!

import express from "express";
import mongoose from "mongoose";
import path from "path";

import authRoutes from "./routes/auth";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// ---------- Middleware ----------
// Lets Express read JSON data sent from the browser (req.body)
app.use(express.json());

// Serves index.html, dashboard.html, style.css from the "public" folder
app.use(express.static(path.join(import.meta.dir, "public")));

// ---------- Browser code ----------
// Browsers can only run JavaScript, not TypeScript.
// When a page asks for /js/login.js, Bun.build converts client/login.ts
// into JavaScript on the spot and we send that back.
const clientFiles = ["login", "dashboard"]; // only these files can be requested

app.get("/js/:file.js", async (req, res) => {
  const file = req.params.file;
  if (!clientFiles.includes(file)) {
    res.sendStatus(404);
    return;
  }

  const result = await Bun.build({
    entrypoints: [path.join(import.meta.dir, "client", `${file}.ts`)],
  });
  const output = result.outputs[0];
  if (!result.success || !output) {
    console.error(result.logs);
    res.status(500).send("// Build failed - check the server terminal");
    return;
  }

  res.type("application/javascript").send(await output.text());
});

// ---------- API routes ----------
// Every route inside routes/auth.ts will start with /api
// e.g. POST /api/signup and POST /api/login
app.use("/api", authRoutes);

// ---------- Connect to MongoDB, then start the server ----------
const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  console.error("❌ MONGODB_URI is missing. Did you create the .env file? (see README step 4)");
  process.exit(1);
}

try {
  await mongoose.connect(mongoUri);
  console.log("✅ Connected to MongoDB Atlas");
  app.listen(PORT, () => {
    console.log(`🚀 VV Login is running at http://localhost:${PORT}`);
  });
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  console.error("❌ Could not connect to MongoDB:", message);
  process.exit(1);
}
