/**
 * Calm, neutral custom Google Maps JS style JSON applied when
 * VITE_MAP_PROVIDER=google is enabled. Hides commercial clutter
 * (poi.business, restaurants, shops, poi.park labels) while keeping
 * roads, junctions, street names, and places of worship clear.
 */
export const GOOGLE_CALM_MAP_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#F3F1EA' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#4B5550' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#F7F6F2' }, { weight: 3 }] },
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.attraction', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.sports_complex', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#E6ECE4' }] },
  { featureType: 'poi.place_of_worship', stylers: [{ visibility: 'on' }] },
  {
    featureType: 'poi.place_of_worship',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#1B4332' }],
  },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#E1DED4' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#EFEAD9' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#D3E1E3' }] },
];
