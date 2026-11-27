const menuBtn = document.getElementById("menuBtn");
const navLinks = document.getElementById("navLinks");
const toast = document.getElementById("toast");
const livestreamAccessDialog = document.getElementById("livestreamAccessDialog");
const livestreamAccessForm = document.getElementById("livestreamAccessForm");
const livestreamAccessCode = document.getElementById("livestreamAccessCode");
const livestreamAccessError = document.getElementById("livestreamAccessError");
const submitLivestreamCode = document.getElementById("submitLivestreamCode");
const recordingDialog = document.getElementById("recordingDialog");
const checkoutDialog = document.getElementById("checkoutDialog");
const leadershipVideo = document.getElementById("leadershipVideo");
const recordingVideoSource = leadershipVideo.querySelector("source");
const recordingDialogTitle = document.getElementById("recordingDialogTitle");
const toggleVideoSound = document.getElementById("toggleVideoSound");
const videoVolume = document.getElementById("videoVolume");
const recordings = {
  Leadership: { video: "video.MP4", poster: "leadership ph.jpg" },
  "Enough of the Boxers": { video: "video 2.MP4", poster: "enough of the boxers ph.jpg" },
  Expectations: { video: "video exp.mp4", poster: "tnt expectationn.jpg" }
};
let retryPlaybackWhenReady = false;
const checkoutForm = document.getElementById("checkoutForm");
const paymentMethodPanels = {
  card: document.getElementById("cardPaymentFields"),
  momo: document.getElementById("mobileMoneyFields"),
  telecel: document.getElementById("telecelFields")
};

function updateCheckoutMethod(method) {
  Object.entries(paymentMethodPanels).forEach(([panelMethod, panel]) => {
    const selected = panelMethod === method;
    panel.hidden = !selected;
    panel.querySelectorAll("input").forEach(field => {
      field.disabled = !selected;
      field.required = selected && (panelMethod !== "card" || field.name !== "billingPostalCode");
    });
  });
}

menuBtn.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", String(isOpen));
  menuBtn.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
});

document.querySelectorAll("nav a").forEach(link => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "Open navigation menu");
  });
});

let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

function registerEvent(eventName) {
  showToast(`You're registered for "${eventName}".`);
}

document.getElementById("joinLivestream").addEventListener("click", () => {
  livestreamAccessForm.reset();
  livestreamAccessError.hidden = true;
  livestreamAccessDialog.showModal();
  livestreamAccessCode.focus();
});

document.getElementById("closeLivestreamAccess").addEventListener("click", () => {
  livestreamAccessDialog.close();
});

livestreamAccessDialog.addEventListener("click", event => {
  if (event.target === livestreamAccessDialog) livestreamAccessDialog.close();
});

livestreamAccessForm.addEventListener("submit", async event => {
  event.preventDefault();
  livestreamAccessError.hidden = true;
  submitLivestreamCode.disabled = true;

  try {
    const response = await fetch("/api/verify-live-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: livestreamAccessCode.value })
    });
    const result = await response.json();

    if (response.status === 401) {
      livestreamAccessError.textContent = "Invalid code, try again";
      livestreamAccessError.hidden = false;
      livestreamAccessCode.select();
      return;
    }

    if (!response.ok || typeof result.url !== "string") {
      throw new Error("Livestream access could not be verified.");
    }

    window.location.assign(result.url);
  } catch {
    livestreamAccessError.textContent = "Unable to verify the code right now. Please try again.";
    livestreamAccessError.hidden = false;
  } finally {
    submitLivestreamCode.disabled = false;
  }
});

function watchRecording(title) {
  const recording = recordings[title];
  if (recording) {
    recordingDialogTitle.textContent = title;
    leadershipVideo.poster = recording.poster;
    recordingVideoSource.src = recording.video;
    leadershipVideo.muted = false;
    leadershipVideo.volume = 1;
    videoVolume.value = "1";
    updateSoundControl();
    leadershipVideo.load();
    recordingDialog.showModal();
    startRecordingPlayback();
    return;
  }

  showToast(`Opening "${title}" — membership/video player will be connected later.`);
}

function startRecordingPlayback() {
  const playRequest = leadershipVideo.play();
  if (!playRequest) return;
  playRequest.then(() => {
    retryPlaybackWhenReady = false;
  }).catch(error => {
    if (error.name === "AbortError") {
      retryPlaybackWhenReady = true;
      return;
    }
    retryPlaybackWhenReady = false;
    showToast("Video playback could not start. Use the video controls to try again.");
  });
}

leadershipVideo.addEventListener("canplay", () => {
  if (!retryPlaybackWhenReady || !leadershipVideo.paused) return;
  retryPlaybackWhenReady = false;
  startRecordingPlayback();
});

function updateSoundControl() {
  toggleVideoSound.textContent = leadershipVideo.muted ? "Unmute sound" : "Mute sound";
  toggleVideoSound.setAttribute("aria-pressed", String(leadershipVideo.muted));
}

toggleVideoSound.addEventListener("click", () => {
  leadershipVideo.muted = !leadershipVideo.muted;
  updateSoundControl();
});

videoVolume.addEventListener("input", () => {
  leadershipVideo.volume = Number(videoVolume.value);
  leadershipVideo.muted = leadershipVideo.volume === 0;
  updateSoundControl();
});

document.getElementById("closeRecording").addEventListener("click", () => {
  recordingDialog.close();
});

recordingDialog.addEventListener("click", event => {
  if (event.target === recordingDialog) recordingDialog.close();
});

recordingDialog.addEventListener("close", () => {
  retryPlaybackWhenReady = false;
  leadershipVideo.pause();
  leadershipVideo.currentTime = 0;
});

function subscribe() {
  checkoutDialog.showModal();
}

document.getElementById("closeCheckout").addEventListener("click", () => {
  checkoutDialog.close();
});

checkoutDialog.addEventListener("click", event => {
  if (event.target === checkoutDialog) checkoutDialog.close();
});

checkoutForm.querySelectorAll('input[name="paymentMethod"]').forEach(input => {
  input.addEventListener("change", () => {
    updateCheckoutMethod(input.value);
  });
});

updateCheckoutMethod("card");

checkoutForm.addEventListener("submit", event => {
  event.preventDefault();
  showToast("Demo only: no payment was taken. Connect a secure payment provider to complete checkout.");
  checkoutDialog.close();
  checkoutForm.reset();
  updateCheckoutMethod("card");
});

function likePost(button) {
  const current = parseInt(button.textContent.replace(/\D/g, "")) || 0;
  button.textContent = `♥ ${current + 1}`;
}
