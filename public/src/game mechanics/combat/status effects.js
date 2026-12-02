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
        this.add.rectangle(400, 508, 800, 184, 0x111827, 0.94);
        this.add.rectangle(400, 418, 800, 4, 0x475569);

        this.add.text(400, 28, 'Status Effects', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(400, 68, 'Lasting conditions alter unit visuals, damage-over-time, and control', {
            font: '15px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.fxGfx = this.add.graphics();

        this.poisonBubbles = this.add.particles(0, 0, 'flares', {
            frame: 'green',
            lifespan: 650,
            speedY: { min: -70, max: -25 },
            speedX: { min: -25, max: 25 },
            scale: { start: 0.35, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Three training units — each starts afflicted with one iconic status effect!
        const defs = [
            { x: 180, frame: 'goblin', scale: 1.5, status: 'poison', label: 'POISON (DoT)' },
            { x: 400, frame: 'hobgoblin', scale: 0.92, status: 'freeze', label: 'FREEZE (Immobilized)' },
            { x: 620, frame: 'troll', scale: 0.78, status: 'stun', label: 'STUN (Dazed)' }
        ];

        this.units = defs.map((d) =>
        {
            const sprite = this.add.image(d.x, 418, 'monsters', d.frame)
                .setOrigin(0.5, 1)
                .setScale(d.scale)
                .setInteractive({ useHandCursor: true });
            const badge = this.add.text(d.x, 148, '', {
                font: 'bold 16px Arial',
                fill: '#ffffff',
                stroke: '#000000',
                strokeThickness: 4
            }).setOrigin(0.5);
            const hpTxt = this.add.text(d.x, 178, 'HP: 100', {
                font: 'bold 14px Arial',
                fill: '#e2e8f0'
            }).setOrigin(0.5);

            const unit = {
                baseX: d.x,
                sprite,
                badge,
                hpTxt,
                hp: 100,
                status: d.status,
                duration: 5000,
                maxDuration: 5000,
                tickTimer: 350
            };

            //  Click any unit to cycle its status effect
            sprite.on('pointerdown', () =>
            {
                const order = [ 'poison', 'freeze', 'stun', 'none' ];
                const next = order[(order.indexOf(unit.status) + 1) % order.length];
                this.applyStatus(unit, next);
            });

            this.applyStatus(unit, d.status);
            return unit;
        });

        //  Interactive status buttons (apply chosen status to all 3 units or reset showcase)
        this.makeBtn(160, 488, '[1] POISON ALL', 0x16a34a, () => this.units.forEach((u) => this.applyStatus(u, 'poison')));
        this.makeBtn(320, 488, '[2] FREEZE ALL', 0x0284c7, () => this.units.forEach((u) => this.applyStatus(u, 'freeze')));
        this.makeBtn(480, 488, '[3] STUN ALL', 0xca8a04, () => this.units.forEach((u) => this.applyStatus(u, 'stun')));
        this.makeBtn(640, 488, '[4] CLEANSE', 0x475569, () => this.units.forEach((u) => this.applyStatus(u, 'none')));

        this.input.keyboard.on('keydown-ONE', () => this.units.forEach((u) => this.applyStatus(u, 'poison')));
        this.input.keyboard.on('keydown-TWO', () => this.units.forEach((u) => this.applyStatus(u, 'freeze')));
        this.input.keyboard.on('keydown-THREE', () => this.units.forEach((u) => this.applyStatus(u, 'stun')));
        this.input.keyboard.on('keydown-FOUR', () => this.units.forEach((u) => this.applyStatus(u, 'none')));

        this.add.text(400, 566, 'Click any Unit to cycle its status  |  1: Poison  |  2: Freeze  |  3: Stun  |  4: Cleanse', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);
    }

    makeBtn (x, y, label, color, cb)
    {
        const bg = this.add.rectangle(x, y, 144, 38, color, 0.95)
            .setStrokeStyle(2, 0xffffff, 0.45)
            .setInteractive({ useHandCursor: true });
        this.add.text(x, y, label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        bg.on('pointerdown', cb);
    }

    applyStatus (u, status)
    {
        u.status = status;
        u.duration = status === 'none' ? 0 : 6000;
        u.maxDuration = 6000;
        u.tickTimer = 420;
        u.sprite.setPosition(u.baseX, 418).setAngle(0);

        if (status === 'poison')
        {
            u.sprite.setTint(0x4ade80);
            u.badge.setText('POISON (-5/tick)').setColor('#4ade80');
        }
        else if (status === 'freeze')
        {
            u.sprite.setTint(0x7dd3fc);
            u.badge.setText('FROZEN (0 SPD)').setColor('#38bdf8');
        }
        else if (status === 'stun')
        {
            u.sprite.setTint(0xfde047);
            u.badge.setText('STUNNED (LOCKED)').setColor('#facc15');
        }
        else
        {
            u.sprite.clearTint();
            u.badge.setText('NORMAL').setColor('#94a3b8');
        }
    }

    update (time, delta)
    {
        const tSec = time / 1000;
        this.fxGfx.clear();

        this.units.forEach((u, idx) =>
        {
            if (u.status !== 'none')
            {
                u.duration -= delta;
                if (u.duration <= 0)
                {
                    //  Refresh automatically so the live visual showcase stays active
                    u.duration = u.maxDuration;
                }
            }

            if (u.status === 'poison')
            {
                u.sprite.x = u.baseX + Math.sin(tSec * 2 + idx) * 8;
                u.tickTimer -= delta;
                if (u.tickTimer <= 0)
                {
                    u.tickTimer = 700;
                    u.hp = u.hp > 10 ? u.hp - 5 : 100;
                    u.hpTxt.setText(`HP: ${u.hp}`);
                    this.poisonBubbles.emitParticleAt(u.sprite.x + Phaser.Math.Between(-25, 25), u.sprite.y - 75, 4);

                    const tick = this.add.text(u.sprite.x + 28, u.sprite.y - 125, '-5', {
                        font: 'bold 20px Arial',
                        fill: '#4ade80',
                        stroke: '#000000',
                        strokeThickness: 4
                    }).setOrigin(0.5);
                    this.tweens.add({ targets: tick, y: tick.y - 36, alpha: 0, duration: 650, onComplete: () => tick.destroy() });
                }
            }
            else if (u.status === 'freeze')
            {
                //  Solid translucent ice block encasing the unit
                u.sprite.x = u.baseX;
                this.fxGfx.fillStyle(0x38bdf8, 0.28);
                this.fxGfx.fillRoundedRect(u.baseX - 66, 250, 132, 170, 10);
                this.fxGfx.lineStyle(4, 0xbae6fd, 0.92);
                this.fxGfx.strokeRoundedRect(u.baseX - 66, 250, 132, 170, 10);
                //  Ice crystal shine streaks
                this.fxGfx.lineStyle(3, 0xffffff, 0.65);
                this.fxGfx.lineBetween(u.baseX - 48, 286, u.baseX - 24, 262);
                this.fxGfx.lineBetween(u.baseX + 20, 390, u.baseX + 46, 360);
            }
            else if (u.status === 'stun')
            {
                //  Dazed wobble + 3 orbiting golden stars overhead
                u.sprite.angle = Math.sin(tSec * 9) * 7;
                this.fxGfx.lineStyle(2, 0xfacc15, 0.35);
                this.fxGfx.strokeEllipse(u.baseX, 240, 88, 22);
                for (let k = 0; k < 3; k++)
                {
                    const a = tSec * 4.2 + k * ((Math.PI * 2) / 3);
                    const sx = u.baseX + Math.cos(a) * 44;
                    const sy = 240 + Math.sin(a) * 11;
                    this.fxGfx.fillStyle(0xfacc15, 1);
                    this.fxGfx.fillCircle(sx, sy, 6.5);
                    this.fxGfx.fillStyle(0xffffff, 0.9);
                    this.fxGfx.fillCircle(sx - 1, sy - 1, 2.5);
                }
            }
            else
            {
                //  Healthy idle patrol bob
                u.sprite.x = u.baseX + Math.sin(tSec * 3.2 + idx) * 22;
            }

            //  Status duration bar above each unit
            if (u.status !== 'none')
            {
                const ratio = Phaser.Math.Clamp(u.duration / u.maxDuration, 0, 1);
                const col = u.status === 'poison' ? 0x22c55e : (u.status === 'freeze' ? 0x38bdf8 : 0xfacc15);
                this.fxGfx.fillStyle(0x0f172a, 0.9);
                this.fxGfx.fillRect(u.baseX - 55, 196, 110, 10);
                this.fxGfx.fillStyle(col, 1);
                this.fxGfx.fillRect(u.baseX - 53, 198, 106 * ratio, 6);
            }
        });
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
