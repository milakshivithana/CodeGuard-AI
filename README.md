# CodeGuard AI

[![CI](https://github.com/milakshivithana/CodeGuard-AI/actions/workflows/ci.yml/badge.svg)](https://github.com/milakshivithana/CodeGuard-AI/actions/workflows/ci.yml)

A GitHub App that reviews pull requests with AI. It finds bugs, security risks and performance problems, comments on the exact lines, and tracks code quality over time.

**See it working:** [a real review on a pull request](https://github.com/milakshivithana/codeguard-playground/pull/2) · [live app](https://code-guard-ai-gilt.vercel.app)

![AI comments on the lines of a pull request](docs/inline-comments.png)

## Features

- Reviews every new or updated pull request automatically
- Posts one summary comment that updates with each push, plus comments on the exact lines
- Scores each review out of 10 and charts the trend
- Ranks the most common mistakes in each repository
- Lets each repository set its own strictness and ignored files
- GitHub login, so people only see repositories they can access

![Dashboard with score trend and common issues](docs/dashboard.png)

## How it works

1. GitHub sends a signed webhook when a pull request opens or changes.
2. The app checks the HMAC signature, saves a queued review and replies straight away.
3. In the background, it downloads the diff, skips lockfiles and build output, and numbers each line.
4. Gemini returns its findings as JSON, which is validated against a schema.
5. The app posts the comments and stores the results for the dashboard.

## Design decisions

- **The score is calculated in code, not by the AI,** so the same findings always give the same score.
- **AI output is never trusted.** It must match a Zod schema, and inline comments are only posted on lines that are in the diff.
- **Each commit is reviewed once.** A unique database constraint stops duplicate webhooks from creating duplicate reviews, and failed reviews can be retried.
- **Access is checked with GitHub on every page load,** so losing access to a repository also hides its reviews.

## Tech stack

Next.js, TypeScript, Tailwind CSS, PostgreSQL (Neon), Drizzle ORM, Gemini API, Octokit, Vitest, GitHub Actions, Vercel

## Run it locally

You need Node.js 24, a Neon database, a Gemini API key and your own GitHub App with read and write access to pull requests.

```bash
git clone https://github.com/milakshivithana/CodeGuard-AI.git
cd CodeGuard-AI
npm install
cp .env.example .env.local   # then fill in the values
npm run db:migrate
npm run dev
```

Run the tests with `npm test`.