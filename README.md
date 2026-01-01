# Cloudflare Workers + React Starter

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=${repositoryUrl})  
[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/dougget/kindly-news-kindle)

A production-ready full-stack starter template featuring Cloudflare Workers for the backend with Durable Objects for stateful storage, and a modern React frontend built with shadcn/ui, Tailwind CSS, and TypeScript.

This template includes a complete setup for rapid development and deployment on Cloudflare's edge network, with demo API endpoints for counters and data management.

## Features

- **Cloudflare Workers Backend**: Serverless API using Hono with CORS, logging, and error handling
- **Durable Objects**: Built-in stateful storage for counters, lists, and persistent data (SQLite-backed)
- **React 18 Frontend**: SPA with React Router, TanStack Query, and full TypeScript support
- **shadcn/ui Components**: Fully customizable, accessible UI library with dark mode
- **Tailwind CSS**: Utility-first styling with custom animations and themes
- **Type-Safe Throughout**: End-to-end TypeScript with shared types between frontend and backend
- **Development Workflow**: Hot reload for frontend (Vite), live preview for Workers
- **Production-Ready**: Optimized builds, error reporting, health checks, and observability
- **Demo Endpoints**: `/api/counter`, `/api/demo` for testing Durable Objects

## Tech Stack

- **Backend**: Cloudflare Workers, Hono, Durable Objects (SQLite)
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, Lucide icons
- **Data/State**: TanStack Query, Zustand, Immer, React Hook Form, Zod
- **UI/UX**: Framer Motion, Sonner toasts, Sidebar layout, Theme toggle
- **Dev Tools**: Bun, ESLint, TypeScript, Wrangler
- **Other**: Recharts, Date-fns, UUID, Vaul drawers

## Quick Start

### Prerequisites

- [Bun](https://bun.sh/) (recommended package manager)
- [Cloudflare Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/)
- Node.js (optional, Bun handles everything)

### Installation

1. Clone or download the repository
2. Install dependencies:

```bash
bun install
```

3. Generate Worker types (if needed):

```bash
bun run cf-typegen
```

### Development

- Start the development server (frontend + Worker preview):

```bash
bun dev
```

- Frontend runs on `http://localhost:3000`
- API endpoints available at `http://localhost:3000/api/*`
- Edit `src/pages/HomePage.tsx` for your app UI
- Add custom routes in `worker/userRoutes.ts` (do **not** edit `worker/index.ts`)

Test demo endpoints:

```bash
# Counter
curl http://localhost:3000/api/counter
curl -X POST http://localhost:3000/api/counter/increment

# Demo items (Durable Object storage)
curl http://localhost:3000/api/demo
```

### Build for Production

```bash
bun run build
```

## Usage

### Backend API

All API routes are under `/api/*` with automatic CORS. Extend in `worker/userRoutes.ts`:

- `GET /api/health` - Health check
- `GET/POST /api/counter` - Durable Object counter
- `GET/POST/PUT/DELETE /api/demo` - CRUD for demo items stored in Durable Object

Shared types in `shared/types.ts` ensure type safety across frontend/backend.

### Frontend Customization

- Replace `src/pages/HomePage.tsx` with your app
- Use shadcn/ui components from `src/components/ui/*`
- Layout wrappers: `AppLayout.tsx` (includes sidebar), `ThemeToggle`
- Error handling: Built-in `ErrorBoundary` and client error reporting to `/api/client-errors`
- Theme: Automatic dark/light mode with `useTheme` hook

### Example: Fetch Demo Data

```tsx
import { useQuery } from '@tanstack/react-query';
import type { DemoItem, ApiResponse } from '@shared/types';

const { data } = useQuery<ApiResponse<DemoItem[]>>({
  queryKey: ['demo'],
  queryFn: async () => {
    const res = await fetch('/api/demo');
    return res.json();
  },
});
```

## Deployment

1. **Login to Cloudflare**:

```bash
wrangler login
```

2. **Deploy** (builds frontend assets and deploys Worker):

```bash
bun run deploy
```

3. **Custom Domain** (optional):

```bash
wrangler deploy --var ASSETS_SUBDOMAIN:myapp
wrangler pages domain add myapp.example.com
```

The app will be live at `https://your-project.your-subdomain.workers.dev`. Frontend assets are automatically served as a SPA.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/dougget/kindly-news-kindle)

**Pro Tip**: Use Cloudflare's Dashboard for metrics, logs, and Durable Object inspections under Workers > Your Project > Durable Objects.

## Scripts

| Script | Description |
|--------|-------------|
| `bun dev` | Start dev server (frontend + Worker) |
| `bun build` | Build for production |
| `bun lint` | Run ESLint |
| `bun preview` | Preview production build |
| `bun deploy` | Build + deploy to Cloudflare |
| `bun cf-typegen` | Generate Worker types |

## Folder Structure

```
├── src/              # React frontend
├── worker/           # Cloudflare Worker backend
├── shared/           # Shared types + mocks
├── public/           # Static assets (if needed)
└── ...               # Config files
```

## Contributing

1. Fork the repo
2. Create a feature branch (`bun dev`)
3. Commit changes (`git commit -m "feat: ...")`
4. Push and open PR

## License

MIT License - see [LICENSE](LICENSE) for details.

---

⭐ **Star this repo if it helps you get started faster!** 🚀