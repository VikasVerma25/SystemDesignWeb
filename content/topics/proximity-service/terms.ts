import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "geospatial-index",
    term: "Geospatial index",
    definition:
      "A data structure that makes 'find things near this point' fast, by organising locations so nearby places can be found without scanning every row.",
  },
  {
    id: "geohash",
    term: "Geohash",
    definition:
      "A short text code for an area of the map, made by repeatedly halving the world by longitude and latitude. Longer codes mean smaller areas, and places that share a prefix are usually close together.",
  },
  {
    id: "quadtree",
    term: "Quadtree",
    definition:
      "A tree that splits a map area into four quarters, and keeps splitting any quarter that holds too many points. Busy cities end up with small cells and empty areas with large ones.",
  },
];
