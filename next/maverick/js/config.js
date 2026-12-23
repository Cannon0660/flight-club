// The one file a grown-up edits. Nothing here is sent anywhere; it ships as plain text.
export const CONFIG = {
  hubUrl: '../',            // back to the Flight Club hub (the two doors)
  droneUrl: '../',          // Leo's division, used by the drone card in Our Fleet

  // The five planes from the paper plane kit, in the order of the kit booklet.
  // TODO (Dad / Rivet): replace each name with the exact name printed in the booklet,
  // so Leo can find the page. Put a video file in paper/videos/ and write its path in
  // "video" (for example 'videos/plane-1.mp4'). Until then the slot shows Coming Soon.
  kitPlanes: [
    { id: 'kit1', name: 'Kit Plane 1', video: null },
    { id: 'kit2', name: 'Kit Plane 2', video: null },
    { id: 'kit3', name: 'Kit Plane 3', video: null },
    { id: 'kit4', name: 'Kit Plane 4', video: null },
    { id: 'kit5', name: 'Kit Plane 5', video: null },
  ],

  // Mission Control is Dad. Each briefing is a text card. When a recorded voice file
  // arrives, put it in paper/voice/ and write its path in "audio"; the card then gets
  // a play button and the words stay as the fallback.
  briefings: {
    welcome: { text: 'Welcome, Chief Designer. Paint a plane. Give it a name. Fly it over Rainbow Valley.', audio: null },
    kit: { text: 'Crew mission. Build a real plane together. Leo reads the booklet and leads the build. Maverick designs it and test flies it.', audio: null },
    adventure: { text: 'You built a real plane, so the Moon Gate is open. Seven lanterns are dark. Fly to each one and light the rainbow.', audio: null },
    goFly: { text: 'Go fly! Build a real paper plane from the kit and throw it. Then come back and add it to Our Fleet.', audio: null },
    crewDone: { text: 'Outstanding work, crew. Your plane is in Our Fleet.', audio: null },
  },
  cheers: ['Great flight!', 'What a glide!', 'Beautiful flying!', 'Smooth landing!', 'Mission Control is proud!'],
};
