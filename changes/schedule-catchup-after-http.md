---
type: fixed
---
Schedule triggers that were missed while Timon was off now fire once its API answers, so scripts that call the `timon` CLI no longer fail and raise a "Script failed" alert at every start.
