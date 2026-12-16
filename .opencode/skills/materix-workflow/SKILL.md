---
name: campusvault-workflow
description: Use when developing CampusVault features,
debugging, modifying the database, or reviewing architecture.
---

# CampusVault Development Workflow

## Project Architecture

- Frontend: Next.js App Router, TypeScript, Tailwind CSS.
- Backend: Python, FastAPI, SQLAlchemy.
- Database: SQLite.
- File storage: Local filesystem.
- ML: scikit-learn and rule-based classification.

## Development Rules

1. Inspect existing code before making changes.
2. Understand the current architecture before adding features.
3. Do not duplicate existing functionality.
4. Keep frontend and backend responsibilities separate.
5. Use reusable components and modular code.
6. Validate inputs and handle errors properly.
7. Never hardcode secrets or API keys.
8. Never delete user files without approval.

## Implementation Workflow

1. Analyze the requested feature.
2. Create an implementation plan.
3. Identify affected files and dependencies.
4. Implement the feature incrementally.
5. Write and run relevant tests.
6. Run linting and build checks.
7. Fix discovered errors.
8. Review the final changes.

## Database Rules

- Use SQLAlchemy models.
- Use migrations for schema changes.
- Preserve existing user data.
- Never reset or drop the database
  without explicit approval.

## Completion Criteria

A task is not complete just because code was written.

Verify:
- Tests pass.
- Build succeeds.
- No obvious regressions.
- Documentation is updated when necessary.
- Changes are summarized clearly.