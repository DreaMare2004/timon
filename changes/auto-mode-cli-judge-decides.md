---
type: changed
---
In Auto mode, file edits inside the project go through without a card, a Kanban task's edits in its project's folder included, and Timon no longer approves on its own anything else the agent's permission judge flags (a `git push`, a deploy, data sent out, an `npm publish`): you get a card, with "Always allow", and a mission nobody watches is refused and reports it. Accept edits now lets through only file edits inside the project, and every command asks.
