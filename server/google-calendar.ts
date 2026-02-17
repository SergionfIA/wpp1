import { google } from "googleapis";

let connectionSettings: any;
let cachedTokenExpiry: number = 0;

async function getAccessToken() {
  const now = Date.now();
  const bufferMs = 60 * 1000;

  if (connectionSettings && cachedTokenExpiry > now + bufferMs) {
    const token =
      connectionSettings.settings?.access_token ||
      connectionSettings.settings?.oauth?.credentials?.access_token;
    if (token) return token;
  }

  connectionSettings = null;
  cachedTokenExpiry = 0;

  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY
    ? "repl " + process.env.REPL_IDENTITY
    : process.env.WEB_REPL_RENEWAL
      ? "depl " + process.env.WEB_REPL_RENEWAL
      : null;

  if (!xReplitToken) {
    throw new Error("X_REPLIT_TOKEN not found for repl/depl");
  }

  const response = await fetch(
    "https://" +
      hostname +
      "/api/v2/connection?include_secrets=true&connector_names=google-calendar",
    {
      headers: {
        Accept: "application/json",
        X_REPLIT_TOKEN: xReplitToken,
      },
    },
  );

  if (!response.ok) {
    throw new Error("Failed to fetch Google Calendar connection");
  }

  const data = await response.json();
  connectionSettings = data.items?.[0];

  const accessToken =
    connectionSettings?.settings?.access_token ||
    connectionSettings?.settings?.oauth?.credentials?.access_token;

  if (!connectionSettings || !accessToken) {
    throw new Error("Google Calendar not connected");
  }

  if (connectionSettings.settings?.expires_at) {
    cachedTokenExpiry = new Date(
      connectionSettings.settings.expires_at,
    ).getTime();
  } else {
    cachedTokenExpiry = now + 50 * 60 * 1000;
  }

  return accessToken;
}

export async function getGoogleCalendarClient() {
  const accessToken = await getAccessToken();

  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({
    access_token: accessToken,
  });

  return google.calendar({ version: "v3", auth: oauth2Client });
}

export async function listCalendars() {
  const calendar = await getGoogleCalendarClient();
  const res = await calendar.calendarList.list();
  return (res.data.items || []).map((cal) => ({
    id: cal.id || "",
    summary: cal.summary || "",
    description: cal.description || "",
    primary: cal.primary || false,
  }));
}

export async function getAvailableSlots(
  calendarId: string,
  date: string,
  startTime: string,
  endTime: string,
  breakStartTime: string | null,
  breakEndTime: string | null,
  slotDurationMinutes: number,
) {
  const calendar = await getGoogleCalendarClient();

  const dayStart = new Date(`${date}T${startTime}:00`);
  const dayEnd = new Date(`${date}T${endTime}:00`);

  const res = await calendar.freebusy.query({
    requestBody: {
      timeMin: dayStart.toISOString(),
      timeMax: dayEnd.toISOString(),
      timeZone: "America/Sao_Paulo",
      items: [{ id: calendarId }],
    },
  });

  const busySlots = res.data.calendars?.[calendarId]?.busy || [];

  const slots: { start: string; end: string; display: string }[] = [];
  let current = new Date(dayStart);

  while (current < dayEnd) {
    const slotEnd = new Date(
      current.getTime() + slotDurationMinutes * 60 * 1000,
    );

    if (slotEnd > dayEnd) break;

    const currentHHMM = current.toTimeString().slice(0, 5);
    const slotEndHHMM = slotEnd.toTimeString().slice(0, 5);

    if (
      breakStartTime &&
      breakEndTime &&
      currentHHMM >= breakStartTime &&
      currentHHMM < breakEndTime
    ) {
      current = new Date(`${date}T${breakEndTime}:00`);
      continue;
    }

    const isBusy = busySlots.some((busy) => {
      const busyStart = new Date(busy.start!);
      const busyEnd = new Date(busy.end!);
      return current < busyEnd && slotEnd > busyStart;
    });

    if (!isBusy) {
      slots.push({
        start: current.toISOString(),
        end: slotEnd.toISOString(),
        display: `${currentHHMM} - ${slotEndHHMM}`,
      });
    }

    current = slotEnd;
  }

  return slots;
}

export async function createCalendarEvent(
  calendarId: string,
  summary: string,
  description: string,
  startTime: string,
  endTime: string,
) {
  const calendar = await getGoogleCalendarClient();

  const res = await calendar.events.insert({
    calendarId,
    requestBody: {
      summary,
      description,
      start: {
        dateTime: startTime,
        timeZone: "America/Sao_Paulo",
      },
      end: {
        dateTime: endTime,
        timeZone: "America/Sao_Paulo",
      },
    },
  });

  return {
    eventId: res.data.id || "",
    htmlLink: res.data.htmlLink || "",
  };
}
