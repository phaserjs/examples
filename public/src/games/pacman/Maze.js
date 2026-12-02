import { TILE_SIZE } from './directions.js';

//  Classic arcade bonus fruits (sprites32.png row 8)
export const FRUITS = [
    { frame: 91, points: 100 },  // Cherries
    { frame: 90, points: 300 },  // Strawberry
    { frame: 89, points: 500 },  // Orange
    { frame: 88, points: 700 },  // Apple
    { frame: 92, points: 1000 }, // Melon
    { frame: 93, points: 2000 }, // Galaxian
    { frame: 94, points: 3000 }, // Bell
    { frame: 95, points: 5000 }  // Key
];

//  Maze wraps the Tiled JSON map, wall/tunnel queries, collectible dots and
//  blinking power pellets, bonus fruit spawns, and the level-clear flash effect.

export default class Maze
{
    constructor (scene)
    {
        this.scene = scene;

        //  Load the 28 x 36 tilemap (16x16 tiles = 448 x 576 canvas)
        this.map = scene.make.tilemap({ key: 'map' });
        this.mazeLayer = this.map.layers[0].data;
        this.metaLayer = this.map.layers[1].data;

        //  Visual blue double-line maze graphic aligned pixel-for-pixel with the tilemap
        this.image = scene.add.image(0, 0, 'maze').setOrigin(0).setDepth(0);

        //  Bonus fruit positioned directly below the ghost house (row 20, center)
        this.fruitSprite = scene.add.sprite(224, 328, 'sprites', 91).setDepth(4).setVisible(false);
        this.fruitTimer = null;

        this.dots = new Map();
        this.powerPellets = [];
        this.dotsTotal = 0;
        this.dotsEaten = 0;
    }

    buildDots ()
    {
        this.dots.forEach((dot) => dot.sprite.destroy());
        this.dots.clear();
        this.powerPellets = [];
        this.dotsTotal = 0;
        this.dotsEaten = 0;

        //  Iterate every tile in Tile Layer 1: index 2 = dot, index 3 = power pellet
        for (let y = 0; y < 36; y++)
        {
            for (let x = 0; x < 28; x++)
            {
                const tileIndex = this.mazeLayer[y][x].index;

                if (tileIndex === 2 || tileIndex === 3)
                {
                    const isPower = tileIndex === 3;
                    const sprite = this.scene.add.image(
                        (x * TILE_SIZE) + 8,
                        (y * TILE_SIZE) + 8,
                        'dots',
                        isPower ? 1 : 0
                    ).setDepth(2);

                    this.dots.set(x + ',' + y, { sprite, isPower });
                    this.dotsTotal++;

                    if (isPower)
                    {
                        this.powerPellets.push(sprite);
                    }
                }
            }
        }
    }

    isWalkable (tx, ty, allowGate = false)
    {
        //  Row 17 warp tunnels extend cleanly beyond columns 0..27
        if (ty === 17 && (tx < 0 || tx >= 28))
        {
            return true;
        }

        if (tx < 0 || tx >= 28 || ty < 0 || ty >= 36)
        {
            return false;
        }

        const idx = this.mazeLayer[ty][tx].index;

        //  Tile 1 = solid wall, Tile 4 = pink ghost-house gate
        if (idx === 1)
        {
            return false;
        }

        if (idx === 4 && !allowGate)
        {
            return false;
        }

        return true;
    }

    isNoUpTile (tx, ty)
    {
        //  Tile Layer 2 marks the 4 arcade "red zone" intersections with index 6
        if (tx < 0 || tx >= 28 || ty < 0 || ty >= 36)
        {
            return false;
        }

        return this.metaLayer[ty][tx].index === 6;
    }

    consumeDotAt (worldX, worldY)
    {
        const tx = Math.floor(worldX / TILE_SIZE);
        const ty = Math.floor(worldY / TILE_SIZE);
        const key = tx + ',' + ty;
        const dot = this.dots.get(key);

        if (!dot)
        {
            return null;
        }

        dot.sprite.destroy();
        this.dots.delete(key);
        this.dotsEaten++;

        return {
            isPower: dot.isPower,
            dotsEaten: this.dotsEaten,
            cleared: this.dotsEaten >= this.dotsTotal
        };
    }

    spawnFruit (level)
    {
        const spec = FRUITS[Math.min(level - 1, FRUITS.length - 1)];
        this.fruitSprite.setFrame(spec.frame);
        this.fruitSprite.setVisible(true);
        this.fruitSprite.setData('points', spec.points);

        if (this.fruitTimer)
        {
            this.fruitTimer.remove();
        }

        //  Bonus fruit disappears after 9 seconds if not collected
        this.fruitTimer = this.scene.time.delayedCall(9000, () => this.hideFruit());
    }

    hideFruit ()
    {
        this.fruitSprite.setVisible(false);

        if (this.fruitTimer)
        {
            this.fruitTimer.remove();
            this.fruitTimer = null;
        }
    }

    tryCollectFruit (worldX, worldY)
    {
        if (!this.fruitSprite.visible)
        {
            return 0;
        }

        const dist = Phaser.Math.Distance.Between(
            worldX, worldY,
            this.fruitSprite.x, this.fruitSprite.y
        );

        if (dist >= 14)
        {
            return 0;
        }

        const points = this.fruitSprite.getData('points');
        this.hideFruit();

        //  Floating pink bonus score popup
        const popup = this.scene.add.bitmapText(224, 328, 'arcade', String(points), 12)
            .setOrigin(0.5)
            .setTint(0xff88dd)
            .setDepth(15);

        this.scene.tweens.add({
            targets: popup,
            y: 310,
            alpha: 0,
            duration: 900,
            onComplete: () => popup.destroy()
        });

        return points;
    }

    updatePelletBlink (time)
    {
        const blinkOn = Math.floor(time / 220) % 2 === 0;

        for (const pellet of this.powerPellets)
        {
            if (pellet.active)
            {
                pellet.setVisible(blinkOn);
            }
        }
    }

    flashClear (onComplete)
    {
        //  Classic blue/white maze flash before advancing to the next level
        let flashes = 0;

        this.scene.time.addEvent({
            delay: 200,
            repeat: 7,
            callback: () =>
            {
                flashes++;

                if (flashes % 2 === 1)
                {
                    this.image.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
                }
                else
                {
                    this.image.clearTint();
                }

                if (flashes === 8 && onComplete)
                {
                    onComplete();
                }
            }
        });
    }
}
