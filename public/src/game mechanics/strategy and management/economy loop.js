class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/grass.jpg');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setDisplaySize(800, 600);
        this.add.rectangle(400, 300, 800, 600, 0x0f172a, 0.25);

        //  Harvest road & bottom control deck
        this.add.rectangle(400, 412, 620, 66, 0x785634, 0.72).setStrokeStyle(2, 0x926b42);
        this.add.rectangle(400, 536, 800, 128, 0x0f172a, 0.94);

        this.add.text(400, 26, 'Economy Loop', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.anims.create({
            key: 'run',
            frames: this.anims.generateFrameNames('knight', { prefix: 'run/frame', start: 0, end: 7, zeroPad: 4 }),
            frameRate: 12,
            repeat: -1
        });

        //  HQ base on the left
        const g = this.add.graphics();
        g.fillStyle(0x334155, 1);
        g.fillRoundedRect(38, 306, 132, 134, 8);
        g.lineStyle(3, 0x38bdf8, 1);
        g.strokeRoundedRect(38, 306, 132, 134, 8);
        g.fillStyle(0x1d4ed8, 1);
        g.fillTriangle(30, 310, 104, 256, 178, 310);
        g.fillStyle(0x0f172a, 1);
        g.fillRect(88, 384, 32, 56);

        this.add.text(104, 344, 'HQ', {
            font: 'bold 24px Arial',
            fill: '#e0f2fe',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Gold Crystal Mine on the right
        [ [ 665, 392, 54 ], [ 715, 366, 62 ], [ 700, 416, 48 ], [ 642, 418, 42 ] ].forEach(([ x, y, s ]) =>
        {
            this.add.image(x, y, 'match3', 'Match3_Icon_24').setDisplaySize(s, s);
        });
        this.add.text(684, 300, 'GOLD MINE', {
            font: 'bold 15px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Rally zone for trained army
        this.add.rectangle(412, 214, 370, 118, 0x0f172a, 0.45).setStrokeStyle(2, 0x475569);
        this.add.text(412, 168, 'ARMY RALLY POINT', {
            font: 'bold 12px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        //  Top resource bar
        this.add.rectangle(400, 82, 680, 44, 0x0f172a, 0.88).setStrokeStyle(2, 0xfacc15);
        this.add.image(96, 82, 'match3', 'Match3_Icon_28').setDisplaySize(28, 28);
        this.hudText = this.add.text(120, 82, '', {
            font: 'bold 16px Arial',
            fill: '#f8fafc'
        }).setOrigin(0, 0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 400,
            speed: { min: 45, max: 120 },
            scale: { start: 0.36, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(30);

        this.gold = 95;
        this.workers = [];
        this.soldiers = [];
        this.autoDemo = true;

        //  Start with 3 workers mid-loop and 2 soldiers so the economy/army choice is vivid immediately
        this.addWorker(0.25, 1);
        this.addWorker(0.72, -1);
        this.addWorker(0.55, 1);
        this.addSoldier(true);
        this.addSoldier(true);

        //  Interactive Growth vs Army buttons
        const workerBtn = this.add.rectangle(250, 514, 240, 48, 0x0284c7)
            .setStrokeStyle(2, 0x7dd3fc)
            .setInteractive({ useHandCursor: true });
        this.add.text(250, 505, '+ HIRE WORKER (50 G)', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        this.add.text(250, 524, 'Faster gold income (Growth)', { font: '12px Arial', fill: '#bae6fd' }).setOrigin(0.5);
        workerBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.buyWorker();
        });

        const armyBtn = this.add.rectangle(550, 514, 240, 48, 0xdc2626)
            .setStrokeStyle(2, 0xfca5a5)
            .setInteractive({ useHandCursor: true });
        this.add.text(550, 505, '+ TRAIN SOLDIER (80 G)', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        this.add.text(550, 524, 'Stronger fighting force (Army)', { font: '12px Arial', fill: '#fecaca' }).setOrigin(0.5);
        armyBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.buySoldier();
        });

        this.workerBtn = workerBtn;
        this.armyBtn = armyBtn;

        this.add.text(400, 574, 'Workers shuttle gold from Mine to HQ  |  Invest in more Workers for growth or Soldiers for army strength', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.refreshHUD();
    }

    addWorker (startT, dir)
    {
        const y = 396 + (this.workers.length % 3) * 16;
        const sprite = this.add.sprite(Phaser.Math.Linear(182, 625, startT), y, 'knight', 'run/frame0000')
            .setOrigin(0.5, 1)
            .setScale(1.85)
            .setTint(0x7dd3fc);
        sprite.play('run');

        const nugget = this.add.image(sprite.x, sprite.y - 36, 'match3', 'Match3_Icon_24')
            .setDisplaySize(22, 22)
            .setVisible(dir < 0);

        this.workers.push({ sprite, nugget, t: startT, dir, speed: 0.28 + (this.workers.length % 3) * 0.03 });
    }

    addSoldier (instant)
    {
        const idx = this.soldiers.length;
        const sx = 268 + (idx % 6) * 58;
        const sy = 228 + Math.floor(idx / 6) * 24;
        const s = this.add.image(instant ? sx : 110, instant ? sy : 370, 'monsters', 'hero-warrior')
            .setScale(0.46)
            .setDepth(10 + idx);
        this.soldiers.push(s);

        if (!instant)
        {
            this.tweens.add({ targets: s, x: sx, y: sy, duration: 550, ease: 'Back.easeOut' });
        }
    }

    buyWorker ()
    {
        if (this.gold < 50 || this.workers.length >= 8)
        {
            return;
        }
        this.gold -= 50;
        this.addWorker(0.05, 1);
        this.floatMsg(104, 290, '+1 WORKER!', '#38bdf8');
        this.refreshHUD();
    }

    buySoldier ()
    {
        if (this.gold < 80 || this.soldiers.length >= 10)
        {
            return;
        }
        this.gold -= 80;
        this.addSoldier(false);
        this.floatMsg(412, 185, '+1 SOLDIER!', '#f87171');
        this.refreshHUD();
    }

    floatMsg (x, y, text, color)
    {
        const t = this.add.text(x, y, text, {
            font: 'bold 15px Arial',
            fill: color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(40);
        this.tweens.add({ targets: t, y: y - 34, alpha: 0, duration: 750, onComplete: () => t.destroy() });
    }

    refreshHUD ()
    {
        const rate = (this.workers.length * 6.5).toFixed(0);
        this.hudText.setText(`GOLD: ${this.gold} G    |    INCOME: +${rate} G/s    |    WORKERS: ${this.workers.length}/8    |    ARMY: ${this.soldiers.length}`);
        this.workerBtn.setAlpha(this.gold >= 50 && this.workers.length < 8 ? 1 : 0.45);
        this.armyBtn.setAlpha(this.gold >= 80 && this.soldiers.length < 10 ? 1 : 0.45);
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        for (const w of this.workers)
        {
            w.t += w.dir * w.speed * dt;
            if (w.t >= 1)
            {
                w.t = 1;
                w.dir = -1;
                w.nugget.setVisible(true);
            }
            else if (w.t <= 0)
            {
                w.t = 0;
                w.dir = 1;
                w.nugget.setVisible(false);
                this.gold += 20;
                this.sparks.explode(10, 145, 360);
                this.floatMsg(150, 326, '+20 G', '#fde047');
                this.refreshHUD();

                if (this.autoDemo)
                {
                    if (this.workers.length < 5 && this.gold >= 50)
                    {
                        this.buyWorker();
                    }
                    else if (this.soldiers.length < 6 && this.gold >= 80)
                    {
                        this.buySoldier();
                    }
                }
            }

            w.sprite.x = Phaser.Math.Linear(182, 625, w.t);
            w.sprite.setFlipX(w.dir < 0);
            w.nugget.setPosition(w.sprite.x + (w.dir < 0 ? -14 : 14), w.sprite.y - 36);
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
