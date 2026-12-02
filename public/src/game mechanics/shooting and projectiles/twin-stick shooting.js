class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('ship', 'assets/sprites/thrust_ship.png');
        this.load.image('bullet', 'assets/sprites/orb-red.png');
        this.load.image('enemy', 'assets/sprites/space-baddie.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x2d3a58);
        this.add.grid(400, 300, 800, 600, 40, 40, 0x0b1120, 0.45, 0x38bdf8, 0.14);

        this.overlay = this.add.graphics();
        this.player = this.physics.add.sprite(470, 300, 'ship').setScale(2);
        this.player.setCollideWorldBounds(true);

        this.bullets = this.physics.add.group();
        this.enemies = this.physics.add.group();
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red' ],
            speed: { min: 60, max: 180 },
            scale: { start: 0.35, end: 0 },
            lifespan: 350,
            blendMode: 'ADD',
            emitting: false
        });

        this.manualControl = false;
        this.lastFired = 0;
        this.aimAngle = Math.PI;
        this.moveVec = new Phaser.Math.Vector2(1, 0);
        this.kills = 0;

        //  Spawn pursuing enemies on the left so player visibly retreats right while shooting left
        const starts = [ [ 145, 195 ], [ 110, 305 ], [ 160, 405 ], [ 225, 255 ], [ 215, 360 ] ];
        starts.forEach(([ x, y ]) => this.spawnEnemy(x, y));

        //  Pre-fire a stream of golden shots toward the pursuers
        for (let i = 0; i < 3; i++)
        {
            const b = this.bullets.create(430 - i * 75, 295 - i * 10, 'bullet').setScale(0.65).setTint(0xfacc15);
            b.setVelocity(-440, -55);
        }

        this.physics.add.overlap(this.bullets, this.enemies, (bullet, enemy) =>
        {
            this.sparks.explode(12, enemy.x, enemy.y);
            bullet.destroy();
            enemy.destroy();
            this.kills++;
            this.scoreText.setText(`KO: ${this.kills}`);
            this.time.delayedCall(650, () =>
            {
                const edgeX = this.player.x > 400 ? Phaser.Math.Between(75, 180) : Phaser.Math.Between(620, 725);
                this.spawnEnemy(edgeX, Phaser.Math.Between(110, 440));
            });
        });

        //  HUD
        this.add.text(400, 26, 'Twin-Stick Shooting', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.scoreText = this.add.text(776, 24, 'KO: 0', {
            fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold',
            color: '#facc15', stroke: '#000000', strokeThickness: 3
        }).setOrigin(1, 0);

        this.add.text(92, 520, 'MOVE STICK', {
            fontFamily: 'Arial', fontSize: '12px', fontStyle: 'bold', color: '#38bdf8'
        }).setOrigin(0.5);

        this.add.text(708, 520, 'AIM STICK', {
            fontFamily: 'Arial', fontSize: '12px', fontStyle: 'bold', color: '#facc15'
        }).setOrigin(0.5);

        this.add.text(400, 568, 'WASD to move, Mouse (or Arrow Keys) to aim & shoot independently', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5);

        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
        this.cursors = this.input.keyboard.createCursorKeys();

        this.input.on('pointerdown', () => { this.manualControl = true; });
    }

    spawnEnemy (x, y)
    {
        const enemy = this.enemies.create(x, y, 'enemy').setScale(2.3);
        enemy.setTint(0xfb7185);
    }

    fireShot (angle)
    {
        const sx = this.player.x + Math.cos(angle) * 26;
        const sy = this.player.y + Math.sin(angle) * 26;
        const b = this.bullets.create(sx, sy, 'bullet').setScale(0.82).setTint(0xfacc15);
        this.physics.velocityFromRotation(angle, 480, b.body.velocity);
    }

    update (time)
    {
        if (this.wasd.W.isDown || this.wasd.A.isDown || this.wasd.S.isDown || this.wasd.D.isDown ||
            this.cursors.left.isDown || this.cursors.right.isDown || this.cursors.up.isDown || this.cursors.down.isDown)
        {
            this.manualControl = true;
        }

        let firing = false;

        if (this.manualControl)
        {
            let mx = (this.wasd.D.isDown ? 1 : 0) - (this.wasd.A.isDown ? 1 : 0);
            let my = (this.wasd.S.isDown ? 1 : 0) - (this.wasd.W.isDown ? 1 : 0);
            this.moveVec.set(mx, my).normalize();
            this.player.setVelocity(this.moveVec.x * 230, this.moveVec.y * 230);

            const ax = (this.cursors.right.isDown ? 1 : 0) - (this.cursors.left.isDown ? 1 : 0);
            const ay = (this.cursors.down.isDown ? 1 : 0) - (this.cursors.up.isDown ? 1 : 0);
            if (ax !== 0 || ay !== 0)
            {
                this.aimAngle = Math.atan2(ay, ax);
                firing = true;
            }
            else
            {
                this.aimAngle = Phaser.Math.Angle.Between(
                    this.player.x, this.player.y,
                    this.input.activePointer.x, this.input.activePointer.y
                );
                firing = this.input.activePointer.isDown;
            }
        }
        else
        {
            //  Auto-demo: kite away on an elliptical path while aiming back at the closest pursuer
            const vx = Math.cos(time * 0.0014) * 140;
            const vy = Math.sin(time * 0.0022) * 105;
            this.player.setVelocity(vx, vy);
            this.moveVec.set(vx, vy).normalize();

            let nearest = null;
            let bestDist = Infinity;
            this.enemies.children.forEach((e) =>
            {
                const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, e.x, e.y);
                if (d < bestDist)
                {
                    bestDist = d;
                    nearest = e;
                }
            });

            if (nearest)
            {
                this.aimAngle = Phaser.Math.Angle.Between(this.player.x, this.player.y, nearest.x, nearest.y);
            }
            firing = true;
        }

        this.player.x = Phaser.Math.Clamp(this.player.x, 70, 730);
        this.player.y = Phaser.Math.Clamp(this.player.y, 90, 440);
        this.player.rotation = this.aimAngle;

        if (firing && time - this.lastFired > 175)
        {
            this.lastFired = time;
            this.fireShot(this.aimAngle);
        }

        //  Enemies slowly pursue the player
        this.enemies.children.forEach((enemy) =>
        {
            const a = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.player.x, this.player.y);
            this.physics.velocityFromRotation(a, 78, enemy.body.velocity);
        });

        this.bullets.children.forEach((b) =>
        {
            if (b.x < -20 || b.x > 820 || b.y < -20 || b.y > 620) b.destroy();
        });

        //  Draw move vector (cyan), aim laser (gold), and twin-stick HUD indicators
        this.overlay.clear();
        if (this.moveVec.lengthSq() > 0.01)
        {
            this.overlay.lineStyle(3, 0x38bdf8, 0.85);
            this.overlay.lineBetween(
                this.player.x, this.player.y,
                this.player.x + this.moveVec.x * 46, this.player.y + this.moveVec.y * 46
            );
        }

        this.overlay.lineStyle(2, 0xfacc15, 0.45);
        this.overlay.lineBetween(
            this.player.x + Math.cos(this.aimAngle) * 26,
            this.player.y + Math.sin(this.aimAngle) * 26,
            this.player.x + Math.cos(this.aimAngle) * 115,
            this.player.y + Math.sin(this.aimAngle) * 115
        );

        //  Left virtual stick (MOVE) & right virtual stick (AIM)
        this.drawStick(92, 470, this.moveVec.x, this.moveVec.y, 0x38bdf8);
        this.drawStick(708, 470, Math.cos(this.aimAngle), Math.sin(this.aimAngle), 0xfacc15);
    }

    drawStick (cx, cy, dx, dy, color)
    {
        this.overlay.fillStyle(0x0f172a, 0.8);
        this.overlay.fillCircle(cx, cy, 32);
        this.overlay.lineStyle(2, color, 0.7);
        this.overlay.strokeCircle(cx, cy, 32);
        this.overlay.fillStyle(color, 1);
        this.overlay.fillCircle(cx + dx * 18, cy + dy * 18, 10);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b1020',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
