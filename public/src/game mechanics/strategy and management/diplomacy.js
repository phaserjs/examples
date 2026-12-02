class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 536, 800, 128, 0x0f172a, 0.94);

        this.add.text(400, 26, 'Diplomacy', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Trust & Trade HUD bar
        this.add.rectangle(400, 82, 560, 44, 0x0f172a, 0.9).setStrokeStyle(2, 0x475569);
        this.add.text(146, 82, 'TRUST:', { font: 'bold 14px Arial', fill: '#94a3b8' }).setOrigin(0, 0.5);
        this.add.rectangle(305, 82, 190, 18, 0x1e293b).setStrokeStyle(1.5, 0x475569);
        this.trustFill = this.add.rectangle(212, 82, 160, 14, 0x22c55e).setOrigin(0, 0.5);
        this.trustText = this.add.text(414, 82, '85%', { font: 'bold 15px Arial', fill: '#4ade80' }).setOrigin(0, 0.5);

        this.add.image(494, 82, 'match3', 'Match3_Icon_28').setDisplaySize(24, 24);
        this.gold = 120;
        this.goldText = this.add.text(514, 82, '120 G', { font: 'bold 16px Arial', fill: '#facc15' }).setOrigin(0, 0.5);

        //  Left Faction: Azure Kingdom
        this.add.rectangle(152, 286, 206, 260, 0x0c4a6e, 0.88).setStrokeStyle(3, 0x38bdf8);
        this.add.image(152, 266, 'monsters', 'hero-warrior').setScale(0.95);
        this.add.text(152, 180, 'AZURE KINGDOM', {
            font: 'bold 15px Arial',
            fill: '#7dd3fc',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);
        this.add.text(152, 384, 'YOUR FACTION', { font: 'bold 12px Arial', fill: '#bae6fd' }).setOrigin(0.5);

        //  Right Faction: Crimson Empire
        this.add.rectangle(648, 286, 206, 260, 0x450a0a, 0.88).setStrokeStyle(3, 0xf87171);
        this.add.image(648, 266, 'monsters', 'hobgoblin').setScale(0.88);
        this.add.text(648, 180, 'CRIMSON EMPIRE', {
            font: 'bold 15px Arial',
            fill: '#fca5a5',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);
        this.attitudeText = this.add.text(648, 384, 'ATTITUDE: ALLIED', { font: 'bold 12px Arial', fill: '#4ade80' }).setOrigin(0.5);

        //  Center diplomatic connection & banner
        this.linkGfx = this.add.graphics();
        this.stateBanner = this.add.text(400, 212, 'ALLIANCE', {
            font: 'bold 26px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.stateDesc = this.add.text(400, 356, '+25 G Trade Income  •  Mutual Defense', {
            font: 'bold 13px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.treatyCard = this.add.container(400, 286);
        const cardRect = this.add.rectangle(0, 0, 64, 78, 0xfef3c7).setStrokeStyle(3, 0xd97706);
        const cardQ = this.add.text(0, 0, '?', { font: 'bold 34px Arial', fill: '#92400e' }).setOrigin(0.5);
        this.treatyCard.add([ cardRect, cardQ ]);

        this.tradeCoin = this.add.image(400, 286, 'match3', 'Match3_Icon_28').setDisplaySize(28, 28);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'green', 'white' ],
            lifespan: 500,
            speed: { min: 70, max: 190 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(30);

        //  Interactive diplomatic actions
        const actions = [
            { label: 'PROPOSE TREATY', state: 'treaty', x: 185, color: 0xd97706, border: 0xfde68a },
            { label: 'FORGE ALLIANCE', state: 'alliance', x: 400, color: 0x16a34a, border: 0x86efac },
            { label: 'BETRAY! (+80 G)', state: 'betrayal', x: 615, color: 0xdc2626, border: 0xfca5a5 }
        ];

        actions.forEach((act) =>
        {
            const btn = this.add.rectangle(act.x, 512, 194, 44, act.color)
                .setStrokeStyle(2, act.border)
                .setInteractive({ useHandCursor: true });
            this.add.text(act.x, 512, act.label, { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
            btn.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.setState(act.state);
            });
        });

        this.add.text(400, 574, 'Choose diplomatic stances: Propose a Treaty, Forge a profitable Alliance, or trigger a sudden Betrayal', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.trust = 85;
        this.autoDemo = true;
        this.demoTimer = 0;
        this.tradeTimer = 0;
        this.statesOrder = [ 'alliance', 'betrayal', 'treaty' ];
        this.demoIdx = 0;

        this.setState('alliance');
    }

    setState (st)
    {
        this.state = st;
        this.linkGfx.clear();

        if (st === 'treaty')
        {
            this.trust = Math.max(this.trust, 50);
            this.stateBanner.setText('TREATY OFFER').setColor('#fbbf24');
            this.stateDesc.setText('Negotiating borders & non-aggression pact');
            this.attitudeText.setText('ATTITUDE: CAUTIOUS').setColor('#fbbf24');
            this.treatyCard.setVisible(true);
            this.tradeCoin.setVisible(false);

            this.linkGfx.lineStyle(3, 0x94a3b8, 0.9);
            for (let x = 264; x < 536; x += 18)
            {
                this.linkGfx.lineBetween(x, 286, Math.min(x + 10, 536), 286);
            }
        }
        else if (st === 'alliance')
        {
            this.trust = Math.min(100, Math.max(this.trust + 25, 85));
            this.stateBanner.setText('ALLIANCE').setColor('#4ade80');
            this.stateDesc.setText('+25 G Trade  •  Mutual Defense');
            this.attitudeText.setText('ATTITUDE: ALLIED').setColor('#4ade80');
            this.treatyCard.setVisible(false);
            this.tradeCoin.setVisible(true);

            this.linkGfx.lineStyle(10, 0x22c55e, 0.25);
            this.linkGfx.lineBetween(258, 286, 542, 286);
            this.linkGfx.lineStyle(4, 0x4ade80, 1);
            this.linkGfx.lineBetween(258, 286, 542, 286);
            this.sparks.explode(14, 400, 286);
        }
        else
        {
            this.trust = 10;
            this.gold += 80;
            this.goldText.setText(`${this.gold} G`);
            this.stateBanner.setText('BETRAYAL!').setColor('#f87171');
            this.stateDesc.setText('Treaty shattered! Seized +80 G — Trust ruined');
            this.attitudeText.setText('ATTITUDE: HOSTILE').setColor('#f87171');
            this.treatyCard.setVisible(false);
            this.tradeCoin.setVisible(false);

            //  Snapped alliance line with crimson slash
            this.linkGfx.lineStyle(4, 0x22c55e, 0.75);
            this.linkGfx.lineBetween(258, 286, 378, 286);
            this.linkGfx.lineBetween(422, 286, 542, 286);
            this.linkGfx.lineStyle(5, 0xef4444, 1);
            this.linkGfx.lineBetween(378, 248, 422, 324);
            this.linkGfx.lineBetween(422, 248, 378, 324);

            this.sparks.explode(24, 400, 286);
            this.cameras.main.shake(180, 0.006);
        }

        const color = this.trust >= 70 ? 0x22c55e : this.trust >= 40 ? 0xf59e0b : 0xef4444;
        this.trustFill.width = (this.trust / 100) * 186;
        this.trustFill.setFillStyle(color);
        this.trustText.setText(`${this.trust}%`).setColor(this.trust >= 70 ? '#4ade80' : this.trust >= 40 ? '#fbbf24' : '#f87171');
    }

    update (time, delta)
    {
        if (this.state === 'treaty')
        {
            this.treatyCard.y = 286 + Math.sin(time * 0.005) * 6;
        }
        else if (this.state === 'alliance')
        {
            const p = (Math.sin(time * 0.003) + 1) * 0.5;
            this.tradeCoin.x = Phaser.Math.Linear(276, 524, p);
            this.tradeTimer += delta;
            if (this.tradeTimer >= 1200)
            {
                this.tradeTimer = 0;
                this.gold += 25;
                this.goldText.setText(`${this.gold} G`);
            }
        }

        if (!this.autoDemo)
        {
            return;
        }

        this.demoTimer += delta;
        if (this.demoTimer >= 2400)
        {
            this.demoTimer = 0;
            this.demoIdx = (this.demoIdx + 1) % this.statesOrder.length;
            this.setState(this.statesOrder[this.demoIdx]);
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
