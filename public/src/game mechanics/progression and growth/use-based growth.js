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
        this.add.rectangle(400, 470, 800, 260, 0x0f172a, 0.93);
        this.add.rectangle(400, 340, 800, 3, 0x4ade80);

        this.add.text(400, 26, 'Use-Based Growth', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Register knight animations
        this.anims.create({
            key: 'idle',
            frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });
        this.anims.create({
            key: 'slash',
            frames: this.anims.generateFrameNames('knight', { prefix: 'attack_A/frame', start: 0, end: 13, zeroPad: 4 }),
            frameRate: 22
        });
        this.anims.create({
            key: 'guard',
            frames: this.anims.generateFrameNames('knight', { prefix: 'guard/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 12
        });

        this.knight = this.add.sprite(260, 336, 'knight', 'idle/frame0000').setOrigin(0.5, 1).setScale(2.8);
        this.knight.play('idle');
        this.knight.on('animationcomplete', () => this.knight.play('idle'));

        this.dummy = this.add.image(560, 332, 'monsters', 'stonegolem').setOrigin(0.5, 1).setScale(0.82).setFlipX(true);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'red' ],
            lifespan: 420,
            speed: { min: 70, max: 210 },
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Three separate skills that ONLY level up by performing that exact action
        this.skills = [
            { name: 'SWORD', keyHint: '1', level: 2, uses: 4, req: 5, color: 0xef4444, btnLabel: '[1] SWING SWORD' },
            { name: 'SHIELD', keyHint: '2', level: 1, uses: 2, req: 5, color: 0x38bdf8, btnLabel: '[2] RAISE SHIELD' },
            { name: 'FLAME', keyHint: '3', level: 1, uses: 3, req: 5, color: 0xf97316, btnLabel: '[3] CAST FLAME' }
        ];

        this.barGfx = this.add.graphics();
        this.skillTexts = [];

        this.skills.forEach((sk, i) =>
        {
            const y = 382 + i * 54;
            const btn = this.add.rectangle(152, y, 200, 38, 0x1e293b)
                .setStrokeStyle(2, sk.color)
                .setInteractive({ useHandCursor: true });
            this.add.text(152, y, sk.btnLabel, { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
            btn.on('pointerdown', () => { this.autoDemo = false; this.performSkill(i); });

            const txt = this.add.text(632, y, '', { font: 'bold 15px Arial', fill: '#e2e8f0' }).setOrigin(0, 0.5);
            this.skillTexts.push(txt);
        });

        this.input.keyboard.on('keydown-ONE', () => { this.autoDemo = false; this.performSkill(0); });
        this.input.keyboard.on('keydown-TWO', () => { this.autoDemo = false; this.performSkill(1); });
        this.input.keyboard.on('keydown-THREE', () => { this.autoDemo = false; this.performSkill(2); });

        this.redrawBars();

        //  Auto-demo trains Sword right away (triggering SKILL UP!) then rotates skills
        this.autoDemo = true;
        this.demoStep = 0;
        this.time.delayedCall(60, () => this.performSkill(0));
        this.time.addEvent({
            delay: 1100,
            loop: true,
            callback: () =>
            {
                if (this.autoDemo)
                {
                    this.demoStep = (this.demoStep + 1) % 3;
                    this.performSkill(this.demoStep);
                }
            }
        });

        this.add.text(400, 568, 'Press 1 / 2 / 3 or Click actions — each skill levels up only when you use it!', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);
    }

    performSkill (i)
    {
        const sk = this.skills[i];
        sk.uses++;

        if (i === 0)
        {
            this.knight.play('slash');
            this.tweens.add({ targets: this.knight, x: 355, duration: 150, yoyo: true });
            this.dummy.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(120, () => this.dummy.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
            this.sparks.explode(14, 515, 240);
        }
        else if (i === 1)
        {
            this.knight.play('guard');
            const ring = this.add.circle(this.knight.x + 28, 250, 48, 0x38bdf8, 0.25).setStrokeStyle(3, 0x7dd3fc);
            this.tweens.add({ targets: ring, scale: 1.35, alpha: 0, duration: 360, onComplete: () => ring.destroy() });
        }
        else
        {
            this.knight.play('slash');
            const orb = this.add.circle(325, 248, 16, 0xf97316).setStrokeStyle(3, 0xfef08a);
            this.tweens.add({
                targets: orb,
                x: 530,
                duration: 240,
                onComplete: () =>
                {
                    this.sparks.explode(18, 530, 248);
                    orb.destroy();
                }
            });
        }

        if (sk.uses >= sk.req)
        {
            sk.uses = 0;
            sk.level++;
            sk.req = Math.min(10, sk.req + 1);
            const pop = this.add.text(400, 118, `${sk.name} SKILL UP!  LV ${sk.level}`, {
                font: 'bold 28px Arial',
                fill: '#facc15',
                stroke: '#000000',
                strokeThickness: 5
            }).setOrigin(0.5);
            this.tweens.add({ targets: pop, y: 86, alpha: 0, delay: 950, duration: 550, onComplete: () => pop.destroy() });
        }

        this.redrawBars();
    }

    redrawBars ()
    {
        this.barGfx.clear();
        this.skills.forEach((sk, i) =>
        {
            const y = 382 + i * 54;
            const bx = 280;
            const bw = 330;
            this.barGfx.fillStyle(0x1e293b, 1);
            this.barGfx.fillRoundedRect(bx, y - 12, bw, 24, 6);
            this.barGfx.lineStyle(2, 0x475569, 1);
            this.barGfx.strokeRoundedRect(bx, y - 12, bw, 24, 6);

            const fillW = (bw - 6) * (sk.uses / sk.req);
            if (fillW > 2)
            {
                this.barGfx.fillStyle(sk.color, 1);
                this.barGfx.fillRoundedRect(bx + 3, y - 9, fillW, 18, 4);
            }
            this.skillTexts[i].setText(`${sk.name} LV ${sk.level}  (${sk.uses}/${sk.req})`);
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
