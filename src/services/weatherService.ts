export interface WeatherData {
  current: {
    temp: number
    apparentTemp: number
    humidity: number
    windSpeed: number
    precipitation: number
    isDay: boolean
    weatherCode: number
    conditionText: string
  }
  daily: {
    dates: string[]
    maxTemps: number[]
    minTemps: number[]
    weatherCodes: number[]
    precipitationProb: number[]
  }
}

export function getWeatherCondition(code: number): { text: string; icon: 'sun' | 'cloud-sun' | 'cloud' | 'cloud-rain' | 'cloud-snow' | 'cloud-lightning' | 'cloud-fog' } {
  switch (code) {
    case 0:
      return { text: 'Clear Sky', icon: 'sun' }
    case 1:
      return { text: 'Mainly Clear', icon: 'cloud-sun' }
    case 2:
      return { text: 'Partly Cloudy', icon: 'cloud-sun' }
    case 3:
      return { text: 'Overcast', icon: 'cloud' }
    case 45:
    case 48:
      return { text: 'Foggy', icon: 'cloud-fog' }
    case 51:
    case 53:
    case 55:
      return { text: 'Drizzle', icon: 'cloud-rain' }
    case 61:
    case 63:
    case 65:
      return { text: 'Rain', icon: 'cloud-rain' }
    case 71:
    case 73:
    case 75:
      return { text: 'Snow', icon: 'cloud-snow' }
    case 80:
    case 81:
    case 82:
      return { text: 'Showers', icon: 'cloud-rain' }
    case 95:
    case 96:
    case 99:
      return { text: 'Thunderstorm', icon: 'cloud-lightning' }
    default:
      return { text: 'Clear', icon: 'sun' }
  }
}

export async function fetchWeatherData(lat: number, lon: number): Promise<WeatherData> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto`

  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Weather fetch failed: ${response.statusText}`)
  }

  const data = await response.json()
  const condition = getWeatherCondition(data.current.weather_code)

  return {
    current: {
      temp: Math.round(data.current.temperature_2m),
      apparentTemp: Math.round(data.current.apparent_temperature),
      humidity: Math.round(data.current.relative_humidity_2m),
      windSpeed: Math.round(data.current.wind_speed_10m),
      precipitation: data.current.precipitation,
      isDay: Boolean(data.current.is_day),
      weatherCode: data.current.weather_code,
      conditionText: condition.text,
    },
    daily: {
      dates: data.daily.time,
      maxTemps: data.daily.temperature_2m_max.map((t: number) => Math.round(t)),
      minTemps: data.daily.temperature_2m_min.map((t: number) => Math.round(t)),
      weatherCodes: data.daily.weather_code,
      precipitationProb: data.daily.precipitation_probability_max,
    },
  }
}

export interface GeocodingResult {
  id: number
  name: string
  country?: string
  country_code?: string
  admin1?: string
  latitude: number
  longitude: number
}

export const POPULAR_CITIES: GeocodingResult[] = [
  { id: 1, name: 'Pune', country: 'India', admin1: 'Maharashtra', latitude: 18.5204, longitude: 73.8567 },
  { id: 2, name: 'Mumbai', country: 'India', admin1: 'Maharashtra', latitude: 19.076, longitude: 72.8777 },
  { id: 3, name: 'Bengaluru', country: 'India', admin1: 'Karnataka', latitude: 12.9716, longitude: 77.5946 },
  { id: 4, name: 'Delhi', country: 'India', admin1: 'Delhi', latitude: 28.6139, longitude: 77.209 },
  { id: 5, name: 'New York', country: 'United States', admin1: 'New York', latitude: 40.7128, longitude: -74.006 },
  { id: 6, name: 'London', country: 'United Kingdom', admin1: 'England', latitude: 51.5074, longitude: -0.1278 },
  { id: 7, name: 'Tokyo', country: 'Japan', admin1: 'Tokyo', latitude: 35.6762, longitude: 139.6503 },
  { id: 8, name: 'San Francisco', country: 'United States', admin1: 'California', latitude: 37.7749, longitude: -122.4194 },
  { id: 9, name: 'Dubai', country: 'United Arab Emirates', latitude: 25.2048, longitude: 55.2708 },
  { id: 10, name: 'Singapore', country: 'Singapore', latitude: 1.3521, longitude: 103.8198 },
]

export async function searchCities(query: string): Promise<GeocodingResult[]> {
  if (!query || query.trim().length < 2) return []
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim())}&count=6&language=en&format=json`
  try {
    const res = await fetch(url)
    if (!res.ok) return []
    const json = await res.json()
    return json.results || []
  } catch (err) {
    console.warn('Geocoding search failed', err)
    return []
  }
}

export interface CityWeatherBrief {
  name: string
  temp: number
  weatherCode: number
  conditionText: string
  icon: 'sun' | 'cloud-sun' | 'cloud' | 'cloud-rain' | 'cloud-snow' | 'cloud-lightning' | 'cloud-fog'
}

export async function fetchCityWeatherBrief(name: string, lat: number, lon: number): Promise<CityWeatherBrief> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=auto`
  const res = await fetch(url)
  if (!res.ok) throw new Error('Brief weather failed')
  const data = await res.json()
  const code = data.current.weather_code
  const condition = getWeatherCondition(code)
  return {
    name,
    temp: Math.round(data.current.temperature_2m),
    weatherCode: code,
    conditionText: condition.text,
    icon: condition.icon,
  }
}
