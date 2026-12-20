const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const BASE_REDIRECT_URL = isLocal
    ? 'http://localhost:8080'
    : 'https://url-shortener-backend-6p26.onrender.com';
const BACKEND_URL = `${BASE_REDIRECT_URL}/api`;

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3200);
}

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatDate(dateString) {
    if (!dateString) return '—';
    const d = new Date(dateString);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
}

function isLinkExpired(link) {
    if (!link || !link.expiresAt) return false;
    return new Date(link.expiresAt).getTime() < Date.now();
}

async function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return;
    }
    const temp = document.createElement('textarea');
    temp.value = text;
    temp.style.position = 'fixed';
    temp.style.opacity = '0';
    document.body.appendChild(temp);
    temp.select();
    document.execCommand('copy');
    document.body.removeChild(temp);
}

// ==========================================
// 1. AUTH PAGE LOGIC (index.html)
// ==========================================
if (document.getElementById('login-card')) {
    if (localStorage.getItem('token')) {
        window.location.href = 'dashboard.html';
    }

    const landingView = document.getElementById('landing-view');
    const authView = document.getElementById('auth-view');
    const loginCard = document.getElementById('login-card');
    const registerCard = document.getElementById('register-card');
    const forgotCard = document.getElementById('forgot-card');
    const loginError = document.getElementById('login-error');
    const registerError = document.getElementById('register-error');
    const forgotError = document.getElementById('forgot-error');

    function openAuthView(mode) {
        if (landingView) landingView.classList.add('hidden');
        if (authView) authView.classList.remove('hidden');
        loginError.classList.add('hidden');
        registerError.classList.add('hidden');
        if (forgotError) forgotError.classList.add('hidden');
        if (forgotCard) forgotCard.classList.add('hidden');
        if (mode === 'register') {
            loginCard.classList.add('hidden');
            registerCard.classList.remove('hidden');
        } else {
            registerCard.classList.add('hidden');
            loginCard.classList.remove('hidden');
        }
    }

    document.getElementById('nav-signin-btn')?.addEventListener('click', () => openAuthView('login'));
    document.getElementById('nav-signup-btn')?.addEventListener('click', () => openAuthView('register'));
    document.getElementById('hero-signin-btn')?.addEventListener('click', () => openAuthView('login'));
    document.getElementById('hero-signup-btn')?.addEventListener('click', () => openAuthView('register'));
    document.getElementById('back-to-home')?.addEventListener('click', () => {
        if (authView) authView.classList.add('hidden');
        if (landingView) landingView.classList.remove('hidden');
    });

    document.querySelectorAll('.toggle-password').forEach((btn) => {
        btn.addEventListener('click', () => {
            const input = document.getElementById(btn.dataset.target);
            if (!input) return;
            const isHidden = input.type === 'password';
            input.type = isHidden ? 'text' : 'password';
            btn.textContent = isHidden ? 'Hide' : 'Show';
        });
    });

    document.getElementById('show-register').addEventListener('click', (e) => {
        e.preventDefault();
        loginError.classList.add('hidden');
        loginCard.classList.add('hidden');
        registerCard.classList.remove('hidden');
    });

    document.getElementById('show-login').addEventListener('click', (e) => {
        e.preventDefault();
        registerError.classList.add('hidden');
        registerCard.classList.add('hidden');
        if (forgotCard) forgotCard.classList.add('hidden');
        loginCard.classList.remove('hidden');
    });

    document.getElementById('show-forgot')?.addEventListener('click', (e) => {
        e.preventDefault();
        loginError.classList.add('hidden');
        if (forgotError) forgotError.classList.add('hidden');
        loginCard.classList.add('hidden');
        registerCard.classList.add('hidden');
        document.getElementById('forgot-request-form')?.classList.remove('hidden');
        document.getElementById('forgot-reset-form')?.classList.add('hidden');
        forgotCard?.classList.remove('hidden');
    });

    document.getElementById('forgot-back-login')?.addEventListener('click', (e) => {
        e.preventDefault();
        forgotCard?.classList.add('hidden');
        loginCard.classList.remove('hidden');
    });

    // Forgot Password - Step 1: Request OTP
    document.getElementById('forgot-request-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        forgotError.classList.add('hidden');
        const sendBtn = document.getElementById('forgot-send-btn');
        const email = document.getElementById('forgot-email').value.trim();

        sendBtn.disabled = true;
        sendBtn.textContent = 'Sending code...';
        try {
            const res = await fetch(`${BACKEND_URL}/auth/forgot-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });
            const data = await res.json().catch(() => null);
            if (res.ok) {
                showToast(data?.message || 'Reset code sent to your email.', 'success');
                document.getElementById('forgot-request-form').classList.add('hidden');
                document.getElementById('forgot-reset-form').classList.remove('hidden');
            } else {
                forgotError.textContent = data?.message || 'Could not send reset code.';
                forgotError.classList.remove('hidden');
            }
        } catch (err) {
            forgotError.textContent = 'Unable to connect to server.';
            forgotError.classList.remove('hidden');
        } finally {
            sendBtn.disabled = false;
            sendBtn.textContent = 'Send Reset Code';
        }
    });

    // Forgot Password - Step 2: Verify OTP & Update Password
    document.getElementById('forgot-reset-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        forgotError.classList.add('hidden');
        const resetBtn = document.getElementById('forgot-reset-btn');
        const email = document.getElementById('forgot-email').value.trim();
        const otp = document.getElementById('reset-otp').value.trim();
        const newPassword = document.getElementById('reset-new-password').value;

        resetBtn.disabled = true;
        resetBtn.textContent = 'Updating...';
        try {
            const res = await fetch(`${BACKEND_URL}/auth/reset-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, otp, newPassword })
            });
            const data = await res.json().catch(() => null);
            if (res.ok) {
                showToast('Password updated! Please sign in.', 'success');
                document.getElementById('login-email').value = email;
                forgotCard.classList.add('hidden');
                loginCard.classList.remove('hidden');
            } else {
                forgotError.textContent = data?.message || 'Invalid or expired reset code.';
                forgotError.classList.remove('hidden');
            }
        } catch (err) {
            forgotError.textContent = 'Unable to connect to server.';
            forgotError.classList.remove('hidden');
        } finally {
            resetBtn.disabled = false;
            resetBtn.textContent = 'Update Password';
        }
    });

    // Google Sign-In Initialization
    async function initGoogleSignIn() {
        try {
            const res = await fetch(`${BACKEND_URL}/auth/config`);
            if (!res.ok) return;
            const cfg = await res.json();
            if (!cfg.googleClientId) return;

            const section = document.getElementById('google-auth-section');
            const container = document.getElementById('google-btn-container');
            if (!section || !container) return;

            const setupGsi = () => {
                if (typeof google === 'undefined' || !google.accounts?.id) {
                    setTimeout(setupGsi, 300);
                    return;
                }
                google.accounts.id.initialize({
                    client_id: cfg.googleClientId,
                    callback: async (response) => {
                        try {
                            const authRes = await fetch(`${BACKEND_URL}/auth/google`, {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ credential: response.credential })
                            });
                            if (authRes.ok) {
                                const data = await authRes.json();
                                const payload = JSON.parse(atob(data.token.split('.')[1]));
                                localStorage.setItem('token', data.token);
                                localStorage.setItem('userEmail', payload.sub || 'Google User');
                                window.location.href = 'dashboard.html';
                            } else {
                                const err = await authRes.json().catch(() => null);
                                loginError.textContent = err?.message || 'Google sign-in failed.';
                                loginError.classList.remove('hidden');
                            }
                        } catch (err) {
                            loginError.textContent = 'Google sign-in error.';
                            loginError.classList.remove('hidden');
                        }
                    }
                });
                section.classList.remove('hidden');
                google.accounts.id.renderButton(container, {
                    theme: 'outline',
                    size: 'large',
                    width: 300,
                    text: 'continue_with'
                });
            };
            setupGsi();
        } catch (err) {
            // Silently ignore if backend unreachable on initial load
        }
    }
    initGoogleSignIn();

    document.getElementById('register-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        registerError.classList.add('hidden');
        const submitBtn = document.getElementById('register-submit');
        const email = document.getElementById('register-email').value.trim();
        const password = document.getElementById('register-password').value;

        submitBtn.disabled = true;
        submitBtn.textContent = 'Creating account...';

        try {
            const res = await fetch(`${BACKEND_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            if (res.ok) {
                showToast('Account created! Please sign in.', 'success');
                document.getElementById('login-email').value = email;
                document.getElementById('show-login').click();
            } else {
                const err = await res.json().catch(() => null);
                registerError.textContent = err?.message || 'Registration failed. Try another email.';
                registerError.classList.remove('hidden');
            }
        } catch (err) {
            registerError.textContent = 'Unable to connect to server.';
            registerError.classList.remove('hidden');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Create Account';
        }
    });

    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        loginError.classList.add('hidden');
        const submitBtn = document.getElementById('login-submit');
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;

        submitBtn.disabled = true;
        submitBtn.textContent = 'Signing in...';

        try {
            const res = await fetch(`${BACKEND_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            if (res.ok) {
                const data = await res.json();
                localStorage.setItem('token', data.token);
                localStorage.setItem('userEmail', email);
                window.location.href = 'dashboard.html';
            } else {
                const err = await res.json().catch(() => null);
                loginError.textContent = err?.message || 'Invalid email or password.';
                loginError.classList.remove('hidden');
            }
        } catch (err) {
            loginError.textContent = 'Unable to connect to server.';
            loginError.classList.remove('hidden');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Sign In';
        }
    });
}

// ==========================================
// 2. DASHBOARD PAGE LOGIC (dashboard.html)
// ==========================================
if (document.getElementById('shorten-form') && localStorage.getItem('token')) {
    const token = localStorage.getItem('token');

    let allLinks = [];
    let currentFilter = 'all';
    let searchQuery = '';
    let pendingDeleteAlias = null;
    let activeModalShortUrl = '';
    let activeModalAlias = '';
    let lastCreatedAlias = '';

    function renderQrCode(canvasId, url) {
        const canvas = document.getElementById(canvasId);
        if (!canvas || typeof qrcode === 'undefined') return;
        const qr = qrcode(0, 'M');
        qr.addData(url);
        qr.make();

        const count = qr.getModuleCount();
        const size = 200;
        const quietZone = 16;
        const cellSize = (size - quietZone * 2) / count;

        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);
        ctx.fillStyle = '#000000';

        for (let r = 0; r < count; r++) {
            for (let c = 0; c < count; c++) {
                if (qr.isDark(r, c)) {
                    ctx.fillRect(
                        Math.round(quietZone + c * cellSize),
                        Math.round(quietZone + r * cellSize),
                        Math.ceil(cellSize),
                        Math.ceil(cellSize)
                    );
                }
            }
        }
    }

    function downloadQrCanvas(canvasId, alias) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;
        const link = document.createElement('a');
        link.download = `qr-${alias || 'link'}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
    }

    const analyticsModal = document.getElementById('analytics-modal');
    const deleteModal = document.getElementById('delete-modal');

    function handleUnauthorized(status) {
        if (status === 401) {
            localStorage.clear();
            window.location.href = 'index.html';
            return true;
        }
        return false;
    }

    function updateStats(links) {
        const total = links.length;
        const expired = links.filter(isLinkExpired).length;
        const active = total - expired;

        document.getElementById('stat-total-links').textContent = total;
        document.getElementById('stat-active-links').textContent = active;
        document.getElementById('stat-expired-links').textContent = expired;
    }

    function renderLinks() {
        const tbody = document.getElementById('links-table-body');
        const filtered = allLinks.filter((link) => {
            const expired = isLinkExpired(link);
            if (currentFilter === 'active' && expired) return false;
            if (currentFilter === 'expired' && !expired) return false;

            if (searchQuery) {
                const q = searchQuery.toLowerCase();
                const orig = (link.originalUrl || '').toLowerCase();
                const alias = (link.shortAlias || '').toLowerCase();
                return orig.includes(q) || alias.includes(q);
            }
            return true;
        });

        if (filtered.length === 0) {
            const msg = allLinks.length === 0
                ? 'No links created yet. Shorten your first URL above!'
                : 'No links match your search or filter.';
            tbody.innerHTML = `<tr><td colspan="5" class="empty-row">${msg}</td></tr>`;
            return;
        }

        tbody.innerHTML = '';
        filtered.forEach((link) => {
            const alias = link.shortAlias;
            const shortUrl = `${BASE_REDIRECT_URL}/${alias}`;
            const expired = isLinkExpired(link);
            const statusHtml = expired
                ? '<span class="badge badge-expired">Expired</span>'
                : '<span class="badge badge-active">Active</span>';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td class="dest-cell" title="${escapeHtml(link.originalUrl)}">${escapeHtml(link.originalUrl)}</td>
                <td><a href="${escapeHtml(shortUrl)}" target="_blank" rel="noopener noreferrer" class="short-link-anchor">/${escapeHtml(alias)}</a></td>
                <td>${statusHtml}</td>
                <td style="color: var(--text-muted);">${formatDate(link.createdAt)}</td>
                <td>
                    <div class="action-group">
                        <button type="button" class="btn-table" data-action="copy" data-alias="${escapeHtml(alias)}">Copy</button>
                        <button type="button" class="btn-table" data-action="analytics" data-alias="${escapeHtml(alias)}">Analytics</button>
                        <button type="button" class="btn-table btn-table-danger" data-action="delete" data-alias="${escapeHtml(alias)}">Delete</button>
                    </div>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    async function fetchMyLinks() {
        try {
            const response = await fetch(`${BACKEND_URL}/my-links`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (handleUnauthorized(response.status)) return;

            if (response.ok) {
                const links = await response.json();
                allLinks = Array.isArray(links) ? links.slice().reverse() : [];
                updateStats(allLinks);
                renderLinks();
            } else {
                showToast('Could not load your links.', 'error');
            }
        } catch (error) {
            showToast('Server connection error.', 'error');
        }
    }

    // Create Short URL (auto or custom alias + optional expiry)
    document.getElementById('shorten-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const longUrl = document.getElementById('long-url').value.trim();
        const customAlias = document.getElementById('custom-alias').value.trim();
        const expiryValue = document.getElementById('expiry-days').value;
        const expiryDays = expiryValue ? parseInt(expiryValue, 10) : null;
        const submitBtn = document.getElementById('shorten-submit');

        submitBtn.disabled = true;
        submitBtn.textContent = 'Shortening...';

        const endpoint = customAlias ? `${BACKEND_URL}/custom` : `${BACKEND_URL}/shorten`;
        const payload = customAlias
            ? { longUrl, customAlias, expiryDays }
            : { longUrl, expiryDays };

        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });
            if (handleUnauthorized(response.status)) return;

            if (response.ok) {
                const data = await response.json();
                const alias = data.shortAlias || data.shortUrl || data.url || data.alias;
                const fullShortUrl = `${BASE_REDIRECT_URL}/${alias}`;

                document.getElementById('result-box').classList.remove('hidden');
                document.getElementById('shortened-url-output').value = fullShortUrl;
                document.getElementById('open-result-link').href = fullShortUrl;
                lastCreatedAlias = alias;
                renderQrCode('result-qr-canvas', fullShortUrl);

                document.getElementById('long-url').value = '';
                document.getElementById('custom-alias').value = '';
                document.getElementById('expiry-days').value = '';

                showToast('Short link created!', 'success');
                fetchMyLinks();
            } else {
                const err = await response.json().catch(() => null);
                showToast(err?.message || 'Failed to shorten URL.', 'error');
            }
        } catch (error) {
            showToast('Server connection error.', 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Shorten Link';
        }
    });

    // Result box copy button
    document.getElementById('copy-btn').addEventListener('click', async () => {
        const copyInput = document.getElementById('shortened-url-output');
        await copyToClipboard(copyInput.value);
        const btn = document.getElementById('copy-btn');
        btn.textContent = 'Copied!';
        showToast('Copied to clipboard!', 'success');
        setTimeout(() => {
            btn.textContent = 'Copy';
        }, 1800);
    });

    // Search & filter
    document.getElementById('search-links').addEventListener('input', (e) => {
        searchQuery = e.target.value.trim();
        renderLinks();
    });

    document.querySelectorAll('.filter-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderLinks();
        });
    });

    // Table action delegation
    document.getElementById('links-table-body').addEventListener('click', async (e) => {
        const btn = e.target.closest('button[data-action]');
        if (!btn) return;

        const action = btn.dataset.action;
        const alias = btn.dataset.alias;

        if (action === 'copy') {
            await copyToClipboard(`${BASE_REDIRECT_URL}/${alias}`);
            btn.textContent = 'Copied!';
            showToast(`Copied /${alias} to clipboard`, 'success');
            setTimeout(() => {
                btn.textContent = 'Copy';
            }, 1500);
        } else if (action === 'analytics') {
            openAnalyticsModal(alias);
        } else if (action === 'delete') {
            openDeleteModal(alias);
        }
    });

    async function openAnalyticsModal(alias) {
        const link = allLinks.find((l) => l.shortAlias === alias);
        activeModalShortUrl = `${BASE_REDIRECT_URL}/${alias}`;
        activeModalAlias = alias;
        renderQrCode('modal-qr-canvas', activeModalShortUrl);

        document.getElementById('modal-click-count').textContent = '...';
        const shortAnchor = document.getElementById('modal-short-url');
        shortAnchor.textContent = activeModalShortUrl;
        shortAnchor.href = activeModalShortUrl;
        document.getElementById('modal-original-url').textContent = link?.originalUrl || '—';
        document.getElementById('modal-created-at').textContent = formatDate(link?.createdAt);
        document.getElementById('modal-expires-at').textContent = link?.expiresAt ? formatDate(link.expiresAt) : 'Never';

        analyticsModal.classList.remove('hidden');

        try {
            const res = await fetch(`${BACKEND_URL}/analytics/${encodeURIComponent(alias)}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (handleUnauthorized(res.status)) return;

            if (res.ok) {
                const data = await res.json();
                document.getElementById('modal-click-count').textContent = data.clickCount ?? 0;
            } else {
                document.getElementById('modal-click-count').textContent = '—';
                showToast('Could not fetch analytics.', 'error');
            }
        } catch (err) {
            document.getElementById('modal-click-count').textContent = '—';
            showToast('Server error while fetching analytics.', 'error');
        }
    }

    function openDeleteModal(alias) {
        pendingDeleteAlias = alias;
        document.getElementById('delete-alias-label').textContent = `/${alias}`;
        deleteModal.classList.remove('hidden');
    }

    document.getElementById('close-analytics-modal').addEventListener('click', () => analyticsModal.classList.add('hidden'));
    document.getElementById('modal-done-btn').addEventListener('click', () => analyticsModal.classList.add('hidden'));
    document.getElementById('modal-copy-btn').addEventListener('click', async () => {
        if (!activeModalShortUrl) return;
        await copyToClipboard(activeModalShortUrl);
        showToast('Short URL copied!', 'success');
    });
    document.getElementById('modal-download-qr')?.addEventListener('click', () => {
        downloadQrCanvas('modal-qr-canvas', activeModalAlias);
    });
    document.getElementById('download-result-qr')?.addEventListener('click', () => {
        downloadQrCanvas('result-qr-canvas', lastCreatedAlias);
    });

    document.getElementById('close-delete-modal').addEventListener('click', () => deleteModal.classList.add('hidden'));
    document.getElementById('cancel-delete-btn').addEventListener('click', () => deleteModal.classList.add('hidden'));

    document.getElementById('confirm-delete-btn').addEventListener('click', async () => {
        if (!pendingDeleteAlias) return;
        const confirmBtn = document.getElementById('confirm-delete-btn');
        confirmBtn.disabled = true;
        confirmBtn.textContent = 'Deleting...';

        try {
            const res = await fetch(`${BACKEND_URL}/delete/${encodeURIComponent(pendingDeleteAlias)}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (handleUnauthorized(res.status)) return;

            if (res.ok) {
                deleteModal.classList.add('hidden');
                showToast(`Deleted /${pendingDeleteAlias}`, 'success');
                fetchMyLinks();
            } else {
                showToast('Could not delete link.', 'error');
            }
        } catch (err) {
            showToast('Server error while deleting link.', 'error');
        } finally {
            confirmBtn.disabled = false;
            confirmBtn.textContent = 'Delete';
            pendingDeleteAlias = null;
        }
    });

    // Close modals on backdrop click
    [analyticsModal, deleteModal].forEach((modal) => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.classList.add('hidden');
        });
    });

    fetchMyLinks();
}
