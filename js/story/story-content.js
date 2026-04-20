// ARTEMIS: The Last Signal
// Five-chapter narrative. Each chapter places a waypoint ahead of the player.
// Reaching it unlocks a log sequence, then advances the story.

export const CHAPTERS = [
  {
    id: "awakening",
    index: 1,
    title: "AWAKENING",
    subtitle: "Earth Standard 2186.04.11 — Deep Space, Sector 7",
    hue: 196,
    accentColor: "#7ec8ff",
    ambientTint: "rgba(32, 60, 92, 0.22)",
    objective: "Clear the debris field. Reach Nav Buoy A-7.",
    objectiveShort: "NAV BUOY A-7",
    waypoint: {
      kind: "beacon",
      offsetX: -1200,
      distanceKm: 28000,
      color: 0x7ec8ff,
      label: "A-7"
    },
    fuelBudget: 150,
    preLogs: [
      { speaker: "SYSTEM", text: "Cryostasis cycle terminated. Sleep duration: 43 years, 2 months." },
      { speaker: "ORION", text: "Good morning, Commander Vale. You were under longer than we planned." },
      { speaker: "ORION", text: "Fusion core nominal. Life support stable. Navigation online." },
      { speaker: "ORION", text: "Priority: reach Nav Buoy A-7 and sync telemetry." },
      { speaker: "SYSTEM", text: "Thrust: W   —   Lateral: A / D   —   Reverse: S" },
      { speaker: "VALE", text: "I hear you, Orion. Taking the stick." }
    ],
    midLogs: [
      {
        atRemainingKm: 18000,
        lines: [
          { speaker: "ORION", text: "Deep space is quieter than the training sims said." },
          { speaker: "ORION", text: "Nav Buoy A-7 is on your forward vector. Keep her steady." }
        ]
      },
      {
        atRemainingKm: 7000,
        lines: [
          { speaker: "ORION", text: "Picking up residual radiation. Debris from something old." },
          { speaker: "VALE", text: "Old how?" },
          { speaker: "ORION", text: "Older than the Artemis program. We'll survey on return." }
        ]
      }
    ],
    arrivalLogs: [
      { speaker: "SYSTEM", text: "Telemetry sync complete. Buoy handshake confirmed." },
      { speaker: "ORION", text: "Commander... Earth's last transmission was 37 years ago." },
      { speaker: "ORION", text: "No carrier wave. No satellites. No one answering." },
      { speaker: "ORION", text: "One beacon still pulses. Kepler-442b. Our original destination." },
      { speaker: "VALE", text: "Then that's where we go. Plot the next jump." }
    ]
  },
  {
    id: "drift",
    index: 2,
    title: "DRIFT",
    subtitle: "Heliopause transit — silence everywhere",
    hue: 18,
    accentColor: "#ff9c6b",
    ambientTint: "rgba(94, 42, 24, 0.22)",
    objective: "Navigate the wreckage of the ARTEMIS-III.",
    objectiveShort: "WRECK SITE",
    waypoint: {
      kind: "wreck",
      offsetX: 2100,
      distanceKm: 24000,
      color: 0xff9c6b,
      label: "ART-III"
    },
    fuelBudget: 130,
    preLogs: [
      { speaker: "ORION", text: "Contact. Metallic debris ahead, spread across forty kilometers." },
      { speaker: "ORION", text: "Hull signature matches the ARTEMIS-III. Your sister ship." },
      { speaker: "ORION", text: "They launched twenty years before you. They never came home." },
      { speaker: "VALE", text: "Approach vector locked. Cut thrust on my mark." }
    ],
    midLogs: [
      {
        atRemainingKm: 15000,
        lines: [
          { speaker: "VALE", text: "My crew briefed with theirs. I knew half those names." },
          { speaker: "ORION", text: "We do not have to open the wreck. A flyby will suffice." },
          { speaker: "VALE", text: "We open it. They deserve that much." }
        ]
      },
      {
        atRemainingKm: 6000,
        lines: [
          { speaker: "ORION", text: "The debris pattern is wrong. They weren't destroyed." },
          { speaker: "ORION", text: "They cut their own hull. Deliberate. From inside." }
        ]
      }
    ],
    arrivalLogs: [
      { speaker: "SYSTEM", text: "Black box recovered. Last entry, stardate 2149.163." },
      { speaker: "CAPT. RHEE", text: "If anyone hears this — don't turn back." },
      { speaker: "CAPT. RHEE", text: "The signal from Kepler is not what we were told." },
      { speaker: "CAPT. RHEE", text: "It's a voice. And it knows our names." },
      { speaker: "ORION", text: "End of log. I... don't know what to make of that, Commander." },
      { speaker: "VALE", text: "Keep it logged. Push through. We finish what they started." }
    ]
  },
  {
    id: "echo",
    index: 3,
    title: "ECHO",
    subtitle: "Approaching the Kepler transition zone",
    hue: 286,
    accentColor: "#d39bff",
    ambientTint: "rgba(70, 38, 108, 0.26)",
    objective: "Trace the anomalous pulse to its source.",
    objectiveShort: "PULSE ORIGIN",
    waypoint: {
      kind: "anomaly",
      offsetX: -2400,
      distanceKm: 26000,
      color: 0xd39bff,
      label: "PULSE"
    },
    fuelBudget: 140,
    preLogs: [
      { speaker: "ORION", text: "The pulse is stronger here. Layered, repeating." },
      { speaker: "ORION", text: "I'm running decryption now. Stand by." },
      { speaker: "VALE", text: "What's your best guess, Orion?" },
      { speaker: "ORION", text: "A voice. Old. Compressed in so many ways it's almost music." }
    ],
    midLogs: [
      {
        atRemainingKm: 17000,
        lines: [
          { speaker: "SYSTEM", text: "Frequency match: terrestrial broadcast band 2149." },
          { speaker: "ORION", text: "That is Earth's final broadcast year. This is her swan song." }
        ]
      },
      {
        atRemainingKm: 7000,
        lines: [
          { speaker: "ORION", text: "I can resolve the first words now." },
          { speaker: "EARTH", text: "To anyone still..." },
          { speaker: "ORION", text: "Decryption holding. Close the distance, Commander." }
        ]
      }
    ],
    arrivalLogs: [
      { speaker: "SYSTEM", text: "Decryption complete. Source: Earth archive relay, 2149." },
      { speaker: "EARTH", text: "To anyone still listening — we tried." },
      { speaker: "EARTH", text: "The oceans couldn't hold us anymore. The storms never stopped." },
      { speaker: "EARTH", text: "Aria, if you find what we sent ahead — bring her home." },
      { speaker: "EARTH", text: "Your mother said you'd understand. She always believed in you." },
      { speaker: "ORION", text: "Signal terminated. That was the final Earth broadcast." },
      { speaker: "VALE", text: "...thirty-seven years. We were already too late." },
      { speaker: "ORION", text: "We aren't too late for Kepler, Commander. Set the course." }
    ]
  },
  {
    id: "orbit",
    index: 4,
    title: "ORBIT",
    subtitle: "Entering the Kepler-442 system",
    hue: 152,
    accentColor: "#7fffc5",
    ambientTint: "rgba(24, 80, 64, 0.26)",
    objective: "Hold formation near Kepler-442b.",
    objectiveShort: "KEPLER-442b",
    waypoint: {
      kind: "planet-orbit",
      offsetX: 900,
      distanceKm: 32000,
      color: 0x7fffc5,
      label: "ORBIT"
    },
    fuelBudget: 170,
    preLogs: [
      { speaker: "ORION", text: "Kepler-442 primary in view. The star is older than our sun." },
      { speaker: "ORION", text: "Optical scanners locking onto the planet surface..." },
      { speaker: "VALE", text: "Mother said she'd come here, if anywhere." },
      { speaker: "ORION", text: "Then let us find out if she did." }
    ],
    midLogs: [
      {
        atRemainingKm: 22000,
        lines: [
          { speaker: "ORION", text: "Magnetic field strong. This world shields its surface well." },
          { speaker: "VALE", text: "Good bones for a colony." }
        ]
      },
      {
        atRemainingKm: 10000,
        lines: [
          { speaker: "ORION", text: "Commander, I am reading heat blooms in regular patterns." },
          { speaker: "ORION", text: "Farms. Those are farms." }
        ]
      }
    ],
    arrivalLogs: [
      { speaker: "ORION", text: "Thermal signatures on the surface. Thousands. Organized in lattices." },
      { speaker: "ORION", text: "Commander — there are structures. Lights. It looks like..." },
      { speaker: "ORION", text: "It looks like a city." },
      { speaker: "VALE", text: "The signal. Play it again, slower." },
      { speaker: "SYSTEM", text: "Recomputing waveform... not a beacon." },
      { speaker: "ORION", text: "It's a lullaby, Commander. The one from your file." },
      { speaker: "VALE", text: "...she made it. She actually made it." },
      { speaker: "ORION", text: "Commencing final descent on your mark." }
    ]
  },
  {
    id: "ascension",
    index: 5,
    title: "ASCENSION",
    subtitle: "Final descent",
    hue: 48,
    accentColor: "#ffe38a",
    ambientTint: "rgba(118, 92, 32, 0.28)",
    objective: "Descend to the surface.",
    objectiveShort: "DESCEND",
    waypoint: {
      kind: "final",
      offsetX: 0,
      distanceKm: 18000,
      color: 0xffe38a,
      label: "HOME"
    },
    fuelBudget: 100,
    preLogs: [
      { speaker: "VALE", text: "Orion. Mark." },
      { speaker: "ORION", text: "Initiating descent vector. Godspeed, Commander." },
      { speaker: "VALE", text: "I'll tell them the Artemis program came home." }
    ],
    midLogs: [
      {
        atRemainingKm: 12000,
        lines: [
          { speaker: "SYSTEM", text: "Upper atmosphere reached. Re-entry in 40 seconds." },
          { speaker: "ORION", text: "They're broadcasting a welcome. Text and image." }
        ]
      },
      {
        atRemainingKm: 4000,
        lines: [
          { speaker: "ORION", text: "Commander — your name is on the welcome." },
          { speaker: "VALE", text: "..." },
          { speaker: "VALE", text: "Take us in." }
        ]
      }
    ],
    arrivalLogs: [
      { speaker: "SYSTEM", text: "Atmospheric entry. Plasma shielding at full." },
      { speaker: "ORION", text: "I can see them now. They're waving." },
      { speaker: "VALE", text: "Hello, world." }
    ],
    isFinal: true
  }
];

export const ENDING = {
  tagline: "THE LAST SIGNAL BECAME THE FIRST.",
  lineOne: "ARTEMIS // 2186",
  lineTwo: "END OF TRANSMISSION",
  credits: [
    "A short story in space",
    "Written and built with Artemis",
    "Press R to restart"
  ]
};
