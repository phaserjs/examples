class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/deep-space.jpg');
        this.load.image('ship', 'assets/sprites/xenon2_ship.png');
        this.load.image('e1', 'assets/sprites/bsquadron1.png');
        this.load.image('e2', 'assets/sprites/bsquadron2.png');
        this.load.image('e3', 'assets/sprites/bsquadron3.png');
        this.load.image('bullet', 'assets/sprites/bullet.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.bg = this.add.tileSprite(400, 300, 800, 600, 'bg');
        this.pathGfx = this.add.graphics().setDepth(2);

        this.ship = this.physics.add.sprite(400, 512, 'ship').setScale(1.35).setDepth(6);
        this.ship.setCollideWorldBounds(true);

        this.bullets = this.physics.add.group();
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            speed: { min: 70, max: 210 },
            scale: { start: 0.45, end: 0 },
            lifespan: 340,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(8);

        this.score = 0;
        this.manualControl = false;
        this.lastShot = 0;
        this.squad = [];

        //  HUD
        this.add.text(400, 26, 'Formation and Dive', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.scoreText = this.add.text(24, 22, 'SCORE: 0', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#facc15', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setDepth(10);

        this.diveBtn = this.add.text(776, 22, 'LAUNCH DIVE [D]', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
            color: '#fb7185', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true });

        this.diveBtn.on('pointerdown', () => this.launchRandomDive());

        this.add.text(400, 568, 'Arrows to move  •  Space to fire  •  Click any formation ship or press [D] to peel off a diver', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);

        this.buildFormation();

        //  Launch two signature Galaga divers immediately so curved dive trails show right away
        this.startDive(this.squad[2], 0.34);
        this.startDive(this.squad[10], 0.14);

        this.time.addEvent({
            delay: 1650,
            loop: true,
            callback: () => this.launchRandomDive()
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.input.keyboard.on('keydown-D', () => this.launchRandomDive());
    }

    buildFormation ()
    {
        const rows = [
            { key: 'e3', y: 106, tint: 0xf472b6, count: 5 },
            { key: 'e2', y: 164, tint: 0x38bdf8, count: 7 },
            { key: 'e1', y: 218, tint: 0x4ade80, count: 7 }
        ];

        for (let r = 0; r < rows.length; r++)
        {
            const row = rows[r];
            const startX = 400 - ((row.count - 1) * 82) / 2;
            for (let c = 0; c < row.count; c++)
            {
                const homeX = startX + c * 82;
                const homeY = row.y;
                const sp = this.physics.add.sprite(homeX, homeY, row.key).setScale(0.75).setDepth(4);
                sp.setTint(row.tint);
                sp.setInteractive({ useHandCursor: true });

                const member = {
                    sprite: sp,
                    homeX,
                    homeY,
                    baseTint: row.tint,
                    state: 'formation',
                    curve: null,
                    t: 0,
                    speed: 0.34
                };

                sp.on('pointerdown', () =>
                {
                    if (member.state === 'formation') this.startDive(member, 0);
                });

                this.squad.push(member);
            }
        }
    }

    launchRandomDive ()
    {
        const ready = this.squad.filter((m) => m.sprite.active && m.state === 'formation');
        const activeDivers = this.squad.filter((m) => m.sprite.active && m.state === 'diving').length;
        if (ready.length === 0 || activeDivers >= 3) return;

        const pick = Phaser.Utils.Array.GetRandom(ready);
        this.startDive(pick, 0);
    }

    startDive (member, startT = 0)
    {
        if (!member || !member.sprite.active || member.state === 'diving') return;

        const sx = member.sprite.x;
        const sy = member.sprite.y;
        const swing = sx < 400 ? 1 : -1;
        const aimX = Phaser.Math.Clamp(this.ship.x + swing * 40, 110, 690);

        //  Classic Galaga peel-out loop -> sweeping S-dive -> return arc
        member.curve = new Phaser.Curves.Spline([
            sx, sy,
            sx - swing * 65, sy - 42,
            sx + swing * 125, sy + 125,
            aimX - swing * 110, 355,
            aimX + swing * 55, 480,
            aimX + swing * 175, 360,
            member.homeX, member.homeY
        ]);
        member.state = 'diving';
        member.t = startT;
        member.sprite.setTint(0xff4d6d);
    }

    fireShot (time)
    {
        this.lastShot = time;
        const b = this.bullets.create(this.ship.x, this.ship.y - 24, 'bullet').setScale(1.6).setTint(0x38bdf8);
        b.setVelocityY(-540);
    }

    showPopup (x, y, txt, color)
    {
        const pop = this.add.text(x, y, txt, {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color, stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(11);
        this.tweens.add({ targets: pop, y: y - 34, alpha: 0, duration: 650, onComplete: () => pop.destroy() });
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.bg.tilePositionY -= 38 * dt;

        if (this.cursors.left.isDown || this.cursors.right.isDown || this.spaceKey.isDown)
        {
            this.manualControl = true;
        }

        if (this.manualControl)
        {
            const vx = (this.cursors.right.isDown ? 350 : 0) - (this.cursors.left.isDown ? 350 : 0);
            this.ship.setVelocityX(vx);
            if (this.spaceKey.isDown && time - this.lastShot > 240)
            {
                this.fireShot(time);
            }
        }
        else
        {
            this.ship.x = 400 + Math.sin(time * 0.0022) * 195;
            if (time - this.lastShot > 620) this.fireShot(time);
        }

        const sway = Math.sin(time * 0.0022) * 42;
        const breath = Math.sin(time * 0.004) * 5;
        this.pathGfx.clear();

        for (const m of this.squad)
        {
            if (!m.sprite.active) continue;

            if (m.state === 'formation')
            {
                m.sprite.x = m.homeX + sway;
                m.sprite.y = m.homeY + breath;
                m.sprite.setRotation(Math.PI);
            }
            else if (m.state === 'diving')
            {
                //  Draw dotted dive trajectory ahead and behind the diver
                const pts = m.curve.getPoints(36);
                for (let i = 0; i < pts.length; i += 2)
                {
                    const pct = i / pts.length;
                    this.pathGfx.fillStyle(pct < m.t ? 0xff4d6d : 0xfacc15, pct < m.t ? 0.55 : 0.35);
                    this.pathGfx.fillCircle(pts[i].x, pts[i].y, pct < m.t ? 3 : 2.2);
                }

                //  Keep empty formation slot marked softly
                this.pathGfx.lineStyle(1.5, 0x64748b, 0.45);
                this.pathGfx.strokeCircle(m.homeX + sway, m.homeY + breath, 15);

                m.t += m.speed * dt;
                if (m.t >= 1)
                {
                    m.state = 'formation';
                    m.sprite.setTint(m.baseTint);
                    m.sprite.setRotation(Math.PI);
                }
                else
                {
                    const pos = m.curve.getPoint(m.t);
                    const tan = m.curve.getTangent(m.t);
                    m.sprite.setPosition(pos.x, pos.y);
                    m.sprite.setRotation(tan.angle() + Math.PI / 2);
                }
            }
        }

        //  Check bullet hits (diving enemies award double points!)
        this.bullets.children.forEach((b) =>
        {
            if (b.y < -20)
            {
                b.destroy();
                return;
            }
            for (const m of this.squad)
            {
                if (m.sprite.active && Phaser.Math.Distance.Between(b.x, b.y, m.sprite.x, m.sprite.y) < 28)
                {
                    const isDiving = m.state === 'diving';
                    const pts = isDiving ? 200 : 100;
                    this.score += pts;
                    this.scoreText.setText(`SCORE: ${this.score}`);
                    this.sparks.explode(14, m.sprite.x, m.sprite.y);
                    this.showPopup(m.sprite.x, m.sprite.y, isDiving ? '+200 DIVE!' : '+100', isDiving ? '#fb7185' : '#facc15');
                    b.destroy();
                    m.sprite.setActive(false).setVisible(false);
                    //  Respawn slot after 3.5s so the demo keeps looping smoothly
                    this.time.delayedCall(3500, () =>
                    {
                        m.state = 'formation';
                        m.sprite.setActive(true).setVisible(true).setTint(m.baseTint);
                    });
                    break;
                }
            }
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b0e1c',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
