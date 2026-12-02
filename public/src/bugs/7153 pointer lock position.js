//  #7153: While the mouse is locked, the browser keeps the position of the mouse events
//  where it was when the lock began, so the Pointer no longer takes its position from them.
//  It keeps the position it has, which you can move yourself with movementX and movementY.
//  Its world position, and the Game Objects it is over, follow it.
//  Click to lock the mouse, and press Escape to unlock it.

class Example extends Phaser.Scene
{
    create ()
    {
        const { width, height } = this.scale;

        //  Boxes which light up when the Pointer is over them.
        for (let i = 0; i < 4; i++)
        {
            const box = this.add.rectangle(160 + i * 160, 300, 100, 100, 0x3355aa).setInteractive();

            box.on('pointerover', () => box.setFillStyle(0xffcc00));
            box.on('pointerout', () => box.setFillStyle(0x3355aa));
        }

        const crosshair = this.add.circle(0, 0, 8).setStrokeStyle(3, 0xff0000);

        const text = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' });

        this.input.on('pointerdown', (pointer) =>
        {
            if (!pointer.locked)
            {
                this.input.mouse.requestPointerLock();
            }
        });

        this.input.on('pointermove', (pointer) =>
        {
            if (pointer.locked)
            {
                //  The movement is in pixels of the page, so scale it to the game size.
                const scale = this.scale.displayScale;

                pointer.x = Phaser.Math.Clamp(pointer.x + pointer.movementX * scale.x, 0, width);
                pointer.y = Phaser.Math.Clamp(pointer.y + pointer.movementY * scale.y, 0, height);

                pointer.updateWorldPoint(this.cameras.main);
            }
        });

        this.crosshair = crosshair;
        this.text = text;
    }

    update ()
    {
        const pointer = this.input.activePointer;

        this.crosshair.setPosition(pointer.worldX, pointer.worldY);

        this.text.setText([
            pointer.locked ? 'Locked: move the mouse over the boxes. Escape to unlock.' : 'Click to lock the mouse.',
            `x: ${pointer.x.toFixed(1)}  y: ${pointer.y.toFixed(1)}`
        ]);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#204060',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
