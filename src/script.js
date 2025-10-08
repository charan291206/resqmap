const btn = document.getElementById('dropdown-btn');
const content = document.getElementById('dropdown-content');
const closeDropdown = document.getElementById('close-dropdown');
const sidebar = document.getElementById('left-sidebar');
const closeSidebar = document.getElementById('close-sidebar');
const sidebarArrow = document.getElementById('sidebar-arrow');
const addMarkerBtn = document.getElementById('add-marker-btn');
const markerTable = document.getElementById('marker-table').getElementsByTagName('tbody')[0];
const btn2 = document.getElementById('dropdown-btn2');
const closeBottomBar = document.getElementById('close-bottom-bar');
const bottomBar = document.querySelector('.bottom-bar');

// Dropdown toggle
if (btn && content) {
  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    content.classList.toggle('show');
  });
}

// Close dropdown on close (X) button click
if (closeDropdown && content) {
  closeDropdown.addEventListener('click', function (e) {
    e.stopPropagation();
    content.classList.remove('show');
  });
}

// Prevent dropdown from closing when clicking inside
if (content) {
  content.addEventListener('click', function (e) {
    e.stopPropagation();
  });
}

// Sidebar open/close
function openSidebar() {
  sidebar?.classList.add('open');
}
function closeSidebarFn() {
  sidebar?.classList.remove('open');
}

if (sidebar && closeSidebar) {
  closeSidebar.addEventListener('click', function (e) {
    e.stopPropagation(); 
    closeSidebarFn();    
  });
}

if (sidebarArrow) {
  sidebarArrow.addEventListener('click', openSidebar);
}

// --- Marker logic ---
let addMarkerMode = false;
let markers = [];

// map functionality
const map = L.map('map').setView([20.5937, 78.9629], 5); // India

const baseLayers = {
  OpenStreetMap: L.tileLayer(
    'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    {}
  ),
  Satellite: L.tileLayer(
    'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    {}
  ),
  Biking: L.tileLayer(
    'https://tile.thunderforest.com/cycle/{z}/{x}/{y}.png?apikey=78ddd35bda4b4580a5f1a9cb613416b2',
    {}
  ),
  'Public Transport': L.tileLayer(
    'https://tile.thunderforest.com/transport/{z}/{x}/{y}.png?apikey=78ddd35bda4b4580a5f1a9cb613416b2',
    {}
  ),
};

L.control.layers(baseLayers).addTo(map);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap contributors',
}).addTo(map);

// marker addition mode

if (addMarkerBtn) {
  addMarkerBtn.addEventListener('click', function () {
    addMarkerMode = true;
    addMarkerBtn.textContent = "Click on map to add marker...";
    addMarkerBtn.disabled = true;
    map.getContainer().style.cursor = "crosshair";
  });
}

map.on('click', function (e) {
  if (!addMarkerMode) {
    // Optionally close sidebar on map click
    if (sidebar.classList.contains('open')) {
      closeSidebarFn();
    }
    return;
  }
  const lat = e.latlng.lat;
  const lng = e.latlng.lng;
  const defaultName = `Marker ${markers.length + 1}`;
  const defaultRadiusKm = 1; //1km

  // Create marker and circle (convert km to meters for Leaflet)
  const marker = L.marker([lat, lng], { draggable: false }).addTo(map);
  const circle = L.circle([lat, lng], { radius: defaultRadiusKm * 1000, color: '#BBDCE5', fillOpacity: 0.2 }).addTo(map);

  marker.bindPopup(`<b>${defaultName}</b><br>Lat: ${lat.toFixed(5)}<br>Lng: ${lng.toFixed(5)}<br>Radius: ${defaultRadiusKm} km`).openPopup();

  markers.push({ marker, circle, name: defaultName, lat, lng, radius: defaultRadiusKm });

  addMarkerToTable(markers.length - 1);

  // Reset add marker mode
  addMarkerMode = false;
  addMarkerBtn.textContent = "Add Marker";
  addMarkerBtn.disabled = false;
  map.getContainer().style.cursor = "";
});

// Add marker info to table
function addMarkerToTable(idx) {
  const m = markers[idx];
  const row = markerTable.insertRow();
  row.setAttribute('data-idx', idx);

  // Name cell (editable)
  const nameCell = row.insertCell();
  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.value = m.name;
  nameInput.addEventListener('change', function () {
    m.name = nameInput.value;
    m.marker.setPopupContent(`<b>${m.name}</b><br>Lat: ${m.lat.toFixed(5)}<br>Lng: ${m.lng.toFixed(5)}<br>Radius: ${m.radius} km`);
  });
  nameCell.appendChild(nameInput);

  // Lat cell (readonly)
  const latCell = row.insertCell();
  latCell.textContent = m.lat.toFixed(5);

  // Lng cell (readonly)
  const lngCell = row.insertCell();
  lngCell.textContent = m.lng.toFixed(5);

  // Radius cell (editable, in km)
  const radiusCell = row.insertCell();
  const radiusInput = document.createElement('input');
  radiusInput.type = 'number';
  radiusInput.min = 0.001;
  radiusInput.step = 0.001;
  radiusInput.value = m.radius;
  radiusInput.addEventListener('change', function () {
    const val = parseFloat(radiusInput.value);
    if (!isNaN(val) && val > 0) {
      m.radius = val;
      m.circle.setRadius(val * 1000); // Convert km to meters for Leaflet
      m.marker.setPopupContent(`<b>${m.name}</b><br>Lat: ${m.lat.toFixed(5)}<br>Lng: ${m.lng.toFixed(5)}<br>Radius: ${m.radius} km`);
    }
  });
  radiusCell.appendChild(radiusInput);

  // Delete cell
  const deleteCell = row.insertCell();
  const deleteBtn = document.createElement('button');
  deleteBtn.textContent = 'Delete';
  deleteBtn.classList.add('delete-marker-btn');
  deleteBtn.addEventListener('click', function () {
    // Find the correct row and marker index
    const rowIdx = Array.from(markerTable.rows).indexOf(row);
    if (rowIdx > -1) {
      markers[rowIdx].marker.remove();
      markers[rowIdx].circle.remove();
      markers.splice(rowIdx, 1);
      markerTable.deleteRow(rowIdx);
    }
  });
  deleteCell.appendChild(deleteBtn);

  // Bind popup open on marker click (keep updated)
  m.marker.on('click', function () {
    m.marker.setPopupContent(`<b>${m.name}</b><br>Lat: ${m.lat.toFixed(5)}<br>Lng: ${m.lng.toFixed(5)}<br>Radius: ${m.radius} km`);
    m.marker.openPopup();
  });
}

// Close sidebar if open on map click (but don't close dropdown on small screens)
map.on('click', function () {
  if (sidebar.classList.contains('open')) {
    closeSidebarFn();
  }
});

// Create dropdown for DB markers
let dbMarkerDropdown = document.createElement('div');
dbMarkerDropdown.className = 'dropdown-content';
dbMarkerDropdown.id = 'db-marker-dropdown';
dbMarkerDropdown.style.display = 'none';
document.querySelector('.bottom-bar').appendChild(dbMarkerDropdown);

let dbMarkersLayer = L.layerGroup().addTo(map);

// Set initial button text
btn2.textContent = "Show DB Markers";

let dbMarkersVisible = false;

btn2.addEventListener('click', async function () {
    if (!dbMarkersVisible) {
        // Show DB markers and dropdown
        dbMarkerDropdown.style.display = 'block';
        content.classList.remove('show'); // Hide other dropdown
        dbMarkersLayer.clearLayers();

        // Fetch markers from server
        const res = await fetch('/api/all-markers');
        const data = await res.json();

        // Create table
        dbMarkerDropdown.innerHTML = '';
        if (!data.length) {
            dbMarkerDropdown.innerHTML = '<p>No database markers found.</p>';
        } else {
            const table = document.createElement('table');
            table.className = 'db-marker-table';
            const thead = document.createElement('thead');
            thead.innerHTML = `
                <tr>
                    <th>Marker Name</th>
                    <th>Latitude</th>
                    <th>Longitude</th>
                    <th>Source</th>
                    <th>Alert</th>
                </tr>
            `;
            table.appendChild(thead);

            const tbody = document.createElement('tbody');
            data.forEach((row, i) => {
                const lat = row.lat || row.latitude;
                const lng = row.lon || row.lng || row.longitude;
                const name = row.name || row.title || row.type || row.id || `Marker ${i+1}`;
                const source = row.source;

                // Add marker to map
                const marker = L.marker([lat, lng]).addTo(dbMarkersLayer);
                marker.bindPopup(`<b>${name}</b><br>Lat: ${lat}<br>Lng: ${lng}<br>Source: ${source}`);

                // Table row
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${name}</td>
                    <td>${lat}</td>
                    <td>${lng}</td>
                    <td>${source}</td>
                    <td><button class="alert-btn" data-idx="${i}">Alert</button></td>
                `;
                tbody.appendChild(tr);
            });
            table.appendChild(tbody);
            dbMarkerDropdown.appendChild(table);

            // Alert buttons
            const alertButtons = document.querySelectorAll('.alert-btn');
            alertButtons.forEach(btn => {
                btn.addEventListener('click', function () {
                    const idx = this.dataset.idx;
                    const marker = dbMarkers[idx];
                    if (marker) {
                        // Trigger alert for the marker
                        alert(`Alert for ${marker.name}`);
                    }
                });
            });
        }
        btn2.textContent = "Remove DB Markers";
        dbMarkersVisible = true;
    } else {
        // Hide DB markers and dropdown  
        dbMarkerDropdown.style.display = 'none';
        dbMarkersLayer.clearLayers();
        btn2.textContent = "Show DB Markers";
        dbMarkersVisible = false;
    }
});

// Hide dropdown and markers if clicking elsewhere
// document.addEventListener('click', function (e) {
//     if (!btn2.contains(e.target) && !dbMarkerDropdown.contains(e.target)) {
//         dbMarkerDropdown.style.display = 'none';
//         dbMarkersLayer.clearLayers();
//         btn2.textContent = "Show DB Markers";
//         dbMarkersVisible = false;
//     }
// });

if (closeBottomBar && bottomBar) {
    closeBottomBar.addEventListener('click', function (e) {
        e.stopPropagation();
        bottomBar.classList.add('closed');
    });
}


  // const dataCell = row.insertCell();
  // const dataBtn = document.createElement('button');
  // dataBtn.textContent = 'Data';
  // dataBtn.classList.add('data-marker-btn');
  // dataBtn.addEventListener('click', async function () {
  //   try {
  //     const res = await fetch('/api/markers-in-radius', {
  //       method: 'POST',
  //       headers: { 'Content-Type': 'application/json' },
  //       body: JSON.stringify({
  //         lat: m.lat,
  //         lng: m.lng,
  //         radius: m.radius
  //       })
  //     });
  //     const nearbyData = await res.json();

  //     // Build HTML for bottom bar
  //     let html = `<h3 style="text-align:center">Markers within ${m.radius} km</h3>`;
  //     if (!nearbyData.length) {
  //       html += `<p>No markers found in this radius.</p>`;
  //     } else {
  //       html += `<div style="max-height:200px;overflow-y:auto;padding:10px;">`;
  //       nearbyData.forEach((d, i) => {
  //         const lat = d.lat || d.latitude;
  //         const lng = d.lon || d.lng || d.longitude;
  //         html += `
  //           <div style="margin-bottom:8px;cursor:pointer" class="fetched-marker" data-lat="${lat}" data-lng="${lng}">
  //             <b style="color:#4CAF50">Name:</b> ${d.name || d.type || d.id || 'Unknown'}<br>
  //             <b>Lat:</b> ${lat}, <b>Lng:</b> ${lng}<br>
  //             <b>Source:</b> ${d.source}<hr>
  //           </div>`;
  //       });
  //       html += `</div>`;
  //     }

  //     // Put HTML into bottom bar
  //     bottomBar.classList.remove('closed');
  //     bottomBar.querySelector('#dropdown-content').innerHTML = html;

  //     // Add click events to pan map to marker
  //     document.querySelectorAll('.fetched-marker').forEach(el => {
  //       el.addEventListener('click', () => {
  //         const lat = parseFloat(el.dataset.lat);
  //         const lng = parseFloat(el.dataset.lng);
  //         map.panTo([lat, lng]);
  //         L.popup()
  //           .setLatLng([lat, lng])
  //           .setContent(el.innerHTML)
  //           .openOn(map);
  //       });
  //     });

  //   } catch (err) {
  //     console.error('Error fetching markers in radius:', err);
  //   }
  // });
  // dataCell.appendChild(dataBtn);