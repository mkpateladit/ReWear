let allItems = [];
let currentCategory = 'All';

document.addEventListener("DOMContentLoaded", () => {
    const pageName = window.location.pathname.split("/").pop();

    if (pageName === 'index.html' || pageName === '') {
        initMarketplace();
    } else if (pageName === 'item-detail.html') {
        initItemDetail();
    }
});

// Landing & Marketplace page operations
async function initMarketplace() {
    await fetchMarketplaceItems();

    // Set search listener
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            filterAndRenderItems();
        });
    }

    // Set category listeners
    const catButtons = document.querySelectorAll('.category-filter-btn');
    catButtons.forEach(btn => {
        btn.addEventListener('click', function () {
            catButtons.forEach(b => b.classList.remove('active', 'btn-primary-custom'));
            catButtons.forEach(b => b.classList.add('btn-outline-secondary'));

            this.classList.remove('btn-outline-secondary');
            this.classList.add('active', 'btn-primary-custom');

            currentCategory = this.dataset.category;
            filterAndRenderItems();
        });
    });
}

async function fetchMarketplaceItems() {
    try {
        const response = await fetch('/api/items');
        if (response.ok) {
            allItems = await response.json();
            populateCarousel();
            filterAndRenderItems();
        }
    } catch (err) {
        console.error("Error loading marketplace items", err);
    }
}

function populateCarousel() {
    const carouselContainer = document.getElementById('carousel-items-container');
    if (!carouselContainer) return;

    carouselContainer.innerHTML = '';
    const featured = allItems.slice(0, 3); // Pick first 3 as featured

    if (featured.length === 0) {
        carouselContainer.innerHTML = `
            <div class="carousel-item active text-center py-5">
                <h5 class="text-muted">No items available for swapping yet.</h5>
            </div>
        `;
        return;
    }

    featured.forEach((item, index) => {
        const displayImage = item.imageUrl || 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?q=80&w=1200&auto=format&fit=crop';
        carouselContainer.innerHTML += `
            <div class="carousel-item ${index === 0 ? 'active' : ''}">
                <div class="row align-items-center bg-white rounded-3 shadow-sm p-4 m-1">
                    <div class="col-md-5">
                        <img src="${displayImage}" class="d-block w-100 rounded-3 shadow-sm" style="height: 300px; object-fit: cover;" alt="${item.title}">
                    </div>
                    <div class="col-md-7 ps-md-4 mt-3 mt-md-0">
                        <span class="badge bg-success mb-2">${item.category}</span>
                        <h3 class="fw-bold mb-3">${item.title}</h3>
                        <p class="text-muted text-truncate-3">${item.description || 'No description provided.'}</p>
                        <p class="fw-bold text-primary mb-4">Value: ${item.pointsValue} Points</p>
                        <a href="item-detail.html?id=${item.id}" class="btn btn-primary-custom rounded-pill px-4">Swap or Redeem Now</a>
                    </div>
                </div>
            </div>
        `;
    });
}

function filterAndRenderItems() {
    const container = document.getElementById('marketplace-grid');
    if (!container) return;

    const query = (document.getElementById('search-input')?.value || '').toLowerCase().trim();

    const filtered = allItems.filter(item => {
        const matchesCategory = currentCategory === 'All' || item.category.toLowerCase() === currentCategory.toLowerCase();
        
        const matchesQuery = !query || 
            item.title.toLowerCase().includes(query) ||
            (item.description && item.description.toLowerCase().includes(query)) ||
            item.category.toLowerCase().includes(query) ||
            item.size.toLowerCase().includes(query) ||
            (item.tags && item.tags.toLowerCase().includes(query));

        return matchesCategory && matchesQuery;
    });

    container.innerHTML = '';

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="col-12 text-center py-5">
                <p class="text-muted fs-5">No items found matching your filters.</p>
            </div>
        `;
        return;
    }

    filtered.forEach(item => {
        const displayImage = item.imageUrl || 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?q=80&w=600&auto=format&fit=crop';
        const tagsHtml = item.tags ? item.tags.split(',').map(t => `<span class="tag-pill">${t.trim()}</span>`).join('') : '';

        container.innerHTML += `
            <div class="col-md-4 col-sm-6 mb-4">
                <div class="card card-custom">
                    <div class="card-img-container">
                        <span class="card-badge bg-success">AVAILABLE</span>
                        <span class="card-points-badge">${item.pointsValue} pts</span>
                        <img src="${displayImage}" class="card-img-custom" alt="${item.title}">
                    </div>
                    <div class="card-body card-body-custom">
                        <h5 class="card-title-custom">${item.title}</h5>
                        <p class="card-meta">${item.category} • Size: ${item.size} • ${item.conditionInfo}</p>
                        <div class="card-tags mb-3">${tagsHtml}</div>
                        <div class="d-flex justify-content-between align-items-center">
                            <a href="item-detail.html?id=${item.id}" class="btn btn-outline-primary btn-sm rounded-pill px-3 w-100 text-center">View Details</a>
                        </div>
                    </div>
                </div>
            </div>
        `;
    });
}


// Item details operations
let activeItem = null;

async function initItemDetail() {
    const urlParams = new URLSearchParams(window.location.search);
    const itemId = urlParams.get('id');

    if (!itemId) {
        window.location.href = 'index.html';
        return;
    }

    try {
        const response = await fetch(`/api/items/${itemId}`);
        if (response.ok) {
            activeItem = await response.json();
            renderItemDetail();
        } else {
            document.getElementById('item-detail-container').innerHTML = `
                <div class="text-center py-5">
                    <h3 class="text-danger">Listing not found or was removed.</h3>
                    <a href="index.html" class="btn btn-primary-custom mt-3">Back to Marketplace</a>
                </div>
            `;
        }
    } catch (err) {
        console.error("Error fetching item details", err);
    }
}

function renderItemDetail() {
    const container = document.getElementById('item-detail-container');
    if (!container || !activeItem) return;

    const displayImage = activeItem.imageUrl || 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?q=80&w=1200&auto=format&fit=crop';
    const tagsHtml = activeItem.tags ? activeItem.tags.split(',').map(t => `<span class="tag-pill bg-light p-2 text-dark rounded border me-2">${t.trim()}</span>`).join('') : '<span class="text-muted">None</span>';
    
    // Check ownership
    const currentUser = getCurrentUserLocal();
    const isOwner = currentUser && activeItem.owner.id === currentUser.id;
    const isNotLoggedIn = !isAuthenticated();

    let actionSection = '';
    if (isOwner) {
        actionSection = `
            <div class="alert alert-info mt-4 rounded-3 shadow-sm" role="alert">
                <h6 class="alert-heading fw-bold mb-1">Your Listing</h6>
                This is one of your uploaded garments. You can find swap matches on your <a href="dashboard.html" class="alert-link">Dashboard</a>.
            </div>
        `;
    } else if (activeItem.status !== 'AVAILABLE') {
        actionSection = `
            <div class="alert alert-danger mt-4 rounded-3" role="alert">
                This item has been swapped or redeemed and is no longer available.
            </div>
        `;
    } else {
        actionSection = `
            <div class="row g-3 mt-3">
                <div class="col-sm-6">
                    <button class="btn btn-primary-custom w-100 py-3 text-uppercase" onclick="openSwapRequestModal()">
                        Propose Swap Offer
                    </button>
                </div>
                <div class="col-sm-6">
                    <button class="btn btn-outline-success w-100 py-3 text-uppercase fw-bold" onclick="redeemViaPoints(${activeItem.id}, ${activeItem.pointsValue})">
                        Redeem with ${activeItem.pointsValue} Pts
                    </button>
                </div>
            </div>
        `;
    }

    container.innerHTML = `
        <div class="row">
            <div class="col-md-6 mb-4">
                <div class="card overflow-hidden border-0 shadow-sm rounded-3">
                    <img src="${displayImage}" alt="${activeItem.title}" class="img-fluid w-100" style="max-height: 550px; object-fit: cover;">
                </div>
            </div>
            <div class="col-md-6">
                <div class="ps-md-4">
                    <span class="badge bg-success px-3 py-2 rounded-pill mb-3">${activeItem.category}</span>
                    <h1 class="fw-extrabold mb-2">${activeItem.title}</h1>
                    <p class="text-muted fs-5 mb-4">Valued at <span class="fw-bold text-success">${activeItem.pointsValue} Points</span></p>

                    <div class="border-top border-bottom py-3 my-4">
                        <div class="row text-center g-2">
                            <div class="col-4 border-end">
                                <small class="text-uppercase text-muted d-block font-heading">Size</small>
                                <strong class="fs-5 text-primary-dark">${activeItem.size}</strong>
                            </div>
                            <div class="col-4 border-end">
                                <small class="text-uppercase text-muted d-block font-heading">Condition</small>
                                <strong class="fs-5 text-primary-dark">${activeItem.conditionInfo}</strong>
                            </div>
                            <div class="col-4">
                                <small class="text-uppercase text-muted d-block font-heading">Fit Style</small>
                                <strong class="fs-5 text-primary-dark">${activeItem.type}</strong>
                            </div>
                        </div>
                    </div>

                    <h5 class="fw-bold mb-2">Description</h5>
                    <p class="text-muted mb-4">${activeItem.description || 'No description provided.'}</p>

                    <h5 class="fw-bold mb-2">Tags</h5>
                    <div class="mb-4">${tagsHtml}</div>

                    <div class="card bg-light border-0 p-3 mb-4 rounded-3">
                        <h6 class="fw-bold mb-2">Garment Owner</h6>
                        <p class="mb-0 text-muted">Uploaded by <strong>${activeItem.owner.username}</strong></p>
                    </div>

                    <div class="card bg-light border-primary-light border-1 p-3 mb-4 rounded-3">
                        <h6 class="fw-bold mb-2 text-success">Barter Preferences</h6>
                        <p class="mb-0 text-muted">Owner wants to swap for: 
                            <strong>${activeItem.wantedCategory || 'Any Category'}</strong> in size 
                            <strong>${activeItem.wantedSize || 'Any Size'}</strong>.
                        </p>
                    </div>

                    ${actionSection}
                </div>
            </div>
        </div>
    `;
}

async function openSwapRequestModal() {
    if (!isAuthenticated()) {
        const loginModal = new bootstrap.Modal(document.getElementById('loginModal'));
        loginModal.show();
        return;
    }

    try {
        const response = await fetch('/api/items/my-inventory', {
            headers: { ...getAuthHeaders() }
        });

        if (response.ok) {
            const myItems = await response.json();
            const list = document.getElementById('swapOfferItemsList');
            list.innerHTML = '';

            // Filter for items that are AVAILABLE
            const availableItems = myItems.filter(item => item.status === 'AVAILABLE');

            if (availableItems.length === 0) {
                list.innerHTML = `
                    <div class="text-center py-4">
                        <p class="text-muted">You do not have any available garments to offer. Please list some items on your dashboard first!</p>
                        <a href="dashboard.html" class="btn btn-primary-custom mt-2">Go to Dashboard</a>
                    </div>
                `;
            } else {
                availableItems.forEach(item => {
                    const displayImage = item.imageUrl || 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?q=80&w=600&auto=format&fit=crop';
                    list.innerHTML += `
                        <div class="d-flex align-items-center mb-3 p-2 border rounded hover-shadow cursor-pointer" onclick="selectSwapOffer(${item.id}, '${item.title.replace(/'/g, "\\'")}')" id="swap-offer-item-${item.id}">
                            <img src="${displayImage}" alt="${item.title}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 6px;" class="me-3">
                            <div class="flex-grow-1">
                                <h6 class="mb-0">${item.title}</h6>
                                <small class="text-muted">${item.category} • Size: ${item.size}</small>
                            </div>
                            <div class="form-check">
                                <input class="form-check-input" type="radio" name="offeredItemIdRadio" id="radio-item-${item.id}" value="${item.id}">
                            </div>
                        </div>
                    `;
                });

                document.getElementById('submitSwapRequestBtn').disabled = false;
            }

            const modal = new bootstrap.Modal(document.getElementById('swapRequestModal'));
            modal.show();
        }
    } catch (err) {
        console.error("Error fetching my inventory for swap offer", err);
    }
}

let selectedOfferId = null;

function selectSwapOffer(itemId, itemTitle) {
    selectedOfferId = itemId;
    const radio = document.getElementById(`radio-item-${itemId}`);
    if (radio) radio.checked = true;

    // Highlight border
    const cards = document.querySelectorAll('#swapOfferItemsList > div');
    cards.forEach(c => c.classList.remove('border-primary', 'bg-light'));

    const selectedCard = document.getElementById(`swap-offer-item-${itemId}`);
    if (selectedCard) {
        selectedCard.classList.add('border-primary', 'bg-light');
    }
}

async function submitSwapRequest() {
    if (!selectedOfferId || !activeItem) {
        alert("Please select one of your items to offer in exchange.");
        return;
    }

    try {
        const response = await fetch(`/api/swaps/request?requestedItemId=${activeItem.id}&offeredItemId=${selectedOfferId}`, {
            method: 'POST',
            headers: {
                ...getAuthHeaders()
            }
        });

        if (response.ok) {
            alert("Swap offer proposed successfully! The owner will review your offer.");
            const modalEl = document.getElementById('swapRequestModal');
            const modal = bootstrap.Modal.getInstance(modalEl);
            if (modal) modal.hide();
        } else {
            const error = await response.json();
            alert("Proposing swap failed: " + (error.error || "Unknown error"));
        }
    } catch (err) {
        console.error("Error proposing swap request", err);
    }
}

async function redeemViaPoints(itemId, pointsVal) {
    if (!isAuthenticated()) {
        const loginModal = new bootstrap.Modal(document.getElementById('loginModal'));
        loginModal.show();
        return;
    }

    const user = getCurrentUserLocal();
    if (user.pointsBalance < pointsVal) {
        alert(`Insufficient points! This item requires ${pointsVal} points, but your balance is only ${user.pointsBalance} points.`);
        return;
    }

    if (!confirm(`Are you sure you want to redeem this item for ${pointsVal} points? This is final and will adjust your balance immediately.`)) {
        return;
    }

    try {
        const response = await fetch(`/api/swaps/redeem/${itemId}`, {
            method: 'POST',
            headers: {
                ...getAuthHeaders()
            }
        });

        if (response.ok) {
            alert("Congratulations! Item redeemed successfully via points.");
            // Refresh me details to update local storage points balance
            await fetchCurrentUser();
            window.location.reload();
        } else {
            const error = await response.json();
            alert("Redeem failed: " + (error.error || "Unknown error"));
        }
    } catch (err) {
        console.error("Redeem via points error", err);
    }
}
