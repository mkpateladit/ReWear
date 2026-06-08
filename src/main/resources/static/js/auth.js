const API_BASE = '';

// Local token management
function saveToken(token) {
    localStorage.setItem('rewear_jwt', token);
}

function getToken() {
    return localStorage.getItem('rewear_jwt');
}

function removeToken() {
    localStorage.removeItem('rewear_jwt');
    sessionStorage.removeItem('rewear_user');
}

function isAuthenticated() {
    return !!getToken();
}

function getAuthHeaders() {
    const token = getToken();
    return token ? { 'Authorization': `Bearer ${token}` } : {};
}

// Request profile details
async function fetchCurrentUser() {
    if (!isAuthenticated()) return null;
    try {
        const response = await fetch(`${API_BASE}/api/auth/me`, {
            headers: {
                ...getAuthHeaders()
            }
        });
        if (response.ok) {
            const user = await response.json();
            sessionStorage.setItem('rewear_user', JSON.stringify(user));
            return user;
        } else {
            // Expired token
            logout();
            return null;
        }
    } catch (e) {
        console.error("Error fetching user profile", e);
        return null;
    }
}

function getCurrentUserLocal() {
    const userStr = sessionStorage.getItem('rewear_user');
    return userStr ? JSON.parse(userStr) : null;
}

// Render dynamic navbar controls
function updateNavbar() {
    const navAuthSection = document.getElementById('nav-auth-section');
    if (!navAuthSection) return;

    const user = getCurrentUserLocal();

    if (isAuthenticated() && user) {
        let adminLink = '';
        if (user.role === 'ADMIN') {
            adminLink = `<li class="nav-item"><a class="nav-link" href="admin.html">Admin Panel</a></li>`;
        }

        navAuthSection.innerHTML = `
            <ul class="navbar-nav ms-auto align-items-center">
                <li class="nav-item">
                    <a class="nav-link" href="index.html">Marketplace</a>
                </li>
                <li class="nav-item">
                    <a class="nav-link" href="dashboard.html">Dashboard</a>
                </li>
                ${adminLink}
                <li class="nav-item me-3">
                    <div class="points-badge">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-coin" viewBox="0 0 16 16">
                          <path d="M5.5 9.511c.076.04.158.082.244.122.54.254 1.282.515 2.141.515.857 0 1.599-.26 2.14-.515.087-.04.169-.082.245-.122V12h-4.77v-2.489zm0-1.129v1.13c.076-.04.158-.082.244-.122.54-.254 1.282-.515 2.141-.515.857 0 1.599.26 2.14.515.087.04.169.082.245.122v-1.13c-.08-.044-.167-.091-.26-.135-.515-.246-1.21-.486-2.125-.486-.914 0-1.61.24-2.124.486-.093.044-.18.09-.26.135z"/>
                          <path d="M4 4.5c0-.828 1.79-1.5 4-1.5s4 .672 4 1.5S10.21 6 8 6s-4-.672-4-1.5zm4 7c1.88 0 3.43-.48 3.87-1.11A2 2 0 0 0 12 10V5.176C11.267 5.688 9.71 6 8 6s-3.267-.312-4-.824V10c0 .341.082.66.23.94a4.1 4.1 0 0 0 3.87 1.11c-.052-.37-.08-.748-.08-1.13v-.37H4v.94z"/>
                        </svg>
                        <span>${user.pointsBalance} pts</span>
                    </div>
                </li>
                <li class="nav-item">
                    <span class="navbar-text me-3 fw-bold text-primary">Hi, ${user.username}</span>
                </li>
                <li class="nav-item">
                    <button class="btn btn-outline-danger btn-sm rounded-pill px-3" onclick="logout()">Logout</button>
                </li>
            </ul>
        `;
    } else {
        navAuthSection.innerHTML = `
            <ul class="navbar-nav ms-auto align-items-center">
                <li class="nav-item">
                    <a class="nav-link" href="index.html">Marketplace</a>
                </li>
                <li class="nav-item">
                    <a class="nav-link" href="#" data-bs-toggle="modal" data-bs-target="#loginModal">Login</a>
                </li>
                <li class="nav-item">
                    <button class="btn btn-primary-custom" data-bs-toggle="modal" data-bs-target="#signupModal">Join ReWear</button>
                </li>
            </ul>
        `;
    }
}

function logout() {
    removeToken();
    window.location.href = 'index.html';
}

function enforceAuthGuard() {
    const pageName = window.location.pathname.split("/").pop();
    const user = getCurrentUserLocal();

    if ((pageName === 'dashboard.html' || pageName === 'admin.html') && !isAuthenticated()) {
        window.location.href = 'index.html';
        return;
    }

    if (pageName === 'admin.html' && user && user.role !== 'ADMIN') {
        window.location.href = 'dashboard.html';
        return;
    }
}

document.addEventListener("DOMContentLoaded", async () => {
    if (isAuthenticated() && !getCurrentUserLocal()) {
        await fetchCurrentUser();
    }
    updateNavbar();
    enforceAuthGuard();
});
