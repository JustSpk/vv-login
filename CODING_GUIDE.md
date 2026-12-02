# VV Login: Step-by-Step Coding Guide

This guide walks you through **writing the whole VV Login project yourself**, one file at a time.
After each part there is a **✅ Checkpoint**, a quick test that shows your code works before you move on.

> 📘 **Before you start:** complete Steps 1 and 2 of [README.md](README.md): install **Bun** and **VS Code**, and create your **MongoDB Atlas** database. Keep your connection string ready.

---

## 🗺️ What we're building

A website where users can **sign up**, **log in**, see a **dashboard** and **log out**. User accounts are saved in **MongoDB Atlas**.

```
 Browser                         Our server (Bun + Express)            MongoDB Atlas
 ───────                         ──────────────────────────            ─────────────
 index.html  ── POST /api/signup ──▶ routes/auth.ts ── save user ────▶  users
 (login.ts)  ── POST /api/login  ──▶ routes/auth.ts ── find user ────▶  users
 dashboard.html  ◀── "Welcome back!" + user info
```

### The order we'll write the files in

We build from the **inside out**: first the server and database, then the API, and the web pages last.

| Part | File(s) | What it does |
|------|---------|--------------|
| 1 | `package.json`, `tsconfig.json`, `.gitignore`, `.env` | Project setup |
| 2 | `server.ts` (version 1) | Starts the server and connects to MongoDB |
| 3 | `shared/types.ts` | Describes the data the browser and server send each other |
| 4 | `models/User.ts` | Describes a user in the database |
| 5 | `routes/auth.ts` (signup) + `api-test.ts` | Creates new users |
| 6 | `routes/auth.ts` (login) | Checks email + password |
| 7 | `public/index.html`, `public/style.css` | The login/signup page |
| 8 | `client/login.ts` + `server.ts` (final) | Makes the page work |
| 9 | `public/dashboard.html`, `client/dashboard.ts` | The page after login |
| 10 | — | Final checks |

### Final folder structure

```
vv-login/
├── .env                  ← your secrets (never share!)
├── .gitignore
├── package.json
├── tsconfig.json
├── server.ts
├── api-test.ts           ← optional test file
├── shared/
│   └── types.ts
├── models/
│   └── User.ts
├── routes/
│   └── auth.ts
├── client/
│   ├── login.ts
│   └── dashboard.ts
└── public/
    ├── index.html
    ├── dashboard.html
    └── style.css
```

> ⌨️ **Tip: type the code, don't copy-paste it.** Typing it helps you remember it, and VS Code will show you errors as you go. Read the explanation under each file before moving on.

---

## Part 1: Project setup

### 1.1 Create the project folder

1. Make a new, empty folder called **`vv-login`**.
2. Open it in VS Code: **File → Open Folder…**
3. Open the terminal: **View → Terminal**.

### 1.2 Create `package.json`

`package.json` is the "ID card" of your project. It holds the project name, the commands you can run, and the packages it uses.

Create a new file named `package.json` in the `vv-login` folder:

**📄 File: `package.json` (starting version)**

```json
{
  "name": "vv-login",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "start": "bun server.ts",
    "dev": "bun --watch server.ts",
    "typecheck": "tsc --noEmit"
  }
}
```

| Line | Meaning |
|------|---------|
| `"type": "module"` | We use modern `import` / `export` syntax |
| `"start"` | `bun start` runs `server.ts` |
| `"dev"` | `bun dev` runs it and **restarts automatically** when you save a file |
| `"typecheck"` | `bun run typecheck` checks for TypeScript mistakes |

### 1.3 Install the packages

Run these two commands in the terminal:

```bash
bun add express mongoose
```

```bash
bun add -d typescript @types/express @types/bun
```

- **`express`**: makes it easy to build a web server.
- **`mongoose`**: makes it easy to talk to MongoDB.
- **`-d`** means *dev dependency*: tools needed only while coding.
  - **`typescript`**: the type checker.
  - **`@types/express`** and **`@types/bun`**: tell TypeScript what's inside Express and Bun.

Open `package.json` again. Bun has added `"dependencies"` and `"devDependencies"` sections for you, and created a `node_modules/` folder and a `bun.lock` file.

### 1.4 Create `tsconfig.json`

This file contains the settings for TypeScript.

**📄 File: `tsconfig.json` (complete)**

```jsonc
{
  // TypeScript settings. Bun runs .ts files directly, so this file is only
  // used by your editor (VS Code) and by "bun run typecheck" to find mistakes.
  "compilerOptions": {
    "target": "ESNext",
    "module": "Preserve",
    "moduleResolution": "bundler",
    "moduleDetection": "force",
    "lib": ["ESNext", "DOM"], // DOM = browser types like document, HTMLInputElement
    "types": ["bun"], // Bun types like Bun.password and Bun.build
    "strict": true, // turn on all the helpful type checks
    "noEmit": true, // Bun runs the code; tsc only checks it
    "verbatimModuleSyntax": true, // type-only imports must use "import type"
    "skipLibCheck": true
  },
  "include": ["**/*.ts"],
  "exclude": ["node_modules"]
}
```

You don't need to memorise this. The important setting is **`"strict": true`**, which turns on all of TypeScript's safety checks.

### 1.5 Create `.gitignore`

This tells Git which files to **never** upload.

**📄 File: `.gitignore` (complete)**

```gitignore
node_modules/
.env
```

### 1.6 Create `.env`

Your secrets go here. Bun reads this file **automatically** when the server starts.

**📄 File: `.env`**

```env
MONGODB_URI=mongodb+srv://student:YourPassword@cluster0.abcde.mongodb.net/vvlogin?retryWrites=true&w=majority
PORT=3000
```

Replace the `MONGODB_URI` value with **your own** connection string from Atlas:
- Put your database user's password in place of `<db_password>`, and remove the `< >` too.
- Add **`vvlogin`** after `.net/`. This is the name of your database.

> ⚠️ Never share `.env` or upload it anywhere. It contains your password.

---

## Part 2: The server (version 1)

Let's start the simplest possible server: connect to MongoDB and listen for visitors.

**📄 File: `server.ts` (version 1, we'll add to it later)**

```ts
// ------------------------------------------------------------
// VV Login - server.ts
// The starting point of our application.
// ------------------------------------------------------------

import express from "express";
import mongoose from "mongoose";
import path from "path";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// ---------- Middleware ----------
// Lets Express read JSON data sent from the browser (req.body)
app.use(express.json());

// Serves index.html, dashboard.html, style.css from the "public" folder
app.use(express.static(path.join(import.meta.dir, "public")));

// ---------- Connect to MongoDB, then start the server ----------
const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  console.error("❌ MONGODB_URI is missing. Did you create the .env file?");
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
```

### 🔍 Understanding the code

| Code | What it does |
|------|--------------|
| `import express from "express"` | Loads the Express package we installed |
| `const app = express()` | Creates our web server. `app` is the server object. |
| `Number(process.env.PORT) \|\| 3000` | Reads `PORT` from `.env`. `.env` values are always text, so `Number()` turns it into a number. If it's missing, it uses `3000`. |
| `app.use(express.json())` | **Middleware**: code that runs on every request. This one reads JSON sent by the browser and puts it in `req.body`. |
| `express.static(...)` | Sends files from the `public` folder to the browser (HTML, CSS). |
| `import.meta.dir` | The folder this file is in. This is a Bun feature. |
| `process.env.MONGODB_URI` | Reads the connection string from `.env` |
| `process.exit(1)` | Stops the program. `1` means "stopped because of an error". |
| `await mongoose.connect(...)` | Connects to MongoDB. `await` means "wait until this finishes before continuing". |
| `try { … } catch (err) { … }` | If anything inside `try` fails, the code inside `catch` runs instead of crashing |
| `` `…${PORT}` `` | A **template string**: `${ }` inserts a value into the text |

> 🟦 **TypeScript note:** `err instanceof Error ? err.message : String(err)`
> In TypeScript an error caught by `catch` has the type `unknown`, because anything can be thrown. We check that it really is an `Error` before reading `.message`.

### ✅ Checkpoint 2

Run:

```bash
bun dev
```

You should see:

```
✅ Connected to MongoDB Atlas
🚀 VV Login is running at http://localhost:3000
```

🎉 Your server is talking to the database! Leave it running. `bun dev` restarts automatically when you save files.

**Got an error instead?** Look at the line starting with ❌:
- `MONGODB_URI is missing`: the `.env` file is missing, misnamed (`.env.txt`?) or in the wrong folder.
- `bad auth`: wrong password in the connection string, or the `<` `>` are still there.
- `timed out` / `ECONNREFUSED` / `querySrv`: in Atlas → **Network Access**, add `0.0.0.0/0`, or try a mobile hotspot.

> If you open `http://localhost:3000` now you'll see `Cannot GET /`. That's normal, because we haven't made any pages yet.

---

## Part 3: Shared types

Before writing the API, we **describe the data** that the browser and server send to each other.
Both the server and the browser will use this file, so they always agree on the data's shape.

Create a folder **`shared`** and a file **`types.ts`** inside it.

**📄 File: `shared/types.ts` (complete)**

```ts
// ------------------------------------------------------------
// shared/types.ts
// Types used by BOTH the server and the browser code.
// Sharing them means the server and browser always agree on
// what the data looks like - TypeScript warns us if they don't.
// ------------------------------------------------------------

// The user info we send to the browser (never includes the password!)
export interface PublicUser {
  id: string;
  name: string;
  email: string;
}

// What the browser sends to POST /api/signup
export interface SignupBody {
  name: string;
  email: string;
  password: string;
}

// What the browser sends to POST /api/login
export interface LoginBody {
  email: string;
  password: string;
}

// Every reply from our API has a message, and sometimes a user
export interface ApiResponse {
  message: string;
  user?: PublicUser; // "?" means this field is optional
}
```

### 🔍 Understanding the code

- **`interface`** describes the **shape of an object**: which fields it has and what type each one is.
  ```ts
  interface LoginBody { email: string; password: string; }
  // ✅ { email: "a@b.com", password: "123456" }
  // ❌ { email: "a@b.com" }            ← TypeScript error: password is missing
  // ❌ { email: 42, password: "x" }   ← TypeScript error: email must be a string
  ```
- **`export`** lets other files `import` it.
- **`user?: PublicUser`**: the **`?`** makes the field **optional**. Error replies only have a `message`; success replies also have a `user`.
- `PublicUser` has **no password**. We never send passwords back to the browser.

> Interfaces disappear when the code runs. They exist only to help **you** catch mistakes while writing code.

---

## Part 4: The User model

A **model** tells Mongoose what a user looks like in the database, and gives us functions like `User.create()` and `User.findOne()`.

Create a folder **`models`** and a file **`User.ts`** inside it.

**📄 File: `models/User.ts` (complete)**

```ts
// ------------------------------------------------------------
// models/User.ts
// A "model" describes what a User looks like in the database.
// Mongoose will create a collection called "users" in MongoDB.
// ------------------------------------------------------------

import mongoose, { Schema } from "mongoose";

// 1. A TypeScript interface: the shape of a user in our code
export interface IUser {
  name: string;
  email: string;
  password: string; // this is the HASH, never the real password
  createdAt: Date;
  updatedAt: Date;
}

// 2. A Mongoose schema: the rules for a user in the database
//    <IUser> links the two, so TypeScript knows what fields a user has
const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true, // two users cannot have the same email
      lowercase: true, // "Ravi@Mail.com" is saved as "ravi@mail.com"
      trim: true,
    },
    password: {
      type: String,
      required: true,
      // NOTE: we never save the real password.
      // We save a "hash" (scrambled version) made by Bun.password.
    },
  },
  {
    timestamps: true, // automatically adds createdAt and updatedAt
  }
);

// 3. The model: what we use to find, create and update users
const User = mongoose.model<IUser>("User", userSchema);

export default User;
```

### 🔍 Understanding the code

There are **3 pieces**:

| Piece | Purpose |
|-------|---------|
| **`interface IUser`** | For **TypeScript**: the fields a user has in our code |
| **`new Schema<IUser>({...})`** | For **MongoDB**: the rules each field must follow |
| **`mongoose.model<IUser>("User", userSchema)`** | Creates the `User` model we use to read and save users |

Schema rules explained:

| Rule | Meaning |
|------|---------|
| `type: String` | Must be text (note the capital **S**: this is Mongoose's type, not TypeScript's) |
| `required: true` | Can't be empty, or Mongoose refuses to save |
| `trim: true` | Removes spaces at the start and end: `"  Ravi "` → `"Ravi"` |
| `unique: true` | No two users can have the same email |
| `lowercase: true` | Saves the email in lowercase |
| `timestamps: true` | Adds `createdAt` and `updatedAt` dates automatically |

- **`<IUser>`** (angle brackets) is a **generic**: it tells `Schema` and `model` which interface to use. Now, if you type `user.nmae` by mistake, TypeScript warns you.
- The model name `"User"` becomes the collection **`users`** in MongoDB, because Mongoose makes it lowercase and plural.
- **`export default User`**: this file's main export. Other files will write `import User from "../models/User"`.

---

## Part 5: The signup route

A **route** is a URL the server responds to. We'll make **`POST /api/signup`**, which receives `name`, `email` and `password` and saves a new user.

Create a folder **`routes`** and a file **`auth.ts`** inside it.

**📄 File: `routes/auth.ts` (version 1, signup only)**

```ts
// ------------------------------------------------------------
// routes/auth.ts
// Contains the two API routes:
//   POST /api/signup  -> create a new user
//   POST /api/login   -> check email + password
// ------------------------------------------------------------

import { Router, type Request, type Response } from "express";
import User from "../models/User";
import type { ApiResponse, LoginBody, SignupBody } from "../shared/types";

const router = Router();

// Request<{}, ApiResponse, SignupBody> means:
//   {}          -> no URL params
//   ApiResponse -> the type of data we send back
//   SignupBody  -> the type of data in req.body
// Now TypeScript knows req.body.name exists, and checks what we send in res.json()

// ===================== SIGNUP =====================
router.post(
  "/signup",
  async (req: Request<{}, ApiResponse, Partial<SignupBody>>, res: Response<ApiResponse>) => {
    try {
      // Partial<> = fields might be missing, because the browser could send anything
      const { name, email, password } = req.body;

      // 1. Check that all fields are filled
      if (!name || !email || !password) {
        res.status(400).json({ message: "Please fill in all fields." });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ message: "Password must be at least 6 characters." });
        return;
      }

      // 2. Check if the email is already registered
      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser) {
        res.status(400).json({ message: "This email is already registered. Please login." });
        return;
      }

      // 3. Hash (scramble) the password before saving it
      //    Bun.password is built into Bun - it uses the strong "argon2" algorithm
      const hashedPassword = await Bun.password.hash(password);

      // 4. Save the new user in MongoDB
      const user = await User.create({ name, email, password: hashedPassword });

      // 5. Send a success reply (never send the password back!)
      res.status(201).json({
        message: "Signup successful! You can now login.",
        user: { id: user._id.toString(), name: user.name, email: user.email },
      });
    } catch (err) {
      console.error("Signup error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

export default router;
```

> `LoginBody` is imported but not used yet. We'll use it in Part 6. VS Code may show it greyed out, which is fine for now.

### 🔍 Understanding the code

**The route:**

```ts
router.post("/signup", async (req, res) => { ... });
```
"When someone sends a **POST** request to `/signup`, run this function."
- **`req`** (request): what the browser sent. `req.body` holds the form data.
- **`res`** (response): what we send back. `res.json({...})` sends JSON.
- **`async`** lets us use `await` inside, to wait for the database.

**The types:**

| Type | Meaning |
|------|---------|
| `Request<{}, ApiResponse, Partial<SignupBody>>` | A request whose `body` looks like `SignupBody` |
| `Partial<SignupBody>` | **Every field is optional**. A browser (or a hacker!) could send anything, so we must check. |
| `Response<ApiResponse>` | We may only send back `{ message, user? }`. If you misspell `message`, TypeScript warns you. |
| `import { type Request }` / `import type {...}` | Imports **only types**, so nothing is added to the running code |

**The 5 steps of signup:**

1. **Validate**: are all fields filled? Is the password long enough? If not, reply with status **400** ("Bad request").
   - `!name` is `true` when `name` is missing or an empty string `""`.
   - Always write **`return`** after sending a reply, so the rest of the function doesn't run.
2. **Check for duplicates**: `User.findOne({ email })` searches the database. It returns the user, or `null` if none is found.
3. **Hash the password**: `Bun.password.hash("secret123")` turns it into `$argon2id$v=19$m=65536...`. Hashing is **one-way**: nobody can turn it back into `secret123`, not even you.
4. **Save**: `User.create({...})` saves a new document in the `users` collection.
5. **Reply** with status **201** ("Created"), a message, and the user's public info.
   - `user._id` is MongoDB's automatic ID. `.toString()` turns it into a string to match `PublicUser.id: string`.

**`try / catch`**: if the database fails, we log the error and reply with status **500** ("Server error") instead of crashing.

#### 📊 HTTP status codes used in this project

| Code | Meaning | When we use it |
|------|---------|----------------|
| `200` | OK | Login successful (this is the default) |
| `201` | Created | Signup successful |
| `400` | Bad Request | Missing fields, short password, email taken |
| `401` | Unauthorized | Wrong email or password |
| `500` | Server Error | Something broke on the server |

### 5.2 Connect the route to the server

The route exists, but `server.ts` doesn't know about it yet. Open **`server.ts`** and make **two** changes:

**① Add this import** below the other imports:

```ts
import authRoutes from "./routes/auth";
```

**② Add these lines** just **after** the `app.use(express.static(...))` line:

```ts
// ---------- API routes ----------
// Every route inside routes/auth.ts will start with /api
// e.g. POST /api/signup and POST /api/login
app.use("/api", authRoutes);
```

`app.use("/api", authRoutes)` puts **`/api`** in front of every route in `auth.ts`, so `/signup` becomes **`/api/signup`**.

### 5.3 Create a test file

We don't have a web page yet, so let's test the API with a small script.

Create **`api-test.ts`** in the main `vv-login` folder:

**📄 File: `api-test.ts` (version 1)**

```ts
// ------------------------------------------------------------
// api-test.ts
// A quick way to test our API without a web page.
// The server must be running in ANOTHER terminal (bun dev).
// Run this file with:  bun api-test.ts
// ------------------------------------------------------------

const BASE_URL = "http://localhost:3000/api";

async function post(path: string, body: object): Promise<void> {
  const response = await fetch(BASE_URL + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  console.log(`POST ${path} -> ${response.status}`, await response.json());
}

// ----- Signup tests -----
await post("/signup", { name: "Test Student", email: "test@student.com", password: "test123" });
await post("/signup", { name: "Test Student", email: "test@student.com", password: "test123" }); // same email again
await post("/signup", { name: "No Password", email: "nopass@student.com" }); // missing password
```

- **`fetch()`** sends a request to a URL. It's the same function the browser uses.
- **`JSON.stringify()`** turns a JavaScript object into JSON text.

### ✅ Checkpoint 5

You need **two terminals**: one running the server, and one for the test.
In VS Code's terminal panel, click the **➕** button to open a second terminal.

- **Terminal 1** (already running): `bun dev`
- **Terminal 2**:

```bash
bun api-test.ts
```

Expected output (Bun prints each reply over a few lines, and your `id` will be different):

```
POST /signup -> 201 {
  message: "Signup successful! You can now login.",
  user: {
    id: "6b105f77a891b696ebce0fc3",
    name: "Test Student",
    email: "test@student.com",
  },
}
POST /signup -> 400 {
  message: "This email is already registered. Please login.",
}
POST /signup -> 400 {
  message: "Please fill in all fields.",
}
```

What each line proves:

| Reply | Meaning |
|-------|---------|
| `201` Signup successful | A new user was saved ✔ |
| `400` already registered | The duplicate-email check works ✔ |
| `400` fill in all fields | The missing-field check works ✔ |

> **`ECONNREFUSED: Unable to connect`?** The server isn't running. Start `bun dev` in the other terminal first.

**Now look in Atlas:** **Database → Browse Collections → `vvlogin` → `users`**. You'll see your test user, with a scrambled password. 🔒

> If you run the test again, the first line also says "already registered". That's correct, because the user already exists!

---

## Part 6: The login route

Now **`POST /api/login`**: find the user by email and check the password.

Open **`routes/auth.ts`** and add this code **between** the end of the signup route `);` and `export default router;`:

```ts
// ===================== LOGIN =====================
router.post(
  "/login",
  async (req: Request<{}, ApiResponse, Partial<LoginBody>>, res: Response<ApiResponse>) => {
    try {
      const { email, password } = req.body;

      // 1. Check that both fields are filled
      if (!email || !password) {
        res.status(400).json({ message: "Please enter email and password." });
        return;
      }

      // 2. Find the user by email
      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user) {
        res.status(401).json({ message: "Invalid email or password." });
        return;
      }

      // 3. Compare the typed password with the saved hash
      const isMatch = await Bun.password.verify(password, user.password);
      if (!isMatch) {
        res.status(401).json({ message: "Invalid email or password." });
        return;
      }

      // 4. Success!
      res.json({
        message: `Welcome back, ${user.name}!`,
        user: { id: user._id.toString(), name: user.name, email: user.email },
      });
    } catch (err) {
      console.error("Login error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);
```

### 🔍 Understanding the code

1. **Validate** that the email and password were sent.
2. **Find** the user. We use `email.toLowerCase()` because emails are saved in lowercase.
3. **Verify the password**: `Bun.password.verify("test123", savedHash)` hashes what was typed and compares it with the saved hash. It returns `true` or `false`.
4. **Reply** with a welcome message and the user's public info.

> 🔐 **Why the same message for "no such email" and "wrong password"?**
> If we said "Email not found", an attacker could test emails one by one to find out who has an account. With one vague message, they learn nothing.

### ✅ Checkpoint 6

Add these lines to the **end** of `api-test.ts`:

```ts
// ----- Login tests -----
await post("/login", { email: "test@student.com", password: "test123" }); // correct
await post("/login", { email: "TEST@student.com", password: "test123" }); // capital letters still work
await post("/login", { email: "test@student.com", password: "wrong!" }); // wrong password
await post("/login", { email: "nobody@student.com", password: "test123" }); // unknown email
```

Run it again in terminal 2:

```bash
bun api-test.ts
```

The signup tests now all say "already registered" (that's expected). The **login** lines should show these status codes and messages:

| Test | Expected |
|------|----------|
| Correct email + password | `200` "Welcome back, Test Student!" + user info |
| `TEST@student.com` (capitals) | `200` "Welcome back, Test Student!" + user info |
| Wrong password | `401` "Invalid email or password." |
| Unknown email | `401` "Invalid email or password." |

🎉 **Your backend is complete!** Everything from here on is the web page.

---

## Part 7: The login/signup page (HTML + CSS)

Create a folder **`public`**. Everything in it is sent straight to the browser.

**📄 File: `public/index.html` (complete)**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>VV Login</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <div class="card">
    <h1>VV Login</h1>

    <!-- Tabs to switch between Login and Signup -->
    <div class="tabs">
      <button id="loginTab" class="tab active">Login</button>
      <button id="signupTab" class="tab">Sign Up</button>
    </div>

    <!-- ========== LOGIN FORM ========== -->
    <form id="loginForm">
      <label>Email</label>
      <input type="email" id="loginEmail" placeholder="you@example.com" required />

      <label>Password</label>
      <input type="password" id="loginPassword" placeholder="Your password" required />

      <button type="submit" class="btn">Login</button>
    </form>

    <!-- ========== SIGNUP FORM (hidden at first) ========== -->
    <form id="signupForm" class="hidden">
      <label>Full Name</label>
      <input type="text" id="signupName" placeholder="Your name" required />

      <label>Email</label>
      <input type="email" id="signupEmail" placeholder="you@example.com" required />

      <label>Password</label>
      <input type="password" id="signupPassword" placeholder="At least 6 characters" minlength="6" required />

      <button type="submit" class="btn">Create Account</button>
    </form>

    <!-- Success / error messages appear here -->
    <p id="message"></p>
  </div>

  <!-- The server builds this from client/login.ts -->
  <script src="js/login.js"></script>
</body>
</html>
```

### 🔍 Understanding the code

- There are **two forms** on one page. The signup form starts with `class="hidden"`, and our TypeScript switches between them.
- Each input has an **`id`** (like `loginEmail`). The TypeScript code uses these ids to find the inputs, so **the spelling must match exactly**.
- **`type="email"`**, **`required`** and **`minlength="6"`**: the browser checks these before submitting. The server checks again anyway, because browser checks can be bypassed.
- **`<p id="message">`**: an empty paragraph where success and error messages will appear.
- **`<script src="js/login.js">`**: this file doesn't exist yet. We'll create it from TypeScript in Part 8.

**📄 File: `public/style.css` (complete)**

```css
/* ---------- VV Login styles ---------- */
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: "Segoe UI", Arial, sans-serif;
  background: linear-gradient(135deg, #4f46e5, #06b6d4);
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.card {
  background: #fff;
  width: 100%;
  max-width: 380px;
  padding: 32px 28px;
  border-radius: 14px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
  text-align: center;
}

h1 {
  color: #4f46e5;
  margin-bottom: 20px;
}

.tabs {
  display: flex;
  margin-bottom: 20px;
  border-bottom: 2px solid #e5e7eb;
}

.tab {
  flex: 1;
  padding: 10px;
  background: none;
  border: none;
  font-size: 16px;
  cursor: pointer;
  color: #6b7280;
}

.tab.active {
  color: #4f46e5;
  border-bottom: 3px solid #4f46e5;
  font-weight: bold;
}

form {
  text-align: left;
}

label {
  display: block;
  font-size: 14px;
  margin: 12px 0 4px;
  color: #374151;
}

input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 15px;
}

input:focus {
  outline: none;
  border-color: #4f46e5;
}

.btn {
  width: 100%;
  margin-top: 20px;
  padding: 12px;
  background: #4f46e5;
  color: #fff;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  cursor: pointer;
}

.btn:hover {
  background: #4338ca;
}

.hidden {
  display: none;
}

#message {
  margin-top: 16px;
  font-size: 14px;
  min-height: 20px;
}

.success {
  color: #16a34a;
}

.error {
  color: #dc2626;
}

.welcome {
  font-size: 18px;
  margin-bottom: 8px;
}
```

Key classes the TypeScript code will use:

| Class | Effect |
|-------|--------|
| `.hidden` | `display: none`: hides an element |
| `.active` | Highlights the selected tab |
| `.success` / `.error` | Green / red message text |

### ✅ Checkpoint 7

Open **http://localhost:3000** in your browser. You should see the styled **VV Login** card with the Login form. 🎨

The tabs and buttons **don't work yet**. That's expected, because we haven't written the browser code.

---

## Part 8: Making the page work (browser TypeScript)

### 8.1 Write the browser code

Create a folder **`client`** and a file **`login.ts`** inside it.

**📄 File: `client/login.ts` (complete)**

```ts
// ------------------------------------------------------------
// client/login.ts
// Browser code for index.html. It:
//   - switches between the Login and Signup forms
//   - sends the form data to our server using fetch()
//   - shows the server's reply on the page
// The server turns this file into JavaScript at /js/login.js
// ------------------------------------------------------------

import type { ApiResponse, LoginBody, SignupBody } from "../shared/types";

// ---------- Helper: find an element by id, with the right type ----------
// e.g. getEl<HTMLInputElement>("loginEmail") gives us an input,
// so TypeScript knows it has a .value property.
function getEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Element #${id} not found in the HTML`);
  return el as T;
}

const loginTab = getEl<HTMLButtonElement>("loginTab");
const signupTab = getEl<HTMLButtonElement>("signupTab");
const loginForm = getEl<HTMLFormElement>("loginForm");
const signupForm = getEl<HTMLFormElement>("signupForm");
const message = getEl<HTMLParagraphElement>("message");

// ---------- Show a message (green = success, red = error) ----------
function showMessage(text: string, isSuccess: boolean): void {
  message.textContent = text;
  message.className = isSuccess ? "success" : "error";
}

// ---------- Switch tabs ----------
function showLogin(): void {
  loginForm.classList.remove("hidden");
  signupForm.classList.add("hidden");
  loginTab.classList.add("active");
  signupTab.classList.remove("active");
  message.textContent = "";
}

function showSignup(): void {
  signupForm.classList.remove("hidden");
  loginForm.classList.add("hidden");
  signupTab.classList.add("active");
  loginTab.classList.remove("active");
  message.textContent = "";
}

loginTab.addEventListener("click", showLogin);
signupTab.addEventListener("click", showSignup);

// ---------- Helper: send data to the server ----------
async function postData(
  url: string,
  data: SignupBody | LoginBody
): Promise<{ ok: boolean; result: ApiResponse }> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = (await response.json()) as ApiResponse;
  return { ok: response.ok, result };
}

// ---------- SIGNUP ----------
signupForm.addEventListener("submit", async (event: SubmitEvent) => {
  event.preventDefault(); // stop the page from reloading

  const data: SignupBody = {
    name: getEl<HTMLInputElement>("signupName").value,
    email: getEl<HTMLInputElement>("signupEmail").value,
    password: getEl<HTMLInputElement>("signupPassword").value,
  };

  try {
    const { ok, result } = await postData("/api/signup", data);
    showMessage(result.message, ok);
    if (ok) {
      signupForm.reset();
      // After 1.5 seconds, switch to the login form
      setTimeout(() => {
        showLogin();
        showMessage("Account created. Please login.", true);
      }, 1500);
    }
  } catch {
    showMessage("Cannot reach the server. Is it running?", false);
  }
});

// ---------- LOGIN ----------
loginForm.addEventListener("submit", async (event: SubmitEvent) => {
  event.preventDefault();

  const data: LoginBody = {
    email: getEl<HTMLInputElement>("loginEmail").value,
    password: getEl<HTMLInputElement>("loginPassword").value,
  };

  try {
    const { ok, result } = await postData("/api/login", data);
    showMessage(result.message, ok);
    if (ok && result.user) {
      // Remember the user in the browser, then go to the dashboard
      localStorage.setItem("vvUser", JSON.stringify(result.user));
      setTimeout(() => (window.location.href = "dashboard.html"), 800);
    }
  } catch {
    showMessage("Cannot reach the server. Is it running?", false);
  }
});
```

### 🔍 Understanding the code

**`getEl<T>()`: a typed helper**

```ts
function getEl<T extends HTMLElement>(id: string): T
```
- `document.getElementById(id)` finds an element, but TypeScript only knows it's a general `HTMLElement` (or `null`).
- We tell it the exact kind using a **generic**: `getEl<HTMLInputElement>("loginEmail")`. Now TypeScript knows it's an input, so `.value` is allowed.
- If the id is misspelled, it **throws a clear error** instead of failing silently.

**Switching tabs:** `classList.add("hidden")` and `classList.remove("hidden")` show and hide each form by adding or removing the CSS class.

**`postData()`: talking to the server**
- `fetch(url, { method: "POST", ... })` sends the data, just like `api-test.ts` did.
- `response.ok` is `true` for status 200–299 (success), and `false` for 400 and 500.
- The return type `Promise<{ ok: boolean; result: ApiResponse }>` means "eventually returns an object with `ok` and `result`".
- `data: SignupBody | LoginBody` is a **union type**: it accepts either one.

**Form submit:**
- `event.preventDefault()`: normally submitting a form **reloads the page**. We stop that and use `fetch` instead.
- `const data: SignupBody = {...}`: TypeScript checks that we include exactly the fields the server expects.
- `catch { ... }`: if `fetch` fails completely (server not running), we show a friendly message.

**After login:**
- `localStorage.setItem("vvUser", ...)` saves the user in the browser, so the dashboard can read it.
- `window.location.href = "dashboard.html"` goes to the dashboard page.

### 8.2 Teach the server to send `login.js`

**Browsers can't run TypeScript**, only JavaScript. So when `index.html` asks for `js/login.js`, the server will use **`Bun.build`** to convert `client/login.ts` into JavaScript on the spot.

Open **`server.ts`** and add this block just **before** the `// ---------- API routes ----------` section:

```ts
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
```

### 🔍 Understanding the code

- **`app.get("/js/:file.js", ...)`**: `:file` is a **URL parameter**. For `/js/login.js`, `req.params.file` is `"login"`.
- **`clientFiles`** is an **allow-list**. Only `login` and `dashboard` can be requested. Without it, someone could request `/js/server.js` and download our server code!
- **`Bun.build({ entrypoints: [...] })`** converts the `.ts` file, plus anything it imports, into one JavaScript file.
- **`res.type("application/javascript")`** tells the browser "this is JavaScript".

Your **`server.ts`** should now look like this:

**📄 File: `server.ts` (complete, final version)**

```ts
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
  console.error("❌ MONGODB_URI is missing. Did you create the .env file? (see README Step 5)");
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
```

### ✅ Checkpoint 8

1. Refresh **http://localhost:3000**.
2. Click **Sign Up**. The form should switch. ✔
3. Sign up with a **new** email. You should see a green "Signup successful!", and then it switches to Login. ✔
4. Try signing up with the **same email** again. You should see a red "already registered". ✔
5. Log in with the wrong password. You should see a red "Invalid email or password". ✔
6. Log in correctly. You'll see a green "Welcome back!", and then the browser goes to `dashboard.html`. That page **doesn't exist yet**, so you'll see `Cannot GET /dashboard.html`. That's next!

> **Buttons do nothing?** Press **F12 → Console** in the browser and look for red errors. A common one is `Element #signupNmae not found`: an id spelled differently in the HTML and the TypeScript.

---

## Part 9: The dashboard

**📄 File: `public/dashboard.html` (complete)**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>VV Login - Dashboard</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <div class="card">
    <h1>Dashboard</h1>
    <p class="welcome">Hello, <strong id="userName"></strong> 👋</p>
    <p>You are logged in as <span id="userEmail"></span></p>
    <button id="logoutBtn" class="btn">Logout</button>
  </div>

  <!-- The server builds this from client/dashboard.ts -->
  <script src="js/dashboard.js"></script>
</body>
</html>
```

**📄 File: `client/dashboard.ts` (complete)**

```ts
// ------------------------------------------------------------
// client/dashboard.ts
// Browser code for dashboard.html.
// The server turns this file into JavaScript at /js/dashboard.js
// ------------------------------------------------------------

import type { PublicUser } from "../shared/types";

// Read the user we saved in login.ts after login
// (localStorage.getItem returns a string, or null if nothing is saved)
const saved: string | null = localStorage.getItem("vvUser");
const user: PublicUser | null = saved ? (JSON.parse(saved) as PublicUser) : null;

if (!user) {
  // Nobody is logged in -> go back to the login page
  window.location.href = "index.html";
} else {
  document.getElementById("userName")!.textContent = user.name;
  document.getElementById("userEmail")!.textContent = user.email;
  // The "!" tells TypeScript: "trust me, this element exists in the HTML"
}

// Logout = forget the user and go back to the login page
document.getElementById("logoutBtn")!.addEventListener("click", () => {
  localStorage.removeItem("vvUser");
  window.location.href = "index.html";
});
```

### 🔍 Understanding the code

| Code | Meaning |
|------|---------|
| `string \| null` | **Union type**: a string **or** `null` (when nothing is saved) |
| `saved ? (...) : null` | **Ternary**: "if `saved` has a value, parse it, otherwise use `null`" |
| `JSON.parse(saved) as PublicUser` | Turns the JSON text back into an object. `as PublicUser` tells TypeScript its shape. |
| `if (!user)` | Nobody logged in? Send them back to the login page. |
| `getElementById("userName")!` | The **`!`** (non-null assertion) means "I'm sure this exists". Use it carefully! |
| `localStorage.removeItem("vvUser")` | Logout: forget the saved user |

> ℹ️ **Security note:** the dashboard trusts whatever is in `localStorage`, so anyone could fake it in the browser console. Real apps use **sessions or JWT tokens** checked by the server. This is a great next challenge (see the README).

### ✅ Checkpoint 9: the full flow

1. Go to **http://localhost:3000** and log in. You should see the **Dashboard** with your name. ✔
2. Click **Logout**. You go back to the login page. ✔
3. Open **http://localhost:3000/dashboard.html** directly while logged out. You get sent back to the login page. ✔

🎉🎉 **The app is complete!**

---

## Part 10: Final checks

### 10.1 Run the type checker

Bun runs TypeScript **without checking types**. Run the checker yourself:

```bash
bun run typecheck
```

No output = no mistakes. ✅

**See TypeScript catch a bug:** in `routes/auth.ts`, change `user.name` to `user.nmae` and run `bun run typecheck`:

```
routes/auth.ts(55,53): error TS2339: Property 'nmae' does not exist on type ...
```

TypeScript found the typo **before** the code ever ran. Change it back!

### 10.2 Clean up

- `api-test.ts` was just for testing. You can keep it for later or delete it.
- Delete your test users in Atlas if you like: **Browse Collections → users →** 🗑️ next to the document.

### 10.3 Self-check questions

Can you answer these? If not, re-read that part.

1. Why do we hash passwords instead of saving them directly? *(Part 5)*
2. What's the difference between `interface IUser` and `new Schema<IUser>`? *(Part 4)*
3. Why does `routes/auth.ts` use `Partial<SignupBody>` instead of `SignupBody`? *(Part 5)*
4. Why does login say "Invalid email or password" in both cases? *(Part 6)*
5. Why can't the browser load `client/login.ts` directly? *(Part 8)*
6. What does `event.preventDefault()` do? *(Part 8)*
7. What would happen without the `clientFiles` allow-list? *(Part 8)*

---

## 🧩 Exercise: Add a "Department" field

Let's add a **Department** (e.g. `CSE`, `ECE`) to signup. Adding one field means changing **5 files**. This is very common in real projects, and TypeScript helps you find every place.

**① `shared/types.ts`**: add `dept` to what the browser sends at signup:

```ts
export interface SignupBody {
  name: string;
  email: string;
  dept: string; // ← new
  password: string;
}
```

**② `models/User.ts`**: add it to **both** the interface **and** the schema:

```ts
export interface IUser {
  name: string;
  email: string;
  dept: string; // ← new
  password: string;
  createdAt: Date;
  updatedAt: Date;
}
```

```ts
    dept: {               // ← new (put it after email)
      type: String,
      required: true,
      trim: true,
    },
```

> ⚠️ **Don't skip the schema!** Mongoose **silently ignores** any field that isn't in the schema. If `dept` is only in the interface, it will never be saved, and you won't see an error.

**③ `routes/auth.ts`**: read it, check it, and **save** it:

```ts
      const { name, email, dept, password } = req.body;

      if (!name || !email || !dept || !password) {
```

```ts
      const user = await User.create({ name, email, dept, password: hashedPassword });
```

**④ `public/index.html`**: add an input to the signup form (before Password):

```html
      <label>Department</label>
      <input type="text" id="signupDept" placeholder="CSE" required />
```

**⑤ `client/login.ts`**: send it to the server:

```ts
  const data: SignupBody = {
    name: getEl<HTMLInputElement>("signupName").value,
    email: getEl<HTMLInputElement>("signupEmail").value,
    dept: getEl<HTMLInputElement>("signupDept").value, // ← new
    password: getEl<HTMLInputElement>("signupPassword").value,
  };
```

**✅ Test it:**
1. Run `bun run typecheck`. If you missed step ⑤, TypeScript says *"Property 'dept' is missing"*. That's TypeScript helping you!
2. Sign up a **new** user, then check Atlas → `users`. The new document should have a `dept` field.
3. Update `api-test.ts` too. The old signup test now gets "Please fill in all fields", because it has no `dept`.

**🌟 Bonus:** show the department on the dashboard. Add `dept` to `PublicUser`, send it back in the login reply in `routes/auth.ts`, and add `<span id="userDept">` to `dashboard.html` and `client/dashboard.ts`.

> ❗ Users who signed up **before** you added `dept` won't have one in the database. Delete them in Atlas or sign up again.

---

## 🆘 Common mistakes while coding

| Symptom | Likely cause |
|---------|--------------|
| `Cannot find module './routes/auth'` | File name or folder is misspelled (`route/` vs `routes/`, `Auth.ts` vs `auth.ts`). Names are case-sensitive on Mac/Linux. |
| `Cannot GET /` | `public/index.html` is missing or not inside the `public` folder |
| `Cannot POST /api/signup` | You forgot `app.use("/api", authRoutes)` in `server.ts` (Part 5.2) |
| Request never finishes, then times out | A `return` is missing after `res.json(...)`, or a reply is never sent |
| `Cannot set headers after they are sent` | You sent two replies. Add `return` after the first `res.status(...).json(...)`. |
| `req.body` is `undefined` | `app.use(express.json())` is missing, or it comes **after** `app.use("/api", ...)` |
| `Element #signupEmail not found in the HTML` | The id in the HTML and in `login.ts` don't match exactly |
| Field saved in the form but not in Atlas | It's missing from the **Mongoose schema** in `models/User.ts` |
| `Bun is not defined` | You ran `node server.ts`. Use `bun dev` or `bun start`. |
| Red squiggles in VS Code | A type error. Hover over it to read the message, or run `bun run typecheck`. |

For setup and connection errors (`bad auth`, `timed out`, etc.), see **Common problems** in [README.md](README.md).
