# GreenMirror

GreenMirror is a sustainability companion web app that helps people track and
improve their environmental impact. It combines interactive calculators,
personalised dashboards, and a lightweight on-device AI mentor to guide users
towards greener daily habits. The project is built with React, Vite, and
Tailwind CSS, and integrates with Firebase for authentication and data
storage.

## Features

- **Interactive calculators** for estimating carbon footprint, water usage, and
  potential energy savings from renewable sources.
- **Personal dashboard** that highlights saved results so returning users can
  review their progress and recent activity.
- **GreenMirror AI Mini**, a WebLLM-powered assistant that runs in the browser
  and provides actionable sustainability tips without sending data to an
  external backend.
- **Responsive design** with accessible navigation, animated page transitions,
  and a floating chatbot that adapts to different screen sizes.
- **Firebase integration** for secure Google authentication and syncing
  calculator history across devices.

## Getting started

### Prerequisites

Before running the project locally make sure you have:

- [Node.js](https://nodejs.org/en/) (version 18 or newer is recommended)
- [npm](https://www.npmjs.com/) or another Node package manager
- A Firebase project configured for Web apps if you plan to connect to real
  services

### Installation

Clone the repository and install the dependencies:

```bash
npm install
```

### Environment configuration

Firebase configuration lives in `src/lib/firebase.ts`. Copy the sample config or
create a `.env` file and expose the relevant Vite variables before running the
app:

```bash
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
VITE_FIREBASE_APP_ID=1:1234567890:web:abcdefg
VITE_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX
```

These values can be retrieved from the Firebase console under your project
settings.

## Available scripts

All scripts are defined in `package.json`:

| Command           | Description                                                               |
| ----------------- | ------------------------------------------------------------------------- |
| `npm run dev`     | Starts Vite in development mode with hot module replacement.              |
| `npm run build`   | Runs TypeScript type-checking and generates the production build.         |
| `npm run lint`    | Lints the project using the shared ESLint configuration.                  |
| `npm run preview` | Serves the production build locally (run `npm run build` first).          |

## Project structure

```
src/
├── assets/              # Static assets such as images and illustrations
├── components/          # Shared UI components (header, footer, chatbot, etc.)
├── contexts/            # React context providers for auth, calculators, header
├── lib/                 # Firebase configuration and helper exports
├── pages/               # Route-level components for main app screens
├── services/            # Firestore data access helpers
└── main.tsx             # Application entry point and providers
```

## Testing and linting

Run the lint command to check for style issues and potential bugs:

```bash
npm run lint
```

Tests are not currently included with this project. Consider adding unit or
integration tests as the codebase grows.

## Deployment

The app is configured for hosting with Firebase. To deploy:

1. Build the project with `npm run build`.
2. Log in with the Firebase CLI (`firebase login`).
3. Run `firebase deploy` to upload the assets.

Make sure `firebase.json` and `.firebaserc` (if present) point to the correct
project before deploying.

## Contributing

Contributions are welcome! If you plan to submit changes:

1. Create a feature branch from `main`.
2. Run `npm run lint` to catch issues before opening a pull request.
3. Document UI or data model changes in the README.

## License

This project is provided as part of the Cognizant BrAInstorm Challenge. Please
review the competition rules or company guidelines before reusing the code in
other contexts.
