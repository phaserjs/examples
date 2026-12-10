//  Arcade Physics sets a Body's facing to one of these as it moves
const { FACING_UP, FACING_DOWN, FACING_LEFT, FACING_RIGHT } = Phaser.Physics.Arcade;

export default class Game extends Phaser.Scene
{
    constructor ()
    {
        super('Game');
    }

    init ()
    {
        this.score = 0;

        this.wormSpeed = 100;
        this.wormReleaseRate = 1500;

        this.windMax = 0;
    }

    create ()
    {
        this.add.image(0, 0, 'undersea').setOrigin(0);
        this.add.image(0, 0, 'back').setOrigin(0);

        //  Two layers of bubbles rise from the bottom of the screen. Each new bubble asks
        //  for its horizontal speed as it's emitted, so it always gets the current wind
        this.emitterBack = this.add.particles(400, 600, 'bubble1', {
            x: { min: -400, max: 400 },
            speedX: { onEmit: () => Phaser.Math.Between(this.windMax - 20, this.windMax) },
            speedY: { min: -100, max: -20 },
            alpha: { min: 0.1, max: 0.8 },
            lifespan: 10000,
            frequency: 40,
            maxParticles: 256
        });

        this.emitterFront = this.add.particles(400, 600, 'bubble2', {
            x: { min: -400, max: 400 },
            speedX: { onEmit: () => Phaser.Math.Between(this.windMax - 20, this.windMax) },
            speedY: { min: -150, max: -50 },
            alpha: { min: 0.1, max: 0.8 },
            lifespan: 8000,
            frequency: 80,
            maxParticles: 256
        });

        //  The worms and hooks are drawn inside this Layer. It keeps them behind the fish and the rocks,
        //  and its alpha applies to everything in it
        this.bait = this.add.layer().setAlpha(0.8);

        //  As a group creates a new member, it's moved into the Layer
        this.worms = this.physics.add.group({ createCallback: (worm) => this.bait.add(worm) });
        this.hooks = this.physics.add.group({ createCallback: (hook) => this.bait.add(hook) });

        //  The fish stays in the middle of the screen. Its texture faces right, so it can eat what swims left
        this.player = this.physics.add.sprite(400, 300, 'fish');
        this.player.setBodySize(16, 16);
        this.player.eating = FACING_LEFT;

        this.add.image(0, 0, 'cave').setOrigin(0);

        this.scoreText = this.add.bitmapText(16, 0, 'fat-and-tiny', 'SCORE: 0', 32).setTint(0xff0000);

        this.cursors = this.input.keyboard.createCursorKeys();

        this.cursors.left.on('down', this.faceLeft, this);
        this.cursors.right.on('down', this.faceRight, this);
        this.cursors.up.on('down', this.faceUp, this);
        this.cursors.down.on('down', this.faceDown, this);

        //  Every physics step, test the fish against each worm and each hook
        this.physics.add.overlap(this.player, this.worms, this.checkWorm, null, this);
        this.physics.add.overlap(this.player, this.hooks, this.checkHook, null, this);

        this.releaseItem();
        this.changeWindDirection();

        //  Press P to pause and resume the game
        this.input.keyboard.addKey('P').on('down', this.togglePause, this);

        //  Press D to toggle the debug display: the physics bodies, and how many bubbles are alive
        this.input.keyboard.addKey('D').on('down', this.toggleDebug, this);

        this.physics.world.createDebugGraphic();
        this.physics.world.drawDebug = false;

        this.debugText = this.add.text(600, 20, '', { fontFamily: 'Courier', fontSize: '14px', lineSpacing: 18 }).setVisible(false);
    }

    togglePause ()
    {
        //  A paused game doesn't update or render, but the keyboard still works, which is how P resumes it
        if (this.game.isPaused)
        {
            this.game.resume();
        }
        else
        {
            this.game.pause();
        }
    }

    toggleDebug ()
    {
        const world = this.physics.world;

        world.drawDebug = !world.drawDebug;

        //  The World stops drawing the bodies, but leaves the last ones it drew, so clear them
        world.debugGraphic.clear();

        this.debugText.setVisible(world.drawDebug);
    }

    update ()
    {
        if (this.debugText.visible)
        {
            this.debugText.setText([
                'emitterBack: ' + this.emitterBack.getAliveParticleCount(),
                'emitterFront: ' + this.emitterFront.getAliveParticleCount()
            ]);
        }
    }

    checkWorm (fish, worm)
    {
        if (fish.eating === worm.body.facing)
        {
            this.addScore(10);
            worm.disableBody(true, true);
        }
        else
        {
            this.killPlayer();
        }
    }

    checkHook (fish, hook)
    {
        if (fish.eating !== hook.body.facing)
        {
            this.addScore(100);
            hook.disableBody(true, true);
        }
        else
        {
            this.killPlayer();
        }
    }

    killPlayer ()
    {
        //  The bones take the fish's place, facing the same way, and sink out of sight
        const bones = this.add.image(this.player.x, this.player.y, 'bones');

        bones.setAngle(this.player.angle).setFlipX(this.player.flipX);

        this.tweens.add({ targets: bones, y: 500, alpha: 0, duration: 3000 });

        this.player.disableBody(true, true);

        this.time.delayedCall(3000, this.gameOver, [], this);
    }

    addScore (amount)
    {
        this.score += amount;
        this.scoreText.setText('SCORE: ' + this.score);
    }

    faceLeft ()
    {
        this.player.setAngle(0).setFlipX(true);
        this.player.eating = FACING_RIGHT;
    }

    faceRight ()
    {
        this.player.setAngle(0).setFlipX(false);
        this.player.eating = FACING_LEFT;
    }

    faceUp ()
    {
        this.player.setAngle(270).setFlipX(false);
        this.player.eating = FACING_DOWN;
    }

    faceDown ()
    {
        this.player.setAngle(90).setFlipX(false);
        this.player.eating = FACING_UP;
    }

    releaseItem ()
    {
        let item;

        //  A 20% chance of a hook, otherwise a worm
        if (Phaser.Math.Between(1, 100) <= 20)
        {
            item = this.hooks.get(0, 0, 'hook');
        }
        else
        {
            //  A worm from the pool keeps its old texture, so pick one of the two every time
            item = this.worms.get(0, 0, 'worm1').setTexture('worm' + Phaser.Math.Between(1, 2));
        }

        //  Which side it swims in from. enableBody brings back a member that was eaten or dodged
        const direction = Phaser.Math.Between(1, 4);

        if (direction === 1)
        {
            //  From the left
            item.enableBody(true, 116, 300, true, true).setVelocity(this.wormSpeed, 0);
        }
        else if (direction === 2)
        {
            //  From the right
            item.enableBody(true, 716, 300, true, true).setVelocity(-this.wormSpeed, 0);
        }
        else if (direction === 3)
        {
            //  From the bottom
            item.enableBody(true, 400, 616, true, true).setVelocity(0, -this.wormSpeed);
        }
        else
        {
            //  From the top
            item.enableBody(true, 400, -16, true, true).setVelocity(0, this.wormSpeed);
        }

        this.time.delayedCall(this.wormReleaseRate, this.releaseItem, [], this);

        if (this.wormReleaseRate > 250)
        {
            this.wormReleaseRate -= 20;
        }

        if (this.wormSpeed < 300)
        {
            this.wormSpeed += 5;
        }
    }

    changeWindDirection ()
    {
        const multi = Math.floor((this.windMax + 200) / 4);

        this.windMax += Phaser.Math.Between(0, 100) - multi;

        if (this.windMax > 200)
        {
            this.windMax = 150;
        }
        else if (this.windMax < -200)
        {
            this.windMax = -150;
        }

        //  New bubbles read windMax as they're emitted. These are the ones already in the water
        this.emitterBack.forEachAlive(this.setParticleXSpeed, this);
        this.emitterFront.forEachAlive(this.setParticleXSpeed, this);

        const delay = Phaser.Math.Between(2, 6) * 1000;

        this.time.delayedCall(delay, this.changeWindDirection, [], this);
    }

    setParticleXSpeed (particle)
    {
        particle.velocityX = this.windMax - Phaser.Math.Between(0, 30);
    }

    gameOver ()
    {
        this.scene.start('MainMenu');
    }
}
