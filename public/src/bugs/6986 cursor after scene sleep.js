//  #6986: When a Scene sleeps, or pauses, a hand cursor set by one of its interactive
//  objects should be reset, as the Scene can't take input. When it wakes, the cursor
//  should be a hand again if the Pointer is still over the object.
//  #6985: The DOM Elements of a sleeping Scene should be hidden too.
//  Click the red button to sleep the inventory Scene, and anywhere else to wake it.
//  Press P to pause or resume it.

class Game extends Phaser.Scene
{
    constructor ()
    {
        super('game');
    }

    create ()
    {
        this.add.text(10, 10, 'Click the red button to close the inventory. Click anywhere to open it again.\nPress P to pause or resume the inventory.', { font: '16px Courier', fill: '#ffffff' });

        this.input.on('pointerdown', () =>
        {
            if (this.scene.isSleeping('inventory'))
            {
                this.scene.wake('inventory');
            }
        });

        this.input.keyboard.on('keydown-P', () =>
        {
            if (this.scene.isPaused('inventory'))
            {
                this.scene.resume('inventory');
            }
            else if (this.scene.isActive('inventory'))
            {
                this.scene.pause('inventory');
            }
        });

        this.scene.launch('inventory');
    }
}

class Inventory extends Phaser.Scene
{
    constructor ()
    {
        super('inventory');
    }

    create ()
    {
        this.add.rectangle(400, 300, 400, 300, 0x000000, 0.8);

        this.add.dom(400, 250, 'p', 'color: #ffff00; font: 24px Courier;', 'Inventory (a DOM Element)');

        const closeButton = this.add.rectangle(400, 350, 160, 60, 0xff0000);

        closeButton.setInteractive({ useHandCursor: true });

        closeButton.on('pointerdown', (pointer, x, y, event) =>
        {
            event.stopPropagation();

            //  The cursor should go back to the default as the Scene sleeps
            this.scene.sleep();
        });
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#204060',
    parent: 'phaser-example',
    dom: {
        createContainer: true
    },
    scene: [ Game, Inventory ]
};

const game = new Phaser.Game(config);
