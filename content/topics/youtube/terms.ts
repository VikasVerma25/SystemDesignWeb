import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "pre-signed-url",
    term: "Pre-signed URL",
    definition:
      "A time-limited link, signed by your server, that lets a client upload or download one specific object directly from object storage without holding storage credentials.",
  },
  {
    id: "transcoding",
    term: "Transcoding",
    definition:
      "Converting a video from one format, resolution or bitrate into others, for example turning one 4K upload into 1080p, 720p and 360p versions that play on different devices and networks.",
  },
  {
    id: "adaptive-bitrate-streaming",
    term: "Adaptive bitrate streaming",
    definition:
      "Serving video as short segments at several quality levels, so the player can switch to a lower or higher quality from one segment to the next as network speed changes.",
    note: "Common protocols are HLS and MPEG-DASH.",
  },
];
