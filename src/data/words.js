/** Places you can stand in. Two of them share one view and only start by facing another way.
 * @type {Record<"liv"|"kitchen"|"bed"|"deck",{name:string,text:string,view:string,yaw:number,pitch:number}>} */
export const ROOMS = {
  liv: {
    name: "Living room",
    text: "A window as tall as the wall at one end, and a sofa that faces the garden.",
    view: "liv",
    yaw: 235,
    pitch: -8,
  },
  kitchen: {
    name: "Kitchen",
    text: "Twelve feet of counter with a view of the fence, which is better than it sounds.",
    view: "liv",
    yaw: 325,
    pitch: -6,
  },
  bed: {
    name: "Bedroom",
    text: "Room for a full queen bed, a wardrobe, and walking round both of them.",
    view: "bed",
    yaw: 48,
    pitch: -10,
  },
  deck: {
    name: "The deck at dusk",
    text: "Eight in the evening, forty steps from your own back door.",
    view: "deck",
    yaw: 345,
    pitch: -4,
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
