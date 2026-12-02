class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/cavern1.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Cooperative Play', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top Boss Threat Bar ("All Players vs The Game")
        this.bossMaxHp = 100;
        this.bossHp = 76;
        this.teamMaxHp = 60;
        this.teamHp = 48;
        this.teamShield = 6;
        this.autoDemo = true;

        this.add.text(400, 56, 'ALL PLAYERS vs THE GAME — MAGMA TITAN', {
            font: 'bold 14px Arial',
            fill: '#fca5a5',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.add.rectangle(400, 82, 540, 22, 0x1e293b).setStrokeStyle(2, 0xf87171);
        this.bossBar = this.add.rectangle(132, 82, 410, 18, 0xef4444).setOrigin(0, 0.5);
        this.bossHpTxt = this.add.text(400, 82, '', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);

        //  Game AI Boss
        this.boss = this.add.image(400, 198, 'monsters', 'magmagolem').setScale(0.76);
        this.tweens.add({ targets: this.boss, y: 190, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        this.intentTxt = this.add.text(596, 174, 'GAME AI INTENT:\nMETEOR SLAM\n(14 DMG)', {
            font: 'bold 13px Arial',
            fill: '#fde047',
            backgroundColor: '#1e293b',
            padding: { x: 10, y: 8 },
            align: 'center'
        }).setOrigin(0.5);

        //  Shared Team Health & Shield Bar
        this.add.rectangle(400, 316, 460, 20, 0x0f172a).setStrokeStyle(2, 0x4ade80);
        this.teamBar = this.add.rectangle(172, 316, 360, 16, 0x22c55e).setOrigin(0, 0.5);
        this.teamHpTxt = this.add.text(400, 316, '', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);

        this.beamGfx = this.add.graphics().setDepth(14);
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'blue', 'green' ],
            lifespan: 450,
            speed: { min: 70, max: 190 },
            scale: { start: 0.42, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(16);

        //  3 Cooperative Players working together
        const heroDefs = [
            { name: 'P1 WARRIOR', frame: 'hero-warrior', action: 'STRIKE (-14)', color: 0xf97316, x: 170, dmg: 14, shield: 0, heal: 0, key: '1' },
            { name: 'P2 MAGE', frame: 'hero-mage', action: 'ARCANE (-18)', color: 0x38bdf8, x: 400, dmg: 18, shield: 0, heal: 0, key: '2' },
            { name: 'P3 RANGER', frame: 'hero-ranger', action: 'SHIELD + HEAL', color: 0x22c55e, x: 630, dmg: 6, shield: 10, heal: 8, key: '3' }
        ];

        this.heroes = heroDefs.map((h) =>
        {
            const panel = this.add.rectangle(h.x, 444, 196, 178, 0x0f172a, 0.9)
                .setStrokeStyle(3, h.color)
                .setInteractive({ useHandCursor: true });
            const spr = this.add.image(h.x, 412, 'monsters', h.frame).setScale(0.62);
            this.add.text(h.x, 480, h.name, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
            const btn = this.add.rectangle(h.x, 510, 156, 28, h.color)
                .setStrokeStyle(1, 0xffffff)
                .setInteractive({ useHandCursor: true });
            this.add.text(h.x, 510, `[${h.key}] ${h.action}`, { font: 'bold 12px Arial', fill: '#0f172a' }).setOrigin(0.5);

            const node = { ...h, panel, spr, acted: false };
            const act = () =>
            {
                this.autoDemo = false;
                this.heroAct(node);
            };
            panel.on('pointerdown', act);
            btn.on('pointerdown', act);
            return node;
        });

        this.input.keyboard.on('keydown-ONE', () => { this.autoDemo = false; this.heroAct(this.heroes[0]); });
        this.input.keyboard.on('keydown-TWO', () => { this.autoDemo = false; this.heroAct(this.heroes[1]); });
        this.input.keyboard.on('keydown-THREE', () => { this.autoDemo = false; this.heroAct(this.heroes[2]); });

        this.add.text(400, 570, 'Click any hero (or press 1 / 2 / 3) to coordinate strikes & shields together against the Game AI!', {
            font: '14px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.refreshBars();

        //  Fire a coordinated opening salvo immediately so colored team beams shine right away
        this.fireBeam(this.heroes[0], 1100);
        this.fireBeam(this.heroes[1], 1100);
        this.fireBeam(this.heroes[2], 1100);

        let demoIdx = 0;
        this.time.addEvent({
            delay: 1400,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                this.heroAct(this.heroes[demoIdx % 3]);
                demoIdx++;
            }
        });
    }

    fireBeam (hero, holdMs)
    {
        this.beamGfx.lineStyle(7, hero.color, 0.95);
        this.beamGfx.lineBetween(hero.x, 380, 400, 206);
        this.beamGfx.lineStyle(2, 0xffffff, 1);
        this.beamGfx.lineBetween(hero.x, 380, 400, 206);
        this.sparks.explode(14, 400, 206);
        this.time.delayedCall(holdMs || 340, () => this.beamGfx.clear());
    }

    heroAct (hero)
    {
        if (hero.acted)
        {
            return;
        }
        hero.acted = true;
        hero.panel.setAlpha(0.6);
        this.tweens.add({ targets: hero.spr, y: 396, duration: 140, yoyo: true });

        this.fireBeam(hero);
        this.bossHp = Math.max(0, this.bossHp - hero.dmg);
        this.teamShield += hero.shield;
        this.teamHp = Math.min(this.teamMaxHp, this.teamHp + hero.heal);

        //  Hit flash on boss using Phaser 4 TintModes.FILL
        this.boss.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        this.time.delayedCall(120, () => this.boss.clearTint());

        if (this.bossHp <= 0)
        {
            this.sparks.explode(30, 400, 198);
            this.intentTxt.setText('TEAM VICTORY!\nBOSS DEFEATED!\nResetting...');
            this.time.delayedCall(1300, () => this.resetEncounter());
        }
        else if (this.heroes.every((h) => h.acted))
        {
            this.time.delayedCall(550, () => this.bossTurn());
        }

        this.refreshBars();
    }

    bossTurn ()
    {
        const raw = 14;
        const blocked = Math.min(this.teamShield, raw);
        const net = raw - blocked;
        this.teamShield -= blocked;
        this.teamHp = Math.max(0, this.teamHp - net);

        this.tweens.add({ targets: this.boss, scale: { from: 0.9, to: 0.76 }, duration: 240 });
        this.sparks.explode(18, 400, 316);
        this.intentTxt.setText(`BOSS HIT ${raw} DMG!\n(${blocked} Shielded)\nNEXT: METEOR (14)`);

        if (this.teamHp <= 0)
        {
            this.intentTxt.setText('GAME WINS!\nTEAM DEFEATED\nResetting...');
            this.time.delayedCall(1200, () => this.resetEncounter());
        }
        else
        {
            this.heroes.forEach((h) =>
            {
                h.acted = false;
                h.panel.setAlpha(1);
            });
        }
        this.refreshBars();
    }

    resetEncounter ()
    {
        this.bossHp = this.bossMaxHp;
        this.teamHp = this.teamMaxHp;
        this.teamShield = 6;
        this.intentTxt.setText('GAME AI INTENT:\nMETEOR SLAM\n(14 DMG)');
        this.heroes.forEach((h) =>
        {
            h.acted = false;
            h.panel.setAlpha(1);
        });
        this.refreshBars();
    }

    refreshBars ()
    {
        this.bossBar.width = Math.max(4, Math.round(536 * (this.bossHp / this.bossMaxHp)));
        this.bossHpTxt.setText(`BOSS HP: ${this.bossHp} / ${this.bossMaxHp}`);
        this.teamBar.width = Math.max(4, Math.round(456 * (this.teamHp / this.teamMaxHp)));
        this.teamHpTxt.setText(`SHARED TEAM HP: ${this.teamHp} / ${this.teamMaxHp}   |   SHIELD: ${this.teamShield}`);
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
