class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/deep-space.jpg');
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
        this.load.image('baddie', 'assets/sprites/shmup-baddie.png');
        this.load.image('capsule', 'assets/sprites/orb-red.png');
        this.load.image('bullet', 'assets/sprites/bullet.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.bg = this.add.tileSprite(400, 300, 800, 600, 'bg');

        this.slots = [ 'SPEED', 'MISSILE', 'DOUBLE', 'LASER', 'OPTION', 'SHIELD' ];
        this.owned = { SPEED: 1, MISSILE: 0, DOUBLE: 1, LASER: 0, OPTION: 0, SHIELD: 0 };
        this.cursor = 3; //  Starts highlighted on LASER
        this.manualControl = false;
        this.lastFired = 0;

        this.ship = this.physics.add.sprite(155, 255, 'ship').setScale(1.8);
        this.bullets = this.physics.add.group();
        this.capsules = this.physics.add.group();
        this.enemies = this.physics.add.group();

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'blue' ],
            speed: { min: 60, max: 180 },
            scale: { start: 0.4, end: 0 },
            lifespan: 360,
            blendMode: 'ADD',
            emitting: false
        });

        this.fxGfx = this.add.graphics();
        this.barGfx = this.add.graphics();
        this.slotTexts = [];
        this.badgeTexts = [];

        //  Build clickable Gradius-style 6-slot Power-Up Selection Bar
        for (let i = 0; i < this.slots.length; i++)
        {
            const sx = 64 + i * 114;
            const zone = this.add.zone(sx + 52, 492, 104, 48).setInteractive({ useHandCursor: true });
            zone.on('pointerdown', () =>
            {
                if (this.cursor === i) this.activateUpgrade();
                else
                {
                    this.cursor = i;
                    this.drawBar();
                }
            });

            this.slotTexts.push(this.add.text(sx + 52, 488, this.slots[i], {
                fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold', color: '#e2e8f0'
            }).setOrigin(0.5));

            this.badgeTexts.push(this.add.text(sx + 52, 506, '', {
                fontFamily: 'Arial', fontSize: '11px', fontStyle: 'bold', color: '#4ade80'
            }).setOrigin(0.5));
        }

        //  Spawn enemies and drifting power capsules
        for (let i = 0; i < 4; i++)
        {
            const e = this.enemies.create(650 + (i % 2) * 55, 130 + i * 78, 'baddie').setScale(1.3);
            e.setData('baseY', e.y);
            e.setData('phase', i * 1.3);
        }

        this.spawnCapsule(445, 255);
        this.fireWeapons();

        this.physics.add.overlap(this.ship, this.capsules, (ship, cap) =>
        {
            this.sparks.explode(14, cap.x, cap.y);
            cap.destroy();
            this.cursor = (this.cursor + 1) % this.slots.length;
            this.statusText.setText(`CAPSULE! Cursor moved to [${this.slots[this.cursor]}] — Press E to buy`);
            this.drawBar();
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
        this.add.text(400, 26, 'Power-Up Selection Bar', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.statusText = this.add.text(400, 446, 'Collect capsules to move cursor — Press E or Click lit slot to buy', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
            color: '#facc15', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5);

        this.add.text(400, 568, 'Arrows to collect capsules, E / Enter (or Click slot) to activate selected upgrade', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.keyboard.on('keydown-E', () => this.activateUpgrade());
        this.input.keyboard.on('keydown-ENTER', () => this.activateUpgrade());

        this.time.addEvent({
            delay: 2200,
            loop: true,
            callback: () =>
            {
                if (this.capsules.countActive(true) < 2)
                {
                    this.spawnCapsule(760, Phaser.Math.Between(125, 375));
                }
            }
        });

        this.drawBar();
    }

    spawnCapsule (x, y)
    {
        const c = this.capsules.create(x, y, 'capsule').setScale(1.3).setTint(0xf97316);
        c.setVelocityX(-140);
    }

    activateUpgrade ()
    {
        if (this.cursor < 0) return;

        const name = this.slots[this.cursor];
        this.owned[name]++;
        this.sparks.explode(16, this.ship.x, this.ship.y);
        this.statusText.setText(`ACTIVATED ${name}! (x${this.owned[name]}) — Cursor reset`);
        this.cursor = -1;
        this.drawBar();
    }

    fireWeapons ()
    {
        const sx = this.ship.x + 38;
        const sy = this.ship.y;

        const b = this.bullets.create(sx, sy, 'bullet').setScale(1.6).setRotation(Math.PI / 2);
        b.setTint(this.owned.LASER > 0 ? 0x38bdf8 : 0xfacc15);
        if (this.owned.LASER > 0) b.setScale(1.6, 4.2);
        b.setVelocity(600, 0);

        if (this.owned.DOUBLE > 0)
        {
            const d = this.bullets.create(sx, sy - 8, 'bullet').setScale(1.4).setRotation(Math.PI / 4);
            d.setVelocity(480, -240);
        }

        if (this.owned.MISSILE > 0)
        {
            const m = this.bullets.create(sx - 10, sy + 14, 'capsule').setScale(0.7).setTint(0xfb7185);
            m.setVelocity(320, 180);
        }
    }

    drawBar ()
    {
        this.barGfx.clear();

        for (let i = 0; i < this.slots.length; i++)
        {
            const sx = 64 + i * 114;
            const sy = 468;
            const active = i === this.cursor;
            const count = this.owned[this.slots[i]];

            this.barGfx.fillStyle(active ? 0xf59e0b : 0x0f172a, active ? 1 : 0.9);
            this.barGfx.fillRoundedRect(sx, sy, 104, 48, 6);
            this.barGfx.lineStyle(2, active ? 0xfef08a : (count > 0 ? 0x4ade80 : 0x475569), 1);
            this.barGfx.strokeRoundedRect(sx, sy, 104, 48, 6);

            this.slotTexts[i].setColor(active ? '#0f172a' : '#e2e8f0');
            this.badgeTexts[i].setText(count > 0 ? `ON x${count}` : '');
            this.badgeTexts[i].setColor(active ? '#1e293b' : '#4ade80');
        }
    }

    update (time)
    {
        this.bg.tilePositionX += 1.8;

        if (this.cursors.up.isDown || this.cursors.down.isDown || this.cursors.left.isDown || this.cursors.right.isDown)
        {
            this.manualControl = true;
        }

        const speed = 220 + this.owned.SPEED * 55;
        if (this.manualControl)
        {
            const vx = (this.cursors.right.isDown ? speed : 0) - (this.cursors.left.isDown ? speed : 0);
            const vy = (this.cursors.down.isDown ? speed : 0) - (this.cursors.up.isDown ? speed : 0);
            this.ship.setVelocity(vx, vy);
        }
        else
        {
            let targetY = 255 + Math.sin(time * 0.002) * 75;
            this.capsules.children.forEach((c) => { targetY = c.y; });
            this.ship.y = Phaser.Math.Linear(this.ship.y, targetY, 0.07);
        }

        this.ship.x = Phaser.Math.Clamp(this.ship.x, 70, 380);
        this.ship.y = Phaser.Math.Clamp(this.ship.y, 90, 405);

        if (time - this.lastFired > 280)
        {
            this.lastFired = time;
            this.fireWeapons();
        }

        this.enemies.children.forEach((e) =>
        {
            e.y = e.getData('baseY') + Math.sin(time * 0.0022 + e.getData('phase')) * 30;
        });

        this.fxGfx.clear();
        if (this.owned.SHIELD > 0)
        {
            this.fxGfx.lineStyle(3, 0x38bdf8, 0.75);
            this.fxGfx.strokeCircle(this.ship.x + 8, this.ship.y, 44);
        }
        if (this.owned.OPTION > 0)
        {
            this.fxGfx.fillStyle(0xf59e0b, 0.9);
            this.fxGfx.fillCircle(this.ship.x - 42, this.ship.y - 30, 9);
        }

        this.capsules.children.forEach((c) => { if (c.x < -30) c.destroy(); });
        this.bullets.children.forEach((b) => { if (b.x > 820 || b.y < 40 || b.y > 440) b.destroy(); });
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
