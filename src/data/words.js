/** Rooms you can step into from the plan. */
export const ROOMS = {
  liv: {
    name: "Living room",
    text: "A window as tall as the wall at one end, and a sofa that faces the garden.",
    alt: "The living end of the home: a round table under a yellow lamp, a sofa, and a tall window to the garden",
  },
  kitchen: {
    name: "Kitchen",
    text: "Twelve feet of counter with a view of the fence, which is better than it sounds.",
    alt: "A long kitchen counter under a wide window, with open shelves and a round table",
  },
  bed: {
    name: "Bedroom",
    text: "Room for a full queen bed, a wardrobe, and walking round both of them.",
    alt: "A bedroom with a made bed, a rust colored blanket and a window to the garden",
  },
};
/** Delivery morning, as moments in the film. */
export const MORNING = [
  {
    t: 0,
    time: "7:40",
    text: "The truck is outside. Your home is already painted, plumbed and wired.",
  },
  { t: 0.14, time: "8:25", text: "Four straps, one last look, and it leaves the trailer." },
  { t: 0.34, time: "8:50", text: "Over your own roof. This is the part people film." },
  { t: 0.72, time: "9:30", text: "Down onto the foundation, an inch at a time." },
  { t: 0.93, time: "11:00", text: "Bolted down. The deck and the lights are next." },
];
