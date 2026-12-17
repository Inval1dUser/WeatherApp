# WeatherApp

A React single-page weather application. Users search for any city or set of coordinates, see current conditions by clicking a map, and browse hourly and daily forecasts for a date range they choose. Logged-in users also get a full-screen weather map with live temperature, cloud, precipitation and wind layers.

Weather data comes from the public **Open-Meteo** API. The base map and place names come from **Mapbox**. Login uses a small **Express** server with a **PostgreSQL** database of users and sessions.

Winter 2026, Project 2.

## Features

### Everyone

- Search for a location by name ("Boston") or by coordinates ("42.36, -71.06"). Results appear as you type, with the region, country and coordinates of each match.
- Click anywhere on the map to see the current weather there: a weather icon, temperature, rain probability, wind speed and wind direction.
- View an hourly table for the first day of the selected range, with temperature, precipitation probability, humidity and wind. The table pages 6, 12 or all rows at a time.
- View a card for each day in the range, with the mean temperature, maximum precipitation probability, mean humidity and maximum wind speed.
- Filter the forecast with the settings button on the map: choose a start and end date (or "Use next 7 days"), a temperature unit (°C or °F) and a wind speed unit (m/s, km/h, mph or knots).
- Switch between light and dark mode.
- Register an account, log in, and log out. "Remember me" keeps you logged in for 30 days.
- The app remembers your last location and your forecast settings between visits.

### Logged-in users

- Open the full-screen **Map** page, which is protected.
- Turn weather layers on and off over the map (temperature, cloud cover, precipitation and wind arrows) and set each layer's opacity.

## Technologies

| Area | Choice |
|---|---|
| Language | TypeScript (ES modules), HTML5, CSS3 |
| UI library | React 19 with functional components and hooks |
| Routing | React Router 7 |
| Components and styling | Material UI (MUI) 9, MUI X Date Pickers, Emotion |
| Build and dev server | Vite 8 |
| HTTP | Fetch API, plus the `openmeteo` SDK for forecast requests |
| Maps | Mapbox GL JS 3 with `@openmeteo/weather-map-layer` |
| Validation | Zod |
| Dates | Day.js |
| Auth server | Node.js, Express 5, `cookie-parser`, `bcryptjs` |
| Auth database | PostgreSQL, through `pg` |
| Tests | Vitest, React Testing Library and jsdom |
| Linting | Oxlint |
| Version control | Git and GitHub |

## Architecture

```
main.tsx
  ThemeProvider -> AuthProvider -> LocationProvider -> OptionProvider -> BrowserRouter -> AppRoutes
    |
    |-- "/"        App.tsx        Navbar, map with OptionsPopup, WeatherTables
    |-- "/map"     ProtectedRoute -> Navbar + full-screen Map
    |-- "/aboutUs" AboutUs
    '-- "*"        NotFound

components  ->  api/client.ts ------------> Open-Meteo forecast API and map tiles
            ->  api/openmeteo/Geocoding --> Open-Meteo geocoding API
            ->  api/authClient -> apiClient -> /api (Vite proxy) -> Express -> PostgreSQL
providers   ->  api/openmeteo/mapboxGeocoding -> Mapbox reverse geocoding
```

### Folder structure

| Folder | Responsibility |
|---|---|
| `src/main.tsx` | Builds the provider tree and mounts the app. |
| `src/AppRoutes.tsx` | The route tree. It is a separate file so the tests can render the real routes. |
| `src/AuthProvider.tsx` | Holds the login state, and checks for an existing session when the app starts. |
| `src/App.tsx` | The home page: location heading, map, options button and forecast tables. |
| `src/components` | Reusable UI: `Navbar` (search, links, theme toggle, login/logout), `AuthModal`, `LoginForm`, `RegisterForm`, `ProtectedRoute`, `OptionsPopup`, `WeatherPopUp`, `WeatherTables` and `RadarSwitch`. |
| `src/map` | `Map`, which creates the Mapbox map, its click popup and the weather layers. |
| `src/aboutUs`, `src/notFound` | The About Us page and the 404 page. |
| `src/providers` | Shared state (`LocationContext`, `OptionContext`), the MUI theme, and helpers for dates and password rules. |
| `src/AuthContext.tsx` | The authentication context and the `useAuth` hook. |
| `src/api` | The service layer. Every request to an external API or to our server goes through here. |
| `src/api/openmeteo` | `OpenMeteoParamsBuilder` (builds and validates forecast requests), `WeatherData` (turns the response into easy lookups), and the two geocoding services. |
| `src/api/express` | The auth server: routes, session handling, cookie settings, the database pool and the SQL to create its tables. |
| `src/types/openmeteo` | Types for Open-Meteo parameters, variables, units and responses. |
| `test` | Vitest unit tests. |
| `public/resources/weather` | An SVG icon for each WMO weather code, with day and night versions. |

### Services

Components never call `fetch` directly. They call the service functions in `src/api`, which build the request, check the response and throw an `Error` with a message that is safe to show the user.

- `getWeather(lat, lon, builder)` sends a forecast request and returns a `WeatherData` object. Components then ask for values by name, for example `weather.daily("temperature_2m_mean")`.
- `getWeatherPopup(lat, lon)` asks for the current conditions shown in the map popup.
- `getWeatherLayer(variable)` returns the tile source for a map layer.
- `searchLocations(query)` and `reverseGeocode(lat, lon)` look up places by name and coordinates.
- `login`, `register`, `logout` and `getSession` call our auth server through `apiRequest`, which turns error responses into an `ApiError` holding the server's message and status code.

`OpenMeteoParamsBuilder` checks a request before it is sent: latitude and longitude must be in range, dates must be real ISO dates, the end date can't be before the start date, and at least one set of variables must be requested.

### State management

All state is held with React hooks (`useState`, `useEffect`, `useContext`, `useMemo`, `useRef`). Three contexts share state across components:

| Context | Holds | Persistence |
|---|---|---|
| `AuthContext` | `isLoggedIn`, and `isLoading` while the startup session check runs | The session cookie. On every page load the app calls `GET /api/me` to restore the login. |
| `LocationContext` | The selected latitude, longitude and place name. When a location has no name (for example after a map click), it looks one up with Mapbox. | `localStorage` key `weatherapp.lastLocation` |
| `OptionContext` | Date range, temperature unit, wind speed unit, and whether the range follows "next 7 days" | `localStorage` key `weatherapp.options`. Saved options are checked with Zod when loaded, and invalid values fall back to the defaults. When "next 7 days" is on, the range moves forward at local midnight. |

Loading and error states for each request are kept in the component that makes it (`WeatherTables`, `WeatherPopUp`, `Navbar` search, the login and register forms). Each request ignores its response if the user has moved on to a different location or setting before it arrives, so old data never replaces new data.

### Routing

| Path | Page | Access |
|---|---|---|
| `/` | Home: search, map, forecast settings, hourly table and daily cards | Public |
| `/map` | Full-screen map with weather layers | Logged-in users only |
| `/aboutUs` | Team members, technologies used and a link to this repository | Public |
| `*` | 404 page with a link back | Public |

`ProtectedRoute` wraps `/map`. While the session check is running it shows "Loading...". If the user isn't logged in, it redirects to `/aboutUs`. Navigation uses React Router `Link` and `NavLink`, so pages change without a browser refresh.

## Authentication

The project brief allows simulated authentication. We built a real one instead, so that a login survives a page refresh and logging out ends the session on the server too.

1. **Register or log in.** The login button in the navbar opens a dialog with Login and Register tabs. The server stores passwords as bcrypt hashes (cost 12) and rejects duplicate usernames.
2. **Start a session.** The server creates a random 32-byte token, stores only its SHA-256 hash in the `sessions` table, and sends the token in an `auth_token` cookie that is `HttpOnly` and `SameSite=Strict`. JavaScript in the page can't read it.
3. **Stay logged in.** When the app loads, it calls `GET /api/me`. A valid cookie returns the username, and the app marks the user as logged in.
   - Without "Remember me", the session lasts up to 24 hours and the cookie is cleared when the browser closes.
   - With "Remember me", the session and cookie last 30 days.
4. **Log out.** `POST /api/logout` deletes the session row and clears the cookie. The server also removes expired sessions every hour.

In development, Vite forwards every `/api` request to the Express server on port 8000 (see `vite.config.ts`). The page and the API then share one origin, so the browser sends the cookie automatically.

### Database tables

The SQL is in [`src/api/express/createTables.sql`](src/api/express/createTables.sql).

| Table | Columns |
|---|---|
| `users` | `id` (primary key), `username` (unique), `password_hash` |
| `sessions` | `id` (SHA-256 of the cookie token, primary key), `user_id` (references `users`, deleted with the user), `expires_at`, `created_at` |

## API documentation

### External APIs

| API | Used for | Called from |
|---|---|---|
| [Open-Meteo Forecast API](https://open-meteo.com/en/docs) `https://api.open-meteo.com/v1/forecast` | Current conditions, hourly and daily forecasts | `src/api/client.ts` |
| [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) `https://geocoding-api.open-meteo.com/v1/search` | Searching places by name | `src/api/openmeteo/Geocoding.ts` |
| Open-Meteo weather map data (ECMWF IFS model, `https://openmeteo.s3.amazonaws.com/data_spatial/ecmwf_ifs/latest.json`) | Temperature, cloud, precipitation and wind layers on the map | `src/api/client.ts`, `src/map/Map.tsx` |
| [Mapbox GL JS](https://docs.mapbox.com/mapbox-gl-js/) | The base map | `src/map/Map.tsx` |
| [Mapbox Geocoding API v5](https://docs.mapbox.com/api/search/geocoding-v5/) (reverse lookup) | Naming a location picked by map click or coordinates | `src/api/openmeteo/mapboxGeocoding.ts` |

Open-Meteo is free for non-commercial use and needs no API key. Mapbox needs a free access token (see [Configuration](#configuration)).

#### Forecast requests

The `openmeteo` SDK sends the request and decodes the compact binary response. These are the variables the app asks for:

| Where | Parameter | Variables |
|---|---|---|
| Map popup | `current` | `weather_code`, `temperature_2m`, `precipitation_probability`, `wind_speed_10m`, `wind_direction_10m` |
| Hourly table | `hourly` | `temperature_2m`, `precipitation_probability`, `relative_humidity_2m`, `wind_speed_10m` |
| Daily cards | `daily` | `temperature_2m_mean`, `precipitation_probability_max`, `relative_humidity_2m_mean`, `wind_speed_10m_max` |

Every request also sends `latitude`, `longitude`, `timezone` (the browser's time zone), `temperature_unit` and `wind_speed_unit`. The tables also send `start_date` and `end_date`. An equivalent plain request for the daily cards looks like this:

```
https://api.open-meteo.com/v1/forecast?latitude=42.358&longitude=-71.068&timezone=America/New_York
  &daily=temperature_2m_mean,precipitation_probability_max,relative_humidity_2m_mean,wind_speed_10m_max
  &start_date=2026-12-17&end_date=2026-12-23&temperature_unit=fahrenheit&wind_speed_unit=mph
```

[`OpenMeteoAPILink.txt`](OpenMeteoAPILink.txt) has more sample URLs and a description of each field.

#### Location search

`GET https://geocoding-api.open-meteo.com/v1/search?name=<query>&count=10&language=en&format=json`

The app keeps each result's `name`, `latitude`, `longitude`, `admin1` (state or province), `admin2` (county) and `country`. It shows "No matching location found." when there are no results, and rejects results with missing or out-of-range coordinates.

### Auth server API

All endpoints are under `/api`, send and receive JSON, and return errors as `{ "error": "message" }`.

| Method and path | Body | Success | Errors |
|---|---|---|---|
| `POST /api/register` | `{ "username", "password" }` | `201 { "username" }`, and logs the new user in | `400` missing username or password under 8 characters, `409` username taken |
| `POST /api/login` | `{ "username", "password", "rememberMe" }` | `200 { "username" }`, and sets the cookie | `401` invalid username or password |
| `POST /api/logout` | none | `204`, deletes the session and clears the cookie | none |
| `GET /api/me` | none | `200 { "username" }` | `401` not logged in or session expired |

## Validation and error handling

**Form validation** (US-13)

- Login and register require a username.
- Passwords must be at least 8 characters, contain no spaces, and include one of `!@#$%^&*`. The rule appears under the field as soon as the user types.
- Register checks that the two passwords match.
- The server checks the username and password length again, and returns clear messages for a taken username or wrong credentials.

**Search validation**

- Text like `40.7, -74` is treated as coordinates. If only one number is given, the app shows "Enter both latitude and longitude values." Out-of-range numbers show "Coordinates must be within valid latitude and longitude ranges."
- Searches start after 2 characters, wait 350 ms after the last keystroke, and ignore responses for text the user has since changed.

**Forecast settings validation**

- The end date can't be earlier than the start date. The field shows an error and the Apply button stays disabled until it's fixed.

**Loading states** (US-07)

- "Searching locations..." with a spinner in the search dropdown.
- "Loading weather data..." above the tables and in the map popup.
- A spinner next to each map layer while its tiles load.
- A spinner on the Login and Register buttons while the request runs.
- "Loading..." on protected pages, and a pending icon on the login button, while the session check runs.

**Error messages** (US-08, US-15)

- "Could not load weather for this location and date range." when a forecast request fails.
- "Error fetching weather data" in the map popup.
- "Location search failed. Please try again." or "No matching location found." for search.
- "Unable to connect to the server. Please try again." when login or register can't reach the server, and "Unable to connect to the server." when logout fails.
- Unknown routes show a 404 page.

## Responsive design

The layout uses MUI breakpoints, flexible grids and container queries, and works from phone to desktop widths (US-14).

- On small screens the navbar wraps, and the search box takes a full row.
- The empty side columns beside the map are hidden on phones, so the map uses the full width.
- The daily cards use an auto-fit grid: one column on a phone, up to a full row on a desktop.
- The hourly table scrolls sideways inside its card on narrow screens.
- The map resizes with its container, and the layer panel changes to a compact two-column layout when the map is short.

## User stories

| Story | How the app meets it |
|---|---|
| US-01 Log in | Login dialog in the navbar, backed by `POST /api/login`. |
| US-02 Log out | Logout button in the navbar. The server deletes the session and clears the cookie. |
| US-03 Login persists | HTTP-only session cookie, restored with `GET /api/me` on every load. "Remember me" keeps it for 30 days. |
| US-04 Navigate without refreshing | React Router with `Link` and `NavLink`. |
| US-05 Protected pages | `ProtectedRoute` guards `/map` and redirects logged-out users. |
| US-06 View API data | Map popup, hourly table and daily cards from Open-Meteo. Weather layers on the map. |
| US-07 Loading indicator | See [Loading states](#validation-and-error-handling). |
| US-08 API unreachable | Error alerts in the tables, popup, search and auth forms. |
| US-09 Search | Navbar search by place name or coordinates. |
| US-10 Filter | Date range, temperature unit and wind speed unit settings. Map layer toggles. Table rows per page. |
| US-11 Item details | Click the map for current conditions at that point. Choose a search result to see its forecast. |
| US-12 Clean layout | MUI components, consistent theme, light and dark modes. |
| US-13 Form validation | Username, password and date range checks before submitting. |
| US-14 Screen sizes | See [Responsive design](#responsive-design). |
| US-15 Meaningful errors | See [Error messages](#validation-and-error-handling). |

## Configuration

Settings come from a `.env` file in the project root. Git ignores it, so tokens and passwords are never committed.

1. Copy [`.env.example`](.env.example) to `.env` in the same folder.
2. Fill in your Mapbox token and database connection string:

```properties
VITE_OPENMETEO_API_URL=https://api.open-meteo.com/v1/forecast
VITE_OPENMETEO_BUCKET_URL=https://openmeteo.s3.amazonaws.com/data_spatial/ecmwf_ifs/latest.json
VITE_MAPBOX_ACCESS_TOKEN=your_mapbox_public_token
DATABASE_URL=postgresql://your_user:your_password@localhost:5432/weatherapp
```

- Vite reads the `VITE_` values and builds them into the page. Only put public values there. A Mapbox **public** token (starting `pk.`) is meant to be used in the browser.
- The Express server reads `DATABASE_URL` through Node's `--env-file` option. It is never sent to the browser.
- `TEST_DATABASE_URL` is optional and only used by `npm run test:db` (see [Database tests](#database-tests)).
- Get a Mapbox token by creating a free account at [mapbox.com](https://account.mapbox.com/).

## Setup and run

### Prerequisites

- Node.js 22.18 or newer, which can run the TypeScript server files directly (tested with Node 26), and npm
- PostgreSQL, running on port 5432
- A Mapbox public access token

### 1. Install dependencies

```bash
npm install
```

### 2. Create the database and tables

```bash
createdb -h localhost -U postgres weatherapp
psql -h localhost -U postgres -d weatherapp -v ON_ERROR_STOP=1 -f src/api/express/createTables.sql
```

On Windows, if the PostgreSQL tools aren't on your `PATH`, run them from the install folder, for example `& "C:\Program Files\PostgreSQL\18\bin\psql.exe" ...`.

Run the table script once. It fails if the tables already exist.

### 3. Configure

Create `.env` as described in [Configuration](#configuration).

### 4. Start the auth server

```bash
npm run server
```

It listens on `http://localhost:8000` and restarts when its files change.

### 5. Start the app

In a second terminal:

```bash
npm run dev
```

Open the URL Vite prints, usually `http://localhost:5173`. Register an account from the login button to try the protected Map page.

The weather features work without the auth server, but login, register and the Map page need it.

### Other scripts

| Command | What it does |
|---|---|
| `npm run build` | Type-checks the project and builds the production files into `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run lint` | Runs Oxlint |
| `npm test` | Runs the tests in watch mode |
| `npm run test:db` | Runs the auth server tests against real PostgreSQL (see [Tests](#tests)) |

## Tests

```bash
npx vitest run
```

There are 124 tests in 16 files, plus 6 database tests that are skipped by default. The default tests need no network, API key or database: API calls are replaced with mocked responses and sample Open-Meteo data, and the auth server runs against an in-memory fake of PostgreSQL. Component tests render in a simulated browser (jsdom) with React Testing Library.

**Routing and authentication**

| File | Covers |
|---|---|
| `routing.test.tsx` | The app's real routes and pages (`AppRoutes`, `Navbar`, home, About Us, 404). Public pages when logged out, the protected Map page when logged in, the redirect to About Us, the loading message during the session check, and moving between pages with the navbar links without a reload. |
| `authProvider.test.tsx` | The startup session check: logged in when the server finds a session, logged out when it doesn't or can't be reached, and cancelling the check on unmount. |
| `authForms.test.tsx` | `LoginForm`, `RegisterForm` and `AuthModal`: sending the entered details and "Remember me", blank usernames, password rules shown while typing, mismatched passwords, server and connection errors, the busy button, switching between Login and Register, and closing. |
| `authServer.test.ts` | The real Express auth routes on a random local port. Register, login, `/me` and logout; hashed passwords; duplicate usernames; the cookie's `HttpOnly` and `SameSite` settings; storing only a hash of the session token; one-day and 30-day sessions; expired sessions; and logout ending only its own session on the server. |
| `authServer.db.test.ts` | The same auth routes against real PostgreSQL, using the tables from `createTables.sql`: the full register, session and logout flow; the unique username constraint; session lengths stored in the database; the hourly cleanup removing only expired sessions; and sessions deleted with their user. Skipped by default. |

**Weather components**

| File | Covers |
|---|---|
| `navbar.test.tsx` | Location search: results, choosing a result by click or Enter, closing with Escape, typed coordinates, incomplete or out-of-range coordinates, search errors and the two-character minimum. Login, logout, and a failed logout. |
| `weatherTables.test.tsx` | Loading message, hourly rows and daily cards, the location, dates and units sent in the request, unit labels, the error message, and paging through the hourly rows. |
| `weatherPopUp.test.tsx` | Loading message, current conditions and weather icon, wind direction names, missing values, the chosen units, and the error message. |
| `optionsPopup.test.tsx` | Default settings, applying and saving new units, discarding unapplied changes, returning to the next 7 days, and ignoring invalid saved settings. |
| `radarSwitch.test.tsx` | The layer panel: switching layers on and off, opacity sliders that work only while a layer is on, and the loading spinner. |
| `map.test.tsx` | `Map` with a stand-in for Mapbox GL, which needs WebGL: the starting position, the weather popup and location change on click, closing the popup, recentering, showing a layer, changing its opacity, adding and removing the wind arrows, and removing the map on unmount. |

**Services and helpers**

| File | Covers |
|---|---|
| `geocoding.test.ts` | Location search request parameters, the fields returned, failed requests, no results and invalid coordinates. |
| `mapboxGeocoding.test.ts` | Reverse geocoding with and without a region, the abort signal, a missing token, failed requests and malformed responses. |
| `weatherData.test.ts` | `WeatherData` lookups for the popup and the tables, including variables that weren't requested. |
| `optionContext.test.ts` | Validation of saved settings: units, dates, missing fields and `null`. |
| `passwordValidator.test.ts` | Each password rule and mismatched passwords. |
| `dateUtil.test.ts` | Local ISO dates and the default 7-day range, including leap years and month boundaries. |

### Database tests

`authServer.db.test.ts` runs only when `TEST_DATABASE_URL` is set. Add it to `.env` (see [`.env.example`](.env.example)), then run:

```bash
npm run test:db
```

The test creates a schema with a random name (`weatherapp_test_...`), builds the tables in it from `createTables.sql`, and drops it when it finishes. Your existing tables are never touched, so `TEST_DATABASE_URL` can point at the same database as `DATABASE_URL`.

### Checked by hand

The real Mapbox map and weather layers, and the responsive layouts at different screen sizes, were checked in the browser.

## Known limitations

- **Only the Map page is protected.** The home page, with search, the map popup and forecast tables, is public.
- **Logged-out users on `/map` are sent to About Us**, not to a login screen. After logging in, the app goes to the home page, not back to `/map`.
- **Password rules differ between client and server.** The forms require a special character and no spaces, but the server only checks for 8 characters.
- **Some server errors show a generic message.** If the Express server or the database is down, login can show "Request failed." instead of a clearer explanation.
- **Date ranges are limited** to what the Open-Meteo forecast API supports. A range outside it shows the "Could not load weather" message.
- **The map and place names need a Mapbox token.** Without one, the map doesn't load and locations show coordinates instead of names.
- **`createTables.sql` can't be re-run** on a database that already has the tables.
- **Accounts can't be changed or deleted** from the app, and there is no password reset.
- **The map is tested with a stand-in for Mapbox.** jsdom has no WebGL, so the real map rendering and weather tiles are checked by hand. There are no end-to-end tests in a real browser.

## Optional enhancements completed

- A real auth server with hashed passwords, server-side sessions, HTTP-only cookies and "Remember me", instead of simulated login.
- Interactive Mapbox map with click-for-weather popups and four live weather layers with opacity controls.
- Search by place name or raw coordinates, with automatic place names for map clicks.
- Light and dark themes.
- Saved location and forecast settings, checked with Zod when loaded.
- A typed, validating request builder for the Open-Meteo API.

## Team

| Name | GitHub |
|---|---|
| Beck Chandler | [Inval1dUser](https://github.com/Inval1dUser) |
| Harley Guan | [SpringWind-EC](https://github.com/SpringWind-EC) |
| Samir Samara | [LetMeGetAByte](https://github.com/LetMeGetAByte) |
| Austin Butcher | [austin308](https://github.com/austin308) |

Repository: [github.com/Inval1dUser/WeatherApp](https://github.com/Inval1dUser/WeatherApp)
