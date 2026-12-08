// WUI REA Clipper - Manifest V3 Background Service Worker

chrome.commands.onCommand.addListener(async (command) => {
  if (command === "toggle-clipper") {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id) return;

    try {
      await chrome.tabs.sendMessage(tab.id, { action: "TOGGLE_HUD" });
    } catch {
      // If content script not yet injected into this tab, inject it now
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["content.js"],
      });
      await chrome.tabs.sendMessage(tab.id, { action: "TOGGLE_HUD" });
    }
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // 1. Capture Visible Tab Screenshot (bypasses website permissions)
  if (message.action === "CAPTURE_VISIBLE_TAB") {
    chrome.tabs.captureVisibleTab(null, { format: "png" }, (dataUrl) => {
      if (chrome.runtime.lastError || !dataUrl) {
        sendResponse({ ok: false, error: chrome.runtime.lastError?.message || "Capture failed" });
      } else {
        sendResponse({ ok: true, dataUrl });
      }
    });
    return true; // Keep channel open for async response
  }

  // 2. Send Clip to WUI Lab (Background fetch bypasses target website CSP/CORS)
  if (message.action === "SEND_CLIP_TO_WUI") {
    fetch("http://localhost:3000/api/rea/clip", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(message.payload),
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));

    return true; // Keep channel open for async response
  }

  // 3. Check connection to local WUI server
  if (message.action === "CHECK_SERVER_STATUS") {
    fetch("http://localhost:3000/api/rea")
      .then((res) => sendResponse({ ok: res.ok }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  // 4. Fetch dynamic categories (bypasses website CSP)
  if (message.action === "FETCH_CATEGORIES") {
    fetch("http://localhost:3000/api/rea/categories")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  // 5. Create category dynamically (bypasses website CSP)
  if (message.action === "CREATE_CATEGORY") {
    fetch("http://localhost:3000/api/rea/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(message.payload || {}),
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  // Dummy to prevent double check
  if (false)
  if (message.action === "CHECK_SERVER_STATUS") {
    fetch("http://localhost:3000/api/rea")
      .then((res) => sendResponse({ ok: res.ok }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }
});
