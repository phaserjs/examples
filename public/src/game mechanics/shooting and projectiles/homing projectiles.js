class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.image('ship', 'assets/sprites/x2kship.png');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.image('baddie', 'assets/sprites/shmup-baddie.png');
        this.load.image('missile', 'assets/sprites/shinyball.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.trailGfx = this.add.graphics();
        this.ship = this.add.sprite(120, 300, 'ship').setScale(1.05).setDepth(5);
        this.missiles = this.physics.add.group();
        this.targets = this.physics.add.group();

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            speed: { min: 70, max: 210 },
            scale: { start: 0.45, end: 0 },
            lifespan: 380,
            blendMode: 'ADD',
            emitting: false
        });

        this.manualControl = false;
        this.lastSalvo = 0;
        this.salvoFlip = false;

        //  Weaving enemy targets on the right side
        const specs = [
            { x: 645, y: 155, key: 'ufo', scale: 2.0, phase: 0 },
            { x: 585, y: 310, key: 'baddie', scale: 1.45, phase: 2.1 },
            { x: 675, y: 445, key: 'ufo', scale: 2.0, phase: 4.2 }
        ];
        specs.forEach((s) =>
        {
            const t = this.targets.create(s.x, s.y, s.key).setScale(s.scale);
            t.setData('baseX', s.x);
            t.setData('baseY', s.y);
            t.setData('phase', s.phase);
        });

        //  Launch an initial salvo and pre-step its curve so sweeping golden arcs shine from frame 1
        this.launchSalvo([ -1.25, -0.6, 0.6, 1.25 ]);
        this.preStepMissiles(26, 0.032);

        this.physics.add.overlap(this.missiles, this.targets, (missile, target) =>
        {
            this.sparks.explode(14, target.x, target.y);
            missile.destroy();
            target.setTint(0xfacc15).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(100, () => target.clearTint());
        });

        //  HUD
        this.add.text(400, 26, 'Homing Projectiles', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(24, 24, 'AUTO LOCK-ON', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
            color: '#4ade80', backgroundColor: '#0f172a', padding: { x: 8, y: 4 }
        });

        this.add.text(400, 568, 'Click anywhere or Press Space to launch a homing salvo — missiles curve to seek targets', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5);

        this.input.keyboard.on('keydown-SPACE', () => this.launchSalvo());
        this.input.on('pointerdown', (pointer) =>
        {
            this.manualControl = true;
            //  Move nearest target toward clicked spot so player can watch missiles re-steer live
            const list = this.targets.getChildren();
            if (list.length > 0)
            {
                list[0].setData('baseX', Phaser.Math.Clamp(pointer.x, 300, 740));
                list[0].setData('baseY', Phaser.Math.Clamp(pointer.y, 100, 490));
            }
            this.launchSalvo();
        });
    }

    launchSalvo (angles)
    {
        const targetList = this.targets.getChildren();
        const launchAngles = angles || [ -1.25, -0.65, 0.65, 1.25 ];

        launchAngles.forEach((ang, idx) =>
        {
            const m = this.missiles.create(this.ship.x + 28, this.ship.y, 'missile');
            m.setScale(0.42).setTint(0xfacc15);
            m.rotation = ang;
            m.setData('target', targetList[(idx + (this.salvoFlip ? 1 : 0)) % targetList.length]);
            m.setData('speed', 275);
            m.setData('turnRate', 2.7);
            m.setData('trail', [ { x: m.x, y: m.y } ]);
            this.physics.velocityFromRotation(ang, 275, m.body.velocity);
        });
    }

    preStepMissiles (steps, dt)
    {
        for (let s = 0; s < steps; s++)
        {
            this.missiles.children.forEach((m) =>
            {
                const target = m.getData('target');
                if (target && target.active)
                {
                    const desired = Phaser.Math.Angle.Between(m.x, m.y, target.x, target.y);
                    m.rotation = Phaser.Math.Angle.RotateTo(m.rotation, desired, m.getData('turnRate') * dt);
                }
                const speed = m.getData('speed');
                m.x += Math.cos(m.rotation) * speed * dt;
                m.y += Math.sin(m.rotation) * speed * dt;
                const trail = m.getData('trail');
                trail.push({ x: m.x, y: m.y });
                if (trail.length > 26) trail.shift();
            });
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        //  Targets weave smoothly in figure patterns
        this.targets.children.forEach((t) =>
        {
            const p = t.getData('phase');
            t.x = t.getData('baseX') + Math.cos(time * 0.0018 + p) * 45;
            t.y = t.getData('baseY') + Math.sin(time * 0.0024 + p) * 58;
        });

        //  Auto-fire staggered homing pairs so sweeping curved arcs are ALWAYS mid-flight
        if (time - this.lastSalvo > 420)
        {
            this.lastSalvo = time;
            this.salvoFlip = !this.salvoFlip;
            this.launchSalvo(this.salvoFlip ? [ -1.25, 0.65 ] : [ -0.65, 1.25 ]);
        }

        this.trailGfx.clear();

        //  Draw lock-on targeting brackets around each enemy
        this.targets.children.forEach((t) =>
        {
            this.trailGfx.lineStyle(2, 0x4ade80, 0.75);
            this.trailGfx.strokeRect(t.x - 28, t.y - 24, 56, 48);
        });

        //  Rotate each missile smoothly toward its locked target using Angle.RotateTo
        this.missiles.children.forEach((m) =>
        {
            const target = m.getData('target');
            if (target && target.active)
            {
                const desired = Phaser.Math.Angle.Between(m.x, m.y, target.x, target.y);
                m.rotation = Phaser.Math.Angle.RotateTo(m.rotation, desired, m.getData('turnRate') * dt);
            }

            this.physics.velocityFromRotation(m.rotation, m.getData('speed'), m.body.velocity);

            const trail = m.getData('trail');
            trail.push({ x: m.x, y: m.y });
            if (trail.length > 26) trail.shift();

            for (let i = 1; i < trail.length; i++)
            {
                const pct = i / trail.length;
                this.trailGfx.lineStyle(4.5 * pct + 1, 0xfacc15, pct * 0.9);
                this.trailGfx.lineBetween(trail[i - 1].x, trail[i - 1].y, trail[i].x, trail[i].y);
            }

            if (m.x < -50 || m.x > 860 || m.y < -50 || m.y > 650) m.destroy();
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#130e2c',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
