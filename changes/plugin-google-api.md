---
type: added
---
Plugins can read and, within the scopes you grant them, write the Gmail, Calendar and Drive of a connected Google account (`ctx.google`, API 22): each account is granted to a plugin from a Timon page that names the plugin and the scopes, and the plugin never holds a token.
