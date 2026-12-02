class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/cavern1.png');
        this.load.spritesheet('player', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('crate', 'assets/sprites/crate32.png');
        this.load.image('mine', 'assets/sprites/mine.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.image('gem', 'assets/sprites/gem.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x8a6d62);

        //  Main dungeon chamber + hidden treasure alcove behind the brick wall
        this.add.rectangle(400, 315, 720, 340, 0x16121b, 0.86).setStrokeStyle(4, 0x574c5c);
        this.add.rectangle(400, 470, 720, 36, 0x3b2f3d).setStrokeStyle(2, 0x78677a);

        //  Secret alcove glow & hidden treasures on the right (x: 525..755)
        this.secretGlow = this.add.rectangle(640, 315, 224, 326, 0xfbbf24, 0.14).setAlpha(0);
        this.treasures = [
            this.add.image(595, 422, 'diamond').setScale(1.35).setDepth(3),
            this.add.image(655, 385, 'star').setScale(0.65).setDepth(3),
            this.add.image(715, 422, 'gem').setScale(0.58).setDepth(3),
            this.add.image(650, 428, 'diamond').setScale(1.25).setDepth(3)
        ];

        //  Dark shroud concealing the secret area until wall is blasted open
        this.secretVeil = this.add.rectangle(640, 315, 228, 332, 0x0c0a10, 0.96).setDepth(6);
        this.secretHint = this.add.text(640, 310, '?', {
            fontFamily: 'Arial',
            fontSize: '42px',
            fontStyle: 'bold',
            color: '#475569'
        }).setOrigin(0.5).setDepth(7);

        //  Brick wall separating corridor and secret alcove
        this.wallBricks = [];
        this.crackGfx = this.add.graphics().setDepth(8);
        this.buildWall();

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('player', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });
            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'player', frame: 4 } ],
                frameRate: 20
            });
            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('player', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        this.bomb = this.add.image(442, 434, 'mine').setScale(1.2).setDepth(9).setVisible(false);
        this.player = this.add.sprite(330, 422, 'player', 4).setScale(1.25).setDepth(10);
        this.autoWalkTween = null;
        this.bombTween = null;

        this.boom = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'white' ],
            speed: { min: 70, max: 240 },
            scale: { start: 0.65, end: 0 },
            lifespan: 580,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(15);

        this.secretBanner = this.add.text(640, 200, '★ SECRET AREA\nFOUND! ★', {
            fontFamily: 'Arial',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#fde047',
            align: 'center',
            stroke: '#1b1024',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(14).setAlpha(0);

        //  Header, Reset button & Footer
        this.add.text(400, 26, 'Secret Areas', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#180d14',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.hudText = this.add.text(400, 66, 'Spot the cracked brick wall — plant a bomb to uncover the hidden room!', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#fde047',
            backgroundColor: '#160d18dd',
            padding: { x: 12, y: 4 }
        }).setOrigin(0.5).setDepth(20);

        const resetBtn = this.add.text(768, 26, 'Rebuild Wall', {
            fontFamily: 'Arial',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#6d28d9',
            padding: { x: 10, y: 5 }
        }).setOrigin(1, 0.5).setDepth(20).setInteractive({ useHandCursor: true });

        resetBtn.on('pointerdown', () =>
        {
            this.manual = true;
            this.resetSecret();
        });

        this.add.text(400, 572, 'Arrows / WASD to walk  |  Click or press Space to blast open the cracked secret wall', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#f8fafc',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
        this.manual = false;
        this.broken = false;

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.manual = true;
            this.triggerBomb();
        });
        this.input.on('pointerdown', (ptr) =>
        {
            if (ptr.y < 52) return;
            this.manual = true;
            this.triggerBomb();
        });

        //  Auto-demo: detonate bomb at ~460ms so the secret room bursts open right in time for preview!
        this.runAutoSequence();
    }

    buildWall ()
    {
        for (const b of this.wallBricks) b.sprite.destroy();
        this.wallBricks = [];

        for (let row = 0; row < 10; row++)
        {
            for (let col = 0; col < 2; col++)
            {
                const bx = 482 + col * 32;
                const by = 166 + row * 32;
                const isBreakable = row >= 6;
                const sp = this.add.image(bx, by, 'crate')
                    .setTint(isBreakable ? 0x9a7b66 : 0x5c5468)
                    .setDepth(7);
                this.wallBricks.push({ sprite: sp, isBreakable, bx, by });
            }
        }

        //  Draw subtle fracture cracks on the bombable bricks
        this.crackGfx.clear();
        this.crackGfx.lineStyle(2.5, 0xfbbf24, 0.8);
        this.crackGfx.beginPath();
        this.crackGfx.moveTo(474, 368);
        this.crackGfx.lineTo(492, 386);
        this.crackGfx.lineTo(482, 412);
        this.crackGfx.lineTo(506, 434);
        this.crackGfx.strokePath();
        this.crackGfx.lineBetween(492, 386, 514, 396);
    }

    resetSecret ()
    {
        if (this.autoWalkTween)
        {
            this.autoWalkTween.stop();
            this.autoWalkTween = null;
        }
        if (this.bombTween)
        {
            this.bombTween.stop();
            this.bombTween = null;
        }
        this.broken = false;
        this.bomb.setVisible(false);
        this.secretVeil.setAlpha(0.96);
        this.secretHint.setAlpha(1);
        this.secretGlow.setAlpha(0);
        this.secretBanner.setAlpha(0);
        this.player.setPosition(330, 422);
        this.player.anims.play('dude-turn', true);
        this.hudText.setText('Spot the cracked brick wall — plant a bomb to uncover the hidden room!').setColor('#fde047');
        this.buildWall();
    }

    triggerBomb ()
    {
        if (this.broken || this.bomb.visible) return;
        this.bomb.setVisible(true).setScale(1.1);
        this.bombTween = this.tweens.add({
            targets: this.bomb,
            scale: 1.5,
            duration: 95,
            yoyo: true,
            repeat: 1,
            onComplete: () =>
            {
                this.bombTween = null;
                this.blastWall();
            }
        });
    }

    blastWall ()
    {
        this.bomb.setVisible(false);
        this.broken = true;
        this.crackGfx.clear();
        this.cameras.main.shake(180, 0.008);
        this.boom.explode(28, 496, 405);

        for (const b of this.wallBricks)
        {
            if (b.isBreakable)
            {
                this.tweens.add({
                    targets: b.sprite,
                    x: b.bx + Phaser.Math.Between(-90, 110),
                    y: b.by + Phaser.Math.Between(-110, 40),
                    angle: Phaser.Math.Between(-180, 180),
                    alpha: 0,
                    duration: 460,
                    ease: 'Quad.Out'
                });
            }
        }

        this.tweens.add({ targets: [ this.secretVeil, this.secretHint ], alpha: 0, duration: 220 });
        this.tweens.add({ targets: [ this.secretGlow, this.secretBanner ], alpha: 1, duration: 260 });
        this.hudText.setText('SECRET DISCOVERED! Cracked wall blasted open to reveal hidden treasure!').setColor('#4ade80');
    }

    runAutoSequence ()
    {
        this.triggerBomb();
        this.time.delayedCall(460, () =>
        {
            if (!this.manual)
            {
                this.player.anims.play('dude-right', true);
                this.autoWalkTween = this.tweens.add({
                    targets: this.player,
                    x: 565,
                    duration: 800,
                    ease: 'Sine.InOut',
                    onComplete: () =>
                    {
                        this.autoWalkTween = null;
                        this.player.anims.play('dude-turn', true);
                    }
                });
            }
        });
        this.time.delayedCall(3800, () =>
        {
            if (!this.manual)
            {
                this.resetSecret();
                this.runAutoSequence();
            }
        });
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        let vx = 0;
        if (this.cursors.left.isDown || this.wasd.A.isDown) vx = -1;
        else if (this.cursors.right.isDown || this.wasd.D.isDown) vx = 1;

        if (vx !== 0)
        {
            this.manual = true;
            if (this.autoWalkTween)
            {
                this.autoWalkTween.stop();
                this.autoWalkTween = null;
            }
            const maxX = this.broken ? 720 : 445;
            this.player.x = Phaser.Math.Clamp(this.player.x + vx * 240 * dt, 70, maxX);
            this.player.anims.play(vx < 0 ? 'dude-left' : 'dude-right', true);
        }
        else if (this.manual)
        {
            this.player.anims.play('dude-turn', true);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#181018',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
