[<div align="center">

<img src="https://res.cloudinary.com/dp6urj3gj/image/upload/v1797623937/icon_dzwvd7.png" alt="DReader logo" width="120" height="120" />

# DReader

**A beautiful, offline-first document reader for your phone.**
Read PDF, EPUB, Word, Markdown and text files like real books, with realistic page-turn animation.

![Expo](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Platforms](https://img.shields.io/badge/Platforms-Android%20%C2%B7%20iOS%20%C2%B7%20Web-4c1)
![License](https://img.shields.io/badge/License-MIT-blue)

</div>

---

## Overview

DReader turns every document on your phone into a book. Import a file, or let the app find
the ones already on your device, and read it with page-flip animation, paper textures, reading
themes and adjustable type. Your library, reading position, highlights and settings are stored
on the device, so no account and no internet connection are needed.

## Features

### Reading

- **Realistic page turns.** Book-style page-flip animation with a curl, a fold and a spine highlight.
- **Two reading modes.** Flip through pages, or scroll continuously.
- **Reading themes.** White, Sepia and Black page colors, plus several app color themes in light and dark.
- **Adjustable text size** for reflowable formats.
- **Saved progress.** Every book reopens at the page where you stopped, even after changing the font size.
- **Go to page**, and zoom on PDF pages.
- **Text selection and highlights.** Select text, highlight it in several colors, copy it, or look it up.

### Library

- **Import** files with the system picker, or open a file from another app ("Open with DReader").
- **Auto cover art.** Covers are taken from EPUB and PDF files. A generated cover is used for other formats.
- **All files browser.** Android only. Finds every supported file on the phone, with search, a total count, rename, share and one-tap add.
- **Continue reading** shelf and reading stats on the home screen.
- **Rename, share and remove** books from the library.

### Backup

- Export the library, reading positions, highlights and settings to a single `.dreader` file, and merge it back on another device.

## Supported formats

| Format        | Extensions         | How it is read                                                                   |
| ------------- | ------------------ | -------------------------------------------------------------------------------- |
| PDF           | `.pdf`             | Rendered with pdf.js, pages recolored to match the reading theme                 |
| EPUB          | `.epub`            | Chapters, styled text and images (EPUB 2 and 3; DRM-protected books are refused) |
| Word          | `.docx`            | Headings, bold, italic, lists, tables and images                                 |
| Word (legacy) | `.doc`             | Text only (Word 97 to 2003)                                                      |
| Markdown      | `.md`, `.markdown` | Headings, emphasis, lists, code, quotes and tables                               |
| Plain text    | `.txt`             | Reflowable text                                                                  |

## Tech stack

- [Expo](https://expo.dev) SDK 58 with [Expo Router](https://docs.expo.dev/router/introduction) (file-based routing)
- React Native 0.88 and React 19, written in TypeScript
- [Reanimated](https://docs.swmansion.com/react-native-reanimated/) and [Gesture Handler](https://docs.swmansion.com/react-native-gesture-handler/) for the page-flip and gestures
- [pdf.js](https://mozilla.github.io/pdf.js/) for PDF, [fflate](https://github.com/101arrowz/fflate) and [htmlparser2](https://github.com/fb55/htmlparser2) for EPUB and DOCX
- A local Expo native module (Kotlin) for the Android "All files access" feature

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org) 20 or newer and [pnpm](https://pnpm.io)
- For Android builds: Android Studio with an SDK, or a phone with USB debugging
- For iOS builds: macOS with Xcode

### Install and run

```bash
git clone https://github.com/mazharul90007/d_reader.git
cd d_reader
pnpm install
npx expo start
```

Press `a` for Android, `i` for iOS or `w` for web. Expo Go is enough for most features.

### Build on a device

The "All files" browser and opening files from other apps use native code, so they need a development build:

```bash
npx expo run:android --device   # debug build, installed on a connected phone
npx expo run:ios --device
```

### Build a release APK

```bash
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
# android/app/build/outputs/apk/release/app-release.apk
```

Or use the cloud with [EAS Build](https://docs.expo.dev/build/introduction/) (`npx eas-cli build -p android`).

### Scripts

| Command            | What it does                  |
| ------------------ | ----------------------------- |
| `npx expo start`   | Start the dev server          |
| `npx expo lint`    | Run ESLint                    |
| `npx tsc --noEmit` | Type-check                    |
| `npx expo-doctor`  | Check dependencies and config |

## Project structure

```
src/
├── app/                 Routes only (Expo Router)
├── features/
│   ├── home/            Continue reading, stats, bookshelf
│   ├── library/         Document list
│   ├── files/           Device file browser (Android)
│   ├── settings/        Themes, reading options, backup
│   └── reader/
│       ├── core/        Format detection, adapter contract, registry
│       ├── formats/     One adapter per format: pdf, epub, docx, doc, markdown, text
│       ├── paginated/   Line breaking and pagination for reflowable text
│       ├── page-flip/   Format-independent page-turn animation
│       └── selection/   Text selection and highlights
├── services/            Documents, covers, backup, annotations, device files
├── components/          Shared UI
├── constants/           Theme and color tokens
├── hooks/               Shared hooks
└── types/               Shared types
modules/file-access/     Local native module (Android)
```

Details and the rules the code follows are in [ARCHITECTURE.md](ARCHITECTURE.md).

### Adding a new format

1. Add it to `DocumentFormat` in `src/types/document.ts`.
2. Create `src/features/reader/formats/<format>/`. A reflowable format only parses its file into a `Book` and renders `PaginatedReader`.
3. Register it in `core/registry.ts` and add its extensions to `core/detect-format.ts`.

## Privacy

DReader works fully offline. Files, covers, reading positions, highlights and backups stay on
your device. The app has no accounts, analytics or servers.

## Roadmap

- [x] Library, saved progress and reading themes
- [x] Page-flip animation and scroll mode
- [x] PDF, EPUB, DOCX, DOC, Markdown and text readers
- [x] Highlights and backup
- [ ] Bookmarks
- [ ] Full-text search inside a book
- [ ] Word (.doc) formatting and images

## Contributing

Issues and pull requests are welcome. Please run `npx expo lint` and `npx tsc --noEmit` before opening a pull request.

## License

Released under the [MIT License](LICENSE).
](https://res.cloudinary.com/dp6urj3gj/image/upload/v1797623937/icon_dzwvd7.png)
