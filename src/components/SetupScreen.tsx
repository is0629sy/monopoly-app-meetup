import React, { useState } from 'react';
import { useGame } from '../context/GameContext';

export const SetupScreen: React.FC = () => {
    const { startGame, roomId, serverIp } = useGame();
    const [playerCount, setPlayerCount] = useState<number>(4);

    const handleStart = () => {
        startGame(playerCount);
    };

    // Construct the join URL using the server's local IP address if possible (in dev)
    // In production, we just point to the current window location
    const isProd = import.meta.env.MODE === 'production';
    const baseUrl = !isProd && serverIp && serverIp !== '127.0.0.1'
        ? `http://${serverIp}:${window.location.port}`
        : `${window.location.protocol}//${window.location.host}`;

    const joinUrl = `${baseUrl}/join`;
    // We use a free QR code generator API for simplicity in MVP. Real apps might use a library like qrcode.react
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(joinUrl)}`;

    return (
        <div className="flex flex-col items-center justify-center h-screen bg-gray-800 text-white p-4">
            <h1 className="text-4xl font-bold mb-8 text-blue-400">モノポリー設定</h1>

            <div className="flex flex-col md:flex-row gap-8 items-stretch w-full max-w-4xl">
                {/* Left side: Join Info */}
                <div className="bg-gray-900 p-8 rounded-lg shadow-lg flex-1 border border-gray-700 flex flex-col items-center justify-center">
                    <h2 className="text-2xl font-bold mb-4">プレイヤー参加</h2>
                    <div className="text-center mb-6">
                        <p className="text-gray-400 mb-2">ルームID</p>
                        <p className="text-5xl font-mono font-bold tracking-widest text-green-400 bg-gray-800 px-6 py-3 rounded-lg border border-gray-600">
                            {roomId || "生成中..."}
                        </p>
                    </div>

                    <div className="mb-4">
                        <p className="text-sm text-gray-400 mb-2 text-center">以下のQRコードをスキャンするか、<br />URLにアクセスして入室してください</p>
                        <div className="bg-white p-2 rounded-lg inline-block">
                            {roomId ? (
                                <img src={qrCodeUrl} alt="Join QR Code" className="w-40 h-40" />
                            ) : (
                                <div className="w-40 h-40 bg-gray-200 flex items-center justify-center">
                                    <span className="text-gray-500">Loading...</span>
                                </div>
                            )}
                        </div>
                    </div>
                    <p className="text-sm font-mono text-gray-500 hover:text-gray-300 break-all">{joinUrl}</p>
                </div>

                {/* Right side: Game Settings */}
                <div className="bg-gray-900 p-8 rounded-lg shadow-lg flex-1 border border-gray-700 flex flex-col justify-between">
                    <div>
                        <h2 className="text-2xl font-bold mb-6">ゲーム設定</h2>
                        <div className="mb-6">
                            <label className="block text-lg mb-4 font-medium">プレイヤー人数</label>
                            <div className="flex justify-between gap-4">
                                {[2, 3, 4].map(count => (
                                    <button
                                        key={count}
                                        onClick={() => setPlayerCount(count)}
                                        className={`flex-1 py-4 rounded-md font-bold text-lg transition-all ${playerCount === count
                                            ? 'bg-blue-600 text-white ring-2 ring-blue-400 scale-105'
                                            : 'bg-gray-800 border border-gray-600 text-gray-300 hover:bg-gray-700'
                                            }`}
                                    >
                                        {count}人
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div>
                        <p className="text-sm text-gray-400 mb-4 text-center">全員が参加できたらゲームを開始してください</p>
                        <button
                            onClick={handleStart}
                            disabled={!roomId}
                            className={`w-full font-bold py-4 text-xl rounded-md transition-all shadow-lg transform active:scale-95 ${roomId
                                ? 'bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-white'
                                : 'bg-gray-700 text-gray-500 cursor-not-allowed'
                                }`}
                        >
                            ゲーム開始
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
