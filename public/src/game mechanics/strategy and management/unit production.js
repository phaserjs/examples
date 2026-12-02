class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/grass.jpg');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setDisplaySize(800, 600);
        this.add.rectangle(400, 300, 800, 600, 0x0f172a, 0.35);
        this.add.rectangle(400, 442, 800, 96, 0x334155, 0.55);
        this.add.rectangle(400, 540, 800, 120, 0x0f172a, 0.94);

        this.add.text(400, 26, 'Unit Production', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Barracks building on the left
        const g = this.add.graphics();
        g.fillStyle(0x475569, 1);
        g.fillRoundedRect(46, 250, 178, 188, 6);
        g.lineStyle(3, 0x94a3b8, 1);
        g.strokeRoundedRect(46, 250, 178, 188, 6);
        for (let i = 0; i < 5; i++)
        {
            g.fillStyle(0x64748b, 1);
            g.fillRect(50 + i * 36, 234, 24, 18);
        }
        g.fillStyle(0x0f172a, 1);
        g.fillRoundedRect(108, 356, 54, 82, { tl: 26, tr: 26, bl: 0, br: 0 });
        g.fillStyle(0x2563eb, 1);
        g.fillRect(130, 198, 4, 38);
        g.fillTriangle(134, 200, 134, 222, 166, 211);

        this.add.text(135, 294, 'BARRACKS', {
            font: 'bold 16px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Production progress bar above barracks
        this.add.rectangle(135, 168, 178, 22, 0x0f172a, 0.9).setStrokeStyle(2, 0x38bdf8);
        this.prodBar = this.add.rectangle(48, 168, 0, 16, 0x38bdf8).setOrigin(0, 0.5);
        this.prodLabel = this.add.text(135, 146, 'TRAINING: WARRIOR', {
            font: 'bold 13px Arial',
            fill: '#7dd3fc',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Top resource & queue HUD
        this.add.rectangle(230, 82, 230, 42, 0x0f172a, 0.88).setStrokeStyle(2, 0xfacc15);
        this.add.image(146, 82, 'match3', 'Match3_Icon_28').setDisplaySize(28, 28);
        this.gold = 180;
        this.goldText = this.add.text(170, 82, 'GOLD: 180', { font: 'bold 18px Arial', fill: '#facc15' }).setOrigin(0, 0.5);

        this.add.rectangle(540, 82, 320, 42, 0x0f172a, 0.88).setStrokeStyle(2, 0x38bdf8);
        this.queueText = this.add.text(540, 82, 'QUEUE: 2  |  ARMY: 4 / 12', {
            font: 'bold 15px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow', 'white' ],
            lifespan: 450,
            speed: { min: 60, max: 150 },
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.unitTypes = [
            { name: 'Warrior', frame: 'hero-warrior', cost: 50, time: 1.5, scale: 0.72, color: 0x2563eb },
            { name: 'Ranger', frame: 'hero-ranger', cost: 70, time: 1.8, scale: 0.70, color: 0x16a34a },
            { name: 'Mage', frame: 'hero-mage', cost: 90, time: 2.1, scale: 0.68, color: 0x7c3aed }
        ];

        this.army = [];
        this.queue = [ this.unitTypes[0], this.unitTypes[1] ];
        this.progress = 0.58;
        this.autoDemo = true;
        this.goldTimer = 0;

        //  Pre-populate 4 trained units in formation so army growth is immediately clear
        [ 0, 1, 2, 0 ].forEach((idx) => this.spawnUnit(this.unitTypes[idx], true));

        //  Interactive training buttons
        this.buttons = this.unitTypes.map((u, i) =>
        {
            const bx = 180 + i * 220;
            const btn = this.add.rectangle(bx, 518, 198, 48, u.color)
                .setStrokeStyle(2, 0xffffff)
                .setInteractive({ useHandCursor: true });
            this.add.image(bx - 68, 518, 'monsters', u.frame).setScale(0.28);
            this.add.text(bx + 14, 510, `TRAIN ${u.name.toUpperCase()}`, {
                font: 'bold 13px Arial',
                fill: '#ffffff'
            }).setOrigin(0.5);
            this.add.text(bx + 14, 528, `${u.cost} G  •  ${u.time}s  [${i + 1}]`, {
                font: '12px Arial',
                fill: '#fde047'
            }).setOrigin(0.5);

            btn.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.enqueueUnit(u);
            });
            return { u, btn };
        });

        this.input.keyboard.on('keydown-ONE', () => { this.autoDemo = false; this.enqueueUnit(this.unitTypes[0]); });
        this.input.keyboard.on('keydown-TWO', () => { this.autoDemo = false; this.enqueueUnit(this.unitTypes[1]); });
        this.input.keyboard.on('keydown-THREE', () => { this.autoDemo = false; this.enqueueUnit(this.unitTypes[2]); });

        this.add.text(400, 574, 'Click a Train button (or press 1 / 2 / 3) to spend Gold and queue units from the Barracks', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.refreshHUD();
    }

    enqueueUnit (u)
    {
        if (this.army.length + this.queue.length >= 12)
        {
            this.floatMsg(430, 114, 'ARMY FULL!', '#f87171');
            return;
        }

        if (this.gold < u.cost)
        {
            this.floatMsg(150, 114, 'NEED MORE GOLD!', '#f87171');
            return;
        }

        this.gold -= u.cost;
        this.queue.push(u);
        this.floatMsg(150, 114, `-${u.cost} G`, '#facc15');
        this.refreshHUD();
    }

    spawnUnit (u, instant)
    {
        const slot = this.army.length;
        const col = slot % 6;
        const row = Math.floor(slot / 6);
        const tx = 305 + col * 82;
        const ty = 355 + row * 82;

        const sprite = this.add.image(instant ? tx : 135, instant ? ty : 400, 'monsters', u.frame)
            .setScale(u.scale)
            .setDepth(ty);
        this.army.push(sprite);

        if (!instant)
        {
            this.sparks.explode(14, 135, 390);
            this.floatMsg(135, 224, `+1 ${u.name.toUpperCase()}!`, '#4ade80');
            this.tweens.add({
                targets: sprite,
                x: tx,
                y: ty,
                duration: 650,
                ease: 'Sine.easeOut',
                onUpdate: () => sprite.setDepth(sprite.y)
            });
        }
    }

    floatMsg (x, y, text, color)
    {
        const t = this.add.text(x, y, text, {
            font: 'bold 15px Arial',
            fill: color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(999);
        this.tweens.add({ targets: t, y: y - 34, alpha: 0, duration: 800, onComplete: () => t.destroy() });
    }

    refreshHUD ()
    {
        this.goldText.setText(`GOLD: ${Math.floor(this.gold)}`);
        this.queueText.setText(`QUEUE: ${this.queue.length}  |  ARMY: ${this.army.length} / 12`);
        this.prodLabel.setText(this.queue.length > 0 ? `TRAINING: ${this.queue[0].name.toUpperCase()}` : 'BARRACKS IDLE');
        this.buttons.forEach(({ u, btn }) =>
        {
            btn.setAlpha(this.gold >= u.cost && this.army.length + this.queue.length < 12 ? 1 : 0.45);
        });
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.gold = Math.min(999, this.gold + dt * 28);
        this.goldTimer += dt;
        if (this.goldTimer > 0.25)
        {
            this.goldTimer = 0;
            this.refreshHUD();
        }

        if (this.queue.length > 0)
        {
            const current = this.queue[0];
            this.progress += dt / current.time;
            this.prodBar.width = Math.min(1, this.progress) * 174;

            if (this.progress >= 1)
            {
                this.progress = 0;
                this.queue.shift();
                this.spawnUnit(current, false);

                if (this.autoDemo && this.army.length >= 9)
                {
                    this.army.forEach((s) => s.destroy());
                    this.army = [];
                    [ 0, 1 ].forEach((idx) => this.spawnUnit(this.unitTypes[idx], true));
                }

                this.refreshHUD();
            }
        }
        else
        {
            this.prodBar.width = 0;
            if (this.autoDemo && this.gold >= 90 && this.army.length < 9)
            {
                this.enqueueUnit(this.unitTypes[this.army.length % 3]);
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
