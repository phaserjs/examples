class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/cavern1.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 505, 800, 190, 0x1a1319, 0.94);
        this.add.rectangle(400, 412, 800, 4, 0xfacc15);

        this.add.text(400, 28, 'Critical Hits', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.anims.create({
            key: 'idle',
            frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });
        this.anims.create({
            key: 'slash',
            frames: this.anims.generateFrameNames('knight', { prefix: 'attack_C/frame', start: 0, end: 13, zeroPad: 4 }),
            frameRate: 28,
            repeat: 0
        });

        this.knight = this.add.sprite(280, 412, 'knight', 'idle/frame0000').setOrigin(0.5, 1).setScale(3);
        this.knight.play('idle');

        this.golem = this.add.image(505, 412, 'monsters', 'stonegolem').setOrigin(0.5, 1).setScale(0.85).setFlipX(true);
        this.golemHomeX = 505;

        this.normalSparks = this.add.particles(0, 0, 'flares', {
            frame: 'white',
            lifespan: 300,
            speed: { min: 60, max: 150 },
            scale: { start: 0.3, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });
        this.critSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white', 'red' ],
            lifespan: 520,
            speed: { min: 140, max: 360 },
            scale: { start: 0.65, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.critChance = 0.25;
        this.hitLog = [];
        this.autoDemo = true;
        this.autoCount = 0;

        this.statsText = this.add.text(400, 74, 'Base DMG: 12   |   Crit Multiplier: 4x (48 DMG)   |   Crit Chance: 25%', {
            font: 'bold 15px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.logText = this.add.text(400, 108, 'Recent Hits: —', {
            font: '15px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        //  Interactive crit chance presets + attack button
        this.rateBtns = [];
        [ 0.1, 0.25, 0.5, 1.0 ].forEach((r, idx) =>
        {
            const bx = 175 + idx * 110;
            const bg = this.add.rectangle(bx, 486, 94, 38, 0x1e293b, 0.95)
                .setStrokeStyle(2, 0x475569)
                .setInteractive({ useHandCursor: true });
            const txt = this.add.text(bx, 486, `${Math.round(r * 100)}% CRIT`, {
                font: 'bold 13px Arial',
                fill: '#e2e8f0'
            }).setOrigin(0.5);
            bg.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.setCritChance(r);
            });
            this.rateBtns.push({ bg, txt, rate: r });
        });
        this.setCritChance(0.25);

        const atkBtn = this.add.rectangle(640, 486, 154, 42, 0xd97706, 0.96)
            .setStrokeStyle(2, 0xfef08a)
            .setInteractive({ useHandCursor: true });
        this.add.text(640, 486, 'STRIKE [SPACE]', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        atkBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.attack();
        });

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.attack();
        });
        this.input.keyboard.on('keydown-C', () =>
        {
            this.autoDemo = false;
            this.attack(true);
        });

        this.add.text(400, 566, 'SPACE / Click Strike: Roll Hit  |  C: Force Critical Hit  |  Click % buttons to tune Crit Chance', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        //  Auto-demo opens with a dramatic CRIT 48! right away, then cycles normal & crit hits
        this.attack(true);
        this.time.addEvent({
            delay: 950,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo) return;
                this.autoCount++;
                this.attack(this.autoCount % 3 === 0);
            }
        });
    }

    setCritChance (r)
    {
        this.critChance = r;
        this.statsText.setText(`Base DMG: 12   |   Crit Multiplier: 4x (48 DMG)   |   Crit Chance: ${Math.round(r * 100)}%`);
        this.rateBtns.forEach((b) =>
        {
            const active = b.rate === r;
            b.bg.setFillStyle(active ? 0xb45309 : 0x1e293b, 0.95);
            b.bg.setStrokeStyle(2, active ? 0xfacc15 : 0x475569);
            b.txt.setColor(active ? '#ffffff' : '#94a3b8');
        });
    }

    attack (forceCrit = null)
    {
        this.knight.play('slash', true);
        this.knight.once('animationcomplete', () => this.knight.play('idle', true));

        const isCrit = forceCrit !== null ? forceCrit : (Math.random() < this.critChance);
        const dmg = isCrit ? 48 : Phaser.Math.Between(11, 13);

        this.hitLog.push(isCrit ? `CRIT ${dmg}!` : `${dmg}`);
        if (this.hitLog.length > 6)
        {
            this.hitLog.shift();
        }
        this.logText.setText(`Recent Hits: ${this.hitLog.join('   •   ')}`);

        if (isCrit)
        {
            this.golem.setTint(0xfacc15).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(180, () => this.golem.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
            this.tweens.add({ targets: this.golem, x: this.golemHomeX + 34, duration: 95, yoyo: true });
            this.cameras.main.shake(150, 0.01);
            this.critSparks.explode(30, this.golem.x - 25, this.golem.y - 105);

            const ring = this.add.circle(this.golem.x - 15, this.golem.y - 105, 24).setStrokeStyle(6, 0xfacc15, 1);
            this.tweens.add({ targets: ring, scale: 4.0, alpha: 0, duration: 600, onComplete: () => ring.destroy() });

            const pop = this.add.text(this.golem.x, this.golem.y - 175, `CRIT ${dmg}!`, {
                font: 'bold 40px Arial',
                fill: '#facc15',
                stroke: '#7c2d12',
                strokeThickness: 6
            }).setOrigin(0.5);
            this.tweens.add({ targets: pop, y: pop.y - 60, scale: 1.15, alpha: 0, duration: 1200, ease: 'Cubic.easeOut', onComplete: () => pop.destroy() });
        }
        else
        {
            this.golem.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(90, () => this.golem.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
            this.tweens.add({ targets: this.golem, x: this.golemHomeX + 10, duration: 75, yoyo: true });
            this.normalSparks.explode(8, this.golem.x - 25, this.golem.y - 95);

            const pop = this.add.text(this.golem.x + Phaser.Math.Between(-24, 24), this.golem.y - 150, `${dmg}`, {
                font: 'bold 22px Arial',
                fill: '#e2e8f0',
                stroke: '#000000',
                strokeThickness: 4
            }).setOrigin(0.5);
            this.tweens.add({ targets: pop, y: pop.y - 45, alpha: 0, duration: 600, onComplete: () => pop.destroy() });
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
