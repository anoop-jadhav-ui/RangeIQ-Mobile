# RangeIQ Mobile ⚡🚗

> Intelligent EV Range Prediction App for iOS & Android

RangeIQ is a mobile application that helps Electric Vehicle owners accurately estimate their vehicle's range based on real-world conditions. Unlike manufacturer estimates, RangeIQ considers **13+ factors** including weather, elevation, driving style, and vehicle settings.

## ✨ Features

- **🎯 Accurate Range Prediction** - Real-world range estimates considering multiple environmental and vehicle factors
- **🗺️ Route Planning** - Integration with Google Maps for route distance and elevation data
- **🌡️ Weather Impact** - Real-time weather data affecting range calculations (temperature, wind, rain)
- **⚙️ Vehicle Settings** - Personalized configurations (regen level, HVAC, tire pressure, drive mode)
- **📍 Saved Locations** - Store frequently visited destinations for quick access
- **📊 Visual Range Ring** - Intuitive circular indicator showing estimated range

## 🛠️ Tech Stack

| Technology       | Purpose                         |
| ---------------- | ------------------------------- |
| **Expo SDK 54**  | Cross-platform mobile framework |
| **React Native** | UI framework                    |
| **TypeScript**   | Type-safe JavaScript            |
| **Expo Router**  | File-based navigation           |
| **Zustand**      | Lightweight state management    |
| **AsyncStorage** | Persistent local storage        |

## 📁 Project Structure

```
RangeIQ-mobile/
├── app/                    # Expo Router pages (tabs navigation)
├── src/
│   ├── components/         # Reusable UI components
│   ├── services/           # Business logic & API integrations
│   ├── store/              # Zustand state management
│   ├── theme/              # Design tokens
│   └── types/              # TypeScript interfaces
├── assets/                 # Images, fonts, etc.
└── .env                    # Environment variables (not committed)
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Expo Go app (for testing on physical device)
- Google Maps API key

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/your-username/RangeIQ-mobile.git
   cd RangeIQ-mobile
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up environment variables**

   ```bash
   cp .env.example .env
   ```

   Edit `.env` and add your Google Maps API key:

   ```
   EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_api_key_here
   ```

4. **Start the development server**

   ```bash
   npm start
   ```

5. **Run on device/emulator**
   - Scan the QR code with Expo Go (Android) or Camera app (iOS)
   - Press `a` for Android emulator
   - Press `i` for iOS simulator

## 📱 Scripts

| Command           | Description                   |
| ----------------- | ----------------------------- |
| `npm start`       | Start Expo development server |
| `npm run android` | Run on Android                |
| `npm run ios`     | Run on iOS                    |
| `npm run web`     | Run on web browser            |
| `npm run lint`    | Run ESLint                    |

## 🔑 API Keys Required

- **Google Maps API** - Enable the following APIs in Google Cloud Console:
  - Places API
  - Directions API
  - Geocoding API

## 📖 Documentation

For detailed documentation, see [DOCUMENTATION.md](./DOCUMENTATION.md).

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is private and proprietary.

---

Built with ❤️ using [Expo](https://expo.dev)
