class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/deep-space.jpg');
        this.load.image('ship', 'assets/sprites/thrust_ship.png');
        this.load.image('bullet', 'assets/sprites/bullet.png');
        this.load.image('mine', 'assets/sprites/mine.png');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.tileSprite(400, 300, 800, 600, 'bg');

        //  Radar rings centered on the rotating ship
        const radar = this.add.graphics();
        radar.lineStyle(1, 0x38bdf8, 0.2);
        radar.strokeCircle(400, 310, 110);
        radar.strokeCircle(400, 310, 210);

        this.aimGfx = this.add.graphics();
        this.ship = this.add.sprite(400, 310, 'ship').setScale(2.1);

        this.bullets = this.physics.add.group();
        this.targets = this.physics.add.group();
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow' ],
            speed: { min: 60, max: 190 },
            scale: { start: 0.4, end: 0 },
            lifespan: 380,
            blendMode: 'ADD',
            emitting: false
        });

        this.hits = 0;
        this.lastFired = 0;
        this.manualAim = false;
        this.reticle = { x: 580, y: 205 };

        //  Spawn orbiting targets around the 360-degree arena
        for (let i = 0; i < 6; i++)
        {
            this.spawnTarget(i * (Math.PI * 2 / 6));
        }

        //  Pre-fire a shot along the initial aim angle
        this.fireAt(-0.52);

        this.physics.add.overlap(this.bullets, this.targets, (bullet, target) =>
        {
            this.sparks.explode(14, target.x, target.y);
            bullet.destroy();
            const nextAngle = Phaser.Math.FloatBetween(0, Math.PI * 2);
            target.destroy();
            this.hits++;
            this.hitsText.setText(`HITS: ${this.hits}`);
            this.time.delayedCall(600, () => this.spawnTarget(nextAngle));
        });

        //  HUD
        this.add.text(400, 26, 'Free Aim', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.angleText = this.add.text(24, 24, 'ANGLE: 330°', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 8, y: 4 }
        });

        this.hitsText = this.add.text(776, 24, 'HITS: 0', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#facc15', stroke: '#000000', strokeThickness: 3
        }).setOrigin(1, 0);

        this.add.text(400, 568, 'Move Mouse to aim 360°, Click or Space to shoot along the aim vector', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5);

        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

        this.input.on('pointermove', (pointer) =>
        {
            this.manualAim = true;
            this.reticle.x = pointer.x;
            this.reticle.y = pointer.y;
        });

        this.input.on('pointerdown', () =>
        {
            this.manualAim = true;
            this.fireAt(this.ship.rotation);
        });
    }

    spawnTarget (orbitAngle)
    {
        const dist = Phaser.Math.Between(165, 225);
        const key = Math.random() > 0.45 ? 'mine' : 'ufo';
        const target = this.targets.create(
            400 + Math.cos(orbitAngle) * dist,
            310 + Math.sin(orbitAngle) * dist,
            key
        );
        target.setScale(key === 'ufo' ? 1.8 : 1.35);
        target.setData('orbitAngle', orbitAngle);
        target.setData('orbitDist', dist);
        target.setData('orbitSpeed', Phaser.Math.FloatBetween(0.35, 0.7) * (Math.random() > 0.5 ? 1 : -1));
    }

    fireAt (angle)
    {
        const sx = this.ship.x + Math.cos(angle) * 28;
        const sy = this.ship.y + Math.sin(angle) * 28;
        const bullet = this.bullets.create(sx, sy, 'bullet');
        bullet.setScale(1.8);
        bullet.rotation = angle + Math.PI / 2;
        this.physics.velocityFromRotation(angle, 520, bullet.body.velocity);
    }

    update (time, delta)
    {
        //  Orbit targets smoothly around the ship
        this.targets.children.forEach((t) =>
        {
            const a = t.getData('orbitAngle') + t.getData('orbitSpeed') * (delta / 1000);
            const d = t.getData('orbitDist');
            t.setData('orbitAngle', a);
            t.setPosition(400 + Math.cos(a) * d, 310 + Math.sin(a) * d);
        });

        if (!this.manualAim)
        {
            //  Auto-demo sweeps the reticle smoothly in a full 360-degree ellipse
            const a = -0.6 + time * 0.0014;
            this.reticle.x = 400 + Math.cos(a) * 215;
            this.reticle.y = 310 + Math.sin(a) * 165;

            if (time - this.lastFired > 240)
            {
                this.lastFired = time;
                this.fireAt(Phaser.Math.Angle.Between(400, 310, this.reticle.x, this.reticle.y));
            }
        }
        else if ((this.spaceKey.isDown || this.input.activePointer.isDown) && time - this.lastFired > 170)
        {
            this.lastFired = time;
            this.fireAt(this.ship.rotation);
        }

        const angle = Phaser.Math.Angle.Between(this.ship.x, this.ship.y, this.reticle.x, this.reticle.y);
        this.ship.rotation = angle;

        const deg = Math.round(Phaser.Math.RadToDeg(Phaser.Math.Angle.Normalize(angle)));
        this.angleText.setText(`ANGLE: ${String(deg).padStart(3, '0')}°`);

        //  Draw aim line and targeting reticle
        this.aimGfx.clear();
        this.aimGfx.lineStyle(2, 0x38bdf8, 0.32);
        this.aimGfx.lineBetween(
            this.ship.x + Math.cos(angle) * 28,
            this.ship.y + Math.sin(angle) * 28,
            this.reticle.x,
            this.reticle.y
        );

        this.aimGfx.lineStyle(2, 0xfb7185, 0.95);
        this.aimGfx.strokeCircle(this.reticle.x, this.reticle.y, 16);
        this.aimGfx.lineBetween(this.reticle.x - 24, this.reticle.y, this.reticle.x - 8, this.reticle.y);
        this.aimGfx.lineBetween(this.reticle.x + 8, this.reticle.y, this.reticle.x + 24, this.reticle.y);
        this.aimGfx.lineBetween(this.reticle.x, this.reticle.y - 24, this.reticle.x, this.reticle.y - 8);
        this.aimGfx.lineBetween(this.reticle.x, this.reticle.y + 8, this.reticle.x, this.reticle.y + 24);

        this.bullets.children.forEach((b) =>
        {
            if (b.x < -30 || b.x > 830 || b.y < -30 || b.y > 630) b.destroy();
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#090d1a',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
