class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/starfield.png');
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
        this.load.image('baddie', 'assets/sprites/shmup-baddie.png');
        this.load.image('bullet', 'assets/sprites/bullet.png');
        this.load.image('pickup', 'assets/sprites/orb-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.bg = this.add.tileSprite(400, 300, 800, 600, 'bg');

        this.level = 3;
        this.maxLevel = 4;
        this.manualControl = false;
        this.lastFired = 0;

        this.ship = this.physics.add.sprite(135, 290, 'ship').setScale(1.8);
        this.bullets = this.physics.add.group();
        this.pickups = this.physics.add.group();
        this.enemies = this.physics.add.group();

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green' ],
            speed: { min: 60, max: 190 },
            scale: { start: 0.4, end: 0 },
            lifespan: 360,
            blendMode: 'ADD',
            emitting: false
        });

        this.levelNames = [ '', 'LV 1: SINGLE', 'LV 2: TWIN', 'LV 3: 3-WAY SPREAD', 'LV 4: 5-WAY NOVA' ];

        //  Spawn enemies on the right and an approaching 'P' pickup
        for (let i = 0; i < 5; i++)
        {
            const e = this.enemies.create(650 + (i % 2) * 65, 130 + i * 78, 'baddie').setScale(1.3);
            e.setData('baseY', e.y);
            e.setData('phase', i * 1.1);
        }

        this.spawnPickup(460, 290);

        //  Pre-fire spread volleys so multi-way fire is unmistakable immediately
        this.fireSpread(210, 290);
        this.fireSpread(340, 290);

        this.physics.add.overlap(this.ship, this.pickups, (ship, pickup) =>
        {
            this.sparks.explode(16, pickup.x, pickup.y);
            const label = pickup.getData('label');
            if (label) label.destroy();
            pickup.destroy();
            this.setLevel(Math.min(this.maxLevel, this.level + 1));
        });

        this.physics.add.overlap(this.bullets, this.enemies, (bullet, enemy) =>
        {
            this.sparks.explode(8, enemy.x, enemy.y);
            bullet.destroy();
            enemy.setTint(0xfacc15).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(70, () =>
            {
                if (enemy.active) enemy.clearTint();
            });
        });

        //  HUD
        this.add.text(400, 26, 'Weapon Power-Up Levels', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.hudGfx = this.add.graphics();
        this.levelText = this.add.text(260, 488, '', {
            fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold', color: '#facc15'
        }).setOrigin(0, 0.5);

        const upBtn = this.add.text(565, 488, '+ POWER UP', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold',
            color: '#0f172a', backgroundColor: '#4ade80', padding: { x: 10, y: 6 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        const resetBtn = this.add.text(695, 488, 'RESET (HIT)', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold',
            color: '#ffffff', backgroundColor: '#ef4444', padding: { x: 10, y: 6 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        upBtn.on('pointerdown', () => this.setLevel(this.level < this.maxLevel ? this.level + 1 : 1));
        resetBtn.on('pointerdown', () => this.triggerHitReset());

        this.add.text(400, 568, 'Arrow Keys to collect P pickups, 1–4 to switch weapon level, R to simulate hit reset', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.keyboard.on('keydown-ONE', () => this.setLevel(1));
        this.input.keyboard.on('keydown-TWO', () => this.setLevel(2));
        this.input.keyboard.on('keydown-THREE', () => this.setLevel(3));
        this.input.keyboard.on('keydown-FOUR', () => this.setLevel(4));
        this.input.keyboard.on('keydown-R', () => this.triggerHitReset());

        this.time.addEvent({
            delay: 2800,
            loop: true,
            callback: () =>
            {
                if (this.pickups.countActive(true) < 2)
                {
                    this.spawnPickup(760, Phaser.Math.Between(140, 390));
                }
            }
        });

        this.drawLevelHUD();
    }

    spawnPickup (x, y)
    {
        const p = this.pickups.create(x, y, 'pickup').setScale(1.45);
        p.setVelocityX(-125);
        const label = this.add.text(x, y, 'P', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5);
        p.setData('label', label);
    }

    setLevel (lvl)
    {
        this.level = lvl;
        this.drawLevelHUD();
    }

    triggerHitReset ()
    {
        this.cameras.main.shake(140, 0.008);
        this.ship.setTint(0xef4444).setTintMode(Phaser.TintModes.FILL);
        this.time.delayedCall(180, () => this.ship.clearTint());
        this.setLevel(1);
    }

    fireSpread (sx, sy)
    {
        const configs = {
            1: [ { dy: 0, angle: 0 } ],
            2: [ { dy: -11, angle: 0 }, { dy: 11, angle: 0 } ],
            3: [ { dy: 0, angle: -0.2 }, { dy: 0, angle: 0 }, { dy: 0, angle: 0.2 } ],
            4: [
                { dy: -12, angle: -0.32 }, { dy: -6, angle: -0.14 }, { dy: 0, angle: 0 },
                { dy: 6, angle: 0.14 }, { dy: 12, angle: 0.32 }
            ]
        };

        const pattern = configs[this.level];
        const colors = [ 0xffffff, 0x38bdf8, 0x4ade80, 0xfacc15, 0xf472b6 ];

        pattern.forEach((shot) =>
        {
            const b = this.bullets.create(sx, sy + shot.dy, 'bullet');
            b.setScale(1.65).setTint(colors[this.level]);
            b.rotation = shot.angle + Math.PI / 2;
            this.physics.velocityFromRotation(shot.angle, 560, b.body.velocity);
        });
    }

    drawLevelHUD ()
    {
        this.hudGfx.clear();
        this.hudGfx.fillStyle(0x0f172a, 0.85);
        this.hudGfx.fillRoundedRect(32, 464, 736, 48, 8);

        for (let i = 0; i < this.maxLevel; i++)
        {
            const lit = i < this.level;
            this.hudGfx.fillStyle(lit ? 0xfacc15 : 0x334155, 1);
            this.hudGfx.fillRoundedRect(52 + i * 48, 476, 38, 24, 5);
        }

        this.levelText.setText(this.levelNames[this.level]);
    }

    update (time)
    {
        this.bg.tilePositionX += 2;

        if (this.cursors.up.isDown || this.cursors.down.isDown || this.cursors.left.isDown || this.cursors.right.isDown)
        {
            this.manualControl = true;
        }

        if (this.manualControl)
        {
            let vx = (this.cursors.right.isDown ? 260 : 0) - (this.cursors.left.isDown ? 260 : 0);
            let vy = (this.cursors.down.isDown ? 260 : 0) - (this.cursors.up.isDown ? 260 : 0);
            this.ship.setVelocity(vx, vy);
        }
        else
        {
            //  Auto-demo tracks incoming P pickups cleanly
            let targetY = 290 + Math.sin(time * 0.002) * 70;
            this.pickups.children.forEach((p) => { targetY = p.y; });
            this.ship.y = Phaser.Math.Linear(this.ship.y, targetY, 0.06);
        }

        this.ship.x = Phaser.Math.Clamp(this.ship.x, 70, 320);
        this.ship.y = Phaser.Math.Clamp(this.ship.y, 90, 425);

        if (time - this.lastFired > 240)
        {
            this.lastFired = time;
            this.fireSpread(this.ship.x + 40, this.ship.y);
        }

        this.enemies.children.forEach((e) =>
        {
            e.y = e.getData('baseY') + Math.sin(time * 0.0024 + e.getData('phase')) * 32;
        });

        this.pickups.children.forEach((p) =>
        {
            const label = p.getData('label');
            if (label) label.setPosition(p.x, p.y);
            if (p.x < -30)
            {
                if (label) label.destroy();
                p.destroy();
            }
        });

        this.bullets.children.forEach((b) =>
        {
            if (b.x > 830 || b.y < 50 || b.y > 460) b.destroy();
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#090d1a',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
