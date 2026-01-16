// Weather API service using Open-Meteo (free, no API key required)

export interface WeatherData {
  temperature: number;
  humidity: number;
  windSpeed: number;
  windDirection: number;
  precipitation: number;
  condition: string;
  icon: string;
}

// WMO Weather interpretation codes
const WEATHER_CODES: Record<number, { condition: string; icon: string }> = {
  0: { condition: "Clear sky", icon: "sunny" },
  1: { condition: "Mainly clear", icon: "sunny" },
  2: { condition: "Partly cloudy", icon: "partly-sunny" },
  3: { condition: "Overcast", icon: "cloudy" },
  45: { condition: "Foggy", icon: "cloudy" },
  48: { condition: "Depositing rime fog", icon: "cloudy" },
  51: { condition: "Light drizzle", icon: "rainy" },
  53: { condition: "Moderate drizzle", icon: "rainy" },
  55: { condition: "Dense drizzle", icon: "rainy" },
  61: { condition: "Slight rain", icon: "rainy" },
  63: { condition: "Moderate rain", icon: "rainy" },
  65: { condition: "Heavy rain", icon: "rainy" },
  71: { condition: "Slight snow", icon: "snow" },
  73: { condition: "Moderate snow", icon: "snow" },
  75: { condition: "Heavy snow", icon: "snow" },
  80: { condition: "Slight rain showers", icon: "rainy" },
  81: { condition: "Moderate rain showers", icon: "rainy" },
  82: { condition: "Violent rain showers", icon: "thunderstorm" },
  95: { condition: "Thunderstorm", icon: "thunderstorm" },
  96: { condition: "Thunderstorm with hail", icon: "thunderstorm" },
  99: { condition: "Thunderstorm with heavy hail", icon: "thunderstorm" },
};

/**
 * Get current weather for a location
 */
export async function getCurrentWeather(lat: number, lng: number): Promise<WeatherData | null> {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m&timezone=auto`;

    const response = await fetch(url);
    const data = await response.json();

    if (!data.current) {
      return null;
    }

    const weatherCode = data.current.weather_code || 0;
    const weatherInfo = WEATHER_CODES[weatherCode] || { condition: "Unknown", icon: "cloudy" };

    return {
      temperature: Math.round(data.current.temperature_2m),
      humidity: Math.round(data.current.relative_humidity_2m),
      windSpeed: Math.round(data.current.wind_speed_10m),
      windDirection: Math.round(data.current.wind_direction_10m),
      precipitation: data.current.precipitation || 0,
      condition: weatherInfo.condition,
      icon: weatherInfo.icon,
    };
  } catch (error) {
    console.error("Error fetching weather:", error);
    return null;
  }
}

/**
 * Calculate weather impact on EV range (percentage increase in consumption)
 */
export function calculateWeatherImpact(weather: WeatherData): number {
  let impact = 0;

  // Temperature impact (optimal around 20-25°C)
  if (weather.temperature < 0) {
    impact += 30; // Very cold - significant battery impact
  } else if (weather.temperature < 10) {
    impact += 15; // Cold
  } else if (weather.temperature > 35) {
    impact += 20; // Very hot - AC usage
  } else if (weather.temperature > 30) {
    impact += 10; // Hot
  }

  // Wind impact
  if (weather.windSpeed > 40) {
    impact += 15; // Strong headwind potential
  } else if (weather.windSpeed > 25) {
    impact += 8;
  } else if (weather.windSpeed > 15) {
    impact += 3;
  }

  // Rain impact (increased rolling resistance, reduced efficiency)
  if (weather.precipitation > 5) {
    impact += 10;
  } else if (weather.precipitation > 0) {
    impact += 5;
  }

  return Math.round(impact);
}

/**
 * Get condition description
 */
export function getConditionDescription(condition: string): string {
  return condition;
}

/**
 * Get Ionicons name for weather condition
 */
export function getWeatherIcon(icon: string): string {
  const iconMap: Record<string, string> = {
    sunny: "sunny",
    "partly-sunny": "partly-sunny",
    cloudy: "cloudy",
    rainy: "rainy",
    snow: "snow",
    thunderstorm: "thunderstorm",
  };
  return iconMap[icon] || "cloudy";
}
