import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import { MapPin, X, Search as SearchIcon } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function LocationMarker({ position, setPosition }) {
  const map = useMap();

  useEffect(() => {
    if (position && map) {
      map.setView(position, Math.max(map.getZoom(), 15));
    }
  }, [position, map]);

  // Marker is draggable for precision
  return position === null ? null : (
    <Marker
      position={position}
      draggable={true}
      eventHandlers={{
        dragend(e) {
          const latlng = e.target.getLatLng();
          setPosition([latlng.lat, latlng.lng]);
        }
      }}
    />
  );
}

export default function LocationPicker({ value, onChange, className = '' }) {
  const [position, setPosition] = useState(value?.coordinates || [-1.286389, 36.817223]);
  const [showMap, setShowMap] = useState(false);
  const [address, setAddress] = useState(value?.street || '');
  const [searchQuery, setSearchQuery] = useState('');
  const suggestionsRef = useRef([]);

  useEffect(() => {
    if (value?.coordinates) {
      setPosition(value.coordinates);
    }
    if (value?.street) {
      setAddress(value.street);
    }
  }, [value]);

  const handlePositionChange = async (newPosition) => {
    setPosition(newPosition);
    
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${newPosition[0]}&lon=${newPosition[1]}`
      );
      const data = await response.json();
      const addressStr = data.display_name || `${newPosition[0].toFixed(6)}, ${newPosition[1].toFixed(6)}`;
      const parsed = data.address || {};
      const pretty = [parsed.house_number, parsed.road, parsed.suburb, parsed.city, parsed.state, parsed.country].filter(Boolean).join(', ') || addressStr;
      setAddress(pretty);
      
      onChange({
        coordinates: newPosition,
        street: pretty,
        raw: data,
        lat: newPosition[0],
        lng: newPosition[1]
      });
    } catch (error) {
      console.error('Error reverse geocoding:', error);
      const addressStr = `${newPosition[0].toFixed(6)}, ${newPosition[1].toFixed(6)}`;
      setAddress(addressStr);
      
      onChange({
        coordinates: newPosition,
        street: addressStr,
        lat: newPosition[0],
        lng: newPosition[1]
      });
    }
  };

  // Search using Nominatim for address suggestions (no API key required)
  const doSearch = async (q) => {
    if (!q || q.length < 3) return [];
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&addressdetails=1&limit=6`);
      const arr = await res.json();
      suggestionsRef.current = arr;
      return arr.map(a => ({ display: a.display_name, lat: a.lat, lon: a.lon }));
    } catch (e) {
      console.error('Search error', e);
      return [];
    }
  };

  const handleSuggestionClick = (index) => {
    const chosen = suggestionsRef.current[index];
    if (!chosen) return;
    const coords = [Number(chosen.lat), Number(chosen.lon)];
    setShowMap(true);
    setSearchQuery('');
    handlePositionChange(coords);
  };

  const handleManualAddress = (e) => {
    const newAddress = e.target.value;
    setAddress(newAddress);
    
    onChange({
      coordinates: position,
      street: newAddress,
      lat: position[0],
      lng: position[1]
    });
  };

  return (
    <div className={className}>
      <div className="space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery || address}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                // debounce search
                if (e.target.value.length >= 3) {
                  doSearch(e.target.value);
                }
              }}
              placeholder="Search address or type manually"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <div className="absolute right-2 top-2 text-gray-400"><SearchIcon size={16} /></div>

            {/* Suggestions */}
            {searchQuery && (
              <div className="absolute left-0 right-0 bg-white border mt-1 rounded-md shadow-lg z-50 max-h-48 overflow-auto">
                {suggestionsRef.current && suggestionsRef.current.length > 0 ? (
                  suggestionsRef.current.map((s, i) => (
                    <div key={i} className="p-2 hover:bg-gray-100 cursor-pointer" onClick={() => handleSuggestionClick(i)}>
                      {s.display_name}
                    </div>
                  ))
                ) : (
                  <div className="p-2 text-sm text-gray-500">Type at least 3 characters to search</div>
                )}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowMap(!showMap)}
            className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors flex items-center gap-2"
          >
            <MapPin size={18} />
            {showMap ? 'Hide Map' : 'Select on Map'}
          </button>
        </div>

        {position && (
          <div className="text-sm text-gray-600">
            📍 Coordinates: {position[0].toFixed(6)}, {position[1].toFixed(6)}
          </div>
        )}

        {showMap && (
          <div className="relative border-2 border-gray-200 rounded-lg overflow-hidden" style={{ height: '450px' }}>
            <button
              type="button"
              onClick={() => setShowMap(false)}
              className="absolute top-2 right-2 z-[1000] bg-white p-2 rounded-full shadow-lg hover:bg-gray-100 transition-colors"
            >
              <X size={20} />
            </button>
            <MapContainer
              center={position}
              zoom={15}
              style={{ height: '100%', width: '100%' }}
            >
              {/* CartoDB Positron for clarity */}
              <TileLayer
                attribution='&copy; <a href="https://carto.com/attributions">CARTO</a> &copy; OpenStreetMap'
                url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                maxZoom={20}
              />
              <LocationMarker position={position} setPosition={handlePositionChange} />
            </MapContainer>
            <div className="absolute bottom-2 left-2 bg-white px-3 py-2 rounded-md shadow-lg text-sm z-[1000]">
              💡 Drag the marker for a precise location or click on the map
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
