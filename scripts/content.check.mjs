// `npm run check:content` — proves the content validation rejects bad files.
// Builds a tiny valid content tree in a temp dir, then breaks it one way at a time.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadContent } from './content.mjs';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'travelog-content-'));
const contentDir = path.join(root, 'content');
const publicDir = path.join(root, 'public');
const write = (file, body) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, body);
};

const cityFile = path.join(contentDir, 'countries/japan/cities/tokyo.mdx');
const tripFile = path.join(contentDir, 'trips/2025-10-japan.mdx');
const city = `---
title: Tokyo
description: Big.
coordinates: [35.6762, 139.6503]
coverImage: "/images/tokyo.jpg"
gallery: []
visits:
  - { from: "2025-10-03", to: "2025-10-08" }
---
`;
const trip = `---
title: Japan
home: japan/tokyo
legs:
  - { city: japan/tokyo, arrive: "2025-10-03", depart: "2025-10-08", transport: flight }
---
`;

write(path.join(publicDir, 'images/tokyo.jpg'), '');
write(
  path.join(contentDir, 'countries/japan/index.mdx'),
  '---\ntitle: Japan\ndescription: Islands.\ncode: JP\ncoordinates: [36.2, 138.25]\ncoverImage: "/images/tokyo.jpg"\n---\n'
);

const load = () => loadContent({ contentDir, publicDir });
const rejects = (file, good, bad, message) => {
  write(file, bad);
  assert.throws(load, message, `should reject: ${message}`);
  write(file, good);
};

try {
  write(cityFile, city);
  write(tripFile, trip);
  const { countries, trips } = load();
  assert.equal(countries[0].cities[0].visitDate, '2025-10');
  assert.equal(trips[0].legs[0].city, 'japan/tokyo');

  rejects(
    tripFile,
    trip,
    trip.replace('city: japan/tokyo', 'city: japan/tokio'),
    /unknown city "japan\/tokio"/
  );
  rejects(
    cityFile,
    city,
    city.replace('tokyo.jpg', 'missing.jpg'),
    /"\/images\/missing\.jpg" does not exist/
  );
  rejects(
    cityFile,
    city,
    city.replace('"2025-10-03"', '"2025-13-03"'),
    /visits\[0\]\.from is "2025-13-03"/
  );
  rejects(cityFile, city, city.replace('"2025-10-03"', '2025-10-03'), /an unquoted date/);
  rejects(cityFile, city, city.replace('"2025-10-03"', '"2025-10-09"'), /ends before it starts/);
  rejects(tripFile, trip, trip.replace(/2025-10/g, '2024-01'), /matches no entry in "visits"/);
  rejects(tripFile, trip, trip.replace(', transport: flight', ''), /transport is required/);
  rejects(
    tripFile,
    trip,
    trip.replace('transport: flight', 'transport: train, aircraft: "Airbus A320neo"'),
    /aircraft is only for a leg with "transport: flight"/
  );
  write(
    tripFile,
    trip.replace('transport: flight', 'transport: flight, aircraft: "Airbus A320neo"')
  );
  load(); // an aircraft on a flight leg is accepted
  write(tripFile, trip);
  load(); // the restored tree is valid again

  console.log('content validation check passed');
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
