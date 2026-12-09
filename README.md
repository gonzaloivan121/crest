# CREST

CREST is an Angular 22 workspace for cannabis regulatory operations. The current application foundation provides a dashboard and searchable, editable master-data workspaces for:

- Employees, roles, and reusable permissions assigned to roles
- Addresses
- Drivers and vehicles maintained separately, with transports referencing each independently
- Categories, items, strains, and plants
- Locations
- Tags with IDs in the same `tag-001` format as other record identifiers
- Packages

The application currently runs on persistent browser local storage seeded with local demo data, including multi-year package and transport history across populated workspaces. Data remains in that browser until it is cleared. It is not connected to the New Jersey Cannabis Regulatory Commission, does not submit regulatory events, and is not production-ready or a substitute for verifying current state requirements.

## Architecture

- `src/app/domain/` contains domain definitions and pure mapping, filtering, and dashboard metric functions.
- `src/app/data/` contains the in-memory and local-storage repositories, persistence validation, and fixtures. UI features depend on the `MASTER_DATA_REPOSITORY` token, so the repository implementation can be selected in `src/app/app.config.ts`.
- The app uses `LocalStorageMasterDataStore` by default. To switch to ephemeral in-memory data, replace its provider with `{ provide: MASTER_DATA_REPOSITORY, useClass: MasterDataStore }`. An API-backed repository can be added by implementing `MasterDataRepository` and providing it through the same token; API contracts and endpoints are intentionally left to the integrating service.
- `src/app/features/` contains lazy-loaded dashboard and master-data pages.
- `src/app/layout/` contains the app layout, topbar, and independently composed sidebar, links, separators, dropdown, brand, and footer.
- `src/app/shared/` contains presentational page-header, metric, toolbar, editor, confirmation, and table components. Components use signal-based `input()` and `output()` APIs for their contracts.
- Templates use Tailwind utility classes; component-specific stylesheets are not used.
- Shared badges provide semantic color tones for statuses and informational counts; status text remains visible.
- Master-data tables support global search, field-aware column filters (text match operators, searchable multi-selects for enumerated and linked values, and numeric ranges), sortable columns, and 5, 10, 20, 50, 100, 500, or all rows per page. Filtering and sorting apply to the complete entity dataset before pagination.
- Every record has automatically maintained creation and last-update timestamps in tables and reference previews, stored in UTC and displayed in the browser's local time zone. Seed records use a fixed illustrative timestamp, not actual historical event dates.
- Referenced table values link directly to the corresponding record in its master-data workspace.
- Referenced table values provide a styled, anchor-positioned hover/focus popover, with a screen-reader description and a link to the referenced record. Reference fields inside previews are links with their own previews, including Driver and Vehicle links in Transport previews.
- Delete confirmations show the same hover/focus previews for each record referencing the target.
- Plant records reference strains and cultivation locations. Tag assignments select a Package or Plant first, then choose and link the corresponding record; referenced records cannot be deleted while assigned.
- Employee sign-in guards the dashboard and workspaces. Active employees inherit Create, Read, Update, and Delete access from their assigned Role. Navigation and table actions reflect those grants, and Roles cannot receive Create, Update, or Delete access to a workspace without its Read grant.
- Permission records define one CRUD action for one workspace. The local demo login accepts any active employee email (for example, `jordan.lee@example.test`) with `CrestDemo2026!`; this client-only flow is for development and must be replaced with server-side authentication and authorization before production.
- First-time password activation and forgotten-password resets use single-use codes that expire after 15 minutes and allow up to five attempts. Without a mail service, codes are displayed in the local demo UI; demo credentials and codes are stored in this browser and are not a production security boundary.
- Items reference category records, and category deletion is blocked while items still use that category.
- Record deletion is blocked while other records reference it; the confirmation lists and links to those records.
- Below 760px, navigation collapses into an accessible, left-sliding sidebar drawer.
- Settings let each signed-in employee configure table columns, default page size, sidebar width, filters, row density, date/time format and zone, and reduced motion. Preferences are stored separately per employee in this browser (`crest.settings.<employee-id>`), apply automatically, and can be reset independently of master data; they do not sync across devices.
- Help and Support provides an in-app guide to navigation, workspaces, records, tables, settings, and common questions.

The master-data forms provide required-field, email, and non-negative quantity validation. Hybrid strains require Sativa and Indica percentages in the 0–100 range that total 100%. These are general UI checks, not regulatory validation.

## Development

Run the local server:

```bash
npm start
```

Build:

```bash
npm run build
```

Run unit tests:

```bash
npm test -- --watch=false
```

Existing local storage created before timestamp fields were added is incompatible; clear the `crest.master-data` entry to reload demo data. No data migration is performed.

Before operational use, define and validate the New Jersey data contracts, permissions, audit/event history, seed-to-sale lifecycle actions, integrations, and reporting requirements with authoritative regulatory guidance.
