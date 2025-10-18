document.addEventListener("DOMContentLoaded", () => {
  const toggleSwitch = document.getElementById("toggle-switch");
  const statusText = document.getElementById("status-text");

  // Load the saved state from storage and update the UI.
  chrome.storage.sync.get("isEnabled", (data) => {
    toggleSwitch.checked = !!data.isEnabled;
    updateStatusText(toggleSwitch.checked);
  });

  // Listen for changes on the toggle switch.
  toggleSwitch.addEventListener("change", () => {
    const isEnabled = toggleSwitch.checked;
    updateStatusText(isEnabled);

    // Save the new state to storage.
    chrome.storage.sync.set({ isEnabled: isEnabled });

    // Send a message to the active tab to enable or disable the controls.
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0] && tabs[0].url.includes("instagram.com")) {
        chrome.tabs.sendMessage(tabs[0].id, {
          action: "toggle",
          isEnabled: isEnabled,
        });
      }
    });
  });

  function updateStatusText(isEnabled) {
    statusText.textContent = isEnabled
      ? "Controls are enabled."
      : "Controls are disabled.";
  }
});
