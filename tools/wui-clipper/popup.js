// WUI REA Clipper Popup Script

document.addEventListener("DOMContentLoaded", () => {
  const statusDot = document.getElementById("statusDot");
  const statusText = document.getElementById("statusText");
  const activateBtn = document.getElementById("activateBtn");
  const openLabBtn = document.getElementById("openLabBtn");

  // Check connection to WUI Dev Server
  chrome.runtime.sendMessage({ action: "CHECK_SERVER_STATUS" }, (res) => {
    if (res && res.ok) {
      statusDot.className = "status-dot online";
      statusText.textContent = "WUI: Online";
      statusText.style.color = "#34d399";
    } else {
      statusDot.className = "status-dot";
      statusText.textContent = "WUI: Offline (:3000)";
      statusText.style.color = "#f87171";
    }
  });

  // Activate on active tab
  activateBtn.addEventListener("click", async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id) return;

    try {
      await chrome.tabs.sendMessage(tab.id, { action: "TOGGLE_HUD" });
    } catch {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["content.js"],
      });
      await chrome.tabs.sendMessage(tab.id, { action: "TOGGLE_HUD" });
    }
    window.close();
  });

  // Open /rea-lab
  openLabBtn.addEventListener("click", () => {
    chrome.tabs.create({ url: "http://localhost:3000/rea-lab" });
  });
});
