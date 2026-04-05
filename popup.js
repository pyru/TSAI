document.addEventListener('DOMContentLoaded', () => {
    // Tab switching logic
    const tabRecent = document.getElementById('tab-recent');
    const tabFlagged = document.getElementById('tab-flagged');
    const contentRecent = document.getElementById('content-recent');
    const contentFlagged = document.getElementById('content-flagged');

    tabRecent.addEventListener('click', () => {
        tabRecent.classList.add('active');
        tabFlagged.classList.remove('active');
        contentRecent.classList.add('active');
        contentFlagged.classList.remove('active');
        loadDownloads();
    });

    tabFlagged.addEventListener('click', () => {
        tabFlagged.classList.add('active');
        tabRecent.classList.remove('active');
        contentFlagged.classList.add('active');
        contentRecent.classList.remove('active');
        loadBlacklist();
    });

    document.getElementById('clear-blacklist').addEventListener('click', async () => {
        await chrome.storage.local.set({ blacklist: [] });
        loadBlacklist();
    });

    loadDownloads();
});

async function loadDownloads() {
    const listContainer = document.getElementById('downloads-list');
    listContainer.innerHTML = '<div class="loading">Loading downloads...</div>';

    try {
        // Fetch last 20 downloads
        const downloads = await chrome.downloads.search({
            orderBy: ['-startTime'],
            limit: 20
        });

        if (downloads.length === 0) {
            listContainer.innerHTML = '<div class="empty-state">No recent downloads found.</div>';
            return;
        }

        listContainer.innerHTML = '';
        downloads.forEach(dl => {
            const el = document.createElement('div');
            el.className = 'download-item';
            
            const name = dl.filename.split('\\').pop().split('/').pop() || 'Unknown File';
            
            el.innerHTML = `
                <div class="item-header">
                    <span class="item-name" title="${name}">${name}</span>
                    <span class="item-state ${dl.state}">${dl.state.replace('_', ' ')}</span>
                </div>
                <div class="item-url" title="${dl.url}">${dl.url}</div>
                <button class="flag-btn" data-id="${dl.id}" data-url="${dl.url}" data-state="${dl.state}">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path>
                        <line x1="4" y1="22" x2="4" y2="15"></line>
                    </svg>
                    Flag as Phishing
                </button>
            `;

            // Setup flag button event listener
            const flagBtn = el.querySelector('.flag-btn');
            flagBtn.addEventListener('click', () => flagDownload(dl.id, dl.url, dl.state));
            
            listContainer.appendChild(el);
        });
    } catch (e) {
        listContainer.innerHTML = `<div class="empty-state">Error loading downloads: ${e.message}</div>`;
    }
}

async function flagDownload(id, url, state) {
    try {
        // 0. Fetch the real-time state in case the download finished while we were looking at the menu
        const freshResults = await chrome.downloads.search({ id: id });
        const freshState = freshResults && freshResults.length > 0 ? freshResults[0].state : state;

        // 1. Cancel if still in progress
        if (freshState === 'in_progress') {
            try { await chrome.downloads.cancel(id); } catch(err) { console.warn("Cancel failed", err); }
        }

        // 2. Remove file if completed
        if (freshState === 'complete') {
            try {
                await chrome.downloads.removeFile(id);
            } catch (err) {
                console.warn("File might already be removed:", err);
            }
        }

        // 3. Clear from download history
        try { await chrome.downloads.erase({ id: id }); } catch(err) {}

        // 4. Save URL to blacklist safely
        const { blacklist = [] } = await chrome.storage.local.get('blacklist');
        if (!blacklist.includes(url)) {
            blacklist.push(url);
            await chrome.storage.local.set({ blacklist });
        }

        // Reload the list
        loadDownloads();

    } catch (e) {
        console.error("Error flagging download:", e);
        alert(`Failed to fully flag download: ${e.message}`);
    }
}

async function loadBlacklist() {
    const listContainer = document.getElementById('blacklist-list');
    const clearBtn = document.getElementById('clear-blacklist');
    listContainer.innerHTML = '<div class="loading">Loading blacklist...</div>';

    try {
        const { blacklist = [] } = await chrome.storage.local.get('blacklist');

        if (blacklist.length === 0) {
            listContainer.innerHTML = '<div class="empty-state">No blacklisted URLs.</div>';
            clearBtn.style.display = 'none';
            return;
        }

        clearBtn.style.display = 'block';
        listContainer.innerHTML = '';
        blacklist.forEach(url => {
            const el = document.createElement('div');
            el.className = 'blacklist-item';
            
            const urlSpan = document.createElement('span');
            urlSpan.textContent = url.length > 35 ? url.substring(0, 35) + '...' : url;
            urlSpan.title = url;

            const unflagBtn = document.createElement('button');
            unflagBtn.className = 'unflag-btn';
            unflagBtn.textContent = 'Unflag';
            unflagBtn.addEventListener('click', async () => {
                const updatedList = blacklist.filter(item => item !== url);
                await chrome.storage.local.set({ blacklist: updatedList });
                loadBlacklist(); // Reload list
            });

            el.appendChild(urlSpan);
            el.appendChild(unflagBtn);
            listContainer.appendChild(el);
        });
    } catch (e) {
        listContainer.innerHTML = `<div class="empty-state">Error loading blacklist.</div>`;
    }
}
