# Contributing to SoftGenz

Thank you for your interest in contributing to SoftGenz - POS & Billing!

## Getting Started

1. Fork the repository on GitHub.
2. Clone your fork locally:
   ```bash
   git clone https://github.com/Rosi8870/billing.git
   cd billing
   ```
3. Copy `.env.example` to `.env` in both `billing-backend/` and `billing-frontend/` and fill in your local values.
4. Install dependencies in both `billing-backend/` and `billing-frontend/` using `npm install`.

## Making Changes

1. Create a feature branch from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
2. Keep changes focused and clean.
3. Run frontend lint and build checks before opening a pull request:
   ```bash
   cd billing-frontend
   npm run lint
   npm run build
   ```
4. Never commit `.env` files, API keys, or database credentials.

## Pull Requests

- Describe what your change does and why.
- Include screenshots or recordings for UI changes.
- Reference any related issue if applicable.

