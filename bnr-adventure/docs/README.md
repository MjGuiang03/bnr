# BNR Adventure: Developer Documentation

This folder is the technical knowledge base for the BNR (Biyahe Ni Ray) adventure booking platform.

Use these documents to:

- Understand the system before you change it.
- Find the source file for a function, page, or API endpoint.
- Debug errors and find the cause of a problem.
- Read the reasons for technical decisions.
- Give context to an AI coding assistant.

## Writing standard

These documents use ASD-STE100 Simplified Technical English. The rules are:

- One sentence gives one instruction or one fact.
- Instructions use the imperative ("Run the command").
- Descriptive sentences use the active voice and the present tense.
- Procedural sentences have a maximum of 20 words. Descriptive sentences have a maximum of 25 words.
- One word has one meaning. The [glossary](#glossary) gives the project terms.
- Code names, file paths, commands, and error messages stay exactly as they are in the source.

## Documentation baseline

| Item | Value |
|---|---|
| Date of analysis | 2026-12-18 |
| Git branch | `dev` |
| Last commit | `c1bff94` ("fix booking payment flow error", 2026-12-15) |
| Source state | The working tree at the date of analysis. It has many changes that are not committed. |
| Application folder | `bnr-adventure/` (all paths in these documents start from this folder) |

> **CAUTION:** These documents describe the working tree, not the last commit. If you discard the changes that are not committed, some documents become incorrect.

## Status labels

| Label | Meaning |
|---|---|
| **Verified** | The author read the source code that shows this fact. |
| **Not verified** | The author did not run or test this. It is a conclusion from the code. |
| **Not documented** | The project has no record of this information. |
| **Not yet implemented** | The code does not have this feature. |

## Index

### Overview

- [Introduction](overview/introduction.md): purpose, users, scope, and status.
- [System architecture](overview/system-architecture.md): components, data modes, and diagrams.
- [Technology stack](overview/technology-stack.md): packages, versions, and configuration.

### Development

- [Installation guide](development/installation-guide.md): set up a new development computer.
- [Environment setup](development/environment-setup.md): all environment variables.
- [Project structure](development/project-structure.md): folders and important files.
- [Development workflow](development/development-workflow.md): daily commands and rules for changes.

### Database

- [Database schema](database/database-schema.md): all tables, columns, and indexes.
- [Database relationships](database/database-relationships.md): ERD and delete behavior.
- [Database operations](database/database-operations.md): data functions, transactions, and migrations.

### Modules

- [Module index](modules/README.md): list of modules, and features that do not exist.
- [Authentication](modules/authentication.md)
- [User management](modules/user-management.md)
- [Adventure management](modules/adventure-management.md)
- [Departure schedules](modules/departure-schedules.md)
- [Booking management](modules/booking-management.md)
- [Payment management](modules/payment-management.md)
- [Trip preparation: waivers and check-in](modules/trip-preparation.md)
- [Notifications and announcements](modules/notification-management.md)
- [Media and videos](modules/media-management.md)
- [Reviews, saved adventures, and support](modules/community-and-support.md)
- [Administration](modules/admin-management.md)

### API

- [API reference](api/api-reference.md): all REST endpoints.
- [RPC reference](api/rpc-reference.md): the `/api/rpc` functions and their access rules.
- [Authentication API](api/authentication-api.md): the `/api/auth/*` endpoints.
- [Error responses](api/error-responses.md): error format and status codes.

### Workflows

- [Business logic](workflows/business-logic.md): rules for price, capacity, status, and access.
- [System workflows](workflows/system-workflows.md): step-by-step flows with diagrams.
- [Data flow](workflows/data-flow.md): how data moves in each data mode.

### Debugging

- [Debugging guide](debugging/debugging-guide.md): tools and procedures.
- [Troubleshooting](debugging/troubleshooting.md): symptoms, causes, and solutions.
- [Known issues](debugging/known-issues.md): problems found in the code.

### Testing

- [Testing guide](testing/testing-guide.md): current test status and procedures.
- [Test cases](testing/test-cases.md): manual test cases.

### Deployment

- [Deployment guide](deployment/deployment-guide.md)
- [Production configuration](deployment/production-configuration.md)
- [Backup and recovery](deployment/backup-and-recovery.md)

### Decisions

- [Decision index](decisions/README.md): how to read and write decision records.
- [Architecture decisions](decisions/architecture-decisions.md)
- [Database decisions](decisions/database-decisions.md)
- [Technology decisions](decisions/technology-decisions.md)
- [Security decisions](decisions/security-decisions.md)
- [Feature decisions](decisions/feature-decisions.md)
- [Decision records (ADR files)](decisions/records/)

### Project history

- [Changelog](project-history/changelog.md)
- [Development history](project-history/development-history.md)
- [Future improvements](project-history/future-improvements.md)

## Glossary

| Term | Meaning |
|---|---|
| Adventure | A trip product (for example, a mountain hike). Table `Adventure`. |
| Departure batch | One scheduled date of an adventure, with a seat limit. Table `DepartureBatch`. The UI also calls it a "departure". |
| Booking | A reservation by one user for one adventure, for one or more joiners. Table `Booking`. |
| Joiner | One person on a booking. The code also uses "participant". |
| Traveler | A user with the role `USER`. |
| Staff | A user with the role `ADMIN` or `COORDINATOR`. See `isStaff` in `src/backend/auth/session.ts`. |
| Receipt | Proof of payment that a traveler uploads. Table `PaymentReceipt`. |
| Waiver | A signed liability and emergency-contact form for a booking. Table `BookingWaiver`. |
| Advisory | An announcement. The admin UI calls it "announcement"; audit logs call it "advisory". |
| Database mode | `NEXT_PUBLIC_USE_DATABASE=true`. Data is in PostgreSQL. |
| Browser-storage mode | `NEXT_PUBLIC_USE_DATABASE=false`. Data is in `localStorage` and in server memory. |
| RPC | The single endpoint `POST /api/rpc`. The browser calls data functions through it. |
| R2 | Cloudflare R2 object storage for videos and images. |

## Rules for maintenance of these documents

1. When you change a module, update its module document in the same change.
2. When you make a major decision, write a new ADR. Do not delete or rewrite an old ADR. See [decisions/README.md](decisions/README.md).
3. When you add an endpoint, add it to the [API reference](api/api-reference.md) or the [RPC reference](api/rpc-reference.md).
4. When you change `prisma/schema.prisma`, update the [database schema](database/database-schema.md).
5. Add each change to the [changelog](project-history/changelog.md).
6. Do not write secrets, passwords, or API keys in these documents.
