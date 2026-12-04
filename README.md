# VV Login — Login & Signup with MongoDB Atlas

A simple example project for students. You will build a web page where a user can:

1. **Sign up** (create an account) — the details are saved in **MongoDB Atlas** (a free cloud database)
2. **Log in** with their email and password
3. See a **dashboard** page and **log out**

**What you'll use:** HTML, CSS, **TypeScript**, **Bun**, **Express**, **MongoDB Atlas**, **Mongoose**

> 👩‍💻 **Want to write the code yourself?** Follow **[CODING_GUIDE.md](CODING_GUIDE.md)**. It builds the whole project file by file, with explanations and a checkpoint after each part.

> ☁️ **Want to put it on the internet?** Follow **[AWS_DEPLOYMENT_GUIDE.md](AWS_DEPLOYMENT_GUIDE.md)**. It deploys to AWS EC2 with free tools, step by step, including a free domain, HTTPS and clean-up. The ready-made server config files are in the [`deploy/`](deploy) folder.

> ⚡ **Prefer serverless?** Follow **[AWS_LAMBDA_GUIDE.md](AWS_LAMBDA_GUIDE.md)** to run it on AWS Lambda instead, all from the browser with AWS CloudShell, using the [`Dockerfile`](Dockerfile) in this folder. (Note: an AWS *Builder ID* is not an AWS account; the guide explains the difference.)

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
├── deploy/            ← Server config files for AWS (see AWS_DEPLOYMENT_GUIDE.md)
│   ├── vv-login.service      ← Keeps the app running (systemd)
│   ├── nginx-vv-login.conf   ← Web server / reverse proxy (Nginx)
│   └── update.sh             ← Deploys the latest code from GitHub
├── Dockerfile         ← Packages the app for AWS Lambda (see AWS_LAMBDA_GUIDE.md)
├── .dockerignore      ← Keeps .env and node_modules out of the image
├── .env.example       ← Template for your secret settings
├── .gitignore         ← Keeps node_modules and .env out of Git
├── bun.lock           ← Exact package versions (created by bun install)
├── tsconfig.json      ← TypeScript settings
└── package.json       ← Project info and dependencies
```

---

## 🖥️ Local server setup (run it on your PC)

You will run the VV Login server **on your own computer**. Your PC is the server, and you open the app in your browser at `http://localhost:3000`. The data is stored online in MongoDB Atlas.

```
  Your PC                                            Internet
 ┌──────────────────────────────────────────┐      ┌──────────────────┐
 │  Browser  ──▶  http://localhost:3000      │      │                  │
 │                    │                      │      │  MongoDB Atlas   │
 │                    ▼                      │      │  (your database) │
 │  Terminal: bun start  (VV Login server) ──┼─────▶│                  │
 └──────────────────────────────────────────┘      └──────────────────┘
```

### Setup checklist

Follow the steps below in order. Tick them off as you go:

| ✔ | Step | What you do | Time |
|---|------|-------------|------|
| ☐ | [Step 1](#-step-1--install-the-tools) | Install **Bun** and **VS Code** | 5 min |
| ☐ | [Step 2](#️-step-2--create-a-free-mongodb-atlas-database) | Create a free **MongoDB Atlas** database and user | 10 min |
| ☐ | [Step 3](#-step-3--get-the-project-onto-your-pc) | Get the **vv-login** folder onto your PC | 2 min |
| ☐ | [Step 4](#-step-4--install-the-projects-packages) | Run `bun install` | 1 min |
| ☐ | [Step 5](#-step-5--add-your-connection-string-env-file) | Create the **`.env`** file with your connection string | 3 min |
| ☐ | [Step 6](#️-step-6--start-the-server) | Run `bun start` and open **http://localhost:3000** | 1 min |
| ☐ | [Step 7](#-step-7--try-it-out) | Sign up, log in and check your data in Atlas | 3 min |

> ⏱️ **First time:** about 25 minutes. **Every time after that:** just open the folder in VS Code and run `bun start` (Step 6).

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

### 🔐 Forgot your database password?

The database password is **not** your Atlas website login password. It belongs to the **database user** you created in step 3 above. Atlas never shows it again, so if you lost it, set a new one:

1. Go to **https://cloud.mongodb.com** and log in.
2. Left menu → **Security** → **Database Access**.
3. Find your user (e.g. `student`) → click **Edit** → **Edit Password**.
4. Click **Autogenerate Secure Password** → **Copy** (or type your own; letters and numbers only).
5. Click **Update User** and wait about 30 seconds.
6. Put the new password in your `.env` file (Step 5).

> No database user yet? On the same page click **Add New Database User** → **Password** → enter a username and password → role **Read and write to any database** → **Add User**.

---

## 📂 Step 3 — Get the project onto your PC

Get the `vv-login` folder in **one** of these ways:

- **From a ZIP file** (shared by your teacher): unzip it somewhere easy to find, like `Documents/vv-login`.
- **From Git** (if the project is in a Git repository):
  ```bash
  git clone <repository-url> vv-login
  ```

Then open it in VS Code:

1. **File → Open Folder…** → choose the `vv-login` folder.
2. Open the terminal inside VS Code: **View → Terminal** (or press <kbd>Ctrl</kbd> + <kbd>`</kbd>).
3. Check you're in the right folder. You should see `package.json` when you list the files:
   - macOS / Linux: `ls`
   - Windows: `dir`

> 💡 If the folder you received has a `node_modules` folder inside, you can delete it. `bun install` creates a fresh one in the next step.

---

## 📦 Step 4 — Install the project's packages

In the VS Code terminal (inside the `vv-login` folder), run:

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

## 🔑 Step 5 — Add your connection string (`.env` file)

1. Make a copy of `.env.example` and name it **`.env`** (exactly that, with the dot).
2. Paste your Atlas connection string into `MONGODB_URI`:
   - Replace `<db_password>` with your database user's password
   - Add the database name **`vvlogin`** right after `.net/`

```env
MONGODB_URI=mongodb+srv://student:MyPass123@cluster0.abcde.mongodb.net/vvlogin?retryWrites=true&w=majority
PORT=3000
```

> 💡 **Creating the file:** in VS Code, right-click `.env.example` → **Copy**, then right-click the empty space → **Paste**, then right-click the copy → **Rename** → type `.env`. Windows File Explorer can hide the extension and save it as `.env.txt` by mistake, so it's easiest to do this in VS Code.

> ⚠️ **Never share or upload your `.env` file.** It contains your password. `.gitignore` already keeps it out of Git.

---

## ▶️ Step 6 — Start the server

In the VS Code terminal, run:

```bash
bun start
```

You should see:

```
✅ Connected to MongoDB Atlas
🚀 VV Login is running at http://localhost:3000
```

🎉 **Your local server is running!** Open **http://localhost:3000** in your browser.

> ⚠️ **Keep the terminal open.** The server only runs while this terminal is open. If you close it, the website stops working.

### Stop the server

Click inside the terminal and press <kbd>Ctrl</kbd> + <kbd>C</kbd> (on Mac too, not Cmd). You'll get your terminal prompt back.

### Start it again next time

1. Open the `vv-login` folder in VS Code.
2. **View → Terminal**.
3. Run `bun start`.

You don't need to run `bun install` or create `.env` again. Those were one-time steps.

### Everyday commands

| Command | What it does |
|---------|--------------|
| `bun start` | Start the server |
| `bun dev` | Start the server, and **restart it automatically** every time you save a server file |
| `bun run typecheck` | Check the code for TypeScript mistakes |
| <kbd>Ctrl</kbd> + <kbd>C</kbd> | Stop the server |

> 💡 If you only change files in `client/`, you don't need to restart. Just refresh the browser page, because the server rebuilds them on every request.

### Open it from your phone (optional)

Your phone or another laptop can open the app too, if it's on the **same Wi-Fi** as your PC:

1. Find your PC's local IP address:
   - **Windows:** run `ipconfig` and look for **IPv4 Address** (e.g. `192.168.1.25`)
   - **macOS:** run `ipconfig getifaddr en0`
   - **Linux:** run `hostname -I`
2. On the phone, open `http://192.168.1.25:3000` (use your own IP).
3. On Windows, if a **firewall** popup asks about Bun, click **Allow** (Private networks).

> 💡 This only works on the same network. To put the app on the internet for anyone to use, you would need to deploy it to a hosting service. That's a good next project!

### Check your types

Bun runs TypeScript **without** checking the types, so it's fast. To find type mistakes, run:

```bash
bun run typecheck
```

No output means no mistakes. 🎉 VS Code also shows the same errors as red squiggly lines while you type.

**Try it:** in `routes/auth.ts`, change `user.name` to `user.nmae` and run `bun run typecheck`. TypeScript tells you `nmae` doesn't exist on a user. Change it back afterwards!

---

## 🧪 Step 7 — Try it out

1. Click **Sign Up**, enter a name, email and password → **Create Account**
2. You'll be switched to **Login** — log in with the same email and password
3. You'll see the **Dashboard** with your name. Click **Logout** to go back.

**See your data in Atlas:** Atlas → **Database** → **Browse Collections** → `vvlogin` → `users`.
You'll see your user, and the password will look like `$argon2id$v=19$m=65536...` — that's the **hash**, not the real password. 🔒

✅ **Setup complete!** Your local server is working and saving data to MongoDB Atlas.

---

## 🏫 Tips for classrooms and labs

- **One Atlas cluster for the whole class?** That works. Give each student their own database name in the connection string so their users don't mix:
  `...mongodb.net/vvlogin_ravi?retryWrites=true...`, `...mongodb.net/vvlogin_asha?...`
- **College Wi-Fi blocks MongoDB?** You'll see `timed out` or `ECONNREFUSED`. Try a mobile hotspot, or ask the lab admin to allow outgoing port **27017**.
- **Lab PCs without admin rights?** The Bun installer installs into your user folder, so it usually doesn't need admin rights.
- **Two projects on port 3000?** Change `PORT=3001` in `.env` and open `http://localhost:3001`.
- **Never share `.env`** in chat groups or upload it to GitHub. It contains the database password.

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
| `bad auth : authentication failed` | Wrong username/password in the connection string. Reset the password (see [Forgot your database password?](#-forgot-your-database-password)). |
| `Could not connect ... timed out` / `ECONNREFUSED` | Your IP isn't allowed. Atlas → **Network Access** → add `0.0.0.0/0`. Some college/office Wi-Fi blocks MongoDB — try a mobile hotspot. |
| Password contains `@`, `#`, `/` etc. | These break the URL. Use a password with only letters and numbers, or URL-encode it (`@` → `%40`). |
| `Cannot find module 'express'` | Run `bun install` inside the `vv-login` folder. |
| `EADDRINUSE: port 3000` | Something else uses port 3000. Change `PORT=3001` in `.env`. |
| Page says "Cannot reach the server" / browser shows "This site can't be reached" | The server isn't running. Did you close the terminal or press Ctrl + C? Run `bun start` again. |
| Phone can't open `http://<your-IP>:3000` | Check the phone is on the same Wi-Fi, you used the right IP, and the firewall allows Bun. Some college Wi-Fi blocks device-to-device connections. |
| `package.json not found` / `Script not found "start"` | Your terminal is in the wrong folder. Open the `vv-login` folder itself in VS Code (Step 3). |

---

## ✏️ Adding a new signup field: "Dept" (Department)

Let's add a **Dept** field (e.g. `CSE`, `ECE`, `MECH`) to the signup form, save it in MongoDB, and show it on the dashboard.

One new field touches **7 files**, because the data travels through every layer of the app:

```
 index.html ──▶ login.ts ──▶ POST /api/signup ──▶ routes/auth.ts ──▶ models/User.ts ──▶ MongoDB
 (input box)    (reads it)    (shared/types.ts)    (checks + saves)    (schema rules)
                                                         │
 dashboard.html ◀── dashboard.ts ◀── login reply ◀──────┘ (sends it back after login)
```

| # | File | What changes |
|---|------|--------------|
| 1 | `shared/types.ts` | Add `dept` to the data the browser sends (`SignupBody`) and receives (`PublicUser`) |
| 2 | `models/User.ts` | Add `dept` to the interface **and** the schema |
| 3 | `routes/auth.ts` | Read, check and save `dept`, and send it back in replies |
| 4 | `public/index.html` | Add the **Dept** input box |
| 5 | `client/login.ts` | Read the input and send it to the server |
| 6 | `public/dashboard.html` | Add a place to show the Dept |
| 7 | `client/dashboard.ts` | Show the Dept |

> 💡 **Tip:** start `bun dev` before you begin, and run `bun run typecheck` after each step. TypeScript will point to the next file that needs changing.

### Step 1: `shared/types.ts`

Add `dept` to **two** interfaces:

```ts
// The user info we send to the browser (never includes the password!)
export interface PublicUser {
  id: string;
  name: string;
  email: string;
  dept: string; // ← NEW
}

// What the browser sends to POST /api/signup
export interface SignupBody {
  name: string;
  email: string;
  dept: string; // ← NEW
  password: string;
}
```

- `SignupBody` = what the **browser sends** at signup
- `PublicUser` = what the **server sends back**, so the dashboard can show it

> Leave `LoginBody` alone. Login still only needs email + password.

### Step 2: `models/User.ts`

**2a.** Add `dept` to the `IUser` interface:

```ts
export interface IUser {
  name: string;
  email: string;
  dept: string; // ← NEW
  password: string; // this is the HASH, never the real password
  createdAt: Date;
  updatedAt: Date;
}
```

**2b.** Add `dept` to the **schema**, between `email` and `password`:

```ts
    email: {
      type: String,
      required: true,
      unique: true, // two users cannot have the same email
      lowercase: true, // "Ravi@Mail.com" is saved as "ravi@mail.com"
      trim: true,
    },
    dept: {            // ← NEW
      type: String,
      required: true,  // signup fails if dept is empty
      trim: true,      // "  CSE " is saved as "CSE"
      uppercase: true, // "cse" is saved as "CSE"
    },
    password: {
```

> ⚠️ **The most common mistake: forgetting the schema.** Mongoose **silently throws away** any field that isn't in the schema. If you only update the interface, everything *looks* fine, with no errors, but `dept` is **never saved**. Always update **both** 2a and 2b.

### Step 3: `routes/auth.ts`

There are **5 small changes** in this file.

**3a. Signup: read `dept`** from the request:

```ts
      const { name, email, dept, password } = req.body;
```

**3b. Signup: check it's filled in:**

```ts
      if (!name || !email || !dept || !password) {
        res.status(400).json({ message: "Please fill in all fields." });
        return;
      }
```

**3c. Signup: save it** (easy to forget!):

```ts
      const user = await User.create({ name, email, dept, password: hashedPassword });
```

**3d. Signup: send it back** in the success reply:

```ts
      res.status(201).json({
        message: "Signup successful! You can now login.",
        user: { id: user._id.toString(), name: user.name, email: user.email, dept: user.dept },
      });
```

**3e. Login: send it back** in the login reply (scroll down to `// 4. Success!`):

```ts
      res.json({
        message: `Welcome back, ${user.name}!`,
        user: { id: user._id.toString(), name: user.name, email: user.email, dept: user.dept },
      });
```

> 💡 Steps 3d and 3e are required. After Step 1, `PublicUser` has `dept`, so if you skip them, `bun run typecheck` reports *"Property 'dept' is missing"*.

### Step 4: `public/index.html`

Add the input to the **signup form**, between Email and Password:

```html
      <label>Email</label>
      <input type="email" id="signupEmail" placeholder="you@example.com" required />

      <label>Dept</label>
      <input type="text" id="signupDept" placeholder="e.g. CSE" required />

      <label>Password</label>
```

<details>
<summary><b>Prefer a dropdown list instead of a text box? Click here</b></summary>

A `<select>` stops typos like "CES" or "C.S.E":

```html
      <label>Dept</label>
      <select id="signupDept" required>
        <option value="">-- Select your department --</option>
        <option value="CSE">CSE</option>
        <option value="ECE">ECE</option>
        <option value="EEE">EEE</option>
        <option value="MECH">MECH</option>
        <option value="CIVIL">CIVIL</option>
      </select>
```

Add `select` to the input styles in `public/style.css` so it looks the same as the text boxes:

```css
input,
select {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 15px;
}
```

In Step 5, use `HTMLSelectElement` instead of `HTMLInputElement`:

```ts
    dept: getEl<HTMLSelectElement>("signupDept").value,
```

</details>

### Step 5: `client/login.ts`

In the **SIGNUP** section, read the new input and add it to the data sent to the server:

```ts
  const data: SignupBody = {
    name: getEl<HTMLInputElement>("signupName").value,
    email: getEl<HTMLInputElement>("signupEmail").value,
    dept: getEl<HTMLInputElement>("signupDept").value, // ← NEW
    password: getEl<HTMLInputElement>("signupPassword").value,
  };
```

> ⚠️ The id `"signupDept"` must match the HTML **exactly**, including capital letters. If it doesn't, the browser console (**F12**) shows `Element #signupDept not found in the HTML`.

### Step 6: `public/dashboard.html`

Add a line under the email:

```html
    <p>You are logged in as <span id="userEmail"></span></p>
    <p>Dept: <strong id="userDept"></strong></p>
```

### Step 7: `client/dashboard.ts`

Inside the `else { ... }` block, show the dept:

```ts
} else {
  document.getElementById("userName")!.textContent = user.name;
  document.getElementById("userEmail")!.textContent = user.email;
  document.getElementById("userDept")!.textContent = user.dept || "Not set"; // ← NEW
  // The "!" tells TypeScript: "trust me, this element exists in the HTML"
}
```

`|| "Not set"` shows "Not set" for **old users** who signed up before Dept existed (see below).

### ✅ Test your changes

1. **Type check:** this should print no errors.
   ```bash
   bun run typecheck
   ```
2. **Restart** the server if you're using `bun start`. `bun dev` restarts by itself.
3. Open **http://localhost:3000** and **refresh** the page (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd>, or <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd> on Mac).
4. Click **Sign Up**. You should see the new **Dept** box.
5. Sign up with a **new** email and Dept `cse`.
6. **Log in**. The dashboard should show **Dept: CSE** (uppercase, thanks to `uppercase: true`).
7. **Check Atlas:** **Browse Collections → `vvlogin` → `users`**. The new user's document has `dept: "CSE"`.

### ❗ Users who signed up before you added Dept

Old user documents in MongoDB **don't have** a `dept` field. MongoDB doesn't add it automatically.

- They can still **log in**, and their dashboard shows **"Dept: Not set"**.
- To fix one: in Atlas **Browse Collections**, click ✏️ on the user's document and add a field `dept` with a value like `"CSE"`. Or delete old test users and sign up again.

### 🆘 Troubleshooting Dept

| Problem | Cause | Fix |
|---------|-------|-----|
| Dept box doesn't appear | Browser is showing the old page | Hard refresh (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd>). Check you edited the **signup** form in `index.html`. |
| Signup button does nothing | `id` in HTML ≠ `id` in `login.ts` | Press **F12 → Console**. Make both say `signupDept`. |
| "Please fill in all fields" even though Dept is filled in | `login.ts` isn't sending `dept` (Step 5) | Add the `dept:` line to `data` in `login.ts` |
| Signup works but **no `dept` in Atlas** | Missing from the **schema** (Step 2b) or from `User.create()` (Step 3c) | Add it to both, restart, and sign up a **new** user |
| Dashboard shows "Not set" for a **new** user | Not sent back in the **login** reply (Step 3e) | Add `dept: user.dept` to the login `res.json(...)`, then log out and log in again |
| `Property 'dept' is missing in type ...` | A step was skipped | The error shows the file and line number. That's the next place to add `dept`. |

> 🎯 **The pattern:** to add **any** field (phone, year, roll number…), follow the same 7 steps. **Types → Model (interface + schema) → Route → HTML → Browser code → Dashboard.**

---

## 🚀 Challenges (try these next!)

1. Add a **"Confirm password"** field to the signup form and check both match.
2. Show the user's **signup date** (`createdAt`) on the dashboard.
3. Add a **phone number** field to the User model and the form. *(Hint: follow the same 7 steps as [Adding a new signup field: "Dept"](#️-adding-a-new-signup-field-dept-department).)*
4. Use **JWT (JSON Web Tokens)** or **express-session** so the server — not just `localStorage` — knows who is logged in.
5. Add a **"Show password"** 👁️ toggle button.

> ℹ️ **Note for learners:** This project keeps the login state in `localStorage` to stay simple. Real apps use sessions or tokens so the server can protect private pages — that's Challenge 4!
