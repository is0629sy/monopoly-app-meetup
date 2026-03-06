import React, { useState, useEffect } from 'react';
import { useGame } from '../context/GameContext';
import { type Property } from '../types';

// Helper Component for Property Management
const PropertyManagementSection: React.FC<{
    currentPlayer: any,
    board: any[],
    buildHouse: (playerId: number, propertyId: number) => void,
    sellHouse: (playerId: number, propertyId: number) => void,
    mortgageProperty: (playerId: number, propertyId: number) => void,
    unmortgageProperty: (playerId: number, propertyId: number) => void,
    housesBuiltThisTurn: number,
    isMyTurn: boolean
}> = ({ currentPlayer, board, buildHouse, sellHouse, mortgageProperty, unmortgageProperty, housesBuiltThisTurn, isMyTurn }) => {

    const ownedProperties = board.filter(s => (s.type === 'PROPERTY' || s.type === 'RAILROAD' || s.type === 'UTILITY') && (s as Property).ownerId === currentPlayer.id) as Property[];

    if (ownedProperties.length === 0) {
        return <div className="text-gray-400 text-sm">物件を所有していません。</div>;
    }

    // Group by Color/Type
    const groups = Array.from(new Set(ownedProperties.map(s => s.group || 'OTHER')));

    return (
        <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
            {groups.map(group => {
                const groupProps = ownedProperties.filter(s => (s.group || 'OTHER') === group);
                const color = groupProps[0]?.color || 'white';

                // Monopoly check (only for Property)
                const isPropertyType = groupProps[0].type === 'PROPERTY';
                const allGroupProps = board.filter(s => s.group === group && s.type === 'PROPERTY');
                const isMonopoly = isPropertyType && allGroupProps.length > 0 && allGroupProps.every((p: any) => p.ownerId === currentPlayer.id);
                const minHouses = isMonopoly ? Math.min(...(allGroupProps as Property[]).map(p => p.houses)) : 0;
                const maxHouses = isMonopoly ? Math.max(...(allGroupProps as Property[]).map(p => p.houses)) : 0;

                return (
                    <div key={group} className="border border-gray-600 rounded p-2 bg-gray-800">
                        <h4 className="font-bold text-sm text-gray-300 mb-1" style={{ color: color }}>{group}</h4>
                        <div className="flex flex-col gap-2">
                            {groupProps.map(prop => {
                                const liftCost = Math.ceil(prop.price / 2 * 1.1);
                                return (
                                    <div key={prop.id} className="flex flex-col gap-1 bg-gray-900/50 p-2 rounded">
                                        <div className="flex justify-between items-center text-sm">
                                            <span className={`truncate flex-1 ${prop.mortgaged ? 'text-gray-500 line-through' : 'text-gray-300'}`}>{prop.name}</span>
                                            {prop.type === 'PROPERTY' && (
                                                <div className="flex gap-0.5">
                                                    {[...Array(prop.houses)].map((_, i) => (
                                                        <div key={i} className={`w-2 h-2 rounded-full ${prop.houses === 5 ? 'bg-red-500' : 'bg-green-500'}`} />
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex gap-1 justify-end">
                                            {/* Build / Sell House */}
                                            {isMonopoly && !prop.mortgaged && (
                                                <>
                                                    <button
                                                        onClick={() => buildHouse(currentPlayer.id, prop.id)}
                                                        disabled={!isMyTurn || prop.houses >= 5 || currentPlayer.money < (prop.houseCost || 0) || prop.houses > minHouses || housesBuiltThisTurn >= 1}
                                                        className={`px-2 py-0.5 rounded text-xs font-bold ${!isMyTurn || prop.houses >= 5 || currentPlayer.money < (prop.houseCost || 0) || prop.houses > minHouses || housesBuiltThisTurn >= 1
                                                            ? 'bg-gray-700 text-gray-500'
                                                            : 'bg-green-700 hover:bg-green-600 text-white'
                                                            }`}
                                                        title="建設"
                                                    >
                                                        +
                                                    </button>
                                                    <button
                                                        onClick={() => sellHouse(currentPlayer.id, prop.id)}
                                                        disabled={!isMyTurn || prop.houses <= 0 || prop.houses < maxHouses}
                                                        className={`px-2 py-0.5 rounded text-xs font-bold ${!isMyTurn || prop.houses <= 0 || prop.houses < maxHouses
                                                            ? 'bg-gray-700 text-gray-500'
                                                            : 'bg-red-700 hover:bg-red-600 text-white'
                                                            }`}
                                                        title="売却"
                                                    >
                                                        -
                                                    </button>
                                                </>
                                            )}

                                            {/* Mortgage / Unmortgage */}
                                            {prop.houses === 0 && (
                                                !prop.mortgaged ? (
                                                    <button
                                                        onClick={() => mortgageProperty(currentPlayer.id, prop.id)}
                                                        disabled={!isMyTurn}
                                                        className={`px-2 py-0.5 rounded text-xs font-bold ${!isMyTurn ? 'bg-gray-700 text-gray-500' : 'bg-orange-700 hover:bg-orange-600 text-white'}`}
                                                    >
                                                        抵当 (+${Math.floor(prop.price / 2)})
                                                    </button>
                                                ) : (
                                                    <button
                                                        onClick={() => unmortgageProperty(currentPlayer.id, prop.id)}
                                                        disabled={!isMyTurn || currentPlayer.money < liftCost}
                                                        className={`px-2 py-0.5 rounded text-xs font-bold ${!isMyTurn || currentPlayer.money < liftCost ? 'bg-gray-700 text-gray-500' : 'bg-blue-700 hover:bg-blue-600 text-white'}`}
                                                    >
                                                        解除 (-${liftCost})
                                                    </button>
                                                )
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export const ActionPanel: React.FC<{ playerId?: number }> = ({ playerId }) => {
    const { players, currentPlayerIndex, board, dice, isRolling, rollDice, buyProperty, debugMovePlayer, nextTurn, payRent, getRentAmount, buildHouse, housesBuiltThisTurn, sellHouse, mortgageProperty, unmortgageProperty, debtState, resolveDebt, declareBankruptcy, auctionState, startAuction, placeBid, withdrawFromAuction, propertiesBoughtThisTurn, useGetOutOfJailFreeCard, sellGetOutOfJailFreeCard, payJailFine, initiateTrade } = useGame();
    const currentPlayer = players[currentPlayerIndex];
    if (!currentPlayer) return null;
    const currentSquare = board[currentPlayer.position];

    // If playerId is provided (Player Screen) and it's not this player's turn,
    // we should only show their own property management, or limited actions.
    const isMyTurn = playerId === undefined || currentPlayer.id === playerId;
    // For auction, we need to know player's own specific state
    const myPlayer = playerId ? players.find(p => p.id === playerId) : currentPlayer;
    if (!myPlayer) return null;

    // Local state to track if player has rolled in this turn
    const hasRolled = dice[0] !== 0 || dice[1] !== 0;

    // Debug State
    const [targetSquare, setTargetSquare] = useState<string>("0");
    const [hasTeleported, setHasTeleported] = useState(false);
    const [rentPaid, setRentPaid] = useState(false);
    const [isTradeTargeting, setIsTradeTargeting] = useState(false);

    // Auction Bid State
    const [bidAmount, setBidAmount] = useState(10);

    // Reset local state on turn change or movement
    useEffect(() => {
        setHasTeleported(false);
        setIsTradeTargeting(false);
    }, [currentPlayerIndex]);

    useEffect(() => {
        setRentPaid(false);
    }, [currentPlayer.position]);

    // Trade Logic
    const handleTradeClick = () => {
        const opponents = players.filter(p => p.id !== currentPlayer.id && !p.isBankrupt);
        if (opponents.length === 0) return;
        if (opponents.length === 1) {
            initiateTrade(currentPlayer.id, opponents[0].id);
        } else {
            setIsTradeTargeting(true);
        }
    };

    // Sync bid amount with current bid + 10
    useEffect(() => {
        if (auctionState.active) {
            setBidAmount(auctionState.currentBid + 10);
        }
    }, [auctionState.currentBid, auctionState.active]);

    const handleDebugMove = () => {
        const target = parseInt(targetSquare);
        if (!isNaN(target) && target >= 0 && target < 40) {
            debugMovePlayer(currentPlayer.id, target);
            setHasTeleported(true);
        }
    };

    const isBuyable = () => {
        if (!currentSquare) return false;
        const type = currentSquare.type;
        return (type === 'PROPERTY' || type === 'RAILROAD' || type === 'UTILITY');
    };

    const canBuy = () => {
        if (!isBuyable()) return false;
        const prop = currentSquare as Property;
        return prop.ownerId === null && currentPlayer.money >= prop.price;
    };

    const isRentDue = () => {
        if (!isBuyable()) return false;
        const prop = currentSquare as Property;
        // Check if property was bought this turn (no rent due immediately)
        if (propertiesBoughtThisTurn.includes(prop.id)) return false;
        return prop.ownerId !== null && prop.ownerId !== currentPlayer.id && !prop.mortgaged;
    };

    const handleBuy = () => {
        if (canBuy()) {
            buyProperty(currentPlayer.id, currentSquare.id);
        }
    };

    const handleStartAuction = () => {
        if (isBuyable() && (currentSquare as Property).ownerId === null) {
            startAuction(currentSquare.id);
        }
    };

    const handlePayRent = () => {
        if (currentSquare && 'ownerId' in currentSquare) {
            payRent(currentPlayer.id, (currentSquare as Property).ownerId!, getRentAmount(currentSquare.id));
            setRentPaid(true);
        }
    };

    const canAct = hasRolled || hasTeleported;
    const pendingRent = isRentDue() && !rentPaid;

    if (auctionState.active) {
        const auctionedProperty = board[auctionState.propertyId] as Property;
        return (
            <div className="flex flex-col gap-4 mt-auto p-4 bg-gray-800 rounded-lg border border-yellow-500">
                <h3 className="font-bold text-center text-yellow-400 text-xl animate-pulse">競売開始！</h3>
                <div className="text-center text-white">
                    <p className="text-sm text-gray-400">競売物件</p>
                    <p className="text-lg font-bold">{auctionedProperty?.name}</p>
                </div>

                <div className="bg-gray-900 p-4 rounded text-center">
                    <p className="text-gray-400 text-sm">現在の入札額</p>
                    <p className="text-3xl text-green-400 font-bold">${auctionState.currentBid}</p>
                    {auctionState.highestBidderId ? (
                        <p className="text-sm text-yellow-300 mt-1">
                            最高入札者: {players.find(p => p.id === auctionState.highestBidderId)?.name}
                        </p>
                    ) : (
                        <p className="text-sm text-gray-500 mt-1">入札なし</p>
                    )}
                </div>

                <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
                    {players.map(player => {
                        const isParticipating = auctionState.participants.includes(player.id);
                        const isHighest = auctionState.highestBidderId === player.id;

                        // Proposed next bid for this player button
                        const bidValue = Math.max(bidAmount, auctionState.currentBid + 1);

                        if (!isParticipating) return null; // Or show as "Withdrawn"

                        return (
                            <div key={player.id} className={`p-2 rounded border flex flex-col gap-2 ${isHighest ? 'border-yellow-500 bg-yellow-900/20' : 'border-gray-600 bg-gray-700'
                                }`}>
                                <div className="flex justify-between items-center">
                                    <span className={`font-bold ${player.id === 1 ? 'text-red-400' : player.id === 2 ? 'text-blue-400' : player.id === 3 ? 'text-green-400' : 'text-yellow-400'}`}>
                                        {player.name}
                                    </span>
                                    <span className="text-gray-300 text-sm">${player.money}</span>
                                </div>

                                <div className="flex gap-2">
                                    <button
                                        onClick={() => placeBid(player.id, bidValue)}
                                        disabled={playerId !== player.id || player.money < bidValue || isHighest}
                                        className={`flex-1 py-1 text-sm rounded font-bold ${playerId !== player.id || player.money < bidValue || isHighest
                                            ? 'bg-gray-600 text-gray-400'
                                            : 'bg-green-600 hover:bg-green-500 text-white'
                                            }`}
                                    >
                                        ${bidValue} 入札
                                    </button>
                                    <button
                                        onClick={() => withdrawFromAuction(player.id)}
                                        disabled={playerId !== player.id || isHighest}
                                        className={`px-3 py-1 text-sm rounded font-bold ${playerId !== player.id || isHighest
                                            ? 'bg-gray-600 text-gray-400'
                                            : 'bg-red-600 hover:bg-red-500 text-white'
                                            }`}
                                    >
                                        降りる
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Manual Bid Increment Control */}
                <div className="flex items-center justify-center gap-2 mt-2">
                    <span className="text-gray-400 text-sm">次の入札額:</span>
                    <button onClick={() => setBidAmount(prev => Math.max(prev - 10, auctionState.currentBid + 1))} className="px-2 bg-gray-600 rounded">-</button>
                    <span className="w-12 text-center text-white">{bidAmount}</span>
                    <button onClick={() => setBidAmount(prev => prev + 10)} className="px-2 bg-gray-600 rounded">+</button>
                </div>
            </div>

        );
    }

    if (debtState) {
        return (
            <div className="flex flex-col gap-4 mt-auto p-4 bg-red-900 rounded-lg border border-red-500 animate-pulse">
                <h3 className="font-bold text-center text-white text-xl">資金不足！</h3>
                <div className="text-center text-white">
                    <p className="text-lg">支払いが必要です: <span className="font-bold text-yellow-300">${debtState.amount}</span></p>
                    <p className="text-sm text-red-200">
                        現在の所持金: <span className="font-bold">${currentPlayer.money}</span> (不足: ${debtState.amount - currentPlayer.money})
                    </p>
                </div>

                <div className="bg-gray-800 p-4 rounded text-sm text-gray-300">
                    <p>資金を調達してください：</p>
                    <ul className="list-disc pl-5 mt-1 space-y-1">
                        <li>物件を抵当に入れる (価格の半額)</li>
                        <li>家/ホテルを売却する (建設費の半額)</li>
                        <li>釈放カードを売却する</li>
                    </ul>
                </div>

                <div className="flex flex-col gap-2">
                    <button
                        onClick={resolveDebt}
                        disabled={!isMyTurn || currentPlayer.money < debtState.amount}
                        className={`w-full py-3 rounded font-bold text-lg ${!isMyTurn || currentPlayer.money < debtState.amount
                            ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                            : 'bg-green-600 hover:bg-green-500 text-white'
                            }`}
                    >
                        支払う
                    </button>
                    <button
                        onClick={() => {
                            if (window.confirm("本当に破産しますか？この操作は取り消せません。")) {
                                declareBankruptcy();
                            }
                        }}
                        disabled={!isMyTurn}
                        className={`w-full py-2 rounded font-bold ${!isMyTurn ? 'bg-gray-600 text-gray-400 cursor-not-allowed' : 'bg-red-700 hover:bg-red-600 text-white border border-red-400'}`}
                    >
                        破産する
                    </button>
                </div>

                {/* Allow access to Property Management to raise funds */}
                <div className="mt-4 border-t border-red-500 pt-4">
                    <p className="text-center text-sm font-bold text-white mb-2">資産管理</p>
                    <PropertyManagementSection currentPlayer={currentPlayer} board={board} buildHouse={buildHouse} sellHouse={sellHouse} mortgageProperty={mortgageProperty} unmortgageProperty={unmortgageProperty} housesBuiltThisTurn={housesBuiltThisTurn} isMyTurn={isMyTurn} />
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4 mt-auto">
            {/* Dice Control Panel */}
            <div className="p-4 bg-gray-800 rounded-lg border border-gray-600">
                <h3 className="font-bold mb-2 text-white">{isMyTurn ? "サイコロ" : "相手のターンです"}</h3>
                <div className="flex items-center gap-4 mb-4">
                    <div className="flex gap-2">
                        <div className="w-10 h-10 bg-white text-black font-bold flex items-center justify-center rounded text-xl">
                            {dice[0]}
                        </div>
                        <div className="w-10 h-10 bg-white text-black font-bold flex items-center justify-center rounded text-xl">
                            {dice[1]}
                        </div>
                    </div>
                    <div className="text-gray-300 text-sm">
                        合計: <span className="font-bold text-white text-lg">{dice[0] + dice[1]}</span>
                    </div>
                </div>

                {!hasRolled && !hasTeleported && !currentPlayer.inJail ? (
                    <button
                        onClick={rollDice}
                        disabled={isRolling || !isMyTurn}
                        className={`w-full py-3 rounded font-bold text-lg ${isRolling || !isMyTurn
                            ? 'bg-gray-500 cursor-not-allowed'
                            : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                            }`}
                    >
                        {isRolling ? '回転中...' : !isMyTurn ? '待機中...' : 'サイコロを振る'}
                    </button>
                ) : (
                    <div className="text-center text-green-400 font-bold mb-2">
                        {hasRolled ? `${dice[0] + dice[1]} マス進みました。` : !currentPlayer.inJail && !hasTeleported ? "" : "ワープしました！"}
                        {/* Fix message to be cleaner */}
                    </div>
                )}
            </div>


            {/* Jail Controls */}
            {currentPlayer.inJail && (
                <div className="p-4 bg-red-900/40 rounded-lg border border-red-500">
                    <h3 className="font-bold mb-2 text-red-300">刑務所にいます</h3>
                    <div className="flex flex-col gap-2">
                        <button
                            onClick={() => payJailFine(currentPlayer.id)}
                            disabled={!isMyTurn || currentPlayer.money < 50}
                            className={`w-full py-2 rounded font-bold ${!isMyTurn || currentPlayer.money < 50
                                ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                                : 'bg-gray-600 hover:bg-gray-500 text-white'
                                }`}
                        >
                            $50支払う
                        </button>
                        {currentPlayer.getOutOfJailFreeCards > 0 && (
                            <button
                                onClick={() => useGetOutOfJailFreeCard(currentPlayer.id)}
                                disabled={!isMyTurn}
                                className={`w-full py-2 rounded font-bold ${!isMyTurn ? 'bg-gray-600 text-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-500 text-white'}`}
                            >
                                釈放カードを使う
                            </button>
                        )}
                        <button
                            onClick={rollDice}
                            disabled={hasRolled || isRolling}
                            className={`w-full py-2 rounded font-bold ${hasRolled || isRolling
                                ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                                : 'bg-purple-600 hover:bg-purple-500 text-white'
                                }`}
                        >
                            {isRolling ? '回転中...' : 'ゾロ目を狙う'}
                        </button>
                    </div>
                </div>
            )}

            {/* Sell Cards Control */}
            {currentPlayer.getOutOfJailFreeCards > 0 && (
                <div className="p-4 bg-blue-900/30 rounded-lg border border-blue-500">
                    <div className="flex justify-between items-center mb-2">
                        <h3 className="font-bold text-blue-300">釈放カード所持数: {currentPlayer.getOutOfJailFreeCards}</h3>
                        <button
                            onClick={() => sellGetOutOfJailFreeCard(currentPlayer.id)}
                            disabled={!isMyTurn}
                            className={`px-3 py-1 text-sm rounded cursor-pointer ${!isMyTurn ? 'bg-gray-600 text-gray-400' : 'bg-green-600 hover:bg-green-500 text-white'}`}
                        >
                            $50で売却
                        </button>
                    </div>
                </div>
            )}

            <div className="p-4 bg-gray-700 rounded-lg">
                <h3 className="font-bold mb-2 text-blue-300">現在のマス</h3>
                <div className="text-xl">{currentSquare?.name}</div>
                <div className="text-sm text-gray-400">
                    {(() => {
                        switch (currentSquare?.type) {
                            case 'PROPERTY': return '物件';
                            case 'RAILROAD': return '鉄道';
                            case 'UTILITY': return '公共会社';
                            case 'GO': return 'GO';
                            case 'CHANCE': return 'チャンス';
                            case 'COMMUNITY_CHEST': return '共同基金';
                            case 'TAX': return '税金';
                            case 'JAIL': return '刑務所';
                            case 'FREE_PARKING': return '駐車場';
                            case 'GO_TO_JAIL': return '刑務所へ行く';
                            default: return currentSquare?.type;
                        }
                    })()}
                </div>

                {canAct && isBuyable() && (
                    <div className="mt-2">
                        <div className="flex justify-between">
                            <span>価格:</span>
                            <span className="text-yellow-400">${(currentSquare as Property).price}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>レンタル料:</span>
                            <span className="text-yellow-400">${(currentSquare as Property).rent}</span>
                        </div>
                        <div className="mt-2">
                            {(currentSquare as Property).ownerId === null ? (
                                <div className="flex gap-2">
                                    <button
                                        onClick={handleBuy}
                                        disabled={!isMyTurn || !canBuy()}
                                        className={`flex-1 py-2 rounded font-bold ${isMyTurn && canBuy()
                                            ? 'bg-green-600 hover:bg-green-500 text-white'
                                            : 'bg-gray-500 text-gray-300 cursor-not-allowed'
                                            }`}
                                    >
                                        購入する
                                    </button>
                                    <button
                                        onClick={handleStartAuction}
                                        disabled={!isMyTurn}
                                        className={`flex-1 py-2 rounded font-bold ${!isMyTurn ? 'bg-gray-600 text-gray-400 cursor-not-allowed' : 'bg-yellow-600 hover:bg-yellow-500 text-white'}`}
                                    >
                                        パス（競売へ）
                                    </button>
                                </div>
                            ) : (currentSquare as Property).ownerId !== currentPlayer.id ? (
                                <div className="flex flex-col gap-2">
                                    <div className="text-center p-2 bg-red-900/50 border border-red-500 rounded text-red-200">
                                        プレイヤー {players.find(p => p.id === (currentSquare as Property).ownerId)?.name} が所有
                                    </div>
                                    <div className="text-center font-bold text-yellow-400">
                                        レンタル料: ${getRentAmount(currentSquare.id)}
                                    </div>
                                    {rentPaid ? (
                                        <div className="text-center p-2 bg-green-900/50 border border-green-500 rounded text-green-200 font-bold">
                                            支払い済み
                                        </div>
                                    ) : propertiesBoughtThisTurn.includes(currentSquare.id) ? (
                                        <div className="text-center p-2 bg-purple-900/50 border border-purple-500 rounded text-purple-200">
                                            競売で購入<br /><span className="text-xs">このターンはレンタル料なし</span>
                                        </div>
                                    ) : (
                                        <button
                                            onClick={handlePayRent}
                                            disabled={!isMyTurn}
                                            className={`w-full py-2 rounded font-bold ${!isMyTurn ? 'bg-gray-600 text-gray-400 cursor-not-allowed' : 'bg-orange-600 hover:bg-orange-500 text-white'}`}
                                        >
                                            レンタル料を支払う
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <div className="text-center p-2 bg-blue-900/50 border border-blue-500 rounded text-blue-200">
                                    あなたが所有しています
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            <div className="p-4 bg-gray-700 rounded-lg border border-purple-600/30">
                <h3 className="font-bold mb-2 text-purple-400">取引</h3>
                {!isTradeTargeting ? (
                    <button
                        onClick={handleTradeClick}
                        disabled={!isMyTurn}
                        className={`w-full py-2 rounded mb-2 ${!isMyTurn ? 'bg-gray-600 text-gray-400 cursor-not-allowed' : 'bg-purple-600 hover:bg-purple-500 text-white'}`}
                    >
                        他のプレイヤーと取引する
                    </button>
                ) : (
                    <div className="flex flex-col gap-2">
                        <p className="text-sm text-gray-300">相手を選択してください:</p>
                        {players.filter(p => p.id !== currentPlayer.id && !p.isBankrupt).map(p => (
                            <button
                                key={p.id}
                                onClick={() => {
                                    initiateTrade(currentPlayer.id, p.id);
                                    setIsTradeTargeting(false);
                                }}
                                className="w-full bg-gray-600 hover:bg-purple-600 text-white py-1 rounded text-sm"
                            >
                                {p.name}
                            </button>
                        ))}
                        <button
                            onClick={() => setIsTradeTargeting(false)}
                            className="w-full bg-gray-700 hover:bg-gray-600 text-gray-400 py-1 rounded text-sm border border-gray-600"
                        >
                            キャンセル
                        </button>
                    </div>
                )}
            </div>

            <div className="p-4 bg-gray-700 rounded-lg border border-green-600/30">
                <h3 className="font-bold mb-2 text-green-400">所有物件管理</h3>
                <PropertyManagementSection
                    currentPlayer={currentPlayer}
                    board={board}
                    buildHouse={buildHouse}
                    sellHouse={sellHouse}
                    mortgageProperty={mortgageProperty}
                    unmortgageProperty={unmortgageProperty}
                    housesBuiltThisTurn={housesBuiltThisTurn}
                    isMyTurn={isMyTurn}
                />
            </div>

            <div className="p-4 bg-gray-700 rounded-lg border border-yellow-600/30">
                <h3 className="font-bold mb-2 text-yellow-500 uppercase text-xs tracking-wider">デバッグ操作</h3>
                <div className="flex gap-2 mb-2">
                    <input
                        type="number"
                        value={targetSquare}
                        onChange={(e) => setTargetSquare(e.target.value)}
                        className="w-16 bg-gray-800 border border-gray-600 rounded px-2 text-white"
                        min="0"
                        max="39"
                    />
                    <button
                        onClick={handleDebugMove}
                        className="flex-1 bg-blue-600 hover:bg-blue-500 text-white text-sm py-1 rounded"
                    >
                        ここにワープ
                    </button>
                </div>
                <button
                    onClick={nextTurn}
                    disabled={(!canAct && !isRolling) || pendingRent || !isMyTurn /* Disable if incomplete turn or rent pending */}
                    // Actually for debugging/testing it might be annoying to force roll, but let's enforce it for now
                    // as per game rules. But wait, I might want to skip turn? No, you must roll.
                    // Let's allow skipping if not implemented strictly yet, but the logic 
                    // "hasRolled" is 0,0 reset on nextTurn.
                    // The user might want to debug "End Turn" without rolling. 
                    // I will leave it enabled for flexibility but maybe style it differently?
                    // No, let's just leave it enabled for now to avoid locking up development.
                    className={`w-full py-2 rounded font-bold ${(!canAct && !isRolling) || pendingRent || !isMyTurn ? 'bg-gray-600 text-gray-500 cursor-not-allowed' : 'bg-gray-600 hover:bg-gray-500 text-white'}`}
                >
                    {isMyTurn ? 'ターン終了（次のプレイヤーへ）' : '相手のターン中...'}
                </button>
            </div>
        </div >
    );
};



