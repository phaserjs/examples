//  #6929: Destroying a large number of animated sprites should be fast.
//  Each sprite used to remove its own listener from the Animation Manager when destroyed,
//  which took longer for every sprite, so 20,000 sprites took most of a second.
//  Click to destroy all of the sprites, and make them again. Press R to remove the animation,
//  which should stop every sprite on its first frame.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.spritesheet('mummy', 'assets/sprites/metalslug_mummy37x45.png', { frameWidth: 37, frameHeight: 45 });
    }

    create ()
    {
        this.sprites = [];

        this.info = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff', backgroundColor: '#000000' }).setDepth(1);

        this.makeSprites();

        this.input.on('pointerdown', () =>
        {
            const start = performance.now();

            this.sprites.forEach(sprite => sprite.destroy());

            const time = performance.now() - start;

            this.sprites = [];

            this.makeSprites();

            this.showInfo(`Destroyed 20000 sprites in ${time.toFixed(1)} ms`);
        });

        this.input.keyboard.on('keydown-R', () =>
        {
            this.anims.remove('walk');

            const playing = this.sprites.filter(sprite => sprite.anims.isPlaying).length;

            this.showInfo(`Removed the animation. Sprites still playing: ${playing}`);
        });

        this.showInfo('');
    }

    makeSprites ()
    {
        if (!this.anims.exists('walk'))
        {
            this.anims.create({
                key: 'walk',
                frames: this.anims.generateFrameNumbers('mummy'),
                frameRate: 16,
                repeat: -1
            });
        }

        for (let i = 0; i < 20000; i++)
        {
            const sprite = this.add.sprite(Phaser.Math.Between(0, 800), Phaser.Math.Between(40, 600), 'mummy');

            sprite.play({ key: 'walk', startFrame: Phaser.Math.Between(0, 17) });

            this.sprites.push(sprite);
        }
    }

    showInfo (message)
    {
        this.info.setText([
            'Click to destroy all 20000 sprites and make them again.',
            'Press R to remove the animation.',
            message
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
