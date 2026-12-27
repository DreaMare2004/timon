/**
 * System area `database`: a SQLite file that is not Timon's. A package has no
 * native module of its own, and only ever reads such a file: nothing it does
 * can create it or write to it. Its own data goes in `ctx.sql`.
 */
import Database from 'better-sqlite3';

export function open() {
  return {
    openReadOnly: (path: string): Database.Database => new Database(path, { readonly: true, fileMustExist: true }),
  };
}
