import React, { createContext, useContext, useState, type ReactNode } from 'react';
import { type GameState, type Player, type SquareConfig, type Property, type AuctionState, type Card, type CardType, type DebtState, type TradeOffer, type TradeState } from '../types';
import { INITIAL_BOARD } from '../data/boardData';
import { CHANCE_CARDS, COMMUNITY_CHEST_CARDS } from '../data/cards';
import { calculateRent } from '../utils/rentCalculator';
import { socket } from '../socket';
import { useEffect, useRef } from 'react';

interface GameContextType extends GameState {
    dice: [number, number];
    isRolling: boolean;
    doublesCount: number;
    rollDice: () => void;
    movePlayer: (playerId: number, steps: number) => void;
    debugMovePlayer: (playerId: number, targetSquareId: number) => void;
    buyProperty: (playerId: number, propertyId: number) => void;
    payRent: (fromPlayerId: number, toPlayerId: number, amount: number) => void;
    nextTurn: () => void;
    getRentAmount: (squareId: number) => number;
    buildHouse: (playerId: number, propertyId: number) => void;
    housesBuiltThisTurn: number;
    startAuction: (propertyId: number) => void;
    placeBid: (playerId: number, amount: number) => void;
    withdrawFromAuction: (playerId: number) => void;
    propertiesBoughtThisTurn: number[];
    drawnCard: Card | null;
    isCardModalOpen: boolean;
    closeCardModal: () => void;
    rentMultiplier: number;
    useGetOutOfJailFreeCard: (playerId: number) => void;
    sellGetOutOfJailFreeCard: (playerId: number) => void;
    payJailFine: (playerId: number) => void;
    updatePlayerName: (playerId: number, name: string) => void;
    isGameStarted: boolean;
    startGame: (playerCount: number) => void;
    // New Actions
    mortgageProperty: (playerId: number, propertyId: number) => void;
    unmortgageProperty: (playerId: number, propertyId: number) => void;
    sellHouse: (playerId: number, propertyId: number) => void;
    debtState: DebtState | null;
    resolveDebt: () => void;
    declareBankruptcy: () => void;
    // Trade Actions
    tradeState: TradeState | null;
    initiateTrade: (initiatorId: number, targetId: number) => void;
    updateTradeOffer: (playerId: number, offer: TradeOffer) => void;
    cancelTrade: () => void;
    acceptTrade: (playerId: number) => void;

    // Room Actions
    roomId: string | null;
    roomError: string | null;
    joinRoom: (id: string) => void;
    isConnected: boolean;
    serverIp: string | null;
    isGameOver: boolean;
    endGame: () => void;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export const useGame = () => {
    const context = useContext(GameContext);
    if (!context) {
        throw new Error('useGame must be used within a GameProvider');
    }
    return context;
};

interface GameProviderProps {
    children: ReactNode;
    isHost?: boolean;
}

export const GameProvider: React.FC<GameProviderProps> = ({ children, isHost = false }) => {
    const [players, setPlayers] = useState<Player[]>([]);
    const [isGameStarted, setIsGameStarted] = useState(false);

    const [board, setBoard] = useState<(SquareConfig | Property)[]>(INITIAL_BOARD);
    const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
    const [dice, setDice] = useState<[number, number]>([0, 0]);
    const [isRolling, setIsRolling] = useState(false);
    const [doublesCount, setDoublesCount] = useState(0);
    const [housesBuiltThisTurn, setHousesBuiltThisTurn] = useState(0);
    const [auctionState, setAuctionState] = useState<AuctionState>({
        propertyId: -1,
        currentBid: 0,
        highestBidderId: null,
        participants: [],
        active: false,
    });

    const [propertiesBoughtThisTurn, setPropertiesBoughtThisTurn] = useState<number[]>([]);
    const [drawnCard, setDrawnCard] = useState<Card | null>(null);
    const [isCardModalOpen, setIsCardModalOpen] = useState(false);
    const [rentMultiplier, setRentMultiplier] = useState(1);
    const [debtState, setDebtState] = useState<DebtState | null>(null);
    const [tradeState, setTradeState] = useState<TradeState | null>(null);
    const [roomId, setRoomId] = useState<string | null>(null);
    const [roomError, setRoomError] = useState<string | null>(null);
    const [isConnected, setIsConnected] = useState(socket.connected);
    const [serverIp, setServerIp] = useState<string | null>(null);
    const [isGameOver, setIsGameOver] = useState(false);

    // Session persistence key for host
    const SESSION_KEY = 'monopoly_host_room_id';
    // For host reconnect: track if we have loaded state from server
    // If savedRoomId exists, we expect a stateUpdated before we start syncing
    const isRestoringRef = React.useRef<boolean>(isHost && !!sessionStorage.getItem('monopoly_host_room_id'));

    const isClient = !isHost;

    const emitAction = (type: string, payload?: any) => {
        if (isClient && roomId) socket.emit('playerAction', { roomId, actionData: { type, payload } });
    };

    // --- SOCKET LOGIC ---
    useEffect(() => {
        const onConnect = () => setIsConnected(true);
        const onDisconnect = () => setIsConnected(false);
        const onServerIp = (ip: string) => setServerIp(ip);
        const onGameEnded = () => {
            setIsGameOver(true);
            if (isHost) sessionStorage.removeItem(SESSION_KEY);
        };

        socket.on('connect', onConnect);
        socket.on('disconnect', onDisconnect);
        socket.on('serverIp', onServerIp);
        socket.on('gameEnded', onGameEnded);

        return () => {
            socket.off('connect', onConnect);
            socket.off('disconnect', onDisconnect);
            socket.off('serverIp', onServerIp);
            socket.off('gameEnded', onGameEnded);
        };
    }, [isHost]);

    useEffect(() => {
        if (isHost && isConnected) {
            // Restore from sessionStorage if a game was already in progress
            const savedRoomId = sessionStorage.getItem(SESSION_KEY);
            const newRoomId = savedRoomId || roomId || Math.random().toString(36).substring(2, 6).toUpperCase();
            if (!roomId) {
                setRoomId(newRoomId);
                sessionStorage.setItem(SESSION_KEY, newRoomId);
            }
            socket.emit('joinRoom', { roomId: newRoomId, isHost: true });
        }
    }, [isHost, isConnected]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (isHost && roomId) {
            // Don't sync until we've had a chance to restore state from server
            // This prevents overwriting saved state with fresh empty state on reload
            if (isRestoringRef.current) return;
            const state = { players, isGameStarted, board, currentPlayerIndex, dice, isRolling, doublesCount, housesBuiltThisTurn, auctionState, propertiesBoughtThisTurn, drawnCard, isCardModalOpen, rentMultiplier, debtState, tradeState };
            console.log(`[Host] Emitting syncState to room ${roomId}, isGameStarted:`, isGameStarted);
            socket.emit('syncState', { roomId, state });
        }
    }, [players, isGameStarted, board, currentPlayerIndex, dice, isRolling, doublesCount, housesBuiltThisTurn, auctionState, propertiesBoughtThisTurn, drawnCard, isCardModalOpen, rentMultiplier, debtState, tradeState, isHost, roomId]);

    const joinRoom = (id: string) => {
        const upperId = id.toUpperCase();
        console.log(`[Player] Attempting to join room: ${upperId}`);
        setRoomId(upperId);
        setRoomError(null);
        if (isConnected) {
            socket.emit('joinRoom', { roomId: upperId, isHost: false });
        } else {
            setRoomError("サーバーに接続できませんでした。ネットワークを確認してください。");
        }

        // Assume failure if state is not updated within a short time
        setTimeout(() => {
            if (!isGameStarted) {
                // If game hasn't started after a bit, might be invalid or host disconnected
            }
        }, 3000);
    };

    const endGame = () => {
        if (isHost && roomId) {
            socket.emit('endGame', { roomId });
            setIsGameOver(true);
            sessionStorage.removeItem(SESSION_KEY);
        }
    };

    useEffect(() => {
        // Both host (on reconnect) and player always listen for stateUpdated
        const handleStateUpdate = (state: any) => {
            if (!state) return;
            if (isHost) console.log('[Host] Received stateUpdated from server (reconnect restore)');
            else console.log('[Player] Received stateUpdated payload:', state);
            setPlayers(state.players);
            setIsGameStarted(state.isGameStarted);
            setBoard(state.board);
            setCurrentPlayerIndex(state.currentPlayerIndex);
            setDice(state.dice);
            setIsRolling(state.isRolling);
            setDoublesCount(state.doublesCount);
            setHousesBuiltThisTurn(state.housesBuiltThisTurn);
            setAuctionState(state.auctionState);
            setPropertiesBoughtThisTurn(state.propertiesBoughtThisTurn);
            setDrawnCard(state.drawnCard);
            setIsCardModalOpen(state.isCardModalOpen);
            setRentMultiplier(state.rentMultiplier);
            setDebtState(state.debtState);
            setTradeState(state.tradeState);
            // Once restored, allow the host to sync again
            if (isHost && isRestoringRef.current) {
                isRestoringRef.current = false;
            }
        };
        socket.on('stateUpdated', handleStateUpdate);
        return () => {
            socket.off('stateUpdated', handleStateUpdate);
        };
    }, [isHost]);
    // --- END SOCKET LOGIC ---

    const debugMovePlayer = (playerId: number, targetSquareId: number) => {
        setPlayers(prev => prev.map(p =>
            p.id === playerId ? { ...p, position: targetSquareId } : p
        ));

        const square = board[targetSquareId];
        if (square.type === 'CHANCE') {
            setTimeout(() => drawCard('CHANCE'), 500);
        } else if (square.type === 'COMMUNITY_CHEST') {
            setTimeout(() => drawCard('COMMUNITY_CHEST'), 500);
        } else if (square.type === 'GO_TO_JAIL') {
            // Go To Jail
            setTimeout(() => {
                setPlayers(prev => prev.map(p =>
                    p.id === playerId ? { ...p, inJail: true, jailTurns: 0, position: 10 } : p
                ));
            }, 500);
        }
    }


    const startGame = (playerCount: number) => {
        const colors = ["red", "blue", "green", "yellow"];
        const newPlayers: Player[] = Array.from({ length: playerCount }, (_, i) => ({
            id: i + 1,
            name: `プレイヤー${i + 1}`,
            money: 1500,
            position: 0,
            color: colors[i % colors.length],
            inJail: false,
            jailTurns: 0,
            getOutOfJailFreeCards: 0,

            getOutOfJailFreeCardIds: [],
            isBankrupt: false
        }));
        setPlayers(newPlayers);
        setIsGameStarted(true);
        // Reset trade state
        setTradeState(null);
    };

    const rollDice = () => {
        setRentMultiplier(1);
        setIsRolling(true);
        setTimeout(() => {
            const die1 = Math.floor(Math.random() * 6) + 1;
            const die2 = Math.floor(Math.random() * 6) + 1;
            setDice([die1, die2]);
            const isDouble = die1 === die2;
            const currentPlayer = players[currentPlayerIndex];

            if (currentPlayer.isBankrupt) {
                // Should be skipped by nextTurn logic, but safety check
                setIsRolling(false);
                nextTurn();
                return;
            }

            if (currentPlayer.inJail) {
                if (isDouble) {
                    // Success: Get out and move
                    setPlayers(prev => prev.map(p =>
                        p.id === currentPlayer.id ? { ...p, inJail: false, jailTurns: 0 } : p
                    ));
                    movePlayer(currentPlayer.id, die1 + die2);
                } else {
                    // Failure: Stay in jail
                    setPlayers(prev => prev.map(p =>
                        p.id === currentPlayer.id ? { ...p, jailTurns: p.jailTurns + 1 } : p
                    ));
                    // Do NOT move
                }
                // Doubles in jail does not grant an extra turn usually, so ensure doublesCount is 0 or handled 
                setDoublesCount(0);
            } else {
                if (isDouble) {
                    setDoublesCount(prev => prev + 1);
                    if (doublesCount + 1 >= 3) {
                        // 3 consecutive doubles -> Jail
                        setPlayers(prev => prev.map(p =>
                            p.id === currentPlayer.id ? { ...p, inJail: true, jailTurns: 0, position: 10 } : p
                        ));
                        setDoublesCount(0);
                        setIsRolling(false);
                        return;
                    }
                } else {
                    setDoublesCount(0);
                }
                // Move player automatically after rolling
                movePlayer(players[currentPlayerIndex].id, die1 + die2);
            }

            setIsRolling(false);

        }, 500); // Animation delay
    };

    const movePlayer = (playerId: number, steps: number) => {
        setPlayers(prev => prev.map(p => {
            if (p.id !== playerId) return p;

            let newPosition = p.position + steps;
            let money = p.money;

            // Pass GO logic
            if (newPosition >= 40) {
                newPosition -= 40;
                money += 200; // Salary
            }

            return { ...p, position: newPosition, money };
        }));

        // Check for Card Spaces (Chance/Community Chest)
        // Need to check the *final* position. 
        // Note: state update is async. But we calculated `newPosition` locally.
        const finalPosition = (players.find(p => p.id === playerId)?.position || 0) + steps;
        const normalizedPos = finalPosition >= 40 ? finalPosition - 40 : finalPosition;

        const landSquare = board[normalizedPos];
        if (landSquare.type === 'CHANCE') {
            // Delay slightly to show movement?
            setTimeout(() => drawCard('CHANCE'), 500);
        } else if (landSquare.type === 'COMMUNITY_CHEST') {
            setTimeout(() => drawCard('COMMUNITY_CHEST'), 500);
        } else if (landSquare.type === 'GO_TO_JAIL') {
            // Go To Jail
            setTimeout(() => {
                setPlayers(prev => prev.map(p =>
                    p.id === playerId ? { ...p, inJail: true, jailTurns: 0, position: 10 } : p
                ));
            }, 500);
        }
    };

    const buyProperty = (playerId: number, propertyId: number) => {
        const player = players.find(p => p.id === playerId);
        const square = board[propertyId] as Property;

        if (!player || !square || square.type !== 'PROPERTY' && square.type !== 'RAILROAD' && square.type !== 'UTILITY') return;
        if (square.ownerId !== null) {
            console.warn("Property already owned");
            return;
        }
        if (player.money < square.price) {
            console.warn("Insufficient funds");
            return;
        }

        // Deduct money
        setPlayers(prev => prev.map(p =>
            p.id === playerId ? { ...p, money: p.money - square.price } : p
        ));

        // Update ownership
        setBoard(prev => prev.map(s =>
            s.id === propertyId ? { ...s, ownerId: playerId } : s
        ));

        // Track purchase to prevent immediate rent
        setPropertiesBoughtThisTurn(prev => [...prev, propertyId]);
    };

    const payRent = (fromPlayerId: number, toPlayerId: number, amount: number) => {
        handlePayment(fromPlayerId, amount, toPlayerId);
    };

    const buildHouse = (playerId: number, propertyId: number) => {
        const player = players.find(p => p.id === playerId);
        const property = board[propertyId] as Property;

        if (!player || !property || property.type !== 'PROPERTY') return;

        // 1. Check Monopoly
        const groupProperties = board.filter(s =>
            s.group === property.group && s.type === 'PROPERTY'
        ) as Property[];

        const isMonopoly = groupProperties.every(p => p.ownerId === playerId);
        if (!isMonopoly) {
            console.warn("Must limit properties in group to build");
            return;
        }

        // 2. Check Even Build Rule (Rule VI-1)
        const minHousesInGroup = Math.min(...groupProperties.map(p => p.houses));
        if (property.houses > minHousesInGroup) {
            console.warn("Must build evenly");
            return;
        }

        // 3. Check Max Houses
        if (property.houses >= 5) {
            console.warn("Max houses reached");
            return;
        }

        // 4. Check Funds
        const cost = property.houseCost || 0;
        if (player.money < cost) {
            console.warn("Insufficient funds");
            return;
        }

        // 5. Check Turn Limit
        if (housesBuiltThisTurn >= 1) {
            console.warn("Can only build 1 house per turn");
            return;
        }

        // Execute Build
        setPlayers(prev => prev.map(p =>
            p.id === playerId ? { ...p, money: p.money - cost } : p
        ));

        setBoard(prev => prev.map(s =>
            s.id === propertyId ? { ...s, houses: (s as Property).houses + 1 } : s
        ));

        setHousesBuiltThisTurn(prev => prev + 1);
    };

    const sellHouse = (playerId: number, propertyId: number) => {
        const player = players.find(p => p.id === playerId);
        const property = board[propertyId] as Property;

        if (!player || !property || property.type !== 'PROPERTY') return;
        if (property.houses <= 0) return;

        // Even Build Logic (Selling) - must sell evenly
        // Find other properties in group
        const groupProperties = board.filter(s =>
            s.group === property.group && s.type === 'PROPERTY'
        ) as Property[];

        const maxHousesInGroup = Math.max(...groupProperties.map(p => p.houses));
        if (property.houses < maxHousesInGroup) {
            console.warn("Must sell evenly");
            // e.g. if you have 4, 4, 3. You must sell from the 4s first. 
            // If you try to sell from the 3, it's blocked.
            return;
        }

        const sellPrice = (property.houseCost || 0) / 2;

        setPlayers(prev => prev.map(p =>
            p.id === playerId ? { ...p, money: p.money + sellPrice } : p
        ));

        setBoard(prev => prev.map(s =>
            s.id === propertyId ? { ...s, houses: (s as Property).houses - 1 } : s
        ));
    };

    const mortgageProperty = (playerId: number, propertyId: number) => {
        const player = players.find(p => p.id === playerId);
        const property = board[propertyId] as Property;

        if (!player || !property || !('ownerId' in property)) return;
        if (property.ownerId !== playerId) return;
        if (property.mortgaged) return;

        // Check for houses in the group (Rule: Must allow selling all houses first)
        if (property.type === 'PROPERTY') {
            const groupProperties = board.filter(s =>
                s.group === property.group && s.type === 'PROPERTY'
            ) as Property[];

            const hasHouses = groupProperties.some(p => p.houses > 0);
            if (hasHouses) {
                console.warn("Must sell all houses in group first");
                return;
            }
        }

        const mortgageValue = Math.floor(property.price / 2);

        setPlayers(prev => prev.map(p =>
            p.id === playerId ? { ...p, money: p.money + mortgageValue } : p
        ));

        setBoard(prev => prev.map(s =>
            s.id === propertyId ? { ...s, mortgaged: true } : s
        ));
    };

    const unmortgageProperty = (playerId: number, propertyId: number) => {
        const player = players.find(p => p.id === playerId);
        const property = board[propertyId] as Property;

        if (!player || !property || !('ownerId' in property)) return;
        if (property.ownerId !== playerId) return;
        if (!property.mortgaged) return;

        const liftCost = Math.ceil(property.price / 2 * 1.1); // +10% interest

        if (player.money < liftCost) {
            console.warn("Insufficient funds");
            return;
        }

        setPlayers(prev => prev.map(p =>
            p.id === playerId ? { ...p, money: p.money - liftCost } : p
        ));

        setBoard(prev => prev.map(s =>
            s.id === propertyId ? { ...s, mortgaged: false } : s
        ));
    };

    const handlePayment = (playerId: number, amount: number, creditorId: number | null) => {
        const player = players.find(p => p.id === playerId);
        if (!player) return;

        if (player.money >= amount) {
            // Can pay directly
            setPlayers(prev => prev.map(p => {
                if (p.id === playerId) return { ...p, money: p.money - amount };
                if (creditorId !== null && p.id === creditorId) return { ...p, money: p.money + amount };
                return p;
            }));
        } else {
            // Enter Debt Stae
            setDebtState({
                amount: amount,
                creditorId: creditorId
            });
        }
    };

    const resolveDebt = () => {
        if (!debtState) return;
        const player = players[currentPlayerIndex];

        if (player.money >= debtState.amount) {
            // Pay and clear debt
            setPlayers(prev => prev.map(p => {
                if (p.id === player.id) return { ...p, money: p.money - debtState.amount };
                if (debtState.creditorId !== null && p.id === debtState.creditorId) return { ...p, money: p.money + debtState.amount };
                return p;
            }));
            setDebtState(null);
        } else {
            console.warn("Still insufficient funds");
        }
    };

    const declareBankruptcy = () => {
        if (!debtState) return;
        const player = players[currentPlayerIndex];
        const creditorId = debtState.creditorId;

        // 1. Transfer assets
        if (creditorId !== null) {
            // Transfer properties to creditor
            setBoard(prev => prev.map(s => {
                if ((s as Property).ownerId === player.id) {
                    return { ...s, ownerId: creditorId };
                }
                return s;
            }));
            // Provide remaining money to creditor
            setPlayers(prev => prev.map(p => {
                if (p.id === creditorId) return { ...p, money: p.money + player.money };
                return p;
            }));
        } else {
            // Bankrupt to Bank
            // Reset properties (Available for purchase - or auction immediately? Rules say Auction usually, but for simplicity reset to unowned)
            // Rules: Bank auctions all properties. For simplicity here: Reset to unowned.
            setBoard(prev => prev.map(s => {
                if ((s as Property).ownerId === player.id) {
                    return { ...s, ownerId: null, houses: 0, mortgaged: false };
                }
                return s;
            }));
        }

        // 2. Remove Player
        setPlayers(prev => prev.map(p =>
            p.id === player.id ? { ...p, isBankrupt: true, money: 0, position: -1 } : p
        ));

        // 3. Clear Debt
        setDebtState(null);

        // 4. Check Game Over or Next Turn
        const activePlayers = players.filter(p => !p.isBankrupt && p.id !== player.id);
        if (activePlayers.length === 1) {
            alert(`Game Over! Winner is ${activePlayers[0].name}`);
            setIsGameStarted(false); // End game
        } else {
            // Next turn will skip this player automatically if implemented correctly
            nextTurn();
        }
    };

    const startAuction = (propertyId: number) => {
        const currentPlayerId = players[currentPlayerIndex].id;
        setAuctionState({
            propertyId,
            currentBid: 10,
            highestBidderId: null,
            participants: players
                .filter(p => p.id !== currentPlayerId) // Exclude the player who declined
                .map(p => p.id),
            active: true
        });
    };

    const placeBid = (playerId: number, amount: number) => {
        const player = players.find(p => p.id === playerId);
        if (!player) return;

        // Validation
        if (amount <= auctionState.currentBid) {
            console.warn("Bid must be higher than current bid");
            return;
        }
        if (player.money < amount) {
            console.warn("Insufficient funds to bid");
            return;
        }

        // Check if this player is the only participant (Instant Win)
        if (auctionState.participants.length === 1 && auctionState.participants.includes(playerId)) {
            // Execute purchase
            buyAuctionedProperty(playerId, auctionState.propertyId, amount);
            // Reset Auction
            setAuctionState(prev => ({
                ...prev,
                active: false,
                participants: [],
                highestBidderId: null,
                currentBid: 0
            }));
            return;
        }

        setAuctionState(prev => ({
            ...prev,
            currentBid: amount,
            highestBidderId: playerId
        }));
    };

    const withdrawFromAuction = (playerId: number) => {
        if (!auctionState.active) return;

        // Cannot withdraw if you are the highest bidder (unless we want to allow it and cancel bid? standard rules usually lock you in until outbid, but withdrawing from *further* bidding is what "fold" means. 
        // Actually, in Monopoly auction, you just choose not to bid. But to end the auction, people need to drop out.
        // If highest bidder wants to withdraw? Usually you can't withdraw your active high bid. You just stop bidding *more*.
        // So checking if highestBidderId === playerId might be needed if we treat "withdraw" as "I'm out completely".

        if (auctionState.highestBidderId === playerId) {
            console.warn("Highest bidder cannot withdraw");
            return;
        }

        const updatedParticipants = auctionState.participants.filter(id => id !== playerId);

        // Check for winner (if only 1 left and that 1 is the highest bidder? Or just 1 left?)
        // If only 1 left, they pay the current bid and get the property.
        // What if no one bids and everyone withdraws? 
        // Techinically property remains unowned. But if someone bid, they win.
        // If no one bids and everyone withdraws except one person... that person gets it for... $10? Or $0?
        // Let's assume someone MUST bid to win. If everyone but one withdraws and no bids... 
        // Actually, if you decline to buy at full price, auction starts.
        // If no one wants it even at $10? It stays unowned. (Very rare).

        if (updatedParticipants.length === 1 && auctionState.highestBidderId !== null) {
            // Winner found!
            const winnerId = updatedParticipants[0];
            // Double check winner is the highest bidder (should be).
            if (winnerId === auctionState.highestBidderId) {
                // Execute purchase
                buyAuctionedProperty(winnerId, auctionState.propertyId, auctionState.currentBid);
                // Reset Auction
                setAuctionState(prev => ({ ...prev, active: false, participants: [] }));
                return;
            }
        } else if (updatedParticipants.length === 0) {
            // Everyone withdrew (including potential high bidder? shouldn't happen with check above)
            // Or no one bid and everyone withdrew.
            setAuctionState(prev => ({ ...prev, active: false, participants: [] }));
            console.log("Auction ended with no sale.");
            return;
        }

        setAuctionState(prev => ({
            ...prev,
            participants: updatedParticipants
        }));
    };

    const buyAuctionedProperty = (playerId: number, propertyId: number, price: number) => {
        const player = players.find(p => p.id === playerId);
        if (!player) return;

        setPlayers(prev => prev.map(p =>
            p.id === playerId ? { ...p, money: p.money - price } : p
        ));

        setBoard(prev => prev.map(s =>
            s.id === propertyId ? { ...s, ownerId: playerId } : s
        ));

        // Track purchase to prevent immediate rent
        setPropertiesBoughtThisTurn(prev => [...prev, propertyId]);

        console.log(`Player ${playerId} won auction for property ${propertyId} at $${price}`);
    };

    // Trade Logic
    const initiateTrade = (initiatorId: number, targetId: number) => {
        setTradeState({
            initiatorId,
            targetId,
            initiatorOffer: { money: 0, propertyIds: [], getOutOfJailFreeCards: 0 },
            targetOffer: { money: 0, propertyIds: [], getOutOfJailFreeCards: 0 },
            status: 'PENDING'
        });
    };

    const updateTradeOffer = (playerId: number, offer: TradeOffer) => {
        if (!tradeState) return;
        setTradeState(prev => {
            if (!prev) return null;
            if (playerId === prev.initiatorId) {
                return { ...prev, initiatorOffer: offer, status: 'PENDING' }; // Reset status on change
            } else if (playerId === prev.targetId) {
                return { ...prev, targetOffer: offer, status: 'PENDING' };
            }
            return prev;
        });
    };

    const cancelTrade = () => {
        setTradeState(null);
    };

    const acceptTrade = (playerId: number) => {
        if (!tradeState) return;

        const initiator = players.find(p => p.id === tradeState.initiatorId);
        const target = players.find(p => p.id === tradeState.targetId);

        if (initiator && initiator.money < tradeState.initiatorOffer.money) {
            alert(`${initiator.name}の所持金が不足しているため、取引できません。`);
            return;
        }

        if (target && target.money < tradeState.targetOffer.money) {
            alert(`${target.name}の所持金が不足しているため、取引できません。`);
            return;
        }

        const isMoneyOnlyTrade =
            tradeState.initiatorOffer.propertyIds.length === 0 &&
            tradeState.initiatorOffer.getOutOfJailFreeCards === 0 &&
            tradeState.targetOffer.propertyIds.length === 0 &&
            tradeState.targetOffer.getOutOfJailFreeCards === 0;

        if (isMoneyOnlyTrade) {
            alert("お金のみの取引はできません。物件またはカードを含めてください。");
            return;
        }

        // Logic: specific player accepts.
        // If status was PENDING, set to ACCEPTED_BY_X
        // If status was ACCEPTED_BY_Y (other player), then EXECUTE.

        // This simple status logic might be tricky. Let's trace it.
        // If initiator accepts:
        //   If status is PENDING -> ACCEPTED_BY_INITIATOR
        //   If status is ACCEPTED_BY_TARGET -> EXECUTE
        // If target accepts:
        //   If status is PENDING -> ACCEPTED_BY_TARGET
        //   If status is ACCEPTED_BY_INITIATOR -> EXECUTE

        let newStatus = tradeState.status;
        let execute = false;

        if (playerId === tradeState.initiatorId) {
            if (tradeState.status === 'ACCEPTED_BY_TARGET') execute = true;
            else newStatus = 'ACCEPTED_BY_INITIATOR';
        } else if (playerId === tradeState.targetId) {
            if (tradeState.status === 'ACCEPTED_BY_INITIATOR') execute = true;
            else newStatus = 'ACCEPTED_BY_TARGET';
        }

        if (execute) {
            executeTrade(tradeState);
            setTradeState(null); // Close trade
        } else {
            setTradeState({ ...tradeState, status: newStatus as any });
        }
    };

    const executeTrade = (trade: TradeState) => {
        const initiator = players.find(p => p.id === trade.initiatorId);
        const target = players.find(p => p.id === trade.targetId);
        if (!initiator || !target) return;

        // Verify assets again? (Ideally yes, but UI prevents invalid offers usually. We assume valid here for MVP)

        // 1. Money
        // If target pays 100, initiator pays 0 -> Initiator gets 100 type logic?
        // Wait, "Offer" usually means "What I give".
        // Initiator gives initiatorOffer.money.
        // Target gives targetOffer.money.

        // Initiator Balance: - initiatorOffer.money + targetOffer.money
        // Target Balance: - targetOffer.money + initiatorOffer.money

        const initiatorNetMoney = trade.targetOffer.money - trade.initiatorOffer.money;
        const targetNetMoney = trade.initiatorOffer.money - trade.targetOffer.money;

        // 2. Properties
        // Initiator gives properties -> Target
        // Target gives properties -> Initiator

        setBoard(prev => prev.map(s => {
            if (trade.initiatorOffer.propertyIds.includes(s.id)) {
                return { ...s, ownerId: target.id } as Property;
            }
            if (trade.targetOffer.propertyIds.includes(s.id)) {
                return { ...s, ownerId: initiator.id } as Property;
            }
            return s;
        }));

        // 3. Cards (Get Out of Jail)
        // Initiator gives cards
        // Target gives cards

        // Need to transfer specific IDs.
        // We just take the last N cards from their list.
        const initiatorCardsToGive = initiator.getOutOfJailFreeCardIds.slice(-trade.initiatorOffer.getOutOfJailFreeCards);
        const targetCardsToGive = target.getOutOfJailFreeCardIds.slice(-trade.targetOffer.getOutOfJailFreeCards);

        // Update players
        setPlayers(prev => prev.map(p => {
            if (p.id === initiator.id) {
                const newCardIds = p.getOutOfJailFreeCardIds
                    .slice(0, p.getOutOfJailFreeCardIds.length - trade.initiatorOffer.getOutOfJailFreeCards)
                    .concat(targetCardsToGive);

                return {
                    ...p,
                    money: p.money + initiatorNetMoney,
                    getOutOfJailFreeCards: newCardIds.length,
                    getOutOfJailFreeCardIds: newCardIds
                };
            }
            if (p.id === target.id) {
                const newCardIds = p.getOutOfJailFreeCardIds
                    .slice(0, p.getOutOfJailFreeCardIds.length - trade.targetOffer.getOutOfJailFreeCards)
                    .concat(initiatorCardsToGive);

                return {
                    ...p,
                    money: p.money + targetNetMoney,
                    getOutOfJailFreeCards: newCardIds.length,
                    getOutOfJailFreeCardIds: newCardIds
                };
            }
            return p;
        }));
    };

    const drawCard = (type: CardType) => {
        const fullDeck = type === 'CHANCE' ? CHANCE_CARDS : COMMUNITY_CHEST_CARDS;

        // Filter out cards held by players (GET_OUT_OF_JAIL)
        // IDs of cards held by all players
        const heldCardIds = players.flatMap(p => p.getOutOfJailFreeCardIds);

        // Available cards
        const deck = fullDeck.filter(card => !heldCardIds.includes(card.id));

        if (deck.length === 0) {
            console.warn("No cards available in deck!");
            // Should not happen as only 1 is held usually, but good to handle.
            // If strictly shuffled, need shuffle logic. For now random pick from available.
            return;
        }

        const randomIndex = Math.floor(Math.random() * deck.length);
        const card = deck[randomIndex];
        setDrawnCard(card);
        setIsCardModalOpen(true);
    };

    const closeCardModal = () => {
        if (drawnCard) {
            applyCardEffect(drawnCard);
        }
        setIsCardModalOpen(false);
        setDrawnCard(null);
    };

    const applyCardEffect = (card: Card) => {
        const player = players[currentPlayerIndex]; // Card effects always apply to current player usually

        switch (card.action) {
            case 'MOVE':
                if (card.targetId !== undefined || card.subAction) {
                    let target = card.targetId;

                    // Helper to find nearest square of type
                    const findNearest = (currentPos: number, type: string): number => {
                        // Search forward from current + 1
                        for (let i = 1; i < 40; i++) {
                            const checkPos = (currentPos + i) % 40;
                            const sq = board[checkPos];
                            // Check for types. For RailRoad, type is RAILROAD. For Utility, UTILITY.
                            if (sq.type === type) return checkPos;
                        }
                        return 0; // Fallback
                    };

                    if (card.subAction === 'NEAREST_UTILITY') {
                        target = findNearest(player.position, 'UTILITY');
                        setRentMultiplier(10); // Special rule: 10x dice
                    } else if (card.subAction === 'NEAREST_RAILROAD') {
                        target = findNearest(player.position, 'RAILROAD');
                        setRentMultiplier(2); // Special rule: 2x normal rent
                    } else if (target === undefined) {
                        // Should not happen based on data, but fallback
                        target = 0;
                    }

                    // Calculate steps
                    let steps = target - player.position;
                    if (steps < 0) steps += 40;

                    // Move
                    movePlayer(player.id, steps);
                }
                break;
            case 'BACK':
                if (card.value) {
                    let newPos = player.position - card.value;
                    if (newPos < 0) newPos += 40;

                    // Direct set to avoid "Pass Go" logic if moving back? 
                    // Usually "Go Back 3" does not trigger Go money.
                    // But we might want to check what we landed on.
                    // The current simple movePlayer detects pass go by `steps`.
                    // If we pass -3, checks might fail or be weird.
                    // Update position directly.

                    setPlayers(prev => prev.map(p =>
                        p.id === player.id ? { ...p, position: newPos } : p
                    ));

                    // Check landing (recursive card draw?)
                    // If landed on Community Chest (from Chance), draw?
                    // Safe to delay check?
                    // For now, simple position update.
                }
                break;
            case 'COLLECT':
                if (card.value) {
                    setPlayers(prev => prev.map(p =>
                        p.id === player.id ? { ...p, money: p.money + (card.value || 0) } : p
                    ));
                }
                break;
            case 'PAY':
                if (card.value) {
                    handlePayment(player.id, card.value, null);
                }
                break;
            case 'PAY_ALL':
                if (card.value) {
                    const amount = card.value;
                    const count = players.filter(p => !p.isBankrupt).length - 1;
                    // This is complex: Paying multiple people.
                    // If insufficient for all? 
                    // Simplified: Pay bank total amount, let bank distribute? 
                    // Or iterate. If failed, debt state?
                    // "Pay Each Player $50". Total = 50 * (N-1).
                    // Treat as single payment to bank for simplicity or handle loop?
                    // Let's treat as single payment of total amount, then distribute if successful.
                    // If debt, complex.
                    // For MVP/Phase 2: simple Check.
                    const totalRequired = amount * count;
                    if (player.money >= totalRequired) {
                        setPlayers(prev => prev.map(p => {
                            if (p.id === player.id) return { ...p, money: p.money - totalRequired };
                            if (p.id !== player.id && !p.isBankrupt) return { ...p, money: p.money + amount };
                            return p;
                        }));
                    } else {
                        // Debt to "ALL"? 
                        // Treat debt to Bank for total amount?
                        setDebtState({ amount: totalRequired, creditorId: null });
                        // Logic hole: Creditor is null means Bank. but money should go to players.
                        // But if bankrupt, bank pays players? No.
                        // Let's assume debt to Bank for simplicity here for now.
                    }
                }
                break;
            case 'COLLECT_ALL':
                if (card.value) {
                    const amount = card.value;
                    const count = players.length - 1;
                    setPlayers(prev => prev.map(p => {
                        if (p.id === player.id) return { ...p, money: p.money + (amount * count) };
                        return { ...p, money: p.money - amount };
                    }));
                }
                break;
            case 'JAIL':
                setPlayers(prev => prev.map(p =>
                    p.id === player.id ? { ...p, position: 10, inJail: true, jailTurns: 0 } : p
                ));
                break;
            case 'GET_OUT_OF_JAIL':
                setPlayers(prev => prev.map(p =>
                    p.id === player.id ? {
                        ...p,
                        getOutOfJailFreeCards: p.getOutOfJailFreeCards + 1,
                        getOutOfJailFreeCardIds: [...p.getOutOfJailFreeCardIds, card.id]
                    } : p
                ));
                break;
            case 'REPAIR':
                // Logic for houses/hotels.
                const houseCost = card.value || 0;
                const hotelCost = card.hotelCost || (houseCost * 4); // Default fallback

                let totalHouses = 0;
                let totalHotels = 0;

                board.forEach(s => {
                    if (s.type === 'PROPERTY' && (s as Property).ownerId === player.id) {
                        const h = (s as Property).houses;
                        if (h === 5) {
                            totalHotels++;
                        } else {
                            totalHouses += h;
                        }
                    }
                });

                const repairCost = (totalHouses * houseCost) + (totalHotels * hotelCost);
                if (repairCost > 0) {
                    handlePayment(player.id, repairCost, null);
                }
                break;
        }
    };


    const useGetOutOfJailFreeCard = (playerId: number) => {
        setPlayers(prev => prev.map(p => {
            if (p.id !== playerId) return p;
            if (p.getOutOfJailFreeCards <= 0) return p;

            // Remove one card ID (LIFO or FIFO doesn't matter for identical cards)
            const remainingIds = [...p.getOutOfJailFreeCardIds];
            remainingIds.pop();

            return {
                ...p,
                inJail: false,
                jailTurns: 0,
                getOutOfJailFreeCards: p.getOutOfJailFreeCards - 1,
                getOutOfJailFreeCardIds: remainingIds
            };
        }));
    };

    const sellGetOutOfJailFreeCard = (playerId: number) => {
        setPlayers(prev => prev.map(p => {
            if (p.id !== playerId) return p;
            if (p.getOutOfJailFreeCards <= 0) return p;

            // Remove one card ID
            const remainingIds = [...p.getOutOfJailFreeCardIds];
            remainingIds.pop();

            return {
                ...p,
                money: p.money + 50,
                getOutOfJailFreeCards: p.getOutOfJailFreeCards - 1,
                getOutOfJailFreeCardIds: remainingIds
            };
        }));
    };

    const payJailFine = (playerId: number) => {
        const player = players.find(p => p.id === playerId);
        if (!player) return;

        if (player.money >= 50) {
            setPlayers(prev => prev.map(p =>
                p.id === playerId ? { ...p, money: p.money - 50, inJail: false, jailTurns: 0 } : p
            ));
        } else {
            setDebtState({ amount: 50, creditorId: null });
        }
    };

    const updatePlayerName = (playerId: number, name: string) => {
        setPlayers(prev => prev.map(p =>
            p.id === playerId ? { ...p, name } : p
        ));
    };

    const nextTurn = () => {
        if (debtState) {
            console.warn("Cannot end turn with debt");
            return;
        }
        setDice([0, 0]); // Reset dice

        // Find next active player
        let nextIndex = (currentPlayerIndex + 1) % players.length;
        // Skip bankrupt players
        let loopCount = 0;
        while (players[nextIndex].isBankrupt && loopCount < players.length) {
            nextIndex = (nextIndex + 1) % players.length;
            loopCount++;
        }

        setCurrentPlayerIndex(nextIndex);
        setHousesBuiltThisTurn(0);
        setPropertiesBoughtThisTurn([]);
        setRentMultiplier(1); // Reset special rent rules
    };

    const actionHandlers = useRef<any>(null);
    actionHandlers.current = {
        rollDice, movePlayer, debugMovePlayer, buyProperty, payRent, nextTurn, buildHouse, startAuction, placeBid, withdrawFromAuction, useGetOutOfJailFreeCard, sellGetOutOfJailFreeCard, payJailFine, updatePlayerName, startGame, mortgageProperty, unmortgageProperty, sellHouse, resolveDebt, declareBankruptcy, initiateTrade, updateTradeOffer, cancelTrade, acceptTrade
    };

    useEffect(() => {
        if (isHost) {
            const handleAction = (data: { type: string, payload: any }) => {
                const fns = actionHandlers.current;
                if (!fns) return;
                switch (data.type) {
                    case 'ROLL_DICE': fns.rollDice(); break;
                    case 'MOVE_PLAYER': fns.movePlayer(data.payload.playerId, data.payload.steps); break;
                    case 'DEBUG_MOVE_PLAYER': fns.debugMovePlayer(data.payload.playerId, data.payload.targetSquareId); break;
                    case 'BUY_PROPERTY': fns.buyProperty(data.payload.playerId, data.payload.propertyId); break;
                    case 'PAY_RENT': fns.payRent(data.payload.from, data.payload.to, data.payload.amount); break;
                    case 'NEXT_TURN': fns.nextTurn(); break;
                    case 'BUILD_HOUSE': fns.buildHouse(data.payload.playerId, data.payload.propertyId); break;
                    case 'START_AUCTION': fns.startAuction(data.payload.propertyId); break;
                    case 'PLACE_BID': fns.placeBid(data.payload.playerId, data.payload.amount); break;
                    case 'WITHDRAW_FROM_AUCTION': fns.withdrawFromAuction(data.payload.playerId); break;
                    case 'USE_GET_OUT_OF_JAIL': fns.useGetOutOfJailFreeCard(data.payload.playerId); break;
                    case 'SELL_GET_OUT_OF_JAIL': fns.sellGetOutOfJailFreeCard(data.payload.playerId); break;
                    case 'PAY_JAIL_FINE': fns.payJailFine(data.payload.playerId); break;
                    case 'UPDATE_PLAYER_NAME': fns.updatePlayerName(data.payload.playerId, data.payload.name); break;
                    case 'START_GAME': fns.startGame(data.payload.playerCount); break;
                    case 'MORTGAGE_PROPERTY': fns.mortgageProperty(data.payload.playerId, data.payload.propertyId); break;
                    case 'UNMORTGAGE_PROPERTY': fns.unmortgageProperty(data.payload.playerId, data.payload.propertyId); break;
                    case 'SELL_HOUSE': fns.sellHouse(data.payload.playerId, data.payload.propertyId); break;
                    case 'RESOLVE_DEBT': fns.resolveDebt(); break;
                    case 'DECLARE_BANKRUPTCY': fns.declareBankruptcy(); break;
                    case 'INITIATE_TRADE': fns.initiateTrade(data.payload.initiatorId, data.payload.targetId); break;
                    case 'UPDATE_TRADE_OFFER': fns.updateTradeOffer(data.payload.playerId, data.payload.offer); break;
                    case 'UPDATE_TRADE_OFF': fns.updateTradeOffer(data.payload.playerId, data.payload.offer); break;
                    case 'CANCEL_TRADE': fns.cancelTrade(); break;
                    case 'ACCEPT_TRADE': fns.acceptTrade(data.payload.playerId); break;
                }
            };
            socket.on('playerAction', handleAction);
            return () => {
                socket.off('playerAction', handleAction);
            };
        }
    }, [isHost]);

    const value = {
        players,
        currentPlayerIndex,
        board,
        dice,
        isRolling,
        doublesCount,
        rollDice: isHost ? rollDice : () => emitAction('ROLL_DICE'),
        movePlayer: isHost ? movePlayer : (playerId: number, steps: number) => emitAction('MOVE_PLAYER', { playerId, steps }),
        debugMovePlayer: isHost ? debugMovePlayer : (playerId: number, targetSquareId: number) => emitAction('DEBUG_MOVE_PLAYER', { playerId, targetSquareId }),
        buyProperty: isHost ? buyProperty : (playerId: number, propertyId: number) => emitAction('BUY_PROPERTY', { playerId, propertyId }),
        payRent: isHost ? payRent : (from: number, to: number, amount: number) => emitAction('PAY_RENT', { from, to, amount }),
        nextTurn: isHost ? nextTurn : () => emitAction('NEXT_TURN'),
        getRentAmount: (squareId: number) => calculateRent(board[squareId] as Property, board as Property[], dice[0] + dice[1], rentMultiplier),
        buildHouse: isHost ? buildHouse : (playerId: number, propertyId: number) => emitAction('BUILD_HOUSE', { playerId, propertyId }),
        housesBuiltThisTurn,
        auctionState,
        startAuction: isHost ? startAuction : (propertyId: number) => emitAction('START_AUCTION', { propertyId }),
        placeBid: isHost ? placeBid : (playerId: number, amount: number) => emitAction('PLACE_BID', { playerId, amount }),
        withdrawFromAuction: isHost ? withdrawFromAuction : (playerId: number) => emitAction('WITHDRAW_FROM_AUCTION', { playerId }),
        propertiesBoughtThisTurn,
        drawnCard,
        isCardModalOpen,
        closeCardModal,
        useGetOutOfJailFreeCard: isHost ? useGetOutOfJailFreeCard : (playerId: number) => emitAction('USE_GET_OUT_OF_JAIL', { playerId }),
        sellGetOutOfJailFreeCard: isHost ? sellGetOutOfJailFreeCard : (playerId: number) => emitAction('SELL_GET_OUT_OF_JAIL', { playerId }),
        payJailFine: isHost ? payJailFine : (playerId: number) => emitAction('PAY_JAIL_FINE', { playerId }),
        updatePlayerName: isHost ? updatePlayerName : (playerId: number, name: string) => emitAction('UPDATE_PLAYER_NAME', { playerId, name }),
        isGameStarted,
        startGame: isHost ? startGame : (playerCount: number) => emitAction('START_GAME', { playerCount }),
        rentMultiplier,
        mortgageProperty: isHost ? mortgageProperty : (playerId: number, propertyId: number) => emitAction('MORTGAGE_PROPERTY', { playerId, propertyId }),
        unmortgageProperty: isHost ? unmortgageProperty : (playerId: number, propertyId: number) => emitAction('UNMORTGAGE_PROPERTY', { playerId, propertyId }),
        sellHouse: isHost ? sellHouse : (playerId: number, propertyId: number) => emitAction('SELL_HOUSE', { playerId, propertyId }),
        debtState,
        resolveDebt: isHost ? resolveDebt : () => emitAction('RESOLVE_DEBT'),
        declareBankruptcy: isHost ? declareBankruptcy : () => emitAction('DECLARE_BANKRUPTCY'),
        tradeState,
        initiateTrade: isHost ? initiateTrade : (initiatorId: number, targetId: number) => emitAction('INITIATE_TRADE', { initiatorId, targetId }),
        updateTradeOffer: isHost ? updateTradeOffer : (playerId: number, offer: TradeOffer) => emitAction('UPDATE_TRADE_OFFER', { playerId, offer }),
        cancelTrade: isHost ? cancelTrade : () => emitAction('CANCEL_TRADE'),
        acceptTrade: isHost ? acceptTrade : (playerId: number) => emitAction('ACCEPT_TRADE', { playerId }),
        roomId,
        roomError,
        joinRoom,
        isConnected,
        serverIp,
        isGameOver,
        endGame
    };

    return (
        <GameContext.Provider value={value}>
            {children}
        </GameContext.Provider >
    );
};
