const eventData = require("../public/data/event.json");
const EVENT_ID = typeof eventData?.id === "string" ? eventData.id.trim() : "";
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

function sendJson(res, status, body) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  return res.status(status).json(body);
}

function getSupabaseConfig() {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Supabase is not configured.");
  }

  let baseUrl;
  try {
    baseUrl = new URL(SUPABASE_URL);
  } catch {
    throw new Error("Supabase is not configured.");
  }
  if (baseUrl.protocol !== "https:" && baseUrl.hostname !== "localhost") {
    throw new Error("Supabase is not configured.");
  }

  return { baseUrl: baseUrl.toString().replace(/\/$/, ""), key: SUPABASE_SERVICE_ROLE_KEY };
}

function supabaseHeaders(key) {
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    Accept: "application/json"
  };
}

async function getAvailability(config) {
  const eventParams = new URLSearchParams({ id: `eq.${EVENT_ID}`, select: "id,capacity" });
  const reservationParams = new URLSearchParams({ event_id: `eq.${EVENT_ID}`, select: "id" });
  const headers = supabaseHeaders(config.key);
  const [eventResponse, reservationResponse] = await Promise.all([
    fetch(`${config.baseUrl}/rest/v1/tea_talk_events?${eventParams}`, { headers }),
    fetch(`${config.baseUrl}/rest/v1/tea_talk_reservations?${reservationParams}`, {
      headers: { ...headers, Prefer: "count=exact", Range: "0-0" }
    })
  ]);

  if (!eventResponse.ok || !reservationResponse.ok) {
    throw new Error("Supabase availability lookup failed.");
  }

  const events = await eventResponse.json();
  const contentRange = reservationResponse.headers.get("content-range");
  const countMatch = contentRange && contentRange.match(/\/(\d+)$/);
  const capacity = events[0] && events[0].capacity;
  if (!events.length || !Number.isInteger(capacity) || !countMatch) {
    throw new Error("Event availability is not configured.");
  }

  const attendeeCount = Number(countMatch[1]);
  return { attendeeCount, capacity, full: attendeeCount >= capacity };
}

async function handleReservations(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return sendJson(res, 405, { message: "Method not allowed." });
  }

  if (!EVENT_ID) {
    return sendJson(res, 503, { message: "Event reservations are not configured." });
  }

  let config;
  try {
    config = getSupabaseConfig();
  } catch {
    return sendJson(res, 503, { message: "Event reservations are not configured." });
  }

  if (req.method === "GET") {
    try {
      const availability = await getAvailability(config);
      return sendJson(res, 200, availability);
    } catch (error) {
      console.error("Unable to load event availability:", error.message);
      return sendJson(res, 502, { message: "Event availability is temporarily unavailable." });
    }
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return sendJson(res, 400, { message: "Invalid request body." });
    }
  }

  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
  const eventId = typeof body?.event_id === "string" ? body.event_id : "";
  const normalizedPhone = phone.replace(/\D/g, "");
  if (eventId !== EVENT_ID || name.length < 1 || name.length > 120 || normalizedPhone.length < 7 || normalizedPhone.length > 15) {
    return sendJson(res, 400, { message: "Enter a valid name and phone number." });
  }

  try {
    const response = await fetch(`${config.baseUrl}/rest/v1/rpc/reserve_tea_talk_spot`, {
      method: "POST",
      headers: { ...supabaseHeaders(config.key), "Content-Type": "application/json" },
      body: JSON.stringify({
        p_event_id: EVENT_ID,
        p_name: name,
        p_phone: phone
      })
    });

    if (!response.ok) {
      console.error("Supabase reservation request failed with status:", response.status);
      return sendJson(res, 502, { message: "Your reservation couldn't be saved. Please try again." });
    }

    const result = await response.json();
    if (result.status === "duplicate") {
      return sendJson(res, 409, {
        error: "duplicate",
        attendeeCount: result.attendee_count,
        capacity: result.capacity,
        message: "This phone number already has a reservation for this event."
      });
    }
    if (result.status === "full") {
      return sendJson(res, 409, {
        error: "full",
        attendeeCount: result.attendee_count,
        capacity: result.capacity,
        message: "This event has reached capacity."
      });
    }
    if (result.status === "not_found") {
      return sendJson(res, 404, { message: "This event could not be found." });
    }
    if (result.status === "invalid") {
      return sendJson(res, 400, { message: "Enter a valid name and phone number." });
    }
    if (result.status !== "registered" || !Number.isInteger(result.attendee_count) || !Number.isInteger(result.capacity)) {
      console.error("Supabase reservation function returned an unexpected result.");
      return sendJson(res, 502, { message: "Your reservation couldn't be saved. Please try again." });
    }

    return sendJson(res, 201, {
      attendeeCount: result.attendee_count,
      capacity: result.capacity
    });
  } catch (error) {
    console.error("Unable to save event reservation:", error.message);
    return sendJson(res, 502, { message: "Your reservation couldn't be saved. Please try again." });
  }
}

module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  return Promise.resolve(handleReservations(req, res)).catch(error => {
    console.error("Unexpected reservations API error:", error.message);
    return sendJson(res, 500, { message: "The reservations service encountered an unexpected error." });
  });
};
