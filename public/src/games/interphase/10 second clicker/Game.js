export default class Game extends Phaser.Scene
{
    constructor ()
    {
        super('Game');
    }

    init ()
    {
        this.score = 0;

        //  The colour of the ripples, tweened from aqua blue to alien green over the 10 seconds
        this.colors = { r: 0.1, g: 0.3, b: 0.6 };
    }

    create ()
    {
        this.ripples = this.add.shader({
            name: 'Ripples',
            fragmentKey: 'ripples',
            setupUniforms: (setUniform) =>
            {
                const colors = this.colors;

                setUniform('uTime', this.time.now / 1000);
                setUniform('uColor', [ colors.r, colors.g, colors.b ]);
            }
        }, 400, 300, 800, 600);

        //  The font is 512 pixels tall and drawn at twice that size. The extra 32 pixels
        //  on x balance the space each digit keeps on its right, so the numbers look centred.
        this.timeText = this.add.bitmapText(400 + 32, 128, 'digits', '10', 1024).setOrigin(0.5).setAlpha(0.3);

        this.stars = this.add.group();

        this.target = this.add.image(400, 200, 'sprites', 0).setOrigin(0).setScale(2).setDepth(1);

        this.target.setInteractive();

        this.target.on('pointerdown', this.clickedIt, this);

        //  The alien shakes by jumping to a random spot inside this 6 x 6 rectangle every frame
        this.tremorRect = new Phaser.Geom.Rectangle(this.target.x, this.target.y, 6, 6);

        this.scoreText = this.add.bitmapText(64, 12, 'fat-and-tiny', 'SCORE: 0', 32).setTint(0xffff00).setDepth(1).setVisible(false);

        this.timer = this.time.delayedCall(10000, this.timeUp, [], this);

        //  Start the colours tweening
        this.tweens.add({
            targets: this.colors,
            r: 0.2,
            g: 1.0,
            b: 0.2,
            duration: 10000,
            ease: 'Linear'
        });
    }

    clickedIt (pointer)
    {
        //  Drop a star where you clicked and fade it out
        const flash = this.stars.create(pointer.worldX, pointer.worldY, 'sprites', 1);

        this.tweens.add({
            targets: flash,
            alpha: 0.2,
            duration: 1000,
            ease: 'Linear'
        });

        //  Move the alien, and its tremor rectangle, somewhere new that is fully on screen
        const x = Phaser.Math.Between(0, this.scale.width - this.target.displayWidth);
        const y = Phaser.Math.Between(0, this.scale.height - this.target.displayHeight);

        this.target.setPosition(x, y);

        this.tremorRect.setPosition(x, y);
    }

    update ()
    {
        this.tremorRect.getRandomPoint(this.target);

        if (this.timeText.visible)
        {
            this.timeText.setText(String(10 - Math.floor(this.timer.getElapsedSeconds())));
        }
    }

    timeUp ()
    {
        this.timeText.setVisible(false);

        this.target.disableInteractive();

        const tween = this.tweens.add({
            targets: this.target,
            alpha: 0,
            duration: 1000,
            ease: 'Linear'
        });

        this.scoreText.setVisible(true);

        //  Did they score anything?
        if (this.stars.getLength() > 0)
        {
            tween.once('complete', this.displayStars, this);
        }
        else
        {
            this.time.delayedCall(2000, this.gameOver, [], this);
        }
    }

    displayStars ()
    {
        const stars = this.stars.getChildren();

        stars.forEach((star, i) => this.showStar(star, i, i === stars.length - 1));
    }

    showStar (star, i, lastStar)
    {
        //  Each star waits 250 ms longer than the one before it, so they leave one at a time
        this.tweens.add({
            targets: star,
            alpha: 1,
            duration: 250,
            delay: i * 250,
            ease: 'Linear'
        });

        //  Two different eases on x and y make the star fly in an arc to the score
        this.tweens.add({
            targets: star,
            x: { value: 32, ease: 'Sine.easeIn' },
            y: { value: 32, ease: 'Sine.easeOut' },
            duration: 750,
            delay: (i * 250) + 250,
            onComplete: () => this.addScore(lastStar)
        });
    }

    addScore (lastStar)
    {
        this.score++;

        this.scoreText.setText('SCORE: ' + this.score);

        if (lastStar)
        {
            this.time.delayedCall(2000, this.gameOver, [], this);
        }
    }

    gameOver ()
    {
        if (this.score > this.registry.get('highscore'))
        {
            this.registry.set('highscore', this.score);
        }

        this.scene.start('MainMenu');
    }
}
