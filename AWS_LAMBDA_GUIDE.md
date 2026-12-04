# ⚡ Deploy VV Login to AWS Lambda (serverless)

This guide puts VV Login on **AWS Lambda**, so it runs on the internet **without a server to manage**. Everything is done in the **web browser**, so you don't need to install anything new on your PC.

> 🆚 **Lambda or EC2?** [AWS_DEPLOYMENT_GUIDE.md](AWS_DEPLOYMENT_GUIDE.md) runs the app on a server (EC2) that is always on. This guide uses Lambda, where AWS starts the app only when someone visits. Both work, and doing both is a great way to learn the difference (see [the comparison](#lambda-vs-ec2-what-did-we-just-learn) at the end).

---

## 📑 Contents

0. [Before you start: Builder ID is not an AWS account ⚠️](#part-0-before-you-start-builder-id-is-not-an-aws-account)
1. [The big picture](#part-1-the-big-picture)
2. [Costs and a safety budget](#part-2-costs-and-a-safety-budget)
3. [Let Lambda reach MongoDB Atlas](#part-3-let-lambda-reach-mongodb-atlas)
4. [The two new files: `Dockerfile` and `.dockerignore`](#part-4-the-two-new-files-dockerfile-and-dockerignore)
5. [Open AWS CloudShell and get the code](#part-5-open-aws-cloudshell-and-get-the-code)
6. [Build the container image](#part-6-build-the-container-image)
7. [Upload the image to Amazon ECR](#part-7-upload-the-image-to-amazon-ecr)
8. [Create the Lambda function](#part-8-create-the-lambda-function)
9. [Settings: memory, timeout and `MONGODB_URI`](#part-9-settings-memory-timeout-and-mongodb_uri)
10. [Give it a public web address (Function URL)](#part-10-give-it-a-public-web-address-function-url)
11. [Test it and read the logs](#part-11-test-it-and-read-the-logs)
12. [Deploying updates](#part-12-deploying-updates)
13. [Troubleshooting](#part-13-troubleshooting)
14. [Clean up](#part-14-clean-up)
15. [Lambda vs EC2: what did we just learn?](#lambda-vs-ec2-what-did-we-just-learn)

---

## Part 0: Before you start: Builder ID is not an AWS account

Many students sign up for an **AWS Builder ID** and think they have an AWS account. They are **two different things**:

| | **AWS Builder ID** | **AWS account** |
|---|---|---|
| What it is | A free personal profile | A place where AWS services run (and are billed) |
| Used for | AWS Skill Builder, Builder Center, Amazon Q Developer, re:Post, training | Lambda, EC2, S3, ECR and every other service |
| Needs a card? | No | Yes (but the free plan gives you credits) |
| Can it run Lambda? | ❌ **No**, not on its own | ✅ Yes |

AWS's own docs say a Builder ID is separate from any AWS account and can't be used to sign in to the AWS Management Console.

### ✅ Quick check: do you have what you need?

Go to **https://console.aws.amazon.com** and sign in.

- **You see the AWS console with a 12-digit account ID in the top-right menu** → you're ready. Continue to Part 1.
- **You can only reach Skill Builder / Builder Center pages** → you need an AWS account. Create one with the free plan; [AWS_DEPLOYMENT_GUIDE.md Part 4](AWS_DEPLOYMENT_GUIDE.md#part-4-create-and-secure-your-aws-account) walks through it, including MFA and a budget.
- **Your college gave you AWS Academy "Learner Lab"** → that works too. Click **Start Lab**, then **AWS** to open the console, and watch for the 🎓 **Learner Lab** notes in this guide (you must use the existing `LabRole` and can't create new roles).

### What else you need

- [ ] VV Login working on your PC (README Steps 1–7)
- [ ] Your MongoDB Atlas connection string (the `MONGODB_URI` from your `.env`)
- [ ] The project on GitHub ([AWS_DEPLOYMENT_GUIDE.md Part 3](AWS_DEPLOYMENT_GUIDE.md#part-3-put-the-code-on-github)). Don't have GitHub? Part 5 also shows how to upload a zip instead.

---

## Part 1: The big picture

### What is Lambda?

With **EC2** you rent a computer that is on 24/7, and you install and look after everything on it.

With **Lambda** you give AWS your code, and AWS:

- starts it **only when a request arrives**,
- runs more copies automatically if many people visit at once,
- stops it again when nobody is using it,
- charges **per request** (and the free tier covers about a million requests a month).

You never SSH into anything, install Nginx, or worry about the server crashing.

### How our app fits in

```
 Browser (student's phone or PC)
   │  https://abc123.lambda-url.ap-south-1.on.aws/
   ▼
 ┌─────────────────────────── AWS Lambda ───────────────────────────┐
 │                                                                  │
 │  Lambda Web Adapter ──(normal HTTP request)──►  bun server.ts    │
 │  (turns Lambda "events"                         (our Express app,│
 │   into HTTP requests)                            unchanged!)     │
 │                                                                  │
 └──────────────────────────────────────────────────┬───────────────┘
                                                    │
                                                    ▼
                                          MongoDB Atlas (cloud DB)
```

### Two problems, two solutions

**Problem 1: Lambda has no Bun option.** Lambda has built-in runtimes for Node.js, Python, Java and others, but not Bun. Our code also uses Bun-only features (`Bun.password`, `Bun.build`).
➜ **Solution:** we send Lambda a **container image**, a package that contains Bun, our code and its packages. Lambda runs any container image you give it.

**Problem 2: Lambda doesn't speak normal HTTP to your code.** It delivers each request as an "event" (a JSON object), but Express expects real HTTP requests.
➜ **Solution:** the **AWS Lambda Web Adapter**, a small free tool from AWS. It sits inside the container, receives the events and passes them to Express as normal HTTP requests. That's why **`server.ts` needs zero changes**.

### The tools (all free, all in the browser)

| Tool | What it does here |
|---|---|
| **AWS CloudShell** | A Linux terminal inside the AWS console, with Docker, Git and the AWS CLI already installed |
| **Docker** | Builds the container image from our `Dockerfile` |
| **Amazon ECR** (Elastic Container Registry) | Stores the image so Lambda can use it |
| **AWS Lambda** | Runs the image when someone visits |
| **Lambda Function URL** | Gives the function a free public `https://` address |
| **Amazon CloudWatch Logs** | Shows what the app prints (`console.log`, errors) |

### The steps at a glance

```
 GitHub ──git clone──► CloudShell ──docker build──► image ──docker push──► ECR
                                                                            │
           Browser ◄──── Function URL ◄──── Lambda function ◄───────────────┘
```

---

## Part 2: Costs and a safety budget

| Service | Free allowance | What VV Login uses |
|---|---|---|
| Lambda | **1 million requests** and **400,000 GB-seconds** per month, every month | A class project uses a tiny fraction |
| Function URL | No extra charge | — |
| ECR storage | Small; the image is roughly 150 MB compressed. New accounts' free-plan credits cover it easily | About one image |
| CloudShell | Free | — |
| CloudWatch Logs | 5 GB of logs per month free | A few MB |

👉 **Create a budget before you start** so AWS emails you if anything starts costing money. Follow [AWS_DEPLOYMENT_GUIDE.md Part 4](AWS_DEPLOYMENT_GUIDE.md#part-4-create-and-secure-your-aws-account) (the "AWS Budgets" step, $5 monthly budget).

🎓 **Learner Lab:** you can't create budgets, but the lab has its own credit limit, so you don't need one.

---

## Part 3: Let Lambda reach MongoDB Atlas

On your PC, Atlas only lets in the IP address you added. Lambda's IP address **changes all the time**, so Atlas must accept connections from anywhere.

1. Open **cloud.mongodb.com** → your project → **Network Access** (under Security).
2. Click **+ Add IP Address** → **Allow Access from Anywhere** (`0.0.0.0/0`) → **Confirm**.
3. Wait until the status turns green (**Active**), about a minute.

> 🔐 **Is that safe?** The database is still protected by its **username and password**, which is why a strong database password matters. Never put it in GitHub; it only goes into the Lambda settings (Part 9). For real company projects, teams use a fixed IP (VPC + NAT Gateway) or Atlas Private Endpoints, but those cost money.

---

## Part 4: The two new files: `Dockerfile` and `.dockerignore`

These two files are already in the project. If you're building the project from scratch, create them in the project folder (next to `package.json`).

### 📄 File: `Dockerfile`

A Dockerfile is a recipe: "start from this, copy that, run this". Docker follows it to build the image.

```dockerfile
# 1. Start from the official Bun image (Lambda has no built-in Bun runtime)
FROM oven/bun:1.4.5

# 2. Add the AWS Lambda Web Adapter.
#    It turns each Lambda event into a normal HTTP request for Express.
COPY --from=public.ecr.aws/awsguru/aws-lambda-adapter:1.0.0 /lambda-adapter /opt/extensions/lambda-adapter

# 3. Install only the packages the app needs to run (no TypeScript, no types)
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --production --frozen-lockfile

# 4. Copy the rest of the code (.dockerignore keeps .env and node_modules out)
COPY . .

# 5. The adapter talks to our server on port 8080
ENV PORT=8080
ENV NODE_ENV=production

# 6. Start the server, exactly like "bun start"
CMD ["bun", "server.ts"]
```

What each line means:

| Line | Meaning |
|---|---|
| `FROM oven/bun:1.4.5` | Start from a small Linux system that already has Bun 1.4.5 installed |
| `COPY --from=…aws-lambda-adapter… /opt/extensions/…` | Copy the adapter into `/opt/extensions/`. Lambda automatically starts anything in that folder as an "extension", so there's nothing else to configure |
| `WORKDIR /app` | All following commands run inside `/app` |
| `COPY package.json bun.lock ./` then `RUN bun install …` | Install packages first. Docker caches this step, so rebuilding after a code change is fast as long as the packages didn't change |
| `--production` | Skip `devDependencies` (TypeScript, `@types/*`), since we don't need them to run |
| `--frozen-lockfile` | Install exactly the versions in `bun.lock`, the same ones you tested with |
| `COPY . .` | Copy the code: `server.ts`, `routes/`, `models/`, `client/`, `public/`, `shared/` |
| `ENV PORT=8080` | Our `server.ts` reads `process.env.PORT`. The adapter sends requests to port **8080** by default, so the two match |
| `CMD ["bun", "server.ts"]` | The command that starts the app |

💡 **Why does `server.ts` not need any changes?** It already reads `PORT` and `MONGODB_URI` from environment variables. Lambda supplies both, just as `.env` does on your PC.

### 📄 File: `.dockerignore`

This lists files Docker must **not** copy into the image (like `.gitignore`, but for Docker).

```
# Never put secrets inside the image: MONGODB_URI is set in the Lambda console
.env
# Packages are installed fresh inside the image
node_modules
# Not needed to run the app
.git
*.md
deploy
Dockerfile
.dockerignore
```

> ⚠️ **`.env` must be in here.** Anything copied into the image can be read by anyone who gets the image, including your database password.

Commit and push both files to GitHub:

```bash
git add Dockerfile .dockerignore
```

```bash
git commit -m "Add Dockerfile for AWS Lambda"
```

```bash
git push
```

---

## Part 5: Open AWS CloudShell and get the code

### 5.1 Choose your region first

In the AWS console, look at the **region menu in the top-right** (next to your name). Pick the region **closest to you and your Atlas cluster**, for example **Asia Pacific (Mumbai) `ap-south-1`**. Lambda, ECR and CloudShell must all be in the **same region**, so don't change it during this guide.

🎓 **Learner Lab:** use the region the lab gives you (usually **US East (N. Virginia) `us-east-1`**).

### 5.2 Open CloudShell

Click the **CloudShell icon** (a small `>_` box) in the top bar of the console, or search for **CloudShell**. After about 30 seconds you get a terminal like:

```
[cloudshell-user@ip-10-0-12-34 ~]$
```

Check that the tools are there:

```bash
docker --version && git --version && aws --version
```

You should see three version lines.

> 💡 **CloudShell facts:** it's free; your home folder keeps 1 GB of files between sessions; it closes after about 20–30 minutes of no typing. If that happens, just reopen it, and your cloned code is still in your home folder.

### 5.3 Get the code

**Option A: from GitHub (recommended)**

```bash
git clone https://github.com/YOUR-USERNAME/vv-login.git
```

```bash
cd vv-login
```

(Private repo? Git asks for your username and a **Personal Access Token** as the password. Create one at GitHub → Settings → Developer settings → Personal access tokens.)

**Option B: no GitHub, upload a zip**

1. On your PC, zip the project folder **without** `node_modules` and **without** `.env`.
2. In CloudShell click **Actions → Upload file** and choose the zip.
3. Unzip it:

```bash
unzip vv-login.zip -d vv-login && cd vv-login
```

Check that you're in the right folder; you should see `Dockerfile` and `server.ts`:

```bash
ls
```

---

## Part 6: Build the container image

### 6.1 Find out the processor type

```bash
uname -m
```

| It prints | Use `--platform` | Lambda **Architecture** (Part 8) |
|---|---|---|
| `x86_64` | `linux/amd64` | **x86_64** |
| `aarch64` | `linux/arm64` | **arm64** |

⚠️ Write this down. **The image and the Lambda function must use the same architecture**, or the function fails with `exec format error`.

The commands below use `x86_64` (the usual CloudShell answer). If yours said `aarch64`, change `linux/amd64` to `linux/arm64`.

### 6.2 Build

```bash
docker build --platform linux/amd64 --provenance=false -t vv-login .
```

| Part | Meaning |
|---|---|
| `docker build` | Follow the `Dockerfile` recipe |
| `--platform linux/amd64` | Build for x86_64 processors |
| `--provenance=false` | Don't add the extra "provenance" metadata that newer Docker adds by default; **Lambda refuses images that have it** |
| `-t vv-login` | Name ("tag") the image `vv-login` |
| `.` | Use the current folder (don't forget the dot!) |

The first build takes 1–3 minutes. It ends with something like `naming to docker.io/library/vv-login:latest done`.

### 6.3 (Optional) Quick test inside CloudShell

```bash
docker run --rm -e MONGODB_URI="paste-your-connection-string-here" vv-login
```

You should see `✅ Connected to MongoDB Atlas` and `🚀 VV Login is running…`. Press **Ctrl + C** to stop it. If it fails here, fix it now (see [Troubleshooting](#part-13-troubleshooting)); it would also fail on Lambda.

---

## Part 7: Upload the image to Amazon ECR

Lambda can't see images on CloudShell; they must be in **ECR**, AWS's private image store.

### 7.1 Save your account ID and region in variables

```bash
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
```

```bash
REGION=$AWS_REGION
```

```bash
echo "Account: $ACCOUNT_ID  Region: $REGION"
```

You should see your 12-digit account ID and your region (for example `ap-south-1`). If the region is empty, run `REGION=ap-south-1` (your region) instead.

> 💡 These variables disappear when CloudShell restarts. If a later command complains about an empty value, run the three commands above again.

### 7.2 Create a repository (only the first time)

```bash
aws ecr create-repository --repository-name vv-login --region $REGION
```

It prints JSON containing `"repositoryUri": "1234…dkr.ecr.ap-south-1.amazonaws.com/vv-login"`. That's the image's address.

### 7.3 Log Docker in to ECR

```bash
aws ecr get-login-password --region $REGION | docker login --username AWS --password-stdin $ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com
```

It should print **`Login Succeeded`**. (The login lasts 12 hours.)

### 7.4 Tag and push the image

```bash
docker tag vv-login:latest $ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com/vv-login:latest
```

```bash
docker push $ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com/vv-login:latest
```

You'll see several layers upload; it ends with `latest: digest: sha256:…`.

✅ **Check:** in the console, search **ECR** → **Repositories** → **vv-login**. You should see an image tagged `latest`.

---

## Part 8: Create the Lambda function

1. Search the console for **Lambda** → **Create function**.
2. Choose **Container image** (the third option at the top).
3. Fill in:
   - **Function name:** `vv-login`
   - **Container image URI:** click **Browse images** → repository **vv-login** → image tag **latest** → **Select image**
   - **Architecture:** the one from Part 6.1 (**x86_64** if `uname -m` printed `x86_64`)
4. **Permissions** → **Change default execution role**:
   - Normal account: **Create a new role with basic Lambda permissions** (this lets the function write logs to CloudWatch).
   - 🎓 **Learner Lab:** choose **Use an existing role** → **LabRole**.
5. Click **Create function**.

After a few seconds you see the function page with a green "Successfully created" banner.

---

## Part 9: Settings: memory, timeout and `MONGODB_URI`

Open the **Configuration** tab of the function.

### 9.1 Memory and timeout

**Configuration → General configuration → Edit**

| Setting | Default | Change to | Why |
|---|---|---|---|
| **Memory** | 128 MB | **1024 MB** | Bun and Mongoose need more than 128 MB. On Lambda, **more memory also means more CPU**, and password hashing (`Bun.password.hash`) is CPU-heavy, so signup and login get much faster |
| **Timeout** | 3 seconds | **30 seconds** | The first request after a quiet period must start Bun **and** connect to Atlas, which can take a few seconds |

Click **Save**.

> 💰 1024 MB still fits easily in the free 400,000 GB-seconds: that's about 400,000 one-second requests per month.

### 9.2 Environment variables (replaces your `.env` file)

**Configuration → Environment variables → Edit → Add environment variable**

| Key | Value |
|---|---|
| `MONGODB_URI` | your full Atlas connection string, the same as in your `.env` on your PC |

Click **Save**.

> ❌ Don't add `PORT` here; the Dockerfile already sets it to 8080.
> 🔐 Anyone who can open this function in your AWS account can see this value. That's fine for a class project. Real projects keep secrets in **AWS Secrets Manager**.

---

## Part 10: Give it a public web address (Function URL)

1. **Configuration → Function URL → Create function URL**.
2. **Auth type:** **NONE** (anyone can open the website, like any normal site; your app's login page handles who gets in).
3. Click **Save**.

The page now shows a **Function URL** like:

```
https://abcd1234efgh5678.lambda-url.ap-south-1.on.aws/
```

🎉 **Open it in your browser.** The first load can take **2–5 seconds**, because Lambda is starting Bun and connecting to Atlas (this is called a **cold start**). After that, pages load quickly.

> ℹ️ With auth type NONE, the console automatically adds a permission that lets the public call this URL. If you get `403 Forbidden`, see [Troubleshooting](#part-13-troubleshooting).

---

## Part 11: Test it and read the logs

### ✅ Test checklist

- [ ] The login page loads at the Function URL (with the styles)
- [ ] **Sign up** with a new email → "Signup successful!"
- [ ] **Log in** → you reach the dashboard with your name and email
- [ ] Wrong password → "Invalid email or password."
- [ ] In Atlas → **Browse Collections** → `vvlogin.users`, the new user is there (the password is a long hash, not plain text)
- [ ] Open the URL on your **phone using mobile data**; it works from anywhere because it's on the internet now

### 📜 Reading the logs

The app's `console.log` messages go to **CloudWatch Logs**:

**Monitor** tab → **View CloudWatch logs** → click the newest **log stream**.

On a healthy start you'll see:

```
✅ Connected to MongoDB Atlas
🚀 VV Login is running at http://localhost:8080
```

(It says `localhost:8080` because that's where the adapter reaches it *inside* Lambda. Your real address is the Function URL.)

You'll also see lines starting with `START`, `END` and `REPORT`. A `REPORT` line shows how long a request took, how much memory it used, and `Init Duration` on cold starts.

Or follow the logs live from CloudShell:

```bash
aws logs tail /aws/lambda/vv-login --follow
```

(Press **Ctrl + C** to stop.)

---

## Part 12: Deploying updates

Changed the code? Push it to GitHub on your PC, then in CloudShell:

```bash
cd ~/vv-login && git pull
```

```bash
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text); REGION=$AWS_REGION; IMAGE=$ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com/vv-login:latest
```

```bash
docker build --platform linux/amd64 --provenance=false -t $IMAGE .
```

```bash
aws ecr get-login-password --region $REGION | docker login --username AWS --password-stdin $ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com
```

```bash
docker push $IMAGE
```

```bash
aws lambda update-function-code --function-name vv-login --image-uri $IMAGE
```

> ⚠️ **The last command is required.** Pushing a new image to ECR does **not** update Lambda on its own; Lambda keeps using the image it was given. `update-function-code` tells it to use the new one.

Wait about 30 seconds, then refresh the Function URL. To check that the update finished:

```bash
aws lambda get-function --function-name vv-login --query 'Configuration.LastUpdateStatus'
```

`"Successful"` means the new version is live.

---

## Part 13: Troubleshooting

Always check the **logs first** (Part 11). The error message usually tells you which row below applies.

| What you see | Cause | Fix |
|---|---|---|
| Push or create-function error: `image manifest, config or layer media type … is not supported` | Built without `--provenance=false` | Rebuild with `--provenance=false`, push again |
| Logs: `exec format error` or `Runtime.InvalidEntrypoint` | Image architecture ≠ function architecture | Make `--platform` (Part 6.1) and **Configuration → General → Architecture** match. Architecture can't be changed after creating, so either rebuild the image for the function's architecture, or delete and re-create the function |
| Logs: `❌ MONGODB_URI is missing` | Environment variable not set or misspelled | Part 9.2: the key must be exactly `MONGODB_URI` |
| Logs: `❌ Could not connect to MongoDB: … Server selection timed out` | Atlas is blocking Lambda's IP | Part 3: allow `0.0.0.0/0` and wait for **Active** |
| Logs: `bad auth : authentication failed` | Wrong DB username or password in the string | Check them in Atlas → **Database Access**; reset the password if needed (README "Forgot your database password?"). Special characters like `@` or `#` in the password must be URL-encoded |
| Logs: `Task timed out after 3.00 seconds` | Timeout still at the default | Part 9.1: set it to 30 seconds |
| Logs: `Runtime exited with error: signal: killed` or `Max Memory Used` = memory size | Out of memory | Part 9.1: raise memory to 1024 MB |
| Browser: `Internal Server Error` or `502` | The app crashed while starting | Read the logs; it's usually one of the rows above |
| Browser: `403 Forbidden` | Function URL permission missing | Check **Configuration → Function URL**: auth type **NONE**. Under **Configuration → Permissions → Resource-based policy**, there should be a statement allowing `lambda:InvokeFunctionUrl` (and `lambda:InvokeFunction`) for principal `*`. Deleting and re-creating the Function URL in the console adds them again |
| CloudShell: `denied: Your authorization token has expired` or `no basic auth credentials` | ECR login missing or expired | Run the `docker login` command from Part 7.3 again |
| CloudShell: `RepositoryAlreadyExistsException` | You already created the repository | That's fine; skip Part 7.2 |
| CloudShell: `no space left on device` | Old images filling CloudShell's disk | `docker system prune -af`, then build again |
| CloudShell: empty value in `$ACCOUNT_ID.dkr.ecr...` | CloudShell restarted and forgot the variables | Run the Part 7.1 commands again |
| 🎓 `not authorized to perform: iam:CreateRole` | Learner Lab can't create roles | Part 8 step 4: use the existing **LabRole** |
| The first request is slow, the next ones are fast | **Cold start**: normal for Lambda | Nothing to fix. After a few minutes of no visits, Lambda shuts the copy down and the next visit is slow again |
| Old version still showing after an update | Forgot `update-function-code` | Part 12, last command |

---

## Part 14: Clean up

When the project is finished, delete everything so nothing can cost money later.

**In CloudShell:**

```bash
aws lambda delete-function --function-name vv-login
```

```bash
aws ecr delete-repository --repository-name vv-login --force
```

```bash
aws logs delete-log-group --log-group-name /aws/lambda/vv-login
```

(`--force` deletes the repository **and** the images inside it.)

**In the console (normal accounts):** IAM → **Roles** → delete the role named `vv-login-role-xxxx` that Lambda created.

**In Atlas:** Network Access → remove `0.0.0.0/0` if nothing else needs it.

✅ **Check:** Lambda → Functions and ECR → Repositories should not list `vv-login` any more.

---

## Lambda vs EC2: what did we just learn?

| | **EC2** ([AWS_DEPLOYMENT_GUIDE.md](AWS_DEPLOYMENT_GUIDE.md)) | **Lambda** (this guide) |
|---|---|---|
| What you rent | A whole computer, always on | Running time, per request |
| Setup work | SSH, install Bun, systemd, Nginx, HTTPS | Build an image, click a few settings |
| HTTPS | You set up Certbot and a domain | Included in the Function URL |
| When nobody visits | Still running (and using free hours or credits) | Shut down, costs nothing |
| Many visitors at once | One server can get overloaded | Lambda runs more copies automatically |
| First request | Always fast | Can be slow (cold start) |
| Crashes | systemd restarts it | Each request gets a fresh, healthy copy if needed |
| Saving files to disk | Works | ❌ Disk is read-only (except a temporary `/tmp`), so data must go to a database like Atlas, which our app already does |
| Good for | Long-running apps, WebSockets, background jobs | APIs and websites with irregular traffic |

### 💡 Things worth knowing about our app on Lambda

- **The Mongoose connection is reused.** `server.ts` connects once when a copy starts. That copy then handles many requests until Lambda shuts it down, so the connection isn't opened again for every request.
- **Several copies can run at once**, each with its own connection. Atlas's free M0 cluster allows up to 500 connections, which is plenty for a class.
- **Login still works across copies** because login state is in the browser's `localStorage`, not in server memory. Apps that keep sessions in server memory break on Lambda, since the next request can reach a different copy.
- **`/js/login.js` is rebuilt by `Bun.build` on each request.** It's fast, but on Lambda every millisecond costs. See the challenge below.

### 🚀 Challenges

1. **Pre-build the browser JavaScript.** Add a `RUN` step to the Dockerfile that builds `client/*.ts` into `public/js/` once while the image is being built, so Lambda just serves static files.
2. **Use a fixed version number instead of `latest`.** Tag images `v1`, `v2`, … so you can roll back by pointing Lambda at an older tag.
3. **Make it smaller.** Try `FROM oven/bun:1.4.5-slim` and compare image size and cold-start time (`Init Duration` in the `REPORT` log line).
4. **Automate deploys** with GitHub Actions: on every push, build, push to ECR and run `update-function-code` (compare with [AWS_DEPLOYMENT_GUIDE.md Part 13](AWS_DEPLOYMENT_GUIDE.md#part-13-optional-automatic-deploys-with-github-actions)).
5. **Move the secret** from the environment variable to **AWS Secrets Manager**.

---

## 📋 Command cheat sheet (CloudShell)

```bash
# one-time setup
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text); REGION=$AWS_REGION
IMAGE=$ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com/vv-login:latest
aws ecr create-repository --repository-name vv-login --region $REGION

# every deploy
cd ~/vv-login && git pull
docker build --platform linux/amd64 --provenance=false -t $IMAGE .
aws ecr get-login-password --region $REGION | docker login --username AWS --password-stdin $ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com
docker push $IMAGE
aws lambda update-function-code --function-name vv-login --image-uri $IMAGE

# logs
aws logs tail /aws/lambda/vv-login --follow
```
