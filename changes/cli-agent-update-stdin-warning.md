---
type: fixed
---
`timon agent update` now warns when text piped on stdin replaces the agent's system prompt, instead of doing it silently in a script, a CI job or an `ssh` session; add `< /dev/null` to keep the prompt.
