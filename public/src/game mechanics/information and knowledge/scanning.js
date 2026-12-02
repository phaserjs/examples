class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('hunter', 'assets/sprites/exocet_spaceman.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Subtle sci-fi visor scanline grid
        const gridGfx = this.add.graphics();
        gridGfx.lineStyle(1, 0x38bdf8, 0.08);
        for (let x = 0; x <= 800; x += 40)
        {
            gridGfx.lineBetween(x, 0, x, 600);
        }
        for (let y = 0; y <= 600; y += 40)
        {
            gridGfx.lineBetween(0, y, 800, y);
        }

        this.add.text(400, 26, 'Scanning', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#041221', strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        //  Visor status bar
        this.add.rectangle(116, 76, 178, 28, 0x082f49, 0.9).setStrokeStyle(1.5, 0x38bdf8);
        this.visorLabel = this.add.text(116, 76, 'SCAN VISOR: ACTIVE', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#38bdf8'
        }).setOrigin(0.5);

        //  Hunter emitting the scan pulses
        this.hunter = this.add.image(118, 366, 'hunter').setScale(0.84).setDepth(6);
        this.visorOrigin = { x: 154, y: 328 };

        //  Three scannable world targets with hidden dossiers
        this.targets = [
            {
                x: 374, y: 248, key: 'monsters', frame: 'magmagolem', scale: 0.62, box: 112,
                name: 'MAGMA GOLEM', weak: 'WEAK: ICE / COLD', stat: 'HP: 420  |  ARMOR: HIGH',
                lore: 'Superheated core fractures\nwhen struck by cryo attacks.',
                panelX: 634, panelY: 156, scanned: false
            },
            {
                x: 642, y: 368, key: 'monsters', frame: 'giantspider', scale: 0.56, box: 108,
                name: 'VOID ARACHNID', weak: 'WEAK: SHOCK / LIGHT', stat: 'HP: 185  |  SPEED: FAST',
                lore: 'Clings to shadows. Flash or\nelectric pulse stuns for 3s.',
                panelX: 626, panelY: 162, scanned: false
            },
            {
                x: 378, y: 446, key: 'crate', frame: null, scale: 1.05, box: 84,
                name: 'SEALED RELAY', weak: 'WEAK: THERMAL BEAM', stat: 'STATUS: LOCKED',
                lore: 'Bypass security seal by\nheating the rusted latch.',
                panelX: 626, panelY: 162, scanned: false
            }
        ];

        this.targets.forEach((t, idx) =>
        {
            const sprite = t.frame
                ? this.add.image(t.x, t.y, t.key, t.frame).setScale(t.scale)
                : this.add.image(t.x, t.y, t.key).setScale(t.scale);
            sprite.setDepth(6).setInteractive({ useHandCursor: true });

            const tag = this.add.text(t.x, t.y + t.box * 0.56, '???', {
                fontFamily: 'monospace', fontSize: '11px', fontStyle: 'bold',
                color: '#94a3b8', backgroundColor: '#09111f', padding: { x: 5, y: 2 }
            }).setOrigin(0.5).setDepth(9);

            sprite.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.startScan(idx);
            });

            t.sprite = sprite;
            t.tag = tag;
        });

        this.scanGfx = this.add.graphics().setDepth(10);

        //  Holographic readout dossier panel (top-right)
        this.dossier = this.add.container(634, 156).setDepth(15).setAlpha(0);
        const pBg = this.add.rectangle(0, 0, 272, 134, 0x062036, 0.94).setStrokeStyle(2, 0x38bdf8);
        this.dTitle = this.add.text(-122, -52, '', { fontFamily: 'monospace', fontSize: '15px', fontStyle: 'bold', color: '#7dd3fc' });
        this.dWeak = this.add.text(-122, -26, '', {
            fontFamily: 'monospace', fontSize: '13px', fontStyle: 'bold',
            color: '#041221', backgroundColor: '#38bdf8', padding: { x: 6, y: 2 }
        });
        this.dStat = this.add.text(-122, 4, '', { fontFamily: 'monospace', fontSize: '12px', color: '#bae6fd' });
        this.dLore = this.add.text(-122, 26, '', { fontFamily: 'Arial', fontSize: '12px', color: '#e0f2fe', lineSpacing: 3 });
        this.dossier.add([ pBg, this.dTitle, this.dWeak, this.dStat, this.dLore ]);

        //  Scan pulse button
        const pulseBtn = this.add.rectangle(116, 506, 158, 36, 0x0284c7)
            .setStrokeStyle(2, 0x7dd3fc).setInteractive({ useHandCursor: true }).setDepth(18);
        this.add.text(116, 506, 'SCAN NEXT (SPACE)', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold', color: '#ffffff'
        }).setOrigin(0.5).setDepth(19);
        pulseBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.startScan((this.activeIdx + 1) % this.targets.length);
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: 'blue', lifespan: 380, speed: { min: 40, max: 110 },
            scale: { start: 0.3, end: 0 }, blendMode: 'ADD', emitting: false
        }).setDepth(14);

        this.add.text(400, 570, 'Click any enemy or object (or press SPACE) to send a sonar scan pulse and reveal hidden weaknesses', {
            fontFamily: 'Arial', fontSize: '13px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.startScan((this.activeIdx + 1) % this.targets.length);
        });

        this.autoDemo = true;
        this.activeIdx = 0;
        this.waveRadius = 170; //  Mid-wave at startup so thumbnail shows active scan wave + locked readout
        this.scanProgress = 0.65;
        this.startScan(0, true);

        this.time.addEvent({
            delay: 3000,
            loop: true,
            callback: () =>
            {
                if (this.autoDemo)
                {
                    this.startScan((this.activeIdx + 1) % this.targets.length);
                }
            }
        });
    }

    startScan (idx, instant)
    {
        this.activeIdx = idx;
        this.waveRadius = instant ? 180 : 12;
        this.scanProgress = instant ? 1 : 0;

        if (instant)
        {
            this.revealTarget(this.targets[idx]);
        }
        else
        {
            this.dossier.setAlpha(0.35);
            this.dTitle.setText('SCANNING TARGET...');
            this.dWeak.setText('ANALYZING SIGNATURE...');
            this.dStat.setText('');
            this.dLore.setText('');
        }
    }

    revealTarget (t)
    {
        t.scanned = true;
        t.tag.setText(t.name).setColor('#38bdf8');
        this.dTitle.setText(`✓ ${t.name}`);
        this.dWeak.setText(t.weak);
        this.dStat.setText(t.stat);
        this.dLore.setText(t.lore);
        this.dossier.setAlpha(1);
        this.sparks.explode(12, t.x, t.y);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const t = this.targets[this.activeIdx];
        const dist = Phaser.Math.Distance.Between(this.visorOrigin.x, this.visorOrigin.y, t.x, t.y);

        this.waveRadius += dt * 360;
        if (this.waveRadius > 560)
        {
            this.waveRadius = 18;
        }

        if (this.scanProgress < 1 && this.waveRadius >= dist * 0.7)
        {
            this.scanProgress = Math.min(1, this.scanProgress + dt * 2.2);
            if (this.scanProgress >= 1)
            {
                this.revealTarget(t);
            }
        }

        this.scanGfx.clear();

        //  Two staggered expanding sonar pulse rings from the visor
        [ this.waveRadius, (this.waveRadius + 280) % 560 ].forEach((r) =>
        {
            const a = Phaser.Math.Clamp(1 - r / 560, 0, 0.85);
            this.scanGfx.lineStyle(3, 0x38bdf8, a);
            this.scanGfx.strokeCircle(this.visorOrigin.x, this.visorOrigin.y, r);
        });

        //  Faint scan cone beam from visor toward locked target
        this.scanGfx.fillStyle(0x38bdf8, 0.13);
        this.scanGfx.fillTriangle(
            this.visorOrigin.x, this.visorOrigin.y,
            t.x, t.y - t.box * 0.45,
            t.x, t.y + t.box * 0.45
        );

        //  Animated corner targeting brackets around active target
        const half = t.box * 0.5 + Math.sin(time * 0.008) * 3;
        const arm = 18;
        this.scanGfx.lineStyle(3, 0x38bdf8, 0.95);
        const corners = [
            [ -1, -1 ], [ 1, -1 ], [ 1, 1 ], [ -1, 1 ]
        ];
        corners.forEach(([ sx, sy ]) =>
        {
            const cx = t.x + sx * half;
            const cy = t.y + sy * half;
            this.scanGfx.lineBetween(cx, cy, cx - sx * arm, cy);
            this.scanGfx.lineBetween(cx, cy, cx, cy - sy * arm);
        });

        //  Leader line connecting locked target to holographic dossier panel
        this.scanGfx.lineStyle(2, 0x38bdf8, 0.85);
        this.scanGfx.lineBetween(t.x + half, t.y - half * 0.6, 498, 156);
        this.scanGfx.fillStyle(0x38bdf8, 1);
        this.scanGfx.fillCircle(t.x + half, t.y - half * 0.6, 4);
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
