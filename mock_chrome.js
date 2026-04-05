window.chrome = {
    downloads: {
        search: async (opts) => {
            return window._mockDownloads || [
                {id: 1, url: 'https://phishing.site/invoice.pdf.exe', filename: 'invoice.pdf.exe', state: 'complete'},
                {id: 2, url: 'https://via.placeholder.com/safe_image.png', filename: 'safe_image.png', state: 'complete'}
            ];
        },
        erase: async ({id}) => {
            window._mockDownloads = (window._mockDownloads || [
                {id: 1, url: 'https://phishing.site/invoice.pdf.exe', filename: 'invoice.pdf.exe', state: 'complete'},
                {id: 2, url: 'https://via.placeholder.com/safe_image.png', filename: 'safe_image.png', state: 'complete'}
            ]).filter(d => d.id !== id);
        },
        cancel: async () => {},
        removeFile: async () => {}
    },
    storage: {
        local: {
            get: async (key) => {
                 return { blacklist: window._mockBlacklist || ['https://raw.githubusercontent.com/npm/cli/v10.1.0/bin/npm.bat'] };
            },
            set: async (obj) => {
                 if (obj.blacklist) window._mockBlacklist = obj.blacklist;
            }
        }
    }
};
