# Call Center Desktop App

Electron desktop application wrapper for the Call Center web app.

## Features

- **No accidental refresh** - Calls persist, no browser refresh issues
- **Close protection** - Warning dialog if you try to close during a call
- **System tray** - App runs in background with status indicator
- **Global hotkeys**:
  - `Ctrl/Cmd + Shift + A` - Answer incoming call
  - `Ctrl/Cmd + Shift + H` - Hang up
  - `Ctrl/Cmd + Shift + M` - Toggle mute
- **Native notifications** - Desktop notifications for incoming calls

## Development

```bash
# Install dependencies
npm install

# Run in development mode (starts React dev server + Electron)
npm run dev
```

## Building

```bash
# Build for macOS
npm run build:mac

# Build for Windows
npm run build:win

# Build for both platforms
npm run build
```

Built files will be in the `dist/` folder.

## Distribution

For internal distribution:
1. Build for your target platform(s)
2. Share the installer files:
   - macOS: `dist/Call Center-x.x.x.dmg`
   - Windows: `dist/Call Center Setup x.x.x.exe`

### First-time installation notes

**macOS**: If you see "unidentified developer" warning:
- Go to System Preferences → Security & Privacy → General
- Click "Open Anyway"

**Windows**: If you see "Windows protected your PC":
- Click "More info"
- Click "Run anyway"
