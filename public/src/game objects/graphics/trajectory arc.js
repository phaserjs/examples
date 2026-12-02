class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sunset.png');
        this.load.image('orb', 'assets/sprites/orb-red.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Ground plane
        this.add.rectangle(400, 545, 800, 110, 0x261722);
        this.add.rectangle(400, 492, 800, 6, 0x553348);

        this.add.text(400, 32, 'Graphics Parabolic Trajectory Prediction Arc', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.origin = new Phaser.Math.Vector2(110, 470);
        this.aimPoint = new Phaser.Math.Vector2(420, 210);
        this.gravity = 520;
        this.projectiles = [];

        //  Cannon base
        this.add.circle(this.origin.x, this.origin.y, 20, 0x334455).setStrokeStyle(3, 0xaabbcc);

        this.arcGfx = this.add.graphics();

        this.input.on('pointermove', (pointer) =>
        {
            this.aimPoint.set(
                Phaser.Math.Clamp(pointer.x, 140, 760),
                Phaser.Math.Clamp(pointer.y, 80, 460)
            );
        });

        this.input.on('pointerdown', () => this.launch());

        //  Launch one projectile immediately so motion is visible right away
        this.launch();

        this.add.text(400, 560, 'Move pointer to aim angle & power — click to fire a projectile along the dotted arc', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffd8b0'
        }).setOrigin(0.5);
    }

    getLaunchVelocity ()
    {
        const vx = (this.aimPoint.x - this.origin.x) * 1.9;
        const vy = (this.aimPoint.y - this.origin.y) * 2.1;
        return { vx, vy };
    }

    launch ()
    {
        const { vx, vy } = this.getLaunchVelocity();
        const orb = this.add.sprite(this.origin.x, this.origin.y, 'orb').setScale(1.2);
        this.projectiles.push({ sprite: orb, vx, vy });
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const { vx, vy } = this.getLaunchVelocity();

        //  Draw predicted parabolic trajectory dots using standard kinematics:
        //  x(t) = x0 + vx * t,  y(t) = y0 + vy * t + 0.5 * g * t^2
        this.arcGfx.clear();

        //  Aim vector line
        this.arcGfx.lineStyle(3, 0xffcc55, 0.7);
        this.arcGfx.lineBetween(this.origin.x, this.origin.y, this.origin.x + vx * 0.25, this.origin.y + vy * 0.25);

        const steps = 28;
        for (let i = 1; i <= steps; i++)
        {
            const t = i * 0.085;
            const px = this.origin.x + vx * t;
            const py = this.origin.y + vy * t + 0.5 * this.gravity * t * t;

            if (py > 490)
            {
                //  Draw landing target X on the ground
                this.arcGfx.lineStyle(3, 0xff5555, 0.9);
                this.arcGfx.strokeCircle(px, 490, 12);
                break;
            }

            const alpha = Phaser.Math.Clamp(1 - i / (steps + 4), 0.15, 1);
            this.arcGfx.fillStyle(0xffee88, alpha);
            this.arcGfx.fillCircle(px, py, Math.max(2.5, 6 - i * 0.14));
        }

        //  Advance fired projectiles using the exact same kinematics
        for (let i = this.projectiles.length - 1; i >= 0; i--)
        {
            const p = this.projectiles[i];
            p.vy += this.gravity * dt;
            p.sprite.x += p.vx * dt;
            p.sprite.y += p.vy * dt;

            if (p.sprite.y >= 482 || p.sprite.x > 840)
            {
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
    backgroundColor: '#241220',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
