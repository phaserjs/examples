class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.circle(400, 290, 215, 0x0f172a, 0.45).setStrokeStyle(2, 0x334155);
        this.add.rectangle(400, 540, 800, 120, 0x0f172a, 0.94);

        this.add.text(400, 26, 'Rock-Paper-Scissors Units', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.arrowGfx = this.add.graphics().setDepth(2);
        this.pulse = this.add.circle(400, 290, 8, 0xfacc15).setDepth(12);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            lifespan: 420,
            speed: { min: 60, max: 160 },
            scale: { start: 0.42, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(25);

        //  Counter triangle: Warrior -> Ranger -> Pikeman -> Warrior
        this.units = [
            { id: 0, name: 'WARRIOR', frame: 'hero-warrior', x: 400, y: 146, color: 0xef4444, scale: 0.62, beats: 1 },
            { id: 1, name: 'RANGER', frame: 'hero-ranger', x: 615, y: 378, color: 0x22c55e, scale: 0.60, beats: 2 },
            { id: 2, name: 'PIKEMAN', frame: 'frogman', x: 185, y: 378, color: 0x3b82f6, scale: 0.50, beats: 0 }
        ];

        this.cards = this.units.map((u, idx) =>
        {
            const bg = this.add.rectangle(u.x, u.y, 166, 126, 0x1e293b, 0.94)
                .setStrokeStyle(3, u.color)
                .setInteractive({ useHandCursor: true })
                .setDepth(5);

            const sprite = this.add.image(u.x, u.y - 12, 'monsters', u.frame)
                .setScale(u.scale)
                .setDepth(6);

            const tag = this.add.text(u.x, u.y + 46, `${u.name} [${idx + 1}]`, {
                font: 'bold 14px Arial',
                fill: '#ffffff',
                stroke: '#000000',
                strokeThickness: 3
            }).setOrigin(0.5).setDepth(7);

            bg.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.selectMatchup(u.id, this.enemyId);
            });

            return { ...u, bg, sprite, tag };
        });

        //  Center counter multiplier badge
        this.centerTitle = this.add.text(400, 286, '2x COUNTER!', {
            font: 'bold 20px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.centerSub = this.add.text(400, 314, 'WARRIOR beats RANGER', {
            font: 'bold 14px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5).setDepth(10);

        //  Bottom clash summary & enemy switcher
        this.clashText = this.add.text(285, 514, '', {
            font: 'bold 16px Arial',
            fill: '#4ade80'
        }).setOrigin(0.5);

        const foeBtn = this.add.rectangle(645, 514, 210, 40, 0x334155)
            .setStrokeStyle(2, 0xf87171)
            .setInteractive({ useHandCursor: true });
        this.foeBtnText = this.add.text(645, 514, 'SWITCH ENEMY: RANGER', {
            font: 'bold 13px Arial',
            fill: '#fecaca'
        }).setOrigin(0.5);

        foeBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.selectMatchup(this.playerId, (this.enemyId + 1) % 3);
        });

        this.input.keyboard.on('keydown-ONE', () => { this.autoDemo = false; this.selectMatchup(0, this.enemyId); });
        this.input.keyboard.on('keydown-TWO', () => { this.autoDemo = false; this.selectMatchup(1, this.enemyId); });
        this.input.keyboard.on('keydown-THREE', () => { this.autoDemo = false; this.selectMatchup(2, this.enemyId); });

        this.add.text(400, 574, 'Click any unit (or press 1 / 2 / 3) to deploy it  |  Click SWITCH ENEMY to test counter multipliers', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.autoDemo = true;
        this.demoTimer = 0;
        this.pulseT = 0.45;
        this.playerId = 0;
        this.enemyId = 1;
        this.activeEdge = 0;

        this.selectMatchup(0, 1);
    }

    selectMatchup (pId, eId)
    {
        this.playerId = pId;
        this.enemyId = eId;

        const p = this.units[pId];
        const e = this.units[eId];

        this.foeBtnText.setText(`SWITCH ENEMY: ${e.name}`);

        if (p.beats === e.id)
        {
            this.activeEdge = p.id;
            this.centerTitle.setText('2x COUNTER!').setColor('#4ade80');
            this.centerSub.setText(`${p.name} counters ${e.name}`);
            this.clashText.setText(`YOUR ${p.name} vs ENEMY ${e.name}:  WIN  (200% DMG)`).setColor('#4ade80');
            this.sparks.explode(14, e.x, e.y);
            this.tweens.add({ targets: this.cards[e.id].sprite, scale: e.scale * 0.88, duration: 90, yoyo: true });
        }
        else if (e.beats === p.id)
        {
            this.activeEdge = e.id;
            this.centerTitle.setText('0.5x COUNTERED!').setColor('#f87171');
            this.centerSub.setText(`${e.name} counters ${p.name}`);
            this.clashText.setText(`YOUR ${p.name} vs ENEMY ${e.name}:  WEAK  (50% DMG)`).setColor('#f87171');
            this.sparks.explode(14, p.x, p.y);
            this.tweens.add({ targets: this.cards[p.id].sprite, scale: p.scale * 0.88, duration: 90, yoyo: true });
        }
        else
        {
            this.activeEdge = p.id;
            this.centerTitle.setText('1x EVEN MATCH').setColor('#fde047');
            this.centerSub.setText(`${p.name} vs ${e.name} (Mirror)`);
            this.clashText.setText(`YOUR ${p.name} vs ENEMY ${e.name}:  EVEN  (100% DMG)`).setColor('#fde047');
        }

        this.drawTriangle();
    }

    drawTriangle ()
    {
        this.arrowGfx.clear();

        for (let i = 0; i < 3; i++)
        {
            const a = this.units[i];
            const b = this.units[(i + 1) % 3];
            const isActive = i === this.activeEdge;

            const sx = Phaser.Math.Linear(a.x, b.x, 0.28);
            const sy = Phaser.Math.Linear(a.y, b.y, 0.28);
            const ex = Phaser.Math.Linear(a.x, b.x, 0.72);
            const ey = Phaser.Math.Linear(a.y, b.y, 0.72);

            this.arrowGfx.lineStyle(isActive ? 5 : 2.5, isActive ? 0xfacc15 : 0x64748b, isActive ? 1 : 0.65);
            this.arrowGfx.lineBetween(sx, sy, ex, ey);

            //  Directional arrowhead
            const ang = Phaser.Math.Angle.Between(sx, sy, ex, ey);
            const head = 13;
            this.arrowGfx.fillStyle(isActive ? 0xfacc15 : 0x64748b, 1);
            this.arrowGfx.fillTriangle(
                ex, ey,
                ex - Math.cos(ang - 0.5) * head, ey - Math.sin(ang - 0.5) * head,
                ex - Math.cos(ang + 0.5) * head, ey - Math.sin(ang + 0.5) * head
            );
        }

        this.cards.forEach((c) =>
        {
            const isPlayer = c.id === this.playerId;
            const isEnemy = c.id === this.enemyId;
            c.bg.setStrokeStyle(isPlayer || isEnemy ? 4 : 2, isPlayer ? 0x38bdf8 : isEnemy ? 0xf87171 : c.color);
            c.bg.setFillStyle(isPlayer ? 0x0c4a6e : isEnemy ? 0x450a0a : 0x1e293b, 0.94);
        });
    }

    update (time, delta)
    {
        this.pulseT = (this.pulseT + (delta / 1000) * 0.85) % 1;
        const a = this.units[this.activeEdge];
        const b = this.units[(this.activeEdge + 1) % 3];
        const t = 0.28 + this.pulseT * 0.44;
        this.pulse.setPosition(Phaser.Math.Linear(a.x, b.x, t), Phaser.Math.Linear(a.y, b.y, t));

        if (!this.autoDemo)
        {
            return;
        }

        this.demoTimer += delta;
        if (this.demoTimer >= 2100)
        {
            this.demoTimer = 0;
            const next = (this.playerId + 1) % 3;
            this.selectMatchup(next, (next + 1) % 3);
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
