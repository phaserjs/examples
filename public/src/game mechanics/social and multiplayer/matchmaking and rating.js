class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/sky1.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'sky').setTint(0x334155);

        //  Title
        this.add.text(400, 24, 'Matchmaking & Rating', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Queue Headers
        this.add.text(118, 66, 'QUEUE POOL A', { font: 'bold 14px Arial', fill: '#fde047' }).setOrigin(0.5);
        this.add.text(682, 66, 'QUEUE POOL B', { font: 'bold 14px Arial', fill: '#38bdf8' }).setOrigin(0.5);
        this.add.text(400, 66, 'ELO MATCHMAKER', { font: 'bold 14px Arial', fill: '#4ade80' }).setOrigin(0.5);

        //  Center Match Arena Panel
        this.add.rectangle(400, 258, 326, 336, 0x0b1120, 0.9).setStrokeStyle(2, 0x4ade80);
        this.beamGfx = this.add.graphics();
        this.radarRing = this.add.circle(400, 232, 64, 0x4ade80, 0.08).setStrokeStyle(2, 0x4ade80, 0.6);

        this.matchStatus = this.add.text(400, 118, '★ MATCH FOUND! ★', {
            font: 'bold 20px Arial',
            fill: '#4ade80'
        }).setOrigin(0.5);
        this.deltaTxt = this.add.text(400, 148, 'SKILL GAP: Δ 20 ELO  •  98% FAIR', {
            font: 'bold 13px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);
        this.vsTxt = this.add.text(400, 236, 'VS', { font: 'bold 22px Arial', fill: '#ffffff' }).setOrigin(0.5);
        this.eloResultTxt = this.add.text(400, 368, 'Click SIMULATE to Update Elo Ratings', {
            font: '13px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        //  Queued Players with Elo Skill Ratings
        this.poolA = [
            { name: 'Rookie', elo: 1180, frame: 'scout' },
            { name: 'Knight', elo: 1500, frame: 'hero-warrior' },
            { name: 'Legend', elo: 1920, frame: 'swashbuckler' }
        ];
        this.poolB = [
            { name: 'Squire', elo: 1140, frame: 'goblin' },
            { name: 'Wizard', elo: 1480, frame: 'hero-mage' },
            { name: 'Master', elo: 1960, frame: 'hero-ranger' }
        ];

        this.cardsA = this.buildPool(this.poolA, 118, true);
        this.cardsB = this.buildPool(this.poolB, 682, false);

        //  Matched Center Avatars
        this.matchLeft = this.add.image(316, 236, 'monsters', 'hero-warrior').setScale(0.62);
        this.matchRight = this.add.image(484, 236, 'monsters', 'hero-mage').setScale(0.62).setFlipX(true);
        this.matchLeftTxt = this.add.text(316, 312, '1500 ELO', { font: 'bold 14px Arial', fill: '#fde047' }).setOrigin(0.5);
        this.matchRightTxt = this.add.text(484, 312, '1480 ELO', { font: 'bold 14px Arial', fill: '#38bdf8' }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow', 'blue' ],
            speed: { min: 40, max: 150 },
            lifespan: 380,
            scale: { start: 0.3, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Action Buttons
        const makeBtn = (x, label, color, cb) =>
        {
            const b = this.add.rectangle(x, 488, 224, 40, color, 0.94)
                .setStrokeStyle(2, 0xe2e8f0)
                .setInteractive({ useHandCursor: true });
            this.add.text(x, 488, label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
            b.on('pointerdown', cb);
        };
        makeBtn(276, 'PAIR CLOSEST ELO', 0x2563eb, () =>
        {
            this.autoDemo = false;
            this.pairClosest();
        });
        makeBtn(524, 'SIMULATE MATCH (±ELO)', 0x059669, () =>
        {
            this.autoDemo = false;
            this.simulateMatch();
        });

        this.selA = 1;
        this.selB = 1;
        this.autoDemo = true;
        this.demoTimer = 0;
        this.applyMatch(1, 1);

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Click Any Player in Queue A to Match by Closest Elo Rating  |  Simulate Matches to Shift Ratings', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    tierColor (elo)
    {
        if (elo >= 1800) return '#c084fc';
        if (elo >= 1400) return '#fde047';
        return '#94a3b8';
    }

    buildPool (list, x, isLeft)
    {
        return list.map((p, idx) =>
        {
            const y = 148 + idx * 112;
            const bg = this.add.rectangle(x, y, 174, 92, 0x0f172a, 0.92)
                .setStrokeStyle(2, 0x475569)
                .setInteractive({ useHandCursor: isLeft });
            const icon = this.add.image(x - 46, y, 'monsters', p.frame).setScale(0.38);
            const name = this.add.text(x + 24, y - 16, p.name, { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
            const elo = this.add.text(x + 24, y + 12, `${p.elo} ELO`, { font: 'bold 15px Arial', fill: this.tierColor(p.elo) }).setOrigin(0.5);

            if (isLeft)
            {
                bg.on('pointerdown', () =>
                {
                    this.autoDemo = false;
                    this.matchForIndex(idx);
                });
            }
            return { bg, icon, name, elo, x, y };
        });
    }

    matchForIndex (idxA)
    {
        const targetElo = this.poolA[idxA].elo;
        let bestIdx = 0;
        let bestDiff = Infinity;
        this.poolB.forEach((p, j) =>
        {
            const d = Math.abs(p.elo - targetElo);
            if (d < bestDiff)
            {
                bestDiff = d;
                bestIdx = j;
            }
        });
        this.applyMatch(idxA, bestIdx);
    }

    pairClosest ()
    {
        let bestA = 0;
        let bestB = 0;
        let bestDiff = Infinity;
        this.poolA.forEach((a, i) =>
        {
            this.poolB.forEach((b, j) =>
            {
                const d = Math.abs(a.elo - b.elo);
                if (d < bestDiff)
                {
                    bestDiff = d;
                    bestA = i;
                    bestB = j;
                }
            });
        });
        this.applyMatch(bestA, bestB);
    }

    applyMatch (idxA, idxB)
    {
        this.selA = idxA;
        this.selB = idxB;
        const a = this.poolA[idxA];
        const b = this.poolB[idxB];
        const diff = Math.abs(a.elo - b.elo);
        const fairness = Math.max(50, Math.round(100 - diff / 10));

        this.cardsA.forEach((c, i) =>
        {
            c.elo.setText(`${this.poolA[i].elo} ELO`).setColor(this.tierColor(this.poolA[i].elo));
            c.bg.setStrokeStyle(i === idxA ? 3 : 1, i === idxA ? 0xfbbf24 : 0x334155).setAlpha(i === idxA ? 1 : 0.55);
        });
        this.cardsB.forEach((c, j) =>
        {
            c.elo.setText(`${this.poolB[j].elo} ELO`).setColor(this.tierColor(this.poolB[j].elo));
            c.bg.setStrokeStyle(j === idxB ? 3 : 1, j === idxB ? 0x38bdf8 : 0x334155).setAlpha(j === idxB ? 1 : 0.55);
        });

        this.matchLeft.setFrame(a.frame);
        this.matchRight.setFrame(b.frame);
        this.matchLeftTxt.setText(`${a.name}\n${a.elo} ELO`);
        this.matchRightTxt.setText(`${b.name}\n${b.elo} ELO`);
        this.deltaTxt.setText(`SKILL GAP: Δ ${diff} ELO  •  ${fairness}% FAIR`);

        //  Draw connector lines from selected pool cards into center arena
        this.beamGfx.clear();
        this.beamGfx.lineStyle(3, 0xfbbf24, 0.8);
        this.beamGfx.lineBetween(205, this.cardsA[idxA].y, 268, 236);
        this.beamGfx.lineStyle(3, 0x38bdf8, 0.8);
        this.beamGfx.lineBetween(595, this.cardsB[idxB].y, 532, 236);

        this.sparks.explode(14, 400, 236);
    }

    simulateMatch ()
    {
        const a = this.poolA[this.selA];
        const b = this.poolB[this.selB];
        const expectedA = 1 / (1 + Math.pow(10, (b.elo - a.elo) / 400));
        const aWon = Math.random() < expectedA;
        const delta = Math.max(8, Math.round(32 * ((aWon ? 1 : 0) - expectedA)));

        a.elo += delta;
        b.elo -= delta;
        const signA = delta >= 0 ? `+${delta}` : `${delta}`;
        const signB = -delta >= 0 ? `+${-delta}` : `${-delta}`;
        this.eloResultTxt.setText(aWon
            ? `${a.name} WINS!  (${signA} / ${signB} ELO)`
            : `${b.name} WINS!  (${signA} / ${signB} ELO)`).setColor(aWon ? '#fde047' : '#38bdf8');
        this.applyMatch(this.selA, this.selB);
    }

    update (time, delta)
    {
        const s = 1 + Math.sin(time / 240) * 0.14;
        this.radarRing.setScale(s);

        if (this.autoDemo)
        {
            this.demoTimer += delta;
            if (this.demoTimer > 2800)
            {
                this.demoTimer = 0;
                this.matchForIndex((this.selA + 1) % 3);
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b1120',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
