export type SquareType = 'PROPERTY' | 'RAILROAD' | 'UTILITY' | 'TAX' | 'GO' | 'JAIL' | 'FREE_PARKING' | 'GO_TO_JAIL' | 'CHANCE' | 'COMMUNITY_CHEST';

export interface SquareConfig {
    id: number;
    name: string;
    type: SquareType;
    price?: number;
    rent?: number; // Base rent
    group?: string; // Color group or Railroad/Utility group
    color?: string; // Hex code or Tailwind class for UI
    houseCost?: number; // Cost to build one house
    rentSchedule?: number[]; // [0 houses, 1 house, 2 houses, 3 houses, 4 houses, hotel]
}

export interface Property extends SquareConfig {
    ownerId: number | null; // null if unowned, otherwise playerId
    price: number; // Required for properties
    rent: number; // Required for properties
    mortgaged: boolean;
    houses: number; // 0-4 houses, 5 = hotel
    houseCost?: number;     // Optional on Property interface if it inherits, but good to be explicit or rely on SquareConfig
    rentSchedule?: number[];
}

export interface Player {
    id: number;
    name: string;
    money: number;
    position: number; // Square ID (0-39)
    color: string; // Player token color
    inJail: boolean;
    jailTurns: number;
    getOutOfJailFreeCards: number; // Kept for legacy/easy count
    getOutOfJailFreeCardIds: number[]; // Track specific card IDs
    isBankrupt: boolean;
}

export interface DebtState {
    amount: number;
    creditorId: number | null; // null represents Bank
}

export interface AuctionState {
    propertyId: number;
    currentBid: number;
    highestBidderId: number | null;
    participants: number[]; // Player IDs
    active: boolean;
}

export interface TradeOffer {
    money: number;
    propertyIds: number[];
    getOutOfJailFreeCards: number;
}

export interface TradeState {
    initiatorId: number;
    targetId: number;
    initiatorOffer: TradeOffer;
    targetOffer: TradeOffer;
    status: 'PENDING' | 'ACCEPTED_BY_INITIATOR' | 'ACCEPTED_BY_TARGET'; // Simple status tracking
}

export interface GameState {
    players: Player[];
    currentPlayerIndex: number;
    board: SquareConfig[]; // Can be Property or basic SquareConfig
    auctionState: AuctionState;
    tradeState: TradeState | null;
}

export type CardType = 'CHANCE' | 'COMMUNITY_CHEST';

export type CardAction =
    | 'MOVE'        // Move to specific square (GO, Jail, etc.)
    | 'COLLECT'     // Receive money from bank
    | 'PAY'         // Pay money to bank
    | 'PAY_ALL'     // Pay to all players (or Collect from all, handled by amount sign?) - Actually usually "Collect from all" or "Pay to each"
    | 'COLLECT_ALL' // Collect from all players
    | 'JAIL'        // Go directly to Jail
    | 'GET_OUT_OF_JAIL' // Keepable card
    | 'REPAIR'      // Pay per house/hotel
    | 'BACK';       // Move back 3 spaces

export interface Card {
    id: number;
    type: CardType;
    text: string;
    action: CardAction;
    value?: number; // For money (amount) or position (target square Index) or steps (back 3)
    targetId?: number; // Specific square ID to move to
    subAction?: 'NEAREST_UTILITY' | 'NEAREST_RAILROAD'; // For special movement logic
    hotelCost?: number; // For REPAIR action
}
