# Engineering Decisions — Trip Splitter

## ADR-001: TypeScript ~5.7 + Vite 6 + Vitest 3 + ESLint 9
- **Problem**: The default Vite template installed TypeScript 7 (`~7.0.2`) and `oxlint`, whereas the assignment requires `typescript-eslint` (which supports TypeScript `<6.1.0`) and Vitest.
- **Selected approach**: Pin TypeScript `~5.7.0`, Vite `^6.0.0`, Vitest `^3.1.0`, and ESLint `^9.18.0` with `typescript-eslint`.
- **Why**: Ensures full compatibility across `tsc -b`, `eslint`, and `vitest` with zero peer-dependency conflicts.
- **Alternative**: Using `--legacy-peer-deps` with TS 7.
- **Trade-off**: Slightly older Vite major (6 vs 8), which is completely stable and avoids experimental peer mismatches.

## ADR-002: CSS Modules for Styling
- **Problem**: Style components cleanly without introducing external UI libraries (MUI, Chakra, etc.) or CSS-in-JS runtime overhead.
- **Selected approach**: CSS Modules (`*.module.css`) combined with CSS custom properties in `src/index.css`.
- **Why**: Zero runtime cost, built into Vite, prevents class-name collisions, and keeps styles close to components.
- **Alternative**: Single global stylesheet or inline styles.
- **Trade-off**: Slightly more files (`Component.module.css`), which is easy to navigate.
