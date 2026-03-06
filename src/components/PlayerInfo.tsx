import React, { useState } from 'react';
import { useGame } from '../context/GameContext';

export const PlayerInfo: React.FC<{ playerId?: number }> = ({ playerId }) => {
    const { players, currentPlayerIndex, updatePlayerName } = useGame();
    const [editingPlayerId, setEditingPlayerId] = useState<number | null>(null);
    const [newName, setNewName] = useState("");

    const startEditing = (player: typeof players[0]) => {
        setEditingPlayerId(player.id);
        setNewName(player.name);
    };

    const saveName = () => {
        if (editingPlayerId !== null && newName.trim() !== "") {
            updatePlayerName(editingPlayerId, newName);
            setEditingPlayerId(null);
        }
    };

    const cancelEditing = () => {
        setEditingPlayerId(null);
        setNewName("");
    };

    return (
        <div className="flex flex-col gap-4">
            <h2 className="text-xl font-bold border-b border-gray-600 pb-2">プレイヤー</h2>
            {players.map((player, index) => (
                <div
                    key={player.id}
                    className={`p-3 rounded-lg border ${index === currentPlayerIndex
                        ? 'border-yellow-400 bg-gray-700'
                        : 'border-gray-600 bg-gray-800'
                        }`}
                >
                    <div className="flex justify-between items-center mb-1">
                        {editingPlayerId === player.id ? (
                            <div className="flex gap-2 items-center flex-1">
                                <input
                                    type="text"
                                    value={newName}
                                    onChange={(e) => setNewName(e.target.value)}
                                    className="bg-gray-600 text-white rounded px-2 py-1 flex-1 min-w-0"
                                    autoFocus
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') saveName();
                                        if (e.key === 'Escape') cancelEditing();
                                    }}
                                />
                                <button onClick={saveName} className="text-green-400 hover:text-green-300">
                                    💾
                                </button>
                                <button onClick={cancelEditing} className="text-red-400 hover:text-red-300">
                                    ❌
                                </button>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2 flex-1">
                                <span className="font-bold text-lg cursor-pointer hover:text-gray-300"
                                    style={{ color: player.color }}
                                    onClick={() => { if (playerId === undefined || playerId === player.id) startEditing(player); }}
                                    title="Click to edit name"
                                >
                                    {player.name}
                                </span>
                                {(playerId === undefined || playerId === player.id) && (
                                    <button
                                        onClick={() => startEditing(player)}
                                        className="text-gray-500 hover:text-gray-300 opacity-50 hover:opacity-100 text-sm"
                                    >
                                        ✏️
                                    </button>
                                )}
                            </div>
                        )}
                        {editingPlayerId !== player.id && (
                            <span className="text-green-400 font-mono ml-2">${player.money}</span>
                        )}
                    </div>
                    <div className="text-xs text-gray-400">
                        現在地: {player.position}
                    </div>
                </div>
            ))}
        </div>
    );
};
