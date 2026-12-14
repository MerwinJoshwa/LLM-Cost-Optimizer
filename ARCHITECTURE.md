# Architecture

## Application Stack
- Next.js
- React
- TypeScript
- Tailwind CSS
- Zod
- Vitest

## Application Structure

src/
  app/
  components/
  data/
  lib/
  types/

## Main Components

### Workload Management
Users can create, edit and delete AI workloads.

### Pricing Catalogue
Contains model pricing data usesd by the cost engine.

### Pricing Lookup
Finds pricing based on provider and model.

### Cost Engine
Calculates input cost, output cost and total monthly cost.

### Validation
Validates workload data before it enters application state.

### Persistence
Uses browser localStorage for the current MVP.

## Cost Formula

Input Cost =
Monthly Input Tokens / 1,000,000 * Input Price Per Million

Output Cost =
Monthly Output Tokens / 1,000,000 * Output Price Per Million

Monthly Cost = Input Cost + Output Cost

## Important
Current development pricing fixtures are illustrative.
They must be replaced with verified provider pricing before
the application presents real-world estimates.