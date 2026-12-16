# DReader architecture

Feature-based structure on top of Expo Router.

```
src/
├── app/                    Routes only. Each file re-exports a screen from features/
│   ├── _layout.tsx         Root stack + providers
│   ├── (tabs)/             Home, Library, Settings
│   └── reader/[id].tsx     Full-screen reader
├── features/
│   ├── home/               Home screen: continue reading, stats, bookshelf
│   ├── library/            Document list
│   ├── reader/
│   │   ├── core/           Adapter contract, format registry, format detection
│   │   ├── formats/        One adapter per format: pdf, epub, docx, text
│   │   ├── paginated/      Shared reader for reflowable text: line breaking, pagination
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
- `page-flip/` and `paginated/` must not import from `formats/`.
- A reflowable format (text, EPUB) only parses its file into a `Book` and renders `PaginatedReader`.

## Roadmap

1. ~~Import files from the device and persist the library~~ (web keeps the library in memory only)
2. ~~Text reader + page-flip animation~~
3. ~~EPUB reader~~
4. ~~PDF reader~~ (pdf.js in a DOM component, runs in Expo Go)
5. Word (.docx) reader
6. ~~Saved progress~~, reading settings (~~font size~~), ~~color themes~~, bookmarks

## Colors

All colors are defined in `src/constants/colors.ts`. Theme-dependent colors are read with `useTheme()`; fixed colors are imported from that file. Do not write color literals in components.
