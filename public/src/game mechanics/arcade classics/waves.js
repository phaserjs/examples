class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/deep-space.jpg');
        this.load.image('ship', 'assets/sprites/xenon2_ship.png');
        this.load.image('enemy1', 'assets/sprites/bsquadron1.png');
        this.load.image('enemy2', 'assets/sprites/bsquadron2.png');
        this.load.image('enemy3', 'assets/sprites/bsquadron3.png');
        this.load.image('bullet', 'assets/sprites/bullet.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.bg = this.add.tileSprite(400, 300, 800, 600, 'bg');

        this.ship = this.physics.add.sprite(400, 512, 'ship').setScale(1.4).setDepth(5);
        this.ship.setCollideWorldBounds(true);

        this.enemies = this.physics.add.group();
        this.bullets = this.physics.add.group();

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            speed: { min: 70, max: 210 },
            scale: { start: 0.45, end: 0 },
            lifespan: 360,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(8);

        this.wave = 1;
        this.score = 0;
        this.dir = 1;
        this.lastShot = 0;
        this.manualControl = false;
        this.spawningNext = false;

        //  HUD
        this.add.text(400, 26, 'Waves', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.waveText = this.add.text(24, 22, 'WAVE 1', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setDepth(10);

        this.infoText = this.add.text(124, 22, 'LEFT: 18   SCORE: 0', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#facc15', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setDepth(10);

        this.nextBtn = this.add.text(776, 22, 'NEXT WAVE [N]', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
            color: '#4ade80', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true });

        this.nextBtn.on('pointerdown', () => this.clearAndAdvance());

        this.banner = this.add.text(400, 290, '', {
            fontFamily: 'Arial', fontSize: '36px', fontStyle: 'bold',
            color: '#fde047', stroke: '#000000', strokeThickness: 6
        }).setOrigin(0.5).setDepth(12).setAlpha(0);

        this.add.text(400, 568, 'Arrows / Mouse to steer  •  Space / Click to fire  •  Clear every invader to trigger a tougher wave', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);

        this.physics.add.overlap(this.bullets, this.enemies, (bullet, enemy) =>
        {
            this.sparks.explode(14, enemy.x, enemy.y);
            this.score += enemy.getData('pts');
            bullet.destroy();
            enemy.destroy();
            this.updateHud();

            if (this.enemies.countActive(true) === 0 && !this.spawningNext)
            {
                this.triggerNextWave();
            }
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.input.keyboard.on('keydown-N', () => this.clearAndAdvance());
        this.input.on('pointerdown', (p) =>
        {
            if (p.y > 60)
            {
                this.manualControl = true;
                this.fireShot(this.time.now);
            }
        });

        this.spawnWave(this.wave);

        //  Pre-fire a pair of opening bolts so the scene is lively immediately
        this.fireShot(0, this.ship.x, 380);
        this.fireShot(0, this.ship.x, 455);
    }

    spawnWave (waveNum)
    {
        this.enemies.clear(true, true);
        this.dir = 1;
        this.marchSpeed = 78 + (waveNum - 1) * 32;

        const rows = Math.min(4, 2 + Math.floor((waveNum + 1) / 2));
        const cols = Math.min(8, 5 + waveNum);
        const keys = [ 'enemy3', 'enemy2', 'enemy1', 'enemy1' ];
        const pts = [ 300, 200, 100, 100 ];
        const tints = [ 0xf472b6, 0x38bdf8, 0x4ade80, 0xfacc15 ];
        const startX = 400 - ((cols - 1) * 76) / 2;

        for (let r = 0; r < rows; r++)
        {
            for (let c = 0; c < cols; c++)
            {
                const ex = startX + c * 76;
                const ey = 96 + r * 58;
                const e = this.enemies.create(ex, ey, keys[r]).setScale(0.76).setFlipY(true);
                e.setTint(tints[r]);
                e.setData('pts', pts[r]);
                e.setData('row', r);
            }
        }

        this.updateHud();
    }

    clearAndAdvance ()
    {
        if (this.spawningNext) return;
        this.enemies.children.forEach((e) => this.sparks.explode(8, e.x, e.y));
        this.enemies.clear(true, true);
        this.updateHud();
        this.triggerNextWave();
    }

    triggerNextWave ()
    {
        this.spawningNext = true;
        this.wave++;
        this.banner.setText(`WAVE ${this.wave}  •  SPEED +${(this.wave - 1) * 35}%`).setAlpha(1).setScale(0.8);
        this.tweens.add({
            targets: this.banner,
            scale: 1.05,
            duration: 380,
            ease: 'Back.easeOut',
            yoyo: true,
            hold: 500,
            onComplete: () =>
            {
                this.banner.setAlpha(0);
                this.spawnWave(this.wave);
                this.spawningNext = false;
            }
        });
    }

    fireShot (time, x = this.ship.x, y = this.ship.y - 24)
    {
        this.lastShot = time;
        const b = this.bullets.create(x, y, 'bullet').setScale(1.7).setTint(0x38bdf8);
        b.setVelocityY(-520);
    }

    updateHud ()
    {
        this.waveText.setText(`WAVE ${this.wave}`);
        this.infoText.setText(`LEFT: ${this.enemies.countActive(true)}   SCORE: ${this.score}`);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.bg.tilePositionY -= 32 * dt;

        //  Player movement or auto-pilot
        if (this.cursors.left.isDown || this.cursors.right.isDown || this.spaceKey.isDown)
        {
            this.manualControl = true;
        }

        if (this.manualControl)
        {
            const vx = (this.cursors.right.isDown ? 340 : 0) - (this.cursors.left.isDown ? 340 : 0);
            this.ship.setVelocityX(vx);
            if (this.spaceKey.isDown && time - this.lastShot > 220)
            {
                this.fireShot(time);
            }
        }
        else
        {
            const list = this.enemies.getChildren();
            let targetX = 400 + Math.sin(time * 0.002) * 200;
            if (list.length > 0)
            {
                const pick = list[Math.floor(time / 900) % list.length];
                if (pick && pick.active) targetX = pick.x;
            }
            this.ship.x = Phaser.Math.Linear(this.ship.x, Phaser.Math.Clamp(targetX, 60, 740), 0.09);
            if (list.length > 0 && time - this.lastShot > 360)
            {
                this.fireShot(time);
            }
        }

        //  March formation side-to-side and step down at screen margins
        let hitEdge = false;
        this.enemies.children.forEach((e) =>
        {
            e.x += this.dir * this.marchSpeed * dt;
            e.y += Math.sin(time * 0.006 + e.getData('row')) * 0.22;
            if ((this.dir > 0 && e.x > 745) || (this.dir < 0 && e.x < 55))
            {
                hitEdge = true;
            }
        });

        if (hitEdge)
        {
            this.dir *= -1;
            this.enemies.children.forEach((e) =>
            {
                e.y = Math.min(e.y + 18, 430);
            });
        }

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
    backgroundColor: '#0b0e1c',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
