class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.image('boss', 'assets/sprites/bsquadron2.png');
        this.load.image('ship', 'assets/sprites/xenon2_ship.png');
        this.load.image('orbRed', 'assets/sprites/orb-red.png');
        this.load.image('orbBlue', 'assets/sprites/orb-blue.png');
        this.load.image('orbGreen', 'assets/sprites/orb-green.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.boss = this.add.sprite(400, 195, 'boss').setScale(1.9).setFlipY(true).setDepth(4);
        this.ship = this.physics.add.sprite(400, 480, 'ship').setScale(0.88).setDepth(5);
        //  Tiny danmaku core hitbox (6x6 px) inside a much larger ship sprite
        this.ship.body.setSize(6, 6);

        this.hitboxGfx = this.add.graphics().setDepth(6);
        this.bullets = this.physics.add.group();

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'white' ],
            speed: { min: 60, max: 180 },
            scale: { start: 0.4, end: 0 },
            lifespan: 320,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(7);

        this.pattern = 0; //  0: SPIRAL, 1: FLOWER, 2: RINGS
        this.patternNames = [ 'SPIRAL', 'FLOWER', 'RINGS' ];
        this.emitIntervals = [ 75, 1250, 560 ];
        this.spin = 0;
        this.waveCount = 0;
        this.emitAccum = 0;
        this.hits = 0;
        this.manualControl = false;

        this.physics.add.overlap(this.ship, this.bullets, (ship, bullet) =>
        {
            this.sparks.explode(10, ship.x, ship.y);
            bullet.destroy();
            this.hits++;
            this.hitText.setText(`HITS: ${this.hits}`);
            ship.setTint(0xfb7185).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(120, () => ship.clearTint());
        });

        //  HUD
        this.add.text(400, 26, 'Bullet Hell Patterns', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.hitText = this.add.text(24, 24, 'HITS: 0', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#fb7185', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setDepth(10);

        this.patBtn = this.add.text(776, 24, 'PATTERN: SPIRAL [1-3]', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
            color: '#facc15', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true });

        this.patBtn.on('pointerdown', (p, lx, ly, event) =>
        {
            event.stopPropagation();
            this.setPattern((this.pattern + 1) % 3);
        });

        this.add.text(400, 568, 'Arrows / WASD to micro-dodge (Hold Shift for focus slow)  •  Press 1–3 or Click anywhere to switch patterns', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
        this.shiftKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);

        this.input.keyboard.on('keydown-ONE', () => this.setPattern(0));
        this.input.keyboard.on('keydown-TWO', () => this.setPattern(1));
        this.input.keyboard.on('keydown-THREE', () => this.setPattern(2));

        //  Click anywhere on the canvas to cycle between Spiral, Flower, and Rings
        this.input.on('pointerdown', () =>
        {
            this.setPattern((this.pattern + 1) % 3);
        });

        //  Pre-warm the initial Spiral pattern so sweeping pinwheel arms are visible immediately
        this.prewarmPattern(0);
    }

    setPattern (idx)
    {
        this.pattern = idx;
        this.spin = 0;
        this.waveCount = 0;
        this.emitAccum = 0;
        this.bullets.clear(true, true);
        this.patBtn.setText(`PATTERN: ${this.patternNames[idx]} [1-3]`);
        this.prewarmPattern(idx);
    }

    prewarmPattern (idx)
    {
        //  Advance a handful of virtual emission steps so each pattern's geometry is instantly unmistakable
        const stepMs = this.emitIntervals[idx];
        const steps = idx === 0 ? 18 : (idx === 1 ? 2 : 3);

        for (let s = 0; s < steps; s++)
        {
            this.emitPattern();
            const dt = (idx === 1 && s === steps - 1) ? (stepMs * 0.55) / 1000 : stepMs / 1000;
            this.bullets.children.forEach((b) =>
            {
                b.x += b.body.velocity.x * dt;
                b.y += b.body.velocity.y * dt;
            });
        }
    }

    emitPattern ()
    {
        this.waveCount++;

        if (this.pattern === 0)
        {
            //  Pattern 1: True continuous 4-arm counter-rotating double pinwheel spiral
            this.spin += 0.16;
            const arms = 4;
            for (let i = 0; i < arms; i++)
            {
                const aCW = (i / arms) * Math.PI * 2 + this.spin;
                const aCCW = (i / arms) * Math.PI * 2 - this.spin * 0.85;
                this.spawnOrb(aCW, 165, 'orbRed');
                if (this.waveCount % 2 === 0)
                {
                    this.spawnOrb(aCCW, 130, 'orbBlue');
                }
            }
        }
        else if (this.pattern === 1)
        {
            //  Pattern 2: Crisp 5-petal blooming flower (|sin(2.5 * theta)| gives rounded petals with pinched creases)
            //  Generous wave interval + half-petal rotation keeps each concentric flower silhouette completely distinct
            this.spin += Math.PI / 5;
            const count = 70;
            const petals = 5;
            const key = this.waveCount % 2 === 0 ? 'orbGreen' : 'orbRed';
            for (let i = 0; i < count; i++)
            {
                const theta = (i / count) * Math.PI * 2;
                const petal = Math.abs(Math.sin(theta * (petals / 2)));
                const speed = 82 + petal * 58;
                this.spawnOrb(theta + this.spin, speed, key);
            }
        }
        else
        {
            //  Pattern 3: Crisp uniform-speed expanding concentric rings with alternating staggered gaps
            const count = 24;
            const stagger = this.waveCount % 2 === 0 ? 0 : Math.PI / count;
            const key = this.waveCount % 2 === 0 ? 'orbBlue' : 'orbRed';
            for (let i = 0; i < count; i++)
            {
                const a = (i / count) * Math.PI * 2 + stagger;
                this.spawnOrb(a, 155, key);
            }
        }
    }

    spawnOrb (angle, speed, key)
    {
        const b = this.bullets.create(this.boss.x, this.boss.y, key).setScale(0.65);
        b.body.setCircle(6, 5, 5);
        this.physics.velocityFromRotation(angle, speed, b.body.velocity);
    }

    update (time, delta)
    {
        //  Gentle vertical hover keeps geometric bullet patterns crisp and centered
        this.boss.y = 195 + Math.sin(time * 0.0025) * 6;

        const left = this.cursors.left.isDown || this.wasd.A.isDown;
        const right = this.cursors.right.isDown || this.wasd.D.isDown;
        const up = this.cursors.up.isDown || this.wasd.W.isDown;
        const down = this.cursors.down.isDown || this.wasd.S.isDown;

        if (left || right || up || down)
        {
            this.manualControl = true;
        }

        if (this.manualControl)
        {
            const speed = this.shiftKey.isDown ? 115 : 250;
            const vx = (right ? speed : 0) - (left ? speed : 0);
            const vy = (down ? speed : 0) - (up ? speed : 0);
            this.ship.setVelocity(vx, vy);
        }
        else
        {
            this.ship.x = 400 + Math.sin(time * 0.0016) * 140;
            this.ship.y = 480 + Math.cos(time * 0.0023) * 24;
        }

        this.ship.x = Phaser.Math.Clamp(this.ship.x, 45, 755);
        this.ship.y = Phaser.Math.Clamp(this.ship.y, 260, 525);

        this.emitAccum += delta;
        const interval = this.emitIntervals[this.pattern];
        if (this.emitAccum >= interval)
        {
            this.emitAccum -= interval;
            this.emitPattern();
        }

        //  Highlight the player's tiny glowing core hitbox (classic Touhou visual!)
        this.hitboxGfx.clear();
        this.hitboxGfx.lineStyle(2.5, 0x38bdf8, 0.95);
        this.hitboxGfx.strokeCircle(this.ship.x, this.ship.y, 13 + Math.sin(time * 0.01) * 2);
        this.hitboxGfx.fillStyle(0xffffff, 1);
        this.hitboxGfx.fillCircle(this.ship.x, this.ship.y, 4.5);

        this.bullets.children.forEach((b) =>
        {
            if (b.x < -30 || b.x > 830 || b.y < -30 || b.y > 630)
            {
                b.destroy();
            }
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120d29',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
