class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x334155);
        this.add.rectangle(400, 566, 800, 68, 0x090d16, 0.94);

        this.add.text(400, 24, 'Production Chains', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Three chained machines: Miner -> Smelter -> Assembler -> Storage
        this.machines = [
            { name: 'MINER', item: 'ORE', x: 108, level: 2, baseRate: 0.7, step: 0.45, color: 0x94a3b8, queue: 99, progress: 0.5 },
            { name: 'SMELTER', item: 'BAR', x: 336, level: 1, baseRate: 0.55, step: 0.45, color: 0xf59e0b, queue: 3, progress: 0.3 },
            { name: 'ASSEMBLER', item: 'PART', x: 564, level: 2, baseRate: 0.65, step: 0.45, color: 0x38bdf8, queue: 1, progress: 0.6 }
        ];

        this.beltGfx = this.add.graphics();
        this.machGfx = this.add.graphics();

        //  Top telemetry pills
        this.add.rectangle(152, 70, 224, 34, 0x0f172a, 0.9).setStrokeStyle(2, 0x38bdf8);
        this.rateText = this.add.text(152, 70, '', { font: 'bold 14px Arial', fill: '#7dd3fc' }).setOrigin(0.5);

        this.add.rectangle(404, 70, 248, 34, 0x0f172a, 0.9).setStrokeStyle(2, 0xf97316);
        this.bottleText = this.add.text(404, 70, '', { font: 'bold 14px Arial', fill: '#fdba74' }).setOrigin(0.5);

        this.add.rectangle(664, 70, 210, 34, 0x0f172a, 0.9).setStrokeStyle(2, 0x4ade80);
        this.stockText = this.add.text(664, 70, '', { font: 'bold 14px Arial', fill: '#86efac' }).setOrigin(0.5);

        //  Machine headers, core product icons, queue readouts, and upgrade buttons
        const coreIcons = [
            { frame: 'Match3_Icon_24', tint: 0xcbd5e1 },
            { frame: 'Match3_Icon_21', tint: 0xffffff },
            { frame: 'Match3_Icon_23', tint: 0xffffff }
        ];
        this.machTexts = [];
        this.upgBtns = [];
        this.machines.forEach((m, idx) =>
        {
            this.add.image(m.x, 255, 'match3', coreIcons[idx].frame)
                .setDisplaySize(34, 34)
                .setTint(coreIcons[idx].tint)
                .setDepth(5);

            this.add.text(m.x, 198, m.name, {
                font: 'bold 15px Arial',
                fill: '#ffffff',
                stroke: '#000000',
                strokeThickness: 3
            }).setOrigin(0.5);

            const info = this.add.text(m.x, 348, '', {
                font: 'bold 13px Arial',
                fill: '#e2e8f0',
                align: 'center'
            }).setOrigin(0.5);

            const warn = this.add.text(m.x, 168, 'BOTTLENECK!', {
                font: 'bold 12px Arial',
                fill: '#fb923c',
                stroke: '#000000',
                strokeThickness: 3
            }).setOrigin(0.5).setVisible(false);

            this.machTexts.push({ info, warn });

            const btn = this.add.rectangle(m.x, 456, 178, 42, 0x1e293b)
                .setStrokeStyle(2, m.color)
                .setInteractive({ useHandCursor: true });
            const lbl = this.add.text(m.x, 456, '', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);

            btn.on('pointerdown', () => this.upgradeMachine(idx));
            this.upgBtns.push({ btn, lbl });
        });

        //  Output Storage Bay label
        this.add.text(722, 198, 'STORAGE', {
            font: 'bold 15px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        const resetBtn = this.add.rectangle(722, 456, 108, 42, 0x334155)
            .setStrokeStyle(2, 0x64748b)
            .setInteractive({ useHandCursor: true });
        this.add.text(722, 456, 'RESET', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        resetBtn.on('pointerdown', () => this.resetChain());

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'white' ],
            lifespan: 360,
            speed: { min: 40, max: 130 },
            scale: { start: 0.35, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.beltOffset = 0;
        this.belt1 = [];
        this.belt2 = [];
        this.storedParts = 7;

        //  Pre-seed active items along both belts so full factory flow is immediately visible
        this.spawnBeltItem(1, 170);
        this.spawnBeltItem(1, 224);
        this.spawnBeltItem(2, 396);
        this.spawnBeltItem(2, 448);

        this.refreshUI();

        this.add.text(400, 568, 'Machines feed the next stage in sequence — Upgrade the bottleneck machine to boost total factory throughput!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    getRate (m)
    {
        return Number((m.baseRate + (m.level - 1) * m.step).toFixed(2));
    }

    spawnBeltItem (beltIdx, x)
    {
        if (beltIdx === 1)
        {
            const ore = this.add.image(x, 266, 'match3', 'Match3_Icon_24').setDisplaySize(30, 30).setTint(0x94a3b8);
            this.belt1.push(ore);
        }
        else
        {
            const bar = this.add.image(x, 266, 'match3', 'Match3_Icon_21').setDisplaySize(30, 30);
            this.belt2.push(bar);
        }
    }

    upgradeMachine (idx)
    {
        const m = this.machines[idx];
        if (m.level >= 5)
        {
            return;
        }
        m.level++;
        this.sparks.explode(16, m.x, 266);
        this.refreshUI();
    }

    resetChain ()
    {
        this.machines[0].level = 2;
        this.machines[1].level = 1;
        this.machines[2].level = 2;
        this.machines[1].queue = 3;
        this.machines[2].queue = 1;
        this.storedParts = 0;
        this.refreshUI();
    }

    refreshUI ()
    {
        const rates = this.machines.map((m) => this.getRate(m));
        const minRate = Math.min(...rates);
        const bottleneckIdx = rates.indexOf(minRate);

        this.rateText.setText(`THROUGHPUT: ${minRate.toFixed(2)} PARTS/S`);
        this.bottleText.setText(`BOTTLENECK: ${this.machines[bottleneckIdx].name}`);
        this.stockText.setText(`STORED PARTS: ${this.storedParts}`);

        this.machines.forEach((m, idx) =>
        {
            const rate = rates[idx];
            const qText = idx === 0 ? 'INFINITE ORE' : `IN QUEUE: ${m.queue}`;
            this.machTexts[idx].info.setText(`LV ${m.level}  (${rate.toFixed(2)}/s)\n${qText}`);
            this.machTexts[idx].warn.setVisible(idx === bottleneckIdx);

            const { btn, lbl } = this.upgBtns[idx];
            if (m.level >= 5)
            {
                btn.setFillStyle(0x0f172a).setStrokeStyle(2, 0x475569);
                lbl.setText(`${m.name} MAX`).setColor('#94a3b8');
            }
            else
            {
                const isBottleneck = idx === bottleneckIdx;
                btn.setFillStyle(isBottleneck ? 0x9a3412 : 0x1e293b)
                    .setStrokeStyle(isBottleneck ? 3 : 2, isBottleneck ? 0xfacc15 : m.color);
                lbl.setText(`${m.name} +0.45/s`).setColor('#ffffff');
            }
        });
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.beltOffset = (this.beltOffset + 78 * dt) % 24;

        //  Process each machine at its current speed
        this.machines.forEach((m, idx) =>
        {
            const hasInput = idx === 0 || m.queue > 0;
            const notBlocked = idx === 2 || (idx === 0 ? this.belt1.length < 5 : this.belt2.length < 5);

            if (hasInput && notBlocked)
            {
                m.progress += this.getRate(m) * dt;
                if (m.progress >= 1)
                {
                    m.progress -= 1;
                    if (idx === 0)
                    {
                        this.spawnBeltItem(1, 166);
                    }
                    else if (idx === 1)
                    {
                        m.queue--;
                        this.spawnBeltItem(2, 394);
                        this.sparks.explode(6, 390, 266);
                    }
                    else
                    {
                        m.queue--;
                        this.storedParts++;
                        this.sparks.explode(10, 650, 266);
                    }
                    this.refreshUI();
                }
            }
        });

        //  Advance Belt 1 (Ore -> Smelter)
        for (let i = this.belt1.length - 1; i >= 0; i--)
        {
            const item = this.belt1[i];
            item.x += 58 * dt;
            if (item.x >= 286)
            {
                item.destroy();
                this.belt1.splice(i, 1);
                this.machines[1].queue = Math.min(9, this.machines[1].queue + 1);
                this.refreshUI();
            }
        }

        //  Advance Belt 2 (Bars -> Assembler)
        for (let i = this.belt2.length - 1; i >= 0; i--)
        {
            const item = this.belt2[i];
            item.x += 58 * dt;
            if (item.x >= 514)
            {
                item.destroy();
                this.belt2.splice(i, 1);
                this.machines[2].queue = Math.min(9, this.machines[2].queue + 1);
                this.refreshUI();
            }
        }

        //  Draw animated conveyor belts
        this.beltGfx.clear();
        const drawBelt = (x1, w) =>
        {
            this.beltGfx.fillStyle(0x1e293b, 1);
            this.beltGfx.fillRoundedRect(x1, 246, w, 40, 6);
            this.beltGfx.lineStyle(2, 0x64748b, 1);
            this.beltGfx.strokeRoundedRect(x1, 246, w, 40, 6);
            this.beltGfx.lineStyle(2, 0x475569, 1);
            for (let rx = x1 + this.beltOffset; rx < x1 + w - 8; rx += 24)
            {
                this.beltGfx.lineBetween(rx, 254, rx + 8, 266);
                this.beltGfx.lineBetween(rx + 8, 266, rx, 278);
            }
        };
        drawBelt(158, 128);
        drawBelt(386, 128);
        drawBelt(614, 54);

        //  Draw machines, progress bars, and stacked storage parts
        this.machGfx.clear();
        this.machines.forEach((m) =>
        {
            this.machGfx.fillStyle(0x0f172a, 1);
            this.machGfx.fillRoundedRect(m.x - 52, 214, 104, 104, 10);
            this.machGfx.lineStyle(3, m.color, 1);
            this.machGfx.strokeRoundedRect(m.x - 52, 214, 104, 104, 10);

            //  Inner glowing core & cycle progress bar
            this.machGfx.fillStyle(m.color, 0.25 + 0.2 * Math.sin(time * 0.008));
            this.machGfx.fillRoundedRect(m.x - 32, 232, 64, 46, 6);

            this.machGfx.fillStyle(0x1e293b, 1);
            this.machGfx.fillRect(m.x - 40, 294, 80, 10);
            this.machGfx.fillStyle(m.color, 1);
            this.machGfx.fillRect(m.x - 40, 294, 80 * Phaser.Math.Clamp(m.progress, 0, 1), 10);
        });

        //  Storage bay with stacked blue finished parts
        this.machGfx.fillStyle(0x0f172a, 0.92);
        this.machGfx.fillRoundedRect(668, 214, 108, 104, 10);
        this.machGfx.lineStyle(3, 0x4ade80, 1);
        this.machGfx.strokeRoundedRect(668, 214, 108, 104, 10);

        const shown = Math.min(20, this.storedParts);
        for (let k = 0; k < shown; k++)
        {
            const col = k % 5;
            const row = Math.floor(k / 5);
            this.machGfx.fillStyle(0x38bdf8, 1);
            this.machGfx.fillRoundedRect(679 + col * 18, 296 - row * 19, 14, 14, 3);
            this.machGfx.lineStyle(1, 0xe0f2fe, 0.8);
            this.machGfx.strokeRoundedRect(679 + col * 18, 296 - row * 19, 14, 14, 3);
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
