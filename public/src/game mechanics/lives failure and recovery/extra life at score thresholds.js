class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('space', 'assets/skies/deep-space.jpg');
        this.load.image('ship', 'assets/sprites/xenon2_ship.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('gem', 'assets/sprites/gem.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.bg = this.add.tileSprite(400, 300, 800, 600, 'space');

        //  Title
        this.add.text(400, 26, 'Extra Life at Score Thresholds', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Arcade Score + Threshold + Lives HUD Panel
        this.add.rectangle(400, 128, 680, 146, 0x0f172a, 0.84).setStrokeStyle(2, 0x38bdf8, 0.6);

        this.score = 9200;
        this.thresholdStep = 10000;
        this.nextThreshold = 10000;
        this.lives = 2;
        this.autoDemo = true;

        this.scoreText = this.add.text(230, 96, 'SCORE  09,200', {
            font: 'bold 34px Courier',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.thresholdText = this.add.text(230, 134, 'NEXT 1UP AT 10,000', {
            font: 'bold 14px Arial',
            fill: '#facc15'
        }).setOrigin(0.5);

        this.barGfx = this.add.graphics();

        //  Lives stock icons on right half of HUD
        this.add.text(585, 76, 'LIVES STOCK', {
            font: 'bold 13px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        this.lifeIcons = [];
        for (let i = 0; i < 5; i++)
        {
            const icon = this.add.image(490 + i * 48, 118, 'ship').setScale(0.84);
            this.lifeIcons.push(icon);
        }

        this.oneUpBanner = this.add.text(585, 168, '10,000 = 1UP!', {
            font: 'bold 18px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Particles for score pickups and 1UP celebrations
        this.goldSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            speed: { min: 60, max: 160 },
            lifespan: 420,
            scale: { start: 0.36, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });
        this.oneUpSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow', 'white' ],
            speed: { min: 45, max: 125 },
            lifespan: 580,
            scale: { start: 0.42, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Player ship in arcade playfield
        this.ship = this.add.image(420, 472, 'ship').setScale(1.3);
        this.targets = [];

        //  Pre-populate glowing score targets so action starts immediately (kept clear of bottom-left button)
        this.spawnTarget(420, 392, 500, 'star');
        this.spawnTarget(420, 300, 500, 'star');
        this.spawnTarget(295, 315, 400, 'gem');
        this.spawnTarget(585, 335, 400, 'gem');

        this.time.addEvent({
            delay: 750,
            loop: true,
            callback: () =>
            {
                if (this.targets.length < 6)
                {
                    const x = Phaser.Math.Between(260, 690);
                    const isStar = Math.random() > 0.45;
                    this.spawnTarget(x, 224, isStar ? 500 : 300, isStar ? 'star' : 'gem');
                }
            }
        });

        //  Interactive "+500 Score" arcade trigger button
        const scoreBtn = this.add.rectangle(128, 492, 176, 40, 0x1e293b, 0.92)
            .setStrokeStyle(2, 0xfacc15)
            .setInteractive({ useHandCursor: true });
        this.add.text(128, 492, '+500 SCORE (SPACE)', { font: 'bold 14px Arial', fill: '#fde047' }).setOrigin(0.5);
        scoreBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.addScore(500, this.ship.x, this.ship.y - 36);
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.addScore(500, this.ship.x, this.ship.y - 36);
        });
        this.input.on('pointermove', (pointer) =>
        {
            if (pointer.isDown && pointer.y > 210 && pointer.y < 530)
            {
                this.autoDemo = false;
                this.ship.x = Phaser.Math.Clamp(pointer.x, 90, 710);
            }
        });

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.85).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'ARROWS to Collect Gems  |  SPACE or Click Button for +500 Score  |  Every 10,000 pts awards +1UP', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.refreshLivesHUD(false);
    }

    spawnTarget (x, y, points, key)
    {
        const sprite = this.add.image(x, y, key).setScale(key === 'star' ? 0.4 : 0.42);
        sprite.setData('points', points);
        sprite.setData('vy', Phaser.Math.Between(115, 165));
        sprite.setInteractive({ useHandCursor: true });
        sprite.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.collectTarget(sprite);
        });
        this.targets.push(sprite);
    }

    collectTarget (target)
    {
        const idx = this.targets.indexOf(target);
        if (idx === -1)
        {
            return;
        }
        const pts = target.getData('points');
        this.addScore(pts, target.x, target.y);
        target.destroy();
        this.targets.splice(idx, 1);
    }

    addScore (pts, fx, fy)
    {
        this.score += pts;
        this.goldSparks.explode(10, fx, fy);

        const pop = this.add.text(fx, fy - 12, `+${pts}`, {
            font: 'bold 18px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: fy - 52, alpha: 0, duration: 550, onComplete: () => pop.destroy() });

        //  Check score threshold for extra life
        if (this.score >= this.nextThreshold)
        {
            this.lives = Math.min(5, this.lives + 1);
            this.nextThreshold += this.thresholdStep;
            this.triggerOneUp();
        }

        const formatted = String(this.score).padStart(5, '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        this.scoreText.setText(`SCORE  ${formatted}`);
        this.thresholdText.setText(`NEXT 1UP AT ${this.nextThreshold.toLocaleString()}`);
    }

    triggerOneUp ()
    {
        this.refreshLivesHUD(true);
        this.scoreText.setColor('#facc15');
        this.time.delayedCall(900, () => this.scoreText.setColor('#ffffff'));

        const newIcon = this.lifeIcons[this.lives - 1];
        if (newIcon)
        {
            this.oneUpSparks.explode(22, newIcon.x, newIcon.y);
            this.tweens.add({ targets: newIcon, scale: { from: 1.35, to: 0.84 }, duration: 480, ease: 'Back.easeOut' });
        }

        this.oneUpBanner.setText('★ 1UP EARNED! ★').setScale(1.25);
        this.tweens.add({ targets: this.oneUpBanner, scale: 1, duration: 450, ease: 'Bounce.easeOut' });

        const bigPop = this.add.text(this.ship.x, this.ship.y - 68, '1UP! EXTRA LIFE!', {
            font: 'bold 30px Arial',
            fill: '#4ade80',
            stroke: '#052e16',
            strokeThickness: 6
        }).setOrigin(0.5);
        this.tweens.add({ targets: bigPop, y: bigPop.y - 65, alpha: 0, duration: 1200, onComplete: () => bigPop.destroy() });
    }

    refreshLivesHUD (highlightNewest)
    {
        for (let i = 0; i < this.lifeIcons.length; i++)
        {
            const icon = this.lifeIcons[i];
            if (i < this.lives)
            {
                icon.setAlpha(1);
                if (highlightNewest && i === this.lives - 1)
                {
                    icon.setTint(0x4ade80);
                }
                else
                {
                    icon.clearTint();
                }
            }
            else
            {
                icon.setAlpha(0.16).clearTint();
            }
        }
    }

    update (time, delta)
    {
        this.bg.tilePositionY -= 0.7;
        const dt = delta / 1000;

        if (this.autoDemo)
        {
            //  Steer smoothly under the lowest falling target
            let best = null;
            for (const t of this.targets)
            {
                if (!best || t.y > best.y)
                {
                    best = t;
                }
            }
            if (best)
            {
                this.ship.x = Phaser.Math.Linear(this.ship.x, best.x, 0.14);
            }
        }
        else
        {
            if (this.cursors.left.isDown)
            {
                this.ship.x -= 360 * dt;
            }
            else if (this.cursors.right.isDown)
            {
                this.ship.x += 360 * dt;
            }
            this.ship.x = Phaser.Math.Clamp(this.ship.x, 90, 710);
        }

        //  Move targets and check ship pickup
        for (let i = this.targets.length - 1; i >= 0; i--)
        {
            const t = this.targets[i];
            t.y += t.getData('vy') * dt;
            t.rotation += 1.4 * dt;

            if (Phaser.Math.Distance.Between(this.ship.x, this.ship.y, t.x, t.y) < 44)
            {
                this.collectTarget(t);
            }
            else if (t.y > 530)
            {
                t.destroy();
                this.targets.splice(i, 1);
            }
        }

        //  Draw progress bar toward the next 1UP score threshold
        const prevThreshold = this.nextThreshold - this.thresholdStep;
        const ratio = Phaser.Math.Clamp((this.score - prevThreshold) / this.thresholdStep, 0, 1);

        this.barGfx.clear();
        this.barGfx.fillStyle(0x1e293b, 1);
        this.barGfx.fillRoundedRect(86, 152, 288, 18, 6);
        this.barGfx.fillStyle(ratio > 0.85 ? 0x4ade80 : 0xfacc15, 1);
        this.barGfx.fillRoundedRect(89, 155, 282 * ratio, 12, 4);
        this.barGfx.lineStyle(1.5, 0x64748b, 1);
        this.barGfx.strokeRoundedRect(86, 152, 288, 18, 6);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#090d1a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
