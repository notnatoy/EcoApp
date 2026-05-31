export const generateMapHtml = (trees: any[], pois: any[], mapImageUri: string) => `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet.markercluster@1.4.1/dist/MarkerCluster.css" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet.markercluster@1.4.1/dist/MarkerCluster.Default.css" />
  
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script src="https://unpkg.com/leaflet.markercluster@1.4.1/dist/leaflet.markercluster.js"></script>

  <style>
    body { margin: 0; padding: 0; background-color: #1B3124; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; overflow: hidden; }
    #map-wrapper { width: 100vw; height: 100vh; overflow: hidden; position: relative; }
    #map { width: 100%; height: 100%; background-color: #1B3124; transition: transform 0.3s linear; }
    
    .custom-popup .leaflet-popup-content-wrapper { border-radius: 16px; padding: 0; }
    .custom-popup .leaflet-popup-content { margin: 12px; text-align: center; }

    /* SEARCH BAR */
    #search-container { position: fixed; top: 45px; right: 20px; z-index: 2000; display: flex; align-items: center; justify-content: flex-end; }
    #search-wrapper { position: relative; background: white; border-radius: 25px; box-shadow: 0 4px 10px rgba(0,0,0,0.2); display: flex; align-items: center; transition: width 0.3s cubic-bezier(0.4, 0.0, 0.2, 1); width: 44px; height: 44px; overflow: hidden; border: 1px solid rgba(0,0,0,0.1); }
    #search-wrapper.expanded { width: 280px; } 
    #search-btn { width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; color: #2E5A38; }
    #search-input { border: none; outline: none; background: transparent; height: 100%; width: 100%; padding-right: 40px; font-size: 14px; color: #1B3124; opacity: 0; transition: opacity 0.2s; }
    #search-wrapper.expanded #search-input { opacity: 1; }
    #search-close { position: absolute; right: 10px; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #999; opacity: 0; pointer-events: none; transition: opacity 0.2s; }
    #search-wrapper.expanded #search-close { opacity: 1; pointer-events: auto; }
    #search-results { position: absolute; top: 55px; right: 0; width: 280px; background: white; border-radius: 16px; box-shadow: 0 4px 15px rgba(0,0,0,0.2); max-height: 200px; overflow-y: auto; display: none; flex-direction: column; overflow-x: hidden; }
    .search-item { padding: 12px 16px; border-bottom: 1px solid #eee; font-size: 13px; color: #333; cursor: pointer; display: flex; align-items: center; gap: 10px; }
    .search-item:last-child { border-bottom: none; }
    .search-item:active { background: #f5f5f5; }
    .search-item img { width: 24px; height: 24px; border-radius: 50%; object-fit: cover; }

    /* FILTER MENU */
     #filter-wrapper { position: fixed; top: 100px; right: 20px; left: auto; z-index: 2000; display: flex; flex-direction: row-reverse; align-items: center; }
    #filter-btn { width: 44px; height: 44px; background: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #1B3124; transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); z-index: 2001; border: 1px solid rgba(0,0,0,0.05); box-shadow: 0 4px 10px rgba(0,0,0,0.1); }
    #filter-btn.open { background: #1B3124; color: white; transform: rotate(90deg); }
    #filter-scroll { display: flex; align-items: center; gap: 8px; overflow-x: auto; max-width: 0; opacity: 0; margin-left: -20px; padding-left: 20px; transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1); pointer-events: none; scrollbar-width: none; height: 50px; }
    #filter-wrapper.active #filter-scroll { max-width: 75vw; opacity: 1; margin-left: 12px; padding-left: 0; pointer-events: auto; }
    .filter-chip { background: rgba(255, 255, 255, 0.95); color: #1B3124; border: 1px solid rgba(0,0,0,0.1); padding: 8px 16px; border-radius: 20px; font-size: 13px; font-weight: 600; white-space: nowrap; box-shadow: 0 2px 5px rgba(0,0,0,0.1); cursor: pointer; flex-shrink: 0; }
    .filter-chip.active { background: #10b981; color: white; border-color: #10b981; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3); }

    /* RECENTER BUTTON */
    #recenter-btn { position: fixed; bottom: 130px; right: 16px; width: 44px; height: 44px; background: white; border-radius: 50%; box-shadow: 0 4px 10px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; z-index: 2000; cursor: pointer; border: 1px solid rgba(0,0,0,0.1); transition: all 0.3s; }
    #recenter-btn:active { transform: scale(0.95); }
    #recenter-btn svg { width: 22px; height: 22px; stroke: #666; transition: all 0.3s; }
    
    #recenter-btn.active { background: #2196F3; border-color: #2196F3; } 
    #recenter-btn.active svg { stroke: white; }
    
    #recenter-btn.compass { background: #7c3aed; border-color: #7c3aed; } 
    #recenter-btn.compass svg { stroke: white; animation: pulse-spin 3s infinite linear; }
    @keyframes pulse-spin { 0% { transform: rotate(0deg); } 25% { transform: rotate(10deg); } 75% { transform: rotate(-10deg); } 100% { transform: rotate(0deg); } }

    /* GUIDE LINE */
    @keyframes dash { to { stroke-dashoffset: -20; } }
    .guide-line-anim { animation: dash 1s linear infinite; }

    /* FLOATING DISTANCE */
    #distance-float { position: fixed; bottom: 30px; left: 50%; transform: translateX(-50%); background-color: rgba(27, 49, 36, 0.95); color: #fff; padding: 12px 24px; border-radius: 30px; font-weight: 600; font-size: 14px; box-shadow: 0 4px 20px rgba(0,0,0,0.4); z-index: 2000; display: none; border: 1px solid rgba(255,255,255,0.2); backdrop-filter: blur(4px); text-align: center; min-width: 150px; transition: all 0.3s ease; }
    #distance-float.arrived { background-color: #10b981; transform: translateX(-50%) scale(1.05); }
    #distance-float span { display: block; font-size: 10px; opacity: 0.7; font-weight: normal; margin-bottom: 2px; text-transform: uppercase; }

    /* USER COMPASS */
    .user-marker-container { position: relative; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
    .user-dot { width: 16px; height: 16px; background: #2196F3; border: 2px solid white; border-radius: 50%; box-shadow: 0 0 5px rgba(0,0,0,0.3); z-index: 2; }
    .user-view-cone { position: absolute; bottom: 50%; left: 50%; width: 0; height: 0; border-left: 20px solid transparent; border-right: 20px solid transparent; border-top: 50px solid rgba(33, 150, 243, 0.4); transform-origin: bottom center; z-index: 1; transition: transform 0.1s linear; border-radius: 50% 50% 0 0; filter: blur(2px); pointer-events: none; }

    /* LEGEND TOGGLE */
    #legend-container { position: absolute; top: 155px; right: 20px; left: auto; z-index: 1000; display: flex; flex-direction: row-reverse; align-items: flex-start; gap: 12px; pointer-events: none; }
    #main-toggle-btn { pointer-events: auto; width: 44px; height: 44px; background: #fff; border-radius: 12px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.2); cursor: pointer; border: 1px solid rgba(0,0,0,0.1); transition: transform 0.2s, background 0.2s; flex-shrink: 0; z-index: 1002; }
    #main-toggle-btn:active { transform: scale(0.95); background: #f5f5f5; }
    
    #legend-content { pointer-events: none; display: flex; flex-direction: row; gap: 40px; max-width: 0; opacity: 0; transform: translateX(20px); overflow: visible; transition: all 0.4s cubic-bezier(0.25, 1, 0.5, 1); justify-content: flex-end; }
    #legend-content.visible { pointer-events: auto; max-width: 500px; opacity: 1; transform: translateX(0); padding-right: 0; padding-left: 10px; }
    
    .legend-group { display: flex; flex-direction: column; width: 120px; align-items: flex-end; }
    .group-header { width: 100%; background: #2E5A38; color: #fff; font-weight: 700; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; padding: 15px; border-radius: 12px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 4px 6px rgba(0,0,0,0.2); border: 1px solid rgba(255,255,255,0.1); white-space: nowrap; }
    
    .group-list { display: none; flex-direction: column; gap: 6px; margin-top: 8px; background: rgba(27, 49, 36, 0.95); backdrop-filter: blur(10px); padding: 8px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.1); max-height: 300px; overflow-y: auto; width: 100%; text-align: left; -webkit-overflow-scrolling: touch; }
    .group-list.open { display: flex; animation: fadeIn 0.3s ease-out; }
    
    @keyframes fadeIn { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1, transform: translateY(0); } }

    .legend-item { display: flex; align-items: center; gap: 8px; font-size: 11px; color: #ecfdf5; cursor: pointer; padding: 6px; border-radius: 8px; transition: all 0.2s; }
    .legend-item:active { background: rgba(255,255,255,0.1); }
    .legend-item.hidden { text-decoration: line-through; opacity: 0.5; filter: grayscale(100%); }
    
    .legend-icon { width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; border-radius: 50%; overflow: hidden; border: 1px solid #fff; background: #e5e5e5; flex-shrink: 0; transition: all 0.3s; }
    .legend-icon img { width: 100%; height: 100%; object-fit: cover; }
    .legend-item.locked .legend-icon { filter: grayscale(100%) brightness(0.6); border-color: #555; }
    .legend-item.locked { color: #aaa; }
    
    .custom-avatar-marker { transition: all 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
    
    .marker-locked .custom-avatar-wrapper { filter: grayscale(100%) brightness(0.7); opacity: 0.8; }
    .marker-locked .avatar-inner { border-color: #999 !important; background: #ddd !important; }

    .marker-unlocked .avatar-inner { animation: popIn 0.6s; }
    .marker-unlocked .custom-avatar-wrapper { filter: none; opacity: 1; }
    
    @keyframes popIn { 0% { transform: scale(0.5); } 70% { transform: scale(1.2); } 100% { transform: scale(1); } }

    .indicator-badge { position: absolute; top: -6px; right: -6px; background-color: #F59E0B; color: white; border-radius: 50%; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3); z-index: 10; }

    /* ========================================= */
    /* --- NEW: CREATIVE BIG FLOATING CARD --- */
    /* ========================================= */
    /* ========================================= */
    /* --- VERTICAL / PORTRAIT FLOATING CARD --- */
    /* ========================================= */
    #info-card { 
        position: fixed; 
        top: 50%;           
        left: 50%;          
        width: 85%;                 
        max-width: 360px;           /* Slightly narrower to emphasize verticality */
        max-height: 85vh;           /* Allows it to be tall */
        
        /* Glassmorphism Effect */
        background: rgba(255, 255, 255, 0.85); 
        backdrop-filter: blur(20px); 
        -webkit-backdrop-filter: blur(20px);
        
        border-radius: 36px;        
        border: 1px solid rgba(255,255,255,0.8); 
        box-shadow: 0 30px 60px rgba(0,0,0,0.5), 0 0 0 6px rgba(255,255,255,0.15); 
        
        z-index: 4000; 
        
        /* 3D Spring Animation Start State */
        transform: translate(-50%, -40%) scale(0.7) perspective(600px) rotateX(15deg); 
        opacity: 0;
        pointer-events: none; 
        
        transition: all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1); 
        display: flex; 
        flex-direction: column; 
    }
    
    #info-card.active { 
        transform: translate(-50%, -50%) scale(1) perspective(600px) rotateX(0deg); 
        opacity: 1;
        pointer-events: auto;
    }
    
    .card-header { 
        position: relative; 
        height: 380px; /* MASSIVE vertical height for the image */
        flex-shrink: 0; 
        border-radius: 36px 36px 0 0;
        overflow: hidden;
    }
    
    /* Cinematic Gradient overlay on the image */
    .card-header::after {
        content: '';
        position: absolute;
        bottom: 0; left: 0; right: 0;
        height: 50%; 
        background: linear-gradient(to top, rgba(255,255,255,0.9), transparent);
        pointer-events: none;
    }

    .card-img { 
        width: 100%; 
        height: 100%; 
        object-fit: cover; 
        transition: transform 0.8s ease-out;
    }
    
    #info-card.active .card-img {
        transform: scale(1.05); 
    }

    .card-close { 
        position: absolute; 
        top: 18px; 
        right: 18px; 
        background: rgba(0,0,0,0.35); 
        color: white; 
        width: 40px; 
        height: 40px; 
        border-radius: 50%; 
        display: flex; 
        align-items: center; 
        justify-content: center; 
        cursor: pointer; 
        backdrop-filter: blur(8px); 
        -webkit-backdrop-filter: blur(8px);
        z-index: 20; 
        font-size: 16px;
        border: 1px solid rgba(255,255,255,0.25);
        transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .card-close:active { transform: scale(0.85); background: rgba(0,0,0,0.7); }

    #card-badge {
        position: absolute;
        bottom: 12px;
        left: 24px;
        background: #10b981;
        color: white;
        padding: 6px 16px;
        border-radius: 20px;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 1px;
        text-transform: uppercase;
        z-index: 20;
        box-shadow: 0 4px 15px rgba(16, 185, 129, 0.4);
    }
    
    .card-body { 
        padding: 10px 24px 30px 24px; 
        overflow-y: auto; 
    }
    
    .card-title { 
        font-size: 28px; 
        font-weight: 900; 
        color: #064e3b; 
        margin: 0 0 6px 0; 
        line-height: 1.1;
        letter-spacing: -0.5px;
    }
    
    .card-subtitle { 
        font-size: 15px; 
        font-weight: 600;
        font-style: italic; 
        color: #059669; 
        margin: 0 0 10px 0; 
        opacity: 0.9;
    }
    
    /* DISCOVERY POPUP */
    #discovery-modal { position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%) scale(0.8); background: white; width: 80%; max-width: 320px; padding: 24px; border-radius: 24px; text-align: center; box-shadow: 0 20px 60px rgba(0,0,0,0.3); z-index: 5000; opacity: 0; pointer-events: none; transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
    #discovery-modal.show { opacity: 1; transform: translate(-50%, -50%) scale(1); pointer-events: auto; }
    #discovery-modal h2 { margin: 10px 0 5px; color: #10b981; font-size: 22px; }
    #discovery-modal p { color: #666; font-size: 14px; margin: 0 0 20px 0; line-height: 1.4; }
    #discovery-modal img { width: 100px; height: 100px; border-radius: 50%; border: 4px solid #10b981; margin-bottom: 5px; object-fit: cover; box-shadow: 0 4px 10px rgba(0,0,0,0.1); }
    #discovery-btn { background: #1B3124; color: white; border: none; padding: 12px 40px; border-radius: 30px; font-weight: bold; font-size: 14px; cursor: pointer; box-shadow: 0 4px 12px rgba(27, 49, 36, 0.3); }

    /* CLUSTER STYLES */
    .marker-cluster-custom { background-color: rgba(16, 185, 129, 0.6); border-radius: 50%; }
    .marker-cluster-custom div { width: 30px; height: 30px; margin-left: 5px; margin-top: 5px; text-align: center; border-radius: 50%; color: white; font-weight: bold; background-color: #10b981; font-size: 14px; line-height: 30px; box-shadow: 0 4px 10px rgba(0,0,0,0.3); }
    
    </style>
</head>
<body>
  <div id="map-wrapper"><div id="map"></div></div>

  <div id="filter-wrapper">
      <div id="filter-btn" onclick="toggleFilterMenu()">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="4" y1="21" x2="4" y2="14"></line><line x1="4" y1="10" x2="4" y2="3"></line>
            <line x1="12" y1="21" x2="12" y2="12"></line><line x1="12" y1="8" x2="12" y2="3"></line>
            <line x1="20" y1="21" x2="20" y2="16"></line><line x1="20" y1="12" x2="20" y2="3"></line>
            <line x1="1" y1="14" x2="7" y2="14"></line><line x1="9" y1="8" x2="15" y2="8"></line>
            <line x1="17" y1="16" x2="23" y2="16"></line>
          </svg>
      </div>

      <div id="filter-scroll">
          <div class="filter-chip active" onclick="applyFilter('all', this)">All</div>
          <div class="filter-chip" onclick="applyFilter('native', this)">Native</div>
          <div class="filter-chip" onclick="applyFilter('flowering', this)">Flowering</div>
          <div class="filter-chip" onclick="applyFilter('fruit', this)">Edible/Fruit</div>
          <div class="filter-chip" onclick="applyFilter('poi', this)">Points of Interest</div>
      </div>
  </div>

  <div id="discovery-modal">
    <img id="disc-img" src="" />
    <h2>New Discovery!</h2>
    <p>You found <b id="disc-name"></b><br>Added to your Eco-Dex.</p>
    <button id="discovery-btn" onclick="closeDiscovery()">Awesome!</button>
  </div>

  <div id="info-card">
      <div class="card-header">
          <img id="card-img" class="card-img" src="" />
          <div id="card-badge"></div>
          <div class="card-close" onclick="closeCard()">✕</div>
      </div>
      <div class="card-body">
          <h2 id="card-title" class="card-title"></h2>
          <p id="card-subtitle" class="card-subtitle"></p>
      </div>
  </div>

  <div id="search-container"><div id="search-wrapper"><div id="search-btn" onclick="openSearch()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" style="width:20px;height:20px;"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg></div><input type="text" id="search-input" placeholder="Find a tree or place..." onkeyup="handleSearch(this.value)" /><div id="search-close" onclick="closeSearch(event)">✕</div></div><div id="search-results"></div></div>

  <div id="recenter-btn" onclick="toggleMapMode()">
    <svg id="recenter-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <polygon points="3 11 22 2 13 21 11 13 3 11"></polygon>
    </svg>
  </div>
  
  <div id="distance-float"></div>

  <div id="legend-container">
    <div id="main-toggle-btn" onclick="toggleMainLegend(event)">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2E5A38" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>
    </div>
    <div id="legend-content">
      <div class="legend-group">
        <div class="group-header" id="btn-tree" onclick="toggleGroup('tree-list', event)">
          <span id="lbl-tree">Trees</span><span>▼</span>
        </div>
        <div id="tree-list" class="group-list"></div>
      </div>
      <div class="legend-group">
        <div class="group-header" id="btn-poi" onclick="toggleGroup('poi-list', event)">
          <span id="lbl-poi">POI</span><span>▼</span>
        </div>
        <div id="poi-list" class="group-list"></div>
      </div>
    </div>
  </div>

  <script>
    // 1. SETUP MAP
    const PARK_CENTER = [14.199561, 120.884109];
    const IMAGE_BOUNDS = [[14.201767606223763, 120.88183865322827], [14.197356171015500, 120.8863796877879]];
    const IMAGE_URL = 'https://ztnxzxiwywocesmgzkum.supabase.co/storage/v1/object/public/trees/';

    // We use standard CRS (EPSG3857) because you are using real GPS coordinates
    const boundsObj = L.latLngBounds(IMAGE_BOUNDS);
    const maxBounds = boundsObj.pad(0.01); 

    var map = L.map('map', { 
        center: PARK_CENTER, 
        zoom: 9, 
        minZoom: 16.51, 
        maxZoom: 22, 
        zoomControl: false, 
        attributionControl: false, 
        maxBounds: maxBounds, 
        maxBoundsViscosity: 1.0 
    });

    const localMapUri = "${mapImageUri}"; 
    
    var layer = L.imageOverlay(localMapUri, IMAGE_BOUNDS, { opacity: 1, zIndex: 1, interactive: false }).addTo(map);
    
    // Cluster Setup
    var markersCluster = L.markerClusterGroup({
        showCoverageOnHover: false, zoomToBoundsOnClick: false, spiderfyOnMaxZoom: true, removeOutsideVisibleBounds: false, chunkedLoading: true,
        iconCreateFunction: function(cluster) { return L.divIcon({ html: '<div>' + cluster.getChildCount() + '</div>', className: 'marker-cluster-custom', iconSize: L.point(40, 40) }); }
    });
    map.addLayer(markersCluster);

    // 2. DATA LOAD
    const trees = ${JSON.stringify(trees)};
    const pois = ${JSON.stringify(pois)};
    const markers = {}; 

    // --- UTILITIES ---
    function getDistanceFromLatLonInM(lat1, lon1, lat2, lon2) {
        var R = 6371; 
        var dLat = deg2rad(lat2-lat1);  
        var dLon = deg2rad(lon2-lon1); 
        var a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLon/2) * Math.sin(dLon/2); 
        var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
        return R * c * 1000;
    }
    function deg2rad(deg) { return deg * (Math.PI/180); }

    function clusterLocations(locations, thresholdMeters) {
        if (!locations || locations.length === 0) return [];
        var groups = [];
        var visited = new Array(locations.length).fill(false);
        for (var i = 0; i < locations.length; i++) {
            if (visited[i]) continue;
            var group = { lat: locations[i].lat, lng: locations[i].lng, count: 1 };
            visited[i] = true;
            for (var j = i + 1; j < locations.length; j++) {
                if (!visited[j]) {
                    var dist = getDistanceFromLatLonInM(locations[i].lat, locations[i].lng, locations[j].lat, locations[j].lng);
                    if (dist <= thresholdMeters) { group.count++; visited[j] = true; }
                }
            }
            groups.push(group);
        }
        return groups;
    }

    // --- MAP MODE LOGIC ---
    var mapMode = 0; 
    var mapEl = document.getElementById('map'); 
    var btn = document.getElementById('recenter-btn');
    var btnIcon = document.getElementById('recenter-icon');

    function toggleMapMode() { 
        mapMode = (mapMode + 1) % 3; 
        updateMapModeUI(); 
        if (mapMode === 1 || mapMode === 2) recenterMap(); 
        if (mapMode !== 2) { mapEl.style.transform = 'rotate(0deg)'; } 
    }

    function updateMapModeUI() { 
        btn.className = ''; 
        if (mapMode === 0) {
            btnIcon.innerHTML = '<polygon points="3 11 22 2 13 21 11 13 3 11"></polygon>';
        } else if (mapMode === 1) {
            btn.classList.add('active'); 
            btnIcon.innerHTML = '<circle cx="12" cy="12" r="10"></circle><line x1="12" y1="2" x2="12" y2="22"></line><line x1="2" y1="12" x2="22" y2="12"></line>';
        } else if (mapMode === 2) {
            btn.classList.add('compass'); 
            btnIcon.innerHTML = '<polygon points="12 2 15 9 22 12 15 15 12 22 9 15 2 12 9 9 12 2"></polygon>';
        }
    }
    map.on('dragstart', function() { if (mapMode !== 0) { mapMode = 0; updateMapModeUI(); mapEl.style.transform = 'rotate(0deg)'; } });

    // --- ECO-DEX ---
    var unlockedIds = [];
    try { var saved = localStorage.getItem('ecodex_unlocked'); if (saved) unlockedIds = JSON.parse(saved); } catch(e) {}
    var lockedItems = [];
    function isUnlocked(id) { return unlockedIds.includes(id); }
    
    function unlockItem(id, name, imgPath) { 
        if (isUnlocked(id)) return; 
        unlockedIds.push(id); 
        localStorage.setItem('ecodex_unlocked', JSON.stringify(unlockedIds)); 
        if (markers[id]) {
            markers[id].forEach(m => { var el = m.getElement(); if (el) { el.classList.remove('marker-locked'); el.classList.add('marker-unlocked'); } });
        }
        var legItem = document.getElementById('item-' + id); if (legItem) legItem.classList.remove('locked'); 
        updateCounts(); 
        var fullImg = imgPath ? (IMAGE_URL + imgPath) : ''; 
        document.getElementById('disc-img').src = fullImg || 'https://via.placeholder.com/80'; 
        document.getElementById('disc-name').innerText = name; 
        document.getElementById('discovery-modal').classList.add('show'); 
    }
    function closeDiscovery() { document.getElementById('discovery-modal').classList.remove('show'); }
    function updateCounts() { var tTotal = trees.length; var pTotal = pois.length; var tFound = trees.filter(function(t) { return isUnlocked('t-'+t.id); }).length; var pFound = pois.filter(function(p) { return isUnlocked('p-'+p.id); }).length; document.getElementById('lbl-tree').innerText = 'Trees (' + tFound + '/' + tTotal + ')'; document.getElementById('lbl-poi').innerText = 'POI (' + pFound + '/' + pTotal + ')'; }

    // --- CARDS (UPDATED FOR NEW DESIGN) ---
    var activeItem = null;
    function openCard(item, type) { 
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'STOP_AUDIO' }));
        activeItem = item; 
        
        var imgUrl = type === 'tree' ? item.image_path : item.image; 
        var title = type === 'tree' ? item.common_name : item.name; 
        var subtitle = type === 'tree' ? item.scientific_name : 'Park Landmark'; 
        
        // Setup Dynamic Overlapping Badge
        var badgeText = type === 'tree' ? '🌿 Native Species' : '📍 Point of Interest';
        var badgeColor = type === 'tree' ? '#10b981' : '#3b82f6';
        
        document.getElementById('card-img').src = imgUrl ? (IMAGE_URL + imgUrl) : 'https://via.placeholder.com/400x300'; 
        document.getElementById('card-title').innerText = title; 
        document.getElementById('card-subtitle').innerText = subtitle; 
        
        var badgeEl = document.getElementById('card-badge');
        if(badgeEl) {
            badgeEl.innerText = badgeText;
            badgeEl.style.background = badgeColor;
            badgeEl.style.boxShadow = '0 4px 15px ' + badgeColor + '80';
        }

        document.getElementById('info-card').classList.add('active'); 
    }
    function closeCard() { 
        document.getElementById('info-card').classList.remove('active'); 
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'STOP_AUDIO' })); 
    }

    // --- MARKERS ---
    const treeSvg = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 22h20"/><path d="M12 2v20"/><path d="M17 7A5 5 0 0 0 7 7"/><path d="M12 7v15"/></svg>';
    const poiSvg = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="10" r="3"/><path d="M12 21.7C17.3 17 20 13 20 10a8 8 0 1 0-16 0c0 3 2.7 7 8 11.7z"/></svg>';

    function getAvatarIcon(color, svg, imagePath, isLocked, count) { 
        let innerHtml = imagePath 
            ? '<img src="' + IMAGE_URL + imagePath + '" style="width:100%; height:100%; object-fit:cover; border-radius:50%; display:block;" />' 
            : '<div style="display:flex; align-items:center; justify-content:center; width:100%; height:100%;">' + svg + '</div>'; 
        var extraClass = isLocked ? 'marker-locked' : 'marker-unlocked'; 
        var badgeHtml = (count && count > 1) ? '<div class="indicator-badge"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg></div>' : '';
        return L.divIcon({ 
            html: '<div class="custom-avatar-wrapper" style="position:relative; width:48px; height:48px;">' +
                  '<div class="avatar-inner" style="background:white; border:3px solid ' + color + '; border-radius:50%; width:30px; height:30px; overflow:hidden; box-shadow:0 4px 12px rgba(0,0,0,0.4); display:flex; align-items:center; justify-content:center; position:absolute; bottom:0; left:50%; transform:translateX(-50%);">' + innerHtml + '</div>' +
                  badgeHtml + 
                  '</div>', 
            className: 'custom-avatar-marker ' + extraClass, 
            iconSize: [48, 48], iconAnchor: [24, 48], popupAnchor: [0, -48] 
        }); 
    }

    function addMarker(item, type, lat, lng, count) { 
        const id = (type === 'tree' ? 't-' : 'p-') + item.id; 
        const color = type === 'tree' ? '#10b981' : '#3b82f6'; 
        const svg = type === 'tree' ? treeSvg : poiSvg; 
        const img = type === 'tree' ? item.image_path : item.image; 
        var unlocked = isUnlocked(id); 
        if (!unlocked) { lockedItems.push({ id: id, lat: lat, lng: lng, name: (type === 'tree' ? item.common_name : item.name), img: img }); } 
        const icon = getAvatarIcon(color, svg, img, !unlocked, count); 
        const marker = L.marker([lat, lng], {icon: icon}); 
        marker.on('click', function() { openCard(item, type); }); 
        markersCluster.addLayer(marker); 
        if (!markers[id]) markers[id] = [];
        markers[id].push(marker);
    }

    function loadMarkers() {
        const treeList = document.getElementById('tree-list');
        const poiList = document.getElementById('poi-list');
        trees.forEach(t => { 
            var id = 't-' + t.id;
            var rawLocations = (t.locations && t.locations.length > 0) ? t.locations : (t.latitude ? [{lat: t.latitude, lng: t.longitude}] : []);
            clusterLocations(rawLocations, 20).forEach(loc => addMarker(t, 'tree', loc.lat, loc.lng, loc.count));
            var div = document.createElement('div'); div.className = 'legend-item ' + (isUnlocked(id) ? '' : 'locked'); div.id = 'item-' + id; div.onclick = () => toggleItem(id, 'tree'); div.innerHTML = '<div class="legend-icon">' + (t.image_path ? '<img src="' + IMAGE_URL + t.image_path + '" />' : treeSvg) + '</div> ' + t.common_name; treeList.appendChild(div); 
        });
        pois.forEach(p => { 
            var id = 'p-' + p.id; 
            var rawLocations = (p.locations && p.locations.length > 0) ? p.locations : (p.latitude ? [{lat: p.latitude, lng: p.longitude}] : []);
            rawLocations.forEach(loc => addMarker(p, 'poi', loc.lat, loc.lng, 1));
            var div = document.createElement('div'); div.className = 'legend-item ' + (isUnlocked(id) ? '' : 'locked'); div.id = 'item-' + id; div.onclick = () => toggleItem(id, 'poi'); div.innerHTML = '<div class="legend-icon">' + (p.image ? '<img src="' + IMAGE_URL + p.image + '" />' : poiSvg) + '</div> ' + p.name; poiList.appendChild(div); 
        });
        updateCounts();
    }
    
    function toggleItem(id, type) { 
        const el = document.getElementById('item-' + id); 
        if (markers[id] && markers[id].length > 0) { 
            const isVisible = markersCluster.hasLayer(markers[id][0]);
            if (isVisible) { markers[id].forEach(m => markersCluster.removeLayer(m)); el.classList.add('hidden'); } 
            else { markers[id].forEach(m => markersCluster.addLayer(m)); el.classList.remove('hidden'); }
        } 
    }

    // --- SEARCH & FILTER & EXTRAS ---
    function toggleMainLegend(e) { if(e) e.stopPropagation(); const content = document.getElementById('legend-content'); if (content.classList.contains('visible')) { content.classList.remove('visible'); document.getElementById('tree-list').classList.remove('open'); document.getElementById('poi-list').classList.remove('open'); } else { content.classList.add('visible'); } }
    function toggleGroup(listId, e) { if(e) e.stopPropagation(); document.getElementById(listId).classList.toggle('open'); }
    function applyFilter(category, btn) {
        document.querySelectorAll('.filter-chip').forEach(function(c) { c.classList.remove('active'); }); btn.classList.add('active'); markersCluster.clearLayers();
        trees.forEach(function(t) { var id = 't-' + t.id; var show = false; var uses = (t.local_uses || '').toLowerCase(); var season = (t.flowering_season || '').toLowerCase(); if (category === 'all') show = true; else if (category === 'native' && t.native_to_ph) show = true; else if (category === 'endangered' && (t.conservation_status || '').toLowerCase().includes('endangered')) show = true; else if (category === 'flowering' && season && season !== 'none') show = true; else if (category === 'medicinal' && (uses.includes('medicine') || uses.includes('medicinal'))) show = true; else if (category === 'fruit' && (uses.includes('fruit') || uses.includes('food'))) show = true; if (category === 'poi') show = false; if (markers[id] && show) markers[id].forEach(m => markersCluster.addLayer(m)); });
        pois.forEach(function(p) { var id = 'p-' + p.id; var show = false; if (category === 'all' || category === 'poi') show = true; if (['native', 'endangered', 'flowering', 'medicinal', 'fruit'].includes(category)) show = false; if (markers[id] && show) markers[id].forEach(m => markersCluster.addLayer(m)); });
    }
    function toggleFilterMenu() { var w = document.getElementById('filter-wrapper'); var b = document.getElementById('filter-btn'); if (w.classList.contains('active')) { w.classList.remove('active'); b.classList.remove('open'); } else { w.classList.add('active'); b.classList.add('open'); } }
    function openSearch() { document.getElementById('search-wrapper').classList.add('expanded'); document.getElementById('search-input').focus(); }
    function closeSearch(e) { if(e) e.stopPropagation(); document.getElementById('search-wrapper').classList.remove('expanded'); document.getElementById('search-input').value = ''; document.getElementById('search-results').style.display = 'none'; }
    function handleSearch(query) { var results = document.getElementById('search-results'); results.innerHTML = ''; if (!query || query.length < 2) { results.style.display = 'none'; return; } var lower = query.toLowerCase(); var matches = [...trees.map(t=>({...t,type:'tree'})), ...pois.map(p=>({...p,type:'poi'}))].filter(i => (i.type==='tree'?i.common_name:i.name).toLowerCase().includes(lower)); if (matches.length > 0) { results.style.display = 'flex'; matches.slice(0,5).forEach(m => { var div = document.createElement('div'); div.className = 'search-item'; var name = m.type === 'tree' ? m.common_name : m.name; var img = m.type==='tree'?m.image_path:m.image; div.innerHTML = (img?'<img src="'+IMAGE_URL+img+'"/>':'<div style="width:24px;height:24px;background:#eee;border-radius:50%"></div>') + '<span>' + name + '</span>'; div.onclick = function() { var id = (m.type==='tree'?'t-':'p-')+m.id; if(markers[id]) markersCluster.zoomToShowLayer(markers[id][0], function() { openCard(m, m.type); }); closeSearch(); }; results.appendChild(div); }); } else { results.style.display = 'none'; } }
    
   // --- USER LOCATION & NAVIGATION ---
    var guideLine = null; 
    var guideTargetLatLng = null; 
    var guideTargetName = ""; 
    var pendingGuideRequest = null; 

    const distanceFloat = document.getElementById('distance-float');

    // Clear line on map click
    map.on('click', function() { 
        closeSearch(); 
        closeCard(); 
        if (guideLine) { 
            map.removeLayer(guideLine); 
            guideLine = null; 
            distanceFloat.style.display = 'none'; 
            window.__guidelineDismissed = true; 
            pendingGuideRequest = null; 
        } 
    });

    function drawGuideLine(targetLat, targetLng, name) { 
        if (!userMarker) { 
            pendingGuideRequest = { lat: targetLat, lng: targetLng, name: name };
            distanceFloat.innerHTML = "<span>Waiting for GPS...</span>" + name; 
            distanceFloat.style.display = 'block'; 
            return; 
        } 

        if (guideLine) map.removeLayer(guideLine); 
        window.__guidelineDismissed = false; 
        pendingGuideRequest = null; 

        guideTargetLatLng = L.latLng(targetLat, targetLng); 
        guideTargetName = name; 
        var userLatLng = userMarker.getLatLng(); 
        var dist = userLatLng.distanceTo(guideTargetLatLng); 
        
        updateFloat(dist, false); 
        
        guideLine = L.polyline([userLatLng, guideTargetLatLng], { 
            color: '#FFD700', 
            weight: 5, 
            opacity: 0.9, 
            dashArray: '10, 15', 
            lineCap: 'round', 
            className: 'guide-line-anim' 
        }).addTo(map); 
        
        distanceFloat.style.display = 'block'; 
    }

    function updateFloat(dist, isArrived) { 
        if (isArrived) { 
            distanceFloat.className = 'arrived'; 
            distanceFloat.innerHTML = '<span>You have arrived at</span>' + guideTargetName; 
        } else { 
            distanceFloat.className = ''; 
            distanceFloat.innerHTML = '<span>Distance to ' + guideTargetName + '</span>' + Math.round(dist) + ' meters'; 
        } 
    }

    var userMarker = null;
    var userIcon = L.divIcon({ className: '', html: '<div class="user-marker-container"><div id="user-cone" class="user-view-cone"></div><div class="user-dot"></div></div>', iconSize: [40, 40], iconAnchor: [20, 20] });

    function recenterMap() { 
        if (userMarker) { 
            map.flyTo(userMarker.getLatLng(), 18, { animate: true, duration: 1.5 }); 
        } 
    }

    window.updateUserLocation = function(lat, lng) {
        var newLatLng = L.latLng(lat, lng);
        
        if (!userMarker) { 
            userMarker = L.marker(newLatLng, { icon: userIcon, zIndexOffset: 1000 }).addTo(map); 
            map.panTo(newLatLng); 
            
            if (pendingGuideRequest) {
                drawGuideLine(pendingGuideRequest.lat, pendingGuideRequest.lng, pendingGuideRequest.name);
            }
        } else { 
            userMarker.setLatLng(newLatLng); 
            
            if (!window.__lockMapToTarget && (mapMode === 1 || mapMode === 2)) { 
                map.panTo(newLatLng, { animate: true }); 
            }
            
            if (!window.__guidelineDismissed && guideLine && guideTargetLatLng) {
                guideLine.setLatLngs([newLatLng, guideTargetLatLng]);
                var dist = newLatLng.distanceTo(guideTargetLatLng);
                if (dist < 15) { 
                    guideLine.setStyle({ color: '#00FF00', dashArray: null }); 
                    updateFloat(dist, true); 
                } else { 
                    guideLine.setStyle({ color: '#FFD700', dashArray: '10, 15' }); 
                    updateFloat(dist, false); 
                }
            }
            
            lockedItems.forEach(function(item) { 
                if (!isUnlocked(item.id)) { 
                    var dist = newLatLng.distanceTo(L.latLng(item.lat, item.lng)); 
                    if (dist < 25) { 
                        unlockItem(item.id, item.name, item.img); 
                    } 
                } 
            });
        }
    };

    window.updateUserHeading = function(heading) { 
        var cone = document.getElementById('user-cone'); 
        if (cone) cone.style.transform = 'translateX(-50%) rotate(' + heading + 'deg)'; 
        if (mapMode === 2) { 
            mapEl.style.transform = 'rotate(' + (-heading) + 'deg)'; 
        } 
    };
    
    loadMarkers();
    window.__lockMapToTarget = false;
  </script>
</body>
</html>
`;