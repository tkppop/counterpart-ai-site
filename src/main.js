import {
    AlertCircle,
    BarChart3,
    Calendar,
    Check,
    ChevronDown,
    ExternalLink,
    FileText,
    Loader2,
    Menu,
    Plus,
    Receipt,
    Search,
    SearchX,
    Star,
    TrendingUp,
    X,
    createIcons,
} from 'lucide';
import { AGENTS, CATEGORIES } from './data/agents.js';

// -----------------------------------------------------------------------------
// CONFIGURATION (Environment variables injected by Vite at build time)
// -----------------------------------------------------------------------------
const CONFIG = {
    bookingApiUrl: (import.meta.env.VITE_BOOKING_API_URL || '/api/book').trim(),
    calendarBookingUrl: (import.meta.env.VITE_CALENDAR_BOOKING_URL || '').trim(),
    contactEmail: (import.meta.env.VITE_CONTACT_EMAIL || '').trim(),
};

const LUCIDE_ICONS = {
    AlertCircle,
    BarChart3,
    Calendar,
    Check,
    ChevronDown,
    ExternalLink,
    FileText,
    Loader2,
    Menu,
    Plus,
    Receipt,
    Search,
    SearchX,
    Star,
    TrendingUp,
    X,
};

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// -----------------------------------------------------------------------------
// 1. RENDER FEATURED 4 AGENTS ON HOME & ALL 19 ON DIRECTORY
// -----------------------------------------------------------------------------
function renderHomeFeatured() {
    const container = document.getElementById('home-featured-grid');
    if (!container) return;

    const order = [
        'close-more-quotes',
        'stop-wasting-ad-spend',
        'get-paid-faster',
        'protect-your-reputation',
    ];
    const featured = order.map((id) => AGENTS.find((a) => a.id === id)).filter(Boolean);

    container.innerHTML = featured
        .map((agent) => {
            const preselectValue = escapeHtml(`${agent.title} (${agent.role})`);
            return `
                <article class="bg-white rounded-2xl border border-hairline p-6 sm:p-7 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-5">
                    <div class="space-y-4">
                        <div class="flex items-center justify-between gap-2 flex-wrap">
                            <span class="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-surface text-secondary border border-hairline/60">
                                ${escapeHtml(agent.role)}
                            </span>
                            ${
                                agent.homeBadge
                                    ? `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${agent.homeBadgeStyle}">
                                        ${escapeHtml(agent.homeBadge)}
                                    </span>`
                                    : ''
                            }
                        </div>

                        <h3 class="text-xl sm:text-2xl font-extrabold text-midnight tracking-tightish">
                            ${escapeHtml(agent.title)}
                        </h3>

                        <div class="space-y-1">
                            <h4 class="text-[11px] font-bold uppercase tracking-wider text-muted">What it takes off your plate</h4>
                            <p class="text-[15px] text-secondary leading-[1.6]">${escapeHtml(agent.plate)}</p>
                        </div>

                        <div class="rounded-xl bg-band border border-hairline p-4 space-y-1">
                            <h4 class="text-[11px] font-bold uppercase tracking-wider text-midnight">When it acts on its own</h4>
                            <p class="text-sm text-secondary leading-[1.6]">${escapeHtml(agent.acts)}</p>
                        </div>
                    </div>

                    <div class="pt-1">
                        <button
                            type="button"
                            data-open-booking
                            data-agent="${preselectValue}"
                            class="inline-flex items-center gap-1.5 text-sm font-semibold text-cobalt hover:text-cobalt-hover transition-colors focus:outline-none"
                        >
                            Put this agent to work <span aria-hidden="true">&rarr;</span>
                        </button>
                    </div>
                </article>
            `;
        })
        .join('');
}

let activeCategory = 'All';
let searchQuery = '';

function renderCategoryPills() {
    const bar = document.getElementById('category-filter-bar');
    if (!bar) return;

    bar.innerHTML = CATEGORIES.map((cat) => {
        const count =
            cat === 'All' ? AGENTS.length : AGENTS.filter((a) => a.category === cat).length;
        const isActive = cat === activeCategory;
        const classes = isActive
            ? 'bg-midnight text-white border-midnight shadow-xs'
            : 'bg-white text-secondary border-hairline hover:text-midnight hover:border-zinc-300';
        return `
            <button
                type="button"
                role="tab"
                aria-selected="${isActive}"
                data-category="${escapeHtml(cat)}"
                class="px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${classes}"
            >
                ${escapeHtml(cat)} <span class="${isActive ? 'text-zinc-300' : 'text-muted'}">(${count})</span>
            </button>
        `;
    }).join('');
}

function renderDirectoryGrid() {
    const grid = document.getElementById('directory-agents-grid');
    const emptyState = document.getElementById('directory-empty-state');
    if (!grid || !emptyState) return;

    const q = searchQuery.trim().toLowerCase();
    const filtered = AGENTS.filter((agent) => {
        const matchesCategory = activeCategory === 'All' || agent.category === activeCategory;
        if (!matchesCategory) return false;
        if (!q) return true;
        const haystack =
            `${agent.title} ${agent.role} ${agent.category} ${agent.plate} ${agent.acts}`.toLowerCase();
        return haystack.includes(q);
    });

    if (filtered.length === 0) {
        grid.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }

    emptyState.classList.add('hidden');
    grid.innerHTML = filtered
        .map((agent) => {
            const preselectValue = escapeHtml(`${agent.title} (${agent.role})`);
            return `
                <article class="bg-white rounded-2xl border border-hairline p-6 sm:p-7 shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between gap-5">
                    <div class="space-y-4">
                        <div class="flex items-center justify-between gap-2 flex-wrap">
                            <div class="flex items-center gap-2 flex-wrap">
                                <span class="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-surface text-midnight border border-hairline/70">
                                    ${escapeHtml(agent.category)}
                                </span>
                                <span class="text-xs font-medium text-muted">${escapeHtml(agent.role)}</span>
                            </div>
                            ${
                                agent.featured
                                    ? `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cobalt-soft text-cobalt-text">
                                        Featured
                                    </span>`
                                    : ''
                            }
                        </div>

                        <h2 class="text-xl font-extrabold text-midnight tracking-tightish">
                            ${escapeHtml(agent.title)}
                        </h2>

                        <div class="space-y-1">
                            <h3 class="text-[11px] font-bold uppercase tracking-wider text-muted">What it takes off your plate</h3>
                            <p class="text-[15px] text-secondary leading-[1.6]">${escapeHtml(agent.plate)}</p>
                        </div>

                        <div class="rounded-xl bg-band border border-hairline p-4 space-y-1">
                            <h3 class="text-[11px] font-bold uppercase tracking-wider text-midnight">When it acts on its own</h3>
                            <p class="text-sm text-secondary leading-[1.6]">${escapeHtml(agent.acts)}</p>
                        </div>
                    </div>

                    <div class="pt-1">
                        <button
                            type="button"
                            data-open-booking
                            data-agent="${preselectValue}"
                            class="inline-flex items-center gap-1.5 text-sm font-semibold text-cobalt hover:text-cobalt-hover transition-colors focus:outline-none"
                        >
                            Request this agent <span aria-hidden="true">&rarr;</span>
                        </button>
                    </div>
                </article>
            `;
        })
        .join('');
}

function setDirectoryCategory(cat) {
    activeCategory = cat;
    renderCategoryPills();
    renderDirectoryGrid();
}

function resetDirectoryFilters() {
    activeCategory = 'All';
    searchQuery = '';
    const input = document.getElementById('agent-search-input');
    if (input) input.value = '';
    renderCategoryPills();
    renderDirectoryGrid();
}

function populateModalAgentSelect() {
    const select = document.getElementById('field-agent');
    if (!select) return;
    AGENTS.forEach((agent) => {
        const opt = document.createElement('option');
        const label = `${agent.title} (${agent.role})`;
        opt.value = label;
        opt.textContent = label;
        select.appendChild(opt);
    });
}

// -----------------------------------------------------------------------------
// 2. CLIENT-SIDE HASH ROUTER (#/ and #/agents)
// -----------------------------------------------------------------------------
function renderRoute() {
    const hash = window.location.hash || '#/';
    const isAgentsPage = hash.startsWith('#/agents');

    const homePage = document.getElementById('page-home');
    const agentsPage = document.getElementById('page-agents');
    const navAgentsDesktop = document.getElementById('nav-agents-desktop');
    const navAgentsMobile = document.getElementById('nav-agents-mobile');

    if (isAgentsPage) {
        homePage?.classList.add('hidden');
        agentsPage?.classList.remove('hidden');
        document.title = 'All Agents — Counterpart';
        if (navAgentsDesktop) {
            navAgentsDesktop.classList.add('text-midnight', 'font-semibold', 'border-b-2', 'border-cobalt');
            navAgentsDesktop.classList.remove('text-secondary');
        }
        if (navAgentsMobile) {
            navAgentsMobile.classList.add('bg-cobalt-soft', 'text-cobalt-text', 'font-semibold');
        }
    } else {
        agentsPage?.classList.add('hidden');
        homePage?.classList.remove('hidden');
        document.title = 'Counterpart — Put AI agents to work in your company';
        if (navAgentsDesktop) {
            navAgentsDesktop.classList.remove('text-midnight', 'font-semibold', 'border-b-2', 'border-cobalt');
            navAgentsDesktop.classList.add('text-secondary');
        }
        if (navAgentsMobile) {
            navAgentsMobile.classList.remove('bg-cobalt-soft', 'text-cobalt-text', 'font-semibold');
        }
    }

    window.scrollTo({ top: 0, behavior: 'instant' });
}

function navigateToSection(sectionId) {
    closeMobileMenu();
    const isAgentsPage = (window.location.hash || '#/').startsWith('#/agents');
    if (isAgentsPage) {
        window.location.hash = '#/';
        setTimeout(() => {
            const el = document.getElementById(sectionId);
            if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 60);
    } else {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
}

// -----------------------------------------------------------------------------
// 3. LIVE ACTIVITY FEED INTERACTIVITY
// -----------------------------------------------------------------------------
let currentFeedFilter = 'all';

function toggleDraft(panelId, btn) {
    const panel = document.getElementById(panelId);
    if (!panel) return;
    const isOpen = panel.getAttribute('data-open') === 'true';
    panel.setAttribute('data-open', isOpen ? 'false' : 'true');
    const span = btn.querySelector('span');
    const icon = btn.querySelector('svg, i');
    if (span) span.textContent = isOpen ? 'View draft' : 'Hide draft';
    if (icon) icon.style.transform = isOpen ? 'rotate(0deg)' : 'rotate(180deg)';
}

function updatePendingCount() {
    const pendingItems = document.querySelectorAll('.feed-item[data-status="pending"]');
    const badge = document.getElementById('feed-pending-badge');
    if (badge) {
        badge.textContent = String(pendingItems.length);
        badge.classList.toggle('hidden', pendingItems.length === 0);
    }
}

function applyFeedFilter() {
    const items = document.querySelectorAll('.feed-item');
    let visible = 0;
    items.forEach((item) => {
        const status = item.getAttribute('data-status');
        const show = currentFeedFilter === 'all' || status === currentFeedFilter;
        item.classList.toggle('hidden', !show);
        if (show) visible++;
    });

    const empty = document.getElementById('feed-empty-state');
    if (empty) {
        empty.classList.toggle('hidden', !(currentFeedFilter === 'pending' && visible === 0));
    }
}

function setFeedFilter(filter) {
    currentFeedFilter = filter;
    document.querySelectorAll('.feed-tab').forEach((tab) => {
        const active = tab.getAttribute('data-filter') === filter;
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
        if (active) {
            tab.classList.add('bg-white', 'text-midnight', 'shadow-sm', 'font-semibold');
            tab.classList.remove('text-secondary', 'font-medium');
        } else {
            tab.classList.remove('bg-white', 'text-midnight', 'shadow-sm', 'font-semibold');
            tab.classList.add('text-secondary', 'font-medium');
        }
    });
    applyFeedFilter();
}

function approveFeedItem(id) {
    const item = document.getElementById(`feed-item-${id}`);
    const pill = document.getElementById(`feed-pill-${id}`);
    const iconWrap = document.getElementById(`feed-icon-${id}`);
    const actions = document.getElementById(`feed-actions-${id}`);
    const undo = document.getElementById(`feed-undo-${id}`);

    if (!item) return;
    item.setAttribute('data-status', 'completed');

    if (pill) {
        pill.textContent = 'Completed';
        pill.className =
            'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emeraldBrand-soft text-emeraldBrand-text';
    }
    if (iconWrap) {
        iconWrap.className =
            'w-8 h-8 rounded-lg bg-emeraldBrand-soft text-emeraldBrand flex items-center justify-center shrink-0 mt-0.5';
    }
    if (actions) actions.classList.add('hidden');
    if (undo) undo.classList.remove('hidden');

    updatePendingCount();
    if (currentFeedFilter === 'pending') {
        setTimeout(applyFeedFilter, 450);
    }
}

function undoFeedItem(id) {
    const item = document.getElementById(`feed-item-${id}`);
    const pill = document.getElementById(`feed-pill-${id}`);
    const iconWrap = document.getElementById(`feed-icon-${id}`);
    const actions = document.getElementById(`feed-actions-${id}`);
    const undo = document.getElementById(`feed-undo-${id}`);

    if (!item) return;
    item.setAttribute('data-status', 'pending');

    if (pill) {
        pill.textContent = 'Needs Approval';
        pill.className =
            'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amberBrand-soft text-amberBrand-text border border-amber-200/80';
    }
    if (iconWrap) {
        iconWrap.className =
            'w-8 h-8 rounded-lg bg-amberBrand-soft text-amberBrand flex items-center justify-center shrink-0 mt-0.5 border border-amber-200/60';
    }
    if (actions) actions.classList.remove('hidden');
    if (undo) undo.classList.add('hidden');

    updatePendingCount();
    applyFeedFilter();
}

// -----------------------------------------------------------------------------
// 4. FAQ ACCORDION & MOBILE MENU
// -----------------------------------------------------------------------------
function toggleFaq(button) {
    const item = button.closest('.faq-item');
    if (!item) return;
    const isOpen = item.getAttribute('data-open') === 'true';
    item.setAttribute('data-open', isOpen ? 'false' : 'true');
    button.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
}

function closeMobileMenu() {
    const mobileMenu = document.getElementById('mobile-menu');
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    if (mobileMenu) mobileMenu.classList.add('hidden');
    if (mobileMenuBtn) mobileMenuBtn.setAttribute('aria-expanded', 'false');
}

// -----------------------------------------------------------------------------
// 5. BOOKING MODAL (Google Sheets Webhook + Optional Google Calendar Link)
// -----------------------------------------------------------------------------
let isSubmittingBooking = false;

function configureCalendarLinks() {
    if (!CONFIG.calendarBookingUrl) return;

    const directWrap = document.getElementById('booking-direct-calendar');
    const directLink = document.getElementById('booking-direct-calendar-link');
    const successBtn = document.getElementById('booking-success-calendar-btn');

    if (directWrap && directLink) {
        directLink.href = CONFIG.calendarBookingUrl;
        directWrap.classList.remove('hidden');
    }
    if (successBtn) {
        successBtn.href = CONFIG.calendarBookingUrl;
        successBtn.classList.remove('hidden');
        successBtn.classList.add('inline-flex');
    }
}

function setBookingSubmitting(submitting) {
    isSubmittingBooking = submitting;
    const btn = document.getElementById('booking-submit-btn');
    const label = document.getElementById('booking-submit-label');
    const spinner = document.getElementById('booking-submit-spinner');

    if (btn) btn.disabled = submitting;
    if (label) label.textContent = submitting ? 'Sending request...' : 'Request 15-Min Call';
    if (spinner) spinner.classList.toggle('hidden', !submitting);
}

function hideBookingError() {
    const errBox = document.getElementById('booking-error');
    const fallbackBox = document.getElementById('booking-error-fallback');
    if (errBox) errBox.classList.add('hidden');
    if (fallbackBox) fallbackBox.classList.add('hidden');
}

function showBookingError(message, payload) {
    const errBox = document.getElementById('booking-error');
    const errText = document.getElementById('booking-error-text');
    const fallbackBox = document.getElementById('booking-error-fallback');
    const fallbackLink = document.getElementById('booking-fallback-link');
    const fallbackLabel = document.getElementById('booking-fallback-label');

    if (errText) errText.textContent = message;
    if (errBox) errBox.classList.remove('hidden');

    if (fallbackBox && fallbackLink && fallbackLabel) {
        if (CONFIG.calendarBookingUrl) {
            fallbackLink.href = CONFIG.calendarBookingUrl;
            fallbackLabel.textContent = 'Book directly on Google Calendar';
            fallbackBox.classList.remove('hidden');
        } else if (CONFIG.contactEmail && payload) {
            const subject = encodeURIComponent(
                `15-Min Call Request — ${payload.company || payload.name}`
            );
            const body = encodeURIComponent(
                `Name: ${payload.name}\nEmail: ${payload.email}\nCompany: ${payload.company}\nPrimary Agent: ${payload.agent}\nNote: ${payload.note || '—'}`
            );
            fallbackLink.href = `mailto:${CONFIG.contactEmail}?subject=${subject}&body=${body}`;
            fallbackLabel.textContent = `Email ${CONFIG.contactEmail} directly`;
            fallbackBox.classList.remove('hidden');
        }
    }
}

function openBookingModal(preselectedAgent) {
    closeMobileMenu();
    const modal = document.getElementById('booking-modal');
    const bookingForm = document.getElementById('booking-form');
    const bookingSuccess = document.getElementById('booking-success');
    if (!modal) return;

    hideBookingError();
    setBookingSubmitting(false);

    if (bookingForm) {
        bookingForm.reset();
        bookingForm.classList.remove('hidden');
    }
    if (bookingSuccess) bookingSuccess.classList.add('hidden');

    const select = document.getElementById('field-agent');
    if (select) {
        select.value = preselectedAgent || 'Not sure yet — help me choose';
    }

    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.body.style.overflow = 'hidden';

    setTimeout(() => {
        const nameInput = document.getElementById('field-name');
        if (nameInput) nameInput.focus();
    }, 40);
}

function closeBookingModal() {
    const modal = document.getElementById('booking-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    document.body.style.overflow = '';
}

function validateBookingPayload(payload) {
    if (!payload.name || payload.name.length < 2) {
        return 'Please enter your full name.';
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!payload.email || !emailPattern.test(payload.email)) {
        return 'Please enter a valid work email address.';
    }
    if (!payload.company || payload.company.length < 2) {
        return 'Please enter your company name.';
    }
    return null;
}

async function handleBookingSubmit(event) {
    event.preventDefault();
    if (isSubmittingBooking) return;

    hideBookingError();

    const payload = {
        name: (document.getElementById('field-name')?.value || '').trim(),
        email: (document.getElementById('field-email')?.value || '').trim(),
        company: (document.getElementById('field-company')?.value || '').trim(),
        agent: document.getElementById('field-agent')?.value || 'Not sure yet — help me choose',
        note: (document.getElementById('field-note')?.value || '').trim(),
        website: (document.getElementById('field-website')?.value || '').trim(),
        sourceUrl: window.location.href,
        submittedAt: new Date().toISOString(),
    };

    const validationError = validateBookingPayload(payload);
    if (validationError) {
        showBookingError(validationError);
        return;
    }

    setBookingSubmitting(true);

    try {
        const isDirectGoogleScript = CONFIG.bookingApiUrl.includes('script.google.com');
        const response = await fetch(CONFIG.bookingApiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': isDirectGoogleScript ? 'text/plain;charset=utf-8' : 'application/json',
            },
            body: JSON.stringify(payload),
        });

        let data = {};
        try {
            data = await response.json();
        } catch {
            // Some webhook endpoints return plain text on success
        }

        if (!response.ok || data.ok === false) {
            const msg =
                data.code === 'NOT_CONFIGURED'
                    ? 'Booking intake is still being connected. Please try again shortly or reach out directly below.'
                    : data.error || 'Something went wrong sending your request. Please try again.';
            showBookingError(msg, payload);
            return;
        }

        const confirmName = document.getElementById('confirm-name');
        const confirmEmail = document.getElementById('confirm-email');
        const confirmCompany = document.getElementById('confirm-company');
        const confirmAgent = document.getElementById('confirm-agent');

        if (confirmName) confirmName.textContent = payload.name;
        if (confirmEmail) confirmEmail.textContent = payload.email;
        if (confirmCompany) confirmCompany.textContent = payload.company;
        if (confirmAgent) confirmAgent.textContent = payload.agent;

        document.getElementById('booking-form')?.classList.add('hidden');
        document.getElementById('booking-success')?.classList.remove('hidden');
    } catch {
        showBookingError(
            'Unable to reach the server right now. Check your connection and try again.',
            payload
        );
    } finally {
        setBookingSubmitting(false);
    }
}

// -----------------------------------------------------------------------------
// 6. EVENT WIRING & INITIALIZATION
// -----------------------------------------------------------------------------
function bindEvents() {
    document.addEventListener('click', (event) => {
        const openBtn = event.target.closest('[data-open-booking]');
        if (openBtn) {
            openBookingModal(openBtn.getAttribute('data-agent') || undefined);
            return;
        }

        if (event.target.closest('[data-close-booking]')) {
            closeBookingModal();
            return;
        }

        const navSectionBtn = event.target.closest('[data-nav-section]');
        if (navSectionBtn) {
            const sectionId = navSectionBtn.getAttribute('data-nav-section');
            if (sectionId) navigateToSection(sectionId);
            return;
        }

        if (event.target.closest('[data-close-mobile]')) {
            closeMobileMenu();
            return;
        }

        const feedTab = event.target.closest('.feed-tab[data-filter]');
        if (feedTab) {
            const filter = feedTab.getAttribute('data-filter');
            if (filter) setFeedFilter(filter);
            return;
        }

        const draftBtn = event.target.closest('[data-toggle-draft]');
        if (draftBtn) {
            const panelId = draftBtn.getAttribute('data-toggle-draft');
            if (panelId) toggleDraft(panelId, draftBtn);
            return;
        }

        const approveBtn = event.target.closest('[data-approve-feed]');
        if (approveBtn) {
            const id = approveBtn.getAttribute('data-approve-feed');
            if (id) approveFeedItem(id);
            return;
        }

        const undoBtn = event.target.closest('[data-undo-feed]');
        if (undoBtn) {
            const id = undoBtn.getAttribute('data-undo-feed');
            if (id) undoFeedItem(id);
            return;
        }

        const faqBtn = event.target.closest('[data-toggle-faq]');
        if (faqBtn) {
            toggleFaq(faqBtn);
            return;
        }

        const categoryBtn = event.target.closest('[data-category]');
        if (categoryBtn) {
            const cat = categoryBtn.getAttribute('data-category');
            if (cat) setDirectoryCategory(cat);
            return;
        }
    });

    const searchInput = document.getElementById('agent-search-input');
    searchInput?.addEventListener('input', (event) => {
        searchQuery = event.target.value;
        renderDirectoryGrid();
    });

    const resetBtn = document.getElementById('reset-directory-filters-btn');
    resetBtn?.addEventListener('click', resetDirectoryFilters);

    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    if (mobileMenuBtn && mobileMenu) {
        mobileMenuBtn.addEventListener('click', () => {
            const isHidden = mobileMenu.classList.toggle('hidden');
            mobileMenuBtn.setAttribute('aria-expanded', isHidden ? 'false' : 'true');
        });
    }

    const bookingForm = document.getElementById('booking-form');
    bookingForm?.addEventListener('submit', handleBookingSubmit);

    const modal = document.getElementById('booking-modal');
    modal?.addEventListener('click', (event) => {
        if (event.target === modal) closeBookingModal();
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && modal && !modal.classList.contains('hidden')) {
            closeBookingModal();
        }
    });

    window.addEventListener('hashchange', renderRoute);
}

document.addEventListener('DOMContentLoaded', () => {
    renderHomeFeatured();
    renderCategoryPills();
    renderDirectoryGrid();
    populateModalAgentSelect();
    configureCalendarLinks();
    bindEvents();

    if (!window.location.hash) {
        window.location.hash = '#/';
    }
    renderRoute();

    createIcons({ icons: LUCIDE_ICONS });
});
