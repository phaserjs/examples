class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.image('ship', 'assets/sprites/plane.png');
        this.load.image('bullet', 'assets/sprites/bullet.png');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.magSize = 6;
        this.ammo = 0; //  Start just emptied after a volley so mid-flight rounds & reload bar show together
        this.reloading = true;
        this.reloadProgress = 0.25;
        this.reloadDuration = 1.9;
        this.manualControl = false;
        this.lastAutoShot = 0;
        this.casings = [
            { x: 122, y: 278, vx: -55, vy: -40, life: 0.9 },
            { x: 108, y: 298, vx: -70, vy: 20, life: 0.75 }
        ];

        this.shooter = this.physics.add.sprite(135, 275, 'ship').setScale(1.45);
        this.bullets = this.physics.add.group();
        this.targets = this.physics.add.group();
        this.hudGfx = this.add.graphics().setDepth(8);
        this.shellGfx = this.add.graphics().setDepth(6);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red' ],
            speed: { min: 50, max: 160 },
            scale: { start: 0.28, end: 0 },
            lifespan: 220,
            blendMode: 'ADD',
            emitting: false
        });

        for (let i = 0; i < 4; i++)
        {
            const t = this.targets.create(650 + (i % 2) * 55, 145 + i * 78, 'ufo').setScale(2.0);
            t.setData('baseY', t.y);
            t.setData('phase', i * 1.4);
        }

        //  Pre-spawn 3 rounds already flying mid-screen toward the targets
        for (let i = 0; i < 3; i++)
        {
            const b = this.bullets.create(240 + i * 115, 255 + i * 18, 'bullet');
            b.setScale(2.0).setRotation(Math.PI / 2).setTint(0xfacc15).setVelocity(340, 0);
        }

        this.physics.add.overlap(this.bullets, this.targets, (bullet, target) =>
        {
            this.sparks.explode(12, target.x, target.y);
            bullet.destroy();
            target.setTint(0xfacc15).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(90, () => target.clearTint());
        });

        //  HUD
        this.add.text(400, 26, 'Ammo & Reloading', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.stateText = this.add.text(215, 488, 'READY TO FIRE', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold', color: '#38bdf8'
        }).setOrigin(0.5).setDepth(9);

        this.ammoText = this.add.text(535, 470, 'MAGAZINE: 2 / 6', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold', color: '#facc15'
        }).setOrigin(0.5).setDepth(9);

        const reloadBtn = this.add.text(702, 488, 'RELOAD [R]', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold',
            color: '#0f172a', backgroundColor: '#38bdf8', padding: { x: 10, y: 7 }
        }).setOrigin(0.5).setDepth(9).setInteractive({ useHandCursor: true });

        reloadBtn.on('pointerdown', (p, lx, ly, event) =>
        {
            event.stopPropagation();
            this.manualControl = true;
            this.startReload();
        });

        this.add.text(400, 568, 'Up / Down to aim, Click or Space to shoot (6-round mag), R to reload early', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.keyboard.on('keydown-SPACE', () => { this.manualControl = true; this.fireRound(); });
        this.input.keyboard.on('keydown-R', () => { this.manualControl = true; this.startReload(); });
        this.input.on('pointerdown', () => { this.manualControl = true; this.fireRound(); });
    }

    fireRound ()
    {
        if (this.reloading) return;

        if (this.ammo <= 0)
        {
            this.startReload();
            return;
        }

        this.ammo--;
        const b = this.bullets.create(this.shooter.x + 44, this.shooter.y, 'bullet');
        b.setScale(1.8).setRotation(Math.PI / 2).setTint(0xfacc15);
        b.setVelocity(640, 0);

        //  Eject a spinning brass shell casing with gravity
        this.casings.push({
            x: this.shooter.x - 4,
            y: this.shooter.y - 6,
            vx: Phaser.Math.FloatBetween(-95, -40),
            vy: Phaser.Math.FloatBetween(-160, -100),
            life: 1
        });

        this.sparks.explode(4, this.shooter.x + 44, this.shooter.y);

        if (this.ammo === 0)
        {
            this.startReload();
        }
    }

    startReload ()
    {
        if (this.reloading || this.ammo === this.magSize) return;
        this.reloading = true;
        this.reloadProgress = 0;
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        if (this.cursors.up.isDown || this.cursors.down.isDown)
        {
            this.manualControl = true;
        }

        if (this.manualControl)
        {
            const vy = (this.cursors.down.isDown ? 260 : 0) - (this.cursors.up.isDown ? 260 : 0);
            this.shooter.setVelocityY(vy);
            this.shooter.y = Phaser.Math.Clamp(this.shooter.y, 95, 415);
        }
        else
        {
            this.shooter.y = 270 + Math.sin(time * 0.002) * 85;
            if (!this.reloading && time - this.lastAutoShot > 240)
            {
                this.lastAutoShot = time;
                this.fireRound();
            }
        }

        if (this.reloading)
        {
            this.reloadProgress += dt / this.reloadDuration;
            if (this.reloadProgress >= 1)
            {
                this.reloading = false;
                this.reloadProgress = 0;
                this.ammo = this.magSize;
            }
        }

        this.targets.children.forEach((t) =>
        {
            t.y = t.getData('baseY') + Math.sin(time * 0.002 + t.getData('phase')) * 30;
        });

        //  Animate ejected brass shell casings
        this.shellGfx.clear();
        for (let i = this.casings.length - 1; i >= 0; i--)
        {
            const c = this.casings[i];
            c.vy += 460 * dt;
            c.x += c.vx * dt;
            c.y += c.vy * dt;
            c.life -= dt * 1.1;

            if (c.life <= 0 || c.y > 450)
            {
                this.casings.splice(i, 1);
            }
            else
            {
                this.shellGfx.fillStyle(0xfacc15, c.life);
                this.shellGfx.fillRect(c.x, c.y, 7, 4);
            }
        }

        //  Draw Magazine & Reload Bar HUD
        this.hudGfx.clear();
        this.hudGfx.fillStyle(0x0f172a, 0.88);
        this.hudGfx.fillRoundedRect(40, 454, 720, 68, 8);

        //  Reload progress bar on the left half of HUD
        this.hudGfx.fillStyle(0x1e293b, 1);
        this.hudGfx.fillRoundedRect(64, 474, 300, 28, 6);
        if (this.reloading)
        {
            this.hudGfx.fillStyle(0x38bdf8, 1);
            this.hudGfx.fillRoundedRect(64, 474, 300 * this.reloadProgress, 28, 6);
            this.stateText.setText(`RELOADING... ${Math.round(this.reloadProgress * 100)}%`).setColor('#ffffff');
        }
        else
        {
            this.stateText.setText(this.ammo <= 2 ? 'LOW AMMO!' : 'READY TO FIRE').setColor(this.ammo <= 2 ? '#fb7185' : '#4ade80');
        }

        //  6 individual brass cartridge slots
        const shownRounds = this.reloading ? Math.floor(this.reloadProgress * this.magSize) : this.ammo;
        this.ammoText.setText(`MAGAZINE: ${shownRounds} / ${this.magSize}`);
        for (let i = 0; i < this.magSize; i++)
        {
            const rx = 445 + i * 32;
            const loaded = i < shownRounds;
            this.hudGfx.fillStyle(loaded ? 0xfacc15 : 0x334155, 1);
            this.hudGfx.fillRoundedRect(rx, 484, 18, 28, 4);
            if (loaded)
            {
                this.hudGfx.fillStyle(0xf97316, 1);
                this.hudGfx.fillRect(rx + 4, 480, 10, 6);
            }
        }

        this.bullets.children.forEach((b) => { if (b.x > 820) b.destroy(); });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#131126',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
