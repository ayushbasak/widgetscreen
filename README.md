# widgetscreen

A lightweight ambient dashboard built for secondary monitors and desk displays. Runs real-time hardware telemetry, native system media playback, financial charts, weather, and productivity widgets on a responsive 12-column grid.

---

## Features

### System Media & Soundscapes
- **Linux MPRIS2 Integration**: Automatically detects and controls background media playing in Brave, Chrome, Spotify, VLC, and other desktop players via DBus.
- **Playback Controls**: Play/pause, track navigation, artwork thumbnails, and live progress scrubber.
- **Hardware Volume**: Direct volume adjustment for active media and master audio sink via PipeWire (`wpctl`) and ALSA (`amixer`).
- **Procedural Audio**: Built-in Web Audio ambient sound generators (Rainfall, Ocean Tides, Fireplace, Lo-Fi, and White Noise) with a real-time frequency visualizer.

### HTOP Hardware Telemetry
- **Kernel-Level Metrics**: Sub-millisecond reads directly from the Linux `/proc` virtual filesystem (`/proc/stat`, `/proc/meminfo`, `/proc/loadavg`, `/proc/uptime`).
- **Per-Core CPU Loads**: Real-time per-core load calculation using kernel tick deltas across all CPU cores.
- **Memory Gauges**: Accurate RAM allocation (`MemTotal - MemAvailable`), swap memory usage, active task counts, and load averages.

### Financial Markets & Watchlist
- **Google Finance Integration**: Native interactive SVG area charts and lightweight mini-cards with hover scrubbers.
- **Timeframe Selector**: Global switching across `1D`, `1M`, `1Y`, `YTD`, `5Y`, and `MAX`.
- **Global Asset Tickers**: Configurable 6-slot watchlist supporting `<EXCHANGE>:<SYMBOL>` format (e.g. `NSE:KOTAKBANK`, `BSE:SENSEX`, `NASDAQ:NVDA`, `BINANCE:BTCUSDT`).
- **Market Hours Detection**: Checks exchange schedules (NSE/BSE, US markets, 24/7 crypto) to pause polling during market closures.

### Productivity & Utilities
- **Multi-City Weather**: Live weather and 7-day forecast powered by Open-Meteo, with instant city search and secondary city tracking.
- **World Clock**: Digital time display with custom secondary timezone chips and UTC offset indicators.
- **Month Calendar & Agenda**: Interactive calendar view with quick task checklists saved to local storage.
- **Desk Scratchpad**: Debounced auto-saving scratchpad with instant input latency.

### Dashboard Architecture
- **Interactive Grid**: 12-column layout with mouse drag-and-drop reordering and horizontal resize snapping.
- **Light & Dark Themes**: High-contrast dark mode (default) and clean light mode.
- **Layout Portability**: Export and import dashboard configurations as JSON files.
- **Performance Optimized**: Component memoization, visibility-aware polling, and idle sleep modes to maintain near-zero CPU footprint.

---

## Architecture

```
widgetscreen/
├── scripts/
│   └── mpris_media.py         # Python DBus bridge for MPRIS2 & PipeWire volume
├── src/
│   ├── components/
│   │   ├── widgets/           # Modular dashboard widgets
│   │   │   ├── CalendarWidget.tsx
│   │   │   ├── ClockWidget.tsx
│   │   │   ├── MediaPlayerWidget.tsx
│   │   │   ├── QuickNotesWidget.tsx
│   │   │   ├── StockChartWidget.tsx
│   │   │   ├── StockOverviewWidget.tsx
│   │   │   ├── SystemStatsWidget.tsx
│   │   │   └── WeatherWidget.tsx
│   │   ├── Navbar.tsx
│   │   ├── WidgetContainer.tsx
│   │   ├── WidgetDrawer.tsx
│   │   └── WidgetSettingsModal.tsx
│   ├── hooks/                 # Drag-and-drop & storage hooks
│   ├── services/              # API services (telemetry, media, weather, finance)
│   └── types/                 # TypeScript interfaces
├── vite.config.ts             # Dev server with /proc telemetry & MPRIS endpoints
└── tailwind.config.js
```

---

## Getting Started

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **Linux Environment**: Ubuntu/Debian/Arch/Fedora (for MPRIS2 DBus and `/proc` telemetry)
- **Python 3**: with `python3-dbus` (`sudo apt install python3-dbus`)
- **Audio Subsystem**: PipeWire (`wpctl`) or ALSA (`amixer`)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/widgetscreen.git
   cd widgetscreen
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

### Development

Start the local development server:

```bash
npm run dev
```

The application will be accessible at `http://localhost:3000`.

### Production Build

Compile and bundle for production:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

---

## Keyboard Shortcuts & Interaction

| Key / Action | Function |
| :--- | :--- |
| **E** | Toggle Edit Mode (enables drag-and-drop and resize handles) |
| **Drag Card Header** | Reposition widget across the 12-column grid |
| **Drag Bottom-Right Handle** | Resize widget width (2 to 12 columns) |
| **Gear Icon** | Open widget configuration modal |

---

## Security & Privacy

- **Loopback Enforcement**: Local API endpoints (`/api/media`, `/api/system/stats`) restrict CORS headers strictly to `localhost` and `127.0.0.1`.
- **Path Whitelisting**: Local artwork file resolution is sandboxed to safe cache and temporary directories (`/tmp`, `/var/tmp`, `~/.cache`).
- **Client-Side Storage**: All user settings, widget configurations, and scratchpad notes remain in your browser's `localStorage`.

---

## License

MIT License. See `LICENSE` for details.
