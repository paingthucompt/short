# Local Development Setup

This guide explains how to set up PaingThu Links for local development.

## Prerequisites

- **Node.js 18+** or **Bun** (recommended)
- **Git**
- **Supabase account** (free tier works)

## Quick Setup

```bash
# 1. Clone the repository
git clone https://github.com/YOUR_USERNAME/paingthu-links.git
cd paingthu-links

# 2. Make scripts executable
chmod +x scripts/*.sh

# 3. Run setup
./scripts/setup.sh

# 4. Start dev server
./scripts/dev.sh
```

## Manual Setup

### 1. Install Dependencies

```bash
# Using npm
npm install

# Using Bun (faster)
bun install
```

### 2. Configure Environment

```bash
# Copy example env file
cp .env.example .env

# Edit with your values
nano .env  # or use your preferred editor
```

Required variables:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIs...
VITE_SUPABASE_PROJECT_ID=your-project-id
```

### 3. Set Up Supabase

See [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) for detailed instructions on:
- Creating a Supabase project
- Running database migrations
- Configuring Edge Functions
- Setting up secrets

### 4. Start Development Server

```bash
npm run dev
# or
bun run dev
```

The app will be available at `http://localhost:5173`

## Development Workflow

### Hot Reload
The development server automatically reloads when you save changes.

### Linting
```bash
npm run lint
```

### Type Checking
```bash
npm run typecheck
```

### Building
```bash
npm run build
```

### Testing
```bash
npm run test
```

## Project Structure

```
paingthu-links/
├── src/
│   ├── components/      # React components
│   │   ├── ui/          # shadcn/ui components
│   │   ├── admin/       # Admin-specific components
│   │   └── analytics/   # Analytics components
│   ├── hooks/           # Custom React hooks
│   ├── pages/           # Page components
│   ├── lib/             # Utility functions
│   └── integrations/    # Supabase client
├── supabase/
│   ├── functions/       # Edge Functions
│   └── config.toml      # Supabase config
├── public/              # Static assets
├── docs/                # Documentation
└── scripts/             # Utility scripts
```

## Common Tasks

### Creating a New Component

```bash
# Components go in src/components/
touch src/components/MyComponent.tsx
```

### Adding a New Page

1. Create the page in `src/pages/`
2. Add route in `src/App.tsx`
3. Add to navigation if needed

### Working with the Database

- View schema: Check `src/integrations/supabase/types.ts`
- Add migrations: Create in `supabase/migrations/`
- Test queries: Use Supabase Dashboard SQL Editor

### Testing Edge Functions Locally

```bash
# Supabase CLI required
supabase functions serve
```

## Troubleshooting

### "Module not found" errors
```bash
rm -rf node_modules
npm install
```

### Supabase connection issues
1. Verify `.env` values are correct
2. Check Supabase project is not paused
3. Ensure network allows Supabase connections

### TypeScript errors
```bash
npm run typecheck
```

See [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) for more solutions.
