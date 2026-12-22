# AWS infrastructure roadmap

Network and account details for our AWS resources are kept privately by Yu, not
in this public repository. Ask before planning work that depends on them.

What the code does is public, and lives with the code:

- **Server identity.** The apps' own connections to RDS in us-east-1 check the
  server's certificate and hostname. See `packages/db/src/tls.ts`, and use
  `rdsTls` in a script that opens its own connection.
- **App logins.** `scripts/db/app-login.sql` creates a database login that can
  read and write rows but cannot change the schema. Migrations run separately,
  as the owner.
