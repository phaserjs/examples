class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('space', 'assets/skies/deep-space.jpg');
        this.load.image('ship', 'assets/sprites/thrust_ship2.png');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.image('baddie', 'assets/sprites/shmup-baddie.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.tileSprite(400, 300, 800, 600, 'space');

        //  Dynamic 3D perspective rail corridor + laser & crosshair graphics
        this.tunnelGfx = this.add.graphics();
        this.fxGfx = this.add.graphics().setDepth(10);

        //  Explosion sparks
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'blue' ],
            speed: { min: 60, max: 200 },
            scale: { start: 0.4, end: 0 },
            lifespan: 380,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(12);

        //  Incoming enemy targets traveling down the rail toward the player
        this.targets = [];
        const seeds = [
            { ox: -0.35, oy: -0.22, z: 0.62, key: 'baddie' },
            { ox: 0.32, oy: 0.14, z: 0.42, key: 'ufo' },
            { ox: -0.08, oy: -0.1, z: 0.80, key: 'baddie' },
            { ox: 0.24, oy: -0.28, z: 0.22, key: 'ufo' }
        ];
        for (const s of seeds)
        {
            const spr = this.add.image(400, 290, s.key).setDepth(5);
            this.targets.push({ ox: s.ox, oy: s.oy, z: s.z, spr });
        }

        //  Foreground player ship locked to the rail camera, banking toward the reticle
        this.ship = this.add.sprite(400, 488, 'ship').setScale(2.1).setDepth(11);

        //  Active laser blasts converging from ship wings to reticle
        this.lasers = [];

        //  Header & HUD
        this.add.text(400, 28, 'On-Rails Movement', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.hudText = this.add.text(400, 66, 'PATH: LOCKED ON-RAILS  |  HITS: 0', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#44eeff',
            backgroundColor: '#0b1426cc',
            padding: { x: 10, y: 4 }
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 566, 'Move pointer (or ARROW KEYS) to aim & bank ship  •  Click / SPACE to fire down the rail', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        //  Reticle & controls
        this.aimX = 400;
        this.aimY = 275;
        this.hits = 0;
        this.railZ = 0;
        this.autoFireTimer = 420;
        this.manual = false;
        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

        this.input.on('pointermove', (p) =>
        {
            if (p.x > 0 && p.y > 0)
            {
                this.manual = true;
                this.aimX = Phaser.Math.Clamp(p.x, 120, 680);
                this.aimY = Phaser.Math.Clamp(p.y, 110, 440);
            }
        });

        this.input.on('pointerdown', (p) =>
        {
            this.manual = true;
            this.aimX = Phaser.Math.Clamp(p.x, 120, 680);
            this.aimY = Phaser.Math.Clamp(p.y, 110, 440);
            this.fireLaser();
        });

        this.input.keyboard.on('keydown', () =>
        {
            this.manual = true;
        });
    }

    fireLaser ()
    {
        this.lasers.push({
            sx1: this.ship.x - 24,
            sx2: this.ship.x + 24,
            sy: this.ship.y - 12,
            tx: this.aimX,
            ty: this.aimY,
            life: 210
        });

        //  Hit-test targets close to the reticle
        for (const t of this.targets)
        {
            if (t.z > 0.25 && Phaser.Math.Distance.Between(this.aimX, this.aimY, t.spr.x, t.spr.y) < 52)
            {
                this.hits++;
                this.sparks.explode(14, t.spr.x, t.spr.y);
                t.z = 0.05;
                t.ox = Phaser.Math.FloatBetween(-0.42, 0.42);
                t.oy = Phaser.Math.FloatBetween(-0.32, 0.22);
            }
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.railZ = (this.railZ + dt * 1.4) % 1;

        //  Gentle camera-rail sway (game controls the forward path!)
        const vanishX = 400 + Math.sin(time * 0.0011) * 55;
        const vanishY = 275 + Math.cos(time * 0.0009) * 28;

        //  Draw rushing 3D perspective wireframe corridor
        const tg = this.tunnelGfx;
        tg.clear();

        //  Four perspective guide rails from vanishing point to screen corners
        tg.lineStyle(1.5, 0x38bdf8, 0.35);
        tg.lineBetween(vanishX, vanishY, 0, 60);
        tg.lineBetween(vanishX, vanishY, 800, 60);
        tg.lineBetween(vanishX, vanishY, 0, 560);
        tg.lineBetween(vanishX, vanishY, 800, 560);

        const rings = 7;
        for (let i = 0; i < rings; i++)
        {
            const raw = (i + this.railZ) / rings;
            const depth = raw * raw;
            const w = 48 + depth * 780;
            const h = 30 + depth * 490;
            const cx = Phaser.Math.Linear(vanishX, 400, depth);
            const cy = Phaser.Math.Linear(vanishY, 300, depth);

            tg.lineStyle(1 + depth * 2.5, 0x38bdf8, 0.18 + depth * 0.65);
            tg.strokeRect(cx - w / 2, cy - h / 2, w, h);
        }

        //  Update targets approaching down the rail
        let closestTarget = null;
        for (const t of this.targets)
        {
            t.z += dt * 0.28;
            if (t.z >= 1.05)
            {
                t.z = 0.05;
                t.ox = Phaser.Math.FloatBetween(-0.42, 0.42);
                t.oy = Phaser.Math.FloatBetween(-0.32, 0.22);
            }

            const p = t.z * t.z;
            const sx = vanishX + t.ox * (80 + p * 620);
            const sy = vanishY + t.oy * (50 + p * 380);
            t.spr.setPosition(sx, sy).setScale(0.35 + p * 1.35).setAlpha(Phaser.Math.Clamp(t.z * 1.4, 0, 1));

            if (t.z > 0.35 && t.z < 0.92 && (!closestTarget || t.z > closestTarget.z))
            {
                closestTarget = t;
            }
        }

        //  Steer aiming reticle
        if (!this.manual)
        {
            if (closestTarget)
            {
                this.aimX = Phaser.Math.Linear(this.aimX, closestTarget.spr.x, 0.14);
                this.aimY = Phaser.Math.Linear(this.aimY, closestTarget.spr.y, 0.14);
            }
            else
            {
                this.aimX = 400 + Math.sin(time * 0.0022) * 165;
                this.aimY = 275 + Math.cos(time * 0.0017) * 75;
            }

            this.autoFireTimer += delta;
            if (this.autoFireTimer >= 580)
            {
                this.autoFireTimer = 0;
                this.fireLaser();
            }
        }
        else
        {
            const step = 360 * dt;
            if (this.cursors.left.isDown) this.aimX -= step;
            if (this.cursors.right.isDown) this.aimX += step;
            if (this.cursors.up.isDown) this.aimY -= step;
            if (this.cursors.down.isDown) this.aimY += step;
            this.aimX = Phaser.Math.Clamp(this.aimX, 110, 690);
            this.aimY = Phaser.Math.Clamp(this.aimY, 100, 440);

            if (Phaser.Input.Keyboard.JustDown(this.spaceKey))
            {
                this.fireLaser();
            }
        }

        //  Bank foreground ship cleanly with reticle offset
        const targetShipX = 400 + (this.aimX - 400) * 0.42;
        const targetShipY = 486 + (this.aimY - 280) * 0.18;
        this.ship.x = Phaser.Math.Linear(this.ship.x, targetShipX, 0.15);
        this.ship.y = Phaser.Math.Linear(this.ship.y, targetShipY, 0.15);
        this.ship.setAngle((this.aimX - this.ship.x) * 0.12);

        //  Draw aiming reticle, sightlines, and converging twin lasers
        const fg = this.fxGfx;
        fg.clear();

        fg.lineStyle(1, 0x44eeff, 0.25);
        fg.lineBetween(this.ship.x - 18, this.ship.y - 16, this.aimX, this.aimY);
        fg.lineBetween(this.ship.x + 18, this.ship.y - 16, this.aimX, this.aimY);

        //  Reticle crosshair
        fg.lineStyle(2.5, 0x44eeff, 0.95);
        fg.strokeCircle(this.aimX, this.aimY, 22);
        fg.lineBetween(this.aimX - 30, this.aimY, this.aimX - 10, this.aimY);
        fg.lineBetween(this.aimX + 10, this.aimY, this.aimX + 30, this.aimY);
        fg.lineBetween(this.aimX, this.aimY - 30, this.aimX, this.aimY - 10);
        fg.lineBetween(this.aimX, this.aimY + 10, this.aimX, this.aimY + 30);

        for (let i = this.lasers.length - 1; i >= 0; i--)
        {
            const l = this.lasers[i];
            l.life -= delta;
            if (l.life <= 0)
            {
                this.lasers.splice(i, 1);
                continue;
            }
            const a = l.life / 210;
            fg.lineStyle(4, 0x66ffaa, a);
            fg.lineBetween(l.sx1, l.sy, l.tx, l.ty);
            fg.lineBetween(l.sx2, l.sy, l.tx, l.ty);
            fg.fillStyle(0xffffff, a);
            fg.fillCircle(l.tx, l.ty, 6 * a);
        }

        this.hudText.setText(`PATH: LOCKED ON-RAILS  |  HITS: ${this.hits}`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#090d1a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
