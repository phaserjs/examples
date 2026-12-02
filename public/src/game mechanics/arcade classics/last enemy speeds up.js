class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('stars', 'assets/skies/starfield.png');
        this.load.image('invader', 'assets/sprites/space-baddie.png');
        this.load.image('ship', 'assets/sprites/xenon2_ship.png');
        this.load.image('bullet', 'assets/sprites/bullet.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.stars = this.add.tileSprite(400, 300, 800, 600, 'stars').setAlpha(0.45);

        this.slotGfx = this.add.graphics().setDepth(2);
        this.trailGfx = this.add.graphics().setDepth(3);
        this.meterGfx = this.add.graphics().setDepth(10);

        this.ship = this.physics.add.sprite(400, 508, 'ship').setScale(1.4).setDepth(6);
        this.ship.setCollideWorldBounds(true);

        this.enemies = this.physics.add.group();
        this.bullets = this.physics.add.group();

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'white' ],
            speed: { min: 80, max: 220 },
            scale: { start: 0.48, end: 0 },
            lifespan: 340,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(8);

        this.totalCount = 12;
        this.dir = 1;
        this.offsetX = 0;
        this.offsetY = 0;
        this.lastShot = 0;
        this.manualControl = false;
        this.trails = [];

        //  HUD
        this.add.text(400, 26, 'Last Enemy Speeds Up', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.leftText = this.add.text(24, 22, 'LEFT: 4 / 12', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#facc15', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setDepth(10);

        this.speedText = this.add.text(776, 22, 'SPEED: 3.4x', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#fb7185', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setOrigin(1, 0).setDepth(10);

        this.resetBtn = this.add.text(776, 62, 'RESET FULL WAVE [R]', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold',
            color: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 8, y: 4 }
        }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true });

        this.resetBtn.on('pointerdown', () => this.spawnWave(false));

        this.alertText = this.add.text(400, 92, '', {
            fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold',
            color: '#fb7185', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);

        this.add.text(400, 568, 'Arrows / Mouse to move  •  Space / Click to shoot  •  [R] Reset full 12-enemy wave', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);

        this.physics.add.overlap(this.bullets, this.enemies, (bullet, enemy) =>
        {
            this.sparks.explode(14, enemy.x, enemy.y);
            bullet.destroy();
            enemy.destroy();
            this.updateSpeedState();

            if (this.enemies.countActive(true) === 0)
            {
                this.time.delayedCall(900, () => this.spawnWave(false));
            }
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.input.keyboard.on('keydown-R', () => this.spawnWave(false));
        this.input.on('pointerdown', (p) =>
        {
            if (p.y > 95)
            {
                this.manualControl = true;
                this.fireShot(this.time.now);
            }
        });

        //  Start mid-wave (3 invaders left) so the frantic speed-up & ghost slots are unmistakable immediately
        this.spawnWave(true);
        this.fireShot(0, this.ship.x, 380);
    }

    spawnWave (midWave)
    {
        this.enemies.clear(true, true);
        this.trails = [];
        this.dir = 1;
        this.offsetX = 0;
        this.offsetY = 0;
        this.slots = [];

        const cols = 6;
        const rows = 2;
        const keepIndices = new Set([ 2, 7, 10 ]);

        for (let r = 0; r < rows; r++)
        {
            for (let c = 0; c < cols; c++)
            {
                const idx = r * cols + c;
                const bx = 210 + c * 76;
                const by = 165 + r * 68;
                this.slots.push({ bx, by, alive: !midWave || keepIndices.has(idx) });

                if (!midWave || keepIndices.has(idx))
                {
                    const e = this.enemies.create(bx, by, 'invader').setScale(2.8).setDepth(5);
                    e.setData('slotIdx', idx);
                    e.setData('baseTint', r === 0 ? 0x38bdf8 : 0x4ade80);
                }
            }
        }

        this.updateSpeedState();
    }

    updateSpeedState ()
    {
        const alive = this.enemies.countActive(true);
        const ratio = (this.totalCount - alive) / (this.totalCount - 1);
        //  Classic non-linear Space Invaders acceleration curve
        this.speedMult = alive > 0 ? 1 + Math.pow(ratio, 1.8) * 5.2 : 1;
        this.marchSpeed = 75 * this.speedMult;

        const aliveSet = new Set();
        this.enemies.children.forEach((e) =>
        {
            aliveSet.add(e.getData('slotIdx'));
            if (alive === 1)
            {
                e.setTint(0xff3b5c);
            }
            else if (alive <= 3)
            {
                e.setTint(0xfb923c);
            }
            else
            {
                e.setTint(e.getData('baseTint'));
            }
        });

        for (let i = 0; i < this.slots.length; i++)
        {
            this.slots[i].alive = aliveSet.has(i);
        }

        this.leftText.setText(`LEFT: ${alive} / ${this.totalCount}`);
        this.speedText.setText(`SPEED: ${this.speedMult.toFixed(1)}x`);
        this.speedText.setColor(alive <= 1 ? '#ff3b5c' : alive <= 3 ? '#fb923c' : '#4ade80');

        if (alive === 1)
        {
            this.alertText.setText('FINAL INVADER — MAXIMUM OVERDRIVE!').setColor('#ff3b5c');
        }
        else if (alive <= 3 && alive > 0)
        {
            this.alertText.setText('FEWER ENEMIES -> FASTER MARCH!').setColor('#fb923c');
        }
        else
        {
            this.alertText.setText('SHOOT INVADERS TO WATCH THE FORMATION ACCELERATE').setColor('#94a3b8');
        }
    }

    fireShot (time, x = this.ship.x, y = this.ship.y - 24)
    {
        this.lastShot = time;
        const b = this.bullets.create(x, y, 'bullet').setScale(1.7).setTint(0xfacc15);
        b.setVelocityY(-560);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.stars.tilePositionY -= 24 * dt * (0.6 + this.speedMult * 0.25);

        if (this.cursors.left.isDown || this.cursors.right.isDown || this.spaceKey.isDown)
        {
            this.manualControl = true;
        }

        if (this.manualControl)
        {
            const vx = (this.cursors.right.isDown ? 360 : 0) - (this.cursors.left.isDown ? 360 : 0);
            this.ship.setVelocityX(vx);
            if (this.spaceKey.isDown && time - this.lastShot > 240)
            {
                this.fireShot(time);
            }
        }
        else
        {
            const list = this.enemies.getChildren();
            let targetX = 400 + Math.sin(time * 0.0025) * 180;
            if (list.length > 0)
            {
                targetX = list[0].x + this.dir * 35;
            }
            this.ship.x = Phaser.Math.Linear(this.ship.x, Phaser.Math.Clamp(targetX, 60, 740), 0.1);
            if (list.length > 0 && time - this.lastShot > 950)
            {
                this.fireShot(time);
            }
        }

        //  Move surviving invaders based on accelerated speed
        const alive = this.enemies.countActive(true);
        if (alive > 0)
        {
            this.offsetX += this.dir * this.marchSpeed * dt;
            let hitEdge = false;

            this.enemies.children.forEach((e) =>
            {
                const slot = this.slots[e.getData('slotIdx')];
                e.x = slot.bx + this.offsetX;
                e.y = slot.by + this.offsetY + Math.sin(time * 0.006 * this.speedMult) * 4;
                if ((this.dir > 0 && e.x > 745) || (this.dir < 0 && e.x < 55))
                {
                    hitEdge = true;
                }

                //  Leave motion streaks when speeding up
                if (this.speedMult > 1.8)
                {
                    this.trails.push({ x: e.x, y: e.y, life: 1, color: alive === 1 ? 0xff3b5c : 0xfb923c });
                }
            });

            if (hitEdge)
            {
                this.dir *= -1;
                this.offsetY = Math.min(this.offsetY + 24, 210);
            }
        }

        //  Draw faint empty formation slots so player sees how many were eliminated
        this.slotGfx.clear();
        this.slotGfx.lineStyle(1.5, 0x475569, 0.35);
        for (const s of this.slots)
        {
            if (!s.alive)
            {
                const sx = s.bx + this.offsetX;
                const sy = s.by + this.offsetY;
                if (sx > 24 && sx < 776)
                {
                    this.slotGfx.strokeRect(sx - 18, sy - 18, 36, 36);
                }
            }
        }

        //  Draw speed afterimage trails
        this.trailGfx.clear();
        for (let i = this.trails.length - 1; i >= 0; i--)
        {
            const tr = this.trails[i];
            tr.life -= dt * 5.5;
            if (tr.life <= 0)
            {
                this.trails.splice(i, 1);
                continue;
            }
            this.trailGfx.fillStyle(tr.color, tr.life * 0.42);
            this.trailGfx.fillRoundedRect(tr.x - 16, tr.y - 16, 32, 32, 6);
        }

        //  Draw top-left speed meter bar
        const pct = Phaser.Math.Clamp((this.speedMult - 1) / 5.2, 0.06, 1);
        const barCol = pct > 0.75 ? 0xff3b5c : pct > 0.4 ? 0xfb923c : 0x4ade80;
        this.meterGfx.clear();
        this.meterGfx.fillStyle(0x0f172a, 0.9);
        this.meterGfx.fillRoundedRect(24, 62, 160, 14, 5);
        this.meterGfx.fillStyle(barCol, 1);
        this.meterGfx.fillRoundedRect(26, 64, 156 * pct, 10, 4);

        this.bullets.children.forEach((b) =>
        {
            if (b.y < -20) b.destroy();
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e0b22',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
