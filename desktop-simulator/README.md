# Mochy Desktop Simulator

A Windows-inspired, 16:10 tablet desktop experience built as a separate browser application alongside the Android Mochy Music project.

## Run locally

```bash
cd desktop-simulator
npm install
npm run dev
```

Open the local URL printed by Vite. For a production build:

```bash
npm run build
npm run preview
```

## Included in this first implementation

- Desktop shell with wallpaper presets, app shortcuts and taskbar
- Start menu with app search
- Window opening, focusing, minimizing and closing
- Quick settings and notifications
- Mochy Music browser UI with local audio import and playback controls
- File Explorer-style local media view
- Gallery with local image import
- Personalization settings persisted in browser local storage
- Calculator and About screen
- Responsive touch-friendly layout

## Browser limitations

This is a browser simulator, not a Windows operating system and not the native Kotlin Android application running in a browser. Imported media is handled locally by the browser. The initial audio demo sources are illustrative; importing local audio is the reliable way to test playback. The simulator does not upload imported files.

## Credits

Mochy Music is open-source software by realidkroo. This browser simulator is a separate companion experience built in the Mochy-Music repository. Original project: https://github.com/realidkroo/mochy-music
