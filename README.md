# CREST

**A local workspace for exploring cannabis regulatory operations.**

CREST is an Angular 22 application with an operations dashboard and searchable, editable master-data workspaces. It runs with seeded demo data in browser storage.

> [!IMPORTANT]
> CREST is a **local demo**, not a production or regulatory reporting system. It is not connected to the New Jersey Cannabis Regulatory Commission and does not submit regulatory events. Verify current state requirements independently before operational use.

[Getting started](#getting-started) · [Features](#features) · [Demo access](#demo-access) · [Architecture](#architecture) · [Development](#development)

## At a glance

### Overview

![Overview showing demo metrics and master-data workspaces](docs/screenshots/overview.png)

The overview screenshot contains an outdated in-app storage notice. The default repository persists records in browser local storage, as described below.

### Master-data workspaces

![Packages workspace showing searchable, sortable demo records](docs/screenshots/packages.png)

## Getting started

1. Use a Node.js version supported by Angular 22: `^22.22.3`, `^24.15.0`, or `>=26.0.0`.
2. Install dependencies and start the development server:

   ```bash
   npm ci
   npm start
   ```

3. Open the local URL printed by the server and sign in with the demo credentials below.

## Features

### Workspaces

| Area            | Records                                    |
| --------------- | ------------------------------------------ |
| People & access | Employees, roles, and reusable permissions |
| Product catalog | Categories and items                       |
| Cultivation     | Strains, plants, and locations             |
| Inventory       | Tags and packages                          |
| Transportation  | Drivers, vehicles, and transports          |
| Addresses       | Facility and business addresses            |

Drivers and vehicles are maintained separately and referenced independently by transports, which also reference an address. Plants reference strains and cultivation locations. Tags receive sequential 24-digit demo identifiers and can be assigned to a selected plant or package; each plant or package can have at most one tag. These identifiers are illustrative and are not read from physical RFID tags. Items reference categories.

### Working with records

- **Search and filter:** Search across a workspace or use field-aware filters for text, enumerated and linked values, and numeric ranges.
- **Sort and paginate:** Sortable columns and page sizes of 5, 10, 20, 50, 100, 500, or all rows. Filtering and sorting apply before pagination.
- **Update statuses in batches:** On workspaces with Active/Inactive statuses, select records and choose Activate or Deactivate, then review and confirm the affected records. Only records needing the change are updated; actions without applicable records are disabled, and you cannot deactivate your own profile.
- **Explore relationships:** Linked values open their records and show hover/focus previews with screen-reader descriptions. Nested references have their own links and previews, including drivers and vehicles in transport previews.
- **Edit safely:** Forms validate required fields, email addresses, and non-negative quantities. Hybrid strains require Sativa and Indica percentages between 0 and 100 that total 100%.
- **Protect references:** Deletion is blocked while other records reference the target. Confirmations list those records with linked previews; for example, a category cannot be deleted while items use it.
- **Track timestamps:** Creation and last-update timestamps are maintained automatically, stored in UTC, and displayed in tables and previews using the configured date and time settings. Seed timestamps are illustrative, not historical event dates.

These are general UI checks, not regulatory validation.

### Access and preferences

Active employees inherit Create, Read, Update, and Delete grants from their role. Each permission grants one action for one workspace; a role needs Read access before receiving other actions for that workspace. Navigation and record actions reflect those grants.

Settings are stored separately per employee in this browser (`crest.settings.<employee-id>`). Employees can configure table columns and order, default page size, sidebar width, filter visibility, row density, date/time format and time zone, and reduced motion. Settings apply automatically, can be reset without deleting master data, and do not sync across devices.

The settings page also lets employees update their own name, sign-in email, and optional phone number without needing employee-workspace access. Profile details use Save/Cancel controls; roles, agent numbers, and account status remain administrator-managed. Emails cannot be shared with another employee.

An optional JPG, PNG, or WebP profile photo (up to 1 MB) can be uploaded, replaced, or removed. Photo changes save immediately to `crest.profile-photo.<employee-id>` in this browser and appear in the sidebar, including its compact layout. Without a photo, the employee's initials are shown. Resetting workspace preferences does not change profile details, photos, or saved filters.

Programmatic scrolling is smooth by default, but respects both the system reduced-motion preference and the workspace's reduced-motion setting.

The responsive navigation becomes a left-sliding drawer below 760px. Help includes an in-app guide and answers to common questions. Semantic badges use visible text alongside color for statuses and informational counts.

## Demo access

The sign-in screen accepts any active employee email with the shared demo password until that employee sets their own password:

| Field    | Example                   |
| -------- | ------------------------- |
| Email    | `jordan.lee@example.test` |
| Password | `CrestDemo2026!`          |

First-time activation and password reset use single-use codes that expire after 15 minutes and allow up to five attempts. No email is sent: codes appear in the local demo UI, and demo credentials and codes are stored in the browser.

> [!WARNING]
> Client-only authentication and authorization are not a security boundary. Replace them with server-side authentication and authorization before production.

## Data and persistence

The default repository uses browser local storage seeded with demo records, including multi-year package and transport history. Records persist in that browser until storage is cleared; they do not sync across browsers or devices.

New record IDs use a minimum of four digits (for example, `employee-0001`).

Demo data and settings are not migrated between incompatible development versions. If stored data is invalid after an update, clear `crest.master-data` to reload the seed and, if necessary, clear the affected `crest.settings.<employee-id>` entry to restore default settings.

## Architecture

| Path                                               | Responsibility                                                                                        |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| [`src/app/domain/`](src/app/domain/)               | Domain definitions and pure mapping, filtering, and dashboard metric functions                        |
| [`src/app/data/`](src/app/data/)                   | Demo fixtures and record ID helpers                                                                   |
| [`src/app/core/services/`](src/app/core/services/) | Authentication and in-memory and local-storage repositories                                           |
| [`src/app/features/`](src/app/features/)           | Lazy-loaded pages and their feature-specific components and services                                  |
| [`src/app/layout/`](src/app/layout/)               | Application shell, topbar, and composed sidebar                                                       |
| [`src/app/shared/`](src/app/shared/)               | Reusable components and services, including tables, editors, confirmations, badges, and record export |

Each component or service has a dedicated folder with its Vitest spec and, for components that use one, its HTML template. Feature folders group components under `components/` and services under `services/`.

UI features depend on the `MASTER_DATA_REPOSITORY` token, configured in [`app.config.ts`](src/app/app.config.ts). The default implementation is `LocalStorageMasterDataStore`. To use ephemeral data instead, replace its provider with:

```typescript
{ provide: MASTER_DATA_REPOSITORY, useClass: MasterDataStore }
```

An API-backed implementation can provide the same token by implementing `MasterDataRepository`; contracts and endpoints are left to the integrating service.

Templates use Tailwind utility classes rather than component-specific stylesheets. Shared component contracts use signal-based `input()` and `output()` APIs.

Icons use ng-icons with Lucide. Register individual icons in [`src/app/app.icons.ts`](src/app/app.icons.ts), then import `NgIcon` in a component and refer to a registered icon by name. Icons accompanying text or accessible control labels should be hidden from assistive technology with `aria-hidden="true"`. The centralized registry is included in the initial application bundle.

## Development

| Command                     | Purpose                      |
| --------------------------- | ---------------------------- |
| `npm start`                 | Start the development server |
| `npm run build`             | Build the application        |
| `npm test -- --watch=false` | Run unit tests once          |

Before operational use, define and validate the New Jersey data contracts, permissions, audit/event history, seed-to-sale lifecycle actions, integrations, and reporting requirements against authoritative regulatory guidance.
