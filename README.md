# VV Login — Login & Signup with MongoDB Atlas

A simple example project for students. You will build a web page where a user can:

1. **Sign up** (create an account) — the details are saved in **MongoDB Atlas** (a free cloud database)
2. **Log in** with their email and password
3. See a **dashboard** page and **log out**

**What you'll use:** HTML, CSS, **TypeScript**, **Bun**, **Express**, **MongoDB Atlas**, **Mongoose**

> 🟦 **What is TypeScript?** TypeScript is JavaScript with **types**. You write what kind of value something is (`name: string`, `age: number`), and your editor warns you about mistakes *before* you run the code, such as a typo in a field name or a missing value.

> 🥟 **What is Bun?** Bun is a fast JavaScript runtime (like Node.js) that also installs packages (like npm). It **runs TypeScript files directly**, with no extra compile step. It also has handy features built in, such as reading `.env` files and hashing passwords, so we need fewer packages.

---

## 📁 Project structure

```
vv-login/
├── server.ts          ← Starts the server and connects to MongoDB
├── models/
│   └── User.ts        ← What a "User" looks like in the database
├── routes/
│   └── auth.ts        ← /api/signup and /api/login logic
├── shared/
│   └── types.ts       ← Types used by BOTH the server and the browser
├── client/            ← Browser code, written in TypeScript
│   ├── login.ts       ← Login + Signup forms (talks to the server)
│   └── dashboard.ts   ← Dashboard + logout
├── public/            ← Files the browser sees
│   ├── index.html     ← Login + Signup page
│   ├── dashboard.html ← Page shown after login
│   └── style.css      ← Styling
├── .env.example       ← Template for your secret settings
├── .gitignore         ← Keeps node_modules and .env out of Git
├── bun.lock           ← Exact package versions (created by bun install)
├── tsconfig.json      ← TypeScript settings
└── package.json       ← Project info and dependencies
```

---

## ✅ Step 1 — Install the tools

| Tool | Why | Get it |
|------|-----|--------|
| **Bun** | Runs JavaScript and installs packages | https://bun.sh |
| **VS Code** | Code editor | https://code.visualstudio.com |

Install Bun from a terminal:

**macOS / Linux:**

```bash
curl -fsSL https://bun.sh/install | bash
```

**Windows (PowerShell):**

```bash
powershell -c "irm bun.sh/install.ps1 | iex"
```

Close and reopen the terminal, then check it works:

```bash
bun --version
```

It should print a version number (for example `1.2.0` or newer).

---

## ☁️ Step 2 — Create a free MongoDB Atlas database

1. Go to **https://www.mongodb.com/cloud/atlas/register** and create a free account.
2. Click **Create** → choose the **Free (M0)** cluster → pick a region close to you → click **Create Deployment**.
3. **Create a database user** (Atlas asks you right away):
   - Username: e.g. `student`
   - Password: click **Autogenerate** and **copy it somewhere safe**
   - Click **Create Database User**
4. **Allow network access**:
   - Left menu → **Network Access** → **Add IP Address**
   - Click **Allow Access from Anywhere** (`0.0.0.0/0`) → **Confirm**
   - *(Fine for learning. In a real app, only allow your own server's IP.)*
5. **Get your connection string**:
   - Left menu → **Database** (or **Clusters**) → click **Connect** → **Drivers**
   - Copy the string. It looks like:
     ```
     mongodb+srv://student:<db_password>@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
     ```

---

## 📦 Step 3 — Install the project's packages

Open the `vv-login` folder in VS Code, open the terminal (**View → Terminal**) and run:

```bash
bun install
```

This reads `package.json` and downloads the packages we need:

| Package | Purpose |
|---------|---------|
| `express` | Creates the web server and API routes |
| `mongoose` | Lets us talk to MongoDB easily (it includes its own types) |

These **dev dependencies** are only used while coding, to check types:

| Package | Purpose |
|---------|---------|
| `typescript` | Gives us the `tsc` type checker |
| `@types/express` | Type information for Express (what `req` and `res` contain) |
| `@types/bun` | Type information for Bun (`Bun.password`, `Bun.build`, …) |

And these come **built into Bun**, so there's nothing extra to install:

| Bun feature | Purpose |
|-------------|---------|
| Runs `.ts` files | No need to compile TypeScript before running |
| `Bun.password` | Scrambles (hashes) passwords so we never store the real password |
| `Bun.build` | Turns our browser TypeScript (`client/*.ts`) into JavaScript |
| Automatic `.env` loading | Reads secret settings from the `.env` file |

> 💡 Starting a project from scratch? You'd run `bun init`, then `bun add express mongoose`, then `bun add -d typescript @types/express @types/bun`.

---

## 🔑 Step 4 — Add your connection string (`.env` file)

1. Make a copy of `.env.example` and name it **`.env`** (exactly that, with the dot).
2. Paste your Atlas connection string into `MONGODB_URI`:
   - Replace `<db_password>` with your database user's password
   - Add the database name **`vvlogin`** right after `.net/`

```env
MONGODB_URI=mongodb+srv://student:MyPass123@cluster0.abcde.mongodb.net/vvlogin?retryWrites=true&w=majority
PORT=3000
```

> ⚠️ **Never share or upload your `.env` file.** It contains your password. `.gitignore` already keeps it out of Git.

---

## ▶️ Step 5 — Run the app

```bash
bun start
```

You should see:

```
✅ Connected to MongoDB Atlas
🚀 VV Login is running at http://localhost:3000
```

Open **http://localhost:3000** in your browser.

> 💡 Use `bun dev` instead to auto-restart the server every time you save a file. If you only change files in `client/`, just refresh the browser page. The server rebuilds them on every request.

### Check your types

Bun runs TypeScript **without** checking the types, so it's fast. To find type mistakes, run:

```bash
bun run typecheck
```

No output means no mistakes. 🎉 VS Code also shows the same errors as red squiggly lines while you type.

**Try it:** in `routes/auth.ts`, change `user.name` to `user.nmae` and run `bun run typecheck`. TypeScript tells you `nmae` doesn't exist on a user. Change it back afterwards!

---

## 🧪 Step 6 — Try it out

1. Click **Sign Up**, enter a name, email and password → **Create Account**
2. You'll be switched to **Login** — log in with the same email and password
3. You'll see the **Dashboard** with your name. Click **Logout** to go back.

**See your data in Atlas:** Atlas → **Database** → **Browse Collections** → `vvlogin` → `users`.
You'll see your user, and the password will look like `$argon2id$v=19$m=65536...` — that's the **hash**, not the real password. 🔒

---

## 🧠 How it works (the flow)

```
 Browser (index.html + login.ts)           Server (Express)                 MongoDB Atlas
 ────────────────────────────────          ────────────────                 ─────────────
 Page loads
   └─ GET /js/login.js        ───────────▶ Bun.build turns client/login.ts
   ◀──────────── JavaScript ───────────────┘  into JavaScript

 Fill Sign Up form
   └─ fetch POST /api/signup  ───────────▶ routes/auth.ts
                                            • check fields
                                            • is email already used? ─────▶ findOne()
                                            • Bun.password.hash(password)
                                            • save user  ─────────────────▶ users collection
   ◀──────────── "Signup successful!" ─────┘

 Fill Login form
   └─ fetch POST /api/login   ───────────▶ routes/auth.ts
                                            • find user by email ─────────▶ findOne()
                                            • Bun.password.verify(password, hash)
   ◀──────────── "Welcome back!" + user ───┘
   └─ save user in localStorage → go to dashboard.html
```

### Key ideas to understand

- **API route** — a URL the browser sends data to (`/api/signup`, `/api/login`). The server replies with JSON.
- **Schema / Model** — `models/User.ts` defines the fields every user has: `name`, `email`, `password`.
- **Password hashing** — `Bun.password.hash()` turns `MyPass123` into a scrambled string. On login, `Bun.password.verify()` checks if the typed password matches the hash. Even if someone sees the database, they can't read the passwords.
- **`unique: true`** on email — two people cannot register with the same email.
- **Same error for wrong email or wrong password** — "Invalid email or password". This way, attackers can't find out which emails are registered.
- **`.env`** — keeps secrets out of your code. Bun loads it automatically when the app starts.

### TypeScript ideas used in this project

| Idea | Example | Where |
|------|---------|-------|
| **Type annotation** | `function showMessage(text: string, isSuccess: boolean): void` | `client/login.ts` |
| **Interface** (the shape of an object) | `interface PublicUser { id: string; name: string; email: string }` | `shared/types.ts` |
| **Optional field** | `user?: PublicUser` → may be missing | `shared/types.ts` |
| **Union type** | `string \| null` → a string *or* null | `client/dashboard.ts` |
| **Generics** (a type inside `< >`) | `new Schema<IUser>(...)`, `getEl<HTMLInputElement>("loginEmail")` | `models/User.ts`, `client/login.ts` |
| **Typed request / response** | `Request<{}, ApiResponse, Partial<SignupBody>>` | `routes/auth.ts` |
| **`Partial<T>`** | every field of `T` becomes optional | `routes/auth.ts` |
| **`import type`** | imports only types, so nothing is added to the final JavaScript | everywhere |
| **Non-null assertion `!`** | `document.getElementById("logoutBtn")!` → "I'm sure this exists" | `client/dashboard.ts` |

💡 **Why `shared/types.ts`?** The server and the browser both import the same `ApiResponse` and `SignupBody` types. If you rename a field on one side, `bun run typecheck` shows an error on the other side too, so they can't drift apart.

💡 **Why can't the browser load `.ts` files directly?** Browsers only understand JavaScript. So when `index.html` asks for `/js/login.js`, `server.ts` uses `Bun.build` to convert `client/login.ts` into JavaScript and sends that back.

---

## 🛠️ Common problems

| Problem | Fix |
|---------|-----|
| `bun: command not found` | Bun isn't installed, or the terminal was opened before installing. Close and reopen the terminal (see Step 1). |
| `MONGODB_URI is missing` | You haven't created the `.env` file, it's named wrong (`.env.txt`, `env`), or you ran `bun start` from a different folder. |
| `Bun is not defined` / `Unknown file extension ".ts"` | You ran the app with `node` instead of `bun`. Always use `bun start`. |
| Red squiggles in VS Code but the app runs fine | That's a type error. Bun doesn't check types, but you should still fix it. Run `bun run typecheck` to see the full message. |
| VS Code says `Cannot find name 'Bun'` | Run `bun install` so `@types/bun` is installed, then reload VS Code (**Cmd/Ctrl+Shift+P → Reload Window**). |
| Page works but buttons do nothing | The browser code failed to build. Look at the server terminal for the error, and check the browser console (**F12 → Console**). |
| `bad auth : authentication failed` | Wrong username/password in the connection string. Reset the user's password in Atlas → **Database Access**. |
| `Could not connect ... timed out` / `ECONNREFUSED` | Your IP isn't allowed. Atlas → **Network Access** → add `0.0.0.0/0`. Some college/office Wi-Fi blocks MongoDB — try a mobile hotspot. |
| Password contains `@`, `#`, `/` etc. | These break the URL. Use a password with only letters and numbers, or URL-encode it (`@` → `%40`). |
| `Cannot find module 'express'` | Run `bun install` inside the `vv-login` folder. |
| `EADDRINUSE: port 3000` | Something else uses port 3000. Change `PORT=3001` in `.env`. |
| Page says "Cannot reach the server" | The server isn't running — run `bun start` again. |

---

## 🚀 Challenges (try these next!)

1. Add a **"Confirm password"** field to the signup form and check both match.
2. Show the user's **signup date** (`createdAt`) on the dashboard.
3. Add a **phone number** field to the User model and the form. *(Hint: add it to `IUser`, the schema, `SignupBody` and `PublicUser`, then let `bun run typecheck` tell you what else needs updating.)*
4. Use **JWT (JSON Web Tokens)** or **express-session** so the server — not just `localStorage` — knows who is logged in.
5. Add a **"Show password"** 👁️ toggle button.

> ℹ️ **Note for learners:** This project keeps the login state in `localStorage` to stay simple. Real apps use sessions or tokens so the server can protect private pages — that's Challenge 4!
