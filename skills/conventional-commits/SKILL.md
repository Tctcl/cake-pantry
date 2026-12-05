# Conventional Commits

Write every commit message and pull request title as:

```
type(scope): subject

Body: why the change is needed, wrapped at 100 characters.
```

- Types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `build`, `ci`,
  `perf`, `style`, `revert`.
- Scope is the workspace or area (`backend`, `frontend`, `spec`), not a file.
- Subject: lowercase, imperative, no trailing period, at most 72 characters.
- Body: the reason, not a restatement of the diff. Explain trade-offs and
  anything a reader cannot see in the code.
- Breaking change: `!` after the type or a `BREAKING CHANGE:` footer.
- One logical change per commit. Do not mix formatting churn with behaviour.

Before committing, check the message against the repository's own rules; some
repositories validate the format in a hook or in CI.
