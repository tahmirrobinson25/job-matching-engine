# Job Matching Engine

A full-stack job search application that helps users discover and organize job opportunities. The application provides searchable job listings, weighted match scores, saved jobs, and authenticated access to user features.

**Live application:** https://job-matching-engine-five.vercel.app  
**GitHub repository:** https://github.com/tahmirrobinson25/job-matching-engine

## Application Screenshots

### Job Search and Match Scores
![Job search results with match scores](screenshots/job-search.png)

### Search Filters
![Job search filters](screenshots/search-filters.png)

### Job Details
![Job details](screenshots/job-details.png)

### Saved Jobs
![Saved jobs](screenshots/saved-jobs.png)

## Features

- Search job listings by title and location.
- Filter listings by employment type and minimum salary.
- Rank results using a weighted matching score based on title, location, employment type, and salary.
- View individual job details.
- Register, log in, and access protected routes using JWT authentication.
- Hash passwords with bcrypt.
- Save jobs to a personal list and remove saved jobs.
- Restrict job creation, editing, and deletion to administrators through database-backed role authorization.
- Paginate job search results.

## Technology Stack

| Area | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL, Prisma ORM |
| Authentication | JWT, bcrypt |
| Development and deployment | Docker, Render, Neon, Vercel |
| API testing | Postman |

## How Matching Works

The backend calculates a weighted score for each job based on the search criteria:

| Matching criterion | Weight |
| --- | ---: |
| Job title | 5 |
| Location | 3 |
| Employment type | 2 |
| Salary | 4 |

The resulting score is used to order job results by relevance. Search filters and matching scores work together: filters narrow the result set, while the scoring logic ranks the returned jobs.

## Project Structure

```text
job-matching-engine/
├── backend/
│   ├── logic/
│   ├── middleware/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.mjs
│   ├── routes/
│   ├── src/
│   ├── test/
│   ├── Dockerfile
│   ├── index.ts
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   └── package.json
├── screenshots/
├── scripts/
├── render.yaml
└── README.md
```

## Run Locally

### Prerequisites

- Node.js 22 or later
- npm
- A PostgreSQL database (a local instance or hosted database such as Neon)

### 1. Clone the repository

```bash
git clone https://github.com/tahmirrobinson25/job-matching-engine.git
cd job-matching-engine
```

### 2. Install dependencies

```bash
npm install
npm --prefix backend install
npm --prefix frontend install
```

### 3. Configure the backend environment

Create a local environment file from the example:

```bash
cd backend
```

Copy `.env.example` to `.env`, then set the values for your database and JWT secret:

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Long, random secret used to sign JWTs |
| `PORT` | Backend port (defaults to `3000`) |
| `CORS_ORIGIN` | Frontend origin allowed by the API (local Vite default: `http://localhost:5173`) |
| `DATABASE_CONNECT_RETRIES` | Number of database connection retries |
| `DATABASE_RETRY_DELAY_MS` | Delay between database connection retries, in milliseconds |

Do not commit your actual `.env` file or production secrets.

### 4. Apply database migrations

From the `backend` directory:

```bash
npm run migrate:deploy
```

To load the sample data, run:

```bash
npm run db:seed
```

### 5. Configure the frontend API URL

The frontend uses `http://localhost:3000` by default. If your backend runs at a different address, create `frontend/.env.local` and set:

```env
VITE_API_URL=http://localhost:3000
```

### 6. Start the application

From the repository root, run:

```bash
npm run dev
```

This starts the backend and frontend development servers. Open the Vite URL shown in the terminal (normally http://localhost:5173).

You can also start each server separately:

```bash
npm run dev:backend
npm run dev:frontend
```

## Available Scripts

### Root

| Command | Description |
| --- | --- |
| `npm run dev` | Start the backend and frontend together |
| `npm run dev:backend` | Start the backend development server |
| `npm run dev:frontend` | Start the frontend development server |

### Backend

Run these commands from `backend/`:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the backend in development mode |
| `npm run build` | Generate the Prisma client and compile TypeScript |
| `npm run migrate:deploy` | Apply pending Prisma migrations |
| `npm run db:seed` | Build and seed the database |
| `npm test` | Build the backend and run the database test |

### Frontend

Run these commands from `frontend/`:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build the production frontend |
| `npm run lint` | Run ESLint |
| `npm run preview` | Preview the production build locally |

## Deployment

- **Frontend:** deployed on Vercel.
- **Backend:** deployed on Render.
- **Database:** hosted on Neon (PostgreSQL).

The repository includes a `render.yaml` configuration for the backend service. Production environment variables are configured in the hosting providers rather than committed to the repository.

## Health Check

The backend exposes a `/ping` endpoint for service health checks. The Render service configuration uses this endpoint as its health check path.
