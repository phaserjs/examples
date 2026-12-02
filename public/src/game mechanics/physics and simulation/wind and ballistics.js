class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sunset.png');
        this.load.image('platform', 'assets/sprites/platform.png');
        this.load.image('crate', 'assets/sprites/crate32.png');
        this.load.image('target', 'assets/sprites/ufo.png');
        this.load.image('shell', 'assets/sprites/shinyball.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Ground terrain strip
        this.ground = this.physics.add.staticImage(400, 524, 'platform')
            .setDisplaySize(820, 44)
            .setTint(0x3f2e26)
            .refreshBody();

        //  Cannon base on left & target outpost on right
        this.cannonPos = { x: 118, y: 486 };
        this.add.image(118, 492, 'crate').setDisplaySize(44, 24).setTint(0x64748b);
        this.add.image(668, 486, 'crate').setDisplaySize(42, 34).setTint(0x991b1b);

        this.add.circle(668, 456, 26, 0xef4444, 0.2).setStrokeStyle(2, 0xf87171, 0.8);
        this.target = this.physics.add.staticImage(668, 456, 'target').setScale(1.6).refreshBody();

        //  Wind & trajectory graphics layers
        this.windGfx = this.add.graphics();
        this.arcGfx = this.add.graphics();
        this.barrelGfx = this.add.graphics();

        this.explosions = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'white' ],
            speed: { min: 70, max: 240 },
            scale: { start: 0.42, end: 0 },
            lifespan: 480,
            blendMode: 'ADD',
            emitting: false
        });

        //  Ballistics parameters
        this.gravityY = 460;
        this.wind = -250;
        this.aimAngle = Phaser.Math.DegToRad(-54);
        this.launchSpeed = 665;
        this.hits = 0;
        this.manual = false;
        this.autoTimer = 0;

        //  Animated drifting wind streaks across the sky
        this.windStreaks = [];
        for (let i = 0; i < 20; i++)
        {
            this.windStreaks.push({
                x: Phaser.Math.Between(0, 800),
                y: Phaser.Math.Between(118, 445),
                len: Phaser.Math.Between(24, 52),
                speedMul: Phaser.Math.FloatBetween(0.75, 1.35)
            });
        }

        //  Active shell projectile
        this.shell = this.physics.add.image(-50, -50, 'shell').setScale(0.75).setTint(0xfde047);
        this.shell.setCircle(14).setVisible(false);
        this.shell.body.enable = false;
        this.shellTrail = [];

        this.physics.add.collider(this.shell, this.ground, () => this.detonateShell(false));
        this.physics.add.overlap(this.shell, this.target, () => this.detonateShell(true));

        //  Header & Wind Gauge HUD
        this.add.text(400, 28, 'Wind & Ballistics', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#1e0b16',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.add.rectangle(400, 76, 360, 36, 0x1e1024, 0.82).setStrokeStyle(2, 0x38bdf8, 0.85);
        this.windText = this.add.text(400, 76, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#7dd3fc'
        }).setOrigin(0.5);

        this.callout = this.add.text(400, 120, 'Grey = No-Wind Arc   •   Gold = Actual Wind + Gravity Path', {
            fontFamily: 'Arial',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#fef08a',
            stroke: '#1e0b16',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Wind preset buttons
        this.makeButton(128, 76, 'Wind ←', 0x0284c7, () => this.setWind(-260));
        this.makeButton(672, 76, 'Wind →', 0x0284c7, () => this.setWind(240));
        this.makeButton(724, 122, 'Calm', 0x475569, () => this.setWind(0));

        this.add.text(400, 568, 'Move Mouse to aim cannon & Click (or SPACE) to fire  •  Use Wind buttons or LEFT / RIGHT to shift wind', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#1e0b16',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.input.on('pointermove', (pointer) =>
        {
            if (pointer.y > 105 && pointer.y < 500)
            {
                const dx = Math.max(25, pointer.x - this.cannonPos.x);
                const dy = Math.min(-15, pointer.y - this.cannonPos.y);
                this.aimAngle = Math.atan2(dy, dx);
                this.launchSpeed = Phaser.Math.Clamp(Math.hypot(dx, dy) * 1.65, 360, 780);
            }
        });

        this.input.on('pointerdown', (pointer) =>
        {
            if (pointer.y < 145 && (pointer.x < 190 || pointer.x > 610))
            {
                return;
            }
            this.manual = true;
            this.fireShell();
        });

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.manual = true;
            this.fireShell();
        });

        this.input.keyboard.on('keydown-LEFT', () =>
        {
            this.manual = true;
            this.setWind(Phaser.Math.Clamp(this.wind - 80, -340, 340));
        });

        this.input.keyboard.on('keydown-RIGHT', () =>
        {
            this.manual = true;
            this.setWind(Phaser.Math.Clamp(this.wind + 80, -340, 340));
        });

        this.setWind(-250);

        //  Launch opening shot pre-seeded mid-flight so curved wind trail is always prominent
        this.fireShell(0.55);
    }

    makeButton (x, y, label, fill, onClick)
    {
        const bg = this.add.rectangle(x, y, 88, 30, fill, 0.92)
            .setStrokeStyle(2, 0xffffff, 0.7)
            .setInteractive({ useHandCursor: true });

        this.add.text(x, y, label, {
            fontFamily: 'Arial',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        bg.on('pointerdown', (p, lx, ly, event) =>
        {
            event.stopPropagation();
            this.manual = true;
            onClick();
        });
    }

    setWind (value)
    {
        this.wind = value;
        const dir = value < -10 ? '← HEADWIND' : (value > 10 ? 'TAILWIND →' : 'CALM');
        this.windText.setText(`WIND: ${dir}  (${value > 0 ? '+' : ''}${value} px/s²)`);
        if (this.shell.visible)
        {
            this.shell.setAccelerationX(this.wind);
        }
    }

    fireShell (preElapsed = 0)
    {
        const sx = this.cannonPos.x + Math.cos(this.aimAngle) * 30;
        const sy = this.cannonPos.y + Math.sin(this.aimAngle) * 30;
        const vx0 = Math.cos(this.aimAngle) * this.launchSpeed;
        const vy0 = Math.sin(this.aimAngle) * this.launchSpeed;

        this.shellTrail = [];
        if (preElapsed > 0)
        {
            for (let t = 0; t <= preElapsed; t += 0.045)
            {
                this.shellTrail.push({
                    x: sx + vx0 * t + 0.5 * this.wind * t * t,
                    y: sy + vy0 * t + 0.5 * this.gravityY * t * t
                });
            }
        }
        else
        {
            this.shellTrail.push({ x: sx, y: sy });
        }

        const x = sx + vx0 * preElapsed + 0.5 * this.wind * preElapsed * preElapsed;
        const y = sy + vy0 * preElapsed + 0.5 * this.gravityY * preElapsed * preElapsed;

        this.shell.setPosition(x, y).setVisible(true);
        this.shell.body.enable = true;
        this.shell.setVelocity(vx0 + this.wind * preElapsed, vy0 + this.gravityY * preElapsed);
        this.shell.setGravityY(this.gravityY);
        this.shell.setAccelerationX(this.wind);
        this.autoTimer = 0;
    }

    detonateShell (hitTarget)
    {
        if (!this.shell.visible)
        {
            return;
        }

        this.explosions.explode(hitTarget ? 28 : 16, this.shell.x, this.shell.y);
        this.shell.setVisible(false);
        this.shell.body.enable = false;

        if (hitTarget)
        {
            this.hits++;
            this.callout.setText(`DIRECT HIT! (${this.hits})  •  Wind shifted — compensate your aim!`);
            this.cameras.main.shake(120, 0.006);
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        if (!this.manual)
        {
            this.autoTimer += delta;
            if (!this.shell.visible && this.autoTimer >= 2600)
            {
                const winds = [ -250, 210, -180 ];
                this.setWind(winds[Math.floor(time / 2600) % winds.length]);
                this.aimAngle = this.wind < 0 ? Phaser.Math.DegToRad(-48) : Phaser.Math.DegToRad(-62);
                this.launchSpeed = this.wind < 0 ? 700 : 575;
                this.fireShell();
            }
        }

        //  Record shell flight trail
        if (this.shell.visible)
        {
            const last = this.shellTrail[this.shellTrail.length - 1];
            if (!last || Phaser.Math.Distance.Between(last.x, last.y, this.shell.x, this.shell.y) > 10)
            {
                this.shellTrail.push({ x: this.shell.x, y: this.shell.y });
            }

            if (this.shell.x < -40 || this.shell.x > 840 || this.shell.y > 540)
            {
                this.detonateShell(false);
            }
        }

        //  Animate wind streaks
        const wg = this.windGfx;
        wg.clear();
        if (Math.abs(this.wind) > 10)
        {
            wg.lineStyle(2, 0xbae6fd, 0.42);
            for (const s of this.windStreaks)
            {
                s.x += this.wind * 1.15 * s.speedMul * dt;
                if (s.x < -60)
                {
                    s.x = 850;
                }
                else if (s.x > 860)
                {
                    s.x = -50;
                }
                wg.lineBetween(s.x, s.y, s.x + s.len, s.y);
            }
        }

        //  Draw predicted no-wind vs wind-curved ballistic arcs + actual flight trail
        const ag = this.arcGfx;
        ag.clear();

        const sx = this.cannonPos.x + Math.cos(this.aimAngle) * 30;
        const sy = this.cannonPos.y + Math.sin(this.aimAngle) * 30;
        const vx0 = Math.cos(this.aimAngle) * this.launchSpeed;
        const vy0 = Math.sin(this.aimAngle) * this.launchSpeed;

        for (let t = 0.08; t <= 2.4; t += 0.09)
        {
            //  No-wind reference parabola (grey)
            const nx = sx + vx0 * t;
            const ny = sy + vy0 * t + 0.5 * this.gravityY * t * t;
            if (ny < 504 && nx > 0 && nx < 800)
            {
                ag.fillStyle(0xcbd5e1, 0.42);
                ag.fillCircle(nx, ny, 3);
            }

            //  Wind-affected trajectory (bright cyan)
            const wx = sx + vx0 * t + 0.5 * this.wind * t * t;
            const wy = ny;
            if (wy < 504 && wx > 0 && wx < 800)
            {
                ag.fillStyle(0x38bdf8, 0.78);
                ag.fillCircle(wx, wy, 3.5);
            }
        }

        //  Actual shell smoke/glow trail
        for (let i = 0; i < this.shellTrail.length; i++)
        {
            const pt = this.shellTrail[i];
            const ratio = (i + 1) / this.shellTrail.length;
            ag.fillStyle(0xfde047, 0.35 + ratio * 0.65);
            ag.fillCircle(pt.x, pt.y, 2.5 + ratio * 4);
        }

        //  Draw rotating cannon barrel
        const bg = this.barrelGfx;
        bg.clear();
        const bx = this.cannonPos.x + Math.cos(this.aimAngle) * 34;
        const by = this.cannonPos.y + Math.sin(this.aimAngle) * 34;
        bg.lineStyle(12, 0x1e293b, 1);
        bg.lineBetween(this.cannonPos.x, this.cannonPos.y, bx, by);
        bg.lineStyle(6, 0xf59e0b, 1);
        bg.lineBetween(this.cannonPos.x, this.cannonPos.y, bx, by);
        bg.fillStyle(0x334155, 1);
        bg.fillCircle(this.cannonPos.x, this.cannonPos.y, 11);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#240b24',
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
