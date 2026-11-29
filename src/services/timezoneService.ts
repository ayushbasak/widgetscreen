export interface TimezoneOption {
  value: string
  label: string
  city: string
  region: string
}

export const POPULAR_TIMEZONES: TimezoneOption[] = [
  { value: 'local', label: 'Local Device Time', city: 'Local', region: 'Device' },
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)', city: 'UTC', region: 'Global' },
  { value: 'America/New_York', label: 'New York (EST/EDT)', city: 'New York', region: 'US East' },
  { value: 'America/Los_Angeles', label: 'San Francisco / LA (PST/PDT)', city: 'San Francisco', region: 'US West' },
  { value: 'America/Chicago', label: 'Chicago (CST/CDT)', city: 'Chicago', region: 'US Central' },
  { value: 'Europe/London', label: 'London (GMT/BST)', city: 'London', region: 'UK' },
  { value: 'Europe/Paris', label: 'Paris (CET/CEST)', city: 'Paris', region: 'Europe' },
  { value: 'Europe/Berlin', label: 'Frankfurt / Berlin (CET)', city: 'Frankfurt', region: 'Europe' },
  { value: 'Asia/Dubai', label: 'Dubai (GST)', city: 'Dubai', region: 'Middle East' },
  { value: 'Asia/Kolkata', label: 'India / Mumbai (IST)', city: 'Mumbai', region: 'Asia' },
  { value: 'Asia/Singapore', label: 'Singapore (SGT)', city: 'Singapore', region: 'Asia' },
  { value: 'Asia/Hong_Kong', label: 'Hong Kong (HKT)', city: 'Hong Kong', region: 'Asia' },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)', city: 'Tokyo', region: 'Japan' },
  { value: 'Australia/Sydney', label: 'Sydney (AEST/AEDT)', city: 'Sydney', region: 'Australia' },
]

export function getTimezoneParts(date: Date, timezone?: string) {
  const isLocal = !timezone || timezone === 'local'

  if (isLocal) {
    const hours24 = date.getHours()
    const hours12 = hours24 % 12 || 12
    const minutes = date.getMinutes()
    const seconds = date.getSeconds()
    const isPM = hours24 >= 12

    // Local offset
    const offsetMin = -date.getTimezoneOffset()
    const offsetH = Math.floor(Math.abs(offsetMin) / 60)
    const offsetM = Math.abs(offsetMin) % 60
    const offsetSign = offsetMin >= 0 ? '+' : '-'
    const offsetStr = `UTC${offsetSign}${offsetH}${offsetM > 0 ? `:${String(offsetM).padStart(2, '0')}` : ''}`

    const dateStr = date.toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })

    return {
      hours24: String(hours24).padStart(2, '0'),
      hours12: String(hours12).padStart(2, '0'),
      minutes: String(minutes).padStart(2, '0'),
      seconds: String(seconds).padStart(2, '0'),
      isPM,
      dateStr,
      offsetStr,
      timezoneName: 'Local',
    }
  }

  // Format using Intl.DateTimeFormat for target timezone
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour12: false,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      weekday: 'long',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZoneName: 'short',
    })

    const parts = formatter.formatToParts(date)
    const partMap: Record<string, string> = {}
    parts.forEach((p) => {
      partMap[p.type] = p.value
    })

    const hours24Num = parseInt(partMap.hour || '0', 10)
    const hours12Num = hours24Num % 12 || 12
    const isPM = hours24Num >= 12

    // Calculate UTC offset for timezone
    const nowUtc = new Date(date.toISOString())
    const targetDate = new Date(date.toLocaleString('en-US', { timeZone: timezone }))
    const diffMin = Math.round((targetDate.getTime() - nowUtc.getTime()) / 60000)
    const offsetH = Math.floor(Math.abs(diffMin) / 60)
    const offsetM = Math.abs(diffMin) % 60
    const offsetSign = diffMin >= 0 ? '+' : '-'
    const offsetStr = timezone === 'UTC' ? 'UTC' : `UTC${offsetSign}${offsetH}${offsetM > 0 ? `:${String(offsetM).padStart(2, '0')}` : ''}`

    const dateStr = `${partMap.weekday}, ${partMap.month} ${partMap.day}, ${partMap.year}`

    const foundPreset = POPULAR_TIMEZONES.find((p) => p.value === timezone)
    const timezoneName = foundPreset ? foundPreset.city : (partMap.timeZoneName || timezone.split('/').pop() || timezone)

    return {
      hours24: String(hours24Num).padStart(2, '0'),
      hours12: String(hours12Num).padStart(2, '0'),
      minutes: partMap.minute || '00',
      seconds: partMap.second || '00',
      isPM,
      dateStr,
      offsetStr,
      timezoneName,
    }
  } catch (err) {
    console.warn(`Error resolving timezone ${timezone}:`, err)
    return getTimezoneParts(date, 'local')
  }
}
