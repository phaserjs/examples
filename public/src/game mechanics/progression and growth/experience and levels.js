class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 480, 800, 240, 0x0f172a, 0.92);
        this.add.rectangle(400, 360, 800, 3, 0x38bdf8);

        this.add.text(400, 26, 'Experience & Levels', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Hero progression state — starts near a level-up for lively opening feedback
        this.level = 3;
        this.xp = 82;
        this.xpNeeded = 100;
        this.atk = 14;
        this.maxHp = 120;
        this.enemyIndex = 0;
        this.enemies = [ 'slime', 'goblin', 'skeletalwarrior', 'hobgoblin' ];

        this.hero = this.add.image(210, 344, 'monsters', 'hero-warrior').setOrigin(0.5, 1).setScale(1.05);
        this.enemy = this.add.image(585, 344, 'monsters', this.enemies[0]).setOrigin(0.5, 1).setScale(0.85).setFlipX(true);
        this.enemy.setInteractive({ useHandCursor: true });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'white' ],
            lifespan: 450,
            speed: { min: 90, max: 240 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.levelBanner = this.add.text(400, 108, 'LEVEL UP!', {
            font: 'bold 34px Arial',
            fill: '#facc15',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5).setAlpha(0);

        //  HUD stats and XP progress bar
        this.levelText = this.add.text(56, 392, '', { font: 'bold 22px Arial', fill: '#facc15' });
        this.statsText = this.add.text(56, 424, '', { font: 'bold 16px Arial', fill: '#cbd5e1' });
        this.xpText = this.add.text(744, 464, '', { font: 'bold 15px Arial', fill: '#93c5fd' }).setOrigin(1, 0.5);

        this.barGfx = this.add.graphics();
        this.updateHud();

        //  Interactive Strike button
        const strikeBtn = this.add.rectangle(635, 412, 210, 44, 0x2563eb)
            .setStrokeStyle(2, 0x93c5fd)
            .setInteractive({ useHandCursor: true });
        this.add.text(635, 412, '[SPACE] STRIKE (+28 XP)', {
            font: 'bold 14px Arial',
            fill: '#ffffff'
        }).setOrigin(0.5);

        strikeBtn.on('pointerdown', () => this.attackForXp(false));
        this.enemy.on('pointerdown', () => this.attackForXp(false));
        this.input.keyboard.on('keydown-SPACE', () => this.attackForXp(false));

        //  Auto-battle loop so the mechanic demonstrates itself right away
        this.autoDemo = true;
        this.time.delayedCall(60, () => this.attackForXp(true));
        this.time.addEvent({
            delay: 1100,
            loop: true,
            callback: () =>
            {
                if (this.autoDemo)
                {
                    this.attackForXp(true);
                }
            }
        });

        this.add.text(400, 568, 'Click Enemy, Click Strike, or Press SPACE to earn XP and level up stats', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);
    }

    attackForXp (isAuto)
    {
        if (!isAuto)
        {
            this.autoDemo = false;
        }

        const gained = 28;
        this.tweens.add({ targets: this.hero, x: 280, duration: 110, yoyo: true, ease: 'Power2' });
        this.enemy.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        this.time.delayedCall(120, () => this.enemy.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
        this.sparks.explode(14, this.enemy.x - 10, 260);

        const pop = this.add.text(this.enemy.x, 200, `+${gained} XP`, {
            font: 'bold 22px Arial',
            fill: '#60a5fa',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: 145, alpha: 0, duration: 700, onComplete: () => pop.destroy() });

        this.xp += gained;
        if (this.xp >= this.xpNeeded)
        {
            this.xp -= this.xpNeeded;
            this.level++;
            this.xpNeeded = Math.round(this.xpNeeded * 1.25);
            this.atk += 4;
            this.maxHp += 25;
            this.triggerLevelUp();
        }

        this.updateHud();
    }

    triggerLevelUp ()
    {
        this.sparks.explode(34, this.hero.x, 265);
        this.tweens.add({ targets: this.hero, scale: 1.22, duration: 180, yoyo: true, ease: 'Back.easeOut' });

        this.levelBanner.setText(`LEVEL UP!  LV ${this.level}`).setPosition(400, 120).setAlpha(1).setScale(0.7);
        this.tweens.killTweensOf(this.levelBanner);
        this.tweens.add({ targets: this.levelBanner, scale: 1.05, y: 102, duration: 240, ease: 'Back.easeOut' });
        this.tweens.add({ targets: this.levelBanner, alpha: 0, delay: 1400, duration: 400 });

        const boost = this.add.text(this.hero.x, 195, 'HP +25   ATK +4', {
            font: 'bold 17px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: boost, y: 150, alpha: 0, duration: 950, onComplete: () => boost.destroy() });

        //  Cycle next monster visual on level up
        this.enemyIndex = (this.enemyIndex + 1) % this.enemies.length;
        this.enemy.setFrame(this.enemies[this.enemyIndex]);
    }

    updateHud ()
    {
        this.levelText.setText(`HERO   LV ${this.level}`);
        this.statsText.setText(`MAX HP: ${this.maxHp}     ATK: ${this.atk}`);
        this.xpText.setText(`XP  ${this.xp} / ${this.xpNeeded}`);

        const ratio = Phaser.Math.Clamp(this.xp / this.xpNeeded, 0, 1);
        this.barGfx.clear();
        this.barGfx.fillStyle(0x1e293b, 1);
        this.barGfx.fillRoundedRect(56, 484, 688, 28, 8);
        this.barGfx.lineStyle(2, 0x475569, 1);
        this.barGfx.strokeRoundedRect(56, 484, 688, 28, 8);
        this.barGfx.fillStyle(0x3b82f6, 1);
        this.barGfx.fillRoundedRect(60, 488, Math.max(8, 680 * ratio), 20, 6);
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
