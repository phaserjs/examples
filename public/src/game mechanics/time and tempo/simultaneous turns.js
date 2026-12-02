class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('crate', 'assets/sprites/crate32.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Tactical arena background grid
        this.add.grid(400, 326, 720, 380, 60, 60, 0x0f172a, 1, 0x1e293b, 1).setAltFillStyle(0x131d33, 1);
        this.add.rectangle(400, 326, 720, 380, 0x000000, 0).setStrokeStyle(2, 0x334155);

        //  Title
        this.add.text(400, 26, 'Simultaneous Turns', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Phase Banner & Resolve Button
        this.phaseBanner = this.add.rectangle(265, 84, 440, 42, 0x0c4a6e, 0.94).setStrokeStyle(2, 0x38bdf8);
        this.phaseText = this.add.text(265, 84, 'PHASE 1: PLAN SECRET ORDERS', {
            font: 'bold 16px Arial',
            fill: '#e0f2fe'
        }).setOrigin(0.5);

        this.commitBtn = this.add.rectangle(635, 84, 240, 42, 0x15803d, 0.96)
            .setStrokeStyle(2, 0x4ade80)
            .setInteractive({ useHandCursor: true });
        this.commitLabel = this.add.text(635, 84, 'RESOLVE TOGETHER (SPACE)', {
            font: 'bold 14px Arial',
            fill: '#dcfce7'
        }).setOrigin(0.5);
        this.commitBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.commitTurn();
        });

        //  Central contested star objective & tactical cover crates
        this.objective = this.add.image(400, 326, 'star').setScale(0.36);
        this.tweens.add({ targets: this.objective, angle: 360, duration: 8000, repeat: -1 });
        for (const pos of [ [ 300, 236 ], [ 500, 416 ] ])
        {
            this.add.image(pos[0], pos[1], 'crate').setScale(1.3);
        }

        //  Graphics layer for planned dashed trajectories & crossfire
        this.planGfx = this.add.graphics().setDepth(4);

        //  Blue squad (left) vs Red squad (right) with team rings
        this.blue = [
            { spr: this.add.image(140, 236, 'monsters', 'hero-warrior').setScale(0.50).setDepth(6), start: { x: 140, y: 236 }, dest: { x: 380, y: 210 }, name: 'BLUE 1' },
            { spr: this.add.image(140, 416, 'monsters', 'scout').setScale(0.50).setDepth(6), start: { x: 140, y: 416 }, dest: { x: 355, y: 365 }, name: 'BLUE 2' }
        ];
        this.red = [
            { spr: this.add.image(660, 236, 'monsters', 'assassin').setScale(0.50).setFlipX(true).setDepth(6), start: { x: 660, y: 236 }, dest: { x: 435, y: 270 }, name: 'RED 1' },
            { spr: this.add.image(660, 416, 'monsters', 'skeletalwarrior').setScale(0.50).setFlipX(true).setDepth(6), start: { x: 660, y: 416 }, dest: { x: 425, y: 435 }, name: 'RED 2' }
        ];
        for (const u of this.blue)
        {
            u.ring = this.add.circle(u.spr.x, u.spr.y + 12, 24, 0x38bdf8, 0.16).setStrokeStyle(2, 0x38bdf8).setDepth(5);
        }
        for (const u of this.red)
        {
            u.ring = this.add.circle(u.spr.x, u.spr.y + 12, 24, 0xf87171, 0.16).setStrokeStyle(2, 0xf87171).setDepth(5);
        }

        this.secretBadges = this.red.map((u) => this.add.text(u.spr.x, u.spr.y - 46, 'SECRET ? ?', {
            font: 'bold 13px Arial',
            fill: '#fca5a5',
            stroke: '#450a0a',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(8));

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'red', 'yellow', 'white' ],
            speed: { min: 60, max: 180 },
            lifespan: 420,
            scale: { start: 0.36, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(10);

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.92).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'PLAN: Click Arena to Set Blue Waypoints (Red Plans Secretly)  |  SPACE / Button to Resolve Together!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        //  Click arena during PLAN phase to set Blue destinations (alternates Blue 1 / Blue 2)
        this.selectedBlue = 0;
        this.input.on('pointerdown', (p) =>
        {
            if (this.phase !== 'PLAN')
            {
                return;
            }
            if (p.x > 60 && p.x < 740 && p.y > 145 && p.y < 510)
            {
                this.autoDemo = false;
                const u = this.blue[this.selectedBlue];
                u.dest = { x: p.x, y: p.y };
                this.selectedBlue = (this.selectedBlue + 1) % this.blue.length;
                this.drawPlans(false);
            }
        });

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.commitTurn();
        });

        this.turn = 1;
        this.phase = 'PLAN';
        this.autoDemo = true;
        this.drawPlans(false);

        //  Auto-demo commits shortly after boot so thumbnail captures dramatic simultaneous resolution!
        this.time.delayedCall(260, () =>
        {
            if (this.autoDemo)
            {
                this.commitTurn();
            }
        });
    }

    drawDashedLine (g, x1, y1, x2, y2, color)
    {
        g.lineStyle(3, color, 0.9);
        const steps = 14;
        for (let i = 0; i < steps; i += 2)
        {
            const t1 = i / steps;
            const t2 = Math.min(1, (i + 1) / steps);
            g.lineBetween(
                Phaser.Math.Linear(x1, x2, t1),
                Phaser.Math.Linear(y1, y2, t1),
                Phaser.Math.Linear(x1, x2, t2),
                Phaser.Math.Linear(y1, y2, t2)
            );
        }
        g.fillStyle(color, 0.9);
        g.fillCircle(x2, y2, 7);
    }

    drawPlans (revealRed)
    {
        const g = this.planGfx;
        g.clear();

        for (const u of this.blue)
        {
            this.drawDashedLine(g, u.start.x, u.start.y, u.dest.x, u.dest.y, 0x38bdf8);
        }

        for (let i = 0; i < this.red.length; i++)
        {
            const u = this.red[i];
            this.secretBadges[i].setPosition(u.spr.x, u.spr.y - 46).setVisible(!revealRed);
            if (revealRed)
            {
                this.drawDashedLine(g, u.start.x, u.start.y, u.dest.x, u.dest.y, 0xf87171);
            }
        }
    }

    commitTurn ()
    {
        if (this.phase !== 'PLAN')
        {
            return;
        }
        this.phase = 'RESOLVE';
        this.phaseBanner.setFillStyle(0x7c2d12, 0.94).setStrokeStyle(2, 0xfbbf24);
        this.phaseText.setText(`TURN ${this.turn}: SIMULTANEOUS RESOLVE!`).setColor('#fef08a');
        this.commitLabel.setText('RESOLVING...');
        this.drawPlans(true);

        //  Execute ALL blue and red movement orders simultaneously!
        const allUnits = [ ...this.blue, ...this.red ];
        for (const u of allUnits)
        {
            this.tweens.add({
                targets: u.spr,
                x: u.dest.x,
                y: u.dest.y,
                duration: 1300,
                ease: 'Sine.easeInOut',
                onUpdate: () => u.ring.setPosition(u.spr.x, u.spr.y + 12)
            });
        }

        //  Mid-resolve clash sparks when paths cross near center
        this.time.delayedCall(580, () =>
        {
            this.sparks.explode(18, 400, 305);
            const clash = this.add.text(400, 290, 'SIMULTANEOUS CLASH!', {
                font: 'bold 18px Arial',
                fill: '#fde047',
                stroke: '#000000',
                strokeThickness: 4
            }).setOrigin(0.5).setDepth(12);
            this.tweens.add({ targets: clash, y: 256, alpha: 0, duration: 850, onComplete: () => clash.destroy() });
        });

        //  After resolution finishes, prepare next secret planning phase
        this.time.delayedCall(1500, () =>
        {
            this.turn++;
            this.phase = 'PLAN';
            this.phaseBanner.setFillStyle(0x0c4a6e, 0.94).setStrokeStyle(2, 0x38bdf8);
            this.phaseText.setText(`TURN ${this.turn}: PLAN SECRET ORDERS`).setColor('#e0f2fe');
            this.commitLabel.setText('RESOLVE TOGETHER (SPACE)');

            for (const u of this.blue)
            {
                u.start = { x: u.spr.x, y: u.spr.y };
                u.dest = {
                    x: Phaser.Math.Clamp(u.start.x + Phaser.Math.Between(-140, 160), 110, 680),
                    y: Phaser.Math.Clamp(u.start.y + Phaser.Math.Between(-90, 90), 175, 475)
                };
            }
            for (const u of this.red)
            {
                u.start = { x: u.spr.x, y: u.spr.y };
                u.dest = {
                    x: Phaser.Math.Clamp(u.start.x + Phaser.Math.Between(-160, 140), 120, 690),
                    y: Phaser.Math.Clamp(u.start.y + Phaser.Math.Between(-90, 90), 175, 475)
                };
            }
            this.drawPlans(false);

            if (this.autoDemo)
            {
                this.time.delayedCall(1400, () =>
                {
                    if (this.autoDemo)
                    {
                        this.commitTurn();
                    }
                });
            }
        });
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
