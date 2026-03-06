import React from 'react';
import type { SquareConfig, Player, Property } from '../types';

interface SquareProps {
    config: SquareConfig | Property;
    playersOnSquare: Player[];
    ownerColor?: string;
    className?: string;
    style?: React.CSSProperties;
}

export const Square: React.FC<SquareProps> = ({ config, playersOnSquare, ownerColor, className, style }) => {
    const { name, type } = config;
    const isProperty = type === 'PROPERTY';
    const price = 'price' in config ? config.price : null;
    const color = 'color' in config ? config.color : null;


    return (
        <div className={`border border-black flex flex-col relative ${className || ''} bg-[#CDE6D0] h-full overflow-hidden`} style={style}>
            {/* Color Bar for Properties */}
            {isProperty && color && (
                <div className="h-1/5 w-full border-b border-black relative shrink-0" style={{ backgroundColor: color }}>
                    {/* Ownership Marker */}

                </div>
            )}

            {/* Content */}
            <div className="flex-1 flex flex-col items-center justify-between p-1 text-center h-full">
                <span
                    className="text-[0.6rem] font-semibold leading-tight pt-1"
                    style={{ color: ownerColor || 'black' }}
                >
                    {name}
                </span>

                {/* Player Tokens */}
                <div className="flex flex-wrap justify-center gap-1 my-1">
                    {playersOnSquare.map(player => (
                        <div
                            key={player.id}
                            className="w-3 h-3 rounded-full border border-white shadow-md animate-bounce"
                            style={{ backgroundColor: player.color }}
                            title={player.name}
                        />
                    ))}
                </div>

                {price && <span className="text-[0.5rem] mb-1 text-black">${price}</span>}
            </div>

            {/* Owner overlay for non-properties (like railroads/utilities if they have ownerId) */}

        </div>
    );
};
