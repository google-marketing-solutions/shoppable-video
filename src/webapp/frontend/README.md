# Shoppable Video - Angular Frontend

This is the frontend for the Shoppable Video Accelerator, built using Angular.

For full local development setup instructions for the entire web application
(frontend + backend), please refer to the
[**Web Application Parent README**](../README.md).

## Quick Start

### 1. Install Dependencies

Ensure you are in this directory and install the required npm packages:

```bash
cd src/webapp/frontend
npm install
```

### 2. Run Development Server

Start the local development server:

```bash
npm start
```

or `bash ng serve`

This will launch the application and make it available at
[http://localhost:4200/](http://localhost:4200/). The app will automatically
reload if you change any of the source files.

--------------------------------------------------------------------------------

## Build for Production

To build the project for deployment (e.g., hosting in Google Cloud Storage):

```bash
npm run build
```

The build artifacts will be stored in the `dist/` directory. By default, the
build uses the production configuration, which performs optimizations
(minification, ahead-of-time compilation) and replaces
`src/environments/environment.ts` with `src/environments/environment.prod.ts`
(setting the `apiUrl` to relative path `/api`).

--------------------------------------------------------------------------------

## Code Style and Linting

This project uses [Google TypeScript Style (GTS)](https://github.com/google/gts)
for formatting and linting.

*   **Lint check**: `npm run lint`
*   **Auto-fix style issues**: `npm run fix`
*   **Clean build directories**: `npm run clean`

--------------------------------------------------------------------------------

## Further Help

To get more help on the Angular CLI use `ng help` or go check out the
[Angular CLI Overview and Command Reference](https://angular.dev/tools/cli)
page.
