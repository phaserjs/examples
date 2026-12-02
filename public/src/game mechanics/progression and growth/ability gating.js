class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/cavern1.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
        this.load.image('star', 'assets/sprites/star.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 300, 800, 600, 0x0b1120, 0.42);

        this.add.text(400, 26, 'Ability Gating (Metroidvania)', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Solid ground, tall cliff wall, and high gated treasure ledge
        this.platforms = this.physics.add.staticGroup();
        const addStone = (cx, cy, w, h, topTint) =>
        {
            const rect = this.add.rectangle(cx, cy, w, h, 0x334155).setStrokeStyle(3, 0x64748b);
            this.add.rectangle(cx, cy - h / 2 + 5, w - 4, 10, topTint);
            this.physics.add.existing(rect, true);
            this.platforms.add(rect);
        };
        addStone(400, 506, 800, 88, 0x475569);
        addStone(630, 362, 340, 200, 0xfacc15);

        //  Visual jump-height guide lines showing why the cliff requires Double Jump
        const guide = this.add.graphics();
        guide.lineStyle(3, 0xf87171, 0.85);
        guide.lineBetween(275, 360, 456, 360);
        guide.lineStyle(3, 0x4ade80, 0.9);
        guide.lineBetween(275, 240, 466, 240);

        this.add.text(366, 344, '1x JUMP (TOO LOW)', { font: 'bold 14px Arial', fill: '#fca5a5', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
        this.add.text(366, 224, 'DOUBLE JUMP CLEARS LEDGE!', { font: 'bold 14px Arial', fill: '#86efac', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);

        //  High-ledge gated treasure
        this.add.text(630, 148, 'GATED TREASURE AREA', {
            font: 'bold 15px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.treasure = this.add.image(655, 220, 'match3', 'Match3_Icon_19').setDisplaySize(54, 54);
        this.tweens.add({ targets: this.treasure, y: 208, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        //  Collectible Double Jump Ability Relic on the left
        this.relic = this.physics.add.staticImage(125, 424, 'star').setScale(0.52);
        this.relicLabel = this.add.text(125, 372, 'DOUBLE JUMP\nRELIC', {
            font: 'bold 13px Arial',
            fill: '#facc15',
            align: 'center',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Animated knight hero with Arcade Physics
        this.anims.create({
            key: 'k-idle',
            frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });
        this.anims.create({
            key: 'k-run',
            frames: this.anims.generateFrameNames('knight', { prefix: 'run/frame', start: 0, end: 7, zeroPad: 4 }),
            frameRate: 12,
            repeat: -1
        });
        this.anims.create({
            key: 'k-jump',
            frames: this.anims.generateFrameNames('knight', { prefix: 'jump_loop/frame', start: 0, end: 1, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });

        this.hero = this.physics.add.sprite(335, 420, 'knight', 'idle/frame0000').setScale(1.85);
        this.hero.body.setSize(26, 44).setOffset(26, 18);
        this.hero.setCollideWorldBounds(true);
        this.physics.add.collider(this.hero, this.platforms);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white', 'blue' ],
            lifespan: 450,
            speed: { min: 60, max: 180 },
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.hasDoubleJump = false;
        this.jumpsLeft = 1;
        this.statusBanner = this.add.text(400, 82, 'ABILITY LOCKED: Single jump cannot reach the high cliff', {
            font: 'bold 17px Arial',
            fill: '#fca5a5',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.physics.add.overlap(this.hero, this.relic, () => this.unlockDoubleJump());

        //  Toggle button for instant testing
        const toggleBtn = this.add.rectangle(136, 520, 224, 34, 0x1e293b)
            .setStrokeStyle(2, 0xfacc15)
            .setInteractive({ useHandCursor: true });
        this.toggleTxt = this.add.text(136, 520, 'GRANT DOUBLE JUMP', { font: 'bold 13px Arial', fill: '#fde047' }).setOrigin(0.5);
        toggleBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            if (!this.hasDoubleJump)
            {
                this.unlockDoubleJump();
            }
            else
            {
                this.resetDemo();
            }
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.keyboard.on('keydown-SPACE', () => { this.autoDemo = false; this.tryJump(); });
        this.input.keyboard.on('keydown-UP', () => { this.autoDemo = false; this.tryJump(); });

        //  Auto-demo sequence: fail single jump -> grab relic -> double-jump onto cliff!
        this.autoDemo = true;
        this.demoTimer = 0;
        this.time.delayedCall(60, () =>
        {
            if (this.autoDemo)
            {
                this.tryJump();
            }
        });

        this.add.text(400, 568, 'Arrows to Move, SPACE/UP to Jump — collect the Golden Relic to unlock Double Jump & reach the ledge!', {
            font: '14px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);
    }

    unlockDoubleJump ()
    {
        if (this.hasDoubleJump)
        {
            return;
        }
        this.hasDoubleJump = true;
        this.relic.setVisible(false).body.enable = false;
        this.relicLabel.setText('UNLOCKED!').setColor('#4ade80');
        this.sparks.explode(28, 125, 424);
        this.statusBanner.setText('NEW ABILITY: DOUBLE JUMP UNLOCKED!  (Press SPACE mid-air)').setColor('#4ade80');
        this.toggleTxt.setText('RESET GATE PUZZLE');
    }

    resetDemo ()
    {
        this.hasDoubleJump = false;
        this.relic.setVisible(true).body.enable = true;
        this.relicLabel.setText('DOUBLE JUMP\nRELIC').setColor('#facc15');
        this.hero.setPosition(335, 420).setVelocity(0, 0);
        this.statusBanner.setText('ABILITY LOCKED: Single jump cannot reach the high cliff').setColor('#fca5a5');
        this.toggleTxt.setText('GRANT DOUBLE JUMP');
    }

    tryJump ()
    {
        if (this.jumpsLeft <= 0)
        {
            return;
        }
        const isAirJump = !this.hero.body.blocked.down;
        this.hero.setVelocityY(isAirJump ? -460 : -430);
        this.jumpsLeft--;

        if (isAirJump)
        {
            this.sparks.explode(16, this.hero.x, this.hero.y + 24);
            const ring = this.add.ellipse(this.hero.x, this.hero.y + 26, 54, 16, 0xfacc15, 0.5);
            this.tweens.add({ targets: ring, scaleX: 1.8, alpha: 0, duration: 300, onComplete: () => ring.destroy() });
        }
    }

    update (time, delta)
    {
        if (this.hero.body.blocked.down)
        {
            this.jumpsLeft = this.hasDoubleJump ? 2 : 1;
        }

        if (this.cursors.left.isDown || this.cursors.right.isDown)
        {
            this.autoDemo = false;
        }

        if (this.autoDemo)
        {
            this.demoTimer += delta;
            if (this.demoTimer > 1100 && !this.hasDoubleJump)
            {
                this.hero.setVelocityX(-190).setFlipX(true);
            }
            else if (this.hasDoubleJump && this.hero.x < 575)
            {
                this.hero.setVelocityX(205).setFlipX(false);
                if (this.hero.x > 360 && this.hero.x < 405 && this.hero.body.blocked.down)
                {
                    this.tryJump();
                    this.time.delayedCall(280, () =>
                    {
                        if (this.autoDemo && !this.hero.body.blocked.down)
                        {
                            this.tryJump();
                        }
                    });
                }
            }
            else
            {
                this.hero.setVelocityX(0);
            }

            if (this.demoTimer > 6800)
            {
                this.demoTimer = 0;
                this.resetDemo();
            }
        }
        else
        {
            if (this.cursors.left.isDown)
            {
                this.hero.setVelocityX(-220).setFlipX(true);
            }
            else if (this.cursors.right.isDown)
            {
                this.hero.setVelocityX(220).setFlipX(false);
            }
            else
            {
                this.hero.setVelocityX(0);
            }
        }

        if (!this.hero.body.blocked.down)
        {
            this.hero.play('k-jump', true);
        }
        else if (Math.abs(this.hero.body.velocity.x) > 10)
        {
            this.hero.play('k-run', true);
        }
        else
        {
            this.hero.play('k-idle', true);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e2e',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 920 },
            debug: false
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
