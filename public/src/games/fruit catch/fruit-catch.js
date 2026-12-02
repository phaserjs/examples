//  Single-file Fruit Catch showcase for Phaser 4.
//  Demonstrates Arcade Physics gravity, trimmed hitboxes, timed spawning with
//  escalating difficulty, dual pointer + keyboard movement, combo scoring,
//  tweened catch feedback, and Phaser 4 ParticleEmitters.

class FruitCatch extends Phaser.Scene
{
    constructor ()
    {
        super('FruitCatch');

        this.basket;
        this.items;
        this.catchEmitter;
        this.bombEmitter;

        this.cursors;
        this.wasd;
        this.startKey;

        this.scoreText;
        this.bestText;
        this.comboText;
        this.livesIcons = [];
        this.overlayGroup;
        this.titleText;
        this.promptText;

        this.score = 0;
        this.bestScore = 0;
        this.lives = 3;
        this.streak = 0;
        this.state = 'title';
        this.nextSpawnTime = 0;
    }

    preload ()
    {
        this.load.setPath('assets/games/fruit-catch/');
        this.load.image('basket', 'basket.png');
        this.load.image('apple', 'apple.png');
        this.load.image('banana', 'banana.png');
        this.load.image('strawberry', 'strawberry.png');
        this.load.image('bomb', 'bomb.png');

        this.load.setPath('assets/');
        this.load.image('meadow', 'sets/background.png');
        this.load.bitmapFont('arcade', 'fonts/bitmap/arcade.png', 'fonts/bitmap/arcade.xml');

        this.load.audio('catch', 'audio/SoundEffects/pickup.wav');
        this.load.audio('boom', 'audio/SoundEffects/explosion.mp3');
        this.load.audio('miss', 'audio/SoundEffects/numkey_wrong.wav');
    }

    create ()
    {
        //  Bright meadow backdrop stretched cleanly to fill the 800x600 canvas
        this.add.image(400, 300, 'meadow').setDisplaySize(800, 600);

        //  Subtle translucent top HUD bar so white/gold arcade text always stays legible
        this.add.rectangle(400, 26, 800, 52, 0x16281c, 0.55).setDepth(9);

        //  Tiny procedural spark texture for catch and bomb particle bursts
        if (!this.textures.exists('confetti'))
        {
            const gfx = this.make.graphics({ add: false });
            gfx.fillStyle(0xffffff, 1);
            gfx.fillCircle(4, 4, 4);
            gfx.generateTexture('confetti', 8, 8);
            gfx.destroy();
        }

        //  Phaser 4 ParticleEmitters triggered on catch / bomb impact
        this.catchEmitter = this.add.particles(0, 0, 'confetti', {
            speed: { min: 60, max: 190 },
            angle: { min: 210, max: 330 },
            scale: { start: 1.1, end: 0 },
            lifespan: 420,
            gravityY: 280,
            tint: [ 0xffee55, 0x66ff88, 0xff6688, 0xffffff ],
            emitting: false
        }).setDepth(8);

        this.bombEmitter = this.add.particles(0, 0, 'confetti', {
            speed: { min: 80, max: 240 },
            angle: { min: 0, max: 360 },
            scale: { start: 1.5, end: 0 },
            lifespan: 500,
            tint: [ 0xff5522, 0xffaa22, 0x333333 ],
            emitting: false
        }).setDepth(8);

        //  Player wicker basket positioned near the bottom edge
        this.basket = this.physics.add.image(400, 536, 'basket');
        this.basket.setImmovable(true);
        this.basket.body.setAllowGravity(false);
        this.basket.setCollideWorldBounds(true);
        this.basket.setDepth(5);

        //  Trim hitbox to the open rim of the basket so catches look natural
        this.basket.body.setSize(68, 28);
        this.basket.body.setOffset(14, 34);

        //  Falling fruits and bombs group
        this.items = this.physics.add.group();

        this.physics.add.overlap(this.basket, this.items, this.onCatchItem, null, this);

        //  Support both keyboard (Arrows / A-D) and smooth mouse/touch dragging
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys({
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D
        });
        this.startKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

        this.input.on('pointermove', (pointer) =>
        {
            if (this.state === 'playing')
            {
                this.basket.x = Phaser.Math.Clamp(pointer.x, 48, 752);
            }
        });

        this.input.on('pointerdown', () =>
        {
            if (this.state === 'title' || this.state === 'gameover')
            {
                this.startGame();
            }
        });

        //  HUD text and life icons (3 miniature apples)
        this.scoreText = this.add.bitmapText(20, 14, 'arcade', 'SCORE 0', 18).setDepth(10);
        this.bestText = this.add.bitmapText(400, 14, 'arcade', 'BEST 0', 18)
            .setOrigin(0.5, 0)
            .setTint(0xffdd55)
            .setDepth(10);
        this.comboText = this.add.bitmapText(400, 62, 'arcade', '', 16)
            .setOrigin(0.5, 0)
            .setTint(0xffee44)
            .setDepth(10);

        for (let i = 0; i < 3; i++)
        {
            const icon = this.add.image(766 - (i * 34), 26, 'apple').setScale(0.52).setDepth(10);
            this.livesIcons.push(icon);
        }

        //  Title / Game Over card overlay
        const card = this.add.rectangle(400, 290, 560, 270, 0x16281c, 0.84)
            .setStrokeStyle(3, 0xffdd55)
            .setDepth(19);

        this.titleText = this.add.bitmapText(400, 212, 'arcade', 'FRUIT CATCH', 38)
            .setOrigin(0.5)
            .setTint(0xffdd55)
            .setDepth(20);

        this.promptText = this.add.bitmapText(
            400,
            316,
            'arcade',
            'CATCH FALLING FRUITS\nAVOID THE BOMBS\n\nMOUSE OR ARROWS TO MOVE\nCLICK OR PRESS SPACE',
            14
        )
            .setOrigin(0.5)
            .setCenterAlign()
            .setDepth(20);

        this.overlayGroup = [ card, this.titleText, this.promptText ];
    }

    startGame ()
    {
        this.score = 0;
        this.lives = 3;
        this.streak = 0;
        this.state = 'playing';

        this.scoreText.setText('SCORE 0');
        this.comboText.setText('');
        this.updateLifeIcons();

        //  Clear any leftovers from a previous round
        this.items.clear(true, true);
        this.basket.setPosition(400, 536);

        for (const obj of this.overlayGroup)
        {
            obj.setVisible(false);
        }

        this.nextSpawnTime = this.time.now + 400;
    }

    spawnFallingItem ()
    {
        //  Ramp bomb chance gently from 16% up to 30% as score climbs
        const difficulty = Math.min(this.score / 800, 1);
        const bombChance = 0.16 + (difficulty * 0.14);

        let spec;

        if (Math.random() < bombChance)
        {
            spec = { key: 'bomb', isBomb: true, points: 0, speed: 120 + (difficulty * 110) };
        }
        else
        {
            //  Three fruit tiers: higher points fall slightly faster
            const fruits = [
                { key: 'apple', isBomb: false, points: 10, speed: 75 + (difficulty * 90) },
                { key: 'banana', isBomb: false, points: 20, speed: 105 + (difficulty * 105) },
                { key: 'strawberry', isBomb: false, points: 30, speed: 135 + (difficulty * 115) }
            ];
            spec = Phaser.Utils.Array.GetRandom(fruits);
        }

        const x = Phaser.Math.Between(52, 748);
        const item = this.items.create(x, -32, spec.key);

        item.setData('isBomb', spec.isBomb);
        item.setData('points', spec.points);
        item.setVelocityY(spec.speed);
        item.setAngularVelocity(Phaser.Math.Between(-90, 90));
        item.body.setCircle(20, 8, 8);
        item.setDepth(4);
    }

    onCatchItem (basket, item)
    {
        if (!item.active || this.state !== 'playing')
        {
            return;
        }

        const isBomb = item.getData('isBomb');
        const points = item.getData('points');
        const ix = item.x;
        const iy = item.y;

        item.destroy();

        if (isBomb)
        {
            this.streak = 0;
            this.comboText.setText('');
            this.bombEmitter.explode(22, ix, iy);
            this.cameras.main.shake(220, 0.014);
            this.sound.play('boom', { volume: 0.5 });

            //  Brief red flash on the basket using Phaser 4 TintModes
            this.basket.setTint(0xff4444).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(140, () => this.basket.clearTint());

            this.showPopup(ix, iy - 16, 'BOOM!', 0xff5544);
            this.loseLife();
            return;
        }

        //  Build streak multiplier: x1 -> x2 (5) -> x3 (10) -> x4 (15+)
        this.streak++;
        const multiplier = Math.min(1 + Math.floor(this.streak / 5), 4);
        const gained = points * multiplier;

        this.score += gained;
        this.scoreText.setText('SCORE ' + this.score);

        if (this.score > this.bestScore)
        {
            this.bestScore = this.score;
            this.bestText.setText('BEST ' + this.bestScore);
        }

        this.comboText.setText(multiplier > 1 ? 'COMBO X' + multiplier + '!' : '');

        this.catchEmitter.explode(12, ix, iy);
        this.sound.play('catch', { volume: 0.4, detune: Math.min(this.streak * 30, 400) });

        //  Bouncy squash-and-stretch catch reaction on the basket
        this.tweens.killTweensOf(this.basket);
        this.basket.setScale(1.16, 0.86);
        this.tweens.add({
            targets: this.basket,
            scaleX: 1,
            scaleY: 1,
            duration: 180,
            ease: 'Back.easeOut'
        });

        this.showPopup(ix, iy - 16, '+' + gained, multiplier > 1 ? 0xffee44 : 0xffffff);
    }

    loseLife ()
    {
        this.lives--;
        this.updateLifeIcons();

        if (this.lives <= 0)
        {
            this.state = 'gameover';
            this.items.clear(true, true);

            this.titleText.setText('GAME OVER').setTint(0xff5555);
            this.promptText.setText(
                'FINAL SCORE ' + this.score +
                '\nBEST SCORE ' + this.bestScore +
                '\n\nCLICK OR PRESS SPACE'
            );

            for (const obj of this.overlayGroup)
            {
                obj.setVisible(true);
            }
        }
    }

    showPopup (x, y, label, tint)
    {
        const text = this.add.bitmapText(x, y, 'arcade', label, 16)
            .setOrigin(0.5)
            .setTint(tint)
            .setDepth(15);

        this.tweens.add({
            targets: text,
            y: y - 42,
            alpha: 0,
            duration: 650,
            ease: 'Quad.easeOut',
            onComplete: () => text.destroy()
        });
    }

    updateLifeIcons ()
    {
        for (let i = 0; i < this.livesIcons.length; i++)
        {
            this.livesIcons[i].setAlpha(i < this.lives ? 1 : 0.2);
        }
    }

    update (time, delta)
    {
        if (this.state !== 'playing')
        {
            if (Phaser.Input.Keyboard.JustDown(this.startKey))
            {
                this.startGame();
            }

            return;
        }

        //  Smooth keyboard basket movement alongside pointer support
        const dt = delta / 1000;
        const moveSpeed = 480;

        if (this.cursors.left.isDown || this.wasd.left.isDown)
        {
            this.basket.x = Phaser.Math.Clamp(this.basket.x - (moveSpeed * dt), 48, 752);
        }
        else if (this.cursors.right.isDown || this.wasd.right.isDown)
        {
            this.basket.x = Phaser.Math.Clamp(this.basket.x + (moveSpeed * dt), 48, 752);
        }

        //  Spawn falling items at an accelerating cadence
        if (time >= this.nextSpawnTime)
        {
            this.spawnFallingItem();
            const difficulty = Math.min(this.score / 800, 1);
            const delay = Math.round(980 - (difficulty * 460));
            this.nextSpawnTime = time + Phaser.Math.Between(delay - 120, delay + 120);
        }

        //  Check for missed fruits hitting the ground (Group.children is a native Set in Phaser 4)
        this.items.children.forEach((item) =>
        {
            if (!item.active || item.y <= 625)
            {
                return;
            }

            const isBomb = item.getData('isBomb');
            const ix = item.x;
            item.destroy();

            //  Letting a bomb fall past is safe; missing a fruit breaks your streak and costs a life
            if (!isBomb)
            {
                this.streak = 0;
                this.comboText.setText('');
                this.sound.play('miss', { volume: 0.35 });
                this.showPopup(Phaser.Math.Clamp(ix, 60, 740), 565, 'MISS!', 0xff7755);
                this.loseLife();
            }
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#87ceeb',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 260 },
            debug: false
        }
    },
    scene: [ FruitCatch ]
};

const game = new Phaser.Game(config);
