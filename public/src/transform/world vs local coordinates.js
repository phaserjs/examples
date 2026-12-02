class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/grid.png');
        this.load.image('card', 'assets/sprites/atari130xe.png');
    }

    create ()
    {
        this.add.image(400, 430, 'bg').setAlpha(0.5);

        this.add.text(400, 30, 'Transform getLocalPoint() — World to Local Coordinates', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.target = this.add.sprite(400, 300, 'card')
            .setScale(1.4)
            .setAngle(-22);

        this.gfx = this.add.graphics();
        this.pointerPos = new Phaser.Math.Vector2(445, 275);

        this.info = this.add.text(400, 530, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#88ffcc',
            align: 'center'
        }).setOrigin(0.5);

        this.input.on('pointermove', (pointer) =>
        {
            this.pointerPos.set(pointer.x, pointer.y);
        });
    }

    update (time)
    {
        this.target.rotation = Math.sin(time * 0.001) * 0.55;

        //  Convert world pointer coordinate into the rotated/scaled sprite's local texture coordinates!
        const local = this.target.getLocalPoint(this.pointerPos.x, this.pointerPos.y);
        const inside = local.x >= 0 && local.x <= this.target.width && local.y >= 0 && local.y <= this.target.height;

        this.gfx.clear();
        this.gfx.lineStyle(2, inside ? 0x55ff88 : 0xff6677, 0.9);
        this.gfx.strokeCircle(this.pointerPos.x, this.pointerPos.y, 12);
        this.gfx.lineBetween(this.target.x, this.target.y, this.pointerPos.x, this.pointerPos.y);

        this.info.setText(
            `World Pointer: (${Math.round(this.pointerPos.x)}, ${Math.round(this.pointerPos.y)})  ->  ` +
            `Local Texture Coords: (${Math.round(local.x)}, ${Math.round(local.y)})\n` +
            `Sprite Size: ${this.target.width} x ${this.target.height}  |  Inside Sprite: ${inside ? 'YES' : 'NO'}`
        );
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120c1f',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
