---
name: pr
description: Prepare or update a pull request in this repository (the maintainer creates it) — title, body in the What/Why/Verified/Checklist form, the public-repository check, one push per PR. Use whenever a branch is ready for review or a PR body needs rewriting.
---

# Pull requests

The body is for the reviewer and for whoever reads `git log` in a year. It says what changed, why,
and what was actually run — not a list of files or commits.

## Before pushing

1. `scripts/secret-scan.sh` passes (keys, signatures, Tarjim, CloudFront and AWS hosts, ticket ids; CI
   runs it too) and `pnpm test` passes (its leak scan covers fixtures). The scan cannot know every
   private name, so also check the diff for other hosts and private references:
   `git diff origin/main...HEAD -- . ':!test/fixtures' ':!test/fixtures.test.js' ':!scripts' ':!CLAUDE.md' ':!.claude' | grep -E '^\+' | grep -niE 'staging|cloudfront\.net|amazonaws|\.env'`
   and the same diff piped to `grep -nE '\b[A-Z]{2,}-[0-9]{2,}\b'` (ticket ids, case-sensitive) must
   print nothing. Hosts other than `*.invalid`, `example.com` and `api.tarjim.io` are a leak.
2. `pnpm test` is green, and the "Verified" section below quotes the real result.

## Title

`type(scope): description`, at most 50 characters, imperative — the same rule as a commit message,
because a squash merge makes it the commit on `main`. Types: `feat`, `fix`, `test`, `ci`, `docs`,
`build`, `chore`, `refactor`.

## Body — `.github/PULL_REQUEST_TEMPLATE.md`, four sections

- **What**: two to four sentences on the behaviour change; a reader should know the scope without
  opening the diff. What the PR deliberately leaves out goes here too. `Closes #n` when an issue exists.
- **Why**: the problem or requirement. For a `fix`, the reproduction and root cause, not the symptom.
  For a `feat`, the behaviour in the user's terms.
- **Verified**: every command you ran, where, and its result (`pnpm test`: 12/12, Node 22). Name what
  is NOT verified and what will prove it. Never list a check you did not run.
- **Checklist**: five short statements (tests, docs, no breaking change, nothing private, no server
  assumption without a fixture). Tick what is true; leave a box unticked with the reason beside it;
  never delete a line. Add a line for anything this PR specifically promises.

Not in a body: a commit list (GitHub shows it), file-by-file narration, review history, how a
decision was made, AI attribution lines or `Co-Authored-By` trailers.

## Open or update

A session never creates the pull request; the maintainer does. Push the branch, write the body to a
file outside the repository, and hand over the create command with every argument filled in, so it
works from any folder:

```bash
git push -u origin <branch>                       # one push per PR; none while its CI runs
# handed to the maintainer, not run by the session:
gh pr create --repo Tarjim-io/tarjim-js --draft --base main --head <branch> --title "<title>" --body-file <absolute path>
```

Once it exists, the session may rewrite the body (`gh pr edit <number> --repo Tarjim-io/tarjim-js --body-file <file>`).
Marking it ready and merging stay with the maintainer: when CI is green on the current head, hand over
`gh pr ready <number> --repo Tarjim-io/tarjim-js` and the merge command with the head commit they apply to.

After a fix pushed to an open PR, update **Verified** so it describes the branch as it is now.
