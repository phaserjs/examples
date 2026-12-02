class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('grass', 'assets/skies/grass.jpg');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'grass').setDisplaySize(800, 600).setTint(0x4d7c5a);
        this.add.rectangle(400, 274, 744, 380, 0x0b1120, 0.42).setStrokeStyle(2, 0x334155);

        //  Title
        this.add.text(400, 24, 'Ping & Emote', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(400, 56, 'NON-VERBAL SQUAD COMMUNICATION  —  CLICK THE MAP TO PING, WATCH YOUR ALLY EMOTE', {
            font: 'bold 12px Arial',
            fill: '#e2e8f0',
            backgroundColor: '#0f172a',
            padding: { x: 10, y: 3 }
        }).setOrigin(0.5);

        //  Tactical Map Props & Pingable Landmarks
        this.add.image(385, 290, 'crate').setScale(0.85);
        this.add.image(385, 344, 'crate').setScale(0.85);

        this.loot = this.add.image(505, 176, 'diamond').setScale(1.45);
        this.add.text(505, 206, 'LOOT', { font: 'bold 11px Arial', fill: '#fde047', backgroundColor: '#0f172a', padding: { x: 5, y: 1 } }).setOrigin(0.5);

        this.enemy = this.add.image(560, 362, 'monsters', 'goblin').setScale(0.66);
        this.add.text(560, 404, 'ENEMY', { font: 'bold 11px Arial', fill: '#f87171', backgroundColor: '#0f172a', padding: { x: 5, y: 1 } }).setOrigin(0.5);

        //  P1 (You) & P2 (Ally)
        this.p1 = this.add.image(148, 362, 'monsters', 'hero-warrior').setScale(0.72);
        this.add.text(148, 422, 'P1 (YOU)', { font: 'bold 12px Arial', fill: '#fde047', backgroundColor: '#0f172a', padding: { x: 6, y: 2 } }).setOrigin(0.5);

        this.p2 = this.add.image(674, 346, 'monsters', 'hero-ranger').setScale(0.72).setFlipX(true);
        this.p2Tag = this.add.text(674, 412, 'P2 ALLY', { font: 'bold 12px Arial', fill: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 6, y: 2 } }).setOrigin(0.5);

        //  Dashed Sightline & Expanding Ping Rings Graphics
        this.pingGfx = this.add.graphics();
        this.pingTag = this.add.text(505, 128, '◆ LOOT HERE!', {
            font: 'bold 14px Arial',
            fill: '#fde047',
            backgroundColor: '#0f172a',
            padding: { x: 8, y: 3 }
        }).setOrigin(0.5);

        //  Ally Animated Emote Speech Bubble with tail pointer
        this.emoteBox = this.add.container(642, 246);
        const bubTail = this.add.triangle(26, 26, -8, -6, 8, -6, 4, 10, 0x0f172a).setStrokeStyle(2, 0x38bdf8);
        const bubBg = this.add.rectangle(0, 0, 162, 42, 0x0f172a, 0.96).setStrokeStyle(2, 0x38bdf8);
        const bubTxt = this.add.text(0, 0, '✓ ON MY WAY!', { font: 'bold 14px Arial', fill: '#38bdf8' }).setOrigin(0.5);
        this.emoteBox.add([ bubTail, bubBg, bubTxt ]);
        this.emoteBox.tail = bubTail;
        this.emoteBox.bg = bubBg;
        this.emoteBox.lbl = bubTxt;

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'blue', 'green' ],
            speed: { min: 40, max: 140 },
            lifespan: 380,
            scale: { start: 0.3, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Quick Ping & Emote Wheel Bar
        const types = [
            { label: '1: ◆ LOOT', color: 0xfbbf24, hex: '#fde047', text: '◆ LOOT HERE!', reply: '✓ DIBS / ON MY WAY!', x: 505, y: 176 },
            { label: '2: ⚠ DANGER', color: 0xef4444, hex: '#f87171', text: '⚠ ENEMY SPOTTED!', reply: '⚠ WATCH OUT!', x: 560, y: 362 },
            { label: '3: ➤ MOVE', color: 0x38bdf8, hex: '#38bdf8', text: '➤ REGROUP HERE!', reply: '✓ MOVING IN!', x: 315, y: 210 },
            { label: '4: ★ EMOTE', color: 0x4ade80, hex: '#4ade80', text: '★ NICE WORK!', reply: '★ THANKS! GG!', x: 220, y: 280 }
        ];
        this.pingTypes = types;

        types.forEach((pt, i) =>
        {
            const bx = 134 + i * 178;
            const btn = this.add.rectangle(bx, 502, 162, 38, 0x0f172a, 0.94)
                .setStrokeStyle(2, pt.color)
                .setInteractive({ useHandCursor: true });
            this.add.text(bx, 502, pt.label, { font: 'bold 13px Arial', fill: pt.hex }).setOrigin(0.5);
            btn.on('pointerdown', (pointer, lx, ly, ev) =>
            {
                ev.stopPropagation();
                this.autoDemo = false;
                this.triggerPing(pt.x, pt.y, pt);
            });
        });

        //  Click anywhere inside the map to place a context-aware Ping
        this.input.on('pointerdown', (p) =>
        {
            if (p.y > 86 && p.y < 462 && p.x > 34 && p.x < 766)
            {
                this.autoDemo = false;
                let chosen = this.pingTypes[2];
                if (Phaser.Math.Distance.Between(p.x, p.y, this.enemy.x, this.enemy.y) < 64) chosen = this.pingTypes[1];
                else if (Phaser.Math.Distance.Between(p.x, p.y, this.loot.x, this.loot.y) < 64) chosen = this.pingTypes[0];
                this.triggerPing(p.x, p.y, chosen);
            }
        });

        this.keys = this.input.keyboard.addKeys('ONE,TWO,THREE,FOUR');
        this.autoDemo = true;
        this.demoTimer = 0;
        this.demoIdx = 0;
        this.activePing = { x: 505, y: 176, color: 0xfbbf24, hex: '#fde047', phase: 0.35 };
        this.triggerPing(505, 176, this.pingTypes[0]);

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Click Anywhere on the Map to Ping (Loot / Danger / Move)  |  Press 1–4 for Quick Ping & Emote Wheel', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    triggerPing (x, y, type)
    {
        this.activePing = { x, y, color: type.color, hex: type.hex, phase: 0 };
        this.pingTag.setPosition(x, y - 44).setText(type.text).setColor(type.hex);
        this.sparks.explode(14, x, y);

        //  Ally pops an animated Emote reply bubble
        this.emoteBox.bg.setStrokeStyle(2, type.color);
        this.emoteBox.tail.setStrokeStyle(2, type.color);
        this.emoteBox.lbl.setText(type.reply).setColor(type.hex);
        this.emoteBox.setScale(0.4);
        this.tweens.add({ targets: this.emoteBox, scale: 1, duration: 240, ease: 'Back.easeOut' });
        this.tweens.add({ targets: this.p2, y: 332, duration: 140, yoyo: true });
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        if (Phaser.Input.Keyboard.JustDown(this.keys.ONE)) { this.autoDemo = false; this.triggerPing(505, 176, this.pingTypes[0]); }
        if (Phaser.Input.Keyboard.JustDown(this.keys.TWO)) { this.autoDemo = false; this.triggerPing(560, 362, this.pingTypes[1]); }
        if (Phaser.Input.Keyboard.JustDown(this.keys.THREE)) { this.autoDemo = false; this.triggerPing(315, 210, this.pingTypes[2]); }
        if (Phaser.Input.Keyboard.JustDown(this.keys.FOUR)) { this.autoDemo = false; this.triggerPing(220, 280, this.pingTypes[3]); }

        if (this.autoDemo)
        {
            this.demoTimer += delta;
            if (this.demoTimer > 2400)
            {
                this.demoTimer = 0;
                this.demoIdx = (this.demoIdx + 1) % this.pingTypes.length;
                const pt = this.pingTypes[this.demoIdx];
                this.triggerPing(pt.x, pt.y, pt);
            }
        }

        //  Draw dashed tactical sightline from P1 to Ping + pulsing concentric rings + chevron
        const ap = this.activePing;
        ap.phase = (ap.phase + dt * 1.2) % 1;

        this.pingGfx.clear();
        const steps = 16;
        this.pingGfx.lineStyle(2, ap.color, 0.78);
        for (let i = 0; i < steps; i += 2)
        {
            const f1 = i / steps;
            const f2 = (i + 1) / steps;
            this.pingGfx.lineBetween(
                Phaser.Math.Linear(this.p1.x + 28, ap.x, f1),
                Phaser.Math.Linear(this.p1.y - 12, ap.y, f1),
                Phaser.Math.Linear(this.p1.x + 28, ap.x, f2),
                Phaser.Math.Linear(this.p1.y - 12, ap.y, f2)
            );
        }

        //  Two staggered expanding ripple rings
        for (const offset of [ 0, 0.5 ])
        {
            const p = (ap.phase + offset) % 1;
            this.pingGfx.lineStyle(3, ap.color, 1 - p);
            this.pingGfx.strokeCircle(ap.x, ap.y, 14 + p * 46);
        }

        //  Chevron beacon above target
        const bob = Math.sin(time / 160) * 5;
        this.pingGfx.fillStyle(ap.color, 0.96);
        this.pingGfx.fillTriangle(ap.x, ap.y - 14 + bob, ap.x - 11, ap.y - 30 + bob, ap.x + 11, ap.y - 30 + bob);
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
