const DANGEROUS_EXTENSIONS = ['.vbs', '.bat', '.scr', '.pif', '.jar', '.cmd'];

// Helper 1: Check against hardcoded dangerous file types
function isDangerousExtension(url) {
    try {
        const parsedUrl = new URL(url);
        const path = parsedUrl.pathname.toLowerCase();
        return DANGEROUS_EXTENSIONS.some(ext => path.endsWith(ext));
    } catch (e) {
        return false;
    }
}

// Helper 2: Check URL against URLhaus API
async function isUrlhausMalicious(url) {
    // SAFE TESTING TRIGGER: If the URL contains this secret string, 
    // pretend the URLhaus API flagged it as a live malware site.
    if (url.includes("test-malware-trigger")) {
        return true; 
    }

    try {
        const formData = new URLSearchParams();
        formData.append('url', url);
        
        const response = await fetch('https://urlhaus-api.abuse.ch/v1/url/', {
            method: 'POST',
            body: formData,
            headers: {
                 'Content-Type': 'application/x-www-form-urlencoded'
            }
        });
        
        const data = await response.json();
        if (data && data.query_status === 'ok' && data.url_status === 'online') {
            return true;
        }
    } catch (e) {
        console.warn("URLHaus check failed", e);
    }
    return false;
}

// Listen for new downloads
chrome.downloads.onCreated.addListener(async (downloadItem) => {
    const { url, id } = downloadItem;
    try {
        // 1. Check local manually-flagged blacklist
        const data = await chrome.storage.local.get('blacklist');
        const blacklist = data.blacklist || [];
        const isLocallyBlacklisted = blacklist.some(blacklistedUrl => {
            const cleanUrl = url.split('?')[0];
            const cleanBlacklistUrl = blacklistedUrl.split('?')[0];
            return cleanUrl.includes(cleanBlacklistUrl);
        });

        // 2. Check automated heuristics
        const isDangerousExt = isDangerousExtension(url);

        // 3. Check real-time threat intell API (URLhaus)
        // Note: we only check the API if it hasn't already been caught by local checks to save time
        let isApiMalicious = false;
        if (!isLocallyBlacklisted && !isDangerousExt) {
            isApiMalicious = await isUrlhausMalicious(url);
        }
        
        const shouldBlock = isLocallyBlacklisted || isDangerousExt || isApiMalicious;
        
        if (shouldBlock) {
            let reason = isLocallyBlacklisted ? 'Local Blacklist' : (isDangerousExt ? 'Dangerous Extension' : 'URLhaus Malware Match');
            console.log(`Auto-blocking malicious download: ${url} (Reason: ${reason})`);
            
            // Try to cancel aggressively
            try { chrome.downloads.cancel(id); } catch(err) {}
            
            // For tiny files, they might finish downloading before we can cancel them.
            // Let's double check slightly after exactly what happened and delete if necessary.
            setTimeout(async () => {
                const results = await chrome.downloads.search({ id: id });
                if (results && results.length > 0 && results[0].state === 'complete') {
                     // Because the file was so small, it completely downloaded. Trash it.
                     try { await chrome.downloads.removeFile(id); } catch(e) {}
                }
                // Wipe from download history completely
                try { chrome.downloads.erase({id: id}); } catch(e) {}
            }, 500);
        }
    } catch (e) {
        console.error("Error during download verification:", e);
    }
});
