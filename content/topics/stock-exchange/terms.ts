import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "limit-order",
    term: "Limit order",
    definition:
      "An order to buy or sell at a stated price or better. If it can't be filled straight away, it waits in the order book.",
  },
  {
    id: "market-order",
    term: "Market order",
    definition:
      "An order to buy or sell immediately at the best prices currently available. It never waits in the book, but the final price isn't known in advance.",
  },
  {
    id: "order-book",
    term: "Order book",
    definition:
      "The list of resting buy orders (bids) and sell orders (asks) for one stock, grouped by price level. The best bid and best ask are the highest buy and lowest sell prices.",
  },
  {
    id: "matching-engine",
    term: "Matching engine",
    definition:
      "The component of an exchange that pairs incoming orders with resting orders in the order book to produce trades, following fixed priority rules.",
  },
  {
    id: "sequencer",
    term: "Sequencer",
    definition:
      "A component that stamps every incoming message with a strictly increasing sequence number, so all downstream processing and replay happens in one agreed order.",
  },
];
