class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/cavern1.png');
        this.load.image('platform', 'assets/sprites/platform.png');
        this.load.image('gem', 'assets/sprites/gem.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 520, 800, 160, 0x140e1a, 0.92);
        this.add.rectangle(400, 442, 800, 5, 0x64748b);

        //  Title
        this.add.text(400, 26, 'Hurry-Up Enemy', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Stage platforms (the invincible chaser passes right through them!)
        this.platforms = [
            this.add.image(200, 345, 'platform').setDisplaySize(175, 22),
            this.add.image(445, 278, 'platform').setDisplaySize(175, 22),
            this.add.image(665, 348, 'platform').setDisplaySize(155, 22)
        ];

        //  Collectible gems to clear the stage
        this.gems = [
            this.add.image(200, 308, 'gem').setScale(0.48),
            this.add.image(445, 240, 'gem').setScale(0.48),
            this.add.image(665, 310, 'gem').setScale(0.48)
        ];
        for (const gem of this.gems)
        {
            this.tweens.add({ targets: gem, y: gem.y - 8, duration: 750, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        }

        //  Knight animations
        this.anims.create({
            key: 'run',
            frames: this.anims.generateFrameNames('knight', { prefix: 'run/frame', start: 0, end: 7, zeroPad: 4 }),
            frameRate: 13,
            repeat: -1
        });
        this.anims.create({
            key: 'idle',
            frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });

        //  Player knight
        this.groundY = 442;
        this.player = this.add.sprite(195, this.groundY, 'knight', 'run/frame0000').setOrigin(0.5, 1).setScale(2.2);
        this.player.play('idle');
        this.vy = 0;
        this.onGround = true;

        //  Unbeatable Hurry-Up Chaser (Baron Ghost — phases through walls!)
        this.chaser = this.add.image(690, 220, 'monsters', 'ghost').setScale(0.62);
        this.chaser.setTint(0xff6b81);
        this.chaser.enableFilters();
        this.chaser.filters.external.addGlow(0xff2244, 4, 0, 1, false, 10);

        this.chaserLabel = this.add.text(690, 145, 'INVINCIBLE CHASER', {
            font: 'bold 13px Arial',
            fill: '#fca5a5',
            stroke: '#450a0a',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Trail & hit sparks
        this.trailGfx = this.add.graphics();
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow' ],
            speed: { min: 60, max: 180 },
            lifespan: 450,
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Hurry-Up warning banner & stage timer HUD
        this.timerText = this.add.text(98, 74, 'TIME: 0.0s', {
            font: 'bold 16px Arial',
            fill: '#f87171',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.hurryBanner = this.add.text(400, 74, 'HURRY UP!  BARON APPROACHING!', {
            font: 'bold 19px Arial',
            fill: '#ff4d6d',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);

        const resetBtn = this.add.rectangle(712, 74, 126, 32, 0x1e293b, 0.9)
            .setStrokeStyle(2, 0x64748b)
            .setInteractive({ useHandCursor: true });
        this.add.text(712, 74, 'Reset Stage (R)', { font: 'bold 12px Arial', fill: '#e2e8f0' }).setOrigin(0.5);
        resetBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.resetStage(false);
        });

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'ARROWS to Evade & Collect Gems  |  UP to Jump  |  Click Chaser to Test Immunity  |  R to Reset', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        //  Clicking chaser shows it cannot be killed
        this.chaser.setInteractive({ useHandCursor: true });
        this.chaser.on('pointerdown', () =>
        {
            this.sparks.explode(14, this.chaser.x, this.chaser.y);
            const pop = this.add.text(this.chaser.x, this.chaser.y - 50, 'IMMUNE!', {
                font: 'bold 18px Arial',
                fill: '#fde047',
                stroke: '#000000',
                strokeThickness: 4
            }).setOrigin(0.5);
            this.tweens.add({ targets: pop, y: pop.y - 35, alpha: 0, duration: 750, onComplete: () => pop.destroy() });
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keyR = this.input.keyboard.addKey('R');
        this.input.keyboard.on('keydown', () => { this.autoDemo = false; });

        this.autoDemo = true;
        this.resetStage(true);
    }

    resetStage (startInHurry)
    {
        this.stageTimer = startInHurry ? 0 : 6.0;
        this.hurryActive = startInHurry;
        this.player.setPosition(185, this.groundY).clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        this.vy = 0;
        this.onGround = true;
        this.chaser.setPosition(705, 225).setVisible(startInHurry);
        this.chaserLabel.setVisible(startInHurry);
        this.hurryBanner.setVisible(startInHurry);
        for (const gem of this.gems)
        {
            gem.setVisible(true);
        }
    }

    update (time, delta)
    {
        if (Phaser.Input.Keyboard.JustDown(this.keyR))
        {
            this.autoDemo = false;
            this.resetStage(false);
            return;
        }

        const dt = delta / 1000;

        //  Stage countdown before summoning chaser
        if (!this.hurryActive)
        {
            this.stageTimer = Math.max(0, this.stageTimer - dt);
            this.timerText.setText(`TIME: ${this.stageTimer.toFixed(1)}s`).setColor(this.stageTimer < 2.5 ? '#fbbf24' : '#4ade80');
            if (this.stageTimer <= 0)
            {
                this.hurryActive = true;
                this.chaser.setPosition(760, 180).setVisible(true);
                this.chaserLabel.setVisible(true);
                this.hurryBanner.setVisible(true);
                this.cameras.main.shake(180, 0.006);
            }
        }
        else
        {
            this.timerText.setText('TIME: 0.0s').setColor('#f87171');
            this.hurryBanner.setAlpha(0.55 + Math.abs(Math.sin(time * 0.008)) * 0.45);
        }

        //  Player movement (auto-demo paces nervously until user acts)
        let move = 0;
        if (this.autoDemo)
        {
            move = Math.sin(time * 0.0024) > 0 ? 0.55 : -0.55;
        }
        else
        {
            if (this.cursors.left.isDown)
            {
                move = -1;
            }
            else if (this.cursors.right.isDown)
            {
                move = 1;
            }
            if ((this.cursors.up.isDown || this.cursors.space.isDown) && this.onGround)
            {
                this.vy = -540;
                this.onGround = false;
            }
        }

        if (Math.abs(move) > 0.1)
        {
            this.player.x = Phaser.Math.Clamp(this.player.x + move * 215 * dt, 45, 755);
            this.player.setFlipX(move < 0);
            this.player.play('run', true);
        }
        else
        {
            this.player.play('idle', true);
        }

        //  Gravity & one-way platform landing
        const prevY = this.player.y;
        this.vy += 1280 * dt;
        this.player.y += this.vy * dt;
        this.onGround = false;

        if (this.vy >= 0)
        {
            for (const p of this.platforms)
            {
                const top = p.y - 8;
                if (Math.abs(this.player.x - p.x) < p.displayWidth * 0.5 && prevY <= top + 4 && this.player.y >= top)
                {
                    this.player.y = top;
                    this.vy = 0;
                    this.onGround = true;
                }
            }
        }

        if (this.player.y >= this.groundY)
        {
            this.player.y = this.groundY;
            this.vy = 0;
            this.onGround = true;
        }

        //  Gem collection
        let remaining = 0;
        for (const gem of this.gems)
        {
            if (gem.visible)
            {
                if (Phaser.Math.Distance.Between(this.player.x, this.player.y - 36, gem.x, gem.y) < 38)
                {
                    gem.setVisible(false);
                    this.sparks.explode(14, gem.x, gem.y);
                }
                else
                {
                    remaining++;
                }
            }
        }
        if (remaining === 0)
        {
            this.resetStage(false);
            return;
        }

        //  Chaser relentlessly homes straight through platforms
        this.trailGfx.clear();
        if (this.hurryActive)
        {
            const tx = this.player.x;
            const ty = this.player.y - 36;
            const angle = Phaser.Math.Angle.Between(this.chaser.x, this.chaser.y, tx, ty);
            const speed = this.autoDemo ? 135 : 155;
            this.chaser.x += Math.cos(angle) * speed * dt;
            this.chaser.y += Math.sin(angle) * speed * dt + Math.sin(time * 0.008) * 0.4;
            this.chaser.setFlipX(Math.cos(angle) > 0);
            this.chaserLabel.setPosition(this.chaser.x, this.chaser.y - 62);

            //  Dashed crimson lock-on line
            this.trailGfx.lineStyle(2, 0xff4d6d, 0.55);
            for (let i = 1; i < 12; i += 2)
            {
                const x1 = Phaser.Math.Linear(this.chaser.x, tx, i / 12);
                const y1 = Phaser.Math.Linear(this.chaser.y, ty, i / 12);
                const x2 = Phaser.Math.Linear(this.chaser.x, tx, (i + 1) / 12);
                const y2 = Phaser.Math.Linear(this.chaser.y, ty, (i + 1) / 12);
                this.trailGfx.lineBetween(x1, y1, x2, y2);
            }

            //  Caught by Baron -> knock back & loop
            if (Phaser.Math.Distance.Between(this.chaser.x, this.chaser.y, tx, ty) < 42)
            {
                this.sparks.explode(22, tx, ty);
                this.cameras.main.shake(150, 0.008);
                this.resetStage(true);
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e2e',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
