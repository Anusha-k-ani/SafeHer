#!/usr/bin/env node
/**
 * Builds an isolated Suraksha JSON store for expo demos.
 * NEVER writes to web/data/suraksha-store.json (production hash must stay intact).
 *
 * Usage:
 *   node scripts/seed-expo-demo-store.mjs [/tmp/suraksha-expo-demo.json]
 */
import { mkdirSync, writeFileSync } from "fs";
import path from "path";

const out = process.argv[2] || "/tmp/suraksha-expo-demo.json";

const categories = [
  "Verbal harassment / eve-teasing",
  "Stalking or being followed",
  "Unwanted touching / sexual harassment",
  "Threats or intimidation",
  "Physical assault",
  "Inappropriate gestures or behaviour",
  "Attempted abduction",
  "Other incident",
];

/** Synthetic Karnataka clusters for hotspot demo (not real incidents). */
const clusters = [
  { district: "Kalaburagi", lat: 17.3297, lon: 76.8343, n: 6 },
  { district: "Bengaluru Urban", lat: 12.9716, lon: 77.5946, n: 5 },
  { district: "Mysuru", lat: 12.2958, lon: 76.6394, n: 4 },
  { district: "Hubballi", lat: 15.3647, lon: 75.124, n: 3 },
  { district: "Mangaluru", lat: 12.9141, lon: 74.856, n: 3 },
  { district: "Belagavi", lat: 15.8497, lon: 74.4977, n: 2 },
];

const statuses = ["submitted", "under_review", "verified", "flagged"];

function loc(district, lat, lon, jitter = 0.02) {
  const latitude = lat + (Math.random() - 0.5) * jitter;
  const longitude = lon + (Math.random() - 0.5) * jitter;
  return {
    latitude,
    longitude,
    district,
    street_id: null,
    street_name: null,
    locality: null,
    area: null,
    state: "Karnataka",
    display_name: `Demo area near ${district}`,
    match_status: "district_only",
    note: `[DEMO DATA] Nearest district centroid is ${district}. Synthetic demonstration record — not a verified real-world incident.`,
  };
}

function daysAgo(n, hour = 18) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  d.setUTCHours(hour, Math.floor(Math.random() * 50), 0, 0);
  return d.toISOString();
}

const reports = [];
let seq = 1;
for (const cluster of clusters) {
  for (let i = 0; i < cluster.n; i += 1) {
    const id = `INC-${String(seq).padStart(4, "0")}`;
    const status = statuses[(seq - 1) % statuses.length];
    const category = categories[(seq - 1) % categories.length];
    const occurred = daysAgo((seq % 28) + 1, 8 + (seq % 12));
    reports.push({
      id,
      owner_id: "u-citizen",
      category,
      when: "past",
      occurred_at: occurred,
      description: `[DEMO DATA] Synthetic ${category.toLowerCase()} near ${cluster.district} for expo analytics. Not a real report.`,
      location: loc(cluster.district, cluster.lat, cluster.lon),
      status,
      flag_reason: status === "flagged" ? "Demo flag: duplicate / invalid test submission." : null,
      client_id: `demo-seed-${id}`,
      simulated: false,
      created_at: occurred,
      demo_label: "synthetic_demonstration_data",
    });
    seq += 1;
  }
}

const store = {
  reports,
  sos: [],
  units: [
    {
      id: "unit-demo-kalaburagi",
      name: "Demo patrol unit",
      district: "Kalaburagi",
      member_user_id: "u-patrol",
      availability: "available",
      simulated: true,
      location_status: "unavailable",
      location_note: "Simulated unit for the presentation. No live GPS position is stored.",
    },
  ],
  tasks: [],
  lights: [],
  notices: [
    {
      id: "NTF-0001",
      user_id: "u-citizen",
      title: "Demo dataset loaded",
      body: "Synthetic demonstration incidents are available for the expo. They are not real-world verified statistics.",
      delivery: "simulated_not_sent_to_a_phone",
      created_at: new Date().toISOString(),
      read: false,
    },
  ],
  audit: [
    {
      id: "AUD-0001",
      at: new Date().toISOString(),
      actor_id: "system",
      action: "demo.seed",
      target: "store",
      detail: `Seeded ${reports.length} synthetic demonstration reports`,
    },
  ],
  client_keys: reports.map((r) => `u-citizen:${r.client_id}`),
  seq,
  _meta: {
    label: "synthetic_demonstration_data",
    warning: "Do not mix with production store. Do not present as verified crime statistics.",
  },
};

mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(store, null, 2));
console.log(`Wrote ${reports.length} demo reports to ${out}`);
console.log("Statuses:", Object.fromEntries(statuses.map((s) => [s, reports.filter((r) => r.status === s).length])));
