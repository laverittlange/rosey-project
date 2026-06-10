// ============================================================
// PROJECTS & ITEMS — the real plan, loaded for every visitor.
// Edit on GitHub to change. SEED_VERSION makes new entries here
// appear even for people who already have data on their device.
// ============================================================

const SEED_VERSION = 3;

// Version 3 = clean slate: any device that opened an earlier version
// (placeholder demo data, test entries) is reset to exactly this list
// on first load. From version 4 onwards, updates merge gently again
// without touching what people have added.
const RESET_BELOW_VERSION = 3;

const PROJECTS = [
  { id: "dementia", name: "Dementia Project",       hex: "#54B98A" },
  { id: "sonic2",   name: "Sonic Apothecary 2 & 3", hex: "#F0876F" },
  { id: "melody",   name: "Melody Girl",            hex: "#E9B62F" },
  { id: "rosey",    name: "Rosey Chan",             hex: "#1F3A93" },
  { id: "meetings", name: "Meetings",               hex: "#8E84D9" },
  { id: "social",   name: "Social Media",           hex: "#5FA8D3" }
];

// Item fields: start, end (multi-day), time, priority (high/med/low/""),
// notes, person (links to People), parent (subtask of), project2 (also
// shows under a second category). Only title + project are required.
const SEED_ITEMS = [

  // ============ DEMENTIA PROJECT ============
  { id: "dem-budget", project: "dementia", title: "Budgets", start: "2026-06-09",
    notes: "Revised £14,300 budget:\n• Catherine + 2 PhD students (write-ups): £5,000\n• Project management (grants + PM, avg 1–1.5 days/week): £2,500\n• Consultancy — Kenneth (design of spaces, 2 meetings): £350\n• Consultancy — Dr Cleo Valentine (spaces specialist): £800\n• Consultancy — Tsipor (90 mins/week): £960\n• Admin (letters, liaison, scheduling): £1,000\n• Rosey's fee: £1,100\n• Mastering/mixing engineer: £1,300\n• Travel to spaces (site visits, sessions): £700" },

  { id: "dem-kenneth", project: "dementia", title: "Send Kenneth copy for website (space design)", start: "2026-06-12",
    notes: "Website: https://ond-lifes-breath.sintra.site/about" },
  { id: "dem-kenneth-s1", project: "dementia", parent: "dem-kenneth",
    title: "Lucy to suggest copy edits for scientific framing" },

  { id: "dem-sage", project: "dementia", title: "Trial Prep: Sage House Visit", start: "2026-06-15",
    notes: "Go down and take pictures, and gather participants." },

  { id: "dem-grants", project: "dementia", title: "Email Catherine, Cleo & Fiona about applying for grants", start: "2026-06-15",
    notes: "Ask: do they have the right identification/status to apply for UKRI grants on our behalf?\n\nAHRC eligibility (from the website): \"You must be based at a UK research organisation eligible for AHRC funding (Arts and Humanities Research Council). The lead applicant must be employed by an institution that AHRC recognises as an eligible UK university or research organisation. PI required: leads the whole project; employed by a UK research organisation (usually a university); holds the grant legally; submits via university systems.\"" },

  { id: "dem-loveday", project: "dementia", title: "Meet with Catherine Loveday", start: "2026-06-20",
    person: "Catherine Loveday" },

  { id: "dem-cv", project: "dementia", title: "Complete Rosey Chan CV", start: "2026-06-30" },
  { id: "dem-onepager", project: "dementia", title: "Dementia one-pager drafted", start: "2026-06-30" },

  { id: "dem-dycp", project: "dementia", title: "Submit DYCP application", start: "2026-07-02" },
  { id: "dem-dycp-s1", project: "dementia", parent: "dem-dycp",
    title: "Send questions to Rosey",
    notes: "Attach the DYCP 'guidance for applicants' document to this step (open it and use + Add file)." },

  { id: "dem-successor", project: "dementia", title: "Lucy: research successor to take over project", start: "2026-06-12", priority: "high",
    notes: "Looking for someone who wants an association with the Blavatnik Family Foundation; build and design, continue the work; look at Claude; UK based. 3 meetings this week to meet and interview candidates.\n\nRuth (who invented AI tech) — meet with, and ask about a dementia specialist lead." },

  { id: "dem-report", project: "dementia", title: "Dementia Trial Report (write-up and video)", start: "2026-10-01" },
  { id: "dem-report-s1", project: "dementia", parent: "dem-report",
    title: "Find someone for filming and editing" },

  // ============ MEETINGS ============
  { id: "meet-morgner", project: "meetings", title: "Meeting — Christian Morgner", start: "2026-06-17",
    person: "Christian Morgner",
    notes: "Professor of Digital Culture and Social Innovation." },
  { id: "meet-morgner-s1", project: "meetings", parent: "meet-morgner",
    title: "Lucy to research Christian Morgner" },

  { id: "meet-duncan", project: "meetings", title: "Meeting — Duncan Gray", priority: "high",
    person: "Duncan Gray",
    notes: "Marketing specialist — luxury cars, media, sports. Meet THIS month (June) ASAP. Re: Sonic Piano and Melody Girl. Set a date!" },

  { id: "meet-ram", project: "meetings", title: "Meeting — Royal Academy of Music",
    notes: "To schedule." },

  { id: "meet-jameel", project: "meetings", project2: "sonic2", title: "Meet with Jameel Foundation",
    notes: "To schedule in June." },
  { id: "meet-jameel-s1", project: "meetings", parent: "meet-jameel",
    title: "Lucy to research the Jameel Foundation" },

  // ============ SONIC APOTHECARY 2 & 3 ============
  // From the Platoon/Apple email thread (Katie Ferguson · Candice Lawler):
  { id: "sa-jun1", project: "sonic2", title: "Deliver temp SAII cover + Chrysalis motion visualizers (:30 and 1:00) for Spotify presentation", start: "2026-06-01",
    notes: "Per Candice's email — deliverables for the Spotify pitch." },
  { id: "sa-jun9", project: "sonic2", title: "SAII cover art to Platoon design team (Grace) — typography placement, then final handoff to Katie", start: "2026-06-09",
    notes: "Updated final album cover for SAII (replaces the temporary cover), handled by Katie." },
  { id: "sa-spotify", project: "sonic2", title: "Confirm Spotify meeting date with Katie", priority: "high",
    notes: "Assets are needed one week before the meeting — chase the date so everything can be planned backwards." },
  { id: "sa-typo", project: "sonic2", title: "Send typography brief details to Katie (for Grace + Platoon design team)",
    notes: "Katie will copy/paste our instructions into Platoon's internal Airtable brief." },
  { id: "sa-preadd", project: "sonic2", title: "Set up album pre-add with Platoon",
    notes: "Platoon strongly encourage the album pre-add for a cohesive campaign rather than one-off singles." },

  // Single rollout (release dates from Katie's email; deliverables ~4–5
  // weeks ahead per Platoon: mastered audio, artwork, pitch form).
  { id: "sa-sgl1", project: "sonic2", title: "SA2 — Single 1 release (Chrysalis)", start: "2026-07-14" },
  { id: "sa-sgl1-s1", project: "sonic2", parent: "sa-sgl1", start: "2026-06-12",
    title: "Deliverables to Platoon: mastered audio, artwork, pitch form" },
  { id: "sa-sgl2", project: "sonic2", title: "SA2 — Single 2 release", start: "2026-08-14" },
  { id: "sa-sgl2-s1", project: "sonic2", parent: "sa-sgl2", start: "2026-07-10",
    title: "Deliverables to Platoon: mastered audio, artwork, pitch form" },
  { id: "sa-sgl3", project: "sonic2", title: "SA2 — Single 3 release", start: "2026-09-04" },
  { id: "sa-sgl3-s1", project: "sonic2", parent: "sa-sgl3", start: "2026-08-07",
    title: "Deliverables to Platoon: mastered audio, artwork, pitch form" },
  { id: "sa-sgl4", project: "sonic2", title: "SA2 — Single 4 release", start: "2026-09-25" },
  { id: "sa-sgl4-s1", project: "sonic2", parent: "sa-sgl4", start: "2026-08-21",
    title: "Deliverables to Platoon: mastered audio, artwork, pitch form" },
  { id: "sa-sgl5", project: "sonic2", title: "SA2 — Single 5 + ALBUM RELEASE", start: "2026-10-16", priority: "high" },
  { id: "sa-sgl5-s1", project: "sonic2", parent: "sa-sgl5", start: "2026-09-11",
    title: "Deliverables to Platoon: mastered audio, artwork, pitch form" },

  // Campaign tasks
  { id: "sa-remix", project: "sonic2", title: "SA2 — remix with choir" },
  { id: "sa-preprod", project: "sonic2", title: "Preproduction (SA2)" },
  { id: "sa-press", project: "sonic2", title: "Press release" },
  { id: "sa-collab", project: "sonic2", project2: "social",
    title: "Research potential collaborators and influencers for shared social media post" },
  { id: "sa-coldpress", project: "sonic2", title: "Create list of cold press contacts" },
  { id: "sa-laconcert", project: "sonic2", title: "LA concert at George Lucas Museum",
    notes: "September — date TBC. Set the date here once confirmed." },
  { id: "sa3-preprod", project: "sonic2", title: "Preproduction for SA3", start: "2026-07-06", end: "2026-07-24",
    notes: "Getting assets ready; extract from phone to media drive." },
  { id: "sa-covers", project: "sonic2", title: "Covers" },
  { id: "sa-pamphlet", project: "sonic2", title: "Lucy to review sound meditation pamphlet" },

  // ============ MELODY GIRL ============
  // Scaffold dates are placeholders working back from a 23 Oct release —
  // adjust any of them by tapping the item.
  { id: "mg-album", project: "melody", title: "Melody Girl — 10-track album release", start: "2026-10-23", priority: "high" },
  { id: "mg-s1", project: "melody", parent: "mg-album", start: "2026-06-26",
    title: "Get back to IP lawyer" },
  { id: "mg-s2", project: "melody", parent: "mg-album", start: "2026-07-10",
    title: "Pre-production: listen to tracks" },
  { id: "mg-s3", project: "melody", parent: "mg-album", start: "2026-07-31",
    title: "Submit to Apple for mixing and mastering" },
  { id: "mg-s4", project: "melody", parent: "mg-album", start: "2026-08-21",
    title: "PR — prepare 500-word pitch" },
  { id: "mg-s5", project: "melody", parent: "mg-album", start: "2026-08-28",
    title: "Prepare art covers" },
  { id: "mg-s6", project: "melody", parent: "mg-album", start: "2026-09-04",
    title: "Write specific guidance for Apple Music team (visual references + specific prompts)" },
  { id: "mg-s7", project: "melody", parent: "mg-album", start: "2026-09-18",
    title: "Cut assets (30-second and 60-second cuts for Spotify)" },
  { id: "mg-s8", project: "melody", parent: "mg-album", start: "2026-10-02",
    title: "Create presave link for social media" },
  { id: "mg-s9", project: "melody", parent: "mg-album", start: "2026-10-23",
    title: "Release day: check presave link converted when album goes live + check in with Katie on progress" },

  // ============ ROSEY CHAN ============
  { id: "rc-prod", project: "rosey", title: "Music production" },
  { id: "rc-campaign", project: "rosey", title: "Album campaign with guitarist (new label)" }
];
