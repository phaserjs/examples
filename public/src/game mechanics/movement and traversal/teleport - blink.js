class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('platform', 'assets/sprites/platform.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Solid floor and a thick impassable central stone wall
        this.solids = this.physics.add.staticGroup();
        this.solids.create(400, 492, 'platform').setDisplaySize(800, 48).refreshBody();
        for (let y = 215; y <= 435; y += 55)
        {
            this.solids.create(400, y, 'crate').setDisplaySize(54, 55).refreshBody();
        }
        this.add.text(400, 174, 'SOLID WALL', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#94a3b8'
        }).setOrigin(0.5);

        //  Arcane warp beam & range preview graphics
        this.fxGfx = this.add.graphics().setDepth(8);
        this.beam = null;

        //  Departure / arrival teleport bursts
        this.burst = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white' ],
            speed: { min: 60, max: 210 },
            scale: { start: 0.42, end: 0 },
            lifespan: 450,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(10);

        //  Hero Mage sprite
        this.player = this.physics.add.sprite(245, 420, 'monsters', 'hero-mage').setScale(0.64).setDepth(7);
        this.player.body.setGravityY(1000);
        this.player.setCollideWorldBounds(true);
        this.physics.add.collider(this.player, this.solids);

        //  Header & Blink Cooldown HUD
        this.add.text(400, 28, 'Teleport / Blink', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.add.rectangle(400, 78, 330, 38, 0x0b1426, 0.85).setStrokeStyle(2, 0x44eeff);
        this.hudLabel = this.add.text(252, 78, 'BLINK READY', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#44eeff'
        }).setOrigin(0, 0.5);
        this.add.rectangle(386, 78, 160, 12, 0x1e293b).setOrigin(0, 0.5);
        this.cdBar = this.add.rectangle(386, 78, 160, 12, 0x44eeff).setOrigin(0, 0.5);

        this.add.text(400, 566, 'LEFT / RIGHT to walk (blocked by wall)  •  Click anywhere or SPACE to Blink straight through!', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  State & controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.maxRange = 320;
        this.cooldown = 0;
        this.facing = 1;
        this.pointerPos = { x: 565, y: 424 };
        this.manual = false;
        this.demoTimer = 0;
        this.demoSide = 0;

        this.input.keyboard.on('keydown', () =>
        {
            this.manual = true;
        });

        this.input.on('pointermove', (p) =>
        {
            this.pointerPos.x = p.x;
            this.pointerPos.y = p.y;
        });

        this.input.on('pointerdown', (p) =>
        {
            this.manual = true;
            this.tryBlink(p.x, p.y);
        });

        //  Execute initial blink through the wall right away so the warp beam & ghost shine immediately
        this.tryBlink(555, 420);
        this.demoSide = 1;
    }

    tryBlink (targetX, targetY)
    {
        if (this.cooldown > 0)
        {
            return;
        }

        const ox = this.player.x;
        const oy = this.player.y;

        //  Clamp destination to max blink range and keep clear of the center wall interior
        const dist = Phaser.Math.Distance.Between(ox, oy, targetX, targetY);
        const angle = Math.atan2(targetY - oy, targetX - ox);
        const clamped = Math.min(dist, this.maxRange);
        let nx = Phaser.Math.Clamp(ox + Math.cos(angle) * clamped, 55, 745);
        let ny = Phaser.Math.Clamp(oy + Math.sin(angle) * clamped, 130, 424);

        //  If destination lands inside the stone wall, push cleanly to the far side
        if (Math.abs(nx - 400) < 58 && ny > 180)
        {
            nx = ox < 400 ? 480 : 320;
        }

        //  Leave a glowing cyan departure ghost at the origin
        const ghost = this.add.image(ox, oy, 'monsters', 'hero-mage')
            .setScale(0.64)
            .setFlipX(this.player.flipX)
            .setTint(0x44eeff)
            .setTintMode(Phaser.TintModes.FILL)
            .setAlpha(0.85)
            .setDepth(6);

        this.tweens.add({
            targets: ghost,
            alpha: 0,
            scaleX: 0.45,
            scaleY: 0.72,
            duration: 1400,
            onComplete: () => ghost.destroy()
        });

        //  Instant relocation + warp particles at departure & arrival
        this.burst.explode(16, ox, oy);
        this.player.setPosition(nx, ny).setVelocity(0, 0);
        this.player.setFlipX(nx < ox);
        this.burst.explode(18, nx, ny);

        //  Brief cyan arrival shimmer
        this.player.setTint(0x88f7ff).setTintMode(Phaser.TintModes.FILL);
        this.time.delayedCall(200, () => this.player.clearTint());

        //  Store warp beam graphic to fade over 1400ms
        this.beam = { x1: ox, y1: oy, x2: nx, y2: ny, life: 1400, max: 1400 };
        this.cooldown = 950;
    }

    update (time, delta)
    {
        if (this.cooldown > 0)
        {
            this.cooldown = Math.max(0, this.cooldown - delta);
        }

        if (!this.manual)
        {
            //  Auto-demo: blinks straight through the solid stone wall right away so beam & ghost shine!
            this.demoTimer += delta;
            if (this.demoSide === 0)
            {
                this.player.setVelocityX(120);
                this.player.setFlipX(false);
                if (this.demoTimer >= 160)
                {
                    this.tryBlink(555, 420);
                    this.demoSide = 1;
                    this.demoTimer = 0;
                }
            }
            else
            {
                this.player.setVelocityX(-90);
                this.player.setFlipX(true);
                if (this.demoTimer >= 1850)
                {
                    this.tryBlink(245, 420);
                    this.demoSide = 0;
                    this.demoTimer = 0;
                }
            }
        }
        else
        {
            if (this.cursors.left.isDown)
            {
                this.facing = -1;
                this.player.setVelocityX(-200);
                this.player.setFlipX(true);
            }
            else if (this.cursors.right.isDown)
            {
                this.facing = 1;
                this.player.setVelocityX(200);
                this.player.setFlipX(false);
            }
            else
            {
                this.player.setVelocityX(0);
            }

            if (Phaser.Input.Keyboard.JustDown(this.spaceKey))
            {
                this.tryBlink(this.player.x + this.facing * 260, this.player.y);
            }
        }

        //  Draw max-range ring, target reticle, and active dashed warp beam through the wall
        const g = this.fxGfx;
        g.clear();

        g.lineStyle(1.5, 0x44eeff, 0.22);
        g.strokeCircle(this.player.x, this.player.y, this.maxRange);

        if (this.manual)
        {
            const a = Math.atan2(this.pointerPos.y - this.player.y, this.pointerPos.x - this.player.x);
            const d = Math.min(Phaser.Math.Distance.Between(this.player.x, this.player.y, this.pointerPos.x, this.pointerPos.y), this.maxRange);
            const rx = this.player.x + Math.cos(a) * d;
            const ry = this.player.y + Math.sin(a) * d;
            g.lineStyle(2, 0x44eeff, 0.7);
            g.strokeCircle(rx, ry, 16);
        }

        if (this.beam)
        {
            this.beam.life -= delta;
            if (this.beam.life <= 0)
            {
                this.beam = null;
            }
            else
            {
                const alpha = this.beam.life / this.beam.max;
                const steps = 16;
                g.lineStyle(4, 0x44eeff, alpha);
                for (let i = 0; i < steps; i += 2)
                {
                    const t1 = i / steps;
                    const t2 = Math.min((i + 1.2) / steps, 1);
                    g.lineBetween(
                        Phaser.Math.Linear(this.beam.x1, this.beam.x2, t1),
                        Phaser.Math.Linear(this.beam.y1, this.beam.y2, t1),
                        Phaser.Math.Linear(this.beam.x1, this.beam.x2, t2),
                        Phaser.Math.Linear(this.beam.y1, this.beam.y2, t2)
                    );
                }
                g.lineStyle(2, 0xffffff, alpha);
                g.strokeCircle(this.beam.x1, this.beam.y1, 24 * (1.2 - alpha * 0.4));
                g.strokeCircle(this.beam.x2, this.beam.y2, 28 * (1.2 - alpha * 0.4));
            }
        }

        const ratio = 1 - this.cooldown / 950;
        this.cdBar.width = 160 * ratio;
        this.hudLabel.setText(this.cooldown > 0 ? 'RECHARGING' : 'BLINK READY').setColor(this.cooldown > 0 ? '#94a3b8' : '#44eeff');
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e1022',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 }
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
