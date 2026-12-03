// =============================================
//   FOODRESCUE - Main Script
//   Stage 1: Navigation + Mobile Nav
//   Stage 2: Donor Dashboard
//   Stage 3: Available Food Listings
// =============================================


// -----------------------------------------------
// 1. SECTION NAVIGATION
//    Shows/hides the correct <section> when any
//    nav link or CTA button is clicked.
// -----------------------------------------------

function showSection(id) {
    document.querySelectorAll('.page-section').forEach(section => {
        section.classList.remove('active');
    });

    const target = document.getElementById(id);
    if (target) {
        target.classList.add('active');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Highlight the matching nav link
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === '#' + id) {
            link.classList.add('active');
        }
    });

    // When switching to Available Listings, refresh the grid
    if (id === 'available-listings') {
        renderAvailableListings();
    }
    // When switching to Donor Dashboard, refresh its cards too
    if (id === 'donor-dashboard') {
        renderDonorListings();
    }
}

// Wire up every nav link
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const href      = link.getAttribute('href');
        const sectionId = href.replace('#', '');

        // how-it-works lives inside the home section
        if (sectionId === 'how-it-works') {
            showSection('home');
            setTimeout(() => {
                const el = document.getElementById(sectionId);
                if (el) el.scrollIntoView({ behavior: 'smooth' });
            }, 100);
        } else {
            showSection(sectionId);
        }
    });
});

// Landing page CTA buttons
const btnDonor = document.getElementById('btn-donor');
const btnNgo   = document.getElementById('btn-ngo');
if (btnDonor) btnDonor.addEventListener('click', () => showSection('donor-dashboard'));
if (btnNgo)   btnNgo.addEventListener('click',   () => showSection('available-listings'));


// -----------------------------------------------
// 2. MOBILE NAV TOGGLE
// -----------------------------------------------
const navToggle = document.querySelector('.nav-toggle');
const navLinks  = document.querySelector('.nav-links');

if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
    navLinks.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => navLinks.classList.remove('open'));
    });
}


// -----------------------------------------------
// 3. LOCALSTORAGE HELPERS
// -----------------------------------------------
const STORAGE_KEY = 'foodrescue_donations';

function getDonations() {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
}

function saveDonations(donations) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(donations));
}

function addDonation(donation) {
    const donations = getDonations();
    donations.unshift(donation);
    saveDonations(donations);
}

function deleteDonation(id) {
    saveDonations(getDonations().filter(d => d.id !== id));
}

/**
 * Marks a donation as Claimed and stores the NGO name + contact.
 * This updates status so both the Donor Dashboard and
 * Available Listings reflect the change immediately.
 */
function claimDonation(id, ngoName, ngoContact) {
    const donations = getDonations().map(d => {
        if (d.id === id) {
            return { ...d, status: 'Claimed', claimedBy: ngoName, claimedContact: ngoContact, claimedAt: new Date().toISOString() };
        }
        return d;
    });
    saveDonations(donations);
}


// -----------------------------------------------
// 4. SHARED UTILITIES
// -----------------------------------------------
const CATEGORY_ICONS = {
    'Cooked Meals':        '🍛',
    'Bakery & Bread':      '🥖',
    'Fruits & Vegetables': '🥦',
    'Beverages':           '🧃',
    'Snacks & Sweets':     '🍬',
    'Dairy Products':      '🥛',
    'Raw Ingredients':     '🌾',
    'Other':               '📦',
};

/** Escapes HTML to prevent injecting malicious content into the page. */
function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/** Formats a datetime string into a readable local format. */
function formatDateTime(isoString) {
    return new Date(isoString).toLocaleString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit', hour12: true
    });
}

/** Returns true if the pickup deadline is in the past. */
function isExpired(isoString) {
    return new Date(isoString) < new Date();
}

/**
 * Returns how many hours remain until the deadline.
 * Used to show "Expiring Soon" urgency badge.
 */
function hoursUntilExpiry(isoString) {
    return (new Date(isoString) - new Date()) / (1000 * 60 * 60);
}

/** Shows an error below an input. */
function showError(fieldId, message) {
    const input = document.getElementById(fieldId);
    const error = document.getElementById('error-' + fieldId);
    if (input) input.classList.add('error');
    if (error) error.textContent = message;
}

/** Clears the error state from one input. */
function clearError(fieldId) {
    const input = document.getElementById(fieldId);
    const error = document.getElementById('error-' + fieldId);
    if (input) input.classList.remove('error');
    if (error) error.textContent = '';
}


// -----------------------------------------------
// 5. DONOR FORM VALIDATION
// -----------------------------------------------
function validateDonationForm() {
    let valid = true;
    ['food-name', 'food-quantity', 'food-category', 'food-location', 'food-expiry', 'donor-name']
        .forEach(clearError);

    const name     = document.getElementById('food-name').value.trim();
    const quantity = document.getElementById('food-quantity').value.trim();
    const category = document.getElementById('food-category').value;
    const location = document.getElementById('food-location').value.trim();
    const expiry   = document.getElementById('food-expiry').value;
    const donor    = document.getElementById('donor-name').value.trim();

    if (!name) {
        showError('food-name', 'Please enter the food name.'); valid = false;
    } else if (name.length < 2) {
        showError('food-name', 'Name must be at least 2 characters.'); valid = false;
    }

    if (!quantity) {
        showError('food-quantity', 'Please enter a quantity.'); valid = false;
    } else if (isNaN(quantity) || Number(quantity) < 1) {
        showError('food-quantity', 'Quantity must be at least 1.'); valid = false;
    } else if (Number(quantity) > 10000) {
        showError('food-quantity', 'Max quantity is 10,000.'); valid = false;
    }

    if (!category) {
        showError('food-category', 'Please select a category.'); valid = false;
    }

    if (!location) {
        showError('food-location', 'Please enter a pickup location.'); valid = false;
    } else if (location.length < 3) {
        showError('food-location', 'Location must be at least 3 characters.'); valid = false;
    }

    if (!expiry) {
        showError('food-expiry', 'Please set a pickup deadline.'); valid = false;
    } else if (new Date(expiry) <= new Date()) {
        showError('food-expiry', 'Deadline must be in the future.'); valid = false;
    }

    if (!donor) {
        showError('donor-name', 'Please enter your name or organisation.'); valid = false;
    } else if (donor.length < 2) {
        showError('donor-name', 'Name must be at least 2 characters.'); valid = false;
    }

    return valid;
}


// -----------------------------------------------
// 6. DONOR DASHBOARD — RENDER
// -----------------------------------------------

/** Builds one donor-side card as an HTML string. */
function buildDonationCard(donation) {
    const icon    = CATEGORY_ICONS[donation.category] || '📦';
    const expired = isExpired(donation.expiry);

    let status, badgeClass;
    if (donation.status === 'Claimed') {
        status = 'Claimed'; badgeClass = 'badge-claimed';
    } else if (expired) {
        status = 'Expired'; badgeClass = 'badge-urgent';
    } else {
        status = 'Available'; badgeClass = 'badge-available';
    }

    return `
        <div class="donation-card" id="card-${donation.id}" data-status="${status}">
            <div class="donation-card-header">
                <div>
                    <div class="donation-card-title">${icon} ${escapeHtml(donation.foodName)}</div>
                    <div class="donation-card-meta">Posted by ${escapeHtml(donation.donorName)}</div>
                </div>
                <span class="badge ${badgeClass}">${status}</span>
            </div>
            <div class="donation-card-body">
                <div class="donation-info-row">
                    <span>📦</span>
                    <span>${escapeHtml(String(donation.quantity))} ${escapeHtml(donation.unit)} · ${escapeHtml(donation.category)}</span>
                </div>
                <div class="donation-info-row">
                    <span>📍</span>
                    <span>${escapeHtml(donation.location)}</span>
                </div>
                <div class="donation-info-row">
                    <span>⏰</span>
                    <span>Pickup by ${formatDateTime(donation.expiry)}</span>
                </div>
                ${donation.status === 'Claimed' ? `
                <div class="donation-info-row" style="color:var(--color-secondary-dark); font-weight:600;">
                    <span>🤝</span>
                    <span>Claimed by ${escapeHtml(donation.claimedBy)}</span>
                </div>` : ''}
            </div>
            <div class="donation-card-footer">
                <span style="font-size:0.8rem; color:var(--color-text-light);">
                    Listed on ${new Date(donation.createdAt).toLocaleDateString('en-IN', { day:'2-digit', month:'short' })}
                </span>
                <button class="btn-delete" onclick="handleDelete('${donation.id}')">
                    🗑 Delete
                </button>
            </div>
        </div>`;
}

/** Renders all donor cards, then applies the current filter. */
function renderDonorListings() {
    const donations  = getDonations();
    const grid       = document.getElementById('donor-listings-grid');
    const emptyState = document.getElementById('donor-empty-state');
    if (!grid) return;

    if (donations.length === 0) {
        grid.innerHTML = '';
        if (emptyState) emptyState.classList.remove('hidden');
    } else {
        if (emptyState) emptyState.classList.add('hidden');
        grid.innerHTML = donations.map(buildDonationCard).join('');
        applyDonorFilter(currentDonorFilter);
    }
    updateDonorSummary(donations);
}

function updateDonorSummary(donations) {
    const totalEl     = document.getElementById('donor-total-count');
    const availableEl = document.getElementById('donor-available-count');
    const claimedEl   = document.getElementById('donor-claimed-count');
    if (!totalEl) return;
    const claimed   = donations.filter(d => d.status === 'Claimed').length;
    totalEl.textContent     = donations.length;
    availableEl.textContent = donations.length - claimed;
    claimedEl.textContent   = claimed;
}


// -----------------------------------------------
// 7. DONOR FILTER BUTTONS
// -----------------------------------------------
let currentDonorFilter = 'all';

function applyDonorFilter(filter) {
    currentDonorFilter = filter;
    document.querySelectorAll('.donation-card').forEach(card => {
        const status = card.dataset.status;
        if (filter === 'all') {
            card.classList.remove('hidden');
        } else {
            card.classList.toggle('hidden', status !== filter);
        }
    });
}

document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        applyDonorFilter(btn.dataset.filter);
    });
});


// -----------------------------------------------
// 8. DELETE HANDLER (Donor Dashboard)
// -----------------------------------------------
function handleDelete(id) {
    if (!confirm('Remove this donation listing?')) return;
    deleteDonation(id);
    renderDonorListings();
    // Refresh available listings too in case user switches back
    renderAvailableListings();
}


// -----------------------------------------------
// 9. DONOR FORM SUBMIT
// -----------------------------------------------
const donationForm = document.getElementById('donation-form');
if (donationForm) {
    donationForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!validateDonationForm()) return;

        const donation = {
            id:        'don_' + Date.now(),
            foodName:  document.getElementById('food-name').value.trim(),
            quantity:  Number(document.getElementById('food-quantity').value),
            unit:      document.getElementById('food-unit').value,
            category:  document.getElementById('food-category').value,
            location:  document.getElementById('food-location').value.trim(),
            expiry:    document.getElementById('food-expiry').value,
            donorName: document.getElementById('donor-name').value.trim(),
            status:    'Available',
            createdAt: new Date().toISOString(),
        };

        addDonation(donation);
        renderDonorListings();

        const successMsg = document.getElementById('form-success');
        if (successMsg) {
            successMsg.classList.remove('hidden');
            setTimeout(() => successMsg.classList.add('hidden'), 3000);
        }
        donationForm.reset();
    });
}

// Set minimum date for expiry input so past times can't be selected
const expiryInput = document.getElementById('food-expiry');
if (expiryInput) {
    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    expiryInput.min = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}


// -----------------------------------------------
// 10. AVAILABLE LISTINGS — RENDER
// -----------------------------------------------

/**
 * Builds one available-food card as an HTML string.
 * Only called for donations that are Available and not expired.
 */
function buildAvailableCard(donation) {
    const icon   = CATEGORY_ICONS[donation.category] || '📦';
    const hours  = hoursUntilExpiry(donation.expiry);
    const urgent = hours > 0 && hours < 3; // expiring within 3 hours = urgent

    return `
        <div class="available-food-card" id="avail-${donation.id}" data-id="${donation.id}"
             data-category="${escapeHtml(donation.category)}"
             data-name="${escapeHtml(donation.foodName.toLowerCase())}"
             data-location="${escapeHtml(donation.location.toLowerCase())}">
            ${urgent ? '<span class="urgency-badge">⚡ Expiring Soon</span>' : ''}
            <div class="available-food-card-header">
                <div>
                    <div class="available-food-card-title">${icon} ${escapeHtml(donation.foodName)}</div>
                    <div class="available-food-card-category">${escapeHtml(donation.category)}</div>
                </div>
                <span class="badge badge-available">Available</span>
            </div>
            <div class="available-food-card-body">
                <div class="available-info-row">
                    <span>📦</span>
                    <span><strong>${escapeHtml(String(donation.quantity))} ${escapeHtml(donation.unit)}</strong> available</span>
                </div>
                <div class="available-info-row">
                    <span>📍</span>
                    <span>${escapeHtml(donation.location)}</span>
                </div>
                <div class="available-info-row">
                    <span>⏰</span>
                    <span>Pickup by <strong>${formatDateTime(donation.expiry)}</strong></span>
                </div>
            </div>
            <div class="available-food-card-footer">
                <div class="donor-info">
                    Donated by <strong>${escapeHtml(donation.donorName)}</strong>
                    · Listed ${new Date(donation.createdAt).toLocaleDateString('en-IN', { day:'2-digit', month:'short' })}
                </div>
                <button class="btn-ai-tip" onclick="fetchAiTip('${donation.id}', this)" title="Get AI-powered safety and pickup advice">
                    ✨ AI Safety &amp; Pickup Tip
                </button>
                <div class="ai-tip-box hidden" id="ai-tip-${donation.id}"></div>
                <button class="btn-claim" onclick="openClaimModal('${donation.id}')">
                    🤝 Claim Donation
                </button>
            </div>
        </div>`;
}


// -----------------------------------------------
// GEMINI API KEY — save / load
// -----------------------------------------------
const GEMINI_KEY_STORAGE = 'foodrescue_gemini_key';

function getGeminiKey() {
    return localStorage.getItem(GEMINI_KEY_STORAGE) || '';
}

function saveGeminiKey(key) {
    localStorage.setItem(GEMINI_KEY_STORAGE, key);
}

/** Wires up the Save Key button and pre-fills the input if a key already exists. */
function initGeminiKeyPanel() {
    const input     = document.getElementById('gemini-api-key-input');
    const saveBtn   = document.getElementById('btn-save-gemini-key');
    const statusEl  = document.getElementById('gemini-key-status');
    if (!input || !saveBtn) return;

    // Pre-fill masked value if a key is already stored
    const existing = getGeminiKey();
    if (existing) {
        input.value = existing;
        statusEl.textContent = '✅ Key loaded from storage.';
        statusEl.className = 'gemini-key-hint gemini-key-hint--ok';
    }

    saveBtn.addEventListener('click', () => {
        const key = input.value.trim();
        if (!key) {
            statusEl.textContent = '⚠️ Please paste your Gemini API key first.';
            statusEl.className = 'gemini-key-hint gemini-key-hint--warn';
            return;
        }
        saveGeminiKey(key);
        statusEl.textContent = '✅ Key saved to localStorage.';
        statusEl.className = 'gemini-key-hint gemini-key-hint--ok';
    });
}


// -----------------------------------------------
// GEMINI AI TIP — fetch and render
// -----------------------------------------------

/**
 * Calls the Gemini API to get a food-safety tip and NGO pickup checklist
 * for the given donation, then displays the result inside the card.
 *
 * @param {string} donationId  - ID of the donation
 * @param {HTMLButtonElement} btn - The button that was clicked
 */
async function fetchAiTip(donationId, btn) {
    const savedKey = getGeminiKey();
    if (!savedKey) {
        alert('Please save your Gemini API key at the top of the page first.');
        return;
    }

    // Retrieve donation details so we can build a specific prompt
    const donations = getDonations();
    const donation  = donations.find(d => d.id === donationId);
    if (!donation) return;

    const tipBox = document.getElementById('ai-tip-' + donationId);
    if (!tipBox) return;

    // Show loading state
    btn.disabled = true;
    btn.textContent = '⏳ Thinking…';
    tipBox.classList.remove('hidden');
    tipBox.innerHTML = '<div class="ai-tip-loading"><span class="ai-tip-spinner"></span> Asking Gemini…</div>';

    const prompt =
        `You are a food-safety and logistics expert helping NGOs rescue surplus food.\n` +
        `Food item: "${donation.foodName}" (${donation.quantity} ${donation.unit}, category: ${donation.category}).\n` +
        `Pickup location: ${donation.location}. Pickup deadline: ${formatDateTime(donation.expiry)}.\n\n` +
        `Provide exactly:\n` +
        `1. A 2-sentence food safety and shelf-life tip specific to this food item.\n` +
        `2. A short 2-item NGO pickup checklist for safely collecting this item.\n\n` +
        `Format your reply with these exact headings:\n` +
        `**Food Safety Tip:**\n<your 2-sentence tip>\n\n` +
        `**NGO Pickup Checklist:**\n- <item 1>\n- <item 2>`;

    const requestBody = {
        contents: [{ parts: [{ text: prompt }] }]
    };

    try {
        const response = await fetch(
            'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-goog-api-key': savedKey
                },
                body: JSON.stringify(requestBody)
            }
        );

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            const errMsg  = errData?.error?.message || `HTTP ${response.status}`;
            throw new Error(errMsg);
        }

        const data   = await response.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';

        if (!rawText) throw new Error('Empty response from Gemini.');

        tipBox.innerHTML = renderAiTip(rawText);
        btn.textContent = '✨ Refresh Tip';
    } catch (err) {
        tipBox.innerHTML = `<div class="ai-tip-error">⚠️ ${escapeHtml(err.message)}</div>`;
        btn.textContent = '✨ AI Safety &amp; Pickup Tip';
    } finally {
        btn.disabled = false;
    }
}

/**
 * Converts the raw Gemini markdown-ish text into clean HTML
 * for display inside the tip box.
 */
function renderAiTip(raw) {
    // Split on the two expected headings
    const safetyMatch   = raw.match(/\*\*Food Safety Tip:\*\*\s*([\s\S]*?)(?=\*\*NGO Pickup Checklist:\*\*|$)/i);
    const checklistMatch = raw.match(/\*\*NGO Pickup Checklist:\*\*\s*([\s\S]*?)$/i);

    let html = '<div class="ai-tip-content">';
    html += '<div class="ai-tip-badge">✨ AI-Generated Tip</div>';

    if (safetyMatch && safetyMatch[1].trim()) {
        html += `<div class="ai-tip-section">
                    <div class="ai-tip-section-title">🛡️ Food Safety Tip</div>
                    <p class="ai-tip-text">${escapeHtml(safetyMatch[1].trim())}</p>
                 </div>`;
    }

    if (checklistMatch && checklistMatch[1].trim()) {
        const items = checklistMatch[1].trim()
            .split('\n')
            .map(l => l.replace(/^[-•*]\s*/, '').trim())
            .filter(l => l.length > 0);

        html += `<div class="ai-tip-section">
                    <div class="ai-tip-section-title">📋 NGO Pickup Checklist</div>
                    <ul class="ai-tip-checklist">
                        ${items.map(item => `<li>${escapeHtml(item)}</li>`).join('')}
                    </ul>
                 </div>`;
    }

    // Fallback: show raw text if headings weren't matched
    if (!safetyMatch && !checklistMatch) {
        html += `<p class="ai-tip-text">${escapeHtml(raw.trim())}</p>`;
    }

    html += '<div class="ai-tip-disclaimer">AI-generated. Verify before distribution.</div>';
    html += '</div>';
    return html;
}

/** Reads donations from storage and renders only Available, non-expired ones. */
function renderAvailableListings() {
    const all       = getDonations();
    const grid      = document.getElementById('available-listings-grid');
    const emptyEl   = document.getElementById('available-empty-state');
    const countEl   = document.getElementById('available-listings-count');
    if (!grid) return;

    // Only show donations that are Available AND not expired
    const available = all.filter(d => d.status === 'Available' && !isExpired(d.expiry));

    if (available.length === 0) {
        grid.innerHTML = '';
        if (emptyEl)  emptyEl.classList.remove('hidden');
        if (countEl)  countEl.textContent = '0';
    } else {
        if (emptyEl)  emptyEl.classList.add('hidden');
        grid.innerHTML = available.map(buildAvailableCard).join('');
        if (countEl) countEl.textContent = available.length;
        // Re-apply any active search/filter
        applyListingsFilters();
    }
}


// -----------------------------------------------
// 11. SEARCH & CATEGORY FILTER (Available page)
// -----------------------------------------------

/**
 * Reads the current search term and category dropdown,
 * then hides cards that don't match both conditions.
 */
function applyListingsFilters() {
    const searchTerm = (document.getElementById('listings-search')?.value || '').toLowerCase().trim();
    const category   = document.getElementById('listings-category-filter')?.value || 'all';

    let visibleCount = 0;

    document.querySelectorAll('.available-food-card').forEach(card => {
        const cardName     = card.dataset.name     || '';
        const cardLocation = card.dataset.location || '';
        const cardCategory = card.dataset.category || '';

        const matchesSearch   = !searchTerm || cardName.includes(searchTerm) || cardLocation.includes(searchTerm);
        const matchesCategory = category === 'all' || cardCategory === category;

        if (matchesSearch && matchesCategory) {
            card.classList.remove('hidden');
            visibleCount++;
        } else {
            card.classList.add('hidden');
        }
    });

    // Update the count banner to reflect filtered results
    const countEl = document.getElementById('available-listings-count');
    if (countEl) countEl.textContent = visibleCount;

    // Show empty state if nothing passes both filters
    const emptyEl = document.getElementById('available-empty-state');
    if (emptyEl) {
        if (visibleCount === 0) {
            emptyEl.classList.remove('hidden');
            emptyEl.querySelector('h3').textContent = 'No results found';
            emptyEl.querySelector('p').textContent = 'Try a different search term or category';
        } else {
            emptyEl.classList.add('hidden');
        }
    }
}

// Attach search and filter event listeners
const searchInput = document.getElementById('listings-search');
if (searchInput) {
    searchInput.addEventListener('input', applyListingsFilters);
}

const categoryFilter = document.getElementById('listings-category-filter');
if (categoryFilter) {
    categoryFilter.addEventListener('change', applyListingsFilters);
}

// Clear filters button resets search and category dropdown
const clearFiltersBtn = document.getElementById('clear-filters');
if (clearFiltersBtn) {
    clearFiltersBtn.addEventListener('click', () => {
        if (searchInput)  searchInput.value  = '';
        if (categoryFilter) categoryFilter.value = 'all';
        applyListingsFilters();
    });
}


// -----------------------------------------------
// 12. CLAIM MODAL
// -----------------------------------------------
let claimTargetId = null; // stores which donation is being claimed

/** Opens the modal and remembers the donation id. */
function openClaimModal(donationId) {
    claimTargetId = donationId;
    // Clear previous input and errors
    const ngoNameInput    = document.getElementById('ngo-name-input');
    const ngoContactInput = document.getElementById('ngo-contact-input');
    if (ngoNameInput)    { ngoNameInput.value = '';    clearError('ngo-name');    }
    if (ngoContactInput) { ngoContactInput.value = ''; clearError('ngo-contact'); }

    const overlay = document.getElementById('claim-modal-overlay');
    if (overlay) overlay.classList.add('active');
}

/** Closes the modal without doing anything. */
function closeClaimModal() {
    claimTargetId = null;
    const overlay = document.getElementById('claim-modal-overlay');
    if (overlay) overlay.classList.remove('active');
}

/** Validates the two modal fields. Returns true if both are filled correctly. */
function validateClaimModal() {
    let valid = true;
    clearError('ngo-name');
    clearError('ngo-contact');

    const ngoName    = document.getElementById('ngo-name-input')?.value.trim()    || '';
    const ngoContact = document.getElementById('ngo-contact-input')?.value.trim() || '';

    if (!ngoName || ngoName.length < 2) {
        showError('ngo-name', 'Please enter your NGO or organisation name.'); valid = false;
    }
    if (!ngoContact || ngoContact.length < 7) {
        showError('ngo-contact', 'Please enter a valid contact number.'); valid = false;
    }

    return valid;
}

// Cancel button closes the modal
const btnModalCancel = document.getElementById('btn-modal-cancel');
if (btnModalCancel) {
    btnModalCancel.addEventListener('click', closeClaimModal);
}

// Clicking outside the modal box also closes it
const modalOverlay = document.getElementById('claim-modal-overlay');
if (modalOverlay) {
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) closeClaimModal();
    });
}

// Confirm button validates and then marks the donation as Claimed
const btnModalConfirm = document.getElementById('btn-modal-confirm');
if (btnModalConfirm) {
    btnModalConfirm.addEventListener('click', () => {
        if (!validateClaimModal()) return;

        const ngoName    = document.getElementById('ngo-name-input').value.trim();
        const ngoContact = document.getElementById('ngo-contact-input').value.trim();

        claimDonation(claimTargetId, ngoName, ngoContact);

        closeClaimModal();

        // Refresh both listings so both dashboards show the updated status
        renderAvailableListings();
        renderDonorListings();

        // Brief confirmation alert
        showClaimSuccessToast(ngoName);
    });
}


// -----------------------------------------------
// 13. CLAIM SUCCESS TOAST
//     A small pop-up at the bottom of the screen
//     that disappears after 3 seconds.
// -----------------------------------------------
function showClaimSuccessToast(ngoName) {
    // Remove any existing toast
    const existing = document.getElementById('claim-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'claim-toast';
    toast.style.cssText = `
        position: fixed;
        bottom: 32px;
        left: 50%;
        transform: translateX(-50%);
        background: var(--color-primary-dark);
        color: white;
        padding: 14px 28px;
        border-radius: 9999px;
        font-size: 0.95rem;
        font-weight: 600;
        box-shadow: 0 8px 32px rgba(39,174,96,0.4);
        z-index: 9999;
        animation: slideIn 0.3s ease;
        white-space: nowrap;
    `;
    toast.textContent = `✅ Donation claimed by ${ngoName}!`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3500);
}


// -----------------------------------------------
// 14. INITIALISE ON PAGE LOAD
// -----------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
    renderDonorListings();
    renderAvailableListings();
    initGeminiKeyPanel();
});
