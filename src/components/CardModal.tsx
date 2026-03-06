import React from 'react';
import { useGame } from '../context/GameContext';

export const CardModal: React.FC = () => {
    const { drawnCard, isCardModalOpen, closeCardModal } = useGame();

    if (!isCardModalOpen || !drawnCard) return null;

    const isChance = drawnCard.type === 'CHANCE';
    const bgColor = isChance ? 'bg-orange-500' : 'bg-blue-500';
    const borderColor = isChance ? 'border-orange-700' : 'border-blue-700';

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className={`w-96 p-6 rounded-lg shadow-xl text-white border-4 ${bgColor} ${borderColor} relative`}>
                <h2 className="text-3xl font-bold mb-4 text-center tracking-wider uppercase">
                    {isChance ? 'チャンス' : '共同基金'}
                </h2>

                {/* Icon or Graphic Placeholder */}
                <div className="flex justify-center mb-6 text-6xl">
                    {isChance ? '❓' : '📦'}
                </div>

                <div className="bg-white text-black p-6 rounded shadow-inner min-h-[150px] flex items-center justify-center text-center font-medium text-lg">
                    {drawnCard.text}
                </div>

                <div className="mt-6 flex justify-center">
                    <button
                        onClick={closeCardModal}
                        className="px-6 py-2 bg-gray-800 hover:bg-gray-700 rounded text-white font-bold transition-colors"
                    >
                        OK
                    </button>
                </div>
            </div>
        </div>
    );
};
