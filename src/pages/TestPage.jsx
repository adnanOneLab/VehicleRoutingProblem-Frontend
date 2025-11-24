import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Truck, MapPin, Clock, Package, Plus, Trash2, Play, Map as MapIcon, CheckCircle, AlertCircle, Info, ChevronDown, ChevronUp, ArrowRight, Users } from 'lucide-react';
import { useSolveVRPMutation, useSolvePDPMutation, useGetGoogleMapsDistanceMatrixMutation } from '../services/mapsOR';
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

  // Old VRP state (keeping for backward compatibility)
  const [demands, setDemands] = useState([0, 10, -10, -10, 10]);
  const [numVehicles, setNumVehicles] = useState(3);
  const [vehicleCapacity, setVehicleCapacity] = useState(10);
  
  // New Transfer Request state
  const [transferRequests, setTransferRequests] = useState([
    {
      id: 0,
      pickup_location: 1,
      delivery_location: 2,
      passengers: 4,
      arrival_time_at_pickup: 600, // 10:00 AM
      pickup_time_window: [600, 720], // 10:00 AM - 12:00 PM
      delivery_time_window: [720, 900] // 12:00 PM - 3:00 PM
    }
  ]);
  
  // Vehicles with different capacities and start locations
  const [vehicles, setVehicles] = useState([
    { id: 0, capacity: 10, start_location: 0, start_time: 480 }, // Starts at Garage, 8:00 AM
    { id: 1, capacity: 8, start_location: 2, start_time: 0 },  // Starts at Hotel A, available all day
    { id: 2, capacity: 12, start_location: 1, start_time: 0 }   // Starts at Airport A
  ]);
  
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const [solution, setSolution] = useState(null);
  const [error, setError] = useState(null);
  const [routeLines, setRouteLines] = useState([]);
  const [isLoadingRoutes, setIsLoadingRoutes] = useState(false);
  const [useGoogleMaps, setUseGoogleMaps] = useState(false); // Toggle for Google Maps vs OSRM
  const [showInstructions, setShowInstructions] = useState(true); // Instructions panel visibility
  const [useTransferRequests, setUseTransferRequests] = useState(true); // Toggle between old VRP and new transfer requests

  // RTK Query hooks
  const [solveVRP, { isLoading: isSolving }] = useSolveVRPMutation();
  const [solvePDP, { isLoading: isSolvingPDP }] = useSolvePDPMutation();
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

  // Add transfer request
  const addTransferRequest = () => {
    const newId = transferRequests.length > 0 
      ? Math.max(...transferRequests.map(r => r.id)) + 1 
      : 0;
    
    const newRequest = {
      id: newId,
      pickup_location: locations.length > 1 ? 1 : 0,
      delivery_location: locations.length > 2 ? 2 : (locations.length > 1 ? 1 : 0),
      passengers: 4,
      arrival_time_at_pickup: 600, // 10:00 AM default
      pickup_time_window: [600, 720], // 10:00 AM - 12:00 PM
      delivery_time_window: [720, 900] // 12:00 PM - 3:00 PM
    };
    
    setTransferRequests([...transferRequests, newRequest]);
    setSelectedRequest(newId);
  };

  // Remove transfer request
  const removeTransferRequest = (requestId) => {
    setTransferRequests(transferRequests.filter(r => r.id !== requestId));
    if (selectedRequest === requestId) {
      setSelectedRequest(null);
    }
  };

  // Update transfer request
  const updateTransferRequest = (requestId, field, value) => {
    setTransferRequests(transferRequests.map(req => {
      if (req.id === requestId) {
        const updated = { ...req, [field]: value };
        
        // Auto-update time windows if arrival_time_at_pickup changes
        if (field === 'arrival_time_at_pickup') {
          const arrival = parseInt(value) || 600;
          updated.pickup_time_window = [arrival, arrival + 120];
          updated.delivery_time_window = [arrival + 120, arrival + 300];
        }
        
        return updated;
      }
      return req;
    }));
  };

  // Add vehicle
  const addVehicle = () => {
    const newId = vehicles.length > 0 
      ? Math.max(...vehicles.map(v => v.id)) + 1 
      : 0;
    
    const newVehicle = {
      id: newId,
      capacity: 10,
      start_location: 0,
      start_time: 0
    };
    
    setVehicles([...vehicles, newVehicle]);
  };

  // Remove vehicle
  const removeVehicle = (vehicleId) => {
    if (vehicles.length <= 1) {
      alert('You need at least one vehicle!');
      return;
    }
    setVehicles(vehicles.filter(v => v.id !== vehicleId));
  };

  // Update vehicle
  const updateVehicle = (vehicleId, field, value) => {
    setVehicles(vehicles.map(v => 
      v.id === vehicleId ? { ...v, [field]: field === 'capacity' || field === 'start_location' || field === 'start_time' ? parseInt(value) || 0 : value } : v
    ));
  };

  const handleSolve = async () => {
    setError(null);
    setSolution(null);
    setRouteLines([]);
    setIsLoadingRoutes(true);

    try {
      // Validate transfer requests
      if (useTransferRequests) {
        if (transferRequests.length === 0) {
          setIsLoadingRoutes(false);
          setError('Please add at least one transfer request.');
          return;
        }
        
        if (vehicles.length === 0) {
          setIsLoadingRoutes(false);
          setError('Please add at least one vehicle.');
          return;
        }
        
        // Validate transfer requests
        for (const req of transferRequests) {
          if (req.pickup_location === req.delivery_location) {
            setIsLoadingRoutes(false);
            setError(`Transfer Request ${req.id}: Pickup and delivery locations cannot be the same.`);
            return;
          }
          if (req.passengers <= 0) {
            setIsLoadingRoutes(false);
            setError(`Transfer Request ${req.id}: Number of passengers must be greater than 0.`);
            return;
          }
        }
      } else {
        // Old VRP validation
        const validation = validateTimeWindows();
        if (validation.errors.length > 0) {
          setIsLoadingRoutes(false);
          setError(`Invalid time windows:\n${validation.errors.join('\n')}\n\nPlease fix these errors before solving.`);
          return;
        }
      }

      // If Google Maps is enabled, update distance matrix first
      let matrixToUse = distanceMatrix;
      if (useGoogleMaps) {
        try {
          const result = await getGoogleMapsDistanceMatrix(locations).unwrap();
          if (result.distance_matrix) {
            matrixToUse = result.distance_matrix;
            setDistanceMatrix(result.distance_matrix);
          }
        } catch (err) {
          console.warn('Google Maps distance matrix failed, using current matrix:', err);
        }
      }

      if (useTransferRequests) {
        // Use new transfer request format
        const pdpData = {
          locations: locations.map(loc => ({
            id: loc.id,
            name: loc.name,
            lat: loc.lat,
            lng: loc.lng,
            type: loc.type
          })),
          vehicles: vehicles.map(v => ({
            id: v.id,
            capacity: v.capacity,
            start_location: v.start_location,
            start_time: v.start_time
          })),
          transfer_requests: transferRequests.map(req => ({
            id: req.id,
            pickup_location: req.pickup_location,
            delivery_location: req.delivery_location,
            passengers: req.passengers,
            arrival_time_at_pickup: req.arrival_time_at_pickup,
            pickup_time_window: req.pickup_time_window,
            delivery_time_window: req.delivery_time_window
          })),
          distance_matrix: matrixToUse
        };

        const result = await solvePDP(pdpData).unwrap();
        setSolution(result.solution);
        
        console.log('PDP Solution:', result.solution);
        await visualizeRoutes(result.solution);
      } else {
        // Old VRP format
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
        
        console.log('VRP Solution:', result.solution);
        await visualizeRoutes(result.solution);
      }
      
      setIsLoadingRoutes(false);
    } catch (err) {
      console.error('Solve Error:', err);
      let errorMessage = err.data?.error || err.message || 'Failed to solve routing problem';
      
      if (errorMessage.includes('No solution found') || errorMessage.includes('No solution')) {
        errorMessage = `No solution found. This usually means:\n\n` +
          `• Time windows are too restrictive\n` +
          `• Not enough vehicles for the number of requests\n` +
          `• Vehicle capacities are too small for passenger counts\n` +
          `• Time windows don't allow enough travel time\n\n` +
          `Try:\n` +
          `• Widen time windows\n` +
          `• Add more vehicles\n` +
          `• Increase vehicle capacities\n` +
          `• Adjust arrival times`;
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
        
        // Show empty routes too (vehicles that stay at depot) - draw a small indicator
        if (validStops.length === 0) {
          // Draw a small marker at depot to show this vehicle is unused
          const routeColor = routeColors[routeIdx % routeColors.length];
          const routeNumber = route.vehicle_id + 1;
          const depot = [locations[0].lat, locations[0].lng];
          
          // Add a small circle marker at depot with vehicle number
          const unusedMarker = L.circleMarker(depot, {
            radius: 8,
            fillColor: routeColor,
            color: '#fff',
            weight: 2,
            opacity: 0.7,
            fillOpacity: 0.5
          }).addTo(map);
          
          unusedMarker.bindPopup(`
            <b style="color: ${routeColor};">Vehicle ${routeNumber}</b><br>
            <span style="color: #666;">Unused - No assignments</span><br>
            <small>This vehicle stays at the depot</small>
          `);
          
          newLines.push(unusedMarker);
          continue;
        }
        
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
            let popupContent = `<div style="min-width: 200px;">`;
            popupContent += `<b style="color: ${routeColor}; font-size: 14px;">Vehicle ${routeNumber} Route</b><br>`;
            popupContent += `<div style="background: ${routeColor}20; padding: 8px; border-radius: 4px; margin: 5px 0;">`;
            popupContent += `<b>Distance:</b> ${route.total_distance} km<br>`;
            popupContent += `<b>Stops:</b> ${validStops.length} location(s)<br>`;
            if (route.total_time) {
              popupContent += `<b>Total Time:</b> ${Math.round(route.total_time)} min<br>`;
            }
            popupContent += `</div><hr style="margin: 8px 0;">`;
            popupContent += `<b>Visit Order:</b><ol style="margin: 5px 0; padding-left: 20px; font-size: 12px;">`;
            popupContent += `<li><strong>Depot</strong> (Start)</li>`;
            validStops.forEach((stop) => {
              const loc = locations[stop.location_index];
              popupContent += `<li><strong>${loc.name}</strong>`;
              if (stop.arrival_time !== undefined) {
                popupContent += ` - Arrives: ${formatMinutes(stop.arrival_time)}`;
              }
              if (stop.load !== 0) {
                popupContent += ` (${stop.load > 0 ? '+' : ''}${stop.load} passengers)`;
              }
              popupContent += `</li>`;
            });
            popupContent += `<li><strong>Depot</strong> (End)</li></ol>`;
            popupContent += `</div>`;
            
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
        {/* Instructions Panel */}
        {showInstructions && (
          <div className="bg-gradient-to-r from-indigo-50 to-blue-50 border-2 border-indigo-200 rounded-lg p-6 mb-6 shadow-lg">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <Info className="text-indigo-600 flex-shrink-0" size={28} />
                <h2 className="text-2xl font-bold text-indigo-900">How to Use the VRP Tool</h2>
              </div>
              <button
                onClick={() => setShowInstructions(false)}
                className="text-indigo-600 hover:text-indigo-800 transition-colors"
                aria-label="Hide instructions"
              >
                <ChevronUp size={24} />
              </button>
            </div>
            
            <div className="grid md:grid-cols-2 gap-6 text-gray-700">
              <div>
                <h3 className="font-semibold text-indigo-800 mb-3 flex items-center gap-2">
                  <MapPin size={18} />
                  Step 1: Add Locations
                </h3>
                <ul className="space-y-2 text-sm ml-6">
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 font-bold">•</span>
                    <span><strong>Click anywhere on the map</strong> to add a new location</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 font-bold">•</span>
                    <span><strong>Drag markers</strong> to reposition locations</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 font-bold">•</span>
                    <span><strong>Click a marker</strong> to select and edit it in the sidebar</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 font-bold">•</span>
                    <span>The <strong>red marker (0)</strong> is your depot/warehouse - cannot be removed</span>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="font-semibold text-indigo-800 mb-3 flex items-center gap-2">
                  <Clock size={18} />
                  Step 2: Set Time Windows
                </h3>
                <ul className="space-y-2 text-sm ml-6">
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 font-bold">•</span>
                    <span><strong>Select a location</strong> from the list to edit its time window</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 font-bold">•</span>
                    <span>Set the <strong>start and end times</strong> when vehicles can arrive</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 font-bold">•</span>
                    <span><strong>Allow 2-3 hours</strong> per location for travel time between stops</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 font-bold">•</span>
                    <span>Depot (location 0) is available <strong>all day</strong></span>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="font-semibold text-indigo-800 mb-3 flex items-center gap-2">
                  <Package size={18} />
                  Step 3: Configure Vehicles
                </h3>
                <ul className="space-y-2 text-sm ml-6">
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 font-bold">•</span>
                    <span>Set the <strong>number of vehicles</strong> available</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 font-bold">•</span>
                    <span>Set <strong>capacity per vehicle</strong> (for pickup/delivery)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 font-bold">•</span>
                    <span>Set <strong>demand</strong> for each location (positive = pickup, negative = delivery)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 font-bold">•</span>
                    <span>Ensure total capacity ≥ total demand</span>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="font-semibold text-indigo-800 mb-3 flex items-center gap-2">
                  <Play size={18} />
                  Step 4: Solve & View Routes
                </h3>
                <ul className="space-y-2 text-sm ml-6">
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 font-bold">•</span>
                    <span>Click <strong>"Solve Route"</strong> to find optimal routes</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 font-bold">•</span>
                    <span>Routes are displayed with <strong>different colors</strong> on the map</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 font-bold">•</span>
                    <span>Each route shows <strong>visit order</strong> and arrival times</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-600 font-bold">•</span>
                    <span>Enable <strong>Google Maps</strong> for traffic-aware routing (requires API key)</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-indigo-200">
              {/* <h3 className="font-semibold text-indigo-800 mb-3">🚗 How Multiple Vehicles Work</h3>
              <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 mb-4">
                <p className="text-sm text-gray-700 mb-2">
                  <strong>Important:</strong> The solver automatically assigns locations to vehicles to minimize total distance. 
                  <strong className="text-indigo-800"> Each vehicle gets its own unique route</strong> - they do NOT follow the same path!
                </p>
                <ul className="text-sm text-gray-700 space-y-1 ml-4 list-disc">
                  <li>Each vehicle is assigned a <strong>different set of locations</strong> to visit</li>
                  <li>Routes are shown in <strong>different colors</strong> on the map (Red, Blue, Green, etc.)</li>
                  <li>Not all vehicles may be used if fewer vehicles can handle all locations efficiently</li>
                  <li>If a vehicle has no assignments, it stays at the depot (shown as a small circle marker)</li>
                  <li>The solver optimizes to minimize total distance across all vehicles</li>
                </ul>
              </div> */}
              
              {/* <div className="bg-yellow-50 border border-yellow-300 rounded-lg p-4 mb-4">
                <h4 className="font-semibold text-yellow-900 mb-2">🔧 How to Trigger Multiple Vehicles:</h4>
                <p className="text-sm text-yellow-800 mb-2">
                  The solver will use multiple vehicles when it's more efficient than using one. Here's how to ensure multiple vehicles are used:
                </p>
                <ol className="text-sm text-yellow-800 space-y-2 ml-4 list-decimal">
                  <li>
                    <strong>Add more locations:</strong> With 5+ locations spread across the map, the solver is more likely to split them across vehicles
                  </li>
                  <li>
                    <strong>Use capacity constraints:</strong> Set demands that exceed a single vehicle's capacity. For example:
                    <ul className="ml-4 mt-1 list-disc">
                      <li>Vehicle capacity: 10</li>
                      <li>Location 1 demand: +8 (pickup)</li>
                      <li>Location 2 demand: +5 (pickup)</li>
                      <li>Total demand (13) &gt; capacity (10) → Forces 2 vehicles</li>
                    </ul>
                  </li>
                  <li>
                    <strong>Use conflicting time windows:</strong> If locations have overlapping or tight time windows that can't be reached by one vehicle:
                    <ul className="ml-4 mt-1 list-disc">
                      <li>Location 1: 8:00 AM - 9:00 AM</li>
                      <li>Location 2: 8:30 AM - 9:30 AM (overlaps with Location 1)</li>
                      <li>If travel time between them is 1 hour → Requires 2 vehicles</li>
                    </ul>
                  </li>
                  <li>
                    <strong>Spread locations far apart:</strong> Locations on opposite sides of the map are more likely to be split across vehicles
                  </li>
                  <li>
                    <strong>Reduce vehicle capacity:</strong> Lower capacity (e.g., 5 instead of 10) makes it harder for one vehicle to handle all locations
                  </li>
                </ol>
                <p className="text-xs text-yellow-700 mt-3 italic">
                  💡 <strong>Quick Test:</strong> Try 4-5 locations with vehicle capacity of 5 and set some demands to +3 or +4. This will likely trigger 2 vehicles!
                </p>
              </div> */}
              
              <h3 className="font-semibold text-indigo-800 mb-2">💡 Tips for Best Results</h3>
              <div className="grid md:grid-cols-2 gap-4 text-sm text-gray-600">
                <div>
                  <p className="mb-1"><strong>Time Windows:</strong> Make them wide enough (2-3 hours) to allow travel between locations</p>
                  <p className="mb-1"><strong>Vehicles:</strong> Start with fewer vehicles and add more if no solution is found</p>
                  <p className="mb-1"><strong>Capacity:</strong> If demand at a location exceeds vehicle capacity, you may need to split it into multiple nodes</p>
                </div>
                <div>
                  <p className="mb-1"><strong>Locations:</strong> Ensure all locations are reachable within the time windows</p>
                  <p className="mb-1"><strong>Google Maps:</strong> Use for real-world routing with traffic data and road closures</p>
                  <p className="mb-1"><strong>Multiple Vehicles:</strong> The solver will automatically distribute locations across vehicles for optimal routing</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Show Instructions Button (when hidden) */}
        {!showInstructions && (
          <button
            onClick={() => setShowInstructions(true)}
            className="w-full bg-indigo-100 hover:bg-indigo-200 border border-indigo-300 rounded-lg p-3 mb-6 flex items-center justify-center gap-2 text-indigo-700 font-medium transition-colors"
          >
            <Info size={20} />
            <span>Show Instructions</span>
            <ChevronDown size={20} />
          </button>
        )}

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
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
            <CheckCircle className="text-green-600" size={24} />
                <div>
              <h3 className="font-semibold text-green-800">Solution Found!</h3>
              <p className="text-green-600 text-sm">
                Total Distance: {solution.total_distance} km | 
                    Total Vehicles: {solution.routes?.length || 0} | 
                    Active Routes: {solution.routes?.filter(r => r.stops && r.stops.length > 2).length || 0} | 
                Status: {solution.status}
              </p>
                </div>
            </div>
            <button
              onClick={() => {
                setSolution(null);
                routeLines.forEach(line => line.remove());
                setRouteLines([]);
              }}
                className="text-green-600 hover:text-green-800 px-3 py-1 rounded hover:bg-green-100"
            >
              Clear
            </button>
            </div>
            
            {/* Vehicle Routes Summary */}
            {solution.routes && solution.routes.length > 0 && (
              <div className="mt-3 pt-3 border-t border-green-200">
                <h4 className="font-semibold text-green-800 mb-2 text-sm">Vehicle Assignments:</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {solution.routes.map((route, idx) => {
                    const routeColors = ['#FF0000', '#0066FF', '#00AA00', '#FFAA00', '#AA00FF', '#00AAAA'];
                    const routeColor = routeColors[idx % routeColors.length];
                    const activeStops = route.stops?.filter(s => s.location_index !== 0).length || 0;
                    const isActive = route.stops && route.stops.length > 2;
                    
                    return (
                      <div 
                        key={idx}
                        className={`p-2 rounded text-xs border-2 ${
                          isActive 
                            ? 'bg-white border-green-300' 
                            : 'bg-gray-50 border-gray-200 opacity-60'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <div 
                            className="w-4 h-4 rounded-full border-2 border-white shadow-sm"
                            style={{ backgroundColor: routeColor }}
                          ></div>
                          <span className="font-semibold">
                            Vehicle {route.vehicle_id + 1}
                            {!isActive && <span className="text-gray-500"> (Unused)</span>}
                          </span>
                        </div>
                        {isActive ? (
                          <>
                            <div className="text-gray-600">
                              <span className="font-medium">{activeStops} stops</span> | {route.total_distance} km
                            </div>
                            <div className="text-gray-500 mt-1 truncate">
                              {route.stops
                                .filter(s => s.location_index !== 0)
                                .slice(0, 3)
                                .map(s => locations[s.location_index]?.name || `Loc ${s.location_index}`)
                                .join(' → ')}
                              {activeStops > 3 && '...'}
                            </div>
                          </>
                        ) : (
                          <div className="text-gray-500 italic">No assignments - stays at depot</div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-green-700 mt-2">
                  💡 <strong>Note:</strong> The solver automatically assigns locations to vehicles to minimize total distance. 
                  Not all vehicles may be used if fewer vehicles can handle all locations efficiently.
                </p>
              </div>
            )}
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
              {/* Mode Toggle */}
              <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <input
                    type="checkbox"
                    id="useTransferRequests"
                    checked={useTransferRequests}
                    onChange={(e) => setUseTransferRequests(e.target.checked)}
                    className="rounded"
                  />
                  <label htmlFor="useTransferRequests" className="text-sm font-semibold text-indigo-900 cursor-pointer">
                    Use Transfer Requests (Pickup & Delivery)
                  </label>
                </div>
                <div className="text-xs text-indigo-700 ml-6">
                  {useTransferRequests 
                    ? '✓ Define passenger transfers from source to destination'
                    : '✓ Use simple pickup/delivery demands'}
                </div>
              </div>
              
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
                disabled={(isSolving || isSolvingPDP || isLoadingRoutes)}
                className="w-80 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg flex items-center gap-2 transition-colors shadow-md"
              >
                <Play size={30} />
                {(isSolving || isSolvingPDP || isLoadingRoutes) ? 'Solving...' : 'Solve Route'}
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
                <p><strong>Map Instructions:</strong></p>
                <ul className="list-disc list-inside space-y-1 mt-2 mb-3">
                  <li>Click anywhere on the map to add a new location</li>
                  <li>Drag markers to reposition locations</li>
                  <li>Distances are auto-calculated based on coordinates</li>
                  <li>Click markers to select and edit in the sidebar</li>
                </ul>
                
                {/* Route Legend */}
                {solution && solution.routes && (
                  <div className="mt-3 pt-3 border-t border-gray-300">
                    <p className="font-semibold mb-2">Route Colors:</p>
                    <div className="grid grid-cols-2 gap-1 text-xs">
                      {solution.routes.map((route, idx) => {
                        const routeColors = ['#FF0000', '#0066FF', '#00AA00', '#FFAA00', '#AA00FF', '#00AAAA'];
                        const routeColor = routeColors[idx % routeColors.length];
                        const activeStops = route.stops?.filter(s => s.location_index !== 0).length || 0;
                        const isActive = route.stops && route.stops.length > 2;
                        
                        return (
                          <div key={idx} className="flex items-center gap-2">
                            <div 
                              className="w-3 h-3 rounded-full border border-gray-400"
                              style={{ backgroundColor: routeColor }}
                            ></div>
                            <span className={isActive ? 'text-gray-700' : 'text-gray-400'}>
                              Vehicle {route.vehicle_id + 1} {isActive ? `(${activeStops} stops)` : '(unused)'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Transfer Requests Section (when enabled) */}
            {useTransferRequests && (
              <div className="bg-white rounded-lg shadow-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                    <Users size={18} />
                    Transfer Requests
                  </h3>
                  <button
                    onClick={addTransferRequest}
                    className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded text-sm flex items-center gap-1"
                  >
                    <Plus size={16} />
                    Add
                  </button>
                </div>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {transferRequests.map((req) => (
                    <div
                      key={req.id}
                      className={`p-3 rounded-lg border-2 ${
                        selectedRequest === req.id
                          ? 'border-indigo-500 bg-indigo-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => setSelectedRequest(req.id)}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <span className="font-semibold text-sm">Request {req.id}</span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            removeTransferRequest(req.id);
                          }}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      
                      <div className="space-y-2 text-sm">
                        <div>
                          <label className="text-xs text-gray-600">Pickup Location</label>
                          <select
                            value={req.pickup_location}
                            onChange={(e) => updateTransferRequest(req.id, 'pickup_location', parseInt(e.target.value))}
                            onClick={(e) => e.stopPropagation()}
                            className="w-full px-2 py-1 text-xs border border-gray-300 rounded"
                          >
                            {locations.map((loc, idx) => (
                              <option key={idx} value={idx}>{idx}: {loc.name}</option>
                            ))}
                          </select>
                        </div>
                        
                        <div>
                          <label className="text-xs text-gray-600">Delivery Location</label>
                          <select
                            value={req.delivery_location}
                            onChange={(e) => updateTransferRequest(req.id, 'delivery_location', parseInt(e.target.value))}
                            onClick={(e) => e.stopPropagation()}
                            className="w-full px-2 py-1 text-xs border border-gray-300 rounded"
                          >
                            {locations.map((loc, idx) => (
                              <option key={idx} value={idx}>{idx}: {loc.name}</option>
                            ))}
                          </select>
                        </div>
                        
                        <div>
                          <label className="text-xs text-gray-600">Passengers</label>
                          <input
                            type="number"
                            min="1"
                            value={req.passengers}
                            onChange={(e) => updateTransferRequest(req.id, 'passengers', parseInt(e.target.value) || 1)}
                            onClick={(e) => e.stopPropagation()}
                            className="w-full px-2 py-1 text-xs border border-gray-300 rounded"
                          />
                        </div>
                        
                        <div>
                          <label className="text-xs text-gray-600">Arrival Time at Pickup</label>
                          <input
                            type="time"
                            value={minutesToTime(req.arrival_time_at_pickup)}
                            onChange={(e) => updateTransferRequest(req.id, 'arrival_time_at_pickup', timeToMinutes(e.target.value))}
                            onClick={(e) => e.stopPropagation()}
                            className="w-full px-2 py-1 text-xs border border-gray-300 rounded"
                          />
                          <div className="text-xs text-gray-500 mt-1">
                            Pickup: {formatMinutes(req.pickup_time_window[0])} - {formatMinutes(req.pickup_time_window[1])}
                          </div>
                          <div className="text-xs text-gray-500">
                            Delivery: {formatMinutes(req.delivery_time_window[0])} - {formatMinutes(req.delivery_time_window[1])}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  {transferRequests.length === 0 && (
                    <p className="text-sm text-gray-500 text-center py-4">No transfer requests. Click "Add" to create one.</p>
                  )}
                </div>
              </div>
            )}

            {/* Vehicles Section (when transfer requests enabled) */}
            {useTransferRequests && (
              <div className="bg-white rounded-lg shadow-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                    <Truck size={18} />
                    Vehicles
                  </h3>
                  <button
                    onClick={addVehicle}
                    className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded text-sm flex items-center gap-1"
                  >
                    <Plus size={16} />
                    Add
                  </button>
                </div>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {vehicles.map((vehicle) => (
                    <div
                      key={vehicle.id}
                      className="p-3 rounded-lg border-2 border-gray-200"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <span className="font-semibold text-sm">Vehicle {vehicle.id + 1}</span>
                        <button
                          onClick={() => removeVehicle(vehicle.id)}
                          className="text-red-500 hover:text-red-700"
                          disabled={vehicles.length <= 1}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      
                      <div className="space-y-2 text-sm">
                        <div>
                          <label className="text-xs text-gray-600">Capacity</label>
                          <input
                            type="number"
                            min="1"
                            value={vehicle.capacity}
                            onChange={(e) => updateVehicle(vehicle.id, 'capacity', e.target.value)}
                            className="w-full px-2 py-1 text-xs border border-gray-300 rounded"
                          />
                        </div>
                        
                        <div>
                          <label className="text-xs text-gray-600">Start Location</label>
                          <select
                            value={vehicle.start_location}
                            onChange={(e) => updateVehicle(vehicle.id, 'start_location', e.target.value)}
                            className="w-full px-2 py-1 text-xs border border-gray-300 rounded"
                          >
                            {locations.map((loc, idx) => (
                              <option key={idx} value={idx}>{idx}: {loc.name}</option>
                            ))}
                          </select>
                        </div>
                        
                        <div>
                          <label className="text-xs text-gray-600">Start Time</label>
                          <input
                            type="time"
                            value={minutesToTime(vehicle.start_time)}
                            onChange={(e) => updateVehicle(vehicle.id, 'start_time', timeToMinutes(e.target.value))}
                            className="w-full px-2 py-1 text-xs border border-gray-300 rounded"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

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

            {/* Quick Config (only for old VRP mode) */}
            {!useTransferRequests && (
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
                      {selectedLocation !== 0 && (
                        <div className="text-xs text-yellow-600 mt-1">
                          💡 <strong>Tip:</strong> High demands (close to vehicle capacity) help trigger multiple vehicles
                        </div>
                      )}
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
                  <div className="text-xs text-gray-500 mt-1">
                    Available vehicles in fleet
                  </div>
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
                  <div className="text-xs text-gray-500 mt-1">
                    Max passengers/load per vehicle
                  </div>
                  <div className="text-xs text-yellow-600 mt-1">
                    💡 <strong>Lower capacity</strong> (e.g., 5-8) makes multiple vehicles more likely
                  </div>
                </div>

              </div>
            </div>
            )}

            {/* Summary */}
            <div className="bg-white rounded-lg shadow-lg p-4">
              <h3 className="font-semibold text-gray-800 mb-3">Summary</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Locations:</span>
                  <span className="font-semibold">{locations.length}</span>
                </div>
                {useTransferRequests ? (
                  <>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Transfer Requests:</span>
                      <span className="font-semibold">{transferRequests.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total Passengers:</span>
                      <span className="font-semibold">
                        {transferRequests.reduce((sum, req) => sum + req.passengers, 0)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Vehicles:</span>
                      <span className="font-semibold">{vehicles.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total Capacity:</span>
                      <span className="font-semibold">
                        {vehicles.reduce((sum, v) => sum + v.capacity, 0)}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Vehicles:</span>
                      <span className="font-semibold">{numVehicles}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Capacity/Vehicle:</span>
                      <span className="font-semibold">{vehicleCapacity}</span>
                    </div>
                  </>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Capacity:</span>
                  <span className="font-semibold">{numVehicles * vehicleCapacity}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Demand:</span>
                  <span className="font-semibold">{demands.reduce((a, b) => a + Math.abs(b), 0)}</span>
                </div>
                {demands.reduce((a, b) => a + Math.abs(b), 0) > vehicleCapacity && (
                  <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded text-xs">
                    <p className="text-blue-800 font-semibold">💡 Multiple Vehicles Likely</p>
                    <p className="text-blue-700">
                      Total demand ({demands.reduce((a, b) => a + Math.abs(b), 0)}) exceeds single vehicle capacity ({vehicleCapacity}). 
                      The solver will likely use multiple vehicles.
                    </p>
                  </div>
                )}
                {locations.length >= 5 && (
                  <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded text-xs">
                    <p className="text-green-800 font-semibold">✓ Good for Multi-Vehicle</p>
                    <p className="text-green-700">
                      With {locations.length} locations, the solver may split routes across multiple vehicles for efficiency.
                    </p>
                  </div>
                )}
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