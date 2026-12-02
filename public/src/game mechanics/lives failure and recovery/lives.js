class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky4.png');
        this.load.spritesheet('player', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Title
        this.add.text(400, 28, 'Lives', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#0f172a',
            strokeThickness: 5
        }).setOrigin(0.5);

        //  Ground ledges flanking a deadly lava pit (x: 410..560)
        this.platforms = this.physics.add.staticGroup();
        this.createLedge(205, 480, 410, 120);
        this.createLedge(680, 480, 240, 120);

        //  Glowing hazard pit at the bottom of the gap
        const pitGfx = this.add.graphics();
        pitGfx.fillStyle(0x1f0a10, 0.92);
        pitGfx.fillRect(410, 420, 150, 180);
        pitGfx.fillStyle(0xef4444, 0.85);
        pitGfx.fillRect(410, 524, 150, 76);
        pitGfx.fillStyle(0xf97316, 0.9);
        for (let sx = 414; sx < 556; sx += 18)
        {
            pitGfx.fillTriangle(sx, 526, sx + 9, 506, sx + 18, 526);
        }

        //  Rising lava embers inside the pit
        this.add.particles(485, 522, 'flares', {
            frame: [ 'red', 'yellow' ],
            x: { min: -64, max: 64 },
            speedY: { min: -70, max: -25 },
            lifespan: 900,
            scale: { start: 0.28, end: 0 },
            frequency: 90,
            blendMode: 'ADD'
        });

        this.burst = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'white' ],
            speed: { min: 90, max: 240 },
            lifespan: 500,
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Safe goal star across the pit
        this.goalStar = this.physics.add.staticImage(710, 384, 'star').setScale(0.45);
        this.goalStar.refreshBody();
        this.tweens.add({ targets: this.goalStar, y: 374, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        //  HUD: Fixed stock of 3 lives in top-left panel
        this.add.rectangle(148, 86, 250, 62, 0x0f172a, 0.82).setStrokeStyle(2, 0x38bdf8, 0.7);
        this.add.text(44, 64, 'LIVES', { font: 'bold 13px Arial', fill: '#94a3b8' });

        this.maxLives = 3;
        this.lives = 3;
        this.lifeIcons = [];
        for (let i = 0; i < this.maxLives; i++)
        {
            const slotX = 128 + i * 44;
            this.add.circle(slotX, 88, 17, 0x1e293b, 0.95).setStrokeStyle(1.5, 0x475569);
            const icon = this.add.image(slotX, 88, 'player', 4).setScale(0.58);
            this.lifeIcons.push(icon);
        }

        this.statusText = this.add.text(400, 86, '3 TRIES REMAINING', {
            font: 'bold 18px Arial',
            fill: '#fef08a',
            stroke: '#0f172a',
            strokeThickness: 4
        }).setOrigin(0.5);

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

        //  Player with Arcade Physics
        this.player = this.physics.add.sprite(240, 380, 'player', 4).setScale(1.2);
        this.player.setCollideWorldBounds(true);
        this.physics.add.collider(this.player, this.platforms);
        this.physics.add.overlap(this.player, this.goalStar, () => this.reachGoal());

        //  Game Over overlay (hidden until 0 lives)
        this.gameOverBox = this.add.container(400, 270).setVisible(false).setDepth(20);
        const goBg = this.add.rectangle(0, 0, 370, 150, 0x0f172a, 0.94).setStrokeStyle(3, 0xef4444);
        const goTitle = this.add.text(0, -34, 'GAME OVER', { font: 'bold 38px Arial', fill: '#f87171' }).setOrigin(0.5);
        const goSub = this.add.text(0, 14, 'All 3 lives lost — the run has ended', { font: '16px Arial', fill: '#cbd5e1' }).setOrigin(0.5);
        const goBtn = this.add.text(0, 48, 'Press R or Click to Try Again', { font: 'bold 15px Arial', fill: '#38bdf8' }).setOrigin(0.5);
        this.gameOverBox.add([ goBg, goTitle, goSub, goBtn ]);

        //  Interactive Restart button in top-right
        this.resetBtn = this.add.rectangle(705, 86, 130, 38, 0x1e293b, 0.88)
            .setStrokeStyle(2, 0x64748b)
            .setInteractive({ useHandCursor: true });
        this.add.text(705, 86, 'Reset Lives', { font: 'bold 14px Arial', fill: '#e2e8f0' }).setOrigin(0.5);
        this.resetBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.resetGame();
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,D');
        this.keyR = this.input.keyboard.addKey('R');
        this.input.keyboard.on('keydown', () =>
        {
            this.autoDemo = false;
        });
        this.input.on('pointerdown', () =>
        {
            if (this.gameOver)
            {
                this.autoDemo = false;
                this.resetGame();
            }
        });

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.82).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'ARROWS to Move  |  SPACE / UP to Jump the Pit  |  R to Reset  (3 fixed tries before Game Over)', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.autoDemo = true;
        this.isDying = false;
        this.gameOver = false;

        //  Start auto-demo plunging straight into the lava pit so "-1 LIFE!" + 2/3 lives + sparks always show clearly
        this.player.setPosition(485, 496);
        this.player.setVelocity(0, 180);
    }

    createLedge (x, y, w, h)
    {
        const rect = this.add.rectangle(x, y, w, h, 0x334155).setStrokeStyle(2, 0x64748b);
        this.add.rectangle(x, y - h / 2 + 8, w, 16, 0x22c55e);
        this.physics.add.existing(rect, true);
        this.platforms.add(rect);
    }

    update ()
    {
        if (Phaser.Input.Keyboard.JustDown(this.keyR))
        {
            this.autoDemo = false;
            this.resetGame();
            return;
        }

        if (this.gameOver || this.isDying)
        {
            return;
        }

        if (this.autoDemo)
        {
            this.player.setVelocityX(190);
            this.player.anims.play('dude-right', true);
        }
        else
        {
            if (this.cursors.left.isDown || this.wasd.A.isDown)
            {
                this.player.setVelocityX(-230);
                this.player.anims.play('dude-left', true);
            }
            else if (this.cursors.right.isDown || this.wasd.D.isDown)
            {
                this.player.setVelocityX(230);
                this.player.anims.play('dude-right', true);
            }
            else
            {
                this.player.setVelocityX(0);
                this.player.anims.play('dude-turn');
            }

            if ((this.cursors.up.isDown || this.wasd.W.isDown || this.cursors.space.isDown) && this.player.body.blocked.down)
            {
                this.player.setVelocityY(-440);
            }
        }

        //  Fell into the hazard pit
        if (this.player.y > 498)
        {
            this.loseLife();
        }
    }

    loseLife ()
    {
        this.isDying = true;
        this.lives = Math.max(0, this.lives - 1);
        this.player.setVelocity(0, 0);
        this.player.body.enable = false;
        this.player.setVisible(false);

        this.burst.explode(22, this.player.x, 505);
        this.cameras.main.shake(150, 0.008);

        //  Dim the lost life icon in the HUD
        const lostIcon = this.lifeIcons[this.lives];
        if (lostIcon)
        {
            this.tweens.add({ targets: lostIcon, alpha: 0.18, scale: 0.45, duration: 280 });
        }

        //  Floating "-1 LIFE" callout above the pit
        const pop = this.add.text(485, 430, '-1 LIFE!', {
            font: 'bold 30px Arial',
            fill: '#f87171',
            stroke: '#0f172a',
            strokeThickness: 6
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: 335, alpha: 0, duration: 1350, ease: 'Sine.easeIn', onComplete: () => pop.destroy() });

        if (this.lives === 0)
        {
            this.gameOver = true;
            this.statusText.setText('0 LIVES LEFT — GAME OVER').setColor('#f87171');
            this.gameOverBox.setVisible(true);

            if (this.autoDemo)
            {
                this.time.delayedCall(2200, () =>
                {
                    if (this.autoDemo)
                    {
                        this.resetGame();
                    }
                });
            }
            return;
        }

        this.statusText.setText(`${this.lives} ${this.lives === 1 ? 'LIFE' : 'LIVES'} REMAINING`).setColor(this.lives === 1 ? '#fb923c' : '#fef08a');

        this.time.delayedCall(850, () =>
        {
            this.player.setPosition(this.autoDemo ? 290 : 120, 380);
            this.player.anims.play('dude-turn');
            this.player.setVisible(true);
            this.player.body.enable = true;
            this.isDying = false;
            this.tweens.add({ targets: this.player, alpha: { from: 0.25, to: 1 }, duration: 120, repeat: 4, yoyo: true });
        });
    }

    reachGoal ()
    {
        if (this.isDying || this.gameOver)
        {
            return;
        }
        this.isDying = true;
        this.burst.explode(20, this.goalStar.x, this.goalStar.y);
        const pop = this.add.text(680, 330, 'CLEARED!', {
            font: 'bold 24px Arial',
            fill: '#4ade80',
            stroke: '#0f172a',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: 270, alpha: 0, duration: 800, onComplete: () => pop.destroy() });

        this.time.delayedCall(600, () =>
        {
            this.player.setPosition(110, 380);
            this.player.setVelocity(0, 0);
            this.isDying = false;
        });
    }

    resetGame ()
    {
        this.lives = this.maxLives;
        this.gameOver = false;
        this.isDying = false;
        this.gameOverBox.setVisible(false);
        this.lifeIcons.forEach((icon) => icon.setAlpha(1).setScale(0.58));
        this.statusText.setText('3 TRIES REMAINING').setColor('#fef08a');
        this.player.setPosition(this.autoDemo ? 310 : 120, 380);
        this.player.setVelocity(0, 0);
        this.player.anims.play('dude-turn');
        this.player.setVisible(true).setAlpha(1);
        this.player.body.enable = true;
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
            gravity: { y: 980 },
            debug: false
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
