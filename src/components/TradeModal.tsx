import React from 'react';
import { useGame } from '../context/GameContext';
import { type Property, type TradeOffer } from '../types';

interface TradeOfferProps {
    playerId: number;
    offer: TradeOffer;
    maxMoney: number;
    ownedProperties: Property[];
    maxCards: number;
    onUpdate: (offer: TradeOffer) => void;
    isLocked: boolean;
    currentPlayerId: number;
}

const TradeOfferSection: React.FC<TradeOfferProps> = ({ playerId, offer, maxMoney, ownedProperties, maxCards, onUpdate, isLocked, currentPlayerId }) => {
    // We only allow editing if this section belongs to the active screen's player
    const isMyTurn = playerId === currentPlayerId;
    const { players } = useGame();
    const player = players.find(p => p.id === playerId);

    if (!player) return null;

    const [moneyInput, setMoneyInput] = React.useState(offer.money.toString());

    React.useEffect(() => {
        // Sync from external changes (e.g. initial load or clamping)
        if (offer.money !== parseInt(moneyInput || "0", 10)) {
            setMoneyInput(offer.money.toString());
        }
    }, [offer.money]); // eslint-disable-line react-hooks/exhaustive-deps

    const handleMoneyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const valStr = e.target.value;
        setMoneyInput(valStr);

        if (valStr === "") {
            onUpdate({ ...offer, money: 0 });
        } else {
            const parsed = parseInt(valStr, 10);
            if (!isNaN(parsed)) {
                const val = Math.min(maxMoney, Math.max(0, parsed));
                onUpdate({ ...offer, money: val });
            }
        }
    };

    const adjustMoney = (amount: number) => {
        const currentMoney = parseInt(moneyInput || "0", 10);
        const newMoney = Math.min(maxMoney, Math.max(0, currentMoney + amount));
        setMoneyInput(newMoney.toString());
        onUpdate({ ...offer, money: newMoney });
    };

    const handlePropertyToggle = (propId: number) => {
        const newProps = offer.propertyIds.includes(propId)
            ? offer.propertyIds.filter(id => id !== propId)
            : [...offer.propertyIds, propId];
        onUpdate({ ...offer, propertyIds: newProps });
    };

    const handleCardChange = (delta: number) => {
        const newVal = Math.min(maxCards, Math.max(0, offer.getOutOfJailFreeCards + delta));
        onUpdate({ ...offer, getOutOfJailFreeCards: newVal });
    };

    return (
        <div className="flex-1 bg-gray-800 p-4 rounded border border-gray-600">
            <h3 className={`font-bold text-lg mb-2`} style={{ color: player.color }}>{player.name}</h3>
            <div className="flex flex-col gap-4">
                {/* Money */}
                <div>
                    <label className="block text-sm text-gray-400">提供金額 (所持金: ${maxMoney})</label>
                    <div className="flex items-center gap-2 mb-2">
                        <input
                            type="number"
                            value={moneyInput}
                            onChange={handleMoneyChange}
                            disabled={isLocked || !isMyTurn}
                            className="w-full bg-gray-700 border border-gray-500 rounded px-2 py-1 text-white"
                            min="0"
                            max={maxMoney}
                            step="10"
                        />
                    </div>
                    <div className="flex gap-1">
                        <button onClick={() => adjustMoney(-100)} disabled={isLocked || !isMyTurn} className="px-2 py-1 bg-gray-600 hover:bg-gray-500 rounded text-xs text-white">-100</button>
                        <button onClick={() => adjustMoney(-10)} disabled={isLocked || !isMyTurn} className="px-2 py-1 bg-gray-600 hover:bg-gray-500 rounded text-xs text-white">-10</button>
                        <button onClick={() => adjustMoney(+10)} disabled={isLocked || !isMyTurn} className="px-2 py-1 bg-gray-600 hover:bg-gray-500 rounded text-xs text-white">+10</button>
                        <button onClick={() => adjustMoney(+100)} disabled={isLocked || !isMyTurn} className="px-2 py-1 bg-gray-600 hover:bg-gray-500 rounded text-xs text-white">+100</button>
                    </div>
                </div>

                {/* Cards */}
                {maxCards > 0 && (
                    <div>
                        <label className="block text-sm text-gray-400">釈放カード (所持: {maxCards})</label>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => handleCardChange(-1)}
                                disabled={isLocked || offer.getOutOfJailFreeCards <= 0}
                                className="px-2 bg-gray-600 rounded"
                            >
                                -
                            </button>
                            <span>{offer.getOutOfJailFreeCards}</span>
                            <button
                                onClick={() => handleCardChange(1)}
                                disabled={isLocked || !isMyTurn || offer.getOutOfJailFreeCards >= maxCards}
                                className="px-2 bg-gray-600 rounded"
                            >
                                +
                            </button>
                        </div>
                    </div>
                )}

                {/* Properties */}
                <div>
                    <label className="block text-sm text-gray-400 mb-1">提供物件</label>
                    <div className="max-h-40 overflow-y-auto bg-gray-900 p-2 rounded border border-gray-700 font-mono text-sm">
                        {ownedProperties.length === 0 ? (
                            <div className="text-gray-500">物件なし</div>
                        ) : (
                            ownedProperties.map(prop => (
                                <div key={prop.id} className="flex items-center gap-2 mb-1">
                                    <input
                                        type="checkbox"
                                        checked={offer.propertyIds.includes(prop.id)}
                                        onChange={() => handlePropertyToggle(prop.id)}
                                        disabled={isLocked || !isMyTurn}
                                        id={`prop-${playerId}-${prop.id}`}
                                    />
                                    <label htmlFor={`prop-${playerId}-${prop.id}`} className="truncate cursor-pointer select-none" style={{ color: prop.color || 'white' }}>
                                        {prop.name}
                                    </label>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export const TradeModal: React.FC<{ currentPlayerId: number }> = ({ currentPlayerId }) => {
    const { tradeState, players, board, updateTradeOffer, cancelTrade, acceptTrade } = useGame();

    if (!tradeState) return null;

    const initiator = players.find(p => p.id === tradeState.initiatorId);
    const target = players.find(p => p.id === tradeState.targetId);

    if (!initiator || !target) return null;

    const getProperties = (playerId: number) => {
        return board.filter(s =>
            (s.type === 'PROPERTY' || s.type === 'RAILROAD' || s.type === 'UTILITY') &&
            (s as Property).ownerId === playerId
        ) as Property[];
    };

    const initiatorProperties = getProperties(initiator.id);
    const targetProperties = getProperties(target.id);

    // Status checks
    const isInitiatorAccepted = tradeState.status === 'ACCEPTED_BY_INITIATOR';
    const isTargetAccepted = tradeState.status === 'ACCEPTED_BY_TARGET';

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
            <div className="bg-gray-900 border border-yellow-500 rounded-lg p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto flex flex-col gap-4">
                <h2 className="text-2xl font-bold text-center text-yellow-500">取引</h2>

                <div className="flex gap-4 flex-col md:flex-row">
                    <TradeOfferSection
                        playerId={initiator.id}
                        offer={tradeState.initiatorOffer}
                        maxMoney={initiator.money}
                        ownedProperties={initiatorProperties}
                        maxCards={initiator.getOutOfJailFreeCards}
                        onUpdate={(offer) => updateTradeOffer(initiator.id, offer)}
                        isLocked={isInitiatorAccepted}
                        currentPlayerId={currentPlayerId}
                    />

                    <div className="flex flex-col justify-center items-center gap-2">
                        <div className="text-2xl">⇄</div>
                    </div>

                    <TradeOfferSection
                        playerId={target.id}
                        offer={tradeState.targetOffer}
                        maxMoney={target.money}
                        ownedProperties={targetProperties}
                        maxCards={target.getOutOfJailFreeCards}
                        onUpdate={(offer) => updateTradeOffer(target.id, offer)}
                        isLocked={isTargetAccepted}
                        currentPlayerId={currentPlayerId}
                    />
                </div>

                <div className="flex justify-center gap-4 mt-4">
                    <div className="flex flex-col items-center gap-2 flex-1">
                        <button
                            onClick={() => acceptTrade(initiator.id)}
                            disabled={currentPlayerId !== initiator.id}
                            className={`w-full py-3 rounded font-bold ${isInitiatorAccepted
                                ? 'bg-green-800 text-green-200 border border-green-500'
                                : currentPlayerId !== initiator.id
                                    ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                                    : 'bg-gray-700 hover:bg-green-700 text-white'}`}
                        >
                            {isInitiatorAccepted ? '承認済み' : `${initiator.name}: 承認`}
                        </button>
                    </div>

                    <button
                        onClick={cancelTrade}
                        className="px-8 py-3 bg-red-700 hover:bg-red-600 text-white rounded font-bold"
                    >
                        キャンセル
                    </button>

                    <div className="flex flex-col items-center gap-2 flex-1">
                        <button
                            onClick={() => acceptTrade(target.id)}
                            disabled={currentPlayerId !== target.id}
                            className={`w-full py-3 rounded font-bold ${isTargetAccepted
                                ? 'bg-green-800 text-green-200 border border-green-500'
                                : currentPlayerId !== target.id
                                    ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                                    : 'bg-gray-700 hover:bg-green-700 text-white'}`}
                        >
                            {isTargetAccepted ? '承認済み' : `${target.name}: 承認`}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
