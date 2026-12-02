class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sunset.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 474, 800, 252, 0x0f172a, 0.92);
        this.add.rectangle(400, 348, 800, 3, 0xfacc15);

        this.add.text(400, 26, 'New Game+ (NG+)', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.cycle = 1; //  Start in NG+1 so carryover hero vs scaled elites is immediately clear!
        this.cycleBadge = this.add.text(400, 78, '', {
            font: 'bold 26px Arial',
            fill: '#facc15',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);

        //  Left: Hero carrying over endgame level & gear
        this.hero = this.add.image(210, 330, 'monsters', 'hero-warrior').setOrigin(0.5, 1).setScale(1.1);
        this.heroGlow = null;
        if (this.hero.enableFilters)
        {
            this.hero.enableFilters();
            this.heroGlow = this.hero.filters.external.addGlow(0xfacc15, 3, 0, 1, false, 10);
        }

        //  Right: Stage 1 starter enemies supercharged for NG+
        this.slime = this.add.image(540, 330, 'monsters', 'slime').setOrigin(0.5, 1).setScale(0.75).setFlipX(true);
        this.goblin = this.add.image(665, 330, 'monsters', 'goblin').setOrigin(0.5, 1).setScale(1.35).setFlipX(true);
        this.enemyGlows = [];
        [ this.slime, this.goblin ].forEach((foe) =>
        {
            if (foe.enableFilters)
            {
                foe.enableFilters();
                this.enemyGlows.push(foe.filters.external.addGlow(0xef4444, 3, 0, 1, false, 10));
            }
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            lifespan: 420,
            speed: { min: 70, max: 210 },
            scale: { start: 0.42, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Comparison stat cards on bottom panel
        this.add.rectangle(210, 424, 340, 114, 0x1e293b, 0.94).setStrokeStyle(2, 0xfacc15);
        this.heroCardTitle = this.add.text(210, 386, '', { font: 'bold 16px Arial', fill: '#fde047' }).setOrigin(0.5);
        this.heroCardStats = this.add.text(210, 434, '', {
            font: 'bold 15px Arial',
            fill: '#e2e8f0',
            align: 'center',
            lineSpacing: 6
        }).setOrigin(0.5);

        this.add.rectangle(590, 424, 340, 114, 0x1e293b, 0.94).setStrokeStyle(2, 0xef4444);
        this.foeCardTitle = this.add.text(590, 386, '', { font: 'bold 16px Arial', fill: '#fca5a5' }).setOrigin(0.5);
        this.foeCardStats = this.add.text(590, 434, '', {
            font: 'bold 15px Arial',
            fill: '#e2e8f0',
            align: 'center',
            lineSpacing: 6
        }).setOrigin(0.5);

        //  Cycle controls
        const freshBtn = this.add.rectangle(160, 514, 196, 38, 0x334155)
            .setStrokeStyle(2, 0x94a3b8)
            .setInteractive({ useHandCursor: true });
        this.add.text(160, 514, 'FRESH NEW GAME', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);

        const nextBtn = this.add.rectangle(400, 514, 230, 38, 0xd97706)
            .setStrokeStyle(2, 0xfde047)
            .setInteractive({ useHandCursor: true });
        this.add.text(400, 514, 'START NEXT NG+ CYCLE', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);

        const clashBtn = this.add.rectangle(640, 514, 196, 38, 0x2563eb)
            .setStrokeStyle(2, 0x93c5fd)
            .setInteractive({ useHandCursor: true });
        this.add.text(640, 514, '[SPACE] TEST CLASH', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);

        freshBtn.on('pointerdown', () => { this.cycle = 0; this.refreshCycle(); });
        nextBtn.on('pointerdown', () => { this.cycle = Math.min(5, this.cycle + 1); this.refreshCycle(); });
        clashBtn.on('pointerdown', () => this.clash());
        this.input.keyboard.on('keydown-SPACE', () => this.clash());

        this.refreshCycle();
        this.time.delayedCall(350, () => this.clash());
        this.time.addEvent({ delay: 2200, loop: true, callback: () => this.clash() });

        this.add.text(400, 568, 'Compare Fresh New Game vs NG+ cycles — keep your endgame Hero while Stage 1 foes scale up!', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);
    }

    refreshCycle ()
    {
        const isNgPlus = this.cycle > 0;
        const mult = 1 + this.cycle;
        const heroLv = isNgPlus ? 50 + (this.cycle - 1) * 10 : 1;
        const heroAtk = isNgPlus ? 110 + this.cycle * 25 : 12;
        const foeHp = 80 * mult;
        const foeAtk = 10 * mult;

        this.cycleBadge.setText(isNgPlus ? `NEW GAME+${this.cycle}   •   STAGE 1 (SCALED x${mult})` : 'FRESH NEW GAME   •   STAGE 1 (BASE)');
        this.heroCardTitle.setText(isNgPlus ? 'HERO PROGRESS CARRIED OVER!' : 'STARTING HERO (NEW SAVE)');
        this.heroCardStats.setText(`LV ${heroLv}   •   ATK ${heroAtk}\nGEAR: ${isNgPlus ? 'SOLAR EXCALIBUR (KEPT!)' : 'WOODEN SWORD'}`);

        this.foeCardTitle.setText(isNgPlus ? `NG+${this.cycle} ELITE ENEMIES (x${mult})` : 'STAGE 1 BASE ENEMIES (x1)');
        this.foeCardStats.setText(`SLIME & GOBLIN   •   HP ${foeHp}\nENEMY ATK: ${foeAtk}   •   LOOT x${mult}`);

        if (this.heroGlow)
        {
            this.heroGlow.outerStrength = isNgPlus ? 3.5 : 0;
        }
        this.enemyGlows.forEach((g) => { g.outerStrength = isNgPlus ? 2 + this.cycle * 0.7 : 0; });
        this.slime.setScale(0.7 + this.cycle * 0.08);
        this.goblin.setScale(1.25 + this.cycle * 0.12);
    }

    clash ()
    {
        this.tweens.add({ targets: this.hero, x: 315, duration: 130, yoyo: true, ease: 'Power2' });
        this.tweens.add({ targets: this.slime, x: 485, duration: 130, yoyo: true, ease: 'Power2' });
        this.sparks.explode(22, 415, 255);

        const dmg = this.cycle > 0 ? 110 + this.cycle * 25 : 12;
        const pop = this.add.text(535, 196, `-${dmg}!`, {
            font: 'bold 26px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: 150, alpha: 0, duration: 750, onComplete: () => pop.destroy() });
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
