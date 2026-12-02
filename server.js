// ------------------------------------------------------------
// VV Login - server.js
// This is the starting point of our application.
// It does 3 things:
//   1. Connects to MongoDB Atlas (our cloud database)
//   2. Serves the web pages in the "public" folder
//   3. Handles the /api/signup and /api/login requests
// ------------------------------------------------------------

// Load the secret values from the .env file into process.env
require("dotenv").config({ quiet: true });

const express = require("express");
const mongoose = require("mongoose");
const path = require("path");

const authRoutes = require("./routes/auth");

const app = express();
const PORT = process.env.PORT || 3000;

// ---------- Middleware ----------
// Lets Express read JSON data sent from the browser (req.body)
app.use(express.json());

// Serves index.html, dashboard.html, style.css etc. from the "public" folder
app.use(express.static(path.join(__dirname, "public")));

// ---------- Routes ----------
// Every route inside routes/auth.js will start with /api
// e.g. POST /api/signup and POST /api/login
app.use("/api", authRoutes);

// ---------- Connect to MongoDB, then start the server ----------
if (!process.env.MONGODB_URI) {
  console.error("❌ MONGODB_URI is missing. Did you create the .env file? (see README step 4)");
  process.exit(1);
}

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("✅ Connected to MongoDB Atlas");
    app.listen(PORT, () => {
      console.log(`🚀 VV Login is running at http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("❌ Could not connect to MongoDB:", err.message);
    process.exit(1);
  });
