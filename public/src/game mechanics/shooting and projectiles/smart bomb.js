class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('ship', 'assets/sprites/xenon2_ship.png');
        this.load.image('alien', 'assets/sprites/space-baddie.png');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.image('shot', 'assets/sprites/orb-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.waveGfx = this.add.graphics().setDepth(8);
        this.ship = this.physics.add.sprite(400, 480, 'ship').setDepth(6);
        this.enemies = this.physics.add.group();
        this.enemyBullets = this.physics.add.group();

        this.booms = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            speed: { min: 70, max: 260 },
            scale: { start: 0.6, end: 0 },
            lifespan: 520,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(9);

        this.bombs = 3;
        this.clearedTotal = 0;
        this.shockwave = { active: false, radius: 0, x: 400, y: 480 };
        this.manualControl = false;

        this.spawnSwarm();

        //  HUD
        this.add.text(400, 26, 'Smart Bomb', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(12);

        this.bombText = this.add.text(24, 24, 'BOMBS: ● ● ●', {
            fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold',
            color: '#facc15', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setDepth(12);

        this.bannerText = this.add.text(400, 290, '', {
            fontFamily: 'Arial', fontSize: '28px', fontStyle: 'bold',
            color: '#fef08a', stroke: '#000000', strokeThickness: 5
        }).setOrigin(0.5).setDepth(12).setAlpha(0);

        const triggerBtn = this.add.text(776, 24, 'DETONATE [B]', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
            color: '#ffffff', backgroundColor: '#dc2626', padding: { x: 12, y: 6 }
        }).setOrigin(1, 0).setDepth(12).setInteractive({ useHandCursor: true });

        triggerBtn.on('pointerdown', (p, lx, ly, event) =>
        {
            event.stopPropagation();
            this.manualControl = true;
            this.detonateSmartBomb();
        });

        this.add.text(400, 568, 'Press Space / B or Click to unleash a screen-clearing Smart Bomb shockwave', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(12);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.keyboard.on('keydown-B', () => { this.manualControl = true; this.detonateSmartBomb(); });
        this.input.keyboard.on('keydown-SPACE', () => { this.manualControl = true; this.detonateSmartBomb(); });
        this.input.on('pointerdown', () => { this.manualControl = true; this.detonateSmartBomb(); });

        //  Auto-demo detonates early so the expanding golden shockwave ring & chain explosions shine
        this.time.delayedCall(200, () =>
        {
            if (!this.manualControl) this.detonateSmartBomb();
        });

        //  Periodic wave respawner & auto-demo loop
        this.time.addEvent({
            delay: 3200,
            loop: true,
            callback: () =>
            {
                if (this.enemies.countActive(true) < 5)
                {
                    this.spawnSwarm();
                }
                if (this.bombs === 0)
                {
                    this.bombs = 3;
                    this.updateBombHUD();
                }
                if (!this.manualControl)
                {
                    this.time.delayedCall(1200, () =>
                    {
                        if (!this.manualControl) this.detonateSmartBomb();
                    });
                }
            }
        });
    }

    spawnSwarm ()
    {
        for (let i = 0; i < 14; i++)
        {
            const key = i % 3 === 0 ? 'ufo' : 'alien';
            const ex = Phaser.Math.Between(95, 705);
            const ey = Phaser.Math.Between(95, 350);
            const enemy = this.enemies.create(ex, ey, key).setScale(key === 'ufo' ? 1.8 : 2.2);
            enemy.setVelocity(Phaser.Math.Between(-65, 65), Phaser.Math.Between(18, 48));
            enemy.setCollideWorldBounds(true).setBounce(1);
        }

        for (let i = 0; i < 10; i++)
        {
            const b = this.enemyBullets.create(
                Phaser.Math.Between(120, 680),
                Phaser.Math.Between(150, 390),
                'shot'
            ).setScale(0.7);
            b.setVelocity(Phaser.Math.Between(-50, 50), Phaser.Math.Between(70, 140));
        }
    }

    detonateSmartBomb ()
    {
        if (this.bombs <= 0 || this.shockwave.active) return;

        this.bombs--;
        this.updateBombHUD();

        this.shockwave.active = true;
        this.shockwave.radius = 20;
        this.shockwave.x = this.ship.x;
        this.shockwave.y = this.ship.y;

        this.cameras.main.flash(260, 255, 240, 160, false);
        this.cameras.main.shake(260, 0.014);

        this.bannerText.setText('SMART BOMB! SCREEN CLEARED').setAlpha(1).setScale(0.9);
        this.tweens.killTweensOf(this.bannerText);
        this.tweens.add({
            targets: this.bannerText,
            scale: 1.08,
            alpha: 0,
            duration: 1200,
            ease: 'Cubic.Out'
        });
    }

    updateBombHUD ()
    {
        const icons = '● '.repeat(this.bombs) + '○ '.repeat(3 - this.bombs);
        this.bombText.setText(`BOMBS: ${icons.trim()}`);
    }

    update (time, delta)
    {
        if (this.cursors.left.isDown || this.cursors.right.isDown)
        {
            this.manualControl = true;
        }

        if (this.manualControl)
        {
            let vx = (this.cursors.right.isDown ? 300 : 0) - (this.cursors.left.isDown ? 300 : 0);
            this.ship.setVelocityX(vx);
            this.ship.x = Phaser.Math.Clamp(this.ship.x, 60, 740);
        }

        this.waveGfx.clear();

        if (this.shockwave.active)
        {
            this.shockwave.radius += delta * 0.44;
            const r = this.shockwave.radius;
            const alpha = Phaser.Math.Clamp(1 - r / 780, 0, 1);

            //  Expanding golden shockwave ring wipes every enemy and bullet it touches
            this.waveGfx.lineStyle(14, 0xfacc15, alpha * 0.95);
            this.waveGfx.strokeCircle(this.shockwave.x, this.shockwave.y, r);
            this.waveGfx.lineStyle(5, 0xffffff, alpha);
            this.waveGfx.strokeCircle(this.shockwave.x, this.shockwave.y, Math.max(4, r - 12));
            this.waveGfx.fillStyle(0xfacc15, alpha * 0.16);
            this.waveGfx.fillCircle(this.shockwave.x, this.shockwave.y, r);

            this.enemies.children.forEach((e) =>
            {
                if (Phaser.Math.Distance.Between(this.shockwave.x, this.shockwave.y, e.x, e.y) <= r)
                {
                    this.booms.explode(14, e.x, e.y);
                    e.destroy();
                }
            });

            this.enemyBullets.children.forEach((b) =>
            {
                if (Phaser.Math.Distance.Between(this.shockwave.x, this.shockwave.y, b.x, b.y) <= r)
                {
                    this.booms.explode(5, b.x, b.y);
                    b.destroy();
                }
            });

            if (r > 780)
            {
                this.shockwave.active = false;
            }
        }

        this.enemyBullets.children.forEach((b) =>
        {
            if (b.y > 560) b.y = 90;
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120a24',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
