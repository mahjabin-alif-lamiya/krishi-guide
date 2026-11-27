const calendars = [
  { id: "mung-dhaka-k1", crop: "mung", region: "dhaka", season: "kharif1", path: "/calendar/1/86/9/" },
  { id: "mung-dhaka-rabi", crop: "mung", region: "dhaka", season: "rabi", path: "/calendar/1/85/9/" },
  { id: "maize-dhaka-k1", crop: "maize", region: "dhaka", season: "kharif1", path: "/calendar/1/78/9/" },
  { id: "maize-dhaka-rabi", crop: "maize", region: "dhaka", season: "rabi", path: "/calendar/1/79/9/" },
  { id: "mung-bogura-k1", crop: "mung", region: "bogura", season: "kharif1", path: "/calendar/1/86/1/" },
  { id: "maize-bogura-rabi", crop: "maize", region: "bogura", season: "rabi", path: "/calendar/1/79/1/" },
];

function findCropCalendars(region, season) {
  if (!region || !season) return [];
  return calendars.filter((calendar) => calendar.region === region && calendar.season === season);
}

function findCalendarsForPrediction(crop) {
  // The model and the calendar use different identifiers for mung bean.
  const calendarCrop = crop === "mungbean" ? "mung" : crop;
  return calendars.filter((calendar) => calendar.crop === calendarCrop);
}

module.exports = { findCropCalendars, findCalendarsForPrediction };
