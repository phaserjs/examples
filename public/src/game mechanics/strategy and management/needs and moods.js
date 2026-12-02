class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 560, 800, 80, 0x0f172a, 0.94);

        this.add.text(400, 26, 'Needs & Moods', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Cozy home room interior on the left
        const g = this.add.graphics();
        g.fillStyle(0x334155, 0.95);
        g.fillRoundedRect(32, 72, 476, 434, 10);
        g.lineStyle(3, 0x64748b, 1);
        g.strokeRoundedRect(32, 72, 476, 434, 10);

        //  Wooden floor & window
        g.fillStyle(0x785634, 1);
        g.fillRect(35, 424, 470, 79);
        g.fillStyle(0x38bdf8, 0.45);
        g.fillRect(216, 118, 108, 86);
        g.lineStyle(4, 0xf8fafc, 1);
        g.strokeRect(216, 118, 108, 86);
        g.lineBetween(270, 118, 270, 204);
        g.lineBetween(216, 161, 324, 161);

        //  3 Room Stations: Kitchen (Food), Toy Table (Fun), Bed (Sleep)
        //  Kitchen table
        g.fillStyle(0x92400e, 1);
        g.fillRect(72, 396, 86, 14);
        g.fillRect(80, 410, 10, 28);
        g.fillRect(140, 410, 10, 28);
        this.add.image(115, 378, 'match3', 'Match3_Icon_02').setDisplaySize(44, 44);
        this.add.text(115, 474, 'FOOD', { font: 'bold 13px Arial', fill: '#fde68a' }).setOrigin(0.5);

        //  Fun station
        g.fillStyle(0x4f46e5, 1);
        g.fillRoundedRect(236, 368, 68, 68, 8);
        this.add.image(270, 396, 'match3', 'Match3_Icon_08').setDisplaySize(42, 42);
        this.add.text(270, 474, 'FUN', { font: 'bold 13px Arial', fill: '#93c5fd' }).setOrigin(0.5);

        //  Cozy bed
        g.fillStyle(0x1d4ed8, 1);
        g.fillRoundedRect(382, 392, 104, 38, 6);
        g.fillStyle(0xf8fafc, 1);
        g.fillRoundedRect(452, 384, 30, 16, 4);
        g.fillStyle(0x78350f, 1);
        g.fillRect(382, 430, 10, 10);
        g.fillRect(476, 430, 10, 10);
        this.add.text(434, 474, 'SLEEP', { font: 'bold 13px Arial', fill: '#fde047' }).setOrigin(0.5);

        //  Clickable room hitboxes
        const stations = [
            { key: 'food', x: 115, y: 404 },
            { key: 'fun', x: 270, y: 404 },
            { key: 'sleep', x: 434, y: 404 }
        ];
        stations.forEach((st) =>
        {
            this.add.rectangle(st.x, st.y, 110, 106, 0x000000, 0)
                .setInteractive({ useHandCursor: true })
                .on('pointerdown', () =>
                {
                    this.autoDemo = false;
                    this.sendToStation(st.key);
                });
        });

        this.anims.create({
            key: 'idle',
            frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });
        this.anims.create({
            key: 'run',
            frames: this.anims.generateFrameNames('knight', { prefix: 'run/frame', start: 0, end: 7, zeroPad: 4 }),
            frameRate: 12,
            repeat: -1
        });

        this.sim = this.add.sprite(230, 434, 'knight', 'idle/frame0000').setOrigin(0.5, 1).setScale(2.5);
        this.sim.play('idle');

        //  Floating Sims-style mood diamond + speech tag
        this.plumbob = this.add.polygon(230, 294, [ 0, -16, 11, 0, 0, 16, -11, 0 ], 0xef4444).setStrokeStyle(2, 0xffffff);
        this.thoughtBg = this.add.ellipse(276, 286, 62, 40, 0xffffff, 0.94).setStrokeStyle(2, 0x334155);
        this.thoughtText = this.add.text(276, 286, ':(', { font: 'bold 20px Arial', fill: '#dc2626' }).setOrigin(0.5);

        //  Right-side Needs & Mood Panel
        this.add.rectangle(652, 289, 240, 434, 0x0f172a, 0.92).setStrokeStyle(2, 0x475569);
        this.add.text(652, 102, 'RESIDENT MOOD', { font: 'bold 14px Arial', fill: '#94a3b8' }).setOrigin(0.5);
        this.moodText = this.add.text(652, 134, 'HUNGRY :(', { font: 'bold 22px Arial', fill: '#f87171' }).setOrigin(0.5);

        this.needs = {
            food: { value: 26, drain: 9, color: 0x22c55e, x: 115, label: 'FOOD', icon: 'Match3_Icon_02', action: 'FEED' },
            fun: { value: 74, drain: 6, color: 0x38bdf8, x: 270, label: 'FUN', icon: 'Match3_Icon_08', action: 'PLAY' },
            sleep: { value: 58, drain: 5, color: 0xfacc15, x: 434, label: 'SLEEP', icon: 'Match3_Icon_31', action: 'NAP' }
        };

        Object.keys(this.needs).forEach((key, idx) =>
        {
            const n = this.needs[key];
            const y = 204 + idx * 98;
            this.add.image(562, y, 'match3', n.icon).setDisplaySize(30, 30);
            this.add.text(586, y - 16, n.label, { font: 'bold 13px Arial', fill: '#f8fafc' }).setOrigin(0, 0.5);
            this.add.rectangle(668, y + 6, 166, 18, 0x1e293b).setStrokeStyle(1.5, 0x475569);
            n.bar = this.add.rectangle(587, y + 6, 0, 14, n.color).setOrigin(0, 0.5);
            n.pct = this.add.text(746, y - 16, '50%', { font: 'bold 13px Arial', fill: '#cbd5e1' }).setOrigin(1, 0.5);

            const btn = this.add.rectangle(652, y + 36, 144, 28, 0x334155)
                .setStrokeStyle(1.5, 0x94a3b8)
                .setInteractive({ useHandCursor: true });
            this.add.text(652, y + 36, `+ ${n.action}`, { font: 'bold 12px Arial', fill: '#ffffff' }).setOrigin(0.5);
            btn.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.sendToStation(key);
            });
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow', 'white' ],
            lifespan: 420,
            speed: { min: 45, max: 130 },
            scale: { start: 0.36, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(30);

        this.targetNeed = null;
        this.autoDemo = true;
        this.demoDelay = 950;

        this.add.text(400, 562, 'Click FEED / PLAY / NAP or click room furniture directly to satisfy draining needs and keep Mood high', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    sendToStation (key)
    {
        this.targetNeed = key;
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        //  Drain all needs steadily
        for (const key of Object.keys(this.needs))
        {
            const n = this.needs[key];
            n.value = Math.max(5, n.value - n.drain * dt);
        }

        //  Auto-demo tends whichever need dips lowest
        if (this.autoDemo && !this.targetNeed)
        {
            this.demoDelay -= delta;
            if (this.demoDelay <= 0)
            {
                const lowest = Object.keys(this.needs).sort((a, b) => this.needs[a].value - this.needs[b].value)[0];
                if (this.needs[lowest].value < 45)
                {
                    this.targetNeed = lowest;
                }
            }
        }

        //  Walk toward target station and refill need on arrival
        if (this.targetNeed)
        {
            const n = this.needs[this.targetNeed];
            const dx = n.x - this.sim.x;
            if (Math.abs(dx) > 8)
            {
                this.sim.x += Math.sign(dx) * 165 * dt;
                this.sim.setFlipX(dx < 0);
                this.sim.play('run', true);
            }
            else
            {
                n.value = 100;
                this.sparks.explode(14, n.x, 384);
                this.targetNeed = null;
                this.demoDelay = 1200;
                this.sim.play('idle', true);
            }
        }
        else
        {
            this.sim.play('idle', true);
        }

        //  Update floating plumbob, mood badge & need bars
        const minVal = Math.min(this.needs.food.value, this.needs.fun.value, this.needs.sleep.value);
        const avgVal = (this.needs.food.value + this.needs.fun.value + this.needs.sleep.value) / 3;

        const moodCol = minVal < 35 ? 0xef4444 : avgVal > 62 ? 0x22c55e : 0xfacc15;
        const moodHex = minVal < 35 ? '#f87171' : avgVal > 62 ? '#4ade80' : '#fde047';
        const face = minVal < 35 ? ':(' : avgVal > 62 ? ':)' : ':|';
        const label = minVal < 35 ? 'STRESSED :(' : avgVal > 62 ? 'HAPPY :)' : 'OKAY :|';

        this.plumbob.setPosition(this.sim.x, 294 + Math.sin(time * 0.006) * 5).setFillStyle(moodCol);
        this.thoughtBg.setPosition(this.sim.x + 48, 286);
        this.thoughtText.setPosition(this.sim.x + 48, 286).setText(face).setColor(moodHex);
        this.moodText.setText(label).setColor(moodHex);

        for (const key of Object.keys(this.needs))
        {
            const n = this.needs[key];
            n.bar.width = (n.value / 100) * 162;
            n.bar.setFillStyle(n.value < 35 ? 0xef4444 : n.color);
            n.pct.setText(`${Math.round(n.value)}%`).setColor(n.value < 35 ? '#f87171' : '#cbd5e1');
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
