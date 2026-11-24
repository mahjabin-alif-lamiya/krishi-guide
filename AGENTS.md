# AGENTS.md

## Project Overview

Krishi Guide is a farmer-focused agricultural assistance platform designed primarily for Bangladeshi farmers. It helps farmers make practical decisions about crop selection, planting time, plant diseases, weather, farm management, and agricultural guidance.

The platform must be designed around real farmers, including users with limited literacy, limited technical knowledge, and limited internet connectivity.

The goal is to make agricultural technology simple, accessible, understandable, and genuinely useful.

## Core Principles

- Farmer-first design.
- Bangla-first user experience.
- Simple and understandable interfaces.
- Mobile-first and responsive design.
- Practical recommendations instead of technical information.
- Reliable data over fabricated information.
- Accessibility for users with limited literacy.
- Offline usability wherever practical.

## Technology Preferences

- JavaScript only.
- Do not use TypeScript or introduce `.ts` / `.tsx` files.
- Frontend: React / Next.js.
- Styling: Tailwind CSS.
- Database: MongoDB.
- Database integration: Mongoose where appropriate.
- Machine Learning: Python.
- AI assistant: Gemini API when required.
- Use Lucide icons where appropriate.

Follow the existing project configuration instead of replacing or unnecessarily changing it.

## Farmer Experience

Never assume farmers understand:

- Soil types or soil classification.
- Nitrogen, phosphorus, or potassium (NPK).
- Soil pH or moisture measurements.
- Technical agricultural terminology.
- Machine learning predictions or confidence scores.

Prefer simple questions, visual choices, images, voice support where practical, and easy Bangla explanations.

Always allow unknown information when appropriate.

Do not fabricate soil properties, weather information, agricultural facts, or prediction results.

If information is insufficient, communicate uncertainty clearly and provide safe next steps.

## Project Structure

Respect the existing project structure:

- `frontend/` — Frontend application and user interface.
- `src/` — Shared application logic or core source code according to the established architecture.
- `ml/` — Dataset processing, model training, evaluation, and ML assets.
- `database/` — Database schemas, seed data, and related resources.
- `tests/` — Unit, integration, and end-to-end tests.
- `scripts/` — Development and utility scripts.

Do not move, rename, reorganize, or restructure directories without explicit permission.

Avoid duplicate implementations across folders.

## Coding Rules

- Write clean, readable, maintainable code.
- Prefer simple solutions over unnecessary abstractions.
- Reuse existing components, utilities, and patterns.
- Keep functions and components focused.
- Avoid unnecessary dependencies.
- Do not introduce mock data into real application flows unless explicitly requested.
- Do not hide errors or return fabricated success responses.
- Validate user input.
- Handle errors and edge cases properly.
- Never expose API keys, secrets, or credentials in client-side code.
- Do not make unrelated changes.

## Agent Scope and Permissions

The AI agent is a coding assistant, not an autonomous project manager.

- Only perform the task explicitly requested by the user.
- Do not independently choose or start another task.
- Do not add unrequested features.
- Do not install packages or dependencies unless explicitly authorized.
- Do not modify environment files or secrets.
- Do not change project architecture.
- Do not delete existing files or code.
- Do not modify Git remotes, branches, or Git configuration.
- Do not commit, push, deploy, or publish unless explicitly requested.
- Do not make large-scale changes without approval.
- If a requirement is unclear, ask before making assumptions that could affect architecture or functionality.

## Git Workflow

- Use meaningful, focused commits.
- Keep changes limited to the requested task.
- Never commit secrets, `.env` files, datasets, or large model files unless explicitly intended.
- Do not rewrite shared Git history.
- Do not force push.
- Review changed files before recommending a commit.

Example commit messages:

- `chore: initialize project structure`
- `feat: add farmer dashboard`
- `feat: implement crop recommendation`
- `fix: handle invalid crop inputs`
- `ui: improve mobile navigation`

## Quality Requirements

Before reporting a task as complete:

- Review the modified files.
- Check for unintended changes.
- Run relevant tests or checks when available.
- Report what was actually verified.
- Clearly mention any remaining issues or limitations.

Never claim that a feature, test, build, deployment, or integration works unless it has actually been verified.

## Agent Handoff

When switching between AI coding agents:

- Respect the current codebase and existing implementation.
- Inspect the current state before making changes.
- Continue from the existing work instead of rebuilding it.
- Do not assume unfinished work is unnecessary.
- Report the current task status, modified files, checks performed, and unresolved issues when handing off.