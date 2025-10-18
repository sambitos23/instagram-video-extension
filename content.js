// This script is injected directly into the Instagram page.
// It finds videos and adds custom controls to them.

let isEnabled = true; // Default to enabled
let observer; // Keep a reference to the observer to start/stop it

/**
 * Formats time in seconds to a "minutes:seconds" format.
 * @param {number} seconds The time in seconds.
 * @returns {string} The formatted time string.
 */
function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${minutes}:${secs < 10 ? "0" : ""}${secs}`;
}

/**
 * Adds a custom control bar to a given video element.
 * @param {HTMLVideoElement} videoElement The video element to enhance.
 */
function addCustomControls(videoElement) {
  if (videoElement.dataset.customControls === "true") return;
  videoElement.dataset.customControls = "true";
  videoElement.controls = false;

  const container =
    videoElement.closest('div[class*="DivVideo"]') ||
    videoElement.parentElement;
  container.dataset.videoContainer = "true";

  const controlsContainer = document.createElement("div");
  controlsContainer.className = "custom-video-controls-container";
  controlsContainer.innerHTML = `
        <button class="play-pause-btn" title="Play/Pause">▶️</button>
        <input type="range" class="seek-bar" value="0" step="0.1" title="Timeline">
        <div class="time-display">
            <span class="current-time">0:00</span> / <span class="total-time">0:00</span>
        </div>
        <button class="speed-btn" title="Playback Speed">1x</button>
    `;
  container.appendChild(controlsContainer);

  // --- NEW: Add the double-tap overlay for seeking ---
  const seekOverlay = document.createElement("div");
  seekOverlay.className = "seek-overlay";
  seekOverlay.innerHTML = `
        <div class="seek-left" title="Rewind 10s"></div>
        <div class="seek-right" title="Forward 10s"></div>
    `;
  container.appendChild(seekOverlay);
  const seekLeft = seekOverlay.querySelector(".seek-left");
  const seekRight = seekOverlay.querySelector(".seek-right");

  function showSeekIndicator(text) {
    const indicator = document.createElement("span");
    indicator.className = "seek-indicator";
    indicator.textContent = text;
    container.appendChild(indicator);
    setTimeout(() => indicator.remove(), 800);
  }

  seekLeft.addEventListener("dblclick", (e) => {
    e.stopPropagation();
    videoElement.currentTime -= 10;
    showSeekIndicator("-10s");
  });

  seekRight.addEventListener("dblclick", (e) => {
    e.stopPropagation();
    videoElement.currentTime += 10;
    showSeekIndicator("+10s");
  });
  // --- End of new feature code ---

  if (!isEnabled) {
    controlsContainer.classList.add("controls-hidden");
    seekOverlay.classList.add("controls-hidden"); // Also hide overlay
  }

  const playPauseBtn = controlsContainer.querySelector(".play-pause-btn");
  const seekBar = controlsContainer.querySelector(".seek-bar");
  const speedBtn = controlsContainer.querySelector(".speed-btn");
  const currentTimeEl = controlsContainer.querySelector(".current-time");
  const totalTimeEl = controlsContainer.querySelector(".total-time");

  const speeds = [1, 1.5, 2, 4];
  let currentSpeedIndex = 0;

  playPauseBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    videoElement.paused ? videoElement.play() : videoElement.pause();
  });

  videoElement.addEventListener("play", () => {
    playPauseBtn.textContent = "⏸️";
  });
  videoElement.addEventListener("pause", () => {
    playPauseBtn.textContent = "▶️";
  });

  videoElement.addEventListener("timeupdate", () => {
    if (videoElement.duration) {
      seekBar.value = (videoElement.currentTime / videoElement.duration) * 100;
      currentTimeEl.textContent = formatTime(videoElement.currentTime);
    }
  });

  videoElement.addEventListener("loadedmetadata", () => {
    totalTimeEl.textContent = formatTime(videoElement.duration);
  });

  seekBar.addEventListener("input", () => {
    videoElement.currentTime = (seekBar.value / 100) * videoElement.duration;
  });

  ["mousedown", "click", "input"].forEach((event) => {
    seekBar.addEventListener(event, (e) => e.stopPropagation());
  });

  speedBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    currentSpeedIndex = (currentSpeedIndex + 1) % speeds.length;
    const newSpeed = speeds[currentSpeedIndex];
    videoElement.playbackRate = newSpeed;
    speedBtn.textContent = `${newSpeed}x`;
  });
}

function handleMutation(mutationsList) {
  for (const mutation of mutationsList) {
    if (mutation.type === "childList" && mutation.addedNodes.length > 0) {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          node.querySelectorAll("video").forEach(addCustomControls);
        }
      });
    }
  }
}

function enableFeatures() {
  console.log("Instagram Video Enhancer: Enabling features.");
  isEnabled = true;
  document
    .querySelectorAll(".custom-video-controls-container, .seek-overlay")
    .forEach((el) => el.classList.remove("controls-hidden"));
  document.querySelectorAll("video").forEach(addCustomControls);

  if (!observer) {
    observer = new MutationObserver(handleMutation);
  }
  observer.observe(document.body, { childList: true, subtree: true });
}

function disableFeatures() {
  console.log("Instagram Video Enhancer: Disabling features.");
  isEnabled = false;
  document
    .querySelectorAll(".custom-video-controls-container, .seek-overlay")
    .forEach((el) => el.classList.add("controls-hidden"));

  if (observer) {
    observer.disconnect();
  }
}

// Listen for toggle messages from the popup.
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "toggle") {
    message.isEnabled ? enableFeatures() : disableFeatures();
  }
});

// Initial check to see if the extension should be active.
chrome.storage.sync.get("isEnabled", (data) => {
  // The default in storage is undefined, which we treat as true.
  if (data.isEnabled !== false) {
    enableFeatures();
  } else {
    isEnabled = false;
    // Don't start the observer if disabled from the start
  }
});
