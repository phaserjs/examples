//  Bunkers constructs the four classic destructible shields out of 8x8 static
//  physics blocks so individual shots chip craters through them.

const BUNKER_PATTERN = [
    '01111110',
    '11111111',
    '11111111',
    '11111111',
    '11100111',
    '11000011'
];

const BUNKER_CENTERS = [ 148, 316, 484, 652 ];

export default class Bunkers extends Phaser.Physics.Arcade.StaticGroup
{
    constructor (world, scene)
    {
        super(world, scene);
    }

    rebuild ()
    {
        this.clear(true, true);

        const blockSize = 8;

        for (const cx of BUNKER_CENTERS)
        {
            const startX = cx - ((BUNKER_PATTERN[0].length * blockSize) / 2) + (blockSize / 2);
            const startY = 456;

            for (let row = 0; row < BUNKER_PATTERN.length; row++)
            {
                for (let col = 0; col < BUNKER_PATTERN[row].length; col++)
                {
                    if (BUNKER_PATTERN[row][col] === '1')
                    {
                        const bx = startX + (col * blockSize);
                        const by = startY + (row * blockSize);
                        this.create(bx, by, 'shieldBlock');
                    }
                }
            }
        }
    }
}
