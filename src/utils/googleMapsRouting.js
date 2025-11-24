/**
 * Google Maps Directions API integration for traffic-aware routing
 * Provides real-time traffic data, road closure handling, and accurate travel times
 */

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

/**
 * Get route geometry and duration from Google Maps Directions API
 * Includes traffic-aware routing and handles road closures
 */
export const getGoogleMapsRoute = async (waypoints) => {
  if (!GOOGLE_MAPS_API_KEY) {
    console.warn('Google Maps API key not configured. Using OSRM fallback.');
    return null;
  }

  if (waypoints.length < 2) return null;

  try {
    // Google Maps expects waypoints in lat,lng format, separated by |
    const waypointsParam = waypoints
      .slice(1, -1) // Exclude first and last (they're origin/destination)
      .map(wp => `${wp[0]},${wp[1]}`)
      .join('|');

    const origin = `${waypoints[0][0]},${waypoints[0][1]}`;
    const destination = `${waypoints[waypoints.length - 1][0]},${waypoints[waypoints.length - 1][1]}`;

    // Build URL with traffic-aware routing
    let url = `https://maps.googleapis.com/maps/api/directions/json?` +
      `origin=${origin}` +
      `&destination=${destination}` +
      `&waypoints=${waypointsParam}` +
      `&key=${GOOGLE_MAPS_API_KEY}` +
      `&departure_time=now` + // Enables traffic-aware routing
      `&traffic_model=best_guess` + // Use best guess for traffic
      `&avoid=tolls` + // Optional: avoid tolls
      `&optimize_waypoints=true`; // Let Google optimize waypoint order

    const response = await fetch(url);
    const data = await response.json();

    if (data.status === 'OK' && data.routes && data.routes.length > 0) {
      const route = data.routes[0];
      
      // Extract polyline and decode it
      const polyline = route.overview_polyline.points;
      const decodedPath = decodePolyline(polyline);

      return {
        geometry: decodedPath,
        distance: route.legs.reduce((sum, leg) => sum + leg.distance.value, 0), // meters
        duration: route.legs.reduce((sum, leg) => sum + (leg.duration_in_traffic?.value || leg.duration.value), 0), // seconds with traffic
        durationWithoutTraffic: route.legs.reduce((sum, leg) => sum + leg.duration.value, 0), // seconds
      };
    }

    return null;
  } catch (error) {
    console.error('Google Maps Directions API error:', error);
    return null;
  }
};

/**
 * Get distance matrix with traffic-aware travel times from Google Maps
 * This is better than Haversine for accurate routing
 */
export const getGoogleMapsDistanceMatrix = async (locations) => {
  if (!GOOGLE_MAPS_API_KEY || locations.length === 0) return null;

  try {
    // Google Maps Distance Matrix API
    const origins = locations.map(loc => `${loc.lat},${loc.lng}`).join('|');
    const destinations = origins; // Same locations

    const url = `https://maps.googleapis.com/maps/api/distancematrix/json?` +
      `origins=${origins}` +
      `&destinations=${destinations}` +
      `&departure_time=now` +
      `&traffic_model=best_guess` +
      `&units=metric` +
      `&key=${GOOGLE_MAPS_API_KEY}`;

    const response = await fetch(url);
    const data = await response.json();

    // Check for API errors
    if (data.status === 'REQUEST_DENIED') {
      console.error('Google Maps API Error: Request denied. Check API key and restrictions:', data.error_message);
      throw new Error(`API Request Denied: ${data.error_message || 'Check API key configuration'}`);
    }
    
    if (data.status === 'OVER_QUERY_LIMIT') {
      console.error('Google Maps API Error: Over query limit');
      throw new Error('API quota exceeded. Please check your usage limits.');
    }
    
    if (data.status === 'INVALID_REQUEST') {
      console.error('Google Maps API Error: Invalid request', data.error_message);
      throw new Error(`Invalid request: ${data.error_message || 'Check parameters'}`);
    }

    if (data.status === 'OK' && data.rows) {
      // Convert to distance matrix format [distance in km]
      const matrix = data.rows.map((row, i) =>
        row.elements.map((element, j) => {
          if (i === j) return 0;
          if (element.status !== 'OK') {
            // Fallback to Haversine if Google Maps fails for this pair
            console.warn(`Google Maps failed for ${i}->${j}, using Haversine fallback`);
            return calculateHaversineDistance(
              locations[i].lat,
              locations[i].lng,
              locations[j].lat,
              locations[j].lng
            );
          }
          // Return distance in km
          return Math.round(element.distance.value / 1000);
        })
      );
      return matrix;
    }

    throw new Error(`API returned status: ${data.status}`);
  } catch (error) {
    // Check if it's a CORS error
    if (error.message.includes('CORS') || error.message.includes('Failed to fetch')) {
      console.error('Google Maps Distance Matrix API CORS error. Consider using backend endpoint.');
      throw new Error('CORS Error: Distance Matrix API must be called from backend. Use backend endpoint instead.');
    }
    console.error('Google Maps Distance Matrix API error:', error);
    throw error;
  }
};

/**
 * Decode Google Maps polyline string to coordinates
 */
function decodePolyline(encoded) {
  const coordinates = [];
  let index = 0;
  const len = encoded.length;
  let lat = 0;
  let lng = 0;

  while (index < len) {
    let b;
    let shift = 0;
    let result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlat = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlng = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    coordinates.push([lat / 1e5, lng / 1e5]);
  }

  return coordinates;
}

/**
 * Fallback Haversine distance calculation
 */
function calculateHaversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return Math.round(R * c);
}

