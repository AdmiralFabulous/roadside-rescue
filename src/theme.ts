export const theme = {
    colors: {
        background: '#0a1f0a', // Deep Forest Green
        primary: '#2ecc71',    // Neon Mint
        secondary: '#145a32',  // Darker Green
        text: '#FFFFFF',       // White
        error: '#e74c3c',      // Red
        overlay: 'rgba(10, 31, 10, 0.8)',
        mapWater: '#050f05',
        mapLand: '#0a1f0a',
        mapRoad: '#145a32',
    },
    spacing: {
        s: 8,
        m: 16,
        l: 24,
        xl: 32,
    },
    borderRadius: {
        s: 4,
        m: 8,
        l: 16,
        xl: 24,
        round: 50,
    },
};

export const mapStyle = [
    {
        "elementType": "geometry",
        "stylers": [{ "color": "#0a1f0a" }]
    },
    {
        "elementType": "labels.text.fill",
        "stylers": [{ "color": "#2ecc71" }]
    },
    {
        "elementType": "labels.text.stroke",
        "stylers": [{ "color": "#0a1f0a" }]
    },
    {
        "featureType": "administrative.locality",
        "elementType": "labels.text.fill",
        "stylers": [{ "color": "#2ecc71" }]
    },
    {
        "featureType": "poi",
        "elementType": "labels.text.fill",
        "stylers": [{ "color": "#2ecc71" }]
    },
    {
        "featureType": "poi.park",
        "elementType": "geometry",
        "stylers": [{ "color": "#145a32" }]
    },
    {
        "featureType": "road",
        "elementType": "geometry",
        "stylers": [{ "color": "#145a32" }]
    },
    {
        "featureType": "road",
        "elementType": "geometry.stroke",
        "stylers": [{ "color": "#0a1f0a" }]
    },
    {
        "featureType": "road.highway",
        "elementType": "geometry",
        "stylers": [{ "color": "#2ecc71" }]
    },
    {
        "featureType": "road.highway",
        "elementType": "geometry.stroke",
        "stylers": [{ "color": "#0a1f0a" }]
    },
    {
        "featureType": "water",
        "elementType": "geometry",
        "stylers": [{ "color": "#050f05" }]
    },
    {
        "featureType": "water",
        "elementType": "labels.text.fill",
        "stylers": [{ "color": "#2ecc71" }]
    }
];
