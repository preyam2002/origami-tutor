# Origami Tutor

A web application where users upload crease patterns and receive folding instructions with 3D simulation.

## Features

- **Upload Crease Patterns**: Drag & drop or click to upload .fold files
- **3D Visualization**: View crease patterns in 3D with colored crease lines
  - Red = Mountain folds
  - Blue = Valley folds
  - Dark = Boundary edges
- **Validation**: Automatic validation using Kawasaki and Maekawa theorems
- **Step-by-Step Instructions**: UI ready for folding sequence (backend required)
- **Example Patterns**: Pre-loaded examples to explore

## Tech Stack

### Frontend
- React 18 + TypeScript
- Three.js + React Three Fiber for 3D
- Tailwind CSS for styling
- Zustand for state management
- Vite for bundling

### Backend (Optional for MVP)
- Spring Boot 3.x (Java 17)
- REST API for validation
- Ready for Creasy/ORIPA integration

## Getting Started

### Frontend Only

```bash
cd origami-tutor
npm install
npm run dev
```

Visit http://localhost:5173

### With Backend

Start the backend first:
```bash
cd origami-backend
mvn package
java -jar target/origami-backend-1.0.0.jar
```

Then start the frontend:
```bash
cd origami-tutor
npm run dev
```

## Testing

```bash
npm run build          # Build for production
npx playwright test   # Run E2E tests
npx eslint src/       # Lint code
```

## Project Structure

```
origami-tutor/
├── src/
│   ├── components/     # React components
│   │   ├── FileUploader.tsx
│   │   ├── OrigamiViewer.tsx
│   │   └── InstructionPanel.tsx
│   ├── lib/           # Utilities
│   │   └── foldParser.ts
│   ├── stores/        # Zustand state
│   │   └── appStore.ts
│   ├── types/         # TypeScript types
│   │   └── index.ts
│   ├── api/           # API client
│   │   └── client.ts
│   └── App.tsx
├── public/examples/    # Test crease patterns
└── tests/             # Playwright tests

origami-backend/
└── src/main/java/
    └── com/origamitutor/
        ├── controller/
        ├── service/
        └── dto/
```

## Architecture

See `/origami_research_package/docs/ARCHITECTURE_V2.1.md` for detailed architecture.

## What's Implemented

- ✅ File upload (FOLD format)
- ✅ FOLD parsing
- ✅ Basic validation (Kawasaki/Maekawa)
- ✅ 3D visualization with crease colors
- ✅ Example patterns
- ✅ REST API backend (validation only)
- ⏳ Step-by-step instruction generation (needs Creasy integration)

## Next Steps

1. Integrate Creasy algorithm for folding sequence generation
2. Add ORIPA for fold computation
3. Implement step-by-step animation
4. Add user authentication
5. Add pattern library
