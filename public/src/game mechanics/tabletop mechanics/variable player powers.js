class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('ship', 'assets/sprites/thrust_ship2.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Variable Player Powers', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(400, 58, 'BASE RULES: Blocked by walls  •  Take full hit damage  •  Earn 1 coin/turn', {
            font: 'bold 13px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        //  3 Asymmetric Faction Power Cards (FLY, SHIELD, STEAL)
        this.factions = [
            {
                name: 'VOIDRUNNER',
                power: 'FLY',
                rule: 'Ignores walls &\nleaps straight over!',
                color: 0xf97316,
                x: 158
            },
            {
                name: 'AEGIS',
                power: 'SHIELD',
                rule: 'Deflects attacks\nwith force dome!',
                color: 0x38bdf8,
                x: 400
            },
            {
                name: 'PHANTOM',
                power: 'STEAL',
                rule: 'Siphons +3 Gold\nfrom rival vault!',
                color: 0x22c55e,
                x: 642
            }
        ];

        this.cards = this.factions.map((f, i) =>
        {
            const box = this.add.rectangle(f.x, 196, 214, 214, 0x0f172a, 0.92)
                .setStrokeStyle(3, f.color)
                .setInteractive({ useHandCursor: true });

            this.add.rectangle(f.x, 110, 210, 36, f.color, 0.9);
            this.add.text(f.x, 110, `[${i + 1}] ${f.name}`, { font: 'bold 14px Arial', fill: '#0f172a' }).setOrigin(0.5);
            this.add.text(f.x, 224, f.power, { font: 'bold 20px Arial', fill: '#ffffff' }).setOrigin(0.5);
            this.add.text(f.x, 266, f.rule, { font: '13px Arial', fill: '#cbd5e1', align: 'center' }).setOrigin(0.5);

            box.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.selectFaction(i);
            });
            return { ...f, box };
        });

        //  Icon graphics inside each faction card
        this.add.image(158, 170, 'ship').setScale(2.1).setAngle(-45);
        this.add.circle(400, 170, 28, 0x38bdf8, 0.25).setStrokeStyle(3, 0x38bdf8);
        this.add.image(400, 170, 'monsters', 'hero-warrior').setScale(0.36);
        this.add.image(642, 170, 'match3', 'Match3_Icon_28').setDisplaySize(52, 52);

        //  Bottom Live Rule-Breaker Demo Arena
        const g = this.add.graphics();
        g.fillStyle(0x0b1220, 0.92);
        g.fillRoundedRect(48, 326, 704, 210, 16);
        g.lineStyle(2, 0x64748b, 0.9);
        g.strokeRoundedRect(48, 326, 704, 210, 16);

        this.demoTitle = this.add.text(400, 352, '', {
            font: 'bold 17px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);

        this.stageContainer = this.add.container(0, 0);
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'green' ],
            lifespan: 420,
            speed: { min: 55, max: 160 },
            scale: { start: 0.38, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(20);

        this.input.keyboard.on('keydown-ONE', () => { this.autoDemo = false; this.selectFaction(0); });
        this.input.keyboard.on('keydown-TWO', () => { this.autoDemo = false; this.selectFaction(1); });
        this.input.keyboard.on('keydown-THREE', () => { this.autoDemo = false; this.selectFaction(2); });

        this.add.text(400, 570, 'Click any Faction card (or press 1 / 2 / 3) to test how each asymmetric power breaks a core rule!', {
            font: '14px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.activeIdx = 0;
        this.autoDemo = true;
        this.selectFaction(0);

        this.time.addEvent({
            delay: 2600,
            loop: true,
            callback: () =>
            {
                if (this.autoDemo)
                {
                    this.selectFaction((this.activeIdx + 1) % 3);
                }
            }
        });
    }

    selectFaction (idx)
    {
        this.activeIdx = idx;
        this.stageContainer.removeAll(true);

        this.cards.forEach((c, i) =>
        {
            const on = i === idx;
            c.box.setAlpha(on ? 1 : 0.45);
            c.box.setScale(on ? 1.04 : 0.98);
        });

        const f = this.factions[idx];
        this.demoTitle.setText(`ACTIVE POWER: ${f.name} — ${f.power}  (Rule Broken!)`);

        if (idx === 0)
        {
            //  FLY: Ship leaps clean over a brick wall barrier to grab the star goal
            const wall = this.add.rectangle(400, 456, 36, 118, 0x94a3b8).setStrokeStyle(3, 0xe2e8f0);
            const wallLbl = this.add.text(400, 524, 'WALL BARRIER', { font: 'bold 11px Arial', fill: '#94a3b8' }).setOrigin(0.5);
            const goal = this.add.image(628, 460, 'match3', 'Match3_Icon_19').setDisplaySize(46, 46);
            const flyer = this.add.image(168, 460, 'ship').setScale(2.1).setAngle(45);
            this.stageContainer.add([ wall, wallLbl, goal, flyer ]);

            this.tweens.add({
                targets: flyer,
                x: 610,
                duration: 1300,
                ease: 'Sine.easeInOut',
                repeat: -1,
                yoyo: true
            });
            this.tweens.add({
                targets: flyer,
                y: 374,
                duration: 650,
                ease: 'Sine.easeOut',
                yoyo: true,
                repeat: -1
            });
            this.sparks.explode(14, 400, 382);
        }
        else if (idx === 1)
        {
            //  SHIELD: Energy dome deflects an incoming fireball harmlessly
            const hero = this.add.image(250, 456, 'monsters', 'hero-warrior').setScale(0.62);
            const dome = this.add.circle(250, 456, 56, 0x38bdf8, 0.25).setStrokeStyle(4, 0x38bdf8);
            const enemy = this.add.image(620, 456, 'monsters', 'imp').setScale(0.56).setFlipX(true);
            const bolt = this.add.circle(572, 456, 12, 0xef4444).setStrokeStyle(3, 0xfde047);
            const tag = this.add.text(250, 386, '0 DMG — SHIELDED!', { font: 'bold 14px Arial', fill: '#38bdf8' }).setOrigin(0.5);
            this.stageContainer.add([ hero, dome, enemy, bolt, tag ]);

            this.tweens.add({
                targets: bolt,
                x: 314,
                duration: 520,
                yoyo: true,
                repeat: -1,
                onYoyo: () => this.sparks.explode(12, 308, 456)
            });
        }
        else
        {
            //  STEAL: Gold coins siphon straight from Rival's vault into Phantom's stash
            const you = this.add.image(186, 454, 'monsters', 'assassin').setScale(0.84);
            const rival = this.add.image(614, 454, 'monsters', 'ogre').setScale(0.48).setFlipX(true);
            const youLbl = this.add.text(186, 514, 'PHANTOM (+3G)', { font: 'bold 13px Arial', fill: '#4ade80' }).setOrigin(0.5);
            const rivalLbl = this.add.text(614, 514, 'RIVAL VAULT (-3G)', { font: 'bold 13px Arial', fill: '#f87171' }).setOrigin(0.5);
            this.stageContainer.add([ you, rival, youLbl, rivalLbl ]);

            for (let k = 0; k < 3; k++)
            {
                const coin = this.add.image(568, 446 + (k - 1) * 20, 'match3', 'Match3_Icon_28').setDisplaySize(32, 32);
                this.stageContainer.add(coin);
                this.tweens.add({
                    targets: coin,
                    x: 232,
                    delay: k * 200,
                    duration: 760,
                    repeat: -1,
                    onRepeat: () => this.sparks.explode(8, 232, 446)
                });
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
