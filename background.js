// This is the extension's service worker.

// Set the initial state of the extension (enabled by default) when it's installed.
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.set({ isEnabled: true });
  console.log(
    "Instagram Video Enhancer: Extension installed and enabled by default."
  );
});
