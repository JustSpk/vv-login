# ------------------------------------------------------------
# Dockerfile: packages VV Login so it can run on AWS Lambda
# (see AWS_LAMBDA_GUIDE.md)
# ------------------------------------------------------------

# 1. Start from the official Bun image (Lambda has no built-in Bun runtime)
FROM oven/bun:1.4.5

# 2. Add the AWS Lambda Web Adapter.
#    Lambda sends "events", not normal web requests. The adapter turns each
#    event into a normal HTTP request for our Express server, so server.ts
#    does not need to change at all.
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
