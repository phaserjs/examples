class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('space', 'assets/skies/space3.png');
        this.load.image('ship', 'assets/sprites/xenon2_ship.png');
        this.load.image('baddie', 'assets/sprites/space-baddie.png');
        this.load.image('baddie2', 'assets/sprites/space-baddie-purple.png');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.image('bullet', 'assets/sprites/bullet.png');
        this.load.bitmapFont('atari', 'assets/fonts/bitmap/atari-classic.png', 'assets/fonts/bitmap/atari-classic.xml');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'space');

        //  Title
        this.add.text(400, 26, 'Score', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Arcade Score HUD
        this.add.rectangle(400, 82, 740, 58, 0x0b1120, 0.85).setStrokeStyle(2, 0x38bdf8);
        this.add.bitmapText(62, 62, 'atari', 'SCORE', 14).setTint(0x94a3b8);
        this.scoreBitmap = this.add.bitmapText(62, 82, 'atari', '000250', 22).setTint(0xfde047);

        this.add.bitmapText(318, 62, 'atari', 'HI-SCORE', 14).setTint(0x94a3b8);
        this.hiBitmap = this.add.bitmapText(318, 82, 'atari', '001500', 22).setTint(0x38bdf8);

        //  Point legend
        this.add.image(568, 74, 'baddie').setScale(1.3);
        this.add.text(586, 74, '+50', { font: 'bold 13px Arial', fill: '#4ade80' }).setOrigin(0, 0.5);
        this.add.image(636, 74, 'baddie2').setScale(1.3);
        this.add.text(654, 74, '+100', { font: 'bold 13px Arial', fill: '#c084fc' }).setOrigin(0, 0.5);
        this.add.image(708, 74, 'ufo').setScale(0.95);
        this.add.text(726, 74, '+200', { font: 'bold 13px Arial', fill: '#fde047' }).setOrigin(0, 0.5);

        this.score = 250;
        this.displayScore = 250;
        this.hiScore = 1500;
        this.autoPlay = true;

        //  Player ship
        this.ship = this.add.image(400, 492, 'ship').setScale(1.1);
        this.bullets = [];
        this.enemies = [];
        this.marchDir = 1;
        this.fireCooldown = 0;

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            speed: { min: 70, max: 210 },
            lifespan: 450,
            scale: { start: 0.38, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.spawnWave();

        //  Position ship under right-center alien and fire opening shots so hits/popups happen right away
        this.ship.x = 575;
        const opener = this.add.image(575, 345, 'bullet').setScale(2).setTint(0x38bdf8);
        this.bullets.push(opener);
        this.fireBullet();

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'LEFT / RIGHT or Move Mouse to Aim  |  SPACE or Click to Shoot  |  Every Hit Adds Points', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.on('pointermove', (p) =>
        {
            this.autoPlay = false;
            this.ship.x = Phaser.Math.Clamp(p.x, 70, 730);
        });
        this.input.on('pointerdown', () =>
        {
            this.autoPlay = false;
            this.fireBullet();
        });
    }

    spawnWave ()
    {
        for (const e of this.enemies)
        {
            e.destroy();
        }
        this.enemies = [];

        const rows = [
            { key: 'ufo', pts: 200, color: '#fde047', scale: 1.5, y: 158 },
            { key: 'baddie2', pts: 100, color: '#c084fc', scale: 2.0, y: 218 },
            { key: 'baddie', pts: 50, color: '#4ade80', scale: 2.0, y: 278 }
        ];

        for (const row of rows)
        {
            for (let c = 0; c < 8; c++)
            {
                const enemy = this.add.image(155 + c * 70, row.y, row.key).setScale(row.scale);
                enemy.setData('pts', row.pts);
                enemy.setData('color', row.color);
                this.enemies.push(enemy);
            }
        }
    }

    fireBullet ()
    {
        const b = this.add.image(this.ship.x, this.ship.y - 30, 'bullet').setScale(2).setTint(0x38bdf8);
        this.bullets.push(b);
    }

    popPoints (x, y, pts, color)
    {
        const txt = this.add.text(x, y, `+${pts}`, {
            font: 'bold 20px Arial',
            fill: color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.tweens.add({
            targets: txt,
            y: y - 44,
            alpha: 0,
            duration: 800,
            ease: 'Cubic.easeOut',
            onComplete: () => txt.destroy()
        });
    }

    addScore (pts)
    {
        this.score += pts;
        if (this.score > this.hiScore)
        {
            this.hiScore = this.score;
            this.hiBitmap.setText(String(this.hiScore).padStart(6, '0'));
        }

        this.tweens.add({
            targets: this.scoreBitmap,
            scale: { from: 1.18, to: 1 },
            duration: 180,
            ease: 'Back.easeOut'
        });
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        if (this.cursors.left.isDown)
        {
            this.autoPlay = false;
            this.ship.x = Math.max(70, this.ship.x - 360 * dt);
        }
        else if (this.cursors.right.isDown)
        {
            this.autoPlay = false;
            this.ship.x = Math.min(730, this.ship.x + 360 * dt);
        }

        if (Phaser.Input.Keyboard.JustDown(this.cursors.space))
        {
            this.autoPlay = false;
            this.fireBullet();
        }

        //  Auto-demo tracks lowest alien and fires regularly
        this.fireCooldown -= dt;
        if (this.autoPlay && this.enemies.length > 0)
        {
            const target = this.enemies[this.enemies.length - 1];
            this.ship.x = Phaser.Math.Linear(this.ship.x, target.x, Math.min(1, dt * 8));
            if (this.fireCooldown <= 0)
            {
                this.fireBullet();
                this.fireCooldown = 0.28;
            }
        }

        //  March invader formation
        let hitEdge = false;
        for (const e of this.enemies)
        {
            e.x += this.marchDir * 58 * dt;
            e.y += Math.sin(time * 0.005 + e.x * 0.02) * 0.12;
            if (e.x < 75 || e.x > 725)
            {
                hitEdge = true;
            }
        }
        if (hitEdge)
        {
            this.marchDir *= -1;
        }

        //  Update bullets & check collisions
        for (let i = this.bullets.length - 1; i >= 0; i--)
        {
            const b = this.bullets[i];
            b.y -= 560 * dt;
            let hit = false;

            for (let j = this.enemies.length - 1; j >= 0; j--)
            {
                const e = this.enemies[j];
                if (Phaser.Math.Distance.Between(b.x, b.y, e.x, e.y) < 28)
                {
                    const pts = e.getData('pts');
                    this.sparks.explode(16, e.x, e.y);
                    this.popPoints(e.x, e.y, pts, e.getData('color'));
                    this.addScore(pts);
                    e.destroy();
                    this.enemies.splice(j, 1);
                    hit = true;
                    break;
                }
            }

            if (hit || b.y < 115)
            {
                b.destroy();
                this.bullets.splice(i, 1);
            }
        }

        if (this.enemies.length === 0)
        {
            this.spawnWave();
        }

        //  Smooth rolling score display
        if (this.displayScore < this.score)
        {
            this.displayScore = Math.min(this.score, this.displayScore + Math.ceil((this.score - this.displayScore) * 0.2));
            this.scoreBitmap.setText(String(this.displayScore).padStart(6, '0'));
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b1020',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
