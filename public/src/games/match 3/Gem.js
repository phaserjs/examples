//  Six distinct jewel frames from assets/atlas/match3.json with matching shatter tints
export const GEM_TYPES = [
    { frame: 'Match3_Icon_17', color: 0xff4455 }, // Red Ruby
    { frame: 'Match3_Icon_18', color: 0x44ee66 }, // Green Emerald
    { frame: 'Match3_Icon_19', color: 0x44ddff }, // Cyan Diamond
    { frame: 'Match3_Icon_21', color: 0xffaa22 }, // Orange Amber
    { frame: 'Match3_Icon_22', color: 0xbb66ff }, // Purple Amethyst
    { frame: 'Match3_Icon_20', color: 0xff66cc }  // Pink Crystal
];

//  Gem represents a single jewel tile on the board, storing its logical
//  row/col coordinates and handling selection pulse and pop animations.

export default class Gem extends Phaser.GameObjects.Image
{
    constructor (scene, x, y, row, col, typeIndex, size)
    {
        const spec = GEM_TYPES[typeIndex];

        super(scene, x, y, 'match3', spec.frame);

        scene.add.existing(this);

        this.row = row;
        this.col = col;
        this.typeIndex = typeIndex;
        this.color = spec.color;
        this.gemSize = size;

        this.setDisplaySize(size, size);
        this.baseScaleX = this.scaleX;
        this.baseScaleY = this.scaleY;
        this.setDepth(5);
        this.setInteractive({ useHandCursor: true });

        this.pulseTween = null;
    }

    setGridPosition (row, col)
    {
        this.row = row;
        this.col = col;
    }

    setSelected (selected)
    {
        if (this.pulseTween)
        {
            this.pulseTween.stop();
            this.pulseTween = null;
        }

        if (selected)
        {
            this.setDepth(8);
            this.pulseTween = this.scene.tweens.add({
                targets: this,
                scaleX: this.baseScaleX * 1.15,
                scaleY: this.baseScaleY * 1.15,
                duration: 240,
                ease: 'Sine.easeInOut',
                yoyo: true,
                repeat: -1
            });
        }
        else
        {
            this.setDepth(5);
            this.setScale(this.baseScaleX, this.baseScaleY);
        }
    }

    popAndDestroy (onComplete)
    {
        this.setSelected(false);
        this.disableInteractive();

        this.scene.tweens.add({
            targets: this,
            scaleX: this.baseScaleX * 1.25,
            scaleY: this.baseScaleY * 1.25,
            alpha: 0,
            duration: 180,
            ease: 'Back.easeIn',
            onComplete: () =>
            {
                this.destroy();

                if (onComplete)
                {
                    onComplete();
                }
            }
        });
    }
}
