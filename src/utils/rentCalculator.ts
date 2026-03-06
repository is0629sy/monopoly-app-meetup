import type { SquareConfig, Property } from '../types';

export const calculateRent = (
    square: SquareConfig | Property,
    board: (SquareConfig | Property)[],
    diceTotal: number,
    multiplier: number = 1
): number => {
    // Basic checks
    if (!square || !('ownerId' in square)) {
        return 0;
    }

    const property = square as Property;

    // If unowned or mortgaged, no rent
    if (property.ownerId === null || property.mortgaged) {
        return 0;
    }

    // UTILITY LOGIC
    if (property.type === 'UTILITY') {
        const ownerUtilities = board.filter(s =>
            s.type === 'UTILITY' && (s as Property).ownerId === property.ownerId
        );

        if (ownerUtilities.length === 2) {
            return diceTotal * 10 * multiplier;
        } else {
            return diceTotal * 4 * multiplier;
        }
    }

    // RAILROAD LOGIC
    if (property.type === 'RAILROAD') {
        const ownerRailroads = board.filter(s =>
            s.type === 'RAILROAD' && (s as Property).ownerId === property.ownerId
        );

        switch (ownerRailroads.length) {
            case 1: return 25 * multiplier;
            case 2: return 50 * multiplier;
            case 3: return 100 * multiplier;
            case 4: return 200 * multiplier;
            default: return 0; // Should not happen
        }
    }

    // PROPERTY LOGIC (Color Groups)
    if (property.type === 'PROPERTY') {
        // Base rent
        let currentRent = property.rent;

        if (property.rentSchedule && property.houses > 0) {
            // Use rent schedule if houses are built
            // Safety check for index
            const index = Math.min(property.houses, property.rentSchedule.length - 1);
            return property.rentSchedule[index];
        }

        // Check for Monopoly (all keys in group owned by same player)
        // Note: We need to assume 'group' exists and is correct for all properties in that group.
        if (property.group) {
            const groupProperties = board.filter(s =>
                s.group === property.group && s.type === 'PROPERTY'
            ) as Property[];

            const isMonopoly = groupProperties.every(p => p.ownerId === property.ownerId);

            // If monopoly and no houses/hotels, double the rent
            if (isMonopoly && property.houses === 0) {
                currentRent *= 2;
            }
        }

        return currentRent * multiplier;
    }

    return 0;
};
