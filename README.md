# VV Login — Login & Signup with MongoDB Atlas

A simple example project for students. You will build a web page where a user can:

1. **Sign up** (create an account) — the details are saved in **MongoDB Atlas** (a free cloud database)
2. **Log in** with their email and password
3. See a **dashboard** page and **log out**

**What you'll use:** HTML, CSS, JavaScript, **Node.js**, **Express**, **MongoDB Atlas**, **Mongoose**, **bcryptjs**

---

## 📁 Project structure

```
vv-login/
├── server.js          ← Starts the server and connects to MongoDB
├── models/
│   └── User.js        ← What a "User" looks like in the database
├── routes/
│   └── auth.js        ← /api/signup and /api/login logic
├── public/            ← Files the browser sees
│   ├── index.html     ← Login + Signup page
│   ├── dashboard.html ← Page shown after login
│   ├── script.js      ← Browser code that talks to the server
│   └── style.css      ← Styling
├── .env.example       ← Template for your secret settings
├── .gitignore         ← Keeps node_modules and .env out of Git
└── package.json       ← Project info and dependencies
```

---

## ✅ Step 1 — Install the tools

| Tool | Why | Get it |
|------|-----|--------|
| **Node.js** (v18 or newer) | Runs JavaScript on your computer | https://nodejs.org (choose **LTS**) |
| **VS Code** | Code editor | https://code.visualstudio.com |

Check that Node.js is installed. Open a terminal and run:

```bash
node -v
```

```bash
npm -v
```

Both should print a version number.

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
npm install express mongoose bcryptjs dotenv
```

What each package does:

| Package | Purpose |
|---------|---------|
| `express` | Creates the web server and API routes |
| `mongoose` | Lets us talk to MongoDB easily |
| `bcryptjs` | Scrambles (hashes) passwords so we never store the real password |
| `dotenv` | Reads secret settings from the `.env` file |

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
npm start
```

You should see:

```
✅ Connected to MongoDB Atlas
🚀 VV Login is running at http://localhost:3000
```

Open **http://localhost:3000** in your browser.

> 💡 Use `npm run dev` instead to auto-restart the server every time you save a file.

---

## 🧪 Step 6 — Try it out

1. Click **Sign Up**, enter a name, email and password → **Create Account**
2. You'll be switched to **Login** — log in with the same email and password
3. You'll see the **Dashboard** with your name. Click **Logout** to go back.

**See your data in Atlas:** Atlas → **Database** → **Browse Collections** → `vvlogin` → `users`.
You'll see your user, and the password will look like `$2b$10$Xy...` — that's the **hash**, not the real password. 🔒

---

## 🧠 How it works (the flow)

```
 Browser (index.html + script.js)          Server (Express)                 MongoDB Atlas
 ────────────────────────────────          ────────────────                 ─────────────
 Fill Sign Up form
   └─ fetch POST /api/signup  ───────────▶ routes/auth.js
                                            • check fields
                                            • is email already used? ─────▶ findOne()
                                            • bcrypt.hash(password)
                                            • save user  ─────────────────▶ users collection
   ◀──────────── "Signup successful!" ─────┘

 Fill Login form
   └─ fetch POST /api/login   ───────────▶ routes/auth.js
                                            • find user by email ─────────▶ findOne()
                                            • bcrypt.compare(password, hash)
   ◀──────────── "Welcome back!" + user ───┘
   └─ save user in localStorage → go to dashboard.html
```

### Key ideas to understand

- **API route** — a URL the browser sends data to (`/api/signup`, `/api/login`). The server replies with JSON.
- **Schema / Model** — `models/User.js` defines the fields every user has: `name`, `email`, `password`.
- **Password hashing** — `bcrypt.hash()` turns `MyPass123` into a scrambled string. On login, `bcrypt.compare()` checks if the typed password matches the hash. Even if someone sees the database, they can't read the passwords.
- **`unique: true`** on email — two people cannot register with the same email.
- **Same error for wrong email or wrong password** — "Invalid email or password". This way, attackers can't find out which emails are registered.
- **`.env`** — keeps secrets out of your code.

---

## 🛠️ Common problems

| Problem | Fix |
|---------|-----|
| `MONGODB_URI is missing` | You haven't created the `.env` file, or it's named wrong (`.env.txt`, `env`). |
| `bad auth : authentication failed` | Wrong username/password in the connection string. Reset the user's password in Atlas → **Database Access**. |
| `Could not connect ... timed out` / `ECONNREFUSED` | Your IP isn't allowed. Atlas → **Network Access** → add `0.0.0.0/0`. Some college/office Wi-Fi blocks MongoDB — try a mobile hotspot. |
| Password contains `@`, `#`, `/` etc. | These break the URL. Use a password with only letters and numbers, or URL-encode it (`@` → `%40`). |
| `Cannot find module 'express'` | Run `npm install express mongoose bcryptjs dotenv` inside the `vv-login` folder. |
| `EADDRINUSE: port 3000` | Something else uses port 3000. Change `PORT=3001` in `.env`. |
| Page says "Cannot reach the server" | The server isn't running — run `npm start` again. |

---

## 🚀 Challenges (try these next!)

1. Add a **"Confirm password"** field to the signup form and check both match.
2. Show the user's **signup date** (`createdAt`) on the dashboard.
3. Add a **phone number** field to the User model and the form.
4. Use **JWT (JSON Web Tokens)** or **express-session** so the server — not just `localStorage` — knows who is logged in.
5. Add a **"Show password"** 👁️ toggle button.

> ℹ️ **Note for learners:** This project keeps the login state in `localStorage` to stay simple. Real apps use sessions or tokens so the server can protect private pages — that's Challenge 4!
