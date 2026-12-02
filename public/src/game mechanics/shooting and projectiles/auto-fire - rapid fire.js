class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/nebula.jpg');
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
        this.load.image('baddie', 'assets/sprites/shmup-baddie.png');
        this.load.image('bullet', 'assets/sprites/bullet.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.bg = this.add.tileSprite(400, 300, 800, 600, 'bg');

        this.ship = this.physics.add.sprite(135, 300, 'ship').setScale(1.8);
        this.bullets = this.physics.add.group();
        this.enemies = this.physics.add.group();

        this.muzzle = this.add.particles(0, 0, 'flares', {
            frame: 'yellow',
            speed: { min: 40, max: 140 },
            scale: { start: 0.35, end: 0 },
            lifespan: 180,
            blendMode: 'ADD',
            emitting: false
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow' ],
            speed: { min: 70, max: 210 },
            scale: { start: 0.4, end: 0 },
            lifespan: 340,
            blendMode: 'ADD',
            emitting: false
        });

        this.autoFireSwitch = true;
        this.manualControl = false;
        this.lastFired = 0;
        this.shotsFired = 0;

        //  Target drones on the right absorbing the rapid stream
        for (let i = 0; i < 4; i++)
        {
            const e = this.enemies.create(650 + (i % 2) * 55, 165 + i * 90, 'baddie').setScale(1.4);
            e.setData('hp', 5);
            e.setData('baseY', e.y);
            e.setData('phase', i * 1.4);
        }

        //  Pre-populate a clean rapid-fire stream right at startup
        for (let i = 0; i < 5; i++)
        {
            this.spawnBullet(215 + i * 82, 300);
        }

        this.physics.add.overlap(this.bullets, this.enemies, (bullet, enemy) =>
        {
            this.sparks.explode(8, bullet.x, bullet.y);
            bullet.destroy();
            enemy.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(60, () =>
            {
                if (enemy.active) enemy.clearTint();
            });

            const hp = enemy.getData('hp') - 1;
            if (hp <= 0)
            {
                this.sparks.explode(16, enemy.x, enemy.y);
                enemy.setData('hp', 5);
                enemy.x = 760;
            }
            else
            {
                enemy.setData('hp', hp);
            }
        });

        //  Header & tactile rapid-fire HUD
        this.add.text(400, 26, 'Auto-Fire / Rapid Fire', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.hudBox = this.add.graphics();
        this.buttonLabel = this.add.text(112, 496, 'HOLDING FIRE', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold', color: '#ffffff'
        }).setOrigin(0.5);

        this.rateText = this.add.text(308, 496, 'RATE: 11 / sec  (RAPID)', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold', color: '#facc15'
        }).setOrigin(0.5);

        this.switchBtn = this.add.text(628, 496, 'AUTO-FIRE SWITCH: ON', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
            color: '#0f172a', backgroundColor: '#4ade80', padding: { x: 14, y: 8 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        this.switchBtn.on('pointerdown', (pointer, lx, ly, event) =>
        {
            event.stopPropagation();
            this.toggleAutoSwitch();
        });

        this.add.text(400, 568, 'Up / Down to fly, Hold Space or Click for rapid fire, A to toggle Auto-Fire switch', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.input.keyboard.on('keydown-A', () => this.toggleAutoSwitch());
        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.manualControl = true;
            if (!this.autoFireSwitch) this.tryFire(this.time.now);
        });

        this.input.on('pointerdown', () =>
        {
            this.manualControl = true;
            if (!this.autoFireSwitch) this.tryFire(this.time.now);
        });
    }

    toggleAutoSwitch ()
    {
        this.autoFireSwitch = !this.autoFireSwitch;
        this.switchBtn.setText(`AUTO-FIRE SWITCH: ${this.autoFireSwitch ? 'ON' : 'OFF'}`);
        this.switchBtn.setBackgroundColor(this.autoFireSwitch ? '#4ade80' : '#475569');
        this.switchBtn.setColor(this.autoFireSwitch ? '#0f172a' : '#f8fafc');
    }

    spawnBullet (x, y)
    {
        const b = this.bullets.create(x, y, 'bullet');
        b.setScale(1.7).setRotation(Math.PI / 2).setTint(0x38bdf8);
        b.setVelocity(680, 0);
    }

    tryFire (time)
    {
        const cooldown = this.autoFireSwitch ? 90 : 120;
        if (time - this.lastFired < cooldown) return;

        this.lastFired = time;
        this.shotsFired++;
        this.spawnBullet(this.ship.x + 42, this.ship.y);
        this.muzzle.explode(4, this.ship.x + 42, this.ship.y);
    }

    update (time)
    {
        this.bg.tilePositionX += 2.2;

        if (this.cursors.up.isDown || this.cursors.down.isDown)
        {
            this.manualControl = true;
        }

        if (this.manualControl)
        {
            let vy = 0;
            if (this.cursors.up.isDown) vy = -300;
            else if (this.cursors.down.isDown) vy = 300;
            this.ship.setVelocityY(vy);
            this.ship.y = Phaser.Math.Clamp(this.ship.y, 90, 435);
        }
        else
        {
            this.ship.y = 290 + Math.sin(time * 0.0022) * 115;
        }

        //  Enemies drift back into firing lane and weave gently
        this.enemies.children.forEach((e) =>
        {
            if (e.x > 645) e.x -= 2;
            e.y = e.getData('baseY') + Math.sin(time * 0.0025 + e.getData('phase')) * 36;
        });

        const holding = this.manualControl
            ? (this.spaceKey.isDown || this.input.activePointer.isDown)
            : true;

        if (this.autoFireSwitch && holding)
        {
            this.tryFire(time);
        }

        //  Draw fire-button indicator panel
        this.hudBox.clear();
        this.hudBox.fillStyle(0x0f172a, 0.85);
        this.hudBox.fillRoundedRect(32, 472, 736, 48, 8);
        this.hudBox.fillStyle(holding ? 0xef4444 : 0x334155, 1);
        this.hudBox.fillRoundedRect(46, 481, 132, 30, 6);

        this.buttonLabel.setText(holding ? (this.autoFireSwitch ? 'HOLD: RAPID' : 'TAP ONLY') : 'RELEASED');
        this.rateText.setText(this.autoFireSwitch ? 'RATE: 11 shots/sec (HOLD)' : 'RATE: 1 shot per tap (MANUAL)');

        this.bullets.children.forEach((b) =>
        {
            if (b.x > 820) b.destroy();
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b0d1f',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
