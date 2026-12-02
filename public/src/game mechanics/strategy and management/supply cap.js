class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.grid(400, 360, 760, 260, 40, 40, 0x0f172a, 0.5, 0x38bdf8, 0.12);
        this.add.rectangle(400, 536, 800, 128, 0x0f172a, 0.94);

        this.add.text(400, 26, 'Supply Cap', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Supply counter & pip bar
        this.supplyBox = this.add.rectangle(400, 88, 420, 54, 0x0f172a, 0.92).setStrokeStyle(3, 0xef4444);
        this.supplyText = this.add.text(215, 88, 'SUPPLY: 5 / 5', {
            font: 'bold 22px Arial',
            fill: '#f87171'
        }).setOrigin(0, 0.5);

        this.pips = [];
        for (let i = 0; i < 12; i++)
        {
            const pip = this.add.rectangle(412 + i * 16, 88, 12, 22, 0x334155);
            this.pips.push(pip);
        }

        //  Warning banner
        this.alertBanner = this.add.text(400, 146, 'SUPPLY BLOCKED!  BUILD A DEPOT TO EXPAND CAP', {
            font: 'bold 16px Arial',
            fill: '#fca5a5',
            backgroundColor: '#7f1d1d',
            padding: { x: 14, y: 6 }
        }).setOrigin(0.5);

        //  Zone labels
        this.add.text(260, 206, 'ARMY STAGING YARD', { font: 'bold 13px Arial', fill: '#94a3b8' }).setOrigin(0.5);
        this.add.text(650, 206, 'SUPPLY DEPOTS (+4 CAP)', { font: 'bold 13px Arial', fill: '#94a3b8' }).setOrigin(0.5);

        //  3 Depot pads on the right
        this.depotSlots = [
            { x: 650, y: 274, built: true },
            { x: 650, y: 356, built: false },
            { x: 650, y: 438, built: false }
        ];
        this.depotGfx = this.add.graphics();
        this.depotLabels = this.depotSlots.map((slot, i) =>
        {
            const t = this.add.text(slot.x, slot.y, '', {
                font: 'bold 13px Arial',
                fill: '#e2e8f0'
            }).setOrigin(0.5);
            const hit = this.add.rectangle(slot.x, slot.y, 176, 62, 0x000000, 0)
                .setInteractive({ useHandCursor: true });
            hit.on('pointerdown', () =>
            {
                this.autoDemo = false;
                if (!slot.built)
                {
                    this.buildDepot(i);
                }
            });
            return t;
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'blue', 'white' ],
            lifespan: 450,
            speed: { min: 55, max: 140 },
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(30);

        this.units = [];
        this.cap = 5;
        this.autoDemo = true;
        this.demoTimer = 0;
        this.demoStep = 0;

        //  Start right at 5/5 so the Supply Blocked state is unmistakable on load
        for (let i = 0; i < 5; i++)
        {
            this.spawnUnit(true);
        }

        //  Interactive control buttons
        const trainBtn = this.add.rectangle(210, 514, 195, 44, 0x2563eb)
            .setStrokeStyle(2, 0x93c5fd)
            .setInteractive({ useHandCursor: true });
        this.add.text(210, 514, '+ TRAIN UNIT (1)', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        trainBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.tryTrainUnit();
        });

        const depotBtn = this.add.rectangle(440, 514, 215, 44, 0x16a34a)
            .setStrokeStyle(2, 0x86efac)
            .setInteractive({ useHandCursor: true });
        this.add.text(440, 514, '+ BUILD DEPOT (+4 CAP)', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        depotBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            const nextIdx = this.depotSlots.findIndex((s) => !s.built);
            if (nextIdx >= 0)
            {
                this.buildDepot(nextIdx);
            }
        });

        const resetBtn = this.add.rectangle(640, 514, 130, 44, 0x334155)
            .setStrokeStyle(2, 0x94a3b8)
            .setInteractive({ useHandCursor: true });
        this.add.text(640, 514, 'RESET', { font: 'bold 14px Arial', fill: '#e2e8f0' }).setOrigin(0.5);
        resetBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.resetSim();
        });

        this.add.text(400, 574, 'Train units until hitting the Supply Cap  |  Build Supply Depots (or click a pad) to raise your population limit', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.refreshView();
    }

    resetSim ()
    {
        this.units.forEach((u) => u.destroy());
        this.units = [];
        this.depotSlots.forEach((s, i) => { s.built = i === 0; });
        this.cap = 5;
        for (let i = 0; i < 4; i++)
        {
            this.spawnUnit(true);
        }
        this.refreshView();
    }

    spawnUnit (instant)
    {
        const idx = this.units.length;
        const frames = [ 'hero-warrior', 'guard', 'hero-ranger' ];
        const col = idx % 4;
        const row = Math.floor(idx / 4);
        const x = 110 + col * 105;
        const y = 278 + row * 84;
        const u = this.add.image(x, instant ? y : y - 24, 'monsters', frames[idx % 3]).setScale(0.64);
        this.units.push(u);

        if (!instant)
        {
            u.setAlpha(0);
            this.tweens.add({ targets: u, y, alpha: 1, duration: 300, ease: 'Back.easeOut' });
            this.sparks.explode(10, x, y);
        }
    }

    tryTrainUnit ()
    {
        if (this.units.length >= this.cap)
        {
            this.tweens.add({ targets: this.supplyBox, x: 408, duration: 55, yoyo: true, repeat: 3, onComplete: () => { this.supplyBox.x = 400; } });
            this.alertBanner.setText('SUPPLY BLOCKED!  CONSTRUCT MORE DEPOTS').setVisible(true);
            return;
        }

        if (this.units.length >= 12)
        {
            return;
        }

        this.spawnUnit(false);
        this.refreshView();
    }

    buildDepot (idx)
    {
        const slot = this.depotSlots[idx];
        if (slot.built)
        {
            return;
        }
        slot.built = true;
        this.cap = Math.min(12, this.cap + 4);
        this.sparks.explode(18, slot.x, slot.y);
        this.refreshView();
    }

    refreshView ()
    {
        const count = this.units.length;
        const blocked = count >= this.cap;
        this.supplyText.setText(`SUPPLY: ${count} / ${this.cap}`);
        this.supplyText.setColor(blocked ? '#f87171' : '#4ade80');
        this.supplyBox.setStrokeStyle(3, blocked ? 0xef4444 : 0x22c55e);

        this.pips.forEach((pip, i) =>
        {
            if (i < count)
            {
                pip.setFillStyle(blocked ? 0xef4444 : 0x38bdf8);
            }
            else if (i < this.cap)
            {
                pip.setFillStyle(0x166534);
            }
            else
            {
                pip.setFillStyle(0x1e293b);
            }
        });

        this.alertBanner.setVisible(blocked);
        if (blocked)
        {
            this.alertBanner.setText(count >= 12 ? 'MAX ARMY CAPACITY REACHED (12 / 12)' : 'SUPPLY BLOCKED!  BUILD A DEPOT TO EXPAND CAP');
        }

        this.depotGfx.clear();
        this.depotSlots.forEach((slot, i) =>
        {
            if (slot.built)
            {
                this.depotGfx.fillStyle(0x14532d, 1);
                this.depotGfx.fillRoundedRect(slot.x - 88, slot.y - 30, 176, 60, 8);
                this.depotGfx.lineStyle(2.5, 0x4ade80, 1);
                this.depotGfx.strokeRoundedRect(slot.x - 88, slot.y - 30, 176, 60, 8);
                this.depotLabels[i].setText(`DEPOT #${i + 1}  (ONLINE)`).setColor('#86efac');
            }
            else
            {
                this.depotGfx.fillStyle(0x1e293b, 0.7);
                this.depotGfx.fillRoundedRect(slot.x - 88, slot.y - 30, 176, 60, 8);
                this.depotGfx.lineStyle(2, 0x64748b, 0.8);
                this.depotGfx.strokeRoundedRect(slot.x - 88, slot.y - 30, 176, 60, 8);
                this.depotLabels[i].setText(`+ BUILD DEPOT #${i + 1}`).setColor('#94a3b8');
            }
        });
    }

    update (time, delta)
    {
        if (this.alertBanner.visible)
        {
            this.alertBanner.setAlpha(0.72 + Math.sin(time * 0.01) * 0.28);
        }

        if (!this.autoDemo)
        {
            return;
        }

        this.demoTimer += delta;
        if (this.demoTimer >= 1800)
        {
            this.demoTimer = 0;
            this.demoStep++;
            if (this.demoStep === 1)
            {
                this.buildDepot(1);
            }
            else if (this.demoStep <= 4)
            {
                this.tryTrainUnit();
            }
            else if (this.demoStep === 5)
            {
                this.buildDepot(2);
            }
            else if (this.demoStep <= 7)
            {
                this.tryTrainUnit();
            }
            else
            {
                this.demoStep = 0;
                this.resetSim();
                this.tryTrainUnit();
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
