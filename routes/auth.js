// ------------------------------------------------------------
// routes/auth.js
// Contains the two API routes:
//   POST /api/signup  -> create a new user
//   POST /api/login   -> check email + password
// ------------------------------------------------------------

const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

const router = express.Router();

// ===================== SIGNUP =====================
router.post("/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // 1. Check that all fields are filled
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Please fill in all fields." });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters." });
    }

    // 2. Check if the email is already registered
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ message: "This email is already registered. Please login." });
    }

    // 3. Hash (scramble) the password before saving it
    //    10 = "salt rounds" -> how strong the scrambling is
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4. Save the new user in MongoDB
    const user = await User.create({ name, email, password: hashedPassword });

    // 5. Send a success reply (never send the password back!)
    res.status(201).json({
      message: "Signup successful! You can now login.",
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

// ===================== LOGIN =====================
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Check that both fields are filled
    if (!email || !password) {
      return res.status(400).json({ message: "Please enter email and password." });
    }

    // 2. Find the user by email
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    // 3. Compare the typed password with the saved hash
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    // 4. Success!
    res.json({
      message: `Welcome back, ${user.name}!`,
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

module.exports = router;
