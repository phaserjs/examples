class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/sky4.png');
        this.load.image('apple', 'assets/sprites/apple.png');
        this.load.image('carrot', 'assets/sprites/carrot.png');
        this.load.image('pineapple', 'assets/sprites/pineapple.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.sky = this.add.image(400, 300, 'sky');
        this.nightTint = this.add.rectangle(400, 300, 800, 600, 0x0f172a, 0);

        //  Garden terrace ground
        this.add.rectangle(400, 515, 800, 170, 0x1e3a2f);
        this.add.rectangle(400, 434, 800, 8, 0x15803d);

        //  Title
        this.add.text(400, 26, 'Real-World Clock', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Left card: Real System Clock (Analog + Digital)
        this.add.rectangle(210, 272, 320, 344, 0x0f172a, 0.88).setStrokeStyle(2, 0x38bdf8);
        this.add.text(210, 118, 'SYSTEM DATE & CLOCK', { font: 'bold 14px Arial', fill: '#7dd3fc' }).setOrigin(0.5);

        this.clockGfx = this.add.graphics();
        this.digitalText = this.add.text(210, 346, '12:00:00', { font: 'bold 24px Arial', fill: '#f8fafc' }).setOrigin(0.5);
        this.dateText = this.add.text(210, 376, '2026-01-01', { font: '14px Arial', fill: '#94a3b8' }).setOrigin(0.5);
        this.awayBadge = this.add.text(210, 408, 'LIVE SYSTEM TIME', { font: 'bold 13px Arial', fill: '#4ade80' }).setOrigin(0.5);

        //  Right area: Offline-Growing Orchard Tree & Crops
        this.add.rectangle(585, 118, 368, 46, 0x0f172a, 0.88).setStrokeStyle(2, 0x4ade80);
        this.growthTitle = this.add.text(585, 118, 'OFFLINE GARDEN: 8.0h ELAPSED', { font: 'bold 14px Arial', fill: '#4ade80' }).setOrigin(0.5);

        this.treeGfx = this.add.graphics();
        this.add.rectangle(585, 436, 260, 18, 0x78350f).setStrokeStyle(2, 0x451a03);

        //  Orchard fruits & crops that ripen as real hours pass
        this.apples = [
            this.add.image(545, 250, 'apple').setScale(0.55),
            this.add.image(622, 240, 'apple').setScale(0.55),
            this.add.image(584, 212, 'apple').setScale(0.55)
        ];
        this.crops = [
            this.add.image(492, 412, 'carrot').setScale(0.9),
            this.add.image(672, 408, 'pineapple').setScale(0.85)
        ];

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'white' ],
            speed: { min: 40, max: 130 },
            lifespan: 600,
            scale: { start: 0.36, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Interactive time-skip buttons to simulate returning hours later
        const buttons = [
            { label: '+1 Hour', x: 130, fn: () => this.skipHours(1) },
            { label: '+6 Hours', x: 255, fn: () => this.skipHours(6) },
            { label: '+1 Day', x: 380, fn: () => this.skipHours(24) },
            { label: 'Harvest & Replant', x: 530, fn: () => this.harvestReplant() },
            { label: 'Sync Now', x: 685, fn: () => this.syncRealTime() }
        ];

        for (const b of buttons)
        {
            const w = b.label.length > 10 ? 156 : 112;
            const rect = this.add.rectangle(b.x, 502, w, 34, 0x1e293b, 0.94)
                .setStrokeStyle(2, 0x38bdf8)
                .setInteractive({ useHandCursor: true });
            this.add.text(b.x, 502, b.label, { font: 'bold 13px Arial', fill: '#f1f5f9' }).setOrigin(0.5);
            rect.on('pointerdown', b.fn);
        }

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.9).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Uses new Date() Real Clock  |  Click +1h / +6h / +1 Day to Simulate Offline Growth While Away', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        //  Simulate returning after 8 hours away with a smooth initial sweep
        this.plantedAt = Date.now();
        this.simHours = 6.2;
        this.tweens.add({
            targets: this,
            simHours: 9.0,
            duration: 450,
            ease: 'Cubic.easeOut',
            onComplete: () => this.sparks.explode(18, 585, 250)
        });
    }

    skipHours (hrs)
    {
        const target = this.simHours + hrs;
        this.tweens.add({
            targets: this,
            simHours: target,
            duration: 500,
            ease: 'Cubic.easeOut',
            onComplete: () =>
            {
                this.sparks.explode(16, 585, 250);
                const pop = this.add.text(585, 162, `WELCOME BACK!  +${hrs}h AWAY`, {
                    font: 'bold 18px Arial',
                    fill: '#fde047',
                    stroke: '#000000',
                    strokeThickness: 4
                }).setOrigin(0.5);
                this.tweens.add({ targets: pop, y: 136, alpha: 0, duration: 1000, onComplete: () => pop.destroy() });
            }
        });
    }

    harvestReplant ()
    {
        this.sparks.explode(22, 585, 270);
        this.plantedAt = Date.now() + this.simHours * 3600000;
        const pop = this.add.text(585, 175, 'HARVESTED! NEW SAPLING PLANTED', {
            font: 'bold 16px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: 145, alpha: 0, duration: 950, onComplete: () => pop.destroy() });
    }

    syncRealTime ()
    {
        this.simHours = 0;
        this.plantedAt = Date.now() - 3600000 * 2;
    }

    drawClock (now)
    {
        const cx = 210;
        const cy = 228;
        const r = 84;
        const g = this.clockGfx;
        g.clear();

        //  Clock bezel and face
        g.fillStyle(0x1e293b, 1);
        g.fillCircle(cx, cy, r);
        g.lineStyle(4, 0x38bdf8, 1);
        g.strokeCircle(cx, cy, r);

        //  12 hour ticks
        for (let i = 0; i < 12; i++)
        {
            const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
            const inner = i % 3 === 0 ? r - 15 : r - 9;
            g.lineStyle(i % 3 === 0 ? 3 : 1.5, 0x94a3b8, 1);
            g.lineBetween(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner, cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4));
        }

        const sec = now.getSeconds() + now.getMilliseconds() / 1000;
        const min = now.getMinutes() + sec / 60;
        const hr = (now.getHours() % 12) + min / 60;

        const hrA = (hr / 12) * Math.PI * 2 - Math.PI / 2;
        const minA = (min / 60) * Math.PI * 2 - Math.PI / 2;
        const secA = (sec / 60) * Math.PI * 2 - Math.PI / 2;

        //  Hands
        g.lineStyle(5, 0xf8fafc, 1);
        g.lineBetween(cx, cy, cx + Math.cos(hrA) * 48, cy + Math.sin(hrA) * 48);
        g.lineStyle(3.5, 0x7dd3fc, 1);
        g.lineBetween(cx, cy, cx + Math.cos(minA) * 68, cy + Math.sin(minA) * 68);
        g.lineStyle(2, 0xf43f5e, 1);
        g.lineBetween(cx, cy, cx + Math.cos(secA) * 74, cy + Math.sin(secA) * 74);
        g.fillStyle(0xf8fafc, 1);
        g.fillCircle(cx, cy, 5);
    }

    drawTree (growth)
    {
        const g = this.treeGfx;
        g.clear();
        const baseX = 585;
        const baseY = 428;
        const trunkH = Phaser.Math.Linear(24, 155, growth);
        const trunkW = Phaser.Math.Linear(8, 26, growth);

        g.fillStyle(0x713f12, 1);
        g.fillRect(baseX - trunkW * 0.5, baseY - trunkH, trunkW, trunkH);

        const canopyR = Phaser.Math.Linear(14, 72, growth);
        const topY = baseY - trunkH;
        g.fillStyle(0x16a34a, 1);
        g.fillCircle(baseX, topY - canopyR * 0.25, canopyR);
        g.fillStyle(0x22c55e, 1);
        g.fillCircle(baseX - canopyR * 0.52, topY + canopyR * 0.1, canopyR * 0.68);
        g.fillCircle(baseX + canopyR * 0.52, topY + canopyR * 0.1, canopyR * 0.68);
    }

    update ()
    {
        const nowMs = Date.now() + this.simHours * 3600000;
        const now = new Date(nowMs);
        this.drawClock(now);

        const pad = (n) => String(n).padStart(2, '0');
        this.digitalText.setText(`${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`);
        this.dateText.setText(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`);

        const hr = now.getHours();
        const isNight = hr < 6 || hr >= 20;
        this.nightTint.setAlpha(isNight ? 0.45 : 0);
        this.awayBadge.setText(this.simHours > 0.05 ? `SIMULATED +${this.simHours.toFixed(1)}h AHEAD` : 'SYNCED TO LIVE CLOCK')
            .setColor(this.simHours > 0.05 ? '#fde047' : '#4ade80');

        //  Calculate offline elapsed hours since planting
        const elapsedHours = Math.max(0, (nowMs - this.plantedAt) / 3600000);
        const growth = Phaser.Math.Clamp(elapsedHours / 8, 0.05, 1);
        this.drawTree(growth);

        const stage = growth >= 1 ? 'FULL BLOOM (RIPE!)' : (growth >= 0.5 ? 'GROWING' : 'SAPLING');
        this.growthTitle.setText(`OFFLINE GROWTH: ${elapsedHours.toFixed(1)}h — ${stage}`);

        //  Show apples & crops once enough real-world hours pass
        const appleScale = Phaser.Math.Clamp((growth - 0.55) / 0.45, 0, 1) * 0.56;
        for (const a of this.apples)
        {
            a.setVisible(appleScale > 0.05).setScale(appleScale);
        }
        const cropScale = Phaser.Math.Clamp((growth - 0.25) / 0.6, 0, 1);
        this.crops[0].setVisible(cropScale > 0.05).setScale(cropScale * 0.9);
        this.crops[1].setVisible(cropScale > 0.05).setScale(cropScale * 0.85);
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
