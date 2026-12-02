class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.image('mountains', 'assets/skies/mountains-tile.png');
        this.load.image('platform', 'assets/sprites/platform.png');
        this.load.spritesheet('dude', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('orb', 'assets/sprites/orb-blue.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.tileSprite(400, 445, 800, 307, 'mountains').setAlpha(0.45);

        //  Start and destination ledges over a deep canyon
        this.add.image(70, 470, 'platform').setDisplaySize(140, 36);
        this.add.image(730, 470, 'platform').setDisplaySize(140, 36);

        //  Overhead grapple anchor points
        this.anchors = [
            { x: 255, y: 145 },
            { x: 410, y: 135 },
            { x: 565, y: 145 }
        ];

        for (const a of this.anchors)
        {
            this.add.circle(a.x, a.y, 20, 0x4cc9f0, 0.2).setStrokeStyle(2, 0x4cc9f0, 0.85);
            this.add.image(a.x, a.y, 'orb').setScale(0.95);
        }

        //  Rope & swing arc graphics
        this.gfx = this.add.graphics();
        this.trail = [];

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white' ],
            speed: { min: 40, max: 140 },
            scale: { start: 0.28, end: 0 },
            lifespan: 360,
            blendMode: 'ADD',
            emitting: false
        });

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('dude', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });
            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'dude', frame: 4 } ],
                frameRate: 20
            });
            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('dude', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        //  Player sprite (custom pendulum + ballistic physics)
        this.player = this.add.sprite(260, 295, 'dude', 4).setScale(1.15);

        //  Header & HUD
        this.add.text(400, 28, 'Grappling Hook / Swinging', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.stateText = this.add.text(400, 68, 'SWINGING  |  ROPE ATTACHED', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#66e0ff',
            backgroundColor: '#0b1628cc',
            padding: { x: 10, y: 4 }
        }).setOrigin(0.5);

        this.add.text(400, 566, 'Hold CLICK / SPACE to grapple nearest anchor  •  LEFT / RIGHT to pump swing  •  Release to launch!', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Pendulum & ballistic state — starts mid-swing on center anchor!
        this.activeAnchor = this.anchors[1];
        this.ropeLen = 215;
        this.angle = -0.82;
        this.angVel = 1.65;
        this.vx = 0;
        this.vy = 0;
        this.syncPendulumPosition();

        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.manual = false;
        this.demoTimer = 0;

        this.input.keyboard.on('keydown', () =>
        {
            this.manual = true;
        });

        this.input.on('pointerdown', (p) =>
        {
            this.manual = true;
            this.attachNearest(p.x, p.y);
        });

        this.input.on('pointerup', () =>
        {
            if (this.manual)
            {
                this.releaseRope();
            }
        });
    }

    syncPendulumPosition ()
    {
        this.player.x = this.activeAnchor.x + Math.sin(this.angle) * this.ropeLen;
        this.player.y = this.activeAnchor.y + Math.cos(this.angle) * this.ropeLen;
        this.player.setAngle(-Phaser.Math.RadToDeg(this.angle) * 0.65);
    }

    attachNearest (tx, ty)
    {
        let best = this.anchors[0];
        let bestDist = Infinity;
        for (const a of this.anchors)
        {
            const d = Phaser.Math.Distance.Between(tx, ty, a.x, a.y);
            if (d < bestDist)
            {
                bestDist = d;
                best = a;
            }
        }

        this.activeAnchor = best;
        const dx = this.player.x - best.x;
        const dy = this.player.y - best.y;
        this.ropeLen = Phaser.Math.Clamp(Math.hypot(dx, dy), 110, 265);
        this.angle = Math.atan2(dx, dy);

        //  Project current linear velocity onto pendulum tangent for seamless momentum conservation
        const tanX = Math.cos(this.angle);
        const tanY = -Math.sin(this.angle);
        const tanSpeed = this.vx * tanX + this.vy * tanY;
        this.angVel = tanSpeed / this.ropeLen;

        this.sparks.explode(12, best.x, best.y);
    }

    releaseRope ()
    {
        if (!this.activeAnchor)
        {
            return;
        }

        //  Convert angular momentum into launch velocity
        const tanSpeed = this.angVel * this.ropeLen;
        this.vx = Math.cos(this.angle) * tanSpeed;
        this.vy = -Math.sin(this.angle) * tanSpeed;
        this.activeAnchor = null;
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.04);

        if (!this.manual)
        {
            //  Auto-demo: smooth pumping pendulum swing, releasing and latching across anchors
            this.demoTimer += delta;

            if (this.activeAnchor)
            {
                //  Gently pump energy so the swing stays energetic
                this.angVel += Math.sign(this.angVel || 1) * 0.35 * dt;

                if (this.demoTimer > 2200 && this.angle > 0.72 && this.activeAnchor === this.anchors[1])
                {
                    this.releaseRope();
                    this.demoTimer = 0;
                }
                else if (this.demoTimer > 1900 && this.angle < -0.72 && this.activeAnchor === this.anchors[2])
                {
                    this.releaseRope();
                    this.demoTimer = 0;
                }
            }
            else if (this.demoTimer > 380)
            {
                const next = this.vx >= 0 ? this.anchors[2] : this.anchors[1];
                this.attachNearest(next.x, next.y);
                this.demoTimer = 0;
            }
        }
        else
        {
            if (Phaser.Input.Keyboard.JustDown(this.spaceKey))
            {
                this.attachNearest(this.player.x + Math.sign(this.vx || 1) * 40, 140);
            }
            else if (Phaser.Input.Keyboard.JustUp(this.spaceKey))
            {
                this.releaseRope();
            }

            if (this.activeAnchor)
            {
                if (this.cursors.left.isDown) this.angVel -= 3.2 * dt;
                if (this.cursors.right.isDown) this.angVel += 3.2 * dt;
                if (this.cursors.up.isDown) this.ropeLen = Math.max(95, this.ropeLen - 160 * dt);
                if (this.cursors.down.isDown) this.ropeLen = Math.min(280, this.ropeLen + 160 * dt);
            }
        }

        if (this.activeAnchor)
        {
            //  Pendulum gravity equation: angularAccel = -(g / L) * sin(angle)
            const angAcc = -(680 / this.ropeLen) * Math.sin(this.angle);
            this.angVel = (this.angVel + angAcc * dt) * 0.997;
            this.angle += this.angVel * dt;
            this.syncPendulumPosition();
            if (this.angVel < -0.15)
            {
                this.player.anims.play('dude-left', true);
            }
            else if (this.angVel > 0.15)
            {
                this.player.anims.play('dude-right', true);
            }
            else
            {
                this.player.anims.play('dude-turn');
            }
            this.stateText.setText('SWINGING  |  MOMENTUM CONSERVED').setColor('#66e0ff');
        }
        else
        {
            //  Free ballistic flight after release
            this.vy += 680 * dt;
            this.player.x += this.vx * dt;
            this.player.y += this.vy * dt;
            this.player.angle += this.vx * dt * 0.4;
            if (this.vx < -15)
            {
                this.player.anims.play('dude-left', true);
            }
            else if (this.vx > 15)
            {
                this.player.anims.play('dude-right', true);
            }
            else
            {
                this.player.anims.play('dude-turn');
            }
            this.stateText.setText('AIRBORNE LAUNCH!  |  CLICK / SPACE TO RE-GRAPPLE').setColor('#ffd166');

            //  Keep inside arena
            if (this.player.x < 40 || this.player.x > 760 || this.player.y > 540)
            {
                this.player.setPosition(260, 295);
                this.activeAnchor = this.anchors[1];
                this.ropeLen = 215;
                this.angle = -0.82;
                this.angVel = 1.65;
                this.trail = [];
            }
        }

        //  Record arc trail
        const last = this.trail[this.trail.length - 1];
        if (!last || Phaser.Math.Distance.Between(last.x, last.y, this.player.x, this.player.y) > 10)
        {
            this.trail.push({ x: this.player.x, y: this.player.y });
            if (this.trail.length > 34)
            {
                this.trail.shift();
            }
        }

        //  Render swing trail + taut grapple cable
        this.gfx.clear();
        for (let i = 1; i < this.trail.length; i++)
        {
            const alpha = (i / this.trail.length) * 0.75;
            this.gfx.lineStyle(3, 0x4cc9f0, alpha);
            this.gfx.lineBetween(this.trail[i - 1].x, this.trail[i - 1].y, this.trail[i].x, this.trail[i].y);
        }

        if (this.activeAnchor)
        {
            this.gfx.lineStyle(4, 0x90e0ef, 1);
            this.gfx.lineBetween(this.activeAnchor.x, this.activeAnchor.y, this.player.x, this.player.y - 10);
            this.gfx.fillStyle(0xffd166, 1);
            this.gfx.fillCircle(this.activeAnchor.x, this.activeAnchor.y, 6);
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
