# Development

Python 3.10+ (stdlib only): `python build.py`. The resulting `dist/plugin.zip` includes standalone, self-contained HTML pages. No npm, network, or runtime dependencies are needed. Node 22+: `node --test --test-isolation=none tests/core.test.cjs tests/integration.test.cjs` for schedule and native mutation tests.

The NextTodo 1.4 API is required for `due.from` time spans. Data uses a plugin-owned hidden folder for semester/series metadata, a view folder visible only in calendar/reminders for individual session items, and an edit folder for native coursework. Series and session association uses an independent generated key (not a native task ID) to survive data import; each series save is one `nt.apply` operation with reconciliation. No permissions or background worker are needed.

Install via Settings → Plugins → Add plugin → Install from file. GitHub Actions builds, tests and checks the package, and creates an installable Release for a new version on the main branch. Update the manifest version and RELEASE_NOTES.md together for future releases. Existing releases are not overwritten. Run the official strict checker and test within the actual NextTodo app before submitting to the community list; that additionally requires screenshots and actual platform testing.

