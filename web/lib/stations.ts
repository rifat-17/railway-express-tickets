export type Station = {
  code: string
  city: string
  name: string
}

/**
 * Placeholder station data for the landing-page search panel.
 * Replace with the stations endpoint when the trips API is connected.
 */
export const stations: readonly Station[] = [
  { code: "DHK", city: "Dhaka", name: "Kamalapur" },
  { code: "CTG", city: "Chattogram", name: "Chattogram" },
  { code: "SYL", city: "Sylhet", name: "Sylhet" },
  { code: "CXB", city: "Cox's Bazar", name: "Cox's Bazar" },
  { code: "RJH", city: "Rajshahi", name: "Rajshahi" },
  { code: "KHL", city: "Khulna", name: "Khulna" },
  { code: "JSR", city: "Jashore", name: "Jashore" },
  { code: "DIN", city: "Dinajpur", name: "Dinajpur" },
]

export const popularRoutes: readonly { from: string; to: string }[] = [
  { from: "DHK", to: "CTG" },
  { from: "DHK", to: "SYL" },
  { from: "CTG", to: "CXB" },
  { from: "RJH", to: "DHK" },
]

export function getStation(code: string): Station | undefined {
  return stations.find((station) => station.code === code)
}

export function getStationLabel(station: Station): string {
  return station.city
}
