class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.image('orb', 'assets/sprites/orb-blue.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 505, 800, 190, 0x121024, 0.92);
        this.add.rectangle(400, 412, 800, 4, 0x6366f1);

        this.add.text(400, 28, 'Special-Move Inputs', {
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
            key: 'cast',
            frames: this.anims.generateFrameNames('knight', { prefix: 'attack_C/frame', start: 0, end: 13, zeroPad: 4 }),
            frameRate: 24,
            repeat: 0
        });

        this.hero = this.add.sprite(165, 412, 'knight', 'idle/frame0000').setOrigin(0.5, 1).setScale(3);
        this.hero.play('idle');

        this.target = this.add.image(660, 412, 'monsters', 'troll').setOrigin(0.5, 1).setScale(0.95).setFlipX(true);
        this.targetHomeX = 660;

        //  Quarter-circle forward sequence: ↓ ↘ → P
        this.sequence = [ '↓', '↘', '→', 'P' ];
        this.stepIndex = 0;
        this.bufferTimer = 0;
        this.autoDemo = true;
        this.projectiles = [];

        this.add.text(400, 74, 'QUARTER-CIRCLE FORWARD (FIREBALL)', {
            font: 'bold 14px Arial',
            fill: '#93c5fd'
        }).setOrigin(0.5);

        //  Interactive command input boxes
        this.stepBoxes = [];
        this.stepTexts = [];
        this.sequence.forEach((sym, i) =>
        {
            const x = 250 + i * 100;
            const y = 132;
            const box = this.add.rectangle(x, y, 72, 62, 0x1e293b, 0.95)
                .setStrokeStyle(3, 0x475569)
                .setInteractive({ useHandCursor: true });
            const txt = this.add.text(x, y, sym, {
                font: 'bold 30px Arial',
                fill: '#64748b'
            }).setOrigin(0.5);

            box.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.pushInput(sym);
            });

            this.stepBoxes.push(box);
            this.stepTexts.push(txt);
        });

        this.bannerText = this.add.text(400, 196, 'Enter ↓ ↘ → P in sequence', {
            font: 'bold 18px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        this.trail = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white' ],
            lifespan: 360,
            speed: { min: 30, max: 110 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keyP = this.input.keyboard.addKey('P');
        this.keySpace = this.input.keyboard.addKey('SPACE');
        const onPunch = () =>
        {
            this.autoDemo = false;
            this.pushInput('P');
        };
        this.keyP.on('down', onPunch);
        this.keySpace.on('down', onPunch);
        this.lastDir = '';

        this.add.text(400, 566, 'Arrows: ↓ then ↓+→ then → then SPACE/P  (or click the 4 input buttons above in order)', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        this.runAutoSequence();
    }

    runAutoSequence ()
    {
        const times = [ 120, 260, 400, 540 ];
        times.forEach((delay, idx) =>
        {
            this.time.delayedCall(delay, () =>
            {
                if (this.autoDemo)
                {
                    this.pushInput(this.sequence[idx]);
                }
            });
        });

        this.time.delayedCall(2350, () =>
        {
            if (this.autoDemo)
            {
                this.runAutoSequence();
            }
        });
    }

    pushInput (sym)
    {
        if (sym === this.sequence[this.stepIndex])
        {
            this.stepIndex++;
            this.bufferTimer = 1100;
            this.refreshBoxes();

            if (this.stepIndex === this.sequence.length)
            {
                this.fireSpecial();
                this.time.delayedCall(550, () =>
                {
                    this.stepIndex = 0;
                    this.refreshBoxes();
                });
            }
        }
        else if (sym === this.sequence[0])
        {
            this.stepIndex = 1;
            this.bufferTimer = 1100;
            this.refreshBoxes();
        }
    }

    refreshBoxes ()
    {
        this.stepBoxes.forEach((box, i) =>
        {
            const lit = i < this.stepIndex;
            box.setFillStyle(lit ? 0x1d4ed8 : 0x1e293b, 0.95);
            box.setStrokeStyle(3, lit ? 0x38bdf8 : 0x475569);
            this.stepTexts[i].setColor(lit ? '#ffffff' : '#64748b');
        });
    }

    fireSpecial ()
    {
        this.hero.play('cast', true);
        this.hero.once('animationcomplete', () => this.hero.play('idle', true));

        this.bannerText.setText('HADOUKEN! SPECIAL UNLEASHED!').setColor('#38bdf8');
        this.time.delayedCall(900, () => this.bannerText.setText('Enter ↓ ↘ → P in sequence').setColor('#e2e8f0'));

        const ball = this.add.image(230, 345, 'orb').setScale(2.3);
        ball.enableFilters();
        ball.filters.external.addGlow(0x38bdf8, 5, 0, 1, false, 10);

        const ring = this.add.circle(230, 345, 22).setStrokeStyle(4, 0x38bdf8, 0.9);
        this.tweens.add({ targets: ring, scale: 2.6, alpha: 0, duration: 350, onComplete: () => ring.destroy() });

        this.projectiles.push({ sprite: ball, speed: 520 });
    }

    update (time, delta)
    {
        //  Read directional stick state from arrow keys
        const down = this.cursors.down.isDown;
        const right = this.cursors.right.isDown;
        let dir = '';
        if (down && right)
        {
            dir = '↘';
        }
        else if (down)
        {
            dir = '↓';
        }
        else if (right)
        {
            dir = '→';
        }

        if (dir && dir !== this.lastDir)
        {
            this.autoDemo = false;
            this.pushInput(dir);
        }
        this.lastDir = dir;

        if (this.bufferTimer > 0 && this.stepIndex < this.sequence.length)
        {
            this.bufferTimer -= delta;
            if (this.bufferTimer <= 0)
            {
                this.stepIndex = 0;
                this.refreshBoxes();
            }
        }

        //  Move active special projectiles
        for (let i = this.projectiles.length - 1; i >= 0; i--)
        {
            const p = this.projectiles[i];
            p.sprite.x += p.speed * (delta / 1000);
            this.trail.emitParticleAt(p.sprite.x - 16, p.sprite.y + Phaser.Math.Between(-8, 8), 2);

            if (p.sprite.x >= this.target.x - 45)
            {
                this.trail.explode(24, p.sprite.x, p.sprite.y);
                this.target.setTint(0x38bdf8).setTintMode(Phaser.TintModes.FILL);
                this.time.delayedCall(140, () => this.target.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
                this.tweens.add({ targets: this.target, x: this.targetHomeX + 30, duration: 100, yoyo: true });

                const pop = this.add.text(this.target.x, this.target.y - 160, 'SPECIAL -45!', {
                    font: 'bold 24px Arial',
                    fill: '#38bdf8',
                    stroke: '#000000',
                    strokeThickness: 4
                }).setOrigin(0.5);
                this.tweens.add({ targets: pop, y: pop.y - 45, alpha: 0, duration: 700, onComplete: () => pop.destroy() });

                p.sprite.destroy();
                this.projectiles.splice(i, 1);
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
