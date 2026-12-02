//  FruitCatalog defines the 8 Suika-style fruit tiers, their Matter.js circle
//  radii (measured against the 1:1 pre-scaled PNGs), merge scores, and tints.

export const FRUITS = [
    { tier: 0, key: 'cherry',     radius: 15, points: 2,   color: 0xe63946 },
    { tier: 1, key: 'strawberry', radius: 21, points: 6,   color: 0xff4d6d },
    { tier: 2, key: 'grape',      radius: 25, points: 12,  color: 0x9b5de5 },
    { tier: 3, key: 'orange',     radius: 33, points: 24,  color: 0xf77f00 },
    { tier: 4, key: 'apple',      radius: 40, points: 48,  color: 0xd62828 },
    { tier: 5, key: 'peach',      radius: 49, points: 96,  color: 0xff9ebb },
    { tier: 6, key: 'pineapple',  radius: 52, points: 180, color: 0xf4c430 },
    { tier: 7, key: 'watermelon', radius: 71, points: 360, color: 0x38b000 }
];

//  Only the smallest 4 tiers can be dropped from the top rail
export function pickRandomDropTier ()
{
    return Phaser.Math.Between(0, 3);
}
