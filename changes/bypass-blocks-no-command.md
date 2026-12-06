---
type: changed
---
Bypass no longer blocks any command: an agent in Bypass permissions on Claude Code, Kimi, GLM, Pi, GitHub Copilot or Grok can run `sudo` or restart the Timon service, at the risk of whoever picked the mode; in the other modes, Grok now also refuses `timon service`, `timon update`, `timon daemon` and `timon app restart`, like the other backends.
