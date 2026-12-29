---
type: added
---
`timon task get` now shows how many times a blocked task was retried by hand (`manual_retry_count`) and when it last was (`last_manual_retry_at`). Tasks created before this version show an unknown count (`null`) rather than zero.
