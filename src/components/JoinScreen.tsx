import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export const JoinScreen: React.FC = () => {
    const [roomIdLocal, setRoomIdLocal] = useState('');
    const [playerId, setPlayerId] = useState<number | ''>('');
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleJoin = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (roomIdLocal.trim().length < 4) {
            setError('4文字以上のルームIDを入力してください');
            return;
        }
        if (playerId === '' || playerId < 1 || playerId > 4) {
            setError('プレイヤー番号 (1〜4) を選択してください');
            return;
        }

        navigate(`/player/${playerId}?roomId=${roomIdLocal.toUpperCase()}`);
    };

    return (
        <div className="flex flex-col items-center justify-center h-screen bg-gray-900 text-white p-4">
            <div className="mb-8 text-center">
                <h1 className="text-4xl font-bold text-blue-400 mb-2">Monopoly Connect</h1>
                <p className="text-gray-400">ホスト画面に表示されたルームIDを入力してください</p>
            </div>

            <form onSubmit={handleJoin} className="bg-gray-800 p-8 rounded-xl shadow-2xl w-full max-w-md border border-gray-700">
                {error && (
                    <div className="bg-red-900/50 border border-red-500 text-red-200 px-4 py-3 rounded mb-6 text-sm text-center">
                        {error}
                    </div>
                )}

                <div className="mb-6">
                    <label className="block text-gray-300 text-sm font-bold mb-2" htmlFor="roomId">
                        ルームID
                    </label>
                    <input
                        id="roomId"
                        type="text"
                        placeholder="例: A1B2"
                        className="w-full bg-gray-900 text-white text-2xl tracking-widest text-center font-mono border border-gray-600 rounded py-4 px-4 leading-tight focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        value={roomIdLocal}
                        onChange={(e) => setRoomIdLocal(e.target.value.toUpperCase())}
                        maxLength={6}
                        autoComplete="off"
                    />
                </div>

                <div className="mb-8">
                    <label className="block text-gray-300 text-sm font-bold mb-3">
                        プレイヤー番号
                    </label>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {[1, 2, 3, 4].map((num) => (
                            <button
                                key={num}
                                type="button"
                                onClick={() => setPlayerId(num)}
                                className={`py-3 rounded-lg font-bold text-lg transition-all border ${playerId === num
                                        ? 'bg-blue-600 border-blue-400 text-white shadow-[0_0_15px_rgba(59,130,246,0.5)] transform scale-105'
                                        : 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
                                    }`}
                            >
                                P{num}
                            </button>
                        ))}
                    </div>
                </div>

                <button
                    type="submit"
                    className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold py-4 px-4 rounded-lg shadow-lg transform active:translate-y-1 transition-all"
                >
                    入室する
                </button>
            </form>
        </div>
    );
};
