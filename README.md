# PhishGuard 🛡️

PhishGuard is a real-time Chrome Extension that automatically mitigates phishing and malware attacks by intercepting your downloads. It combines local file-extension heuristics with the URLHaus cloud threat intelligence API to instantly and silently terminate malicious payloads before they ever reach your hard drive.

## Demo Video

[▶️ Click here to watch the Demo Video]([https://www.youtube.com/watch?v=placeholder-video-link)](https://www.youtube.com/watch?v=gmYOv9zP36E) *(Note: Replace this link with the URL of your uploaded demo!)*

## Installation Instructions

1. Clone or download this repository.
2. Open Google Chrome and navigate to `chrome://extensions/`.
3. Toggle on **"Developer mode"** in the top right corner.
4. Click **"Load unpacked"** and select the directory containing these files.
5. The PhishGuard shield icon will appear in your extensions toolbar!

## How it Works

* **Heuristics Check:** Aggressively terminates highly-abused legacy script formats (like `.bat`, `.vbs`, `.scr`, `.jar`) the millisecond the browser tries to download them.
* **URLHaus Threat API:** Every safe-looking download is quietly Pinged against abuse.ch's open-source threat database. If the server is known to be actively dropping malware, the extension executes a rapid cancellation and sweeps Chrome's download history to cover its tracks.
* **Manual Override:** Allows you to manually review and flag your safe downloads from a clean popup menu, moving the URL into a synchronized local blacklist for future autoblocking.
