class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('ship', 'assets/sprites/x2kship.png');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.image('rocket', 'assets/sprites/orb-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x2d374e);

        //  Split-screen comparison frames: Top = Hitscan, Bottom = Projectile
        const frame = this.add.graphics();
        frame.fillStyle(0x0b1222, 0.65);
        frame.fillRoundedRect(32, 68, 736, 212, 10);
        frame.fillRoundedRect(32, 306, 736, 212, 10);
        frame.lineStyle(2, 0x38bdf8, 0.75);
        frame.strokeRoundedRect(32, 68, 736, 212, 10);
        frame.lineStyle(2, 0xfacc15, 0.75);
        frame.strokeRoundedRect(32, 306, 736, 212, 10);

        this.fxGfx = this.add.graphics().setDepth(6);

        //  Top lane (Hitscan) & Bottom lane (Projectile) ships + mirrored moving targets
        this.topShip = this.add.sprite(116, 174, 'ship').setScale(0.92);
        this.botShip = this.add.sprite(116, 412, 'ship').setScale(0.92);

        this.topTarget = this.physics.add.sprite(665, 174, 'ufo').setScale(2.0);
        this.botTarget = this.physics.add.sprite(665, 412, 'ufo').setScale(2.0);

        this.projectiles = this.physics.add.group();

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow', 'white' ],
            speed: { min: 60, max: 200 },
            scale: { start: 0.45, end: 0 },
            lifespan: 380,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(8);

        this.hitscanHits = 0;
        this.projHits = 0;
        this.ray = { alpha: 0, x1: 158, y1: 174, x2: 750, y2: 174, hit: false };
        this.lastFire = 0;

        this.physics.add.overlap(this.projectiles, this.botTarget, (proj, target) =>
        {
            this.sparks.explode(14, target.x, target.y);
            proj.destroy();
            this.projHits++;
            this.botStatText.setText(`HITS: ${this.projHits}  (Needs leading!)`);
            target.setTint(0xfacc15).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(120, () => target.clearTint());
        });

        //  Labels & Header
        this.add.text(400, 26, 'Hitscan vs Projectile', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(50, 82, 'HITSCAN — Instant Raycast (0ms travel time)', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold', color: '#38bdf8'
        });
        this.topStatText = this.add.text(750, 82, 'HITS: 0  (Instant)', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold', color: '#38bdf8'
        }).setOrigin(1, 0);

        this.add.text(50, 320, 'PROJECTILE — Physical Travel Speed (320 px/s)', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold', color: '#facc15'
        });
        this.botStatText = this.add.text(750, 320, 'HITS: 0  (Needs leading!)', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold', color: '#facc15'
        }).setOrigin(1, 0);

        this.add.text(400, 568, 'Press Space or Click to fire BOTH simultaneously — Up / Down aims both turrets', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.keyboard.on('keydown-SPACE', () => this.fireBoth());
        this.input.on('pointerdown', () => this.fireBoth());

        //  Fire an initial synced shot right on center crossing so Hitscan lands 0ms while Projectile flies
        this.fireBoth();
    }

    fireBoth ()
    {
        //  1. TOP LANE: HITSCAN (instant geometric line-rectangle intersection on this exact frame!)
        const x1 = this.topShip.x + 40;
        const y1 = this.topShip.y;
        const beamLine = new Phaser.Geom.Line(x1, y1, 756, y1);
        const bounds = this.topTarget.getBounds();
        const hit = Phaser.Geom.Intersects.LineToRectangle(beamLine, bounds);

        this.ray = {
            alpha: 1,
            x1: x1,
            y1: y1,
            x2: hit ? this.topTarget.x : 756,
            y2: y1,
            hit: hit
        };

        if (hit)
        {
            this.hitscanHits++;
            this.topStatText.setText(`HITS: ${this.hitscanHits}  (Instant 0ms!)`);
            this.sparks.explode(14, this.topTarget.x, this.topTarget.y);
            this.topTarget.setTint(0x38bdf8).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(140, () => this.topTarget.clearTint());
        }

        //  2. BOTTOM LANE: PROJECTILE (travels physically at 320 px/s across the lane)
        const p = this.projectiles.create(this.botShip.x + 40, this.botShip.y, 'rocket');
        p.setScale(1.05).setTint(0xfacc15);
        p.setVelocity(320, 0);
        p.setData('startX', p.x);
    }

    update (time, delta)
    {
        //  Both targets bob identically so the timing difference is unmistakable
        const bob = Math.sin(time * 0.0026) * 58;
        this.topTarget.y = 174 + bob;
        this.botTarget.y = 412 + bob;

        //  Optional manual aim offset for both ships
        if (this.cursors.up.isDown)
        {
            this.topShip.y = Phaser.Math.Clamp(this.topShip.y - 3, 118, 232);
            this.botShip.y = this.topShip.y + 238;
        }
        else if (this.cursors.down.isDown)
        {
            this.topShip.y = Phaser.Math.Clamp(this.topShip.y + 3, 118, 232);
            this.botShip.y = this.topShip.y + 238;
        }

        //  Auto-fire right when the moving target crosses the aim line — Hitscan hits, Projectile lags!
        if (Math.abs(this.topTarget.y - this.topShip.y) < 12 && time - this.lastFire > 1050)
        {
            this.lastFire = time;
            this.fireBoth();
        }

        this.fxGfx.clear();

        //  Draw fading hitscan railgun beam
        if (this.ray.alpha > 0)
        {
            this.fxGfx.lineStyle(14, 0x38bdf8, this.ray.alpha * 0.35);
            this.fxGfx.lineBetween(this.ray.x1, this.ray.y1, this.ray.x2, this.ray.y2);
            this.fxGfx.lineStyle(4, 0xffffff, this.ray.alpha);
            this.fxGfx.lineBetween(this.ray.x1, this.ray.y1, this.ray.x2, this.ray.y2);
            if (this.ray.hit)
            {
                this.fxGfx.lineStyle(3, 0x38bdf8, this.ray.alpha);
                this.fxGfx.strokeCircle(this.ray.x2, this.ray.y2, 26 * (1.2 - this.ray.alpha * 0.5));
            }
            this.ray.alpha = Math.max(0, this.ray.alpha - delta * 0.00095);
        }

        //  Draw dotted travel trail behind flying projectiles
        this.projectiles.children.forEach((p) =>
        {
            this.fxGfx.lineStyle(2, 0xfacc15, 0.45);
            for (let x = p.getData('startX'); x < p.x - 10; x += 18)
            {
                this.fxGfx.lineBetween(x, p.y, x + 8, p.y);
            }
            if (p.x > 760) p.destroy();
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#121826',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
