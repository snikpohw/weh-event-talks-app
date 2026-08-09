document.addEventListener('DOMContentLoaded', () => {
    // State management
    let allNotes = [];
    let selectedNoteIds = new Set();
    let activeCategory = 'ALL';
    let searchQuery = '';
    let activeTweetText = '';

    // DOM Elements
    const refreshBtn = document.getElementById('refreshBtn');
    const refreshSpinner = document.getElementById('refreshSpinner');
    const exportCsvBtn = document.getElementById('exportCsvBtn');
    const searchInput = document.getElementById('searchInput');
    const clearSearchBtn = document.getElementById('clearSearch');
    const categoryFilters = document.getElementById('categoryFilters');
    const notesGrid = document.getElementById('notesGrid');
    const emptyState = document.getElementById('emptyState');
    const resetFiltersBtn = document.getElementById('resetFiltersBtn');

    // Stats Elements
    const statTotalNotes = document.getElementById('statTotalNotes');
    const statLastUpdated = document.getElementById('statLastUpdated');
    const statSelectedCount = document.getElementById('statSelectedCount');

    // Batch Tweet Elements
    const tweetSelectedBtn = document.getElementById('tweetSelectedBtn');
    const batchCountBadge = document.getElementById('batchCountBadge');

    // Modal Elements
    const tweetModal = document.getElementById('tweetModal');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const tweetTextarea = document.getElementById('tweetTextarea');
    const charCount = document.getElementById('charCount');
    const charCounter = document.getElementById('charCounter');
    const copyTweetBtn = document.getElementById('copyTweetBtn');
    const sendTweetBtn = document.getElementById('sendTweetBtn');
    const toastNotification = document.getElementById('toastNotification');
    const toastMessage = document.getElementById('toastMessage');

    // Fetch Release Notes from Flask Backend
    async function loadReleaseNotes() {
        refreshBtn.classList.add('loading');
        notesGrid.innerHTML = `
            <div class="skeleton-card"></div>
            <div class="skeleton-card"></div>
            <div class="skeleton-card"></div>
        `;
        emptyState.style.display = 'none';

        try {
            const response = await fetch('/api/release-notes');
            const data = await response.json();

            if (data.status === 'success') {
                allNotes = data.notes;
                
                // Update stats
                statTotalNotes.textContent = data.total_count || allNotes.length;
                if (data.updated_at) {
                    const dateObj = new Date(data.updated_at);
                    statLastUpdated.textContent = isNaN(dateObj.getTime()) ? data.updated_at.split('T')[0] : dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                } else {
                    statLastUpdated.textContent = 'Recent';
                }

                renderCategoryPills(data.categories || []);
                renderGrid();
                showToast('Release notes refreshed successfully!');
            } else {
                showToast('Failed to parse feed. ' + (data.message || ''), true);
                renderGrid();
            }
        } catch (err) {
            console.error('Error fetching release notes:', err);
            showToast('Unable to connect to Flask server API', true);
            notesGrid.innerHTML = '';
            emptyState.style.display = 'block';
        } finally {
            refreshBtn.classList.remove('loading');
        }
    }

    // Render Category Filter Pills
    function renderCategoryPills(categories) {
        let pillsHTML = `<button class="pill ${activeCategory === 'ALL' ? 'active' : ''}" data-category="ALL">All Updates</button>`;
        
        categories.forEach(cat => {
            const isActive = activeCategory === cat;
            pillsHTML += `<button class="pill ${isActive ? 'active' : ''}" data-category="${cat}">${cat}</button>`;
        });

        categoryFilters.innerHTML = pillsHTML;

        // Attach event listeners
        categoryFilters.querySelectorAll('.pill').forEach(btn => {
            btn.addEventListener('click', () => {
                categoryFilters.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
                btn.classList.add('active');
                activeCategory = btn.dataset.category;
                renderGrid();
            });
        });
    }

    // Filter and Render Cards Grid
    function renderGrid() {
        notesGrid.innerHTML = '';

        const filtered = allNotes.filter(note => {
            // Category check
            const matchesCategory = (activeCategory === 'ALL') || (note.category.toLowerCase() === activeCategory.toLowerCase());
            
            // Search query check
            const query = searchQuery.toLowerCase().trim();
            const matchesSearch = !query || 
                note.date.toLowerCase().includes(query) ||
                note.category.toLowerCase().includes(query) ||
                note.content_text.toLowerCase().includes(query) ||
                (note.stage && note.stage.toLowerCase().includes(query));

            return matchesCategory && matchesSearch;
        });

        if (filtered.length === 0) {
            emptyState.style.display = 'block';
            return;
        } else {
            emptyState.style.display = 'none';
        }

        filtered.forEach(note => {
            const isSelected = selectedNoteIds.has(note.id);
            const card = document.createElement('article');
            card.className = `note-card ${isSelected ? 'selected' : ''}`;
            card.dataset.id = note.id;

            const categoryClass = getCategoryBadgeClass(note.category);

            card.innerHTML = `
                <div class="card-header">
                    <div class="card-tags">
                        <span class="badge ${categoryClass}">${escapeHTML(note.category)}</span>
                        ${note.stage ? `<span class="stage-badge">${escapeHTML(note.stage)}</span>` : ''}
                    </div>
                    <input type="checkbox" class="card-select-checkbox" ${isSelected ? 'checked' : ''} title="Select for Tweet digest" />
                </div>
                <div class="card-date">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                        <line x1="16" y1="2" x2="16" y2="6"></line>
                        <line x1="8" y1="2" x2="8" y2="6"></line>
                        <line x1="3" y1="10" x2="21" y2="10"></line>
                    </svg>
                    <span>${escapeHTML(note.date)}</span>
                </div>
                <div class="card-body">
                    ${note.content_html}
                </div>
                <div class="card-footer">
                    <a href="${note.link}" target="_blank" rel="noopener noreferrer" class="doc-link">
                        <span>Official Docs</span>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                            <polyline points="15 3 21 3 21 9"></polyline>
                            <line x1="10" y1="14" x2="21" y2="3"></line>
                        </svg>
                    </a>
                    <div class="card-actions">
                        <button class="btn btn-card-copy" data-action="copy-single" title="Copy release note text">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                            </svg>
                            <span>Copy</span>
                        </button>
                        <button class="btn btn-card-tweet" data-action="tweet-single">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.936 9.936 0 0024 4.59z"/>
                            </svg>
                            <span>Tweet</span>
                        </button>
                    </div>
                </div>
            `;

            // Checkbox event
            const checkbox = card.querySelector('.card-select-checkbox');
            checkbox.addEventListener('change', (e) => {
                e.stopPropagation();
                toggleSelectNote(note.id);
            });

            // Copy button event
            const copyBtn = card.querySelector('[data-action="copy-single"]');
            copyBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const copyText = `[BigQuery Release Note - ${note.category} (${note.stage || 'GA'})] ${note.date}\n\n${note.content_text}\n\nLink: ${note.link}`;
                navigator.clipboard.writeText(copyText).then(() => {
                    showToast('Release note copied to clipboard! 📋');
                }).catch(err => {
                    console.error('Clipboard copy error:', err);
                    showToast('Unable to copy text to clipboard', true);
                });
            });

            // Tweet button event
            const tweetBtn = card.querySelector('[data-action="tweet-single"]');
            tweetBtn.addEventListener('click', () => {
                const tweetText = buildSingleTweetText(note);
                openTweetModal(tweetText);
            });

            notesGrid.appendChild(card);
        });
    }

    function toggleSelectNote(id) {
        if (selectedNoteIds.has(id)) {
            selectedNoteIds.delete(id);
        } else {
            selectedNoteIds.add(id);
        }
        updateSelectionState();
    }

    function updateSelectionState() {
        const count = selectedNoteIds.size;
        statSelectedCount.textContent = count;
        batchCountBadge.textContent = count;
        tweetSelectedBtn.disabled = count === 0;

        // Update card visual highlights
        document.querySelectorAll('.note-card').forEach(card => {
            const id = card.dataset.id;
            const isSel = selectedNoteIds.has(id);
            card.classList.toggle('selected', isSel);
            const cb = card.querySelector('.card-select-checkbox');
            if (cb) cb.checked = isSel;
        });
    }

    // Single Tweet text builder
    function buildSingleTweetText(note) {
        let text = `🚀 Google #BigQuery Update (${note.date})\n\n`;
        text += `📌 ${note.category.toUpperCase()}: ${truncateText(note.content_text, 160)}\n\n`;
        text += `🔗 ${note.link}\n\n`;
        text += `#GoogleCloud #DataEngineering`;
        return text;
    }

    // Batch Tweet text builder
    function buildBatchTweetText() {
        const selectedNotes = allNotes.filter(n => selectedNoteIds.has(n.id));
        if (selectedNotes.length === 0) return '';

        let text = `⚡ BigQuery Release Highlights:\n\n`;
        selectedNotes.forEach((n, idx) => {
            text += `${idx + 1}. [${n.category}] ${truncateText(n.content_text, 70)}\n`;
        });
        text += `\n🔗 https://cloud.google.com/bigquery/docs/release-notes\n\n`;
        text += `#BigQuery #GoogleCloud #DataEngineering`;
        return text;
    }

    // Open Tweet Composer Modal
    function openTweetModal(text) {
        activeTweetText = text;
        tweetTextarea.value = text;
        updateCharCounter();
        tweetModal.classList.add('active');
    }

    function closeTweetModal() {
        tweetModal.classList.remove('active');
    }

    function updateCharCounter() {
        const currentLength = tweetTextarea.value.length;
        charCount.textContent = currentLength;

        if (currentLength > 280) {
            charCounter.className = 'char-counter exceeded';
        } else if (currentLength > 250) {
            charCounter.className = 'char-counter warning';
        } else {
            charCounter.className = 'char-counter';
        }
    }

    // Hashtag Chips insertion
    document.querySelectorAll('.hashtag-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            const tag = chip.dataset.tag;
            if (!tweetTextarea.value.includes(tag)) {
                tweetTextarea.value = tweetTextarea.value.trim() + ' ' + tag;
                updateCharCounter();
            }
        });
    });

    // Copy Tweet
    copyTweetBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(tweetTextarea.value).then(() => {
            showToast('Tweet content copied to clipboard! 📋');
        }).catch(err => {
            console.error('Clipboard copy error:', err);
            showToast('Unable to copy text to clipboard', true);
        });
    });

    // Share / Open in Twitter / X
    sendTweetBtn.addEventListener('click', () => {
        const text = encodeURIComponent(tweetTextarea.value);
        const intentUrl = `https://twitter.com/intent/tweet?text=${text}`;
        window.open(intentUrl, '_blank', 'noopener,noreferrer');
        closeTweetModal();
    });

    // Export to CSV Function
    function exportToCSV() {
        const notesToExport = allNotes.filter(note => {
            const matchesCategory = (activeCategory === 'ALL') || (note.category.toLowerCase() === activeCategory.toLowerCase());
            const query = searchQuery.toLowerCase().trim();
            const matchesSearch = !query || 
                note.date.toLowerCase().includes(query) ||
                note.category.toLowerCase().includes(query) ||
                note.content_text.toLowerCase().includes(query) ||
                (note.stage && note.stage.toLowerCase().includes(query));

            return matchesCategory && matchesSearch;
        });

        if (notesToExport.length === 0) {
            showToast('No release notes available to export.', true);
            return;
        }

        const headers = ['ID', 'Date', 'ISO Date', 'Category', 'Stage', 'Content Text', 'Link'];
        const csvRows = [];
        csvRows.push(headers.join(','));

        notesToExport.forEach(note => {
            const row = [
                escapeCSV(note.id),
                escapeCSV(note.date),
                escapeCSV(note.iso_date),
                escapeCSV(note.category),
                escapeCSV(note.stage || 'GA'),
                escapeCSV(note.content_text),
                escapeCSV(note.link)
            ];
            csvRows.push(row.join(','));
        });

        const csvString = csvRows.join('\n');
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        const dateStr = new Date().toISOString().split('T')[0];
        link.setAttribute('download', `bigquery_release_notes_${dateStr}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        showToast(`Exported ${notesToExport.length} release notes to CSV! 📥`);
    }

    function escapeCSV(val) {
        if (val === null || val === undefined) return '""';
        const stringVal = String(val).replace(/"/g, '""');
        return `"${stringVal}"`;
    }

    // Event Listeners
    refreshBtn.addEventListener('click', () => loadReleaseNotes());
    if (exportCsvBtn) {
        exportCsvBtn.addEventListener('click', exportToCSV);
    }

    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        clearSearchBtn.style.display = searchQuery ? 'block' : 'none';
        renderGrid();
    });

    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        renderGrid();
    });

    resetFiltersBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        activeCategory = 'ALL';
        clearSearchBtn.style.display = 'none';
        renderCategoryPills([]);
        renderGrid();
    });

    tweetSelectedBtn.addEventListener('click', () => {
        const text = buildBatchTweetText();
        openTweetModal(text);
    });

    closeModalBtn.addEventListener('click', closeTweetModal);
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) closeTweetModal();
    });
    tweetTextarea.addEventListener('input', updateCharCounter);

    // Helpers
    function getCategoryBadgeClass(category) {
        const c = category.toLowerCase();
        if (c.includes('feature')) return 'badge-feature';
        if (c.includes('changed') || c.includes('update')) return 'badge-changed';
        if (c.includes('deprecat')) return 'badge-deprecated';
        if (c.includes('announce')) return 'badge-announcement';
        if (c.includes('issue') || c.includes('fix') || c.includes('bug')) return 'badge-issue';
        return 'badge-general';
    }

    function truncateText(str, maxLen) {
        if (!str) return '';
        if (str.length <= maxLen) return str;
        return str.substring(0, maxLen - 3).trim() + '...';
    }

    function escapeHTML(str) {
        return str.replace(/[&<>'"]/g, 
            tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
        );
    }

    function showToast(msg, isError = false) {
        toastMessage.textContent = msg;
        toastNotification.style.borderColor = isError ? '#ef4444' : '#38bdf8';
        toastNotification.classList.add('show');
        setTimeout(() => {
            toastNotification.classList.remove('show');
        }, 3200);
    }

    // Initial Load
    loadReleaseNotes();
});
