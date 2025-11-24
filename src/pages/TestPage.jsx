import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Truck, MapPin, Clock, Package, Plus, Trash2, Play, Map as MapIcon, CheckCircle, AlertCircle } from 'lucide-react';
import { useSolveVRPMutation, useGetGoogleMapsDistanceMatrixMutation } from '../services/mapsOR';
import { getGoogleMapsRoute } from '../utils/googleMapsRouting';

export default function VRPConfigUI() {
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const [map, setMap] = useState(null);
  const [locations, setLocations] = useState([
    { id: 0, name: 'Garage (Depot)', type: 'depot', lat: 18.6298, lng: 73.7997 },
    { id: 1, name: 'Airport A', type: 'airport', lat: 18.5822, lng: 73.9197 },
    { id: 2, name: 'Hotel A', type: 'hotel', lat: 18.5204, lng: 73.8567 },
    { id: 3, name: 'Hotel B', type: 'hotel', lat: 18.5642, lng: 73.7769 },
    { id: 4, name: 'Airport B', type: 'airport', lat: 18.5822, lng: 73.9197 }
  ]);

  const [distanceMatrix, setDistanceMatrix] = useState([
    [0, 10, 25, 40, 10],
    [10, 0, 20, 30, 0],
    [15, 20, 0, 10, 20],
    [40, 30, 10, 0, 30],
    [10, 0, 20, 30, 0]
  ]);

  // Time windows in minutes from start of day (0 = midnight)
  // Format: { start: minutes, end: minutes } 
  // Example: { start: 480, end: 540 } = 8:00 AM to 9:00 AM
  const [timeWindows, setTimeWindows] = useState([
    { start: 0, end: 1440 },        // Depot: all day (24 hours = 1440 minutes)
    { start: 480, end: 600 },       // Location 1: 8:00 AM - 10:00 AM
    { start: 600, end: 720 },       // Location 2: 10:00 AM - 12:00 PM
    { start: 720, end: 960 },       // Location 3: 12:00 PM - 4:00 PM
    { start: 480, end: 720 }        // Location 4: 8:00 AM - 12:00 PM
  ]);

  const [demands, setDemands] = useState([0, 10, -10, -10, 10]);
  const [numVehicles, setNumVehicles] = useState(3);
  const [vehicleCapacity, setVehicleCapacity] = useState(10);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const [solution, setSolution] = useState(null);
  const [error, setError] = useState(null);
  const [routeLines, setRouteLines] = useState([]);
  const [isLoadingRoutes, setIsLoadingRoutes] = useState(false);
  const [useGoogleMaps, setUseGoogleMaps] = useState(false); // Toggle for Google Maps vs OSRM

  // RTK Query hooks
  const [solveVRP, { isLoading: isSolving }] = useSolveVRPMutation();
  const [getGoogleMapsDistanceMatrix] = useGetGoogleMapsDistanceMatrixMutation();

  // Calculate distance between two coordinates using Haversine formula
  const calculateDistance = (lat1, lng1, lat2, lng2) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return Math.round(R * c);
  };

  // Recalculate distance matrix based on coordinates
  const recalculateDistances = useCallback((locs) => {
    const newMatrix = locs.map((from, i) => 
      locs.map((to, j) => 
        i === j ? 0 : calculateDistance(from.lat, from.lng, to.lat, to.lng)
      )
    );
    setDistanceMatrix(newMatrix);
  }, []);

  // Load Leaflet dynamically
  useEffect(() => {
    const loadLeaflet = () => {
      return new Promise((resolve) => {
        if (window.L) {
          resolve(window.L);
          return;
        }

        // Load CSS if not already loaded
        if (!document.querySelector('link[href*="leaflet"]')) {
          const link = document.createElement('link');
          link.rel = 'stylesheet';
          link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
          link.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
          link.crossOrigin = '';
          document.head.appendChild(link);
        }

        // Load JS if not already loaded
        if (!document.querySelector('script[src*="leaflet"]')) {
          const script = document.createElement('script');
          script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
          script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
          script.crossOrigin = '';
          script.onload = () => resolve(window.L);
          document.head.appendChild(script);
        } else {
          // Wait for existing script to load
          const checkInterval = setInterval(() => {
            if (window.L) {
              clearInterval(checkInterval);
              resolve(window.L);
            }
          }, 100);
        }
      });
    };

    loadLeaflet().then(() => {
      setLeafletLoaded(true);
    });
  }, []);

  // Initialize Leaflet map
  useEffect(() => {
    if (!mapRef.current || map || !leafletLoaded || !window.L) return;

    const L = window.L;
    const newMap = L.map(mapRef.current).setView([18.5822, 73.8567], 11);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(newMap);

    // Add click handler for adding locations
    newMap.on('click', (e) => {
      setSelectedLocation((prevSelected) => {
        if (prevSelected === null) {
          // Add new location
          setLocations((prevLocations) => {
            const newId = prevLocations.length;
            const newLoc = {
              id: newId,
              name: `Location ${newId}`,
              type: 'hotel',
              lat: e.latlng.lat,
              lng: e.latlng.lng
            };
            
            const newLocs = [...prevLocations, newLoc];
            setTimeWindows((prev) => [...prev, { start: 480, end: 1200 }]); // Default: 8 AM - 8 PM
            setDemands((prev) => [...prev, 0]);
            recalculateDistances(newLocs);
            return newLocs;
          });
        }
        return prevSelected;
      });
    });

    setMap(newMap);

    return () => {
      newMap.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leafletLoaded]);

  // Update markers when locations change
  useEffect(() => {
    if (!map || !window.L) return;

    const L = window.L;
    
    // Clear existing markers and route lines
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];
    routeLines.forEach(line => line.remove());
    setRouteLines([]);

    // Add new markers
    locations.forEach((loc, index) => {
      const color = loc.type === 'depot' ? 'red' : 
                    loc.type === 'airport' ? 'blue' : 
                    loc.type === 'hotel' ? 'green' : 'gray';
      
      const icon = L.divIcon({
        className: 'custom-marker',
        html: `<div style="background-color: ${color}; width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">${index}</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15]
      });

      const marker = L.marker([loc.lat, loc.lng], { 
        icon: icon,
        draggable: true 
      }).addTo(map);

      marker.bindPopup(`<b>${loc.name}</b><br>Lat: ${loc.lat.toFixed(4)}<br>Lng: ${loc.lng.toFixed(4)}`);

      // Handle drag end
      marker.on('dragend', (e) => {
        const newLat = e.target.getLatLng().lat;
        const newLng = e.target.getLatLng().lng;
        const newLocs = [...locations];
        newLocs[index] = { ...newLocs[index], lat: newLat, lng: newLng };
        setLocations(newLocs);
        recalculateDistances(newLocs);
      });

      // Handle click to select
      marker.on('click', () => {
        setSelectedLocation(index);
      });

      markersRef.current.push(marker);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locations, map, recalculateDistances]);

  // Store route order for markers
  const routeOrderRef = useRef({});

  const addLocation = () => {
    // Get map center for new location
    const center = map ? map.getCenter() : { lat: 18.5822, lng: 73.8567 };
    const newId = locations.length;
    const newLoc = {
      id: newId,
      name: `Location ${newId}`,
      type: 'hotel',
      lat: center.lat,
      lng: center.lng
    };
    
    const newLocs = [...locations, newLoc];
    setLocations(newLocs);
    setTimeWindows([...timeWindows, { start: 0, end: 100 }]);
    setDemands([...demands, 0]);
    recalculateDistances(newLocs);
  };

  const removeLocation = (index) => {
    if (index === 0) {
      alert('Cannot remove depot!');
      return;
    }
    
    const newLocs = locations.filter((_, i) => i !== index);
    setLocations(newLocs);
    setTimeWindows(timeWindows.filter((_, i) => i !== index));
    setDemands(demands.filter((_, i) => i !== index));
    recalculateDistances(newLocs);
    
    if (selectedLocation === index) {
      setSelectedLocation(null);
    }
  };

  const updateTimeWindow = (index, field, value) => {
    const newWindows = [...timeWindows];
    const newValue = parseInt(value) || 0;
    
    // Ensure values are within valid range (0-1440 minutes = 24 hours)
    const clampedValue = Math.max(0, Math.min(1440, newValue));
    
    newWindows[index][field] = clampedValue;
    
    // Validate that start <= end
    if (field === 'start' && clampedValue > newWindows[index].end) {
      // Auto-adjust end if start becomes greater
      newWindows[index].end = Math.min(1440, clampedValue + 60); // Add 1 hour buffer
    } else if (field === 'end' && clampedValue < newWindows[index].start) {
      // Auto-adjust start if end becomes less
      newWindows[index].start = Math.max(0, clampedValue - 60); // Subtract 1 hour buffer
    }
    
    setTimeWindows(newWindows);
    setError(null); // Clear any previous errors when user adjusts
  };

  // Helper functions for time conversion
  const timeToMinutes = (timeString) => {
    if (!timeString) return 0;
    const [hours, minutes] = timeString.split(':').map(Number);
    return (hours * 60) + minutes;
  };

  const minutesToTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  };

  const formatMinutes = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours > 12 ? hours - 12 : (hours === 0 ? 12 : hours);
    return `${displayHours}:${mins.toString().padStart(2, '0')} ${period}`;
  };

  const updateDemand = (index, value) => {
    const newDemands = [...demands];
    newDemands[index] = parseInt(value) || 0;
    setDemands(newDemands);
  };

  const updateLocationName = (index, name) => {
    const newLocations = [...locations];
    newLocations[index].name = name;
    setLocations(newLocations);
  };

  const updateLocationType = (index, type) => {
    const newLocations = [...locations];
    newLocations[index].type = type;
    setLocations(newLocations);
  };

  const focusLocation = (index) => {
    if (map && locations[index]) {
      map.setView([locations[index].lat, locations[index].lng], 13);
      setSelectedLocation(index);
    }
  };

  // Validate time windows before solving
  const validateTimeWindows = () => {
    const errors = [];
    const warnings = [];

    timeWindows.forEach((tw, index) => {
      if (index === 0) return; // Skip depot

      // Check if start > end
      if (tw.start > tw.end) {
        errors.push(`Location ${index} (${locations[index]?.name}): Start time is after end time`);
      }

      // Check if time window is too narrow (less than 30 minutes)
      const windowDuration = tw.end - tw.start;
      if (windowDuration < 30) {
        warnings.push(`Location ${index} (${locations[index]?.name}): Time window is very narrow (${windowDuration} min). May be too restrictive.`);
      }

      // Check if time window is before previous locations (might cause conflicts)
      const location = locations[index];
      if (location) {
        // Check if this location's window is much earlier than others
        const otherWindows = timeWindows.filter((_, i) => i !== index && i !== 0);
        const earliestOther = Math.min(...otherWindows.map(tw => tw.start));
        if (tw.start < earliestOther - 120) {
          warnings.push(`Location ${index} (${location.name}): Time window starts much earlier than others. Ensure travel time is sufficient.`);
        }
      }
    });

    // Check total capacity vs demand
    const totalCapacity = numVehicles * vehicleCapacity;
    const totalDemand = demands.reduce((sum, d) => sum + Math.abs(d), 0);
    if (totalCapacity < totalDemand) {
      warnings.push(`Total capacity (${totalCapacity}) is less than total demand (${totalDemand}). Some routes may not be feasible.`);
    }

    return { errors, warnings };
  };

  const handleSolve = async () => {
    setError(null);
    setSolution(null);
    setRouteLines([]);
    setIsLoadingRoutes(true);

    try {
      // Validate time windows first
      const validation = validateTimeWindows();
      
      if (validation.errors.length > 0) {
        setIsLoadingRoutes(false);
        setError(
          `Invalid time windows:\n${validation.errors.join('\n')}\n\n` +
          `Please fix these errors before solving.`
        );
        return;
      }

      // Show warnings but allow solving
      if (validation.warnings.length > 0) {
        console.warn('Time window warnings:', validation.warnings);
        // Optionally show warnings in a non-blocking way
      }

      // If Google Maps is enabled, update distance matrix first
      let matrixToUse = distanceMatrix;
      if (useGoogleMaps) {
        try {
          const result = await getGoogleMapsDistanceMatrix(locations).unwrap();
          if (result.distance_matrix) {
            matrixToUse = result.distance_matrix;
            setDistanceMatrix(result.distance_matrix);
          } else {
            console.warn('Google Maps matrix not available, using current matrix');
          }
        } catch (err) {
          console.warn('Google Maps distance matrix failed, using current matrix:', err);
          // Continue with existing matrix
        }
      }

      const data = {
        distance_matrix: matrixToUse,
        time_windows: timeWindows.map(tw => [tw.start, tw.end]),
        demands: demands,
        vehicle_capacities: Array(numVehicles).fill(vehicleCapacity),
        num_vehicles: numVehicles,
        depot: 0,
        locations: locations.map(loc => ({
          name: loc.name,
          lat: loc.lat,
          lng: loc.lng,
          type: loc.type
        }))
      };

      const result = await solveVRP(data).unwrap();
      setSolution(result.solution);
      await visualizeRoutes(result.solution);
      setIsLoadingRoutes(false);
    } catch (err) {
      console.error('VRP Solve Error:', err);
      let errorMessage = err.data?.error || err.message || 'Failed to solve VRP problem';
      
      // Provide helpful guidance for common errors
      if (errorMessage.includes('No solution found') || errorMessage.includes('No solution')) {
        errorMessage = `No solution found. This usually means:\n\n` +
          `• Time windows are too restrictive\n` +
          `• Not enough vehicles for the number of locations\n` +
          `• Time windows don't allow enough travel time between locations\n` +
          `• Capacity constraints cannot be satisfied\n\n` +
          `Try:\n` +
          `• Widen time windows (give at least 2-3 hours per location)\n` +
          `• Add more vehicles\n` +
          `• Increase vehicle capacity\n` +
          `• Remove or adjust conflicting time windows`;
      }
      
      setError(errorMessage);
      setIsLoadingRoutes(false);
    }
  };

  // Get route geometry - supports both Google Maps (traffic-aware) and OSRM (free)
  const getRouteGeometry = async (waypoints) => {
    if (waypoints.length < 2) return null;

    // Try Google Maps first if enabled and API key available
    if (useGoogleMaps && import.meta.env.VITE_GOOGLE_MAPS_API_KEY) {
      const googleRoute = await getGoogleMapsRoute(waypoints);
      if (googleRoute) {
        return googleRoute.geometry; // Already in [lat, lng] format
      }
      console.warn('Google Maps routing failed, falling back to OSRM');
    }

    // Fallback to OSRM (OpenStreetMap Routing)
    try {
      // Format coordinates as [lng, lat] for OSRM
      const coords = waypoints.map(wp => `${wp[1]},${wp[0]}`).join(';');
      
      // Use OSRM demo server (for production, host your own)
      const response = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`
      );
      
      const data = await response.json();
      
      if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
        // Convert GeoJSON coordinates [lng, lat] to Leaflet [lat, lng]
        return data.routes[0].geometry.coordinates.map(coord => [coord[1], coord[0]]);
      }
    } catch (error) {
      console.warn('Failed to fetch route geometry from OSRM:', error);
    }
    
    // Final fallback to straight line if all routing fails
    return waypoints;
  };

  // Visualize routes on the map with actual road paths
  const visualizeRoutes = async (solutionData) => {
    if (!map || !window.L || !solutionData?.routes) return;

    const L = window.L;
    // Distinct colors for each route
    const routeColors = [
      '#FF0000', // Red - Route 1
      '#0066FF', // Blue - Route 2
      '#00AA00', // Green - Route 3
      '#FFAA00', // Orange - Route 4
      '#AA00FF', // Purple - Route 5
      '#00AAAA', // Cyan - Route 6
    ];
    
    // Clear existing route lines and order markers
    routeLines.forEach(line => line.remove());
    const newLines = [];
    routeOrderRef.current = {}; // Reset route order

    // Process routes sequentially to avoid overwhelming the API
    for (let routeIdx = 0; routeIdx < solutionData.routes.length; routeIdx++) {
      const route = solutionData.routes[routeIdx];
      
      if (route.stops && route.stops.length > 1) {
        // Filter out depot from waypoints for route drawing (we'll add it back)
        const validStops = route.stops.filter(stop => 
          locations[stop.location_index] && stop.location_index !== 0
        );
        
        if (validStops.length === 0) continue; // Skip empty routes
        
        const waypoints = validStops.map(stop => [
          locations[stop.location_index].lat, 
          locations[stop.location_index].lng
        ]);
        
        // Add depot at start and end for complete route
        const depot = [locations[0].lat, locations[0].lng];
        const fullWaypoints = [depot, ...waypoints, depot];
        
        if (fullWaypoints.length > 1) {
          const routeColor = routeColors[routeIdx % routeColors.length];
          const routeNumber = route.vehicle_id + 1;
          
          // Get actual route geometry
          const routeCoords = await getRouteGeometry(fullWaypoints);
          
          if (routeCoords && routeCoords.length > 1) {
            // Draw route line with distinct color
            const polyline = L.polyline(routeCoords, {
              color: routeColor,
              weight: 6,
              opacity: 0.9,
              smoothFactor: 1
            }).addTo(map);
            
            // Add route label at midpoint
            const midPoint = routeCoords[Math.floor(routeCoords.length / 2)];
            const routeLabel = L.marker(midPoint, {
              icon: L.divIcon({
                className: 'route-label',
                html: `<div style="background-color: ${routeColor}; color: white; padding: 4px 8px; border-radius: 4px; font-weight: bold; font-size: 12px; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">Route ${routeNumber}</div>`,
                iconSize: [60, 25],
                iconAnchor: [30, 12]
              })
            }).addTo(map);
            
            // Build detailed popup with stop order
            let popupContent = `<b style="color: ${routeColor};">Route ${routeNumber}</b><br>`;
            popupContent += `<b>Distance:</b> ${route.total_distance} km<br>`;
            popupContent += `<b>Stops:</b> ${validStops.length}<br><hr>`;
            popupContent += `<b>Visit Order:</b><ol style="margin: 5px 0; padding-left: 20px;">`;
            popupContent += `<li>Depot (Start)</li>`;
            validStops.forEach((stop) => {
              const loc = locations[stop.location_index];
              popupContent += `<li>${loc.name} ${stop.arrival_time !== undefined ? `(Arrival: ${formatMinutes(stop.arrival_time)})` : ''}</li>`;
            });
            popupContent += `<li>Depot (End)</li></ol>`;
            
            polyline.bindPopup(popupContent);
            newLines.push(polyline);
            newLines.push(routeLabel);
            
            // Store route order for each location
            validStops.forEach((stop, orderIdx) => {
              const locIdx = stop.location_index;
              if (!routeOrderRef.current[locIdx]) {
                routeOrderRef.current[locIdx] = [];
              }
              routeOrderRef.current[locIdx].push({
                route: routeNumber,
                order: orderIdx + 1,
                color: routeColor
              });
            });
          }
          
          // Add a small delay between requests
          if (routeIdx < solutionData.routes.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 100));
          }
        }
      }
    }

    // Update markers with route order information
    markersRef.current.forEach((marker, index) => {
      if (index === 0) return; // Skip depot
      
      const routeInfo = routeOrderRef.current[index];
      if (routeInfo && routeInfo.length > 0) {
        const info = routeInfo[0]; // Show first route if multiple
        const loc = locations[index];
        const color = loc.type === 'depot' ? 'red' : 
                      loc.type === 'airport' ? 'blue' : 
                      loc.type === 'hotel' ? 'green' : 'gray';
        
        // Update marker with order number
        const icon = L.divIcon({
          className: 'custom-marker',
          html: `
            <div style="position: relative;">
              <div style="background-color: ${color}; width: 35px; height: 35px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; border: 3px solid ${info.color}; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">
                ${index}
              </div>
              <div style="position: absolute; top: -8px; right: -8px; background-color: ${info.color}; color: white; width: 20px; height: 20px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: bold; border: 2px solid white; box-shadow: 0 1px 3px rgba(0,0,0,0.3);">
                ${info.order}
              </div>
            </div>
          `,
          iconSize: [35, 35],
          iconAnchor: [17, 17]
        });
        
        marker.setIcon(icon);
        
        // Update popup with route info
        let popupText = `<b>${loc.name}</b><br>`;
        popupText += `Location #${index}<br>`;
        if (routeInfo.length > 0) {
          popupText += `<hr><b>Route ${info.route}</b> - Stop #${info.order}`;
          if (routeInfo.length > 1) {
            popupText += `<br><small>Also in Route ${routeInfo[1].route}</small>`;
          }
        }
        marker.bindPopup(popupText);
      }
    });

    setRouteLines(newLines);

    // Fit map to show all routes
    if (newLines.length > 0) {
      const group = new L.FeatureGroup(newLines);
      map.fitBounds(group.getBounds().pad(0.1));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">

      <div className="max-w-8xl mx-auto">
        {/* Error Alert */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="text-red-600 flex-shrink-0 mt-0.5" size={24} />
              <div className="flex-1">
                <h3 className="font-semibold text-red-800 mb-2">Error</h3>
                <pre className="text-red-600 text-sm whitespace-pre-wrap font-sans">{error}</pre>
              </div>
              <button
                onClick={() => setError(null)}
                className="text-red-600 hover:text-red-800 flex-shrink-0 text-xl font-bold"
              >
                ×
              </button>
            </div>
          </div>
        )}

        {/* Success Alert */}
        {solution && !error && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4 flex items-center gap-3">
            <CheckCircle className="text-green-600" size={24} />
            <div className="flex-1">
              <h3 className="font-semibold text-green-800">Solution Found!</h3>
              <p className="text-green-600 text-sm">
                Total Distance: {solution.total_distance} km | 
                Routes: {solution.routes?.length || 0} | 
                Status: {solution.status}
              </p>
            </div>
            <button
              onClick={() => {
                setSolution(null);
                routeLines.forEach(line => line.remove());
                setRouteLines([]);
              }}
              className="text-green-600 hover:text-green-800"
            >
              Clear
            </button>
          </div>
        )}

        {/* Header */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                <Truck className="text-indigo-600" size={36} />
                Vehicle Routing Problem Configurator
              </h1>
              <p className="text-gray-600 mt-2">Click on map to add locations, drag to reposition</p>
            </div>
            <div className="flex flex-col items-end gap-3">
              {/* Google Maps Option */}
              <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <input
                    type="checkbox"
                    id="useGoogleMapsSolve"
                    checked={useGoogleMaps}
                    onChange={(e) => setUseGoogleMaps(e.target.checked)}
                    className="rounded"
                  />
                  <label htmlFor="useGoogleMapsSolve" className="text-sm font-semibold text-indigo-900 cursor-pointer">
                    Use Google Maps for Traffic-Aware Routing
                  </label>
                </div>
                <div className="text-xs text-indigo-700 ml-6 space-y-1">
                  <p>✓ Real-time traffic data</p>
                  <p>✓ Road closure avoidance</p>
                  <p>✓ Accurate travel times</p>
                  <p className="text-orange-600 mt-1">
                    ⚠️ Requires GOOGLE_MAPS_API_KEY in backend .env
                  </p>
                </div>
              </div>
              
              {/* Solve Button */}
              <button
                onClick={handleSolve}
                disabled={isSolving || isLoadingRoutes}
                className="w-80 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg flex items-center gap-2 transition-colors shadow-md"
              >
                <Play size={30} />
                {isSolving || isLoadingRoutes ? 'Solving...' : 'Solve Route'}
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Map Section */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-lg overflow-hidden">
              <div className="p-4 bg-indigo-600 text-white font-semibold flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapIcon size={20} />
                  Interactive Map
                </div>
                {isLoadingRoutes && (
                  <div className="text-sm flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Loading routes...
                  </div>
                )}
              </div>
              <div 
                ref={mapRef} 
                style={{ height: '600px', width: '100%' }}
                className="relative"
              />
              <div className="p-4 bg-gray-50 text-sm text-gray-600">
                <p><strong>Instructions:</strong></p>
                <ul className="list-disc list-inside space-y-1 mt-2">
                  <li>Click anywhere on the map to add a new location</li>
                  <li>Drag markers to reposition locations</li>
                  <li>Distances are auto-calculated based on coordinates</li>
                  <li>Click markers to select and edit in the sidebar</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Locations List */}
            <div className="bg-white rounded-lg shadow-lg p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                  <MapPin size={18} />
                  Locations
                </h3>
                <button
                  onClick={addLocation}
                  className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded text-sm flex items-center gap-1"
                >
                  <Plus size={16} />
                  Add
                </button>
              </div>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {locations.map((loc, index) => (
                  <div 
                    key={loc.id} 
                    className={`p-3 rounded-lg border-2 cursor-pointer transition-all ${
                      selectedLocation === index 
                        ? 'border-indigo-500 bg-indigo-50' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => focusLocation(index)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold ${
                            loc.type === 'depot' ? 'bg-red-500' :
                            loc.type === 'airport' ? 'bg-blue-500' :
                            loc.type === 'hotel' ? 'bg-green-500' : 'bg-gray-500'
                          }`}>
                            {index}
                          </div>
                          <input
                            type="text"
                            value={loc.name}
                            onChange={(e) => updateLocationName(index, e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                        <select
                          value={loc.type}
                          onChange={(e) => updateLocationType(index, e.target.value)}
                          onClick={(e) => e.stopPropagation()}
                          className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="depot">Depot</option>
                          <option value="airport">Airport</option>
                          <option value="hotel">Hotel</option>
                          <option value="other">Other</option>
                        </select>
                        <div className="text-xs text-gray-500 mt-1">
                          {loc.lat.toFixed(4)}, {loc.lng.toFixed(4)}
                        </div>
                      </div>
                      {index !== 0 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            removeLocation(index);
                          }}
                          className="text-red-500 hover:text-red-700 ml-2"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Config */}
            <div className="bg-white rounded-lg shadow-lg p-4">
              <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <Truck size={18} />
                Quick Config
              </h3>
              
              {selectedLocation !== null && (
                <div className="mb-4 p-3 bg-indigo-50 rounded-lg border border-indigo-200">
                  <div className="text-sm font-semibold text-indigo-900 mb-2">
                    Selected: {locations[selectedLocation]?.name}
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs text-gray-600 block mb-1">Time Window (24-hour format)</label>
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <label className="text-xs text-gray-500">Start Time</label>
                          <input
                            type="time"
                            value={minutesToTime(timeWindows[selectedLocation].start)}
                            onChange={(e) => updateTimeWindow(selectedLocation, 'start', timeToMinutes(e.target.value))}
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
                          />
                          <div className="text-xs text-gray-400 mt-0.5">
                            {formatMinutes(timeWindows[selectedLocation].start)}
                          </div>
                        </div>
                        <div className="flex-1">
                          <label className="text-xs text-gray-500">End Time</label>
                          <input
                            type="time"
                            value={minutesToTime(timeWindows[selectedLocation].end)}
                            onChange={(e) => updateTimeWindow(selectedLocation, 'end', timeToMinutes(e.target.value))}
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
                          />
                          <div className="text-xs text-gray-400 mt-0.5">
                            {formatMinutes(timeWindows[selectedLocation].end)}
                          </div>
                        </div>
                      </div>
                      <div className="text-xs text-gray-500 mt-1 space-y-1">
                        <p>Vehicle must arrive between these times</p>
                        <p className="text-orange-600 font-semibold">
                          💡 Tip: Allow at least 2-3 hours per location for travel time
                        </p>
                        {selectedLocation !== null && selectedLocation !== 0 && (
                          <div className="text-xs">
                            Window: {timeWindows[selectedLocation].end - timeWindows[selectedLocation].start} minutes
                            {timeWindows[selectedLocation].end - timeWindows[selectedLocation].start < 120 && (
                              <span className="text-orange-600 ml-1">⚠️ Very narrow!</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div>
                      <label className="text-xs text-gray-600 block mb-1">Demand</label>
                      <input
                        type="number"
                        value={demands[selectedLocation]}
                        onChange={(e) => updateDemand(selectedLocation, e.target.value)}
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
                      />
                      <div className="text-xs text-gray-500 mt-1">
                        {demands[selectedLocation] > 0 ? 'Pickup' : demands[selectedLocation] < 0 ? 'Dropoff' : 'No change'}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <label className="text-xs text-gray-600 block mb-1">Vehicles</label>
                  <input
                    type="number"
                    value={numVehicles}
                    onChange={(e) => setNumVehicles(parseInt(e.target.value) || 1)}
                    min="1"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                
                <div>
                  <label className="text-xs text-gray-600 block mb-1">Capacity/Vehicle</label>
                  <input
                    type="number"
                    value={vehicleCapacity}
                    onChange={(e) => setVehicleCapacity(parseInt(e.target.value) || 1)}
                    min="1"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>

              </div>
            </div>

            {/* Summary */}
            <div className="bg-white rounded-lg shadow-lg p-4">
              <h3 className="font-semibold text-gray-800 mb-3">Summary</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Locations:</span>
                  <span className="font-semibold">{locations.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Vehicles:</span>
                  <span className="font-semibold">{numVehicles}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Capacity:</span>
                  <span className="font-semibold">{numVehicles * vehicleCapacity}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Demand:</span>
                  <span className="font-semibold">{demands.reduce((a, b) => a + Math.abs(b), 0)}</span>
                </div>
                {solution && (
                  <>
                    <div className="border-t pt-2 mt-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Distance:</span>
                        <span className="font-semibold text-green-600">{solution.total_distance} km</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Active Routes:</span>
                        <span className="font-semibold">{solution.routes?.filter(r => r.stops?.length > 2).length || 0}</span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Solution Details */}
            {solution && solution.routes && (
              <div className="bg-white rounded-lg shadow-lg p-4">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <Package size={18} />
                  Route Details
                </h3>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {solution.routes.map((route, idx) => {
                    if (!route.stops || route.stops.length <= 2) return null;
                    return (
                      <div key={idx} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-semibold text-sm">Vehicle {route.vehicle_id + 1}</span>
                          <span className="text-xs text-gray-600">{route.total_distance} km</span>
                        </div>
                        <div className="text-xs text-gray-600 space-y-1">
                          {route.stops.map((stop, stopIdx) => (
                            <div key={stopIdx} className="flex items-center gap-2">
                              <div className={`w-4 h-4 rounded-full ${
                                stopIdx === 0 || stopIdx === route.stops.length - 1 
                                  ? 'bg-red-500' 
                                  : 'bg-blue-500'
                              }`}></div>
                              <span>{stop.location_name}</span>
                              {stop.arrival_time !== undefined && (
                                <span className="text-gray-400">@ {stop.arrival_time}</span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}