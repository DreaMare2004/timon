---
type: fixed
---
The project card no longer offers a Docker browser that could not start without Traefik (`ECONNRESET`): agents use the built-in browser, and the containers that browser left behind are removed when Timon starts.
