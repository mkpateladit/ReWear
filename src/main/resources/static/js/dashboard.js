document.addEventListener("DOMContentLoaded", () => {
    // Redirect if not authenticated
    if (!isAuthenticated()) {
        window.location.href = 'index.html';
        return;
    }

    // Set user profile details on header
    loadUserProfile();

    // Fetch and display dashboard components
    loadInventory();
    loadSwapRequests();
    loadTransactions();

    // Form image preview handler
    const fileInput = document.getElementById('imageFile');
    if (fileInput) {
        fileInput.addEventListener('change', function () {
            const file = this.files[0];
            if (file) {
                const reader = new FileReader();
                const preview = document.getElementById('imagePreview');
                const previewContainer = document.getElementById('previewContainer');
                reader.onload = function (e) {
                    preview.src = e.target.result;
                    previewContainer.classList.remove('d-none');
                };
                reader.readAsDataURL(file);
            }
        });
    }

    // Handle add new item submit
    const addItemForm = document.getElementById('addItemForm');
    if (addItemForm) {
        addItemForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(addItemForm);

            try {
                const response = await fetch('/api/items', {
                    method: 'POST',
                    headers: {
                        ...getAuthHeaders()
                    },
                    body: formData
                });

                if (response.ok) {
                    // Reset form and reload
                    addItemForm.reset();
                    document.getElementById('previewContainer').classList.add('d-none');
                    
                    // Close modal
                    const modalEl = document.getElementById('addItemModal');
                    const modal = bootstrap.Modal.getInstance(modalEl);
                    if (modal) modal.hide();

                    alert("Item submitted successfully! It is now pending admin approval.");
                    loadInventory();
                } else {
                    const error = await response.json();
                    alert("Error listing item: " + (error.error || "Unknown error"));
                }
            } catch (err) {
                console.error("Error submitting item form", err);
                alert("Failed to submit item listing.");
            }
        });
    }
});

function loadUserProfile() {
    const user = getCurrentUserLocal();
    if (user) {
        const usernameEl = document.getElementById('profile-username');
        const emailEl = document.getElementById('profile-email');
        const pointsEl = document.getElementById('profile-points');

        if (usernameEl) usernameEl.textContent = user.username;
        if (emailEl) emailEl.textContent = user.email;
        if (pointsEl) pointsEl.textContent = user.pointsBalance + ' Points';
    }
}

async function loadInventory() {
    const container = document.getElementById('inventory-list');
    if (!container) return;

    try {
        const response = await fetch('/api/items/my-inventory', {
            headers: {
                ...getAuthHeaders()
            }
        });

        if (response.ok) {
            const items = await response.json();
            container.innerHTML = '';

            if (items.length === 0) {
                container.innerHTML = `
                    <div class="col-12 text-center py-5">
                        <p class="text-muted">You haven't uploaded any items yet.</p>
                        <button class="btn btn-primary-custom" data-bs-toggle="modal" data-bs-target="#addItemModal">List an Item</button>
                    </div>
                `;
                return;
            }

            items.forEach(item => {
                let badgeClass = 'bg-secondary';
                if (item.status === 'AVAILABLE') badgeClass = 'bg-success';
                if (item.status === 'PENDING_APPROVAL') badgeClass = 'bg-warning text-dark';
                if (item.status === 'SWAPPED') badgeClass = 'bg-danger';

                const displayImage = item.imageUrl || 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?q=80&w=600&auto=format&fit=crop';
                const tagSection = item.tags ? item.tags.split(',').map(tag => `<span class="tag-pill">${tag.trim()}</span>`).join('') : '';

                container.innerHTML += `
                    <div class="col-md-4 mb-4">
                        <div class="card card-custom">
                            <div class="card-img-container">
                                <span class="card-badge ${badgeClass}">${item.status.replace('_', ' ')}</span>
                                <span class="card-points-badge">${item.pointsValue} pts</span>
                                <img src="${displayImage}" class="card-img-custom" alt="${item.title}">
                            </div>
                            <div class="card-body card-body-custom">
                                <h5 class="card-title-custom">${item.title}</h5>
                                <p class="card-meta">${item.category} • Size: ${item.size} • ${item.conditionInfo}</p>
                                <div class="card-tags mb-3">${tagSection}</div>
                                <div class="d-flex justify-content-between align-items-center">
                                    <a href="item-detail.html?id=${item.id}" class="btn btn-outline-primary btn-sm rounded-pill px-3">View Listing</a>
                                    ${item.status === 'AVAILABLE' ? `
                                        <button class="btn btn-primary-custom btn-sm rounded-pill px-3" onclick="findMatches(${item.id})">Find Swap Matches</button>
                                    ` : ''}
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            });
        }
    } catch (err) {
        console.error("Error loading inventory", err);
    }
}

async function findMatches(itemId) {
    try {
        const response = await fetch(`/api/items/${itemId}/matches`, {
            headers: {
                ...getAuthHeaders()
            }
        });

        if (response.ok) {
            const matches = await response.json();
            const modalBody = document.getElementById('matchesModalBody');
            modalBody.innerHTML = '';

            if (matches.length === 0) {
                modalBody.innerHTML = `
                    <div class="text-center py-4">
                        <p class="text-muted mb-0">No direct swap matches found yet. Try setting broader wanted categories/sizes or check back later!</p>
                    </div>
                `;
            } else {
                matches.forEach(item => {
                    const displayImage = item.imageUrl || 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?q=80&w=600&auto=format&fit=crop';
                    modalBody.innerHTML += `
                        <div class="d-flex align-items-center mb-3 p-2 border rounded">
                            <img src="${displayImage}" alt="${item.title}" style="width: 60px; height: 60px; object-fit: cover; border-radius: 8px;" class="me-3">
                            <div class="flex-grow-1">
                                <h6 class="mb-0">${item.title}</h6>
                                <small class="text-muted">${item.category} • Size: ${item.size} • By: ${item.owner.username}</small>
                            </div>
                            <div>
                                <button class="btn btn-success btn-sm rounded-pill px-3" onclick="proposeSwapDirect(${item.id}, ${itemId})">Propose Swap</button>
                            </div>
                        </div>
                    `;
                });
            }

            const matchesModal = new bootstrap.Modal(document.getElementById('matchesModal'));
            matchesModal.show();
        } else {
            alert("Could not load matching options.");
        }
    } catch (err) {
        console.error("Error matching items", err);
    }
}

async function proposeSwapDirect(requestedItemId, offeredItemId) {
    if (!confirm("Are you sure you want to propose this swap request?")) return;

    try {
        const response = await fetch(`/api/swaps/request?requestedItemId=${requestedItemId}&offeredItemId=${offeredItemId}`, {
            method: 'POST',
            headers: {
                ...getAuthHeaders()
            }
        });

        if (response.ok) {
            alert("Swap proposal sent successfully!");
            // Close matches modal
            const modalEl = document.getElementById('matchesModal');
            const modal = bootstrap.Modal.getInstance(modalEl);
            if (modal) modal.hide();

            loadSwapRequests();
        } else {
            const error = await response.json();
            alert("Propose swap failed: " + (error.error || "Unknown error"));
        }
    } catch (err) {
        console.error("Propose swap error", err);
    }
}

async function loadSwapRequests() {
    const receivedTable = document.getElementById('received-requests-body');
    const sentTable = document.getElementById('sent-requests-body');

    if (!receivedTable || !sentTable) return;

    try {
        // Fetch Received
        const receivedRes = await fetch('/api/swaps/received', {
            headers: { ...getAuthHeaders() }
        });
        if (receivedRes.ok) {
            const requests = await receivedRes.json();
            receivedTable.innerHTML = '';
            if (requests.length === 0) {
                receivedTable.innerHTML = `<tr><td colspan="5" class="text-center text-muted py-4">No swap requests received yet.</td></tr>`;
            } else {
                requests.forEach(req => {
                    let actions = '';
                    if (req.status === 'PENDING') {
                        actions = `
                            <button class="btn btn-success btn-sm rounded-pill px-3 me-2" onclick="handleSwapRequest(${req.id}, 'ACCEPTED')">Accept</button>
                            <button class="btn btn-danger btn-sm rounded-pill px-3" onclick="handleSwapRequest(${req.id}, 'REJECTED')">Reject</button>
                        `;
                    } else {
                        actions = `<span class="badge bg-secondary">${req.status}</span>`;
                    }

                    receivedTable.innerHTML += `
                        <tr>
                            <td><strong>${req.requester.username}</strong></td>
                            <td><a href="item-detail.html?id=${req.requestedItem.id}" target="_blank">${req.requestedItem.title}</a></td>
                            <td><a href="item-detail.html?id=${req.offeredItem.id}" target="_blank">${req.offeredItem.title}</a></td>
                            <td><span class="badge ${req.status === 'PENDING' ? 'bg-warning text-dark' : (req.status === 'ACCEPTED' ? 'bg-success' : 'bg-danger')}">${req.status}</span></td>
                            <td>${actions}</td>
                        </tr>
                    `;
                });
            }
        }

        // Fetch Sent
        const sentRes = await fetch('/api/swaps/sent', {
            headers: { ...getAuthHeaders() }
        });
        if (sentRes.ok) {
            const requests = await sentRes.json();
            sentTable.innerHTML = '';
            if (requests.length === 0) {
                sentTable.innerHTML = `<tr><td colspan="5" class="text-center text-muted py-4">You haven't proposed any swaps yet.</td></tr>`;
            } else {
                requests.forEach(req => {
                    sentTable.innerHTML += `
                        <tr>
                            <td><strong>${req.owner.username}</strong></td>
                            <td><a href="item-detail.html?id=${req.requestedItem.id}" target="_blank">${req.requestedItem.title}</a></td>
                            <td><a href="item-detail.html?id=${req.offeredItem.id}" target="_blank">${req.offeredItem.title}</a></td>
                            <td><span class="badge ${req.status === 'PENDING' ? 'bg-warning text-dark' : (req.status === 'ACCEPTED' ? 'bg-success' : 'bg-danger')}">${req.status}</span></td>
                        </tr>
                    `;
                });
            }
        }
    } catch (err) {
        console.error("Error loading swap requests", err);
    }
}

async function handleSwapRequest(requestId, action) {
    if (!confirm(`Are you sure you want to ${action.toLowerCase()} this swap request?`)) return;

    try {
        const response = await fetch(`/api/swaps/${requestId}/status?status=${action}`, {
            method: 'PUT',
            headers: {
                ...getAuthHeaders()
            }
        });

        if (response.ok) {
            alert(`Request successfully ${action.toLowerCase()}ed!`);
            loadSwapRequests();
            loadInventory();
            // Refresh me details to show new points (if any transactions occurred)
            await fetchCurrentUser();
            loadUserProfile();
            loadTransactions();
        } else {
            const error = await response.json();
            alert("Action failed: " + (error.error || "Unknown error"));
        }
    } catch (err) {
        console.error("Error managing swap request status", err);
    }
}

async function loadTransactions() {
    const list = document.getElementById('transaction-history');
    if (!list) return;

    try {
        const response = await fetch('/api/swaps/transactions', {
            headers: { ...getAuthHeaders() }
        });

        if (response.ok) {
            const txs = await response.json();
            list.innerHTML = '';

            if (txs.length === 0) {
                list.innerHTML = `<li class="list-group-item text-center text-muted py-4">No point transaction logs yet.</li>`;
                return;
            }

            txs.forEach(tx => {
                const dateStr = new Date(tx.timestamp).toLocaleString();
                const sign = tx.transactionType === 'EARNED' ? '+' : '-';
                const pillClass = tx.transactionType === 'EARNED' ? 'bg-success' : 'bg-danger';

                list.innerHTML += `
                    <li class="list-group-item d-flex justify-content-between align-items-center py-3">
                        <div>
                            <span class="badge ${pillClass} me-2">${tx.transactionType}</span>
                            <small class="text-muted">${dateStr}</small>
                        </div>
                        <span class="fw-bold ${tx.transactionType === 'EARNED' ? 'text-success' : 'text-danger'}">${sign}${tx.amount} Points</span>
                    </li>
                `;
            });
        }
    } catch (err) {
        console.error("Error loading point transaction records", err);
    }
}
