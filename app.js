// app.js - ClientFlow SPA Application Logic

// Application State
let state = {
    clients: [],
    filters: {
        search: '',
        staff: '',
        delivery: ''
    },
    activeView: 'dashboard',
    editingId: null,
    maps: {
        regMap: null,
        regMarker: null,
        modalMap: null,
        modalMarker: null
    },
    logo: {
        companyName: 'NATIONAL',
        companySubtitle: 'STEEL DOORS & WINDOWS',
        customLogoUrl: '',
        aspectRatio: 1.0,
        scale: 1.0
    }
};

let tempLogoUrl = '';
let tempLogoAspectRatio = 1.0;
let tempLogoScale = 1.0;

// Default Staff List (if needed to add custom staff in the future)
const defaultStaff = ["Ajmal", "Shafi", "Niyas", "Fawas", "Admin"];

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    // Load clients from localStorage
    loadClientsFromStorage();
    
    // Load logo settings
    loadLogoSettings();
    applyLogoSettings();
    
    // Check if we have incoming location link imports from customers
    checkUrlImportParams();
    
    // Set default view
    switchView('dashboard');
    
    // Initialize Theme
    initTheme();
    
    // Setup Date defaults
    setDefaultDates();

    // Setup input listeners for filtering
    setupFilterListeners();
    
    // Initial Icons Render
    lucide.createIcons();
});

// ==========================================
// VIEW ROUTING & NAVIGATION
// ==========================================
function switchView(viewName, isEdit = false) {
    state.activeView = viewName;
    
    // Update active navbar state
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    
    const activeNavLink = document.getElementById(`nav-${viewName}`);
    if (activeNavLink) activeNavLink.classList.add('active');
    
    // Toggle active view panel
    document.querySelectorAll('.view-panel').forEach(panel => {
        panel.classList.remove('active');
    });
    
    const activePanel = document.getElementById(`view-${viewName}`);
    if (activePanel) activePanel.classList.add('active');
    
    // Perform view-specific initializations
    if (viewName === 'dashboard') {
        renderDashboard();
    } else if (viewName === 'registration') {
        if (!isEdit) {
            resetForm();
            prepareNewForm();
        }
        
        // Always make sure map is initialized on registration view entry
        const latVal = document.getElementById('lat').value;
        const lngVal = document.getElementById('lng').value;
        if (latVal && lngVal) {
            initRegistrationMap(parseFloat(latVal), parseFloat(lngVal), true);
        } else {
            // Default center Kochi Kerala without marker initially
            initRegistrationMap(9.9816, 76.2999, false);
        }
    }
    
    // Refresh Lucide icons
    lucide.createIcons();
}

// ==========================================
// DATA PERSISTENCE (LocalStorage CRUD)
// ==========================================
function loadClientsFromStorage() {
    try {
        const stored = localStorage.getItem('clientflow_clients');
        state.clients = stored ? JSON.parse(stored) : getSampleData();
    } catch (e) {
        showToast('Error reading storage. Initializing empty list.', 'error');
        state.clients = [];
    }
}

function saveClientsToStorage() {
    try {
        localStorage.setItem('clientflow_clients', JSON.stringify(state.clients));
    } catch (e) {
        showToast('Error saving data to browser memory.', 'error');
    }
}

// Get sample data to make the app look stunning on first run
function getSampleData() {
    return [
        {
            clientId: "NMF03",
            clientName: "Mohammed Shareef",
            companyName: "Zenith Software Labs",
            phoneNumber: "+91 9446738210",
            assignedStaff: "Ajmal",
            address: "42/A Coastal Highway, Marine Lines",
            city: "Kochi",
            district: "Ernakulam",
            state: "Kerala",
            pinCode: "682011",
            registrationDate: "2026-06-10",
            deliveryDate: "2026-06-17",
            availabilityTime: "10:00 AM - 4:00 PM",
            product: "Steel Door Double Leaf",
            qty: 2,
            latitude: "9.9312",
            longitude: "76.2673"
        },
        {
            clientId: "NMF02",
            clientName: "Fathima Nahan",
            companyName: "",
            phoneNumber: "+91 9845231092",
            assignedStaff: "Shafi",
            address: "Hill View Heights, Phase 3, Kakkanad",
            city: "Kochi",
            district: "Ernakulam",
            state: "Kerala",
            pinCode: "682030",
            registrationDate: "2026-06-11",
            deliveryDate: "2026-06-15",
            availabilityTime: "9:00 AM - 6:00 PM",
            product: "Aluminium Frame Window",
            qty: 5,
            latitude: "9.9816",
            longitude: "76.3298"
        },
        {
            clientId: "NMF01",
            clientName: "Karthik Nair",
            companyName: "Nair & Associates",
            phoneNumber: "+91 8129037411",
            assignedStaff: "Niyas",
            address: "Opp. Town Hall, MG Road",
            city: "Trivandrum",
            district: "Trivandrum",
            state: "Kerala",
            pinCode: "695001",
            registrationDate: "2026-06-08",
            deliveryDate: "2026-06-12",
            availabilityTime: "11:00 AM - 5:00 PM",
            product: "Standard Steel Door",
            qty: 1,
            latitude: "8.5241",
            longitude: "76.9366"
        }
    ];
}

// ==========================================
// THEME SWITCHER
// ==========================================
function initTheme() {
    const themeToggle = document.getElementById('theme-toggle');
    const themeIcon = document.getElementById('theme-icon');
    
    // Check saved theme or default to light
    const savedTheme = localStorage.getItem('clientflow_theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
    
    themeToggle.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('clientflow_theme', newTheme);
        updateThemeIcon(newTheme);
        showToast(`Theme switched to ${newTheme} mode!`, 'info');
    });
}

function updateThemeIcon(theme) {
    const themeIcon = document.getElementById('theme-icon');
    if (theme === 'dark') {
        themeIcon.setAttribute('data-lucide', 'sun');
    } else {
        themeIcon.setAttribute('data-lucide', 'moon');
    }
    lucide.createIcons();
}

// ==========================================
// FORM PREPARATION & UTILITIES
// ==========================================
function generateClientId() {
    const pattern = /^NMF(\d+)$/;
    let maxNum = 0;
    
    if (state && state.clients) {
        state.clients.forEach(client => {
            if (client.clientId) {
                const match = String(client.clientId).trim().match(pattern);
                if (match) {
                    const num = parseInt(match[1], 10);
                    if (num > maxNum) {
                        maxNum = num;
                    }
                }
            }
        });
    }
    
    const nextNum = maxNum === 0 ? 1 : maxNum + 1;
    const padded = String(nextNum).padStart(2, '0');
    return `NMF${padded}`;
}

function setDefaultDates() {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    
    const deliveryDate = new Date();
    deliveryDate.setDate(today.getDate() + 7);
    const deliveryStr = deliveryDate.toISOString().split('T')[0];
    
    document.getElementById('reg-date').value = todayStr;
    document.getElementById('delivery-date').value = deliveryStr;
}

function prepareNewForm() {
    state.editingId = null;
    document.getElementById('form-mode').value = 'create';
    document.getElementById('form-view-title').textContent = 'Client Registration';
    document.getElementById('submit-btn').textContent = 'Register Client';
    
    const newId = generateClientId();
    document.getElementById('client-id').value = newId;
    document.getElementById('client-id-text').textContent = newId;
    
    setDefaultDates();
    clearLocation();
}

function resetForm() {
    document.getElementById('client-form').reset();
    document.getElementById('client-id').value = '';
    document.getElementById('client-id-text').textContent = 'Auto Generate';
    document.getElementById('product-qty').value = '1';
    clearLocation();
}

function cancelForm() {
    resetForm();
    state.editingId = null;
    switchView('dashboard');
}

// ==========================================
// GEOLOCATION & MAP INTEGRATION
// ==========================================
function getLocation() {
    const geoStatus = document.getElementById('geo-status');
    geoStatus.textContent = "Requesting permission...";
    
    if (!navigator.geolocation) {
        showToast('Geolocation is not supported by your browser.', 'error');
        geoStatus.textContent = "Not supported.";
        return;
    }
    
    const options = {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 0
    };
    
    navigator.geolocation.getCurrentPosition(
        (position) => {
            const lat = position.coords.latitude.toFixed(6);
            const lng = position.coords.longitude.toFixed(6);
            
            document.getElementById('lat').value = lat;
            document.getElementById('lng').value = lng;
            geoStatus.textContent = "Coordinates fetched successfully.";
            
            document.getElementById('clear-coords-btn').style.display = 'inline-flex';
            
            // Initialize or update Leaflet map with a marker
            initRegistrationMap(parseFloat(lat), parseFloat(lng), true);
            showToast('Current coordinates loaded successfully!', 'success');
        },
        (error) => {
            let errorMsg = "Unable to fetch location.";
            switch(error.code) {
                case error.PERMISSION_DENIED:
                    errorMsg = "Location access denied by user.";
                    break;
                case error.POSITION_UNAVAILABLE:
                    errorMsg = "Location information unavailable.";
                    break;
                case error.TIMEOUT:
                    errorMsg = "Location request timed out.";
                    break;
            }
            geoStatus.textContent = "Error: " + errorMsg;
            showToast(errorMsg, 'error');
        },
        options
    );
}

function clearLocation() {
    document.getElementById('lat').value = '';
    document.getElementById('lng').value = '';
    document.getElementById('geo-status').textContent = '';
    document.getElementById('clear-coords-btn').style.display = 'none';
    
    const searchInput = document.getElementById('map-search-input');
    if (searchInput) searchInput.value = '';
    
    const pasteInput = document.getElementById('location-paste-input');
    if (pasteInput) pasteInput.value = '';
    
    if (state.maps.regMap && state.maps.regMarker) {
        state.maps.regMap.removeLayer(state.maps.regMarker);
        state.maps.regMarker = null;
    }
}

function handleLocationPaste(value) {
    if (!value.trim()) return;
    
    const coords = parseLocationString(value);
    
    if (coords) {
        document.getElementById('lat').value = coords.lat.toFixed(6);
        document.getElementById('lng').value = coords.lng.toFixed(6);
        document.getElementById('clear-coords-btn').style.display = 'inline-flex';
        
        // Update the Leaflet Map
        initRegistrationMap(coords.lat, coords.lng, true);
        
        showToast('Coordinates successfully parsed and pinned!', 'success');
        document.getElementById('geo-status').textContent = `Parsed: Lat ${coords.lat.toFixed(4)}, Lng ${coords.lng.toFixed(4)}`;
    } else {
        if (value.length > 15) {
            document.getElementById('geo-status').textContent = "Format not recognized. Try standard coordinates (e.g. 9.9816, 76.2999).";
        }
    }
}

function parseLocationString(text) {
    // 1. Try to match standard "lat, lng" format
    const commaMatch = text.match(/(-?\d+\.\d+)\s*[,;\s]\s*(-?\d+\.\d+)/);
    if (commaMatch) {
        return { lat: parseFloat(commaMatch[1]), lng: parseFloat(commaMatch[2]) };
    }
    
    // 2. Try to match URL-like query parameters
    const latMatch = text.match(/(?:latitude|lat)[:=\s]+(-?\d+\.\d+)/i);
    const lngMatch = text.match(/(?:longitude|lng)[:=\s]+(-?\d+\.\d+)/i);
    if (latMatch && lngMatch) {
        return { lat: parseFloat(latMatch[1]), lng: parseFloat(lngMatch[2]) };
    }
    
    // 3. Look for any two decimal numbers in the text (like in google maps URL /@lat,lng)
    const decimals = text.match(/-?\d+\.\d+/g);
    if (decimals && decimals.length >= 2) {
        return { lat: parseFloat(decimals[0]), lng: parseFloat(decimals[1]) };
    }
    
    return null;
}

function initRegistrationMap(lat, lng, hasMarker = true) {
    // If map already exists, just center it and update marker position
    if (state.maps.regMap) {
        setTimeout(() => {
            state.maps.regMap.invalidateSize();
            state.maps.regMap.setView([lat, lng], 13);
            
            if (hasMarker) {
                if (state.maps.regMarker) {
                    state.maps.regMarker.setLatLng([lat, lng]);
                } else {
                    state.maps.regMarker = L.marker([lat, lng], { draggable: true }).addTo(state.maps.regMap);
                    setupMarkerDragListener(state.maps.regMarker);
                }
            } else {
                if (state.maps.regMarker) {
                    state.maps.regMap.removeLayer(state.maps.regMarker);
                    state.maps.regMarker = null;
                }
            }
        }, 100);
        return;
    }
    
    // Create map
    setTimeout(() => {
        state.maps.regMap = L.map('reg-map').setView([lat, lng], 13);
        
        // Add OpenStreetMap tiles
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '© OpenStreetMap contributors'
        }).addTo(state.maps.regMap);
        
        if (hasMarker) {
            // Add Draggable Marker
            state.maps.regMarker = L.marker([lat, lng], { draggable: true }).addTo(state.maps.regMap);
            setupMarkerDragListener(state.maps.regMarker);
        }
        
        // Add Map Click Listener to re-position/add marker
        state.maps.regMap.on('click', (e) => {
            const clickedLat = e.latlng.lat.toFixed(6);
            const clickedLng = e.latlng.lng.toFixed(6);
            
            document.getElementById('lat').value = clickedLat;
            document.getElementById('lng').value = clickedLng;
            document.getElementById('clear-coords-btn').style.display = 'inline-flex';
            
            if (state.maps.regMarker) {
                state.maps.regMarker.setLatLng(e.latlng);
            } else {
                state.maps.regMarker = L.marker(e.latlng, { draggable: true }).addTo(state.maps.regMap);
                setupMarkerDragListener(state.maps.regMarker);
            }
            showToast('Marker moved to selected spot.', 'info');
        });
        
        // Fix Leaflet container size issues
        state.maps.regMap.invalidateSize();
    }, 150);
}

function setupMarkerDragListener(marker) {
    marker.on('dragend', () => {
        const pos = marker.getLatLng();
        document.getElementById('lat').value = pos.lat.toFixed(6);
        document.getElementById('lng').value = pos.lng.toFixed(6);
        document.getElementById('clear-coords-btn').style.display = 'inline-flex';
        showToast('Coordinates updated via pin drag!', 'info');
    });
}

async function searchMapLocation() {
    const query = document.getElementById('map-search-input').value.trim();
    if (!query) {
        showToast('Please enter a location to search.', 'warning');
        return;
    }
    
    const status = document.getElementById('geo-status');
    status.textContent = 'Searching location...';
    
    try {
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`);
        const data = await response.json();
        
        if (data && data.length > 0) {
            const lat = parseFloat(data[0].lat);
            const lng = parseFloat(data[0].lon);
            
            document.getElementById('lat').value = lat.toFixed(6);
            document.getElementById('lng').value = lng.toFixed(6);
            document.getElementById('clear-coords-btn').style.display = 'inline-flex';
            status.textContent = `Pinned: ${data[0].display_name.split(',')[0]}`;
            
            initRegistrationMap(lat, lng, true);
            showToast('Location found and pinned!', 'success');
        } else {
            status.textContent = 'Location not found.';
            showToast('Location not found. Try a different place name.', 'error');
        }
    } catch (error) {
        status.textContent = 'Search failed.';
        showToast('Failed to contact location search service.', 'error');
    }
}

// Location request link helper
function buildShareLocationUrl(clientId, clientName, clientPhone) {
    const origin = window.location.origin + window.location.pathname.replace(/\/[^\/]*$/, '');
    return `${origin}/customer-location.html?clientId=${encodeURIComponent(clientId)}&clientName=${encodeURIComponent(clientName)}&ownerPhone=${encodeURIComponent(clientPhone)}&ownerHost=${encodeURIComponent(window.location.origin + window.location.pathname)}`;
}

function buildShareLocationMessage() {
    return `Dear Sir/Madam,

Greetings from *National Steel Windows and Doors*.

To proceed with your order smoothly, kindly share the following delivery details:

* 📍 Delivery Location
* 🏠 Full Delivery Address
* 🏙️ City
* 📮 PIN Code

Please send the above information at your earliest convenience.

Thank you for choosing *National Steel Windows and Doors*.

*Regards,*
*National Steel Windows and Doors*

-----------------------------------

പ്രിയ സാർ/മാഡം,

*National Steel Windows and Doors*-ൽ നിന്നുള്ള ആശംസകൾ.

നിങ്ങളുടെ ഓർഡർ സുഗമമായി മുന്നോട്ട് കൊണ്ടുപോകുന്നതിനായി, ദയവായി താഴെ പറയുന്ന ഡെലിവറി വിവരങ്ങൾ പങ്കുവെക്കണമെന്നു അഭ്യർത്ഥിക്കുന്നു:

* 📍 ഡെലിവറി ലൊക്കേഷൻ
* 🏠 പൂർണ്ണമായ ഡെലിവറി വിലാസം
* 🏙️ നഗരം (City)
* 📮 പിൻകോഡ് (PIN Code)

ദയവായി മുകളിൽ പറഞ്ഞ വിവരങ്ങൾ എത്രയും വേഗം ഞങ്ങൾക്ക് അയച്ചുതരുക.

*National Steel Windows and Doors* തിരഞ്ഞെടുക്കിയതിന് നന്ദി.

*ആദരപൂർവ്വം,*
*National Steel Windows and Doors*`;
}

function generateShareLink() {
    const clientId = document.getElementById('client-id').value;
    const clientName = document.getElementById('client-name').value.trim() || 'Customer';
    const clientPhone = document.getElementById('phone-number').value.trim() || '';
    
    const shareUrl = buildShareLocationUrl(clientId, clientName, clientPhone);
    
    // Copy link to clipboard
    navigator.clipboard.writeText(shareUrl).then(() => {
        showToast('Location request link copied to clipboard!', 'success');
        
        // Construct WhatsApp link
        const messageText = buildShareLocationMessage(shareUrl);
        const cleanPhone = clientPhone.replace(/\D/g, '');
        let whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(messageText)}`;
        if (cleanPhone) {
            whatsappUrl = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(messageText)}`;
        }
        
        if (confirm('Location request link copied to clipboard!\n\nWould you like to send it to the customer via WhatsApp now?')) {
            window.open(whatsappUrl, '_blank');
        }
    }).catch(() => {
        showToast('Failed to copy link. Link: ' + shareUrl, 'error');
    });
}

function checkUrlImportParams() {
    const urlParams = new URLSearchParams(window.location.search);
    const importId = urlParams.get('importId');
    const importLat = urlParams.get('importLat');
    const importLng = urlParams.get('importLng');
    
    if (importId && importLat && importLng) {
        // Look up client
        const clientIndex = state.clients.findIndex(c => c.clientId === importId);
        
        if (clientIndex !== -1) {
            // Update client coordinate details
            state.clients[clientIndex].latitude = importLat;
            state.clients[clientIndex].longitude = importLng;
            saveClientsToStorage();
            
            showToast(`Location updated for client: ${state.clients[clientIndex].clientName}!`, 'success');
            renderDashboard();
        } else {
            // Form fallback (owner clicked link while filling out registration)
            const currentFormId = document.getElementById('client-id').value;
            // Or if form is already initialized
            document.getElementById('lat').value = importLat;
            document.getElementById('lng').value = importLng;
            document.getElementById('clear-coords-btn').style.display = 'inline-flex';
            
            // Re-render registration map if active
            switchView('registration', true);
            showToast(`Coordinates auto-filled in registration form!`, 'success');
        }
        
        // Clean URL parameters
        const cleanUrl = window.location.origin + window.location.pathname;
        window.history.replaceState({}, document.title, cleanUrl);
    }
}

// ==========================================
// CLIENT REGISTRATION & UPDATE FORM SUBMIT
// ==========================================
function handleFormSubmit(event) {
    event.preventDefault();
    
    const formMode = document.getElementById('form-mode').value;
    const clientId = document.getElementById('client-id').value;
    const clientName = document.getElementById('client-name').value.trim();
    const companyName = document.getElementById('company-name').value.trim();
    const phoneNumber = document.getElementById('phone-number').value.trim();
    const assignedStaff = document.getElementById('assigned-staff').value;
    const address = document.getElementById('address').value.trim();
    const city = document.getElementById('city').value.trim();
    const district = document.getElementById('district').value.trim();
    const stateVal = document.getElementById('state').value.trim();
    const pinCode = document.getElementById('pin-code').value.trim();
    const registrationDate = document.getElementById('reg-date').value;
    const deliveryDate = document.getElementById('delivery-date').value;
    const availabilityTime = document.getElementById('availability-time').value.trim();
    const product = document.getElementById('product-name').value.trim();
    const qty = document.getElementById('product-qty').value;
    const latitude = document.getElementById('lat').value;
    const longitude = document.getElementById('lng').value;
    
    // Basic Custom Validation
    if (!clientName || !phoneNumber) {
        showToast('Please fill in all required fields.', 'error');
        return;
    }

    if (registrationDate && deliveryDate && new Date(deliveryDate) < new Date(registrationDate)) {
        showToast('Expected Delivery Date cannot be before Registration Date.', 'error');
        return;
    }
    
    const clientData = {
        clientId,
        clientName,
        companyName,
        phoneNumber,
        assignedStaff,
        address,
        city,
        district,
        state: stateVal,
        pinCode,
        registrationDate,
        deliveryDate,
        availabilityTime,
        product,
        qty: qty ? parseInt(qty) : 1,
        latitude,
        longitude
    };
    
    if (formMode === 'create') {
        // Double check for duplicate ID just in case
        if (state.clients.some(c => c.clientId === clientId)) {
            clientData.clientId = generateClientId(); // re-generate
        }
        state.clients.unshift(clientData);
        showToast('Client registered successfully!', 'success');
    } else {
        // Edit mode
        const index = state.clients.findIndex(c => c.clientId === state.editingId);
        if (index !== -1) {
            state.clients[index] = clientData;
            showToast('Client details updated successfully!', 'success');
        } else {
            showToast('Error updating details. Client not found.', 'error');
            return;
        }
    }
    
    saveClientsToStorage();
    state.editingId = null;
    resetForm();
    switchView('dashboard');
}

// ==========================================
// DASHBOARD VIEW & RENDERING
// ==========================================
function setupFilterListeners() {
    document.getElementById('search-input').addEventListener('input', (e) => {
        state.filters.search = e.target.value.toLowerCase().trim();
        renderDashboard();
    });
    
    document.getElementById('filter-staff').addEventListener('change', (e) => {
        state.filters.staff = e.target.value;
        renderDashboard();
    });
    
    document.getElementById('filter-delivery').addEventListener('change', (e) => {
        state.filters.delivery = e.target.value;
        renderDashboard();
    });
}

function clearFilters() {
    document.getElementById('search-input').value = '';
    document.getElementById('filter-staff').value = '';
    document.getElementById('filter-delivery').value = '';
    
    state.filters.search = '';
    state.filters.staff = '';
    state.filters.delivery = '';
    
    renderDashboard();
    showToast('Filters cleared.', 'info');
}

function getFilteredClients() {
    return state.clients.filter(client => {
        // Text Search Filter
        const searchMatches = !state.filters.search || 
            client.clientName.toLowerCase().includes(state.filters.search) ||
            client.clientId.toLowerCase().includes(state.filters.search) ||
            (client.companyName && client.companyName.toLowerCase().includes(state.filters.search)) ||
            (client.product && client.product.toLowerCase().includes(state.filters.search)) ||
            (client.city && client.city.toLowerCase().includes(state.filters.search)) ||
            (client.district && client.district.toLowerCase().includes(state.filters.search));
            
        // Staff Filter
        const staffMatches = !state.filters.staff || client.assignedStaff === state.filters.staff;
        
        // Delivery Date filter
        let deliveryMatches = true;
        if (state.filters.delivery) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            
            const clientDelDate = client.deliveryDate ? new Date(client.deliveryDate) : null;
            if (clientDelDate) {
                clientDelDate.setHours(0, 0, 0, 0);
            }
            
            if (state.filters.delivery === 'today') {
                deliveryMatches = clientDelDate && clientDelDate.getTime() === today.getTime();
            } else if (state.filters.delivery === 'week') {
                const nextWeek = new Date(today);
                nextWeek.setDate(today.getDate() + 7);
                deliveryMatches = clientDelDate && clientDelDate >= today && clientDelDate <= nextWeek;
            } else if (state.filters.delivery === 'overdue') {
                deliveryMatches = clientDelDate && clientDelDate < today;
            }
        }
        
        return searchMatches && staffMatches && deliveryMatches;
    });
}

function renderDashboard() {
    // Update Stats counters based on ALL data
    updateStatsGrid();
    
    const filtered = getFilteredClients();
    const listContainer = document.getElementById('clients-list');
    const emptyState = document.getElementById('empty-state');
    const table = document.getElementById('clients-table');
    
    listContainer.innerHTML = '';
    
    if (filtered.length === 0) {
        table.style.display = 'none';
        emptyState.style.display = 'flex';
        return;
    }
    
    table.style.display = 'table';
    emptyState.style.display = 'none';
    
    filtered.forEach(client => {
        const tr = document.createElement('tr');
        
        // Format dates
        const formattedRegDate = formatDateString(client.registrationDate);
        const formattedDeliveryDate = formatDateString(client.deliveryDate);
        
        const companyStr = client.companyName ? `<span class="client-company">${escapeHtml(client.companyName)}</span>` : '';
        const cityStateStr = (client.city || client.state) ? 
            `${escapeHtml(client.city)}${client.city && client.state ? ', ' : ''}${escapeHtml(client.state)}` : '-';
        const productQtyStr = client.product ? 
            `<div class="product-qty-cell"><span style="font-weight: 500;">${escapeHtml(client.product)}</span><span class="badge" style="margin-left: 6px; padding: 1px 4px; font-size: 0.75rem; background: var(--bg-tertiary);">${client.qty || 1}</span></div>` : '-';
        
        tr.innerHTML = `
            <td><code style="font-weight: 700; color: var(--accent);">${escapeHtml(client.clientId)}</code></td>
            <td>
                <div class="client-name-cell">
                    <span style="font-weight: 600;">${escapeHtml(client.clientName)}</span>
                    ${companyStr}
                </div>
            </td>
            <td><a href="tel:${client.phoneNumber}" style="color: var(--text-primary); text-decoration: none; font-size: 0.9rem;">${escapeHtml(client.phoneNumber)}</a></td>
            <td>${productQtyStr}</td>
            <td>${client.assignedStaff ? `<span class="badge badge-staff"><i data-lucide="user" style="width: 12px; height: 12px; margin-right: 4px;"></i>${escapeHtml(client.assignedStaff)}</span>` : '<span style="color: var(--text-muted);">Unassigned</span>'}</td>
            <td>${cityStateStr}</td>
            <td><span class="badge badge-date"><i data-lucide="calendar" style="width: 12px; height: 12px; margin-right: 4px;"></i>${formattedDeliveryDate || '-'}</span></td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-outline btn-sm" onclick="viewClientDetails('${client.clientId}')" title="View details & Map">
                        <i data-lucide="eye" style="width: 14px; height: 14px;"></i>
                    </button>
                    <button class="btn btn-secondary btn-sm" onclick="exportClientToPDFById('${client.clientId}')" title="Export Client PDF">
                        <i data-lucide="file-text" style="width: 14px; height: 14px;"></i>
                    </button>
                    <button class="btn btn-outline btn-sm" onclick="shareLocationRequestById('${client.clientId}')" title="Request Customer Location" style="border-color: var(--accent); color: var(--accent);">
                        <i data-lucide="share-2" style="width: 14px; height: 14px;"></i>
                    </button>
                    <button class="btn btn-secondary btn-sm" onclick="editClient('${client.clientId}')" title="Edit details">
                        <i data-lucide="edit-3" style="width: 14px; height: 14px;"></i>
                    </button>
                    <button class="btn btn-danger btn-sm" onclick="confirmDeleteClient('${client.clientId}')" title="Delete client">
                        <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
                    </button>
                </div>
            </td>
        `;
        listContainer.appendChild(tr);
    });
    
    // Refresh Icons inside Table
    lucide.createIcons();
}

function updateStatsGrid() {
    const totalClients = state.clients.length;
    
    // Deliveries next 7 days
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const nextWeek = new Date(today);
    nextWeek.setDate(today.getDate() + 7);
    
    const upcomingDeliveries = state.clients.filter(c => {
        if (!c.deliveryDate) return false;
        const d = new Date(c.deliveryDate);
        d.setHours(0, 0, 0, 0);
        return d >= today && d <= nextWeek;
    }).length;
    
    // Active Staff Count (Unique staff with at least 1 client assigned)
    const staffSet = new Set();
    state.clients.forEach(c => {
        if (c.assignedStaff) staffSet.add(c.assignedStaff);
    });
    const activeStaff = staffSet.size;
    
    // Mapped Clients (having both lat and lng)
    const mappedClients = state.clients.filter(c => c.latitude && c.longitude).length;
    
    document.getElementById('stat-total-clients').textContent = totalClients;
    document.getElementById('stat-upcoming-deliveries').textContent = upcomingDeliveries;
    document.getElementById('stat-active-staff').textContent = activeStaff;
    document.getElementById('stat-mapped-clients').textContent = mappedClients;
}

// ==========================================
// CLIENT OPERATIONS & DETAILS VIEW
// ==========================================
function viewClientDetails(clientId) {
    const client = state.clients.find(c => c.clientId === clientId);
    if (!client) {
        showToast('Client details not found.', 'error');
        return;
    }
    
    // Populate text details
    document.getElementById('detail-id').textContent = client.clientId;
    document.getElementById('detail-name').textContent = client.clientName;
    document.getElementById('detail-company').textContent = client.companyName || '-';
    document.getElementById('detail-phone').textContent = client.phoneNumber;
    document.getElementById('detail-staff').textContent = client.assignedStaff || 'Unassigned';
    document.getElementById('detail-product').textContent = client.product || '-';
    document.getElementById('detail-qty').textContent = client.qty || '1';
    document.getElementById('detail-availability').textContent = client.availabilityTime || '-';
    document.getElementById('detail-address').textContent = client.address || '-';
    
    const cityState = (client.city || client.state) ? `${client.city || ''} ${client.state || ''}`.trim() : '-';
    document.getElementById('detail-city-state').textContent = cityState;
    
    const distPin = (client.district || client.pinCode) ? `${client.district || ''} ${client.pinCode || ''}`.trim() : '-';
    document.getElementById('detail-district-pin').textContent = distPin;
    
    document.getElementById('detail-reg-date').textContent = formatDateString(client.registrationDate) || '-';
    document.getElementById('detail-delivery-date').textContent = formatDateString(client.deliveryDate) || '-';
    
    // Handle map section
    const mapSection = document.getElementById('detail-map-section');
    const noMapSection = document.getElementById('detail-no-map-section');
    
    if (client.latitude && client.longitude) {
        mapSection.style.display = 'block';
        noMapSection.style.display = 'none';
        document.getElementById('detail-lat').textContent = client.latitude;
        document.getElementById('detail-lng').textContent = client.longitude;
        
        // Render map in modal
        initModalMap(parseFloat(client.latitude), parseFloat(client.longitude), client.clientName);
    } else {
        mapSection.style.display = 'none';
        noMapSection.style.display = 'block';
        
        if (state.maps.modalMap) {
            state.maps.modalMap.remove();
            state.maps.modalMap = null;
            state.maps.modalMarker = null;
        }
        
        // Configure Request button inside modal
        const requestBtn = document.getElementById('modal-request-loc-btn');
        requestBtn.onclick = () => {
            const shareUrl = buildShareLocationUrl(client.clientId, client.clientName, client.phoneNumber);
            
            navigator.clipboard.writeText(shareUrl).then(() => {
                showToast('Request link copied to clipboard!', 'success');
                
                const messageText = buildShareLocationMessage(shareUrl);
                const cleanPhone = client.phoneNumber.replace(/\D/g, '');
                let whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(messageText)}`;
                if (cleanPhone) {
                    whatsappUrl = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(messageText)}`;
                }
                
                if (confirm('Location collection link copied to clipboard!\n\nWould you like to send it to the customer via WhatsApp now?')) {
                    window.open(whatsappUrl, '_blank');
                }
            }).catch(() => {
                showToast('Failed to copy link.', 'error');
            });
        };
    }
    
    // Configure PDF export button inside modal
    const pdfBtn = document.getElementById('modal-pdf-btn');
    pdfBtn.onclick = () => {
        exportClientToPDF(client);
    };

    // Configure Edit button inside modal
    const editBtn = document.getElementById('modal-edit-btn');
    editBtn.onclick = () => {
        closeModal();
        editClient(client.clientId);
    };
    
    // Reveal Modal Overlay
    document.getElementById('detail-modal').classList.add('active');
}

function initModalMap(lat, lng, clientName) {
    // Timeout gives animation a moment to finish so sizing works
    setTimeout(() => {
        if (state.maps.modalMap) {
            state.maps.modalMap.remove();
            state.maps.modalMap = null;
        }
        
        state.maps.modalMap = L.map('modal-map').setView([lat, lng], 14);
        
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '© OpenStreetMap contributors'
        }).addTo(state.maps.modalMap);
        
        state.maps.modalMarker = L.marker([lat, lng]).addTo(state.maps.modalMap);
        state.maps.modalMarker.bindPopup(`<b>${escapeHtml(clientName)}</b><br>Delivery Coordinates`).openPopup();
        
        state.maps.modalMap.invalidateSize();
    }, 310); // slightly longer than CSS modal transition
}

function closeModal() {
    document.getElementById('detail-modal').classList.remove('active');
    
    // Clean up map resources
    if (state.maps.modalMap) {
        state.maps.modalMap.remove();
        state.maps.modalMap = null;
        state.maps.modalMarker = null;
    }
}

function closeModalOnOverlay(e) {
    if (e.target.id === 'detail-modal') {
        closeModal();
    }
}

function editClient(clientId) {
    const client = state.clients.find(c => c.clientId === clientId);
    if (!client) {
        showToast('Client details not found.', 'error');
        return;
    }
    
    state.editingId = clientId;
    document.getElementById('form-mode').value = 'edit';
    document.getElementById('form-view-title').textContent = 'Edit Client Details';
    document.getElementById('submit-btn').textContent = 'Save Client Changes';
    
    // Populate form elements
    document.getElementById('client-id').value = client.clientId;
    document.getElementById('client-id-text').textContent = client.clientId;
    document.getElementById('client-name').value = client.clientName;
    document.getElementById('company-name').value = client.companyName || '';
    document.getElementById('phone-number').value = client.phoneNumber;
    document.getElementById('assigned-staff').value = client.assignedStaff || '';
    document.getElementById('product-name').value = client.product || '';
    document.getElementById('product-qty').value = client.qty || '1';
    document.getElementById('address').value = client.address || '';
    document.getElementById('city').value = client.city || '';
    document.getElementById('district').value = client.district || '';
    document.getElementById('state').value = client.state || '';
    document.getElementById('pin-code').value = client.pinCode || '';
    document.getElementById('reg-date').value = client.registrationDate || '';
    document.getElementById('delivery-date').value = client.deliveryDate || '';
    document.getElementById('availability-time').value = client.availabilityTime || '';
    
    // Location values
    if (client.latitude && client.longitude) {
        document.getElementById('lat').value = client.latitude;
        document.getElementById('lng').value = client.longitude;
        document.getElementById('clear-coords-btn').style.display = 'inline-flex';
    } else {
        clearLocation();
    }
    
    switchView('registration', true);
}

function confirmDeleteClient(clientId) {
    const client = state.clients.find(c => c.clientId === clientId);
    if (!client) return;
    
    if (confirm(`Are you sure you want to delete client "${client.clientName}" (${client.clientId})?`)) {
        state.clients = state.clients.filter(c => c.clientId !== clientId);
        saveClientsToStorage();
        renderDashboard();
        showToast('Client deleted successfully.', 'success');
    }
}

// ==========================================
// DATA EXPORT UTILITIES (CSV / JSON)
// ==========================================
function exportData(format) {
    if (state.clients.length === 0) {
        showToast('No clients registered to export.', 'warning');
        return;
    }
    
    if (format === 'pdf') {
        exportToPDF();
        return;
    }
    
    let content = '';
    let filename = `clientflow_export_${new Date().toISOString().slice(0, 10)}`;
    let mimeType = '';
    
    if (format === 'json') {
        content = JSON.stringify(state.clients, null, 2);
        filename += '.json';
        mimeType = 'application/json';
    } else if (format === 'csv') {
        const headers = [
            'Client ID', 'Client Name', 'Company Name', 'Phone Number', 
            'Product Name', 'Quantity',
            'Assigned Staff', 'Address', 'City', 'District', 'State', 
            'PIN Code', 'Registration Date', 'Expected Delivery Date', 
            'Availability Time', 'Latitude', 'Longitude'
        ];
        
        const rows = state.clients.map(c => [
            c.clientId,
            c.clientName,
            c.companyName || '',
            c.phoneNumber,
            c.product || '',
            c.qty || 1,
            c.assignedStaff || '',
            c.address || '',
            c.city || '',
            c.district || '',
            c.state || '',
            c.pinCode || '',
            c.registrationDate || '',
            c.deliveryDate || '',
            c.availabilityTime || '',
            c.latitude || '',
            c.longitude || ''
        ]);
        
        // Escape content
        const csvContent = [
        headers.join(','),
            ...rows.map(r => r.map(val => {
                const clean = String(val).replace(/"/g, '""');
                return clean.includes(',') || clean.includes('\n') || clean.includes('"') ? `"${clean}"` : clean;
            }).join(','))
        ].join('\n');
        
        content = csvContent;
        filename += '.csv';
        mimeType = 'text/csv';
    }
    
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    
    // Clean up
    setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }, 100);
    
    showToast(`Data exported as ${format.toUpperCase()} successfully!`, 'success');
}

function drawDefaultHeaderLogo(doc, startX, startY) {
    // Left vertical stem (Black)
    doc.setFillColor(0, 0, 0);
    doc.rect(startX, startY, 4.5, 18, 'F');
    
    // Left diagonal down-right (Black)
    doc.triangle(startX + 4.5, startY, startX + 12.6, startY + 18, startX + 8.1, startY + 18, 'F');
    doc.triangle(startX + 4.5, startY, startX + 8.1, startY + 18, startX + 4.5, startY + 8.4, 'F');
    
    // Right stylized M (Blue - #1e4ab3)
    doc.setFillColor(30, 74, 179);
    
    // Right vertical stem (Blue)
    doc.rect(startX + 14.4, startY, 3.6, 18, 'F');
    
    // Right diagonal left arm (Blue)
    doc.triangle(startX + 6.0, startY, startX + 9.6, startY, startX + 12.0, startY + 9.6, 'F');
    doc.triangle(startX + 6.0, startY, startX + 12.0, startY + 9.6, startX + 12.0, startY + 12.6, 'F');
    
    // Right diagonal right arm (Blue)
    doc.triangle(startX + 12.0, startY + 9.6, startX + 14.4, startY, startX + 14.4, startY + 5.4, 'F');
    // Triangle R2: (60, 52) -> (68, 38) -> (60, 62)
    doc.triangle(startX + 12.0, startY + 9.6, startX + 14.4, startY + 5.4, startX + 12.0, startY + 12.6, 'F');
}

function exportToPDF() {
    try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({
            orientation: 'landscape',
            unit: 'mm',
            format: 'a4'
        });
        
        // Add Header Brand & Title (Clean White background)
        doc.setFillColor(255, 255, 255);
        doc.rect(0, 0, 297, 40, 'F');
        
        // Draw Logo Emblem
        const startY = state.logo.customLogoUrl ? 5 : 10;
        const logoInfo = drawHeaderLogo(doc, 15, startY);
        const textStartX = 15 + logoInfo.width + 4;
        
        if (!state.logo.customLogoUrl) {
            // Brand Name Text
            doc.setTextColor(37, 82, 190); // Royal Blue
            doc.setFont('Helvetica', 'bold');
            doc.setFontSize(22);
            doc.text((state.logo.companyName || "NATIONAL").toUpperCase(), textStartX, 19);
            
            // Black badge bar for Subtitle
            const subtitleText = state.logo.companySubtitle ? `  ${state.logo.companySubtitle.toUpperCase().trim()}  ` : '';
            if (subtitleText) {
                doc.setFont('Helvetica', 'bold');
                doc.setFontSize(8);
                const badgeWidth = doc.getTextWidth(subtitleText);
                doc.setFillColor(0, 0, 0);
                doc.rect(textStartX, 22, badgeWidth, 5, 'F');
                doc.setTextColor(255, 255, 255);
                doc.text(subtitleText, textStartX, 25.5);
            }
            
            // Subtitle
            doc.setTextColor(100, 116, 139);
            doc.setFont('Helvetica', 'normal');
            doc.setFontSize(10);
            doc.text("Registered Clients Directory Summary", textStartX, 32);
        } else {
            // Report Title next to the custom logo (vertically centered)
            const logoCenterY = startY + logoInfo.yOffset + (logoInfo.height / 2);
            doc.setTextColor(100, 116, 139);
            doc.setFont('Helvetica', 'normal');
            doc.setFontSize(12);
            doc.text("Registered Clients Directory Summary", textStartX, logoCenterY + 4);
        }
        
        // Metadata on the right
        doc.setTextColor(100, 116, 139);
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(9);
        if (state.logo.customLogoUrl) {
            const logoCenterY = startY + logoInfo.yOffset + (logoInfo.height / 2);
            doc.text(`Total Records: ${state.clients.length}`, 282, logoCenterY - 1.5, { align: 'right' });
            doc.text(`Report Date: ${new Date().toLocaleDateString()}`, 282, logoCenterY + 4.5, { align: 'right' });
        } else {
            doc.text(`Total Records: ${state.clients.length}`, 282, 19, { align: 'right' });
            doc.text(`Report Date: ${new Date().toLocaleDateString()}`, 282, 26, { align: 'right' });
        }
        
        // Thin dividing line
        doc.setDrawColor(226, 232, 240);
        doc.line(15, 38, 282, 38);
        
        // Setup table data
        const headers = [['Client ID', 'Client Name', 'Company Name', 'Phone Number', 'Product & Qty', 'Attender', 'Location Details', 'Delivery Date']];
        const data = state.clients.map(c => [
            c.clientId,
            c.clientName,
            c.companyName || '-',
            c.phoneNumber,
            c.product ? `${c.product} (${c.qty || 1})` : '-',
            c.assignedStaff || '-',
            c.city ? `${c.city}${c.state ? ', ' + c.state : ''}` : '-',
            formatDateString(c.deliveryDate) || '-'
        ]);
        
        doc.autoTable({
            head: headers,
            body: data,
            startY: 45,
            theme: 'striped',
            headStyles: { fillColor: [37, 82, 190], textColor: [255, 255, 255], fontStyle: 'bold' }, // accent blue header
            bodyStyles: { fontSize: 9 },
            columnStyles: {
                0: { fontStyle: 'bold', cellWidth: 35 },
                1: { cellWidth: 40 },
                2: { cellWidth: 30 },
                3: { cellWidth: 30 },
                4: { cellWidth: 40 },
                5: { cellWidth: 20 },
                6: { cellWidth: 40 },
                7: { cellWidth: 30 }
            },
            margin: { left: 15, right: 15 }
        });
        
        // Save file
        const filename = `clientflow_directory_${new Date().toISOString().slice(0, 10)}.pdf`;
        doc.save(filename);
        showToast('Data exported as PDF successfully!', 'success');
    } catch (error) {
        console.error(error);
        showToast('Failed to generate PDF. Make sure dependencies are loaded.', 'error');
    }
}

// ==========================================
// HELPER METHODS
// ==========================================
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconName = 'info';
    if (type === 'success') iconName = 'check-circle';
    if (type === 'error') iconName = 'alert-triangle';
    if (type === 'warning') iconName = 'alert-circle';
    
    toast.innerHTML = `
        <i class="toast-icon" data-lucide="${iconName}"></i>
        <div class="toast-content">${message}</div>
        <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>
    `;
    
    container.appendChild(toast);
    lucide.createIcons();
    
    // Auto remove toast after 3.5 seconds
    setTimeout(() => {
        toast.style.animation = 'fadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) reverse forwards';
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3500);
}

function formatDateString(dateStr) {
    if (!dateStr) return '';
    try {
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        
        // Returns "DD-MMM-YYYY" e.g. "12-Jun-2026"
        const day = String(d.getDate()).padStart(2, '0');
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const month = months[d.getMonth()];
        const year = d.getFullYear();
        return `${day}-${month}-${year}`;
    } catch (e) {
        return dateStr;
    }
}

function escapeHtml(str) {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function exportClientToPDF(client) {
    try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });
        
        // Clean White Header
        doc.setFillColor(255, 255, 255);
        doc.rect(0, 0, 210, 45, 'F');
        
        // Draw Logo Emblem
        const startY = state.logo.customLogoUrl ? 5 : 12;
        const logoInfo = drawHeaderLogo(doc, 20, startY);
        const textStartX = 20 + logoInfo.width + 4;
        
        if (!state.logo.customLogoUrl) {
            // Brand Name Text
            doc.setTextColor(37, 82, 190); // Royal Blue
            doc.setFont('Helvetica', 'bold');
            doc.setFontSize(22);
            doc.text((state.logo.companyName || "NATIONAL").toUpperCase(), textStartX, 21);
            
            // Black badge bar for Subtitle
            const subtitleText = state.logo.companySubtitle ? `  ${state.logo.companySubtitle.toUpperCase().trim()}  ` : '';
            if (subtitleText) {
                doc.setFont('Helvetica', 'bold');
                doc.setFontSize(8.5);
                const badgeWidth = doc.getTextWidth(subtitleText);
                doc.setFillColor(0, 0, 0);
                doc.rect(textStartX, 24, badgeWidth, 5, 'F');
                doc.setTextColor(255, 255, 255);
                doc.text(subtitleText, textStartX, 27.5);
            }
            
            // Subtitle
            doc.setTextColor(100, 116, 139);
            doc.setFont('Helvetica', 'normal');
            doc.setFontSize(9);
            doc.text("Memo & Client Details", textStartX, 34);
            doc.text(`ID: ${client.clientId}`, textStartX, 39);
        } else {
            // Nothing is drawn next to the logo on the left.
            // Everything is stacked on the right side under the generated date.
        }
        
        // Metadata / Timestamp / Title on the right
        doc.setTextColor(100, 116, 139);
        if (state.logo.customLogoUrl) {
            const logoCenterY = startY + logoInfo.yOffset + (logoInfo.height / 2);
            // Stack Generated, Title, and ID right-aligned on the right side
            doc.setFont('Helvetica', 'normal');
            doc.setFontSize(9);
            doc.text(`Generated: ${new Date().toLocaleDateString()}`, 195, logoCenterY - 6.5, { align: 'right' });
            
            doc.setFontSize(11);
            doc.text("Memo & Client Details", 195, logoCenterY + 0.5, { align: 'right' });
            
            doc.setFontSize(9.5);
            doc.text(`ID: ${client.clientId}`, 195, logoCenterY + 7, { align: 'right' });
        } else {
            // Default right-aligned layout
            doc.setFont('Helvetica', 'normal');
            doc.setFontSize(9);
            doc.text(`Generated: ${new Date().toLocaleDateString()}`, 195, 21, { align: 'right' });
        }
        
        // Thin dividing line
        doc.setDrawColor(226, 232, 240);
        doc.line(15, 45, 195, 45);
        
        // Draw content grid
        let y = 60;
        
        const drawSectionHeader = (title) => {
            doc.setFillColor(241, 245, 249);
            doc.rect(15, y - 5, 180, 8, 'F');
            
            doc.setFont('Helvetica', 'bold');
            doc.setFontSize(11);
            doc.setTextColor(15, 23, 42);
            doc.text(title, 20, y);
            y += 10;
        };
        
        const drawField = (label, value, col = 1, nextY = 0) => {
            let x = 20;
            if (col === 2) {
                x = 110;
            }
            
            doc.setFont('Helvetica', 'bold');
            doc.setFontSize(9);
            doc.setTextColor(100, 116, 139); // Slate muted text
            doc.text(label.toUpperCase(), x, y);
            
            doc.setFont('Helvetica', 'normal');
            doc.setFontSize(10);
            doc.setTextColor(15, 23, 42); // Dark primary text
            
            const valStr = value || '-';
            if (col === 'full') {
                const lines = doc.splitTextToSize(valStr, 175);
                doc.text(lines, 20, y + 5);
                if (nextY) {
                    y += nextY;
                } else {
                    y += 5 + (lines.length * 5);
                }
            } else {
                doc.text(valStr, x, y + 5);
                if (nextY) {
                    y += nextY;
                }
            }
        };
        
        // SECTION 1: CUSTOMER PROFILE
        drawSectionHeader("Customer Profile");
        drawField("Client Name", client.clientName, 1);
        drawField("Company Name", client.companyName || 'Not Provided', 2, 12);
        
        drawField("Phone Number", client.phoneNumber, 1);
        drawField("Client Availability", client.availabilityTime || 'Not Specified', 2, 12);
        
        drawField("Ordered Product", client.product || 'Not Specified', 1);
        drawField("Quantity (Qty)", client.qty ? String(client.qty) : '1', 2, 15);
        
        // SECTION 2: ADDRESS & DELIVERY
        drawSectionHeader("Address & Location Details");
        drawField("Street Address", client.address || 'No Address Provided', 'full');
        
        drawField("City", client.city, 1);
        drawField("District", client.district || '-', 2, 12);
        
        drawField("State", client.state, 1);
        drawField("PIN Code", client.pinCode || '-', 2, 15);
        
        // SECTION 3: DELIVERY SCHEDULE
        drawSectionHeader("Delivery & Scheduling");
        drawField("Registration Date", formatDateString(client.registrationDate) || '-', 1);
        drawField("Expected Delivery Date", formatDateString(client.deliveryDate) || '-', 2, 12);
        
        drawField("Assigned Attender / Staff", client.assignedStaff || 'Unassigned', 'full', 15);
        
        // SECTION 4: GEOLOCATION
        drawSectionHeader("Geolocation & Map Details");
        if (client.latitude && client.longitude) {
            drawField("Latitude", client.latitude, 1);
            drawField("Longitude", client.longitude, 2, 12);
            // Clickable Google Maps URL Link
            const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${client.latitude},${client.longitude}`;
            
            doc.setFont('Helvetica', 'bold');
            doc.setFontSize(9);
            doc.setTextColor(100, 116, 139); // Slate muted text
            doc.text("GOOGLE MAPS LINK", 20, y);
            
            doc.setFont('Helvetica', 'normal');
            doc.setFontSize(8.5);
            doc.setTextColor(59, 130, 246); // Electric Blue
            
            const textWidth = doc.getTextWidth(googleMapsUrl);
            doc.text(googleMapsUrl, 20, y + 4.5);
            doc.link(20, y + 1, textWidth, 4.5, { url: googleMapsUrl });
            
            doc.setDrawColor(59, 130, 246);
            doc.line(20, y + 5.5, 20 + textWidth, y + 5.5);
        } else {
            doc.setFont('Helvetica', 'italic');
            doc.setFontSize(10);
            doc.setTextColor(148, 163, 184);
            doc.text("No coordinates have been set for this client.", 20, y);
        }
        
        // Footer branding
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184);
        doc.text("Generated by ClientFlow Manager system.", 15, 285);
        
        // Save client report
        const sanitizedClientName = client.clientName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        doc.save(`clientflow_report_${sanitizedClientName}_${client.clientId}.pdf`);
        showToast(`PDF generated for ${client.clientName}!`, 'success');
        
    } catch (error) {
        console.error(error);
        showToast('Failed to export individual PDF.', 'error');
    }
}

function exportClientToPDFById(clientId) {
    const client = state.clients.find(c => c.clientId === clientId);
    if (client) {
        exportClientToPDF(client);
    } else {
        showToast('Client not found.', 'error');
    }
}

function shareLocationRequestById(clientId) {
    const client = state.clients.find(c => c.clientId === clientId);
    if (client) {
        const shareUrl = buildShareLocationUrl(client.clientId, client.clientName, client.phoneNumber);
        
        navigator.clipboard.writeText(shareUrl).then(() => {
            showToast('Location request link copied to clipboard!', 'success');
            
            const messageText = buildShareLocationMessage(shareUrl);
            const cleanPhone = client.phoneNumber.replace(/\D/g, '');
            let whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(messageText)}`;
            if (cleanPhone) {
                whatsappUrl = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(messageText)}`;
            }
            
            if (confirm('Location request link copied to clipboard!\n\nWould you like to send it to the customer via WhatsApp now?')) {
                window.open(whatsappUrl, '_blank');
            }
        }).catch(() => {
            showToast('Failed to copy link.', 'error');
        });
    } else {
        showToast('Client not found.', 'error');
    }
}

// ==========================================
// BRAND LOGO & NAME EDITING OPTIONS
// ==========================================
function loadLogoSettings() {
    try {
        const stored = localStorage.getItem('clientflow_logo_settings');
        if (stored) {
            const logoData = JSON.parse(stored);
            state.logo.companyName = logoData.companyName || 'NATIONAL';
            state.logo.companySubtitle = logoData.companySubtitle || 'STEEL DOORS & WINDOWS';
            state.logo.customLogoUrl = logoData.customLogoUrl || '';
            state.logo.aspectRatio = logoData.aspectRatio || 1.0;
            state.logo.scale = logoData.scale || 1.0;
            
            // If custom logo exists but aspectRatio is not saved, calculate it now
            if (state.logo.customLogoUrl && !logoData.aspectRatio) {
                const img = new Image();
                img.onload = function() {
                    state.logo.aspectRatio = img.width / img.height;
                    localStorage.setItem('clientflow_logo_settings', JSON.stringify(state.logo));
                };
                img.src = state.logo.customLogoUrl;
            }
        }
    } catch (e) {
        console.error("Error reading logo settings from localStorage:", e);
    }
}

function applyLogoSettings() {
    const headerName = document.getElementById('header-company-name');
    const headerSubtitle = document.getElementById('header-company-subtitle');
    
    if (state.logo.customLogoUrl) {
        // Hide name and subtitle texts when custom logo is used
        if (headerName) headerName.style.display = 'none';
        if (headerSubtitle) headerSubtitle.style.display = 'none';
    } else {
        // Show name and subtitle texts
        if (headerName) {
            headerName.style.display = 'inline-block';
            headerName.textContent = state.logo.companyName;
        }
        if (headerSubtitle) {
            headerSubtitle.textContent = state.logo.companySubtitle;
            if (state.logo.companySubtitle) {
                headerSubtitle.style.display = 'inline-block';
            } else {
                headerSubtitle.style.display = 'none';
            }
        }
    }
    
    // Update logo container image or SVG
    const logoContainer = document.getElementById('brand-logo-container');
    if (logoContainer) {
        if (state.logo.customLogoUrl) {
            const scale = state.logo.scale || 1.0;
            logoContainer.innerHTML = `<img src="${state.logo.customLogoUrl}" style="max-width: ${180 * scale}px; height: ${48 * scale}px; object-fit: contain; border-radius: 4px;" alt="Logo">`;
        } else {
            logoContainer.innerHTML = `
                <svg width="40" height="40" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0px 2px 4px rgba(37, 82, 190, 0.25));">
                    <!-- Left stylized N (Black) -->
                    <path d="M 20 20 H 35 L 62 80 H 47 L 35 48 V 80 H 20 V 20 Z" fill="black" />
                    <!-- Right stylized M (Blue) -->
                    <path d="M 40 20 H 52 L 60 52 L 68 20 H 80 V 80 H 68 V 38 L 60 62 L 40 20 Z" fill="#1e4ab3" fill-rule="evenodd" clip-rule="evenodd" />
                </svg>
            `;
        }
    }
}

function openLogoModal() {
    // Populate form values from state
    document.getElementById('logo-company-name').value = state.logo.companyName;
    document.getElementById('logo-company-subtitle').value = state.logo.companySubtitle;
    
    // Set temp logo URL and aspect ratio for preview purposes
    tempLogoUrl = state.logo.customLogoUrl || '';
    tempLogoAspectRatio = state.logo.aspectRatio || 1.0;
    tempLogoScale = state.logo.scale || 1.0;
    
    updateLogoPreview(tempLogoUrl);
    
    // Set slider value
    const sliderVal = Math.round(tempLogoScale * 100);
    const slider = document.getElementById('logo-scale-slider');
    if (slider) {
        slider.value = sliderVal;
        updateLogoScaleLabel(sliderVal);
    }
    
    document.getElementById('logo-modal').classList.add('active');
}

function closeLogoModal() {
    document.getElementById('logo-modal').classList.remove('active');
}

function closeLogoModalOnOverlay(e) {
    if (e.target.id === 'logo-modal') {
        closeLogoModal();
    }
}

function triggerLogoUpload() {
    const fileInput = document.getElementById('logo-file-input');
    if (fileInput) {
        fileInput.click();
    }
}

function handleLogoFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    // Check file size (1.5 MB limit)
    const maxSize = 1.5 * 1024 * 1024;
    if (file.size > maxSize) {
        showToast('Image size exceeds 1.5MB. Please choose a smaller file.', 'error');
        event.target.value = '';
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        tempLogoUrl = e.target.result;
        
        // Calculate aspect ratio
        const img = new Image();
        img.onload = function() {
            tempLogoAspectRatio = img.width / img.height;
            updateLogoPreview(tempLogoUrl);
            // Apply current scale transformation to the new preview image
            const slider = document.getElementById('logo-scale-slider');
            if (slider) {
                updateLogoScaleLabel(slider.value);
            }
        };
        img.src = tempLogoUrl;
    };
    reader.readAsDataURL(file);
}

function updateLogoPreview(logoUrl) {
    const container = document.getElementById('logo-preview-container');
    if (!container) return;
    
    if (logoUrl) {
        container.innerHTML = `<img src="${logoUrl}" style="max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 4px; transition: transform 0.1s ease;" alt="Logo Preview">`;
    } else {
        // Render default SVG emblem as preview
        container.innerHTML = `
            <svg width="40" height="40" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                <!-- Left stylized N (Black) -->
                <path d="M 20 20 H 35 L 62 80 H 47 L 35 48 V 80 H 20 V 20 Z" fill="black" />
                <!-- Right stylized M (Blue) -->
                <path d="M 40 20 H 52 L 60 52 L 68 20 H 80 V 80 H 68 V 38 L 60 62 L 40 20 Z" fill="#1e4ab3" fill-rule="evenodd" clip-rule="evenodd" />
            </svg>
        `;
    }
}

function updateLogoScaleLabel(value) {
    const label = document.getElementById('logo-scale-value');
    if (label) {
        label.textContent = value + '%';
    }
    const previewImg = document.querySelector('#logo-preview-container img');
    if (previewImg) {
        previewImg.style.transform = `scale(${value / 100})`;
    }
}

function resetLogoToDefault() {
    tempLogoUrl = '';
    tempLogoAspectRatio = 1.0;
    updateLogoPreview(tempLogoUrl);
    
    const fileInput = document.getElementById('logo-file-input');
    if (fileInput) {
        fileInput.value = '';
    }
    
    const slider = document.getElementById('logo-scale-slider');
    if (slider) {
        slider.value = 100;
        updateLogoScaleLabel(100);
    }
}

function saveLogoSettings(event) {
    if (event) event.preventDefault();
    
    const companyName = document.getElementById('logo-company-name').value.trim();
    const companySubtitle = document.getElementById('logo-company-subtitle').value.trim();
    
    if (!companyName) {
        showToast('Company Name is required.', 'error');
        return;
    }
    
    const slider = document.getElementById('logo-scale-slider');
    const scaleVal = slider ? parseFloat(slider.value) / 100 : 1.0;
    
    state.logo.companyName = companyName;
    state.logo.companySubtitle = companySubtitle;
    state.logo.customLogoUrl = tempLogoUrl;
    state.logo.aspectRatio = tempLogoAspectRatio;
    state.logo.scale = scaleVal;
    
    try {
        localStorage.setItem('clientflow_logo_settings', JSON.stringify(state.logo));
        applyLogoSettings();
        closeLogoModal();
        showToast('Company branding updated successfully!', 'success');
    } catch (e) {
        console.error("Error saving branding settings:", e);
        showToast('Failed to save settings. Image might be too large.', 'error');
    }
}

function drawHeaderLogo(doc, startX, startY) {
    if (state.logo.customLogoUrl) {
        const aspectRatio = state.logo.aspectRatio || 1.0;
        const scale = state.logo.scale || 1.0;
        
        // Define base bounding box and multiply by user's scale factor
        const maxBoxHeight = 22 * scale; // in mm
        const maxBoxWidth = 55 * scale;  // in mm
        
        let renderHeight = maxBoxHeight;
        let renderWidth = maxBoxHeight * aspectRatio;
        
        if (renderWidth > maxBoxWidth) {
            renderWidth = maxBoxWidth;
            renderHeight = maxBoxWidth / aspectRatio;
        }
        
        // Center the logo vertically within the maxBoxHeight area if it's shorter than maxBoxHeight
        const yOffset = (maxBoxHeight - renderHeight) / 2;
        
        let format = 'PNG';
        if (state.logo.customLogoUrl.includes('image/jpeg') || state.logo.customLogoUrl.includes('image/jpg')) {
            format = 'JPEG';
        } else if (state.logo.customLogoUrl.includes('image/webp')) {
            format = 'WEBP';
        } else if (state.logo.customLogoUrl.includes('image/svg+xml')) {
            format = 'SVG';
        }
        try {
            doc.addImage(state.logo.customLogoUrl, format, startX, startY + yOffset, renderWidth, renderHeight);
            return { width: renderWidth, height: renderHeight, yOffset: yOffset };
        } catch (e) {
            console.error("Error drawing custom logo in PDF, falling back to default:", e);
            drawDefaultHeaderLogo(doc, startX, startY);
            return { width: 18, height: 18, yOffset: 0 };
        }
    } else {
        drawDefaultHeaderLogo(doc, startX, startY);
        return { width: 18, height: 18, yOffset: 0 };
    }
}
