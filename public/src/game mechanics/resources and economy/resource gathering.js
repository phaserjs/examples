class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/grass.jpg');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setDisplaySize(800, 600);
        this.add.rectangle(400, 56, 800, 112, 0x0f172a, 0.78);
        this.add.rectangle(400, 558, 800, 84, 0x0f172a, 0.88);

        //  Dirt haul road connecting Depot to Ore Vein
        const gfx = this.add.graphics();
        gfx.fillStyle(0x785a3a, 0.85);
        gfx.fillRoundedRect(120, 344, 520, 74, 34);
        gfx.lineStyle(3, 0x573d24, 0.9);
        gfx.strokeRoundedRect(120, 344, 520, 74, 34);

        //  Rocky mountain & gold ore vein on right
        gfx.fillStyle(0x475569, 1);
        gfx.fillTriangle(570, 415, 668, 200, 765, 415);
        gfx.fillStyle(0x334155, 1);
        gfx.fillTriangle(630, 415, 710, 240, 785, 415);
        gfx.lineStyle(3, 0x1e293b, 1);
        gfx.strokeTriangle(570, 415, 668, 200, 765, 415);

        //  Base Depot canopy on left
        gfx.fillStyle(0x3b2f2f, 1);
        gfx.fillRoundedRect(38, 260, 148, 155, 8);
        gfx.fillStyle(0x92400e, 1);
        gfx.fillTriangle(26, 264, 112, 206, 198, 264);
        gfx.lineStyle(3, 0xf59e0b, 0.9);
        gfx.strokeRoundedRect(38, 260, 148, 155, 8);

        this.add.image(82, 375, 'crate').setScale(0.75);
        this.add.image(134, 375, 'crate').setScale(0.75);
        this.add.image(108, 332, 'crate').setScale(0.75);

        this.add.text(112, 278, 'BASE DEPOT', {
            font: 'bold 15px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Clickable Gold Vein crystals
        const veinZone = this.add.zone(672, 330, 175, 175).setInteractive({ useHandCursor: true });
        this.veinCrystals = [
            this.add.image(635, 348, 'match3', 'Match3_Icon_24').setDisplaySize(44, 44),
            this.add.image(678, 305, 'match3', 'Match3_Icon_24').setDisplaySize(50, 50),
            this.add.image(712, 358, 'match3', 'Match3_Icon_24').setDisplaySize(42, 42)
        ];

        this.add.rectangle(672, 440, 198, 28, 0x0f172a, 0.85).setStrokeStyle(1.5, 0xfacc15);
        this.add.text(672, 440, 'GOLD VEIN (Click to Mine!)', {
            font: 'bold 13px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);

        this.add.text(400, 26, 'Resource Gathering', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top HUD: Ore Stockpile, Worker Count, Hire Button
        this.ore = 4;
        this.add.image(62, 76, 'match3', 'Match3_Icon_24').setDisplaySize(32, 32);
        this.oreText = this.add.text(86, 76, 'ORE STOCK: 4', {
            font: 'bold 20px Arial',
            fill: '#facc15'
        }).setOrigin(0, 0.5);

        this.workerText = this.add.text(365, 76, 'WORKERS: 2 / 5', {
            font: 'bold 18px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        this.hireBtn = this.add.rectangle(642, 76, 224, 38, 0x16a34a)
            .setStrokeStyle(2, 0x86efac)
            .setInteractive({ useHandCursor: true });
        this.hireBtnText = this.add.text(642, 76, '+ HIRE WORKER (4 ORE)', {
            font: 'bold 14px Arial',
            fill: '#ffffff'
        }).setOrigin(0.5);

        this.anims.create({
            key: 'run',
            frames: this.anims.generateFrameNames('knight', { prefix: 'run/frame', start: 0, end: 7, zeroPad: 4 }),
            frameRate: 11,
            repeat: -1
        });
        this.anims.create({
            key: 'mine',
            frames: this.anims.generateFrameNames('knight', { prefix: 'attack_A/frame', start: 0, end: 13, zeroPad: 4 }),
            frameRate: 16,
            repeat: -1
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 380,
            speed: { min: 60, max: 180 },
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.workers = [];
        //  Spawn 2 initial workers staggered: one mining right now, one hauling ore back!
        this.spawnWorker(558, 376, 'mine', 550);
        this.spawnWorker(345, 404, 'return', 0);

        veinZone.on('pointerdown', () =>
        {
            this.ore++;
            this.sparks.explode(16, 668, 336);
            this.veinCrystals.forEach((c) => this.tweens.add({ targets: c, scaleX: c.scaleX * 1.15, scaleY: c.scaleY * 1.15, duration: 80, yoyo: true }));
            this.floatMsg(668, 286, '+1 ORE', '#fde047');
            this.updateHud();
        });

        this.hireBtn.on('pointerdown', () =>
        {
            if (this.ore >= 4 && this.workers.length < 5)
            {
                this.ore -= 4;
                const laneY = 362 + (this.workers.length % 4) * 14;
                this.spawnWorker(195, laneY, 'toMine', 0);
                this.floatMsg(195, laneY - 56, 'NEW WORKER!', '#4ade80');
                this.updateHud();
            }
        });

        this.updateHud();

        this.add.text(400, 568, 'Workers shuttle automatically between Vein & Depot  |  Click Gold Vein to mine  |  Hire Workers with Ore', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    spawnWorker (x, y, state, timer)
    {
        const sprite = this.add.sprite(x, y, 'knight', 'run/frame0000').setOrigin(0.5, 1).setScale(2.35);
        const carry = this.add.image(x, y - 62, 'match3', 'Match3_Icon_24').setDisplaySize(26, 26).setVisible(state === 'return');
        const speed = 115 + Phaser.Math.Between(-10, 15);
        const worker = { sprite, carry, state, timer, speed, sparkTick: 0 };

        if (state === 'mine')
        {
            sprite.play('mine');
            sprite.setFlipX(false);
        }
        else
        {
            sprite.play('run');
            sprite.setFlipX(state === 'return');
        }

        this.workers.push(worker);
    }

    updateHud ()
    {
        this.oreText.setText(`ORE STOCK: ${this.ore}`);
        this.workerText.setText(`WORKERS: ${this.workers.length} / 5`);

        const canHire = this.ore >= 4 && this.workers.length < 5;
        this.hireBtn.setFillStyle(canHire ? 0x16a34a : 0x334155);
        this.hireBtn.setStrokeStyle(2, canHire ? 0x86efac : 0x475569);
        this.hireBtnText.setText(this.workers.length >= 5 ? 'MAX WORKERS (5)' : '+ HIRE WORKER (4 ORE)');
        this.hireBtnText.setColor(canHire ? '#ffffff' : '#64748b');
    }

    floatMsg (x, y, text, color)
    {
        const t = this.add.text(x, y, text, {
            font: 'bold 16px Arial',
            fill: color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: t, y: y - 38, alpha: 0, duration: 700, onComplete: () => t.destroy() });
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        this.workers.forEach((w) =>
        {
            if (w.state === 'toMine')
            {
                w.sprite.x += w.speed * dt;
                w.sprite.setFlipX(false);
                w.sprite.play('run', true);

                if (w.sprite.x >= 560)
                {
                    w.state = 'mine';
                    w.timer = 1100;
                    w.sparkTick = 0;
                    w.sprite.play('mine', true);
                }
            }
            else if (w.state === 'mine')
            {
                w.timer -= delta;
                w.sparkTick -= delta;
                if (w.sparkTick <= 0)
                {
                    w.sparkTick = 320;
                    this.sparks.explode(8, 608, w.sprite.y - 36);
                }
                if (w.timer <= 0)
                {
                    w.state = 'return';
                    w.carry.setVisible(true);
                    w.sprite.setFlipX(true);
                    w.sprite.play('run', true);
                }
            }
            else if (w.state === 'return')
            {
                w.sprite.x -= w.speed * dt;
                w.carry.setPosition(w.sprite.x - 10, w.sprite.y - 54);

                if (w.sprite.x <= 188)
                {
                    w.carry.setVisible(false);
                    w.state = 'toMine';
                    this.ore++;
                    this.floatMsg(145, 295, '+1 ORE', '#fde047');
                    this.updateHud();
                }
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
