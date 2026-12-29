---
type: fixed
---
When only one group of models of a subscription runs out of quota (Gemini models in Antigravity, for example), its tasks and orchestrator now move to their fallback, and that group is used again as soon as its quota reopens. The other models of the subscription stay available, also right after Timon restarts.
