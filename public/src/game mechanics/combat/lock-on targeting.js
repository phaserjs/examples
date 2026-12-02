class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/deep-space.jpg');
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
        this.load.image('enemy', 'assets/sprites/ufo.png');
        this.load.image('shot', 'assets/sprites/orb-blue.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.bg = this.add.tileSprite(400, 300, 800, 600, 'bg');

        this.add.text(400, 28, 'Lock-On Targeting', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.reticleGfx = this.add.graphics();

        //  Three weaving drone targets (click any target or press TAB to switch lock!)
        const defs = [
            { name: 'ALPHA', baseX: 250, baseY: 165, ampX: 65, ampY: 22, speed: 1.5, phase: 0 },
            { name: 'BRAVO', baseX: 550, baseY: 235, ampX: 70, ampY: 28, speed: 1.8, phase: 1.4 },
            { name: 'GAMMA', baseX: 400, baseY: 345, ampX: 85, ampY: 20, speed: 1.3, phase: 2.8 }
        ];

        this.targets = defs.map((d, idx) =>
        {
            const sprite = this.add.image(d.baseX, d.baseY, 'enemy').setScale(2.1).setInteractive({ useHandCursor: true });
            const label = this.add.text(d.baseX, d.baseY + 34, d.name, {
                font: 'bold 13px Arial',
                fill: '#94a3b8',
                stroke: '#000000',
                strokeThickness: 3
            }).setOrigin(0.5);

            sprite.on('pointerdown', () =>
            {
                this.lockedIndex = idx;
                this.updateTargetStyles();
            });

            return { ...d, sprite, label };
        });

        this.lockedIndex = 1;
        this.updateTargetStyles();

        //  Player ship automatically rotates to track locked target while strafing
        this.player = this.add.image(200, 445, 'ship').setScale(1.6);
        this.shots = [];
        this.autoDemo = true;

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow', 'white' ],
            lifespan: 340,
            speed: { min: 60, max: 180 },
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.lockInfo = this.add.text(400, 68, 'LOCKED TARGET: BRAVO  (Auto-aiming while strafing)', {
            font: 'bold 15px Arial',
            fill: '#facc15',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.keyboard.on('keydown-TAB', (e) =>
        {
            e.preventDefault();
            this.lockedIndex = (this.lockedIndex + 1) % this.targets.length;
            this.updateTargetStyles();
        });
        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.fireShot();
        });

        this.add.text(400, 566, 'Arrows: Strafe around locked enemy  |  Click Enemy or TAB: Switch Lock-On  |  SPACE: Fire', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        //  Immediate volley so shots travel along the sightline right at capture time
        this.fireShot();
        this.time.addEvent({
            delay: 360,
            loop: true,
            callback: () =>
            {
                if (this.autoDemo)
                {
                    this.fireShot();
                }
            }
        });
        this.time.addEvent({
            delay: 2600,
            loop: true,
            callback: () =>
            {
                if (this.autoDemo)
                {
                    this.lockedIndex = (this.lockedIndex + 1) % this.targets.length;
                    this.updateTargetStyles();
                }
            }
        });
    }

    updateTargetStyles ()
    {
        this.targets.forEach((t, i) =>
        {
            const locked = i === this.lockedIndex;
            t.label.setColor(locked ? '#facc15' : '#94a3b8');
            t.sprite.setTint(locked ? 0xffffff : 0x94a3b8);
        });
        if (this.lockInfo)
        {
            this.lockInfo.setText(`LOCKED TARGET: ${this.targets[this.lockedIndex].name}  (Auto-aiming while strafing)`);
        }
    }

    fireShot ()
    {
        const locked = this.targets[this.lockedIndex].sprite;
        const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, locked.x, locked.y);
        const s = this.add.image(this.player.x + Math.cos(angle) * 26, this.player.y + Math.sin(angle) * 26, 'shot').setScale(0.95);
        this.shots.push({ sprite: s, target: locked, vx: Math.cos(angle) * 560, vy: Math.sin(angle) * 560 });
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const tSec = time / 1000;
        this.bg.tilePositionX += 0.35;

        //  Animate enemy targets
        this.targets.forEach((t) =>
        {
            t.sprite.x = t.baseX + Math.sin(tSec * t.speed + t.phase) * t.ampX;
            t.sprite.y = t.baseY + Math.cos(tSec * t.speed * 0.8 + t.phase) * t.ampY;
            t.label.setPosition(t.sprite.x, t.sprite.y + 34);
        });

        //  Strafe player (manual or smooth auto-demo arc)
        const manual = this.cursors.left.isDown || this.cursors.right.isDown || this.cursors.up.isDown || this.cursors.down.isDown;
        if (manual)
        {
            this.autoDemo = false;
            if (this.cursors.left.isDown) this.player.x -= 240 * dt;
            if (this.cursors.right.isDown) this.player.x += 240 * dt;
            if (this.cursors.up.isDown) this.player.y -= 240 * dt;
            if (this.cursors.down.isDown) this.player.y += 240 * dt;
            this.player.x = Phaser.Math.Clamp(this.player.x, 70, 730);
            this.player.y = Phaser.Math.Clamp(this.player.y, 120, 515);
        }
        else if (this.autoDemo)
        {
            this.player.x = 240 + Math.sin(tSec * 1.1) * 110;
            this.player.y = 445 + Math.cos(tSec * 1.4) * 35;
        }

        //  Continuously rotate ship toward locked target
        const locked = this.targets[this.lockedIndex].sprite;
        const aimAngle = Phaser.Math.Angle.Between(this.player.x, this.player.y, locked.x, locked.y);
        this.player.rotation = aimAngle;

        //  Update shots
        for (let i = this.shots.length - 1; i >= 0; i--)
        {
            const s = this.shots[i];
            s.sprite.x += s.vx * dt;
            s.sprite.y += s.vy * dt;

            if (Phaser.Math.Distance.Between(s.sprite.x, s.sprite.y, s.target.x, s.target.y) < 28)
            {
                this.sparks.explode(10, s.sprite.x, s.sprite.y);
                s.target.setTint(0xfacc15).setTintMode(Phaser.TintModes.FILL);
                this.time.delayedCall(80, () => s.target.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
                s.sprite.destroy();
                this.shots.splice(i, 1);
            }
            else if (s.sprite.x < -20 || s.sprite.x > 820 || s.sprite.y < -20 || s.sprite.y > 620)
            {
                s.sprite.destroy();
                this.shots.splice(i, 1);
            }
        }

        //  Draw pulsing lock-on reticle & sightline
        this.reticleGfx.clear();

        //  Dashed sightline from player to locked enemy
        this.reticleGfx.lineStyle(2, 0xfacc15, 0.45);
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, locked.x, locked.y);
        const steps = Math.floor(dist / 18);
        for (let i = 2; i < steps - 2; i += 2)
        {
            const f1 = i / steps;
            const f2 = (i + 1) / steps;
            this.reticleGfx.lineBetween(
                Phaser.Math.Linear(this.player.x, locked.x, f1),
                Phaser.Math.Linear(this.player.y, locked.y, f1),
                Phaser.Math.Linear(this.player.x, locked.x, f2),
                Phaser.Math.Linear(this.player.y, locked.y, f2)
            );
        }

        //  Pulsing ring & crosshair ticks
        const r = 34 + Math.sin(tSec * 7) * 5;
        this.reticleGfx.lineStyle(3, 0xfacc15, 0.95);
        this.reticleGfx.strokeCircle(locked.x, locked.y, r);
        for (let k = 0; k < 4; k++)
        {
            const a = tSec * 1.6 + k * (Math.PI / 2);
            this.reticleGfx.lineBetween(
                locked.x + Math.cos(a) * (r - 8),
                locked.y + Math.sin(a) * (r - 8),
                locked.x + Math.cos(a) * (r + 10),
                locked.y + Math.sin(a) * (r + 10)
            );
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
