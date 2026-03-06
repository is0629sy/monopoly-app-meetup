import React from 'react';
import { Square } from './Square';
import { useGame } from '../context/GameContext';

export const Board: React.FC = () => {
    const { board, players } = useGame();

    return (
        <div className="flex items-center justify-center p-2">
            <div className="w-[800px] h-[800px] bg-[#CDE6D0] border-2 border-black grid grid-cols-11 grid-rows-11 relative select-none shadow-2xl">

                {/* Center Logo Area */}
                <div className="col-start-2 col-end-11 row-start-2 row-end-11 bg-[#CDE6D0] flex items-center justify-center transform -rotate-45">
                    <h1 className="text-6xl font-black text-red-600 tracking-widest border-4 border-black p-4 bg-white">MONOPOLY</h1>
                </div>

                {/* Squares */}
                {board.map((sq) => {
                    let colStart = 0;
                    let rowStart = 0;

                    if (sq.id === 0) { colStart = 11; rowStart = 11; }
                    else if (sq.id > 0 && sq.id < 10) { colStart = 11 - sq.id; rowStart = 11; }
                    else if (sq.id === 10) { colStart = 1; rowStart = 11; }
                    else if (sq.id > 10 && sq.id < 20) { colStart = 1; rowStart = 11 - (sq.id - 10); }
                    else if (sq.id === 20) { colStart = 1; rowStart = 1; }
                    else if (sq.id > 20 && sq.id < 30) { colStart = sq.id - 20 + 1; rowStart = 1; }
                    else if (sq.id === 30) { colStart = 11; rowStart = 1; }
                    else if (sq.id > 30 && sq.id < 40) { colStart = 11; rowStart = sq.id - 30 + 1; }

                    const playersHere = players.filter(p => p.position === sq.id);

                    return (
                        <Square
                            key={sq.id}
                            config={sq}
                            playersOnSquare={playersHere}
                            ownerColor={
                                'ownerId' in sq && (sq as any).ownerId !== null
                                    ? players.find(p => p.id === (sq as any).ownerId)?.color
                                    : undefined
                            }
                            className="border-black"
                            style={{
                                gridColumnStart: colStart,
                                gridRowStart: rowStart
                            }}
                        />
                    );
                })}
            </div>
        </div>
    );
};
