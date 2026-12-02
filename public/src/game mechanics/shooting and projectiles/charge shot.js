class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('ship', 'assets/sprites/x2kship.png');
        this.load.image('baddie', 'assets/sprites/shmup-baddie.png');
        this.load.image('bullet', 'assets/sprites/bullet.png');
        this.load.image('orb', 'assets/sprites/shinyball.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.ship = this.physics.add.sprite(130, 290, 'ship').setScale(1.1);
        this.shots = this.physics.add.group();
        this.enemies = this.physics.add.group();

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'white' ],
            speed: { min: 80, max: 260 },
            scale: { start: 0.55, end: 0 },
            lifespan: 420,
            blendMode: 'ADD',
            emitting: false
        });

        this.gfx = this.add.graphics();
        this.charge = 0.55;
        this.charging = true;
        this.manualControl = false;

        this.spawnWave();

        //  Launch an initial full wave-cannon blast so the giant charged beam is visible immediately
        this.releaseShot(1, 310, 290);

        this.physics.add.overlap(this.shots, this.enemies, (shot, enemy) =>
        {
            const power = shot.getData('power');
            const pierce = shot.getData('pierce');
            this.sparks.explode(pierce ? 18 : 8, enemy.x, enemy.y);

            if (!pierce)
            {
                shot.destroy();
            }

            const hp = enemy.getData('hp') - power;
            if (hp <= 0)
            {
                enemy.destroy();
                if (this.enemies.countActive(true) === 0)
                {
                    this.time.delayedCall(600, () => this.spawnWave());
                }
            }
            else
            {
                enemy.setData('hp', hp);
                enemy.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
                this.time.delayedCall(80, () =>
                {
                    if (enemy.active) enemy.clearTint();
                });
            }
        });

        //  Header & Charge Meter HUD
        this.add.text(400, 26, 'Charge Shot', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.tierText = this.add.text(400, 466, 'CHARGING WAVE CANNON...', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#facc15', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5);

        this.add.text(400, 568, 'Up / Down to move, Tap Space / Click for quick shot, Hold & Release for Wave Cannon', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

        this.input.on('pointerdown', () =>
        {
            this.manualControl = true;
            this.charging = true;
            this.charge = 0;
        });

        this.input.on('pointerup', () =>
        {
            if (this.charging)
            {
                this.releaseShot(this.charge, this.ship.x + 48, this.ship.y);
                this.charging = false;
                this.charge = 0;
            }
        });
    }

    spawnWave ()
    {
        for (let i = 0; i < 4; i++)
        {
            const e = this.enemies.create(575 + i * 52, 290 + (i % 2 === 0 ? -42 : 42), 'baddie').setScale(1.45);
            e.setData('hp', 3);
            e.setData('baseY', e.y);
            e.setData('phase', i * 0.9);
        }
    }

    releaseShot (level, x, y)
    {
        if (level >= 0.85)
        {
            //  MAX Wave Cannon: huge glowing piercing plasma blast
            const beam = this.shots.create(x, y, 'orb').setScale(2.1, 1.35).setTint(0xfacc15);
            beam.setData('power', 5);
            beam.setData('pierce', true);
            beam.setData('isWave', true);
            beam.setVelocity(420, 0);
            this.cameras.main.shake(120, 0.006);
            this.sparks.explode(14, x, y);
        }
        else if (level >= 0.35)
        {
            const mid = this.shots.create(x, y, 'orb').setScale(1.2, 0.9).setTint(0x38bdf8);
            mid.setData('power', 2);
            mid.setData('pierce', false);
            mid.setVelocity(540, 0);
        }
        else
        {
            const pea = this.shots.create(x, y, 'bullet').setScale(1.6).setRotation(Math.PI / 2);
            pea.setData('power', 1);
            pea.setData('pierce', false);
            pea.setVelocity(620, 0);
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        if (this.cursors.up.isDown || this.cursors.down.isDown || Phaser.Input.Keyboard.JustDown(this.spaceKey))
        {
            this.manualControl = true;
        }

        if (this.manualControl)
        {
            let vy = 0;
            if (this.cursors.up.isDown) vy = -280;
            else if (this.cursors.down.isDown) vy = 280;
            this.ship.setVelocityY(vy);
            this.ship.y = Phaser.Math.Clamp(this.ship.y, 95, 425);

            if (Phaser.Input.Keyboard.JustDown(this.spaceKey))
            {
                this.charging = true;
                this.charge = 0;
            }
            if (this.charging)
            {
                this.charge = Math.min(1, this.charge + dt * 0.72);
            }
            if (Phaser.Input.Keyboard.JustUp(this.spaceKey) && this.charging)
            {
                this.releaseShot(this.charge, this.ship.x + 48, this.ship.y);
                this.charging = false;
                this.charge = 0;
            }
        }
        else
        {
            //  Auto-demo smoothly builds a full charge then releases a piercing wave cannon
            this.ship.y = 290 + Math.sin(time * 0.0018) * 55;
            this.charging = true;
            this.charge += dt * 0.52;
            if (this.charge >= 1)
            {
                this.releaseShot(1, this.ship.x + 52, this.ship.y);
                this.charge = 0;
            }
        }

        this.enemies.children.forEach((e) =>
        {
            e.y = e.getData('baseY') + Math.sin(time * 0.002 + e.getData('phase')) * 30;
        });

        this.gfx.clear();

        //  Draw plasma glow around active wave cannon blasts
        this.shots.children.forEach((s) =>
        {
            if (s.getData('isWave'))
            {
                this.gfx.fillStyle(0xfacc15, 0.28);
                this.gfx.fillEllipse(s.x - 16, s.y, 96, 44);
                this.gfx.fillStyle(0xffffff, 0.7);
                this.gfx.fillEllipse(s.x + 8, s.y, 44, 18);
            }
            if (s.x > 860) s.destroy();
        });

        //  Draw charging energy orb at ship nose
        if (this.charging && this.charge > 0.05)
        {
            const nx = this.ship.x + 48;
            const ny = this.ship.y;
            const r = 6 + this.charge * 22;
            const col = this.charge >= 0.85 ? 0xfacc15 : 0x38bdf8;
            this.gfx.fillStyle(col, 0.35);
            this.gfx.fillCircle(nx, ny, r * 1.45);
            this.gfx.fillStyle(0xffffff, 0.85);
            this.gfx.fillCircle(nx, ny, r * 0.55);
            this.gfx.lineStyle(2, col, 0.9);
            this.gfx.strokeCircle(nx, ny, r + Math.sin(time * 0.025) * 3);
        }

        //  Draw segmented Charge Meter bar
        const bx = 200;
        const by = 488;
        const bw = 400;
        const bh = 22;
        this.gfx.fillStyle(0x0f172a, 0.88);
        this.gfx.fillRoundedRect(bx - 4, by - 4, bw + 8, bh + 8, 6);
        const fillCol = this.charge >= 0.85 ? 0xfacc15 : (this.charge >= 0.35 ? 0x38bdf8 : 0x94a3b8);
        this.gfx.fillStyle(fillCol, 1);
        this.gfx.fillRoundedRect(bx, by, Math.max(4, bw * this.charge), bh, 4);
        this.gfx.lineStyle(2, 0x475569, 1);
        this.gfx.lineBetween(bx + bw * 0.35, by, bx + bw * 0.35, by + bh);
        this.gfx.lineBetween(bx + bw * 0.85, by, bx + bw * 0.85, by + bh);

        const pct = Math.round(this.charge * 100);
        if (this.charge >= 0.85) this.tierText.setText(`MAX WAVE CANNON READY! (${pct}%)`).setColor('#facc15');
        else if (this.charge >= 0.35) this.tierText.setText(`CHARGING LV 1 (${pct}%)`).setColor('#38bdf8');
        else this.tierText.setText(`CHARGE: ${pct}% — Hold fire to charge`).setColor('#cbd5e1');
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
