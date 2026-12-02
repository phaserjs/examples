class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.image('orb-blue', 'assets/sprites/orb-blue.png');
        this.load.image('orb-red', 'assets/sprites/orb-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 498, 800, 204, 0x0f172a, 0.95);
        this.add.rectangle(400, 396, 800, 4, 0x4f46e5);

        this.add.text(400, 26, 'Turn-Based Combat', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.turnBanner = this.add.text(400, 68, 'YOUR TURN — CHOOSE AN ACTION', {
            font: 'bold 18px Arial',
            fill: '#38bdf8',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.hero = this.add.image(210, 385, 'monsters', 'hero-warrior').setOrigin(0.5, 1).setScale(1.1);
        this.enemy = this.add.image(590, 385, 'monsters', 'skeletalwarrior').setOrigin(0.5, 1).setScale(1.15).setFlipX(true);

        this.heroHp = 100;
        this.enemyHp = 120;
        this.turn = 'player';
        this.busy = false;
        this.autoDemo = true;

        this.barGfx = this.add.graphics();
        this.heroHpText = this.add.text(210, 152, 'HERO  100 / 100', { font: 'bold 14px Arial', fill: '#86efac' }).setOrigin(0.5);
        this.enemyHpText = this.add.text(590, 152, 'SKELETON  120 / 120', { font: 'bold 14px Arial', fill: '#fca5a5' }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow', 'white' ],
            lifespan: 400,
            speed: { min: 90, max: 240 },
            scale: { start: 0.48, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Classic JRPG command panel
        this.add.rectangle(400, 478, 720, 118, 0x1e293b, 0.96).setStrokeStyle(3, 0x94a3b8);
        this.logText = this.add.text(400, 438, 'Battle Start! Choose Fight, Magic, or Heal.', {
            font: 'bold 15px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        this.cmdBtns = [];
        const cmds = [
            { label: '[1] FIGHT (18 DMG)', color: 0xdc2626, fn: () => this.playerAction('fight') },
            { label: '[2] MAGIC (28 DMG)', color: 0x2563eb, fn: () => this.playerAction('magic') },
            { label: '[3] HEAL (+25 HP)', color: 0x16a34a, fn: () => this.playerAction('heal') }
        ];

        cmds.forEach((c, i) =>
        {
            const bx = 185 + i * 215;
            const by = 494;
            const bg = this.add.rectangle(bx, by, 190, 46, c.color, 0.95)
                .setStrokeStyle(2, 0xffffff, 0.65)
                .setInteractive({ useHandCursor: true });
            const txt = this.add.text(bx, by, c.label, { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
            bg.on('pointerdown', () =>
            {
                this.autoDemo = false;
                c.fn();
            });
            this.cmdBtns.push({ bg, txt });
        });

        this.input.keyboard.on('keydown-ONE', () => { this.autoDemo = false; this.playerAction('fight'); });
        this.input.keyboard.on('keydown-TWO', () => { this.autoDemo = false; this.playerAction('magic'); });
        this.input.keyboard.on('keydown-THREE', () => { this.autoDemo = false; this.playerAction('heal'); });

        this.add.text(400, 570, 'Click FIGHT / MAGIC / HEAL (or press 1 / 2 / 3) on Your Turn  |  Sides alternate turns cleanly', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        this.drawBars();

        //  Auto-demo opens with Magic right away so bolt & battle state shine at ~750ms
        this.time.delayedCall(340, () =>
        {
            if (this.autoDemo)
            {
                this.playerAction('magic');
            }
        });
    }

    setButtonsEnabled (enabled)
    {
        this.cmdBtns.forEach((b) => b.bg.setAlpha(enabled ? 1 : 0.4));
    }

    playerAction (type)
    {
        if (this.turn !== 'player' || this.busy)
        {
            return;
        }
        this.busy = true;
        this.setButtonsEnabled(false);

        if (type === 'heal')
        {
            this.heroHp = Math.min(100, this.heroHp + 25);
            this.logText.setText('Hero drinks a Potion and restores +25 HP!');
            this.popText(this.hero.x, 260, '+25 HP', '#4ade80');
            this.drawBars();
            this.time.delayedCall(650, () => this.startEnemyTurn());
            return;
        }

        const dmg = type === 'magic' ? 28 : 18;
        this.logText.setText(type === 'magic' ? 'Hero casts Arcane Bolt!' : 'Hero slashes the Skeleton!');

        const bolt = this.add.image(this.hero.x + 55, 315, 'orb-blue').setScale(type === 'magic' ? 2.1 : 1.4);
        this.tweens.add({
            targets: bolt,
            x: this.enemy.x - 30,
            duration: 380,
            ease: 'Power2',
            onComplete: () =>
            {
                bolt.destroy();
                this.sparks.explode(20, this.enemy.x - 20, 315);
                this.enemy.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
                this.time.delayedCall(140, () => this.enemy.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));

                this.enemyHp = Math.max(0, this.enemyHp - dmg);
                this.popText(this.enemy.x, 250, `-${dmg}`, '#facc15');
                this.drawBars();

                if (this.enemyHp === 0)
                {
                    this.logText.setText('VICTORY! Skeleton defeated — resetting battle...');
                    this.time.delayedCall(1200, () => this.resetBattle());
                }
                else
                {
                    this.time.delayedCall(550, () => this.startEnemyTurn());
                }
            }
        });
    }

    startEnemyTurn ()
    {
        this.turn = 'enemy';
        this.turnBanner.setText('ENEMY TURN — SKELETON ATTACKS!').setColor('#f87171');
        this.logText.setText('Skeleton launches a Dark Strike!');

        const bolt = this.add.image(this.enemy.x - 55, 315, 'orb-red').setScale(1.8);
        this.tweens.add({
            targets: bolt,
            x: this.hero.x + 35,
            duration: 420,
            ease: 'Power2',
            onComplete: () =>
            {
                bolt.destroy();
                this.sparks.explode(16, this.hero.x + 20, 315);
                this.hero.setTint(0xff4444).setTintMode(Phaser.TintModes.FILL);
                this.time.delayedCall(140, () => this.hero.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));

                const dmg = Phaser.Math.Between(14, 20);
                this.heroHp = Math.max(0, this.heroHp - dmg);
                this.popText(this.hero.x, 250, `-${dmg}`, '#f87171');
                this.drawBars();

                if (this.heroHp === 0)
                {
                    this.logText.setText('DEFEATED! Resetting battle...');
                    this.time.delayedCall(1200, () => this.resetBattle());
                }
                else
                {
                    this.time.delayedCall(450, () =>
                    {
                        this.turn = 'player';
                        this.busy = false;
                        this.setButtonsEnabled(true);
                        this.turnBanner.setText('YOUR TURN — CHOOSE AN ACTION').setColor('#38bdf8');
                        this.logText.setText('Your turn! Pick FIGHT, MAGIC, or HEAL.');
                        if (this.autoDemo)
                        {
                            this.time.delayedCall(700, () =>
                            {
                                if (this.autoDemo && this.turn === 'player')
                                {
                                    this.playerAction(this.heroHp < 50 ? 'heal' : 'fight');
                                }
                            });
                        }
                    });
                }
            }
        });
    }

    resetBattle ()
    {
        this.heroHp = 100;
        this.enemyHp = 120;
        this.turn = 'player';
        this.busy = false;
        this.setButtonsEnabled(true);
        this.turnBanner.setText('YOUR TURN — CHOOSE AN ACTION').setColor('#38bdf8');
        this.drawBars();
    }

    popText (x, y, text, color)
    {
        const t = this.add.text(x, y, text, {
            font: 'bold 28px Arial',
            fill: color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: t, y: y - 48, alpha: 0, duration: 750, onComplete: () => t.destroy() });
    }

    drawBars ()
    {
        this.heroHpText.setText(`HERO  ${this.heroHp} / 100`);
        this.enemyHpText.setText(`SKELETON  ${this.enemyHp} / 120`);

        this.barGfx.clear();
        //  Hero HP bar
        this.barGfx.fillStyle(0x0f172a, 0.92);
        this.barGfx.fillRoundedRect(130, 166, 160, 16, 4);
        this.barGfx.fillStyle(0x22c55e, 1);
        this.barGfx.fillRoundedRect(133, 169, 154 * (this.heroHp / 100), 10, 3);

        //  Enemy HP bar
        this.barGfx.fillStyle(0x0f172a, 0.92);
        this.barGfx.fillRoundedRect(510, 166, 160, 16, 4);
        this.barGfx.fillStyle(0xef4444, 1);
        this.barGfx.fillRoundedRect(513, 169, 154 * (this.enemyHp / 120), 10, 3);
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
