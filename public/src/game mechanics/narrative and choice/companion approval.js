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
        this.add.rectangle(400, 356, 800, 14, 0x334155);
        this.add.rectangle(400, 482, 800, 236, 0x0b101d, 0.92);

        this.add.text(400, 26, 'Companion Approval', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#090d16', strokeThickness: 5
        }).setOrigin(0.5);

        //  Warm campfire glow & rising embers in party camp
        this.add.image(276, 316, 'flares', 'yellow').setScale(2.4).setBlendMode('ADD').setAlpha(0.32);
        this.add.image(620, 294, 'flares', 'red').setScale(1.4).setBlendMode('ADD').setAlpha(0.18);
        this.add.particles(276, 336, 'flares', {
            frame: [ 'yellow', 'red' ], lifespan: 680, speedY: { min: -55, max: -22 },
            speedX: { min: -14, max: 14 }, scale: { start: 0.28, end: 0 },
            blendMode: 'ADD', frequency: 95
        });

        //  Player Hero on left
        this.hero = this.add.image(154, 290, 'monsters', 'hero-warrior').setScale(0.76);
        this.add.text(154, 342, 'PLAYER', { fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#fde047' }).setOrigin(0.5);

        //  Two companions with opposing values
        this.companions = [
            { name: 'LYRA (PALADIN)', frame: 'hero-mage', homeX: 432, y: 288, scale: 0.74, approval: 58, left: false, likes: 'Mercy' },
            { name: 'VEX (ROGUE)', frame: 'assassin', homeX: 644, y: 294, scale: 0.92, approval: 38, left: false, likes: 'Greed' }
        ];

        this.companions.forEach((c) =>
        {
            c.panel = this.add.rectangle(c.homeX, 134, 200, 96, 0x0f172a, 0.92).setStrokeStyle(2, 0x475569);
            c.title = this.add.text(c.homeX, 102, c.name, {
                fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold', color: '#f8fafc'
            }).setOrigin(0.5);
            this.add.rectangle(c.homeX, 128, 166, 14, 0x1e293b).setStrokeStyle(1, 0x64748b);
            c.bar = this.add.rectangle(c.homeX - 81, 128, 100, 10, 0x4ade80).setOrigin(0, 0.5);
            c.status = this.add.text(c.homeX, 152, '', {
                fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#4ade80'
            }).setOrigin(0.5);
            c.note = this.add.text(c.homeX, 170, `Values: ${c.likes}`, {
                fontFamily: 'monospace', fontSize: '11px', color: '#94a3b8'
            }).setOrigin(0.5);

            c.sprite = this.add.image(c.homeX, c.y, 'monsters', c.frame).setScale(c.scale).setFlipX(true);
            c.emptyTag = this.add.text(c.homeX, c.y, 'LEFT THE PARTY!', {
                fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold', color: '#fca5a5',
                backgroundColor: '#7f1d1d', padding: { x: 8, y: 4 }
            }).setOrigin(0.5).setVisible(false);
        });

        this.toastText = this.add.text(400, 404, 'Party members react to your decisions — drop below 20 and they walk out!', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold', color: '#e2e8f0'
        }).setOrigin(0.5);

        //  Interactive party decision buttons
        const choices = [
            { x: 162, label: 'SPARE PRISONER\n(Lyra +25 / Vex -25)', fill: 0x15803d, stroke: 0x4ade80, deltas: [ 25, -25 ] },
            { x: 400, label: 'SHARE CAMP FEAST\n(Both +18 / Rejoin)', fill: 0x1d4ed8, stroke: 0x38bdf8, deltas: [ 18, 18 ] },
            { x: 638, label: 'LOOT THE SHRINE\n(Lyra -25 / Vex +25)', fill: 0x991b1b, stroke: 0xf87171, deltas: [ -25, 25 ] }
        ];
        choices.forEach((ch) =>
        {
            const btn = this.add.rectangle(ch.x, 478, 220, 58, ch.fill)
                .setStrokeStyle(2, ch.stroke).setInteractive({ useHandCursor: true });
            this.add.text(ch.x, 478, ch.label, {
                fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold', color: '#ffffff', align: 'center'
            }).setOrigin(0.5);
            btn.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.makeChoice(ch.deltas);
            });
        });

        this.add.text(400, 568, 'Click any camp decision to shift companion approval — low approval makes companions leave the party', {
            fontFamily: 'Arial', fontSize: '13px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.autoDemo = true;
        this.demoStep = 0;
        this.refreshCompanions();

        //  Auto-demo triggers SPARE PRISONER right away so thumbnail shows +25 Approves and Vex departing!
        this.makeChoice([ 25, -25 ]);
        this.time.addEvent({
            delay: 2600,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                const seq = [ [ 18, 18 ], [ -25, 25 ], [ -25, 25 ], [ 25, -25 ] ];
                this.makeChoice(seq[this.demoStep % seq.length]);
                this.demoStep++;
            }
        });
    }

    makeChoice (deltas)
    {
        const msgs = [];
        this.companions.forEach((c, i) =>
        {
            const d = deltas[i];
            c.approval = Phaser.Math.Clamp(c.approval + d, 0, 100);

            const pop = this.add.text(c.homeX, 224, d > 0 ? `+${d} APPROVES` : `${d} DISAPPROVES`, {
                fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold',
                color: d > 0 ? '#4ade80' : '#f87171', stroke: '#000000', strokeThickness: 4
            }).setOrigin(0.5).setDepth(12);
            this.tweens.add({ targets: pop, y: 182, alpha: 0, duration: 1050, onComplete: () => pop.destroy() });

            msgs.push(`${c.name.split(' ')[0]} ${d > 0 ? 'approves' : 'disapproves'}`);

            if (c.approval < 20 && !c.left)
            {
                c.left = true;
                c.sprite.setFlipX(false);
                this.tweens.add({ targets: c.sprite, x: 860, alpha: 0.25, duration: 550, ease: 'Cubic.easeIn' });
                c.emptyTag.setVisible(true);
            }
            else if (c.approval >= 25 && c.left)
            {
                c.left = false;
                c.sprite.setFlipX(true);
                c.emptyTag.setVisible(false);
                this.tweens.add({ targets: c.sprite, x: c.homeX, alpha: 1, duration: 520, ease: 'Cubic.easeOut' });
            }
        });

        this.toastText.setText(msgs.join('  •  '));
        this.refreshCompanions();
    }

    refreshCompanions ()
    {
        this.companions.forEach((c) =>
        {
            const col = c.approval >= 65 ? 0x4ade80 : (c.approval < 20 ? 0xef4444 : 0xfacc15);
            const hex = c.approval >= 65 ? '#4ade80' : (c.approval < 20 ? '#f87171' : '#fde047');
            const rank = c.approval >= 65 ? 'LOYAL ♥' : (c.approval < 20 ? 'DEPARTED ✕' : 'WARY');
            c.bar.width = Math.max(4, (c.approval / 100) * 162);
            c.bar.setFillStyle(col);
            c.panel.setStrokeStyle(2.5, col);
            c.status.setText(`${rank} (${c.approval}%)`).setColor(hex);
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b101d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
