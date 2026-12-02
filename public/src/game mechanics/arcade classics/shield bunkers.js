class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('stars', 'assets/skies/starfield.png');
        this.load.image('invader', 'assets/sprites/space-baddie.png');
        this.load.image('ship', 'assets/sprites/xenon2_ship.png');
        this.load.image('bullet', 'assets/sprites/bullet.png');
        this.load.image('orbRed', 'assets/sprites/orb-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.stars = this.add.tileSprite(400, 300, 800, 600, 'stars').setAlpha(0.42);
        this.bunkerGfx = this.add.graphics().setDepth(4);

        this.ship = this.physics.add.sprite(484, 512, 'ship').setScale(1.38).setDepth(6);
        this.ship.setCollideWorldBounds(true);

        this.playerShots = this.physics.add.group();
        this.enemyShots = this.physics.add.group();

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow', 'white' ],
            speed: { min: 60, max: 180 },
            scale: { start: 0.38, end: 0 },
            lifespan: 300,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(8);

        this.dir = 1;
        this.lastShot = 0;
        this.lastEnemyShot = 0;
        this.manualControl = false;

        //  HUD
        this.add.text(400, 26, 'Shield Bunkers', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.integrityText = this.add.text(24, 22, 'SHIELDS: 100%', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#4ade80', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setDepth(10);

        this.repairBtn = this.add.text(776, 22, 'REPAIR BUNKERS [R]', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
            color: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true });

        this.repairBtn.on('pointerdown', () => this.buildBunkers(false));

        this.add.text(400, 568, 'Arrows to move  •  Space / Click to fire (carve a sniper notch!)  •  Both enemy & player fire erode shields', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);

        //  2 rows of classic invaders raining plasma down on the bunkers
        this.invaders = [];
        for (let r = 0; r < 2; r++)
        {
            for (let c = 0; c < 8; c++)
            {
                const e = this.add.sprite(155 + c * 70, 108 + r * 54, 'invader')
                    .setScale(2.35)
                    .setTint(r === 0 ? 0xf472b6 : 0x38bdf8)
                    .setDepth(5);
                this.invaders.push(e);
            }
        }

        //  Build 4 destructible Space Invaders pixel-block bunkers (with pre-worn battle craters!)
        this.buildBunkers(true);

        //  Pre-fire active bolts from both top & bottom so dual-sided wear is immediately obvious
        this.fireEnemyBolt(316, 285);
        this.fireEnemyBolt(148, 345);
        this.firePlayerShot(0, 484, 465);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.input.keyboard.on('keydown-R', () => this.buildBunkers(false));
        this.input.on('pointerdown', (p) =>
        {
            if (p.y > 70)
            {
                this.manualControl = true;
                this.firePlayerShot(this.time.now);
            }
        });
    }

    buildBunkers (preDamaged)
    {
        //  16x10 Space Invaders arch bitmap mask
        const mask = [
            '0001111111111000',
            '0011111111111100',
            '0111111111111110',
            '1111111111111111',
            '1111111111111111',
            '1111111111111111',
            '1111111111111111',
            '1111100000011111',
            '1111000000001111',
            '1110000000000111'
        ];

        const cell = 6;
        const centers = [ 148, 316, 484, 652 ];
        this.bunkers = [];
        this.totalCells = 0;

        for (const cx of centers)
        {
            const cells = [];
            const left = cx - (16 * cell) / 2;
            const top = 388;
            for (let r = 0; r < mask.length; r++)
            {
                for (let c = 0; c < mask[r].length; c++)
                {
                    if (mask[r][c] === '1')
                    {
                        cells.push({ x: left + c * cell, y: top + r * cell, alive: true });
                        this.totalCells++;
                    }
                }
            }
            this.bunkers.push({ cx, cells });
        }

        //  Pre-blast realistic craters from enemy fire (top) and a player peephole (bottom)!
        if (preDamaged)
        {
            this.blastBunkers(152, 396, 17, false);
            this.blastBunkers(308, 398, 21, false);
            this.blastBunkers(484, 434, 15, false);
            this.blastBunkers(484, 412, 13, false);
            this.blastBunkers(645, 396, 16, false);
        }

        this.redrawBunkers();
    }

    blastBunkers (hx, hy, radius, showSparks = true)
    {
        let hitAny = false;
        for (const b of this.bunkers)
        {
            for (const c of b.cells)
            {
                if (!c.alive) continue;
                const d = Phaser.Math.Distance.Between(hx, hy, c.x + 3, c.y + 3);
                //  Jagged retro blast erosion around impact point
                if (d < radius * 0.72 || (d < radius && Math.random() < 0.65))
                {
                    c.alive = false;
                    hitAny = true;
                }
            }
        }
        if (hitAny)
        {
            if (showSparks) this.sparks.explode(10, hx, hy);
            this.redrawBunkers();
        }
        return hitAny;
    }

    redrawBunkers ()
    {
        const g = this.bunkerGfx;
        g.clear();
        let aliveCount = 0;

        for (const b of this.bunkers)
        {
            for (const c of b.cells)
            {
                if (!c.alive) continue;
                aliveCount++;
                g.fillStyle(c.y < 410 ? 0x4ade80 : 0x22c55e, 1);
                g.fillRect(c.x, c.y, 5, 5);
            }
        }

        const pct = Math.round((aliveCount / this.totalCells) * 100);
        this.integrityText.setText(`SHIELDS: ${pct}%`);
        this.integrityText.setColor(pct < 35 ? '#fb7185' : pct < 70 ? '#facc15' : '#4ade80');

        if (pct < 12)
        {
            this.time.delayedCall(1200, () => this.buildBunkers(false));
        }
    }

    firePlayerShot (time, x = this.ship.x, y = this.ship.y - 24)
    {
        this.lastShot = time;
        const b = this.playerShots.create(x, y, 'bullet').setScale(1.7).setTint(0x38bdf8);
        b.setVelocityY(-460);
    }

    fireEnemyBolt (x, y)
    {
        const s = this.enemyShots.create(x, y, 'orbRed').setScale(0.62);
        s.setVelocityY(275);
    }

    checkBunkerHit (bx, by)
    {
        for (const b of this.bunkers)
        {
            if (Math.abs(bx - b.cx) > 56 || by < 382 || by > 454) continue;
            for (const c of b.cells)
            {
                if (c.alive && bx >= c.x - 3 && bx <= c.x + 9 && by >= c.y - 3 && by <= c.y + 9)
                {
                    return true;
                }
            }
        }
        return false;
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.stars.tilePositionY -= 22 * dt;

        if (this.cursors.left.isDown || this.cursors.right.isDown || this.spaceKey.isDown)
        {
            this.manualControl = true;
        }

        if (this.manualControl)
        {
            const vx = (this.cursors.right.isDown ? 320 : 0) - (this.cursors.left.isDown ? 320 : 0);
            this.ship.setVelocityX(vx);
            if (this.spaceKey.isDown && time - this.lastShot > 240)
            {
                this.firePlayerShot(time);
            }
        }
        else
        {
            this.ship.x = 400 + Math.sin(time * 0.0014) * 240;
            if (time - this.lastShot > 520) this.firePlayerShot(time);
        }

        //  March invaders & rain red bolts down onto bunkers
        let hitEdge = false;
        for (const e of this.invaders)
        {
            e.x += this.dir * 68 * dt;
            if ((this.dir > 0 && e.x > 745) || (this.dir < 0 && e.x < 55)) hitEdge = true;
        }
        if (hitEdge) this.dir *= -1;

        if (time - this.lastEnemyShot > 460)
        {
            this.lastEnemyShot = time;
            const shooter = Phaser.Utils.Array.GetRandom(this.invaders);
            this.fireEnemyBolt(shooter.x, shooter.y + 18);
        }

        //  Player lasers erode bunkers from below (just like classic Space Invaders!)
        this.playerShots.children.forEach((b) =>
        {
            if (b.y < 70) { b.destroy(); return; }
            if (this.checkBunkerHit(b.x, b.y))
            {
                this.blastBunkers(b.x, b.y, 16);
                b.destroy();
            }
        });

        //  Enemy bolts erode bunkers from above
        this.enemyShots.children.forEach((s) =>
        {
            if (s.y > 545) { s.destroy(); return; }
            if (this.checkBunkerHit(s.x, s.y))
            {
                this.blastBunkers(s.x, s.y, 19);
                s.destroy();
            }
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b0c1e',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
