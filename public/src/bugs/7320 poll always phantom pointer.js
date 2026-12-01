//  #7320: With setPollAlways, the pointers that haven't been used, such as the spare touch pointer,
//  or the mouse on a touch device, used to emit over and out events for Game Objects at 0x0.
//  The sprite should only turn red when you move the mouse over it.

class Example extends Phaser.Scene
{
    overCount = 0;

    preload ()
    {
        this.load.image('eye', 'assets/pics/lance-overdose-loader-eye.png');
    }

    create ()
    {
        this.input.setPollAlways();

        const sprite = this.add.sprite(0, 0, 'eye').setInteractive();

        const text = this.add.text(400, 300, 'over events: 0').setOrigin(0.5);

        this.input.on('gameobjectover', (pointer, gameObject) =>
        {
            this.overCount++;

            text.setText(`over events: ${this.overCount} (last from pointer ${pointer.id})`);

            gameObject.setTint(0xff0000);
        });

        this.input.on('gameobjectout', (pointer, gameObject) =>
        {
            gameObject.clearTint();
        });

        this.tweens.add({
            targets: sprite,
            x: 100,
            yoyo: true,
            repeat: -1,
            duration: 500
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
