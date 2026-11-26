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

module.exports = { findCropCalendars };
