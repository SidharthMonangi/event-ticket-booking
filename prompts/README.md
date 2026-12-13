# AI conversations

This folder holds the exported AI chats used while building the project. They show what was asked,
what was suggested, and what was decided.

<!-- Add the exported chat files here, e.g. 01-backend-setup-and-auth.md, 02-events-and-bookings.md, 03-frontend.md -->

## How AI-assisted commits are marked

Every commit made with AI assistance has a `Co-authored-by` trailer. The trailer changed partway
through the project:

| Commits | Trailer |
| ------- | ------- |
| From the first commit up to `b7e52cf` (175 commits) | `Co-authored-by: Claude Code (Claude Opus 5.5) <AI@users.noreply.github.com>` |
| From `2405c11` onward (43 commits) | `Co-authored-by: Claude <noreply@anthropic.com>` |

The first form used a placeholder GitHub address, so GitHub showed an unrelated account as a
contributor to the repository. The second form uses Anthropic's own no-reply address. Both mark the
same kind of work. The history was not rewritten, so the older commits keep the first form.

To list the AI-assisted commits:

```bash
git log --grep="Co-authored-by" -i --oneline
```
