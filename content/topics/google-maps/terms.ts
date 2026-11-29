import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "map-tile",
    term: "Map tile",
    definition:
      "A small square image (or vector data) covering one patch of the map at one zoom level. The app shows a map by fetching and stitching together the tiles that cover the screen.",
  },
  {
    id: "routing-tile",
    term: "Routing tile",
    definition:
      "A piece of the road network for one area, stored as a small graph of intersections and roads with links to neighbouring tiles, so route-finding only loads the pieces it needs.",
  },
  {
    id: "geocoding",
    term: "Geocoding",
    definition:
      "Turning an address or place name into latitude and longitude. The reverse, turning coordinates into an address, is called reverse geocoding.",
  },
];
