# VV Login: From Scratch to AWS Deployment

A step-by-step technical guide to taking a small web project from **your laptop** to a **live website on AWS** that anyone can open, using **only free tools**.

We use the **VV Login** project as the example, but the same steps work for almost any small Node.js/Bun web app.

> ⏱️ **Time needed:** about 2–3 hours the first time.
> 💰 **Cost:** ₹0 / $0 if you stay inside the AWS Free Tier credits (explained in Part 3). **Always do the clean-up in Part 15 when you're finished.**

---

## 📑 Contents

- [Part 0: The big picture](#part-0-the-big-picture)
- [Part 1: The free tools we'll use](#part-1-the-free-tools-well-use)
- [Part 2: Build and run the project locally](#part-2-build-and-run-the-project-locally)
- [Part 3: Put the code on GitHub](#part-3-put-the-code-on-github)
- [Part 4: Create and secure your AWS account](#part-4-create-and-secure-your-aws-account)
- [Part 5: Launch an EC2 server](#part-5-launch-an-ec2-server)
- [Part 6: Give the server a fixed IP (Elastic IP)](#part-6-give-the-server-a-fixed-ip-elastic-ip)
- [Part 7: Connect to the server with SSH](#part-7-connect-to-the-server-with-ssh)
- [Part 8: Install the software on the server](#part-8-install-the-software-on-the-server)
- [Part 9: Deploy the code and run it](#part-9-deploy-the-code-and-run-it)
- [Part 10: Keep it running with systemd and Nginx](#part-10-keep-it-running-with-systemd-and-nginx)
- [Part 11: Free domain name and HTTPS](#part-11-free-domain-name-and-https)
- [Part 12: Deploying updates](#part-12-deploying-updates)
- [Part 13 (optional): Automatic deploys with GitHub Actions](#part-13-optional-automatic-deploys-with-github-actions)
- [Part 14: Logs, monitoring and troubleshooting](#part-14-logs-monitoring-and-troubleshooting)
- [Part 15: Costs and clean-up](#part-15-costs-and-clean-up)
- [Command cheat sheet](#-command-cheat-sheet)

---

## Part 0: The big picture

### What "deployment" means

On your laptop, the app runs at `http://localhost:3000`, and **only you** can open it. **Deployment** means running it on a computer that is **always on** and **reachable from the internet**. We'll rent that computer from **AWS** (Amazon Web Services).

### The architecture we'll build

```
                         INTERNET
                            │
   Visitor's browser ───────┼──▶ https://vvlogin-ravi.duckdns.org
                            │         (free domain → points to our Elastic IP)
                            ▼
 ┌──────────────────── AWS EC2 server (Ubuntu Linux) ────────────────────┐
 │                                                                        │
 │  Security Group (firewall): allows only ports 22 (SSH), 80, 443        │
 │                            │                                           │
 │                            ▼                                           │
 │   Nginx  (port 80 / 443)  ── handles HTTPS, forwards requests ──┐      │
 │                                                                  ▼      │
 │   systemd ── keeps running ──▶  Bun + Express app (port 3000)          │
 │                                  /home/ubuntu/vv-login                 │
 └───────────────────────────────────────────┬────────────────────────────┘
                                             │ (connection string in .env)
                                             ▼
                                   MongoDB Atlas (free M0 cluster)
```

### The journey

```
 ① Code on laptop ──▶ ② Push to GitHub ──▶ ③ AWS server pulls code ──▶ ④ Runs 24/7 ──▶ ⑤ Domain + HTTPS
     (Part 2)             (Part 3)             (Parts 4–9)                 (Part 10)        (Part 11)
```

### Key words

| Word | Meaning |
|------|---------|
| **Server** | A computer that runs your app and answers requests |
| **EC2** | *Elastic Compute Cloud*: AWS's service for renting virtual servers ("instances") |
| **Instance** | One virtual server on EC2 |
| **AMI** | *Amazon Machine Image*: the operating system the server starts with (we use Ubuntu) |
| **Region** | The AWS data centre location, e.g. Mumbai (`ap-south-1`) |
| **SSH** | A secure way to type commands on a remote server from your laptop |
| **Key pair** | Your "password file" (`.pem`) used for SSH |
| **Security Group** | AWS's firewall: decides which ports are open |
| **Elastic IP** | A fixed public IP address that doesn't change |
| **Reverse proxy** | A program (Nginx) that receives web traffic and forwards it to your app |
| **systemd** | Linux's service manager: starts your app on boot and restarts it if it crashes |
| **DNS** | The internet's phone book: turns `vvlogin.duckdns.org` into an IP address |
| **HTTPS / TLS** | Encrypted web traffic (the 🔒 in the browser) |

---

## Part 1: The free tools we'll use

| # | Tool | What it's for | Cost | Get it |
|---|------|---------------|------|--------|
| 1 | **VS Code** | Code editor | Free | https://code.visualstudio.com |
| 2 | **Bun** | Runs the app and installs packages | Free, open source | https://bun.sh |
| 3 | **Git** | Tracks code changes and uploads code to GitHub | Free, open source | https://git-scm.com |
| 4 | **GitHub** | Stores your code online; the server downloads it from here | Free account | https://github.com |
| 5 | **MongoDB Atlas** | Cloud database (**M0** cluster) | Free forever (512 MB) | https://www.mongodb.com/cloud/atlas |
| 6 | **AWS account** | The cloud provider | Free plan with credits | https://aws.amazon.com/free |
| 7 | **Amazon EC2** | The virtual server | Free Tier eligible (`t3.micro`) | Inside AWS |
| 8 | **Ubuntu Server LTS** | Server operating system | Free | Chosen inside AWS |
| 9 | **OpenSSH** | Connect to the server from your terminal | Free, built into Windows 10/11, macOS, Linux | Already installed |
| 10 | **Nginx** | Web server / reverse proxy | Free, open source | Installed on the server |
| 11 | **systemd** | Keeps the app running | Free, built into Ubuntu | Already installed |
| 12 | **DuckDNS** | Free domain name like `yourname.duckdns.org` | Free | https://www.duckdns.org |
| 13 | **Certbot + Let's Encrypt** | Free HTTPS certificate (🔒) | Free | Installed on the server |
| 14 | **AWS Budgets** | Emails you before you spend money | Free | Inside AWS |
| 15 | **GitHub Actions** *(optional)* | Deploys automatically when you push code | Free for public repos (and free minutes for private ones) | Inside GitHub |

### Why these choices?

- **EC2 (a plain virtual server)** instead of "managed" services: it's Free Tier eligible, and you see and learn **every layer** (Linux, firewall, web server, process manager), which is exactly what interviews and real jobs expect.
- **Nginx** in front of the app: it's the industry standard, makes HTTPS easy, and lets the app stay on port 3000 without admin rights.
- **MongoDB Atlas** instead of installing MongoDB on the server: it's free, has backups, and keeps the small 1 GB server free for the app.
- **DuckDNS** instead of buying a domain: free, and HTTPS needs a domain name.

---

## Part 2: Build and run the project locally

Before deploying anything, the app must work on your laptop.

1. Install **VS Code**, **Bun** and **Git** (see the table above).
   Check them:
   ```bash
   bun --version
   ```
   ```bash
   git --version
   ```
2. Create your **MongoDB Atlas** database and get your connection string: see **Step 2** of [README.md](README.md).
3. Build the project:
   - Writing it yourself? Follow [CODING_GUIDE.md](CODING_GUIDE.md).
   - Already have the code? Run `bun install`, create `.env`, then `bun start` (see [README.md](README.md) Steps 3–6).
4. Open http://localhost:3000, sign up and log in.

✅ **Checkpoint:** the app works locally. **Never deploy code that doesn't work locally.** It's much harder to debug on a server.

---

## Part 3: Put the code on GitHub

The server will download your code from GitHub. GitHub also keeps a history of every change.

### 3.1 Make sure secrets stay private

Open `.gitignore`. It must contain:

```gitignore
node_modules/
.env
```

> ⚠️ **`.env` must NEVER be uploaded.** It contains your database password. Bots scan GitHub for leaked passwords within minutes.

### 3.2 Configure Git (one time only)

```bash
git config --global user.name "Your Name"
```

```bash
git config --global user.email "you@example.com"
```

### 3.3 Create the GitHub repository

1. Log in to **https://github.com** → click **➕ → New repository**.
2. **Repository name:** `vv-login`
3. **Visibility:** **Public** is simplest for learning. (**Private** works too; see Part 9.1.)
4. Do **not** tick "Add a README" (the project already has one).
5. Click **Create repository**. Keep the page open; it shows your repository URL.

### 3.4 Upload (push) your code

In the VS Code terminal, inside the `vv-login` folder:

```bash
git init
```

```bash
git add .
```

```bash
git status
```

👀 **Check the list carefully:** `.env` and `node_modules` must **not** appear. If they do, fix `.gitignore` first, then run `git rm -r --cached .env node_modules` and `git add .` again.

```bash
git commit -m "First version of VV Login"
```

```bash
git branch -M main
```

Replace `YOUR-USERNAME` with your GitHub username:

```bash
git remote add origin https://github.com/YOUR-USERNAME/vv-login.git
```

```bash
git push -u origin main
```

The first push opens a browser window to sign in to GitHub.

✅ **Checkpoint:** refresh your GitHub repository page. You should see your files, and **no `.env`**.

> 💡 If the folder was already a Git repository, `git init` just says "Reinitialized", which is fine. If `git remote add` says *remote origin already exists*, use `git remote set-url origin <url>` instead.

---

## Part 4: Create and secure your AWS account

### 4.1 Sign up

1. Go to **https://aws.amazon.com/free** → **Create a free account**.
2. Enter an email, account name, and verify the email.
3. Choose the **Free plan** when asked to pick a plan.
4. Enter your contact details.
5. Add a **debit/credit card**. AWS needs it for identity verification; there's usually a small temporary charge that is refunded.
6. Verify your phone number.

#### 💳 How the AWS Free Tier works (for accounts created after 15 July 2025)

| Item | Details |
|------|---------|
| **Credits** | About **$100** when you sign up, plus up to **$100 more** for completing activities such as launching an EC2 instance and setting up a budget |
| **How long** | **6 months**, or until the credits run out, whichever comes first |
| **What's covered** | Free-tier-eligible services, paid for out of your credits |
| **When it ends** | On the Free plan, AWS **will not charge your card**. At the end you must **upgrade to a paid plan** or the account is closed and its resources are deleted. |

> AWS changes these terms from time to time. Check the current details at https://aws.amazon.com/free before you start.

A `t3.micro` server running 24/7 plus its public IP uses only a small part of the credits per month, so this project fits comfortably.

### 4.2 Secure the account (do NOT skip)

Your AWS login is very valuable to hackers, who use stolen accounts to mine cryptocurrency.

1. **Turn on MFA** (multi-factor authentication) for the root user:
   top-right account name → **Security credentials** → **Multi-factor authentication (MFA)** → **Assign MFA device** → **Authenticator app** (e.g. Google Authenticator, Microsoft Authenticator) → scan the QR code.
2. **Never** create access keys for the root user, and never share your password.

### 4.3 Create a budget alert

This emails you before money is spent.

1. Search the console for **Budgets** → open **Billing and Cost Management → Budgets** → **Create budget**.
2. Choose **Use a template (simplified)** → **Monthly cost budget**.
3. **Budgeted amount:** `5` (USD).
4. **Email recipients:** your email.
5. **Create budget**.

You'll get emails as actual and forecasted spending approach the amount. Also check **Billing and Cost Management → Credits** from time to time to see your remaining credits.

### 4.4 Pick a region

Top-right of the console, choose the region **closest to your users**, e.g. **Asia Pacific (Mumbai) `ap-south-1`** for India.

> ⚠️ Resources are created **inside a region**. If you later "can't find" your server, check you're in the same region!

> 💡 **Tip:** create your MongoDB Atlas cluster in the **same AWS region** (Atlas lets you choose "AWS / Mumbai"). The app and database are then close together, so it's faster.

---

## Part 5: Launch an EC2 server

1. In the AWS console search bar, type **EC2** → open it.
2. Click **Launch instance**.

Fill in the form:

| Section | What to choose | Why |
|---------|----------------|-----|
| **Name** | `vv-login-server` | So you can recognise it |
| **Application and OS Images (AMI)** | **Ubuntu** → **Ubuntu Server 26.04 LTS** (or 24.04 LTS), **64-bit (x86)**, marked **Free tier eligible** | Popular, well-documented Linux |
| **Instance type** | **`t3.micro`** (2 vCPU, 1 GiB RAM), marked **Free tier eligible** | Plenty: VV Login uses about 100 MB and Nginx about 60 MB |
| **Key pair (login)** | **Create new key pair** → name `vv-login-key` → type **RSA** → format **`.pem`** → **Create key pair** | Your SSH "password file" |
| **Network settings** | Click **Edit**, see below | Firewall rules |
| **Configure storage** | **8–20 GiB**, **gp3** | The free tier includes up to 30 GB |

> 💡 Older AWS accounts (created before 15 July 2025) may see **`t2.micro`** as the free option. Use that instead.

### The key pair file (`vv-login-key.pem`)

The browser downloads **`vv-login-key.pem`**. **This is the only copy.** If you lose it, you can't log in to the server.

- Move it to a safe folder, e.g. `~/.ssh/` (Mac/Linux) or `C:\Users\<you>\.ssh\` (Windows).
- **Never** put it in your project folder or on GitHub.

### Network settings (Security Group = firewall)

Under **Network settings**, click **Edit**, and set up the **inbound** rules:

| Type | Port | Source | Why |
|------|------|--------|-----|
| **SSH** | 22 | **My IP** | Only **your** computer can log in |
| **HTTP** | 80 | Anywhere (`0.0.0.0/0`) | Visitors can open the website |
| **HTTPS** | 443 | Anywhere (`0.0.0.0/0`) | Visitors can open the secure website |

- Make sure **Auto-assign public IP** is **Enable**.
- The simple form shows these as tick-boxes: ✅ *Allow SSH traffic from **My IP***, ✅ *Allow HTTPS traffic from the internet*, ✅ *Allow HTTP traffic from the internet*.

> 🔒 **Do NOT open port 3000.** Visitors reach the app through Nginx on ports 80 and 443. Keeping 3000 closed means nobody can bypass Nginx.

> ⚠️ **"My IP" changes** when you move to a different Wi-Fi (home ↔ college). If SSH later times out, go to **EC2 → Security Groups → your group → Edit inbound rules** and set SSH's source to **My IP** again.

3. Click **Launch instance** → **View all instances**.
4. Wait until **Instance state = Running** and **Status check = 2/2 checks passed** (2–3 minutes).

✅ **Checkpoint:** your instance is **Running**.

---

## Part 6: Give the server a fixed IP (Elastic IP)

The automatic public IP **changes every time you stop and start** the server. That would break your domain name and the MongoDB Atlas allow-list. An **Elastic IP** stays the same.

1. **EC2 → Network & Security → Elastic IPs** → **Allocate Elastic IP address** → **Allocate**.
2. Select the new IP → **Actions → Associate Elastic IP address**.
3. **Instance:** choose `vv-login-server` → **Associate**.
4. **Write down this IP** (e.g. `13.233.45.67`). We'll call it **`YOUR_SERVER_IP`** from now on.

> 💰 Public IPv4 addresses cost about **$0.005 per hour**, which comes out of your credits. An Elastic IP that is **not attached** to a running server is still charged, so always **release** it during clean-up (Part 15).

---

## Part 7: Connect to the server with SSH

### 7.1 Protect the key file (one time)

SSH refuses to use a key file that other users can read.

**macOS / Linux:**

```bash
chmod 400 ~/.ssh/vv-login-key.pem
```

**Windows (PowerShell):**

```bash
icacls "$env:USERPROFILE\.ssh\vv-login-key.pem" /inheritance:r /grant:r "$($env:USERNAME):(R)"
```

### 7.2 Connect

The username for Ubuntu servers on AWS is always **`ubuntu`**.

**macOS / Linux:**

```bash
ssh -i ~/.ssh/vv-login-key.pem ubuntu@YOUR_SERVER_IP
```

**Windows (PowerShell):**

```bash
ssh -i "$env:USERPROFILE\.ssh\vv-login-key.pem" ubuntu@YOUR_SERVER_IP
```

The first time, SSH asks *"Are you sure you want to continue connecting?"*. Type **`yes`**.

✅ **Checkpoint:** your prompt changes to something like:

```
ubuntu@ip-172-31-5-20:~$
```

🎉 You're now typing commands **on the AWS server**. Everything in Parts 8–11 is typed **here**, not on your laptop.

> 💡 **Two terminals:** keep one VS Code terminal for your laptop and open a second one for SSH. Always check the prompt (`ubuntu@ip-...`) to know which computer you're on!

**Can't connect?**

| Message | Fix |
|---------|-----|
| `Connection timed out` | The Security Group SSH rule doesn't allow your current IP. Set it to **My IP** again (Part 5). |
| `Permission denied (publickey)` | Wrong key file, or wrong username (it must be `ubuntu`) |
| `UNPROTECTED PRIVATE KEY FILE` | Do step 7.1 |

> 🌐 **Alternative:** **EC2 → Instances → select it → Connect → EC2 Instance Connect** opens a terminal in your browser. It only works if the SSH rule allows AWS's Instance Connect service, so with "My IP" only, use your own terminal instead.

To leave the server, type `exit`.

---

## Part 8: Install the software on the server

Run these commands **on the server** (in the SSH terminal), one at a time.

### 8.1 Update Ubuntu

```bash
sudo apt update && sudo apt upgrade -y
```

- `sudo` = run as administrator.
- `apt` = Ubuntu's package installer (like an app store for the command line).

> If a purple screen asks which services to restart, press **Enter** to accept the defaults.

### 8.2 Install the basics: Git, unzip and Nginx

```bash
sudo apt install -y git unzip nginx
```

- **git**: download your code from GitHub
- **unzip**: needed by the Bun installer
- **nginx**: the web server

### 8.3 Install Bun

```bash
curl -fsSL https://bun.sh/install | bash
```

```bash
source ~/.bashrc
```

```bash
bun --version
```

Bun is installed at **`/home/ubuntu/.bun/bin/bun`**. We'll need that path in Part 10.

> 💡 The installer adds `bun` to your PATH through `~/.bashrc`, which only runs in **interactive** terminals like your SSH session. systemd and automated scripts (Part 13) don't read it, so they always use the **full path** `/home/ubuntu/.bun/bin/bun`.

### 8.4 Check Nginx is running

```bash
systemctl status nginx --no-pager
```

You should see **`active (running)`** in green.

> If it says `inactive (dead)` instead, start it and turn on start-at-boot:
> ```bash
> sudo systemctl enable --now nginx
> ```

✅ **Checkpoint:** open **`http://YOUR_SERVER_IP`** in your laptop's browser. You should see **"Welcome to nginx!"** 🎉
That page proves the server, the firewall (port 80) and the Elastic IP all work.

---

## Part 9: Deploy the code and run it

### 9.1 Download the code from GitHub

**Public repository:**

```bash
cd ~
```

```bash
git clone https://github.com/YOUR-USERNAME/vv-login.git
```

```bash
cd vv-login
```

<details>
<summary><b>Private repository? Click here (use a read-only Deploy Key)</b></summary>

A **deploy key** is an SSH key that can read **only this one repository**. That's safer than using your own GitHub password.

1. On the server, create a key (press Enter at every question):
   ```bash
   ssh-keygen -t ed25519 -C "vv-login-server" -f ~/.ssh/github_deploy
   ```
2. Show the **public** key and copy the whole line:
   ```bash
   cat ~/.ssh/github_deploy.pub
   ```
3. On GitHub: your repository → **Settings → Deploy keys → Add deploy key** → paste it → leave **Allow write access** unticked → **Add key**.
4. Tell SSH to use this key for GitHub:
   ```bash
   printf "Host github.com\n  IdentityFile ~/.ssh/github_deploy\n" >> ~/.ssh/config
   ```
5. Clone with the **SSH** URL:
   ```bash
   git clone git@github.com:YOUR-USERNAME/vv-login.git
   ```
   Type `yes` when asked about GitHub's fingerprint. Then run `cd vv-login`.

</details>

### 9.2 Install the packages

```bash
bun install --production --frozen-lockfile
```

- `--production` skips the dev-only tools (TypeScript, type packages). The server doesn't need them, because Bun runs `.ts` files directly.
- `--frozen-lockfile` installs **exactly** the versions in `bun.lock`, the same ones you tested on your laptop.

### 9.3 Create the `.env` file on the server

`.env` is not on GitHub (good!), so create it on the server with the **nano** text editor:

```bash
nano .env
```

Type (or paste with **right-click** / **Ctrl+Shift+V**) your values:

```env
MONGODB_URI=mongodb+srv://student:YourPassword@cluster0.abcde.mongodb.net/vvlogin?retryWrites=true&w=majority
PORT=3000
```

Save and exit nano: **Ctrl+O** → **Enter** (save), then **Ctrl+X** (exit).

Make it readable **only** by you:

```bash
chmod 600 .env
```

### 9.4 Allow the server in MongoDB Atlas

Atlas blocks unknown IP addresses. Add the server's Elastic IP:

1. Atlas → **Security → Network Access** → **Add IP Address**.
2. **Access List Entry:** `YOUR_SERVER_IP/32` (the `/32` means "exactly this one IP").
3. **Comment:** `AWS EC2 vv-login` → **Confirm**.
4. Wait until the status says **Active** (about 1 minute).

> 💡 If you used `0.0.0.0/0` ("allow from anywhere") during class, the server already works. For a real deployment, use only the server's IP. This is one of the benefits of the Elastic IP.

### 9.5 Test-run the app

```bash
bun start
```

You should see:

```
✅ Connected to MongoDB Atlas
🚀 VV Login is running at http://localhost:3000
```

Open a **second** SSH terminal, or press **Ctrl+C** after the next command, and test it from the server itself:

```bash
curl -s http://localhost:3000 | head -5
```

You should see the first lines of `index.html`.

Press **Ctrl+C** to stop the app. It's not reachable from the internet yet, because port 3000 is closed (on purpose). Nginx will fix that.

> ❌ **Error instead?** Read the line starting with ❌, as in the README's *Common problems*. On a server, the usual causes are: a typo in `.env`, or the server's IP missing from Atlas **Network Access**.

---

## Part 10: Keep it running with systemd and Nginx

Right now the app stops as soon as you close the SSH window. Let's fix that.

### 10.1 Run the app as a service with systemd

**systemd** is Linux's built-in service manager. It will:
- ✅ start VV Login when the server boots
- ✅ restart it automatically if it crashes
- ✅ keep it running after you log out
- ✅ collect its logs

The project already includes the service file, [`deploy/vv-login.service`](deploy/vv-login.service):

```ini
[Unit]
Description=VV Login (Bun + Express)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=ubuntu
# Bun reads the .env file from this folder
WorkingDirectory=/home/ubuntu/vv-login
ExecStart=/home/ubuntu/.bun/bin/bun server.ts
Environment=NODE_ENV=production
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

| Line | Meaning |
|------|---------|
| `After=network-online.target` | Start only after the network is up (we need to reach Atlas) |
| `User=ubuntu` | Run as the normal `ubuntu` user, **not** as root (safer) |
| `WorkingDirectory=` | Run from the project folder, which is where Bun finds `.env` |
| `ExecStart=` | The command to run. systemd needs the **full path** to `bun`. |
| `Restart=always` + `RestartSec=5` | If the app crashes, wait 5 seconds and restart it |
| `WantedBy=multi-user.target` | Start automatically when the server boots |

Install and start it:

```bash
sudo cp ~/vv-login/deploy/vv-login.service /etc/systemd/system/
```

```bash
sudo systemctl daemon-reload
```

```bash
sudo systemctl enable --now vv-login
```

- `daemon-reload` = "systemd, re-read your service files"
- `enable --now` = "start it now, **and** on every boot"

Check it:

```bash
systemctl status vv-login --no-pager
```

✅ Look for **`active (running)`** and the log line **`✅ Connected to MongoDB Atlas`**.

### 10.2 Put Nginx in front (reverse proxy)

Nginx listens on port **80** (the normal web port) and forwards each request to the app on **3000**. The config is in [`deploy/nginx-vv-login.conf`](deploy/nginx-vv-login.conf):

```nginx
server {
    listen 80;
    listen [::]:80;

    # "_" = answer for any address. Change this to your domain in Part 11
    server_name _;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

| Line | Meaning |
|------|---------|
| `listen 80` | Accept normal web traffic (IPv4 and IPv6) |
| `server_name _` | Answer for any address. We change this to the domain later. |
| `location /` | For **every** URL… |
| `proxy_pass http://127.0.0.1:3000` | …forward it to our app on this same server |
| `proxy_set_header ...` | Pass along the original visitor's details (host, IP, http/https) |

Install it:

```bash
sudo cp ~/vv-login/deploy/nginx-vv-login.conf /etc/nginx/sites-available/vv-login
```

```bash
sudo ln -s /etc/nginx/sites-available/vv-login /etc/nginx/sites-enabled/vv-login
```

```bash
sudo rm -f /etc/nginx/sites-enabled/default
```

```bash
sudo nginx -t
```

`nginx -t` **tests** the config. You must see **`syntax is ok`** and **`test is successful`**. Then apply it:

```bash
sudo systemctl reload nginx
```

> 💡 `sites-available` holds configs; `sites-enabled` holds **links** to the ones that are switched on. Removing `default` removes the "Welcome to nginx!" page.

### ✅ Checkpoint 10: your app is live! 🎉

On your laptop **and your phone**, open:

```
http://YOUR_SERVER_IP
```

Sign up, log in, and check the new user in Atlas. **Your app is now on the internet**, reachable by anyone.

**Prove it survives a reboot:**

```bash
sudo reboot
```

Wait 1–2 minutes and refresh the page. It should come back by itself (thanks to systemd's `enable`).

> ⚠️ The browser shows **"Not secure"** because it's plain HTTP. Passwords are sent unencrypted! **Don't stop here.** Part 11 adds HTTPS.

---

## Part 11: Free domain name and HTTPS

HTTPS certificates are issued for **domain names**, so first we need one. **DuckDNS** gives free subdomains.

### 11.1 Get a free domain from DuckDNS

1. Go to **https://www.duckdns.org** and sign in (with GitHub or Google).
2. In **sub domain**, type a name, e.g. `vvlogin-ravi` → **add domain**.
3. In the **current ip** box, enter **`YOUR_SERVER_IP`** → **update ip**.

Your domain is now **`vvlogin-ravi.duckdns.org`** (we'll call it `YOUR_DOMAIN`).

✅ After 1–2 minutes, `http://YOUR_DOMAIN` should open your app.

> 💡 Because we use an **Elastic IP**, the IP never changes, so you don't need DuckDNS's auto-update script.
> 💡 Have your own domain (e.g. from Namecheap or GoDaddy)? Create a DNS **A record** pointing to `YOUR_SERVER_IP` instead.

### 11.2 Tell Nginx your domain name

```bash
sudo nano /etc/nginx/sites-available/vv-login
```

Change the line:

```nginx
    server_name _;
```

to (with **your** domain):

```nginx
    server_name vvlogin-ravi.duckdns.org;
```

Save (**Ctrl+O, Enter, Ctrl+X**), then test and reload:

```bash
sudo nginx -t && sudo systemctl reload nginx
```

### 11.3 Get a free HTTPS certificate with Certbot

**Certbot** gets a free certificate from **Let's Encrypt** and configures Nginx for you.

```bash
sudo apt install -y certbot python3-certbot-nginx
```

```bash
sudo certbot --nginx -d YOUR_DOMAIN
```

Certbot asks:
1. **Email address:** for expiry warnings.
2. **Agree to the Terms of Service:** read them, then `Y` if you agree.
3. **Share email with EFF:** your choice (`N` is fine).

When it says **"Successfully deployed certificate"**, you're done. Certbot also:
- adds HTTPS (port 443) to your Nginx config
- redirects `http://` → `https://` automatically
- sets up **automatic renewal** (certificates last 90 days)

Check that auto-renewal works:

```bash
sudo certbot renew --dry-run
```

### ✅ Checkpoint 11

Open **`https://YOUR_DOMAIN`**. You should see the 🔒 padlock. 🎉🎉

Try `http://YOUR_DOMAIN` too: it should jump to `https://` by itself.

**Certbot failed?**

| Error | Fix |
|-------|-----|
| `Timeout during connect` / `Connection refused` | Port **80** must be open to **Anywhere** in the Security Group. Let's Encrypt checks over HTTP. |
| `DNS problem: NXDOMAIN` | The DuckDNS domain isn't pointing to your IP yet. Check DuckDNS and wait a few minutes. |
| `Could not automatically find a matching server block` | `server_name` in the Nginx config doesn't match the domain exactly (step 11.2) |
| `too many certificates already issued` | Let's Encrypt rate limit: wait, or use a different subdomain |

---

## Part 12: Deploying updates

You changed the code on your laptop. How does it get to the server?

```
 Laptop: edit → test → git commit → git push  ──▶  GitHub  ──▶  Server: git pull → bun install → restart
```

### On your laptop

```bash
git add .
```

```bash
git commit -m "Describe your change"
```

```bash
git push
```

### On the server

The project includes [`deploy/update.sh`](deploy/update.sh), which does all the server steps:

```bash
bash ~/vv-login/deploy/update.sh
```

```bash
#!/usr/bin/env bash
set -euo pipefail # stop at the first error

cd "$(dirname "$0")/.." # go to the project folder

echo "⬇️  Getting the latest code from GitHub..."
git pull --ff-only

echo "📦 Installing packages..."
"$HOME/.bun/bin/bun" install --production --frozen-lockfile

echo "🔄 Restarting VV Login..."
sudo systemctl restart vv-login

sleep 2
if systemctl is-active --quiet vv-login; then
  echo "✅ VV Login is running the latest code."
else
  echo "❌ VV Login failed to start. Recent logs:"
  sudo journalctl -u vv-login -n 30 --no-pager
  exit 1
fi
```

| Line | Meaning |
|------|---------|
| `set -euo pipefail` | Stop immediately if any command fails, instead of carrying on broken |
| `git pull --ff-only` | Download new commits. If files were edited by hand on the server, it **stops** instead of mixing changes, and because of `set -e` the app is **not** restarted, so the site keeps running the old version. |
| `bun install ...` | Install any new packages |
| `systemctl restart` | Restart the app with the new code |
| `systemctl is-active` | Check it actually started, and show the logs if not |

> ⚠️ **Never edit code directly on the server.** Always change it on your laptop → push → update. The server should be an exact copy of GitHub.

> 💡 **Changed `.env`?** Edit it on the server with `nano ~/vv-login/.env`, then `sudo systemctl restart vv-login`.

---

## Part 13 (optional): Automatic deploys with GitHub Actions

**CI/CD** (Continuous Integration / Continuous Deployment) means: *push to GitHub → the server updates by itself*. **GitHub Actions** is free for public repositories.

```
 git push ──▶ GitHub Actions runner ──(SSH)──▶ EC2: bash deploy/update.sh
```

> ⚠️ **Trade-off:** GitHub's runners connect from **many changing IP addresses**, so the Security Group's SSH rule must allow **Anywhere (`0.0.0.0/0`)** instead of **My IP**. That's acceptable because SSH only accepts your key (password login is disabled on EC2 by default), but it is less locked-down. If you're not comfortable with that, keep using Part 12.

### 13.1 Add secrets to GitHub

GitHub repository → **Settings → Secrets and variables → Actions → New repository secret**. Add three:

| Name | Value |
|------|-------|
| `EC2_HOST` | `YOUR_SERVER_IP` |
| `EC2_USER` | `ubuntu` |
| `EC2_SSH_KEY` | The **entire contents** of `vv-login-key.pem`, including the `-----BEGIN` and `-----END` lines |

Secrets are encrypted, and they're hidden in logs.

### 13.2 Add the workflow file

On your laptop, create **`.github/workflows/deploy.yml`**:

```yaml
# Deploy VV Login to EC2 every time code is pushed to main
name: Deploy to AWS EC2

on:
  push:
    branches: [main]
  workflow_dispatch: # also adds a "Run workflow" button on GitHub

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Deploy over SSH
        env:
          SSH_KEY: ${{ secrets.EC2_SSH_KEY }}
          HOST: ${{ secrets.EC2_HOST }}
          USER: ${{ secrets.EC2_USER }}
        run: |
          mkdir -p ~/.ssh
          echo "$SSH_KEY" > ~/.ssh/deploy_key
          chmod 600 ~/.ssh/deploy_key
          ssh -i ~/.ssh/deploy_key -o StrictHostKeyChecking=accept-new \
            "$USER@$HOST" "bash ~/vv-login/deploy/update.sh"
```

Commit and push it. Then open **GitHub → Actions** to watch it run. ✅ Green tick = deployed!

---

## Part 14: Logs, monitoring and troubleshooting

### Useful commands (on the server)

| Command | What it shows |
|---------|---------------|
| `systemctl status vv-login --no-pager` | Is the app running? Also shows the last few log lines. |
| `sudo journalctl -u vv-login -f` | **Live** app logs: watch signups and errors as they happen (Ctrl+C to stop) |
| `sudo journalctl -u vv-login -n 100 --no-pager` | The last 100 log lines |
| `sudo journalctl -u vv-login --since "1 hour ago"` | Logs from the last hour |
| `sudo systemctl restart vv-login` | Restart the app |
| `sudo tail -f /var/log/nginx/access.log` | Every request visitors make |
| `sudo tail -f /var/log/nginx/error.log` | Nginx errors |
| `free -h` | Memory use (the server has 1 GB) |
| `df -h /` | Disk space |
| `curl -I http://localhost:3000` | Is the app answering? (bypasses Nginx) |

### In the AWS console

**EC2 → Instances → select the instance → Monitoring** shows CPU and network graphs (basic monitoring is free).

### Troubleshooting

| What you see | Likely cause | Fix |
|--------------|--------------|-----|
| Browser: **502 Bad Gateway** | Nginx works, but the app is **not running** | `systemctl status vv-login` and `journalctl -u vv-login -n 50`. Usually `.env` or Atlas Network Access. |
| Browser: **"Welcome to nginx!"** | The default site is still enabled | `sudo rm /etc/nginx/sites-enabled/default && sudo systemctl reload nginx` |
| Browser: **can't be reached / timed out** | Port 80/443 not open, wrong IP, or the instance is stopped | Check the Security Group, the Elastic IP and the instance state |
| `status=203/EXEC` in `systemctl status` | systemd can't find `bun` | Check the path: `ls /home/ubuntu/.bun/bin/bun`. It must match `ExecStart`. |
| `MONGODB_URI is missing` in logs | `.env` missing or in the wrong folder | It must be `/home/ubuntu/vv-login/.env` |
| `Could not connect to MongoDB ... timed out` in logs | Atlas is blocking the server | Add `YOUR_SERVER_IP/32` in Atlas **Network Access** |
| `update.sh` stops with *Your local changes to the following files would be overwritten by merge* | Files were edited directly on the server. The site keeps running the old version, so nothing is broken. | `git status` to see them, `git checkout -- .` to throw away the server-side edits, then run `update.sh` again |
| `update.sh` stops with *Not possible to fast-forward* | Someone made a **commit** on the server | `git reset --hard origin/main` (⚠️ deletes the server-only commits), then run `update.sh` again |
| Works on `http://IP` but not on the domain | DNS not updated, or `server_name` mismatch | Check DuckDNS and the Nginx `server_name` |
| SSH `Connection timed out` | Your IP changed | Update the SSH rule to **My IP** |
| Server very slow / app killed | Out of memory (1 GB) | `free -h`. Restart the app, or add a swap file (see below). |

<details>
<summary><b>Optional: add 1 GB of swap (extra memory on disk)</b></summary>

A small server can run out of RAM. Swap uses disk space as emergency memory:

```bash
sudo fallocate -l 1G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
```

```bash
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

Check it with `free -h`. A `Swap:` line of 1.0Gi should appear.

</details>

### Basic security checklist ✅

- [ ] MFA enabled on the AWS root user
- [ ] Budget alert created
- [ ] SSH (22) open only to **My IP** (unless you use Part 13)
- [ ] Port 3000 **not** open in the Security Group
- [ ] `.env` is not on GitHub, and is `chmod 600` on the server
- [ ] Atlas Network Access lists the server IP (not `0.0.0.0/0`) for real deployments
- [ ] HTTPS works and HTTP redirects to HTTPS
- [ ] Run `sudo apt update && sudo apt upgrade -y` every few weeks for security fixes

---

## Part 15: Costs and clean-up

### What costs money?

| Resource | Cost | Covered by Free Tier credits? |
|----------|------|-------------------------------|
| EC2 `t3.micro` running | Small hourly rate | ✅ Yes (eligible type) |
| EBS disk (8–20 GB gp3) | Per GB per month | ✅ Yes (up to 30 GB) |
| Public IPv4 / Elastic IP | ~$0.005/hour (~$3.60/month) | Paid from credits |
| **Elastic IP not attached** to a running instance | Still charged! | ⚠️ Release it |
| Data transfer out | Free for small amounts | ✅ Yes, for small apps |
| MongoDB Atlas M0, DuckDNS, Let's Encrypt, GitHub | Free | Not AWS |

> 💡 **Stopping** an instance stops the compute charge, but the **disk and Elastic IP are still charged**. To pay nothing, **terminate** and **release** (below).

### When the project is finished: clean up EVERYTHING

Do these **in order**, in the **same region** you used:

1. **Terminate the instance:** EC2 → Instances → select `vv-login-server` → **Instance state → Terminate (delete) instance**. Its disk is deleted with it.
2. **Release the Elastic IP:** EC2 → Elastic IPs → select it → **Actions → Release Elastic IP addresses**. ⚠️ This is the step people forget.
3. **Delete the Security Group** (optional, it's free): EC2 → Security Groups → select `launch-wizard-…` → **Delete**.
4. **Delete the key pair** (optional): EC2 → Key Pairs → `vv-login-key` → **Delete**.
5. **Atlas:** remove the server IP from **Network Access**.
6. **DuckDNS:** delete the subdomain if you no longer need it.
7. **Check billing** a day later: **Billing and Cost Management → Bills**, and make sure nothing is still running.

---

## 📋 Command cheat sheet

### On your laptop

| Task | Command |
|------|---------|
| Run locally | `bun dev` |
| Check types | `bun run typecheck` |
| Save and upload changes | `git add .` → `git commit -m "message"` → `git push` |
| Connect to the server | `ssh -i ~/.ssh/vv-login-key.pem ubuntu@YOUR_SERVER_IP` |

### On the server

| Task | Command |
|------|---------|
| Deploy the latest code | `bash ~/vv-login/deploy/update.sh` |
| App status | `systemctl status vv-login --no-pager` |
| Live app logs | `sudo journalctl -u vv-login -f` |
| Restart the app | `sudo systemctl restart vv-login` |
| Edit secrets | `nano ~/vv-login/.env`, then restart |
| Test Nginx config | `sudo nginx -t` |
| Reload Nginx | `sudo systemctl reload nginx` |
| Renew HTTPS (test) | `sudo certbot renew --dry-run` |
| Update Ubuntu | `sudo apt update && sudo apt upgrade -y` |
| Leave the server | `exit` |

---

## 🎓 What you've learned

- How a real web app is hosted: **server → firewall → reverse proxy → app → database**
- Linux basics: SSH, `apt`, `sudo`, `nano`, file permissions
- Running a service 24/7 with **systemd**
- **Nginx** as a reverse proxy
- **DNS** and free **HTTPS** certificates
- Keeping secrets out of Git
- A repeatable **deploy process**, and optionally **CI/CD** with GitHub Actions
- Controlling cloud **costs**, and cleaning up

### 🚀 Next challenges

1. Add a **`/api/health`** route that returns `{ status: "ok" }`, and check it after each deploy.
2. Set up **CloudWatch** alarms that email you when CPU is high.
3. Try a **managed** platform such as **AWS Elastic Beanstalk** or **AWS App Runner** and compare the effort with EC2.
4. Put the app in a **Docker** container and run it on the server.
5. Add proper login sessions (JWT or cookies) so the server protects the dashboard. See the README challenges.
