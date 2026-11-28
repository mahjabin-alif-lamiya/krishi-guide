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

const bamisRegions = {
  barishal: 5, bogura: 1, chattogram: 13, cumilla: 12, dhaka: 9, dinajpur: 6,
  faridpur: 10, jashore: 4, khulna: 3, mymensingh: 8, rajshahi: 2, rangamati: 14, rangpur: 7, sylhet: 11,
};

// BAMIS crop and region links, checked against its published crop calendar list.
// Region availability is crop-specific, so only listed pairs are linked.
const publishedCropEntries = [
  ["banana", 69, ["barishal", "bogura", "dhaka", "jashore", "mymensingh", "rangamati", "rangpur"]],
  ["brinjal", 15, ["barishal", "bogura", "chattogram", "cumilla", "dhaka", "jashore", "khulna", "mymensingh", "rajshahi", "sylhet"]],
  ["cotton", 96, ["bogura", "dhaka", "dinajpur", "jashore", "mymensingh", "rajshahi", "rangpur"]],
  ["cucumber", 19, ["barishal", "bogura", "chattogram", "dhaka", "faridpur", "jashore", "khulna", "rajshahi"]],
  ["garlic", 48, ["bogura", "cumilla", "dhaka", "dinajpur", "faridpur", "jashore", "mymensingh", "rajshahi", "rangpur"]],
  ["gourd", 14, ["barishal", "bogura", "chattogram", "cumilla", "dhaka", "jashore", "khulna", "mymensingh", "rajshahi", "sylhet"]],
  ["mungKharif1", 86, ["bogura", "dhaka", "khulna", "mymensingh", "rajshahi"]],
  ["mungRabi", 85, ["barishal", "chattogram", "dhaka", "dinajpur", "faridpur", "jashore", "khulna", "mymensingh", "rangpur"]],
  ["groundnutRabi", 80, ["barishal", "chattogram", "cumilla", "dhaka", "faridpur", "jashore", "rajshahi", "rangamati", "rangpur", "sylhet"]],
  ["groundnutKharif1", 84, ["barishal", "dinajpur", "faridpur", "rajshahi", "rangpur"]],
  ["guava", 71, ["barishal", "dhaka", "dinajpur", "faridpur", "jashore", "khulna", "mymensingh", "rajshahi"]],
  ["jackfruit", 70, ["bogura", "chattogram", "dhaka", "dinajpur", "jashore", "mymensingh", "rajshahi", "rangamati", "rangpur"]],
  ["jujube", 72, ["barishal", "chattogram", "dhaka", "jashore", "khulna", "rajshahi"]],
  ["jute", 10, []],
  ["lentil", 58, ["barishal", "bogura", "chattogram", "cumilla", "dhaka", "dinajpur", "faridpur", "jashore", "khulna", "mymensingh", "rajshahi", "rangpur", "sylhet"]],
  ["litchi", 73, ["bogura", "dinajpur", "jashore", "mymensingh", "rajshahi", "rangamati", "rangpur"]],
  ["maizeKharif1", 78, ["bogura", "cumilla", "dhaka", "dinajpur", "mymensingh", "rajshahi", "rangamati", "rangpur"]],
  ["mango", 65, ["dinajpur", "jashore", "khulna", "rajshahi", "rangamati", "rangpur"]],
  ["maizeRabi", 79, ["barishal", "bogura", "chattogram", "cumilla", "dhaka", "dinajpur", "faridpur", "jashore", "khulna", "mymensingh", "rajshahi", "rangamati", "rangpur", "sylhet"]],
  ["mustard", 44, ["barishal", "bogura", "chattogram", "cumilla", "dhaka", "dinajpur", "faridpur", "jashore", "khulna", "mymensingh", "rajshahi", "rangpur", "sylhet"]],
  ["onion", 46, ["bogura", "chattogram", "cumilla", "dhaka", "dinajpur", "faridpur", "jashore", "mymensingh", "rajshahi", "rangpur"]],
  ["papaya", 67, ["barishal", "bogura", "dhaka", "dinajpur", "jashore", "mymensingh", "rajshahi"]],
  ["pepper", 45, ["barishal", "bogura", "chattogram", "cumilla", "dinajpur", "faridpur", "jashore", "mymensingh", "rajshahi", "rangpur", "sylhet"]],
  ["pineapple", 68, ["chattogram", "dhaka", "dinajpur", "mymensingh", "rangamati", "sylhet"]],
  ["pointedGourd", 16, ["bogura", "cumilla", "dhaka", "dinajpur", "jashore", "mymensingh", "rajshahi", "rangpur"]],
  ["potato", 52, ["barishal", "bogura", "chattogram", "cumilla", "dhaka", "dinajpur", "faridpur", "jashore", "khulna", "mymensingh", "rajshahi", "rangamati", "rangpur", "sylhet"]],
  ["pumpkin", 32, ["barishal", "bogura", "chattogram", "cumilla", "dhaka", "jashore", "khulna", "mymensingh", "rajshahi", "sylhet"]],
  ["riceAman", 74, Object.keys(bamisRegions)],
  ["riceAus", 7, Object.keys(bamisRegions)],
  ["riceBoro", 75, Object.keys(bamisRegions)],
  ["soybean", 36, ["barishal", "chattogram", "rangpur"]],
  ["sugarcane", 12, ["barishal", "bogura", "chattogram", "cumilla", "dhaka", "dinajpur", "faridpur", "jashore", "khulna", "mymensingh", "rajshahi", "rangamati", "rangpur"]],
  ["tomato", 13, ["barishal", "bogura", "chattogram", "cumilla", "dhaka", "dinajpur", "jashore", "khulna", "mymensingh", "rajshahi"]],
  ["wheat", 9, ["barishal", "bogura", "cumilla", "dhaka", "dinajpur", "faridpur", "jashore", "khulna", "mymensingh", "rajshahi", "rangpur", "sylhet"]],
];

const publishedCalendars = publishedCropEntries.flatMap(([crop, cropId, regionIds]) =>
  regionIds.map((region) => ({
    id: `${crop}-${region}`,
    crop,
    region,
    path: `/calendar/1/${cropId}/${bamisRegions[region]}/`,
  }))
);

function findPublishedCropCalendars(region, crop) {
  if (!region && !crop) return [];
  if (region === "all" && crop === "all") {
    return publishedCropEntries.map(([cropIdKey, cropId]) => ({
      id: cropIdKey,
      crop: cropIdKey,
      region: null,
      path: `/calendar/1/${cropId}`,
    }));
  }
  const matching = publishedCalendars.filter((calendar) =>
    (!region || region === "all" || calendar.region === region) &&
    (!crop || crop === "all" || calendar.crop === crop)
  );
  if (matching.length || !crop || crop === "all") return matching;
  const generalEntry = publishedCropEntries.find(([cropKey, , regionIds]) => cropKey === crop && !regionIds.length);
  return generalEntry ? [{ id: crop, crop, region: null, path: `/calendar/1/${generalEntry[1]}` }] : [];
}

function findCalendarsForPrediction(crop) {
  // The model and the calendar use different identifiers for mung bean.
  const calendarCrop = crop === "mungbean" ? "mung" : crop;
  return calendars.filter((calendar) => calendar.crop === calendarCrop);
}

module.exports = { findCropCalendars, findCalendarsForPrediction, findPublishedCropCalendars };
