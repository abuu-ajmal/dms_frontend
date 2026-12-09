# Frontend

## Code layout

Every screen or reusable piece is a **component folder** with two files:

```
features/devices/device-list/
  device-list.ts     <- logic: data, actions (TypeScript)
  device-list.html   <- what the user sees (template)
```

| Folder | What is in it |
|---|---|
| `src/app/core/` | Services used everywhere: API, sign-in, guards, translations (`i18n.sw.ts`), data types (`models.ts`) |
| `src/app/layout/shell/` | The frame around every page: sidebar, top bar, notifications bell |
| `src/app/features/<area>/<screen>/` | One folder per screen, grouped by area: `devices`, `assignments`, `maintenance`, `documents`, `dashboard`, `admin`, `auth`, `notifications` |
| `src/app/shared/` | Reusable pieces: `data-table`, `modal`, `icon`, `lang-switch`, `charts/*`, `codes/*` (barcode and QR), pipes (`t`, dates, labels) |
| `src/styles.scss` + `src/styles/` | Global styles, one file per part (`_forms.scss`, `_data-table.scss`, `_schedule.scss`, ...). The order in `styles.scss` matters. |

To change a screen: the text and layout are in its `.html`, the behaviour in its `.ts`,
the look in the matching file in `src/styles/`. Text shown to users is English in the code;
its Kiswahili is in `core/i18n.sw.ts`.

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.0.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
