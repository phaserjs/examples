class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('stars', 'assets/skies/starfield.png');
        this.load.image('ship', 'assets/sprites/xenon2_ship.png');
        this.load.image('target1', 'assets/sprites/bsquadron1.png');
        this.load.image('target2', 'assets/sprites/bsquadron2.png');
        this.load.image('bullet', 'assets/sprites/bullet.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.stars = this.add.tileSprite(400, 300, 800, 600, 'stars').setAlpha(0.55).setTint(0xfde047);
        this.ribbonGfx = this.add.graphics().setDepth(2);

        this.ship = this.physics.add.sprite(400, 506, 'ship').setScale(1.4).setDepth(6);
        this.ship.setCollideWorldBounds(true);

        this.bullets = this.physics.add.group();
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            speed: { min: 90, max: 250 },
            scale: { start: 0.55, end: 0 },
            lifespan: 420,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(9);

        this.score = 0;
        this.hits = 0;
        this.totalTargets = 16;
        this.timeLeft = 15.0;
        this.lastShot = 0;
        this.manualControl = false;
        this.targets = [];

        //  HUD
        this.add.text(400, 26, 'Bonus Stage', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#fde047', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.add.text(400, 58, 'CHALLENGING STAGE  •  ZERO DANGER  •  NO ENEMY FIRE!', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
            color: '#4ade80', backgroundColor: '#0f172a', padding: { x: 12, y: 4 }
        }).setOrigin(0.5).setDepth(10);

        this.hitText = this.add.text(24, 22, 'HITS: 0 / 16', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setDepth(10);

        this.scoreText = this.add.text(776, 22, 'SCORE: 0  •  15.0s', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#facc15', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setOrigin(1, 0).setDepth(10);

        this.banner = this.add.text(400, 290, '', {
            fontFamily: 'Arial', fontSize: '32px', fontStyle: 'bold',
            color: '#fde047', stroke: '#000000', strokeThickness: 6
        }).setOrigin(0.5).setDepth(12).setAlpha(0);

        this.add.text(400, 568, 'Arrows / Mouse to aim  •  Hold Space / Click for rapid fire  •  Hit every flyer for PERFECT BONUS!', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);

        this.spawnBonusWave();
        this.fireTwinShot(0, this.ship.x, 380);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.input.on('pointerdown', (p) =>
        {
            if (p.y > 70)
            {
                this.manualControl = true;
                this.fireTwinShot(this.time.now);
            }
        });
    }

    spawnBonusWave ()
    {
        for (const t of this.targets) t.sprite.destroy();
        this.targets = [];
        this.hits = 0;
        this.timeLeft = 15.0;

        //  Two graceful synchronized figure-8 streams of golden bonus flyers (pre-staggered across screen!)
        for (let i = 0; i < this.totalTargets; i++)
        {
            const stream = i % 2;
            const key = stream === 0 ? 'target1' : 'target2';
            const sp = this.add.sprite(400, 220, key).setScale(0.8).setTint(stream === 0 ? 0xfde047 : 0xfb923c).setDepth(5);
            this.targets.push({
                sprite: sp,
                stream,
                phase: (i / this.totalTargets) * Math.PI * 2,
                alive: true
            });
        }
        this.updateHud();
    }

    fireTwinShot (time, x = this.ship.x, y = this.ship.y - 22)
    {
        this.lastShot = time;
        const b1 = this.bullets.create(x - 10, y, 'bullet').setScale(1.6).setTint(0xfde047);
        const b2 = this.bullets.create(x + 10, y, 'bullet').setScale(1.6).setTint(0x38bdf8);
        b1.setVelocityY(-620);
        b2.setVelocityY(-620);
    }

    showPopup (x, y, txt)
    {
        const t = this.add.text(x, y, txt, {
            fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold',
            color: '#fde047', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(11);
        this.tweens.add({ targets: t, y: y - 34, alpha: 0, duration: 650, onComplete: () => t.destroy() });
    }

    updateHud ()
    {
        this.hitText.setText(`HITS: ${this.hits} / ${this.totalTargets}`);
        this.scoreText.setText(`SCORE: ${this.score}  •  ${this.timeLeft.toFixed(1)}s`);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.stars.tilePositionY -= 65 * dt;
        this.timeLeft = Math.max(0, this.timeLeft - dt);

        if (this.cursors.left.isDown || this.cursors.right.isDown || this.spaceKey.isDown)
        {
            this.manualControl = true;
        }

        if (this.manualControl)
        {
            const vx = (this.cursors.right.isDown ? 380 : 0) - (this.cursors.left.isDown ? 380 : 0);
            this.ship.setVelocityX(vx);
            if (this.spaceKey.isDown && time - this.lastShot > 170)
            {
                this.fireTwinShot(time);
            }
        }
        else
        {
            const alive = this.targets.filter((t) => t.alive);
            const targetX = alive.length > 0 ? alive[0].sprite.x : 400 + Math.sin(time * 0.003) * 200;
            this.ship.x = Phaser.Math.Linear(this.ship.x, Phaser.Math.Clamp(targetX, 60, 740), 0.1);
            if (alive.length > 0 && time - this.lastShot > 360)
            {
                this.fireTwinShot(time);
            }
        }

        //  Draw sweeping golden figure-8 guide ribbon
        const g = this.ribbonGfx;
        g.clear();
        g.lineStyle(2, 0xfde047, 0.22);
        g.beginPath();
        for (let i = 0; i <= 72; i++)
        {
            const a = (i / 72) * Math.PI * 2;
            const rx = 400 + Math.sin(a) * 290;
            const ry = 250 + Math.sin(a * 2) * 110;
            if (i === 0) g.moveTo(rx, ry);
            else g.lineTo(rx, ry);
        }
        g.strokePath();

        //  Move golden targets smoothly along the Lissajous figure-8 loop
        for (const t of this.targets)
        {
            if (!t.alive) continue;
            const a = t.phase + time * 0.0014 * (t.stream === 0 ? 1 : -1);
            const nx = 400 + Math.sin(a) * 290;
            const ny = 250 + Math.sin(a * 2) * 110;
            const dx = nx - t.sprite.x;
            const dy = ny - t.sprite.y;
            t.sprite.setPosition(nx, ny);
            t.sprite.setRotation(Math.atan2(dy, dx) + Math.PI / 2);
        }

        //  Check bullet hits
        this.bullets.children.forEach((b) =>
        {
            if (b.y < -20) { b.destroy(); return; }
            for (const t of this.targets)
            {
                if (t.alive && Phaser.Math.Distance.Between(b.x, b.y, t.sprite.x, t.sprite.y) < 28)
                {
                    t.alive = false;
                    t.sprite.setVisible(false);
                    b.destroy();
                    this.hits++;
                    this.score += 200;
                    this.sparks.explode(16, t.sprite.x, t.sprite.y);
                    this.showPopup(t.sprite.x, t.sprite.y, '+200');
                    break;
                }
            }
        });

        this.updateHud();

        //  Complete round on Perfect Clear or timeout
        if ((this.hits === this.totalTargets || this.timeLeft <= 0) && this.banner.alpha === 0)
        {
            const perfect = this.hits === this.totalTargets;
            if (perfect) this.score += 5000;
            this.banner.setText(perfect ? 'PERFECT! +5000 BONUS' : `STAGE OVER — ${this.hits}/${this.totalTargets} HITS`).setAlpha(1).setScale(0.8);
            this.tweens.add({
                targets: this.banner,
                scale: 1.05,
                duration: 400,
                ease: 'Back.easeOut',
                yoyo: true,
                hold: 750,
                onComplete: () =>
                {
                    this.banner.setAlpha(0);
                    this.spawnBonusWave();
                }
            });
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b0e1e',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
