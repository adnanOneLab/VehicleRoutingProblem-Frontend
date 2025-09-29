# Wise Sales React Template

## Using This Template With Your Company's GitLab

To start a new project from this template in your company's GitLab:

1. **Create a New Repository**
   - Go to your company's GitLab, create a new (empty) project/repo. Do not initialize with a README.
   - Copy the SSH or HTTPS URL of your new GitLab repo (`git@gitlab.com:<group>/<project>.git` or `https://gitlab.com/<group>/<project>.git`).

2. **Update Git Remote**
   - Inside your project folder (where this template is cloned):
     ```sh
     git remote set-url origin <your_gitlab_repo_url>
     ```
   - Check the remote:
     ```sh
     git remote -v
     ```

3. **Push Code to Your GitLab**
   - Push all branches and tags to your own repository:
     ```sh
     git push --all origin
     git push --tags origin
     ```

---

A React template using Vite, MUI, Auth0, Redux Toolkit, and best practices for modern SPAs.

---

## Getting Started

1. **Copy environment config**  
   Before starting, copy environment variables for local development:

   ```sh
   cp .env.example .env.local
   ```

   - Edit `.env.local` to add your Auth0 keys and update the backend URL as needed.

2. **Install dependencies**  
   ```sh
   npm install
   ```

3. **Start the development server**  
   ```sh
   npm run dev
   ```
   - The app runs by default on [http://localhost:5173](http://localhost:5173)

---

## Tech Stack

- [React](https://react.dev/) (JSX, functional components)
- [Vite](https://vitejs.dev/) (fast dev/build)
- [Redux Toolkit](https://redux-toolkit.js.org/) (state, async API, caching, retries)
- [Auth0](https://auth0.com/) (authentication & security)
- [MUI](https://mui.com/) (UI components)
- [Axios](https://axios-http.com/) (custom API calls)
- Tailwind CSS (utility styling, optional)

---

## Project Structure

<details>
<summary>Click for folder overview</summary>

```
src/
│
├── app/                  # Redux store config
├── assets/               # Static images, logo, etc.
├── components/           # Reusable UI components (Sidebar, Toolbar, etc.)
├── context/              # React contexts (Auth0, Axios, Theme)
├── features/             # Redux slices (custom state logic)
├── hooks/                # Custom React hooks (e.g., useThemeFavicon)
├── pages/                # Page components (each route)
├── services/             # All API logic (RTK Query & custom axios)
└── main.jsx              # App entry, routes, and providers setup
```
</details>

### Folder Usage

- **pages/**  
  All routed screens go here. Add each route/page as its own component.

- **features/**  
  For Redux slices (other than RTK Query) that manage custom state/use cases.

- **services/**  
  For API logic (recommended: one file per API "domain").  
  Use RTK Query for most API calls (provides caching, auto-retries).  
  Use `src/context/axiosContext.jsx` directly if you need a custom/raw request.

- **context/**  
  Context providers for Auth0, Axios, theme, etc.

- **components/**  
  Shared UI building blocks (Sidebar, Layout, UserAccessDenied, etc.)

- **hooks/**  
  Custom hooks for application-wide logic (e.g., favicon theme).

---

## Routing & Layout

- **Routing, layout, outlet, and sidebar are pre-configured.**  
  Use the `Layout` component as your main app shell (with Navbar/Sidebar).
- Add new routes/pages inside the `pages/` folder and update your router setup in `main.jsx`.

---

## Authentication

- **Auth0 setup is complete.**  
  Includes:
  - Provider integration
  - Loading component during authentication
  - User access denied message
  - Logout functionality

---

## API Calls

- Use **Redux Toolkit (RTK Query)** for most API data fetching.  
  Benefit: Caching, retries, normalized data, auto-loading/error states!

- For custom or edge-case API calls, use the handed down **Axios context**  
  See: `src/context/axiosContext.jsx` for details.

---

## State Management

- Use **Redux Toolkit** for global state and API.
- Place custom slices in `features/`
- Store configuration is in `app/store.js`

---

## Theming & Favicon

- Favicon/theme color changes with your dark/light mode preference.  
  (See: `hooks/useThemeFavicon.jsx`)

---

## How to Contribute

- Add new pages to `pages/`
- Add new API files to `services/`
- Add component UI to `components/`
- Add slices/features to `features/`
- Keep files small and self-contained, create domain-specific JS files for services.

---

## Misc

- [Change favicon/theme](src/hooks/useThemeFavicon.jsx)
- [API Context for custom calls](src/context/axiosContext.jsx)
- [Logout Component](src/components/LogoutModal.jsx)
- [User Access Denied Component](src/components/UserAccessDenied.jsx)
- [Sidebar](src/components/Sidebar.jsx)
- [Layout](src/pages/Layout.jsx)

---

_This template provides a scalable starting point for your team. PRs for improved docs, code, and features are welcome!_
