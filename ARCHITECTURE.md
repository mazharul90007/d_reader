# DReader architecture

Feature-based structure on top of Expo Router.

```
src/
├── app/                    Routes only. Each file re-exports a screen from features/
│   ├── _layout.tsx         Root stack + providers
│   ├── (tabs)/             Library, Settings
│   └── reader/[id].tsx     Full-screen reader
├── features/
│   ├── library/            Document list (screens, components, hooks)
│   ├── reader/
│   │   ├── core/           Adapter contract, format registry, format detection
│   │   ├── formats/        One adapter per format: pdf, epub, docx, text
│   │   └── page-flip/      Format-independent page-turn animation
│   └── settings/
├── services/               Data access (documents repository)
├── components/             Shared UI and navigation
├── constants/              Theme tokens, reading themes
├── hooks/                  Shared hooks
└── types/                  Shared domain types
```

## Rules

- `app/` contains no logic. Screens live in `features/<name>/screens/`.
- A feature owns its components and hooks. Move code to `components/` or `hooks/` only when a second feature needs it.
- Screens and hooks read documents through `services/`, never from storage directly.
- A new file format = add it to `DocumentFormat`, create `features/reader/formats/<format>/`, register it in `core/registry.ts`, add its extensions to `core/detect-format.ts`.
- `page-flip/` must not import from `formats/`. Format readers pass pages into it.

## Roadmap

1. Import files from the device and persist the library
2. Text reader + page-flip animation (simplest format to prove the animation)
3. EPUB reader
4. PDF reader (likely needs a development build)
5. Word (.docx) reader
6. Reading settings, bookmarks, saved progress
