# CREST

CREST is an Angular 22 workspace for cannabis regulatory operations. The current application foundation provides a dashboard and searchable, editable master-data workspaces for:

- Employees and employee roles
- Addresses
- Drivers and vehicles maintained separately, with transports referencing each independently
- Categories, items, strains, and plants
- Locations
- UUID tags
- Packages

The application currently runs on local in-memory demo data, including multi-year package and transport history across populated workspaces. Changes reset on reload. It is not connected to the New Jersey Cannabis Regulatory Commission, does not submit regulatory events, and is not production-ready or a substitute for verifying current state requirements.

## Architecture

- `src/app/domain/` contains domain definitions and pure mapping, filtering, and dashboard metric functions.
- `src/app/data/` contains the mock repository and fixtures. UI features depend on the `MASTER_DATA_REPOSITORY` interface token, allowing an API-backed implementation to replace the demo store.
- `src/app/features/` contains lazy-loaded dashboard and master-data pages.
- `src/app/layout/` contains the app layout, topbar, and independently composed sidebar, links, separators, dropdown, brand, and footer.
- `src/app/shared/` contains presentational page-header, metric, toolbar, editor, confirmation, and table components. Components use signal-based `input()` and `output()` APIs for their contracts.
- Templates use Tailwind utility classes; component-specific stylesheets are not used.
- Master-data tables support global search, field-aware column filters (text match operators, searchable multi-selects for enumerated and linked values, and numeric ranges), sortable columns, and 5, 10, 20, 50, 100, 500, or all rows per page. Filtering and sorting apply to the complete entity dataset before pagination.
- Referenced table values link directly to the corresponding record in its master-data workspace.
- Referenced table values provide a styled, anchor-positioned hover/focus popover, with a screen-reader description and a link to the referenced record.
- Plant records reference strains and cultivation locations. Tag assignments select a Package or Plant first, then choose and link the corresponding record; referenced records cannot be deleted while assigned.
- Items reference category records, and category deletion is blocked while items still use that category.
- Record deletion is blocked while other records reference it; the confirmation lists and links to those records.
- Below 760px, navigation collapses into an accessible, left-sliding sidebar drawer.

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

Before operational use, define and validate the New Jersey data contracts, permissions, audit/event history, seed-to-sale lifecycle actions, integrations, and reporting requirements with authoritative regulatory guidance.
