const menuBtn = document.getElementById("menuBtn");
const navLinks = document.getElementById("navLinks");
const toast = document.getElementById("toast");
const reserveEventButton = document.getElementById("reserveEventButton");
const reserveDialog = document.getElementById("reserveDialog");
const reservationForm = document.getElementById("reservationForm");
const reservationName = document.getElementById("reservationName");
const reservationPhone = document.getElementById("reservationPhone");
const reservationError = document.getElementById("reservationError");
const reservationConfirmation = document.getElementById("reservationConfirmation");
const submitReservation = document.getElementById("submitReservation");
const eventAttendanceCount = document.getElementById("eventAttendanceCount");
const reserveAttendanceCount = document.getElementById("reserveAttendanceCount");
const livestreamAccessDialog = document.getElementById("livestreamAccessDialog");
const livestreamAccessForm = document.getElementById("livestreamAccessForm");
const livestreamAccessCode = document.getElementById("livestreamAccessCode");
const livestreamAccessError = document.getElementById("livestreamAccessError");
const submitLivestreamCode = document.getElementById("submitLivestreamCode");
const eventImage = document.getElementById("eventImage");
const eventWhen = document.getElementById("eventWhen");
const eventTitle = document.getElementById("eventTitle");
const eventHost = document.getElementById("eventHost");
const watchEventTitle = document.getElementById("watchEventTitle");
const watchEventHost = document.getElementById("watchEventHost");
const watchEventInitials = document.getElementById("watchEventInitials");
const recordingsGrid = document.getElementById("recordingsGrid");
const recordingDialog = document.getElementById("recordingDialog");
const leadershipVideo = document.getElementById("leadershipVideo");
const recordingVideoSource = leadershipVideo.querySelector("source");
const recordingDialogTitle = document.getElementById("recordingDialogTitle");
const toggleVideoSound = document.getElementById("toggleVideoSound");
const videoVolume = document.getElementById("videoVolume");
let currentEventId = "";
let recordingsById = new Map();
let retryPlaybackWhenReady = false;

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

let eventCapacity = null;
let attendeeCount = null;

function updateEventAvailability(count, capacity) {
  attendeeCount = count;
  eventCapacity = capacity;
  const full = count >= capacity;
  const label = `${count} of ${capacity} spots reserved`;
  eventAttendanceCount.textContent = label;
  reserveAttendanceCount.textContent = full ? `This event is full (${label}).` : label;
  reserveEventButton.disabled = full;
  reserveEventButton.textContent = full ? "Event full" : "Reserve";
}

async function readApiResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  const isJson = /\bapplication\/(?:[\w.-]+\+)?json\b/i.test(contentType);
  if (!response.ok) {
    if (!isJson) {
      throw new Error("The reservation API returned a non-JSON response. Run this project with `vercel dev`, not a static server, and make sure the API route is deployed.");
    }

    try {
      return { ok: false, result: JSON.parse(await response.text()) };
    } catch {
      throw new Error(`The reservation API request failed (${response.status}) with an invalid JSON error response.`);
    }
  }

  if (!isJson) {
    throw new Error("The reservation API returned a non-JSON response. Run this project with `vercel dev`, not a static server, and make sure the API route is deployed.");
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The reservation API returned invalid JSON. Please try again later.");
  }

  return { ok: true, result };
}

function renderHighlightedTitle(element, title) {
  if (!element) return;
  const words = String(title || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) {
    element.textContent = "";
    return;
  }
  const lastWord = words.pop();
  const highlight = document.createElement("span");
  highlight.textContent = lastWord;
  if (words.length) {
    element.replaceChildren(document.createTextNode(`${words.join(" ")} `), highlight);
  } else {
    element.replaceChildren(highlight);
  }
}

function getInitials(name) {
  return String(name || "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0] ? part[0].toUpperCase() : "")
    .join("");
}

function applyEventDetails(eventData) {
  currentEventId = eventData.id;
  if (eventImage && eventData.image) {
    eventImage.src = eventData.image;
    eventImage.alt = `${eventData.title} event artwork`;
    eventImage.hidden = false;
  }
  if (eventWhen) eventWhen.textContent = eventData.when || "";
  renderHighlightedTitle(eventTitle, eventData.title);
  if (eventHost) eventHost.textContent = eventData.host ? `Hosted by ${eventData.host} • ` : "";
  renderHighlightedTitle(watchEventTitle, eventData.title);
  if (watchEventHost) watchEventHost.textContent = eventData.host || "";
  if (watchEventInitials) watchEventInitials.textContent = getInitials(eventData.host);
}

async function loadEventAndAvailability() {
  try {
    const response = await fetch("/data/event.json", {
      headers: { Accept: "application/json" }
    });
    if (!response.ok) {
      throw new Error(`Event details request failed (${response.status}).`);
    }
    const eventData = await response.json();
    if (!eventData || typeof eventData.id !== "string" || !eventData.id.trim()) {
      throw new Error("Event details are not configured.");
    }
    applyEventDetails(eventData);
    await loadEventAvailability(currentEventId);
  } catch (error) {
    if (eventTitle) eventTitle.textContent = "Event details unavailable";
    if (watchEventTitle) watchEventTitle.textContent = "Event details unavailable";
    eventAttendanceCount.textContent = "attendance count unavailable";
    reserveAttendanceCount.textContent = error.message || "We couldn't load the current event details.";
  }
}

async function loadEventAvailability(eventId) {
  try {
    const response = await fetch(`/api/reservations?event_id=${encodeURIComponent(eventId)}`, {
      headers: { Accept: "application/json" }
    });
    const apiResponse = await readApiResponse(response);
    if (!apiResponse.ok) {
      throw new Error(apiResponse.result.message || `Event availability request failed (${response.status}).`);
    }
    const result = apiResponse.result;
    if (!Number.isInteger(result.attendeeCount) || !Number.isInteger(result.capacity)) {
      throw new Error("Event availability could not be loaded.");
    }
    updateEventAvailability(result.attendeeCount, result.capacity);
  } catch (error) {
    eventAttendanceCount.textContent = "attendance count unavailable";
    reserveAttendanceCount.textContent = error.message || "We couldn't load the current attendance count.";
  }
}

reserveEventButton.addEventListener("click", () => {
  reservationForm.reset();
  reservationForm.hidden = false;
  reservationError.hidden = true;
  reservationConfirmation.hidden = true;
  reserveAttendanceCount.textContent = Number.isInteger(attendeeCount) && Number.isInteger(eventCapacity)
    ? `${attendeeCount} of ${eventCapacity} spots reserved`
    : "Checking current availability…";
  reserveDialog.showModal();
  reservationName.focus();
});

document.getElementById("closeReserve").addEventListener("click", () => {
  reserveDialog.close();
});

reserveDialog.addEventListener("click", event => {
  if (event.target === reserveDialog) reserveDialog.close();
});

reservationForm.addEventListener("submit", async event => {
  event.preventDefault();
  reservationError.hidden = true;
  submitReservation.disabled = true;

  try {
    if (!currentEventId) {
      throw new Error("Event details are still loading. Please try again.");
    }
    const response = await fetch("/api/reservations", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        event_id: currentEventId,
        name: reservationName.value.trim(),
        phone: reservationPhone.value.trim()
      })
    });
    const apiResponse = await readApiResponse(response);
    const result = apiResponse.result;

    if (Number.isInteger(result.attendeeCount) && Number.isInteger(result.capacity)) {
      updateEventAvailability(result.attendeeCount, result.capacity);
    }

    if (!apiResponse.ok && response.status === 409 && result.error === "duplicate") {
      throw new Error("This phone number already has a reservation for this event.");
    }
    if (!apiResponse.ok && response.status === 409 && result.error === "full") {
      throw new Error("Sorry, this event has reached capacity.");
    }
    if (!apiResponse.ok) {
      throw new Error(result.message || "Your reservation couldn't be completed. Please try again.");
    }
    if (!Number.isInteger(result.attendeeCount) || !Number.isInteger(result.capacity)) {
      throw new Error("The reservation API returned an unexpected response. Please try again later.");
    }

    reservationForm.hidden = true;
    reservationConfirmation.textContent = `Your spot is reserved! ${result.attendeeCount} of ${result.capacity} spots are now reserved.`;
    reservationConfirmation.hidden = false;
  } catch (error) {
    reservationError.textContent = error.message || "Your reservation couldn't be completed. Please try again.";
    reservationError.hidden = false;
  } finally {
    submitReservation.disabled = Number.isInteger(attendeeCount) && Number.isInteger(eventCapacity) && attendeeCount >= eventCapacity;
  }
});

loadEventAndAvailability();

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

function createRecordingCard(recording, index) {
  const card = document.createElement("article");
  card.className = "recording-card";
  card.setAttribute("role", "button");
  card.tabIndex = 0;

  const openRecording = () => watchRecording(recording.id);
  card.addEventListener("click", openRecording);
  card.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openRecording();
    }
  });

  const thumb = document.createElement("div");
  const thumbVariants = ["thumb-one", "thumb-two", "thumb-three"];
  thumb.className = `thumb ${thumbVariants[index % thumbVariants.length]}${recording.poster ? " thumb-has-poster" : ""}`;

  if (recording.poster) {
    const img = document.createElement("img");
    img.src = recording.poster;
    img.alt = `${recording.title} session highlight`;
    thumb.appendChild(img);
  }

  const playSmall = document.createElement("div");
  playSmall.className = "play-small";
  playSmall.textContent = "▶";
  thumb.appendChild(playSmall);

  if (recording.duration) {
    const duration = document.createElement("span");
    duration.textContent = recording.duration;
    thumb.appendChild(duration);
  }

  const title = document.createElement("h3");
  title.textContent = recording.title;

  const description = document.createElement("p");
  description.textContent = recording.description || "";

  card.append(thumb, title, description);
  return card;
}

async function loadRecordings() {
  if (!recordingsGrid) return;
  try {
    const response = await fetch("/data/recordings.json", {
      headers: { Accept: "application/json" }
    });
    if (!response.ok) {
      throw new Error(`Recordings request failed (${response.status}).`);
    }
    const recordings = await response.json();
    if (!Array.isArray(recordings)) {
      throw new Error("Invalid recordings data.");
    }
    recordingsById = new Map(recordings.map(item => [item.id, item]));
    recordingsGrid.replaceChildren(...recordings.map(createRecordingCard));
  } catch {
    const message = document.createElement("p");
    message.textContent = "Unable to load recordings right now.";
    recordingsGrid.replaceChildren(message);
  }
}

function watchRecording(recordingId) {
  const recording = recordingsById.get(recordingId);
  if (recording) {
    recordingDialogTitle.textContent = recording.title;
    leadershipVideo.poster = recording.poster || "";
    recordingVideoSource.src = recording.videoUrl;
    leadershipVideo.muted = false;
    leadershipVideo.volume = 1;
    videoVolume.value = "1";
    updateSoundControl();
    leadershipVideo.load();
    recordingDialog.showModal();
    startRecordingPlayback();
    return;
  }

  showToast(`Opening "${recordingId}" — membership/video player will be connected later.`);
}

loadRecordings();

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

function likePost(button) {
  const current = parseInt(button.textContent.replace(/\D/g, "")) || 0;
  button.textContent = `♥ ${current + 1}`;
}
