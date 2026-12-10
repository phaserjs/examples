export default class Game extends Phaser.Scene
{
    constructor ()
    {
        super('Game');
    }

    init ()
    {
        this.score = 0;

        this.speed = 300;
        this.lazerSpeed = 100;
    }

    create ()
    {
        this.add.image(0, 0, 'background').setOrigin(0);

        //  The stars that pulse and explode, and the lazers they leave behind
        this.stars = this.add.group();

        this.lazers = this.physics.add.group();

        //  The one star you can pick up. Everything from here on has a depth of 1,
        //  so the stars and lazers made during play go underneath it.
        this.star = this.physics.add.image(200, 200, 'star', 0).setDepth(1);

        //  One particle for every pixel of an exploding star, tinted to match it
        this.starData = this.registry.get('starData');

        this.emitter = this.add.particles(0, 0, 'pixel', {
            speedX: { min: -200, max: 200 },
            speedY: { min: -200, max: 200 },
            alpha: { start: 1, end: 0.4 },
            lifespan: 3000,
            emitting: false
        }).setDepth(1);

        this.player = this.physics.add.image(400, 300, 'player').setDepth(1);

        this.scoreText = this.add.bitmapText(16, 0, 'fat-and-tiny', 'SCORE: 0', 32).setTint(0xff0000).setDepth(1);

        this.cursors = this.input.keyboard.createCursorKeys();

        this.physics.add.overlap(this.player, this.star, this.pickUpStar, null, this);

        this.physics.add.overlap(this.player, this.lazers, this.hitLazer, null, this);

        //  Press D to toggle the physics debug display
        this.input.keyboard.addKey('D').on('down', this.toggleDebug, this);
    }

    toggleDebug ()
    {
        const world = this.physics.world;

        if (!world.debugGraphic)
        {
            world.createDebugGraphic();
        }
        else
        {
            world.drawDebug = !world.drawDebug;
            world.debugGraphic.clear();
        }
    }

    update ()
    {
        const player = this.player;
        const cursors = this.cursors;

        player.setVelocity(0);

        if (cursors.left.isDown)
        {
            player.setVelocityX(-this.speed);
        }
        else if (cursors.right.isDown)
        {
            player.setVelocityX(this.speed);
        }

        if (cursors.up.isDown)
        {
            player.setVelocityY(-this.speed);
        }
        else if (cursors.down.isDown)
        {
            player.setVelocityY(this.speed);
        }

        //  Off one edge and back on the opposite one
        this.physics.world.wrap(player, 16);
        this.physics.world.wrap(this.lazers, 32);
    }

    placeStar ()
    {
        this.star.x = Phaser.Math.Between(32, 768);
        this.star.y = Phaser.Math.Between(32, 568);
    }

    pickUpStar (player, star)
    {
        //  Drop a star into the same place and start it pulsing
        const pulse = this.stars.get(star.x, star.y, 'star', 0);

        pulse.setActive(true).setVisible(true);

        this.pulseStar(pulse, 600);

        this.score += 100;

        this.scoreText.setText('SCORE: ' + this.score);

        this.placeStar();
    }

    pulseStar (star, speed)
    {
        speed -= 100;

        //  Scale up to 2 and back down, then do it again a little faster, until it explodes
        this.tweens.add({
            targets: star,
            scale: 2,
            duration: speed,
            ease: 'Sine.easeInOut',
            yoyo: true,
            onComplete: () =>
            {
                if (speed === 100)
                {
                    this.explodeStar(star);
                }
                else
                {
                    this.pulseStar(star, speed);
                }
            }
        });
    }

    explodeStar (star)
    {
        //  The middle of the star's top-left pixel is 11 pixels up and left of its centre
        this.generateBitmapParticle(star.x - 11, star.y - 11);

        //  Left moving lazer
        let lazer = this.lazers.create(star.x, star.y, 'lazerH', 0);
        lazer.setVelocityX(-this.lazerSpeed);

        //  Right moving lazer
        lazer = this.lazers.create(star.x, star.y, 'lazerH', 1);
        lazer.setVelocityX(this.lazerSpeed);

        //  Up moving lazer
        lazer = this.lazers.create(star.x, star.y, 'lazerV', 0);
        lazer.setVelocityY(-this.lazerSpeed);

        //  Down moving lazer
        lazer = this.lazers.create(star.x, star.y, 'lazerV', 1);
        lazer.setVelocityY(this.lazerSpeed);

        //  Free the star up for the next pick up
        this.stars.killAndHide(star);
    }

    generateBitmapParticle (x, y)
    {
        //  Place the particles down exactly where the star sprite pixels are
        for (const pixel of this.starData)
        {
            const particle = this.emitter.emitParticleAt(x + pixel.x, y + pixel.y, 1);

            particle.tint = pixel.c;
        }
    }

    hitLazer (player, lazer)
    {
        const cloneH = this.add.image(player.x, player.y, 'player').setDepth(1);
        const cloneV = this.add.image(player.x, player.y, 'player').setDepth(1);

        lazer.disableBody(true, true);
        player.disableBody(true, true);

        //  Stretch one clone very tall and thin, and the other very wide and flat, then fade both out
        this.tweens.add({
            targets: cloneV,
            scaleX: 0.1,
            scaleY: 30,
            duration: 500,
            ease: 'Expo.easeOut'
        });

        this.tweens.add({
            targets: cloneH,
            scaleX: 30,
            scaleY: 0.1,
            duration: 500,
            ease: 'Expo.easeOut'
        });

        this.tweens.add({
            targets: [ cloneH, cloneV ],
            alpha: 0,
            duration: 250,
            delay: 250,
            ease: 'Linear'
        });

        //  Start the Game Over timer
        this.time.delayedCall(3000, this.gameOver, [], this);
    }

    gameOver ()
    {
        this.scene.start('MainMenu');
    }
}
