class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sceneA', 'assets/skies/sunset.png');
        this.load.image('sceneB', 'assets/skies/spookysky.jpg');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
    }

    create ()
    {
        this.bg = this.add.image(400, 300, 'sceneA');
        this.hero = this.add.sprite(400, 315, 'monsters', 'hero-mage').setScale(1.3);
        this.stateA = true;

        this.add.text(400, 32, 'Phaser 4 Camera Pixelate Transition Effect', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(400, 555, 'Click anywhere to trigger a retro Pixelate-Out -> Swap -> Pixelate-In transition!', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffee88',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Start partially pixelated and animate a retro transition
        this.pixelate = this.cameras.main.filters.internal.addPixelate(14);
        this.busy = false;

        this.input.on('pointerdown', () => this.runTransition());

        this.time.delayedCall(900, () => this.runTransition());
    }

    runTransition ()
    {
        if (this.busy)
        {
            return;
        }
        this.busy = true;

        this.tweens.add({
            targets: this.pixelate,
            amount: { from: 1, to: 32 },
            duration: 500,
            ease: 'Quad.easeIn',
            onComplete: () =>
            {
                this.stateA = !this.stateA;
                this.bg.setTexture(this.stateA ? 'sceneA' : 'sceneB');
                this.hero.setFrame(this.stateA ? 'hero-mage' : 'icegolem');

                this.tweens.add({
                    targets: this.pixelate,
                    amount: { from: 32, to: -1 },
                    duration: 500,
                    ease: 'Quad.easeOut',
                    onComplete: () =>
                    {
                        this.busy = false;
                    }
                });
            }
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120820',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
