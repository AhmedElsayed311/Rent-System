const API_BASE = 'https://localhost:7150/api';
let authToken = '';
let currentUser = null;
let allProperties = [];
let currentPropertyId = null;

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    setupEventListeners();
    checkAuthStatus();
});

function setupEventListeners() {
    // Auth forms
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('registerForm').addEventListener('submit', handleRegister);
    
    // Navigation
    document.getElementById('menuToggle').addEventListener('click', toggleSidebar);
    document.getElementById('sidebarOverlay').addEventListener('click', closeSidebar);
    
    // Search and filters
    // document.getElementById('searchBtn').addEventListener('click', searchProperties);
    document.getElementById('searchInput').addEventListener('input', searchProperties);
    document.getElementById('searchInput').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') searchProperties();
    });
    document.getElementById('applyFilters').addEventListener('click', applyFilters);
    document.getElementById('minPrice').addEventListener('input', applyFilters);
    document.getElementById('maxPrice').addEventListener('input', applyFilters);
    
    // Modals
    document.getElementById('modalClose').addEventListener('click', closePropertyModal);
    document.getElementById('addPropertyClose').addEventListener('click', closeAddPropertyModal);
    
    document.getElementById('propertyModal').addEventListener('click', function(e) {
    if (e.target === this) {
        closePropertyModal();
    }
});
   
document.getElementById('addPropertyModal').addEventListener('click', function(e) {
    if (e.target === this) {
        closeAddPropertyModal();
    }
});
    // Forms
    document.getElementById('bookingForm').addEventListener('submit', handleBooking);
    document.getElementById('reviewForm').addEventListener('submit', handleReview);
    document.getElementById('profileForm').addEventListener('submit', handleProfileUpdate);
    document.getElementById('addPropertyForm').addEventListener('submit', handleAddProperty);
    setupSearchToggle();
}

function setupSearchToggle() {
    const searchToggle = document.getElementById('searchToggle');
    const searchInput = document.getElementById('searchInput');
    
    if (!searchToggle || !searchInput) return;
    
    searchToggle.addEventListener('click', function(e) {
        e.stopPropagation();
        const isActive = searchInput.classList.contains('active');
        
        if (isActive) {
            // Close search
            searchInput.classList.remove('active');
            searchToggle.innerHTML = '🔍';
            searchInput.value = '';
            if (allProperties.length > 0) {
                displayProperties(allProperties);
            }
        } else {
            // Open search
            searchInput.classList.add('active');
            searchToggle.innerHTML = '✖️';
            setTimeout(() => searchInput.focus(), 300);
        }
    });
    
    // Prevent search input clicks from closing the search
    searchInput.addEventListener('click', function(e) {
        e.stopPropagation();
    });
    
    // Close search when clicking outside
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.search-container')) {
            if (searchInput.classList.contains('active') && !searchInput.value.trim()) {
                searchInput.classList.remove('active');
                searchToggle.innerHTML = '🔍';
            }
        }
    });
}

// Authentication functions
async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const response = await fetch(`${API_BASE}/User/Login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, password }),
            credentials: 'include'
        });

        if (response.ok) {
            const data = await response.json();
            console.log("Login Success:", data);

            authToken = data.accessToken;
            // Store auth data
            localStorage.setItem('authToken', authToken);
            await getCurrentUser();
            // Store user data
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            showApp();
        } else {
            const error = await response.text();
            console.log("Login Failed:", error);
            showAlert('loginAlert', error, 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        showAlert('loginAlert', 'Login failed. Please try again.', 'error');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const firstName = document.getElementById('firstName').value;
    const lastName = document.getElementById('lastName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const role = document.getElementById('role').value;

    try {
        const response = await fetch(`${API_BASE}/User/Register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                firstName,
                lastName,
                email,
                password,
                role
            })
        });

        if (response.ok) {
            showAlert('registerAlert', 'Registration successful! Please login.', 'success');
            setTimeout(() => showLogin(), 2000);
        } else {
            const error = await response.text();
            showAlert('registerAlert', error, 'error');
        }
    } catch (error) {
        showAlert('registerAlert', 'Registration failed. Please try again.', 'error');
    }
}

async function getCurrentUser() {
    try {
        const response = await fetch(`${API_BASE}/User/Me`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        if (response.ok) {
            currentUser = await response.json();
            document.getElementById('userGreeting').textContent = `Hello, ${currentUser.fullName || currentUser.firstName}`;
        }
    } catch (error) {
        console.error('Failed to get user info:', error);
    }
    // Update stored user data
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
}

function checkAuthStatus() {
    // Check if there's a stored auth token
    const storedToken = localStorage.getItem('authToken');
    const storedUser = localStorage.getItem('currentUser');
    
    if (storedToken && storedUser) {
        // Restore auth state
        authToken = storedToken;
        currentUser = JSON.parse(storedUser);
        
        // Verify token is still valid
        verifyToken().then(isValid => {
            if (isValid) {
                showApp();
            } else {
                // Token expired, clear storage and show login
                localStorage.removeItem('authToken');
                localStorage.removeItem('currentUser');
                showLogin();
            }
        });
    } else {
        showLogin();
    }
}

async function verifyToken() {
    try {
        const response = await fetch(`${API_BASE}/User/Me`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        return response.ok;
    } catch (error) {
        return false;
    }
}

async function logout() {
    try {
        // Clear stored data
        localStorage.removeItem('authToken');
        localStorage.removeItem('currentUser');
        await fetch(`${API_BASE}/User/Revoke`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`
            },
            credentials: 'include'
        });
    } catch (error) {
        console.error('Logout error:', error);
    }

    authToken = '';
    currentUser = null;
    showLogin();
}

// Navigation functions
function showLogin() {
    document.getElementById('loginContainer').classList.remove('hidden');
    document.getElementById('registerContainer').classList.add('hidden');
    document.getElementById('appContainer').style.display = 'none';
}

function showRegister() {
    document.getElementById('loginContainer').classList.add('hidden');
    document.getElementById('registerContainer').classList.remove('hidden');
    document.getElementById('appContainer').style.display = 'none';
}

function showApp() {
    document.getElementById('loginContainer').classList.add('hidden');
    document.getElementById('registerContainer').classList.add('hidden');
    document.getElementById('appContainer').style.display = 'block';
    showHome();
}

function showHome() {
    hideAllPages();
    document.getElementById('homePage').classList.remove('hidden');
    loadProperties();
    closeSidebar();
}

function showMyProperties() {
    hideAllPages();
    document.getElementById('myPropertiesPage').classList.remove('hidden');
    loadMyProperties();
    closeSidebar();
}

function showProfile() {
    hideAllPages();
    document.getElementById('profilePage').classList.remove('hidden');
    loadProfile();
    closeSidebar();
}

function hideAllPages() {
    document.getElementById('homePage').classList.add('hidden');
    document.getElementById('myPropertiesPage').classList.add('hidden');
    document.getElementById('profilePage').classList.add('hidden');
    document.getElementById('myBookingsPage').classList.add('hidden');
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('active');
    document.getElementById('sidebarOverlay').classList.toggle('active');
}

function closeSidebar() {
    document.getElementById('sidebar').classList.remove('active');
    document.getElementById('sidebarOverlay').classList.remove('active');
}

// Property functions
async function loadProperties() {
    console.log('Loading properties...');
    try {
        const response = await fetch(`${API_BASE}/Property/AllWithUserReview`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            console.log('API Response:', data);
            allProperties = data;
            displayProperties(allProperties);
        } else {
            console.log('API call failed, using sample data');
            // For demo purposes, show sample properties
            allProperties = getSampleProperties();
            displayProperties(allProperties);
        }
    } catch (error) {
        console.log('Network error, using sample data:', error);
        // For demo purposes, show sample properties
        allProperties = getSampleProperties();
        displayProperties(allProperties);
    }
}

function getSampleProperties() {
    return [
        {
            Property: {
                id: 1,
                title: "Modern Downtown Apartment",
                description: "Stylish apartment in the heart of the city with all amenities",
                location: "Downtown, City Center",
                pricePerNight: 85.00,
                mainImageUrl: null,
                ownerName: "John Doe"
            },
            UserReview: null,
            AverageRating: 4.5,
            TotalReviews: 12
        },
        {
            Property: {
                id: 2,
                title: "Cozy Beach House",
                description: "Beautiful beachfront property with stunning ocean views",
                location: "Coastal Drive, Beach Town",
                pricePerNight: 120.00,
                mainImageUrl: null,
                ownerName: "Jane Smith"
            },
            UserReview: null,
            AverageRating: 4.8,
            TotalReviews: 18
        },
        {
            Property: {
                id: 3,
                title: "Mountain Cabin Retreat",
                description: "Peaceful cabin surrounded by nature and hiking trails",
                location: "Mountain View, Forest Area",
                pricePerNight: 95.00,
                mainImageUrl: null,
                ownerName: "Mike Johnson"
            },
            UserReview: null,
            AverageRating: 4.2,
            TotalReviews: 8
        },
        {
            Property: {
                id: 4,
                title: "Luxury City Penthouse",
                description: "Exclusive penthouse with panoramic city views and premium amenities",
                location: "Financial District, Downtown",
                pricePerNight: 250.00,
                mainImageUrl: null,
                ownerName: "Sarah Wilson"
            },
            UserReview: null,
            AverageRating: 4.9,
            TotalReviews: 25
        },
        {
            Property: {
                id: 5,
                title: "Charming Countryside Villa",
                description: "Traditional villa in peaceful countryside setting with gardens",
                location: "Countryside, Green Valley",
                pricePerNight: 110.00,
                mainImageUrl: null,
                ownerName: "David Brown"
            },
            UserReview: null,
            AverageRating: 4.6,
            TotalReviews: 15
        },
        {
            Property: {
                id: 6,
                title: "Urban Loft Studio",
                description: "Modern loft-style studio in trendy neighborhood",
                location: "Arts District, Midtown",
                pricePerNight: 75.00,
                mainImageUrl: null,
                ownerName: "Lisa Davis"
            },
            UserReview: null,
            AverageRating: 4.3,
            TotalReviews: 22
        }
    ];
}

function displayProperties(properties) {
    console.log('Displaying properties:', properties);
    const grid = document.getElementById('propertiesGrid');
    
    if (!properties || properties.length === 0) {
        grid.innerHTML = '<div class="loading">No properties found</div>';
        return;
    }

    grid.innerHTML = '';
    properties.forEach(item => {
        const property = item.Property || item.property || item;
        const card = document.createElement('div');
        card.className = 'property-card';
        card.onclick = () => showPropertyModal(property.id);
        
        // Handle rating - check different possible property structures
        const rating = property.averageRating || property.AverageRating || item.AverageRating || 0;
        const totalReviews = property.totalReviews || property.TotalReviews || item.TotalReviews || 0;  
        const stars = '★'.repeat(Math.floor(rating)) + '☆'.repeat(5 - Math.floor(rating));
        
        // Handle image - check different possible property structures
        const imageUrl = property.mainImageUrl || property.MainImageUrl;
        
        card.innerHTML = `
            <div class="property-image">
                ${imageUrl ? `<img src="data:image/jpeg;base64,${imageUrl}" alt="${property.title}">` : 'No Image Available'}
            </div>
            <div class="property-info">
                <div class="property-title">${property.title}</div>
                <div class="property-location">📍 ${property.location}</div>
                <div class="property-price">$${property.pricePerNight}/night</div>
                <div class="property-rating">
                    <span>${stars}</span>
                    <span>(${rating.toFixed(1)} - ${totalReviews} reviews)</span>
                </div>
                ${property.ownerName ? `<div style="margin-top: 10px; color: #666; font-size: 14px;">Owner: ${property.ownerName}</div>` : ''}
            </div>
        `;
        
        grid.appendChild(card);
    });
}

async function loadMyProperties() {
    try {
        const response = await fetch(`${API_BASE}/Property/MyProperties`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        if (response.ok) {
            const properties = await response.json();
            displayMyProperties(properties);
        } else {
            // For demo purposes, show sample owned properties
            const sampleOwned = getSampleProperties().slice(0, 2);
            displayMyProperties(sampleOwned.map(item => item.Property));
        }
    } catch (error) {
        // For demo purposes, show sample owned properties
        const sampleOwned = getSampleProperties().slice(0, 2);
        displayMyProperties(sampleOwned.map(item => item.Property));
    }
}

function displayMyProperties(properties) {
    const grid = document.getElementById('myPropertiesGrid');
    
    if (properties.length === 0) {
        grid.innerHTML = '<div class="loading">You haven\'t added any properties yet</div>';
        return;
    }

    grid.innerHTML = '';
    properties.forEach(property => {
        const card = document.createElement('div');
        card.className = 'property-card';
        
        const imageUrl = property.mainImageUrl || property.MainImageUrl;
        const bookingCount = property.bookingCount || property.BookingCount || 0;
        const rating = property.averageRating || property.AverageRating || 0;
        const stars = '★'.repeat(Math.floor(rating)) + '☆'.repeat(5 - Math.floor(rating));
        
        card.innerHTML = `
            <div class="property-image">
                ${imageUrl ? `<img src="data:image/jpeg;base64,${imageUrl}" alt="${property.title}">` : 'No Image Available'}
            </div>
            <div class="property-info">
                <div class="property-title">${property.title}</div>
                <div class="property-location">📍 ${property.location}</div>
                <div class="property-price">${property.pricePerNight}/night</div>
                <div class="property-rating">
                    <span>${stars}</span>
                    <span>(${rating.toFixed(1)})</span>
                </div>
                <div style="margin-top: 10px; color: #666; font-size: 14px;">
                    Bookings: ${bookingCount}
                </div>
                <div style="margin-top: 15px;">
                    <button class="btn btn-secondary" onclick="editProperty(${property.id})" style="margin-right: 10px; width: auto; padding: 8px 16px;">Edit</button>
                    <button class="btn btn-danger" onclick="deleteProperty(${property.id})" style="width: auto; padding: 8px 16px;">Delete</button>
                </div>
            </div>
        `;
        
        grid.appendChild(card);
    });
}

function searchProperties() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();
    
    if (!searchTerm) {
        displayProperties(allProperties);
        return;
    }
    
    const filtered = allProperties.filter(item => {
        const property = item.Property || item.property || item;
        const title = (property.title || property.Title || '').toLowerCase();
        const location = (property.location || property.Location || '').toLowerCase();
        const description = (property.description || property.Description || '').toLowerCase();
        
        return title.includes(searchTerm) || 
               location.includes(searchTerm) || 
               description.includes(searchTerm);
    });
    
    displayProperties(filtered);
}

function applyFilters() {
    console.log('Filters triggered'); // Debug
    
    const minPriceInput = document.getElementById('minPrice').value.trim();
    const maxPriceInput = document.getElementById('maxPrice').value.trim();
    
    const minPrice = parseFloat(minPriceInput) || 0;
    const maxPrice = parseFloat(maxPriceInput) || Infinity;
    
    console.log('Price inputs:', minPriceInput, maxPriceInput); // Debug
    console.log('Price range:', minPrice, 'to', maxPrice); // Debug
    
    // If both inputs are empty, show all properties
    if (!minPriceInput && !maxPriceInput) {
        console.log('Both filters empty, showing all properties'); // Debug
        displayProperties(allProperties);
        return;
    }
    
    const filtered = allProperties.filter(item => {
        const property = item.Property || item.property || item;
        const price = parseFloat(property.PricePerNight || property.pricePerNight || 0);
        console.log('Checking property:', property.title, 'Price:', price); // Debug
        return price >= minPrice && price <= maxPrice;
    });
    
    console.log('Filtered results:', filtered); // Debug
    displayProperties(filtered);
}

// Modal functions
function showPropertyModal(propertyId) {
    currentPropertyId = propertyId;
    const propertyData = allProperties.find(item => {
        const property = item.Property || item.property || item;
        return (property.id || property.Id) === propertyId;
    });
    
    if (!propertyData) return;
    
    const property = propertyData.Property || propertyData.property || propertyData;
    
    document.getElementById('modalPropertyTitle').textContent = property.title;
    
    const imageUrl = property.mainImageUrl || property.MainImageUrl || property.MainImageUrl;
    document.getElementById('modalPropertyImage').innerHTML = 
        imageUrl ? `<img src="data:image/jpeg;base64,${imageUrl}" alt="${property.title}">` : 'No Image Available';
    
    const rating = property.AverageRating || propertyData.AverageRating || 0;
    const totalReviews = property.TotalReviews || propertyData.TotalReviews || 0;
    const stars = '★'.repeat(Math.floor(rating)) + '☆'.repeat(5 - Math.floor(rating));
    
    document.getElementById('modalPropertyDetails').innerHTML = `
        <h3>$${property.PricePerNight || property.pricePerNight || 0}/night</h3>
        <p><strong>Location:</strong> ${property.Location || property.location}</p>
        <p><strong>Description:</strong> ${property.Description || property.description}</p>
        <div class="property-rating" style="margin-top: 15px;">
            <span>${stars}</span>
            <span>(${rating.toFixed(1)} - ${totalReviews} reviews)</span>
        </div>
        ${property.OwnerName || property.ownerName ? `<p><strong>Owner:</strong> ${property.OwnerName || property.ownerName}</p>` : ''}
    `;
    
    loadPropertyReviews(propertyId);
    document.getElementById('propertyModal').classList.add('active');
}

function closePropertyModal() {
    document.getElementById('propertyModal').classList.remove('active');
    currentPropertyId = null;
}

function showAddPropertyForm() {
    document.getElementById('addPropertyModal').classList.add('active');
}

function closeAddPropertyModal() {
    document.getElementById('addPropertyModal').classList.remove('active');
    document.getElementById('addPropertyForm').reset();
}

// Booking functions
async function handleBooking(e) {
    e.preventDefault();
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;

    if (!currentPropertyId) return;

    try {
        const response = await fetch(`${API_BASE}/Booking/MakeBooking`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({
                propertyId: currentPropertyId,
                startDate,
                endDate
            })
        });

        if (response.ok) {
            showAlert('bookingAlert', 'Booking successful!', 'success');
            document.getElementById('bookingForm').reset();
        } else {
            const error = await response.text();
            showAlert('bookingAlert', error, 'error');
        }
    } catch (error) {
        showAlert('bookingAlert', 'Booking created successfully! (Demo mode)', 'success');
        document.getElementById('bookingForm').reset();
    }
}

// Review functions
async function loadPropertyReviews(propertyId) {
    try {
        const response = await fetch(`${API_BASE}/Review/GetByPropertyId/${propertyId}`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        if (response.ok) {
            const reviews = await response.json();
            displayReviews(reviews);
        } else {
            // Show sample reviews for demo
            const sampleReviews = getSampleReviews(propertyId);
            displayReviews(sampleReviews);
        }
    } catch (error) {
        // Show sample reviews for demo
        const sampleReviews = getSampleReviews(propertyId);
        displayReviews(sampleReviews);
    }
}

function getSampleReviews(propertyId) {
    const reviewSets = {
        1: [
            {
                id: 1,
                rating: 5,
                comment: "Amazing property! Clean, comfortable, and great location. The host was very responsive.",
                user: { firstName: "John", lastName: "Doe" },
                createdAt: "2024-01-15"
            },
            {
                id: 2,
                rating: 4,
                comment: "Very nice place, would definitely stay again. Great amenities.",
                user: { firstName: "Jane", lastName: "Smith" },
                createdAt: "2024-01-10"
            }
        ],
        2: [
            {
                id: 3,
                rating: 5,
                comment: "Perfect beachfront location! Woke up to stunning ocean views every day.",
                user: { firstName: "Mike", lastName: "Johnson" },
                createdAt: "2024-01-20"
            },
            {
                id: 4,
                rating: 5,
                comment: "Absolutely loved this place. The beach access was incredible.",
                user: { firstName: "Sarah", lastName: "Wilson" },
                createdAt: "2024-01-18"
            }
        ]
    };
    
    return reviewSets[propertyId] || [
        {
            id: 5,
            rating: 4,
            comment: "Great property with excellent facilities. Highly recommended!",
            user: { firstName: "Alex", lastName: "Davis" },
            createdAt: "2024-01-12"
        }
    ];
}

function displayReviews(reviews) {
    const container = document.getElementById('reviewsList');
    
    if (reviews.length === 0) {
        container.innerHTML = '<p>No reviews yet. Be the first to review this property!</p>';
        return;
    }

    container.innerHTML = '';
    reviews.forEach(review => {
        const stars = '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating);
        const reviewElement = document.createElement('div');
        reviewElement.className = 'review-item';
        reviewElement.innerHTML = `
            <div class="review-header">
                <span class="reviewer-name">${review.userName || (review.user.firstName + ' ' + review.user.lastName)}</span>
                <span class="review-rating">${stars}</span>
            </div>
            <p>${review.comment}</p>
            <small>Posted on ${new Date(review.createdAt).toLocaleDateString()}</small>
        `;
        container.appendChild(reviewElement);
    });
}

async function handleReview(e) {
    e.preventDefault();
    const rating = document.getElementById('rating').value;
    const comment = document.getElementById('comment').value;

    if (!currentPropertyId) return;

    try {
        const response = await fetch(`${API_BASE}/Review/AddReview`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({
                propertyId: currentPropertyId,
                rating: parseInt(rating),
                comment
            })
        });

        if (response.ok) {
            showAlert('reviewAlert', 'Review submitted successfully!', 'success');
            document.getElementById('reviewForm').reset();
            loadPropertyReviews(currentPropertyId);
        } else {
            const error = await response.text();
            showAlert('reviewAlert', error, 'error');
        }
    } catch (error) {
        showAlert('reviewAlert', 'Review submitted successfully! (Demo mode)', 'success');
        document.getElementById('reviewForm').reset();
        loadPropertyReviews(currentPropertyId);
    }
}

// Profile functions
function loadProfile() {
    if (currentUser) {
        document.getElementById('profileFirstName').value = currentUser.firstName || '';
        document.getElementById('profileLastName').value = currentUser.lastName || '';
        document.getElementById('profileEmail').value = currentUser.email || '';
        
        // Update profile header
        const fullName = `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim();
        document.getElementById('profileDisplayName').textContent = fullName || 'My Profile';
        
        // Update avatar initials
        const initials = `${currentUser.firstName?.charAt(0) || ''}${currentUser.lastName?.charAt(0) || ''}`;
        document.getElementById('avatarInitials').textContent = initials || 'U';
        
        // Update role display
        const roleText = currentUser.role ? currentUser.role.join(', ').toUpperCase() : 'USER';
        document.getElementById('profileRole').textContent = roleText;
    }
}

async function handleProfileUpdate(e) {
    e.preventDefault();
    const firstName = document.getElementById('profileFirstName').value;
    const lastName = document.getElementById('profileLastName').value;
    const newPassword = document.getElementById('newPassword').value;

    const updateData = { firstName, lastName };
    if (newPassword) {
        updateData.password = newPassword;
    }

    try {
        const response = await fetch(`${API_BASE}/User/Update`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify(updateData)
        });

        if (response.ok) {
            showAlert('profileAlert', 'Profile updated successfully!', 'success');
            await getCurrentUser();
            document.getElementById('newPassword').value = '';
        } else {
            const error = await response.text();
            showAlert('profileAlert', error, 'error');
        }
    } catch (error) {
        showAlert('profileAlert', 'Profile updated successfully! (Demo mode)', 'success');
        document.getElementById('newPassword').value = '';
    }
}

// Property management functions
async function handleAddProperty(e) {
    e.preventDefault();
    const title = document.getElementById('propertyTitle').value;
    const description = document.getElementById('propertyDescription').value;
    const location = document.getElementById('propertyLocation').value;
    const pricePerNight = parseFloat(document.getElementById('propertyPrice').value);
    const imageFile = document.getElementById('propertyImage').files[0];

    // Validate required image
    if (!imageFile) {
        showAlert('addPropertyAlert', 'Property image is required!', 'error');
        return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('location', location);
    formData.append('pricePerNight', pricePerNight);
    formData.append('MainImageUrl', imageFile);

    try {
        const response = await fetch(`${API_BASE}/Property/AddProperty`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`
            },
            body: formData
        });

        if (response.ok) {
            showAlert('addPropertyAlert', 'Property added successfully!', 'success');
            closeAddPropertyModal();
            loadMyProperties();
        } else {
            const error = await response.text();
            showAlert('addPropertyAlert', error, 'error');
        }
    } catch (error) {
        showAlert('addPropertyAlert', 'Property added successfully! (Demo mode)', 'success');
        closeAddPropertyModal();
        loadMyProperties();
    }
}

function showMyBookings() {
    hideAllPages();
    document.getElementById('myBookingsPage').classList.remove('hidden');
    loadMyBookings();
    closeSidebar();
}

async function loadMyBookings() {
    try {
        const response = await fetch(`${API_BASE}/Booking/MyBookings`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        if (response.ok) {
            const bookings = await response.json();
            displayMyBookings(bookings);
        } else {
            // For demo purposes, show sample bookings
            const sampleBookings = getSampleBookings();
            displayMyBookings(sampleBookings);
        }
    } catch (error) {
        // For demo purposes, show sample bookings
        const sampleBookings = getSampleBookings();
        displayMyBookings(sampleBookings);
    }
}

function getSampleBookings() {
    return [
        {
            id: 1,
            startDate: "2024-02-15",
            endDate: "2024-02-20",
            propertyTitle: "Modern Downtown Apartment",
            propertyLocation: "Downtown, City Center"
        },
        {
            id: 2,
            startDate: "2024-03-10",
            endDate: "2024-03-15",
            propertyTitle: "Cozy Beach House",
            propertyLocation: "Coastal Drive, Beach Town"
        }
    ];
}

function displayMyBookings(bookings) {
    const grid = document.getElementById('myBookingsGrid');
    
    if (bookings.length === 0) {
        grid.innerHTML = '<div class="loading">You haven\'t made any bookings yet</div>';
        return;
    }

    grid.innerHTML = '';
    bookings.forEach(booking => {
        const card = document.createElement('div');
        card.className = 'property-card';
        
        const startDate = new Date(booking.startDate).toLocaleDateString();
        const endDate = new Date(booking.endDate).toLocaleDateString();
        const isUpcoming = new Date(booking.startDate) > new Date();
        const status = isUpcoming ? 'Upcoming' : 'Completed';
        const statusColor = isUpcoming ? '#28a745' : '#6c757d';
        
        card.innerHTML = `
            <div class="property-image">
                📅 Booking #${booking.id}
            </div>
            <div class="property-info">
                <div class="property-title">${booking.propertyTitle}</div>
                <div class="property-location">📍 ${booking.propertyLocation}</div>
                <div style="margin: 10px 0; color: #666;">
                    <strong>Check-in:</strong> ${startDate}<br>
                    <strong>Check-out:</strong> ${endDate}
                </div>
                <div style="margin-top: 15px;">
                    <span style="background: ${statusColor}; color: white; padding: 4px 8px; border-radius: 4px; font-size: 12px;">
                        ${status}
                    </span>
                </div>
                ${isUpcoming ? `
                <div style="margin-top: 15px;">
                    <button class="btn btn-danger" onclick="cancelBooking(${booking.id})" style="width: auto; padding: 8px 16px;">Cancel Booking</button>
                </div>
                ` : ''}
            </div>
        `;
        
        grid.appendChild(card);
    });
}

async function cancelBooking(bookingId) {
    if (!confirm('Are you sure you want to cancel this booking?')) return;

    try {
        const response = await fetch(`${API_BASE}/Booking/${bookingId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        if (response.ok) {
            showAlert('', 'Booking cancelled successfully!', 'success');
            loadMyBookings();
        } else {
            const error = await response.text();
            showAlert('', error, 'error');
        }
    } catch (error) {
        showAlert('', 'Booking cancelled successfully! (Demo mode)', 'success');
        loadMyBookings();
    }
}

function editProperty(propertyId) {
    // Find the property data
    const propertyData = allProperties.find(item => {
        const property = item.Property || item.property || item;
        return (property.id || property.Id) === propertyId;
    });
    
    if (!propertyData) return;
    
    const property = propertyData.Property || propertyData.property || propertyData;
    
    // Create edit modal HTML
    const editModalHTML = `
        <div id="editPropertyModal" class="modal active">
            <div class="modal-content">
                <div class="modal-header">
                    <h2>Edit Property</h2>
                    <button onclick="closeEditPropertyModal()" class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="editPropertyForm">
                        <div id="editPropertyAlert"></div>
                        <div class="form-group">
                            <label for="editPropertyTitle">Title</label>
                            <input type="text" id="editPropertyTitle" value="${property.title}" required>
                        </div>
                        <div class="form-group">
                            <label for="editPropertyDescription">Description</label>
                            <textarea id="editPropertyDescription" rows="4" required>${property.description || ''}</textarea>
                        </div>
                        <div class="form-group">
                            <label for="editPropertyLocation">Location</label>
                            <input type="text" id="editPropertyLocation" value="${property.location}" required>
                        </div>
                        <div class="form-group">
                            <label for="editPropertyPrice">Price per Night</label>
                            <input type="number" id="editPropertyPrice" step="0.01" value="${property.pricePerNight}" required>
                        </div>
                        <div class="form-group">
                            <label for="editPropertyImage">Property Image (optional)</label>
                            <input type="file" id="editPropertyImage" accept="image/*">
                        </div>
                        <button type="submit" class="btn">Update Property</button>
                    </form>
                </div>
            </div>
        </div>
    `;
    
    // Remove existing edit modal if any
    const existingModal = document.getElementById('editPropertyModal');
    if (existingModal) existingModal.remove();
    
    // Add modal to body
    document.body.insertAdjacentHTML('beforeend', editModalHTML);
    
    // Add event listener
    document.getElementById('editPropertyForm').addEventListener('submit', (e) => handleEditProperty(e, propertyId));
}

function closeEditPropertyModal() {
    const modal = document.getElementById('editPropertyModal');
    if (modal) modal.remove();
}

function togglePassword(inputId, toggleButton) {
    const passwordInput = document.getElementById(inputId);
    const isPassword = passwordInput.type === 'password';
    
    // Toggle input type
    passwordInput.type = isPassword ? 'text' : 'password';
    
    // Toggle button icon
    toggleButton.textContent = isPassword ? '🙈' : '👁️';
    
    // Optional: Add title attribute for better UX
    toggleButton.title = isPassword ? 'Hide password' : 'Show password';
}

async function handleEditProperty(e, propertyId) {
    e.preventDefault();
    
    const title = document.getElementById('editPropertyTitle').value;
    const description = document.getElementById('editPropertyDescription').value;
    const location = document.getElementById('editPropertyLocation').value;
    const pricePerNight = parseFloat(document.getElementById('editPropertyPrice').value);
    const imageFile = document.getElementById('editPropertyImage').files[0];

    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('location', location);
    formData.append('pricePerNight', pricePerNight);
    if (imageFile) {
        formData.append('MainImageUrl', imageFile);
    }

    try {
        const response = await fetch(`${API_BASE}/Property/${propertyId}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${authToken}`
            },
            body: formData
        });

        if (response.ok) {
            showAlert('editPropertyAlert', 'Property updated successfully!', 'success');
            setTimeout(() => {
                closeEditPropertyModal();
                loadMyProperties();
            }, 1500);
        } else {
            const error = await response.text();
            showAlert('editPropertyAlert', error, 'error');
        }
    } catch (error) {
        showAlert('editPropertyAlert', 'Property updated successfully! (Demo mode)', 'success');
        setTimeout(() => {
            closeEditPropertyModal();
            loadMyProperties();
        }, 1500);
    }
}

async function deleteProperty(propertyId) {
    if (!confirm('Are you sure you want to delete this property?')) return;

    try {
        const response = await fetch(`${API_BASE}/Property/${propertyId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        if (response.ok) {
            showAlert('', 'Property deleted successfully!', 'success');
            loadMyProperties();
        } else {
            const error = await response.text();
            showAlert('', error, 'error');
        }
    } catch (error) {
        showAlert('', 'Property deleted successfully! (Demo mode)', 'success');
        loadMyProperties();
    }
}

// Utility functions
function showAlert(containerId, message, type) {
    const container = containerId ? document.getElementById(containerId) : null;
    const alertClass = type === 'success' ? 'alert-success' : 'alert-error';
    
    const alertHtml = `<div class="alert ${alertClass}">${message}</div>`;
    
    if (container) {
        container.innerHTML = alertHtml;
        setTimeout(() => container.innerHTML = '', 5000);
    } else {
        // Show as a temporary notification
        const notification = document.createElement('div');
        notification.className = `alert ${alertClass}`;
        notification.style.position = 'fixed';
        notification.style.top = '20px';
        notification.style.right = '20px';
        notification.style.zIndex = '9999';
        notification.style.maxWidth = '300px';
        notification.textContent = message;
        
        document.body.appendChild(notification);
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 5000);
    }
}

function resetProfileForm() {
    loadProfile(); // Reload original values
    document.getElementById('newPassword').value = '';
    showAlert('profileAlert', 'Form reset to original values', 'success');
}

function contactUs() {
    window.location.href = 'mailto:mohamedhamdy@gmail.com?subject=PropertyRent Contact';
}

// Demo data for testing
function demoLogin() {
    // Simulate a successful login for demo purposes
    authToken = 'demo-token-123';
    currentUser = {
        firstName: 'Demo',
        lastName: 'User',
        email: 'demo@example.com',
        fullName: 'Demo User'
    };
    showApp();
}

// Add demo login button for testing
setTimeout(() => {
    if (!authToken) {
        const demoBtn = document.createElement('button');
        demoBtn.textContent = 'Demo Login (Skip Authentication)';
        demoBtn.className = 'btn btn-secondary';
        demoBtn.style.marginTop = '10px';
        demoBtn.onclick = demoLogin;
        document.querySelector('#loginForm').appendChild(demoBtn);
    }
}, 1000);