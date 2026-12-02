class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/deep-space.jpg');
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
        this.load.image('core', 'assets/sprites/orb-red.png');
        this.load.image('shot', 'assets/sprites/orb-blue.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.bg = this.add.tileSprite(400, 300, 800, 600, 'bg');

        this.add.text(400, 28, 'Weak Points', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Armored Boss Fortress on right with exposed glowing Core weak point
        this.bossX = 600;
        this.bossY = 305;
        this.bossHp = 200;
        this.bossMaxHp = 200;

        this.bossGfx = this.add.graphics();
        this.drawBossHull();

        this.core = this.add.image(568, this.bossY, 'core').setScale(2.5);
        this.core.enableFilters();
        this.core.filters.external.addGlow(0xff3344, 5, 0, 1, false, 10);

        this.add.text(642, 165, 'ARMOR\n(0 DMG)', {
            font: 'bold 13px Arial',
            fill: '#94a3b8',
            align: 'center'
        }).setOrigin(0.5);

        this.add.text(642, 445, 'ARMOR\n(0 DMG)', {
            font: 'bold 13px Arial',
            fill: '#94a3b8',
            align: 'center'
        }).setOrigin(0.5);

        this.add.text(496, this.bossY - 58, 'WEAK POINT\nCORE →', {
            font: 'bold 14px Arial',
            fill: '#fca5a5',
            align: 'right',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(1, 0.5);

        //  Boss Core HP bar
        this.hpGfx = this.add.graphics();
        this.hpLabel = this.add.text(400, 74, 'BOSS CORE HP: 200 / 200', {
            font: 'bold 15px Arial',
            fill: '#fca5a5',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.ship = this.add.image(135, 305, 'ship').setScale(1.85);
        this.shots = [];
        this.autoDemo = true;
        this.fireTimer = 0;

        this.coreSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'white' ],
            lifespan: 420,
            speed: { min: 100, max: 260 },
            scale: { start: 0.5, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });
        this.armorSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'white', 'blue' ],
            lifespan: 260,
            speed: { min: 80, max: 180 },
            angle: { min: 120, max: 240 },
            scale: { start: 0.3, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.on('pointermove', (p) =>
        {
            if (p.isDown || !this.autoDemo)
            {
                this.autoDemo = false;
                this.ship.y = Phaser.Math.Clamp(p.y, 145, 465);
            }
        });
        this.input.on('pointerdown', (p) =>
        {
            this.autoDemo = false;
            this.ship.y = Phaser.Math.Clamp(p.y, 145, 465);
            this.fireLaser();
        });
        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.fireLaser();
        });

        this.add.text(400, 566, 'Up/Down or Move Mouse to align ship  |  SPACE / Click: Fire  (Armor deflects with TINK; hit the glowing Core!)', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        //  Pre-seed shots so both armor deflection & core strike happen right around capture time
        this.fireLaser(355, 200);
        this.fireLaser(220, this.bossY);
        this.time.delayedCall(450, () =>
        {
            if (this.autoDemo)
            {
                this.fireLaser(420, this.bossY);
            }
        });
    }

    drawBossHull ()
    {
        const g = this.bossGfx;
        g.clear();
        //  Heavy metallic armor hull
        g.fillStyle(0x334155, 1);
        g.fillRoundedRect(545, 130, 170, 350, 14);
        g.lineStyle(4, 0x64748b, 1);
        g.strokeRoundedRect(545, 130, 170, 350, 14);

        //  Upper & lower armor plates with rivets
        g.fillStyle(0x475569, 1);
        g.fillRoundedRect(535, 142, 165, 118, 8);
        g.fillRoundedRect(535, 350, 165, 118, 8);
        g.lineStyle(2, 0x94a3b8, 0.8);
        g.strokeRoundedRect(535, 142, 165, 118, 8);
        g.strokeRoundedRect(535, 350, 165, 118, 8);

        //  Exposed recessed core bay
        g.fillStyle(0x0f172a, 1);
        g.fillRect(538, 266, 95, 78);
        g.lineStyle(3, 0xef4444, 0.9);
        g.strokeRect(538, 266, 95, 78);
    }

    fireLaser (startX = this.ship.x + 36, startY = this.ship.y)
    {
        const s = this.add.image(startX, startY, 'shot').setScale(1.1);
        this.shots.push(s);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.bg.tilePositionX += 1.2;

        //  Pulse weak-point core
        this.core.setScale(2.4 + Math.sin(time * 0.01) * 0.22);

        if (this.cursors.up.isDown)
        {
            this.autoDemo = false;
            this.ship.y = Phaser.Math.Clamp(this.ship.y - 260 * dt, 145, 465);
        }
        else if (this.cursors.down.isDown)
        {
            this.autoDemo = false;
            this.ship.y = Phaser.Math.Clamp(this.ship.y + 260 * dt, 145, 465);
        }
        else if (this.autoDemo)
        {
            //  Smoothly alternate between armored hull and center core
            this.ship.y = this.bossY + Math.sin(time * 0.0022) * 115;
            this.fireTimer += delta;
            if (this.fireTimer >= 340)
            {
                this.fireTimer = 0;
                this.fireLaser();
            }
        }

        for (let i = this.shots.length - 1; i >= 0; i--)
        {
            const s = this.shots[i];
            s.x += 520 * dt;

            const inCoreY = Math.abs(s.y - this.bossY) < 34;
            if (inCoreY && s.x >= 555)
            {
                //  WEAK POINT HIT!
                this.bossHp = Math.max(0, this.bossHp - 25);
                if (this.bossHp === 0)
                {
                    this.bossHp = this.bossMaxHp;
                }
                this.hpLabel.setText(`BOSS CORE HP: ${this.bossHp} / ${this.bossMaxHp}`);
                this.coreSparks.explode(20, this.core.x, this.core.y);
                this.core.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
                this.time.delayedCall(100, () => this.core.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));

                const ring = this.add.circle(this.core.x, this.core.y, 18).setStrokeStyle(4, 0xfacc15, 1);
                this.tweens.add({ targets: ring, scale: 3.1, alpha: 0, duration: 360, onComplete: () => ring.destroy() });

                const pop = this.add.text(this.core.x - 15, this.core.y - 36, 'CORE HIT! -25', {
                    font: 'bold 20px Arial',
                    fill: '#facc15',
                    stroke: '#000000',
                    strokeThickness: 4
                }).setOrigin(0.5);
                this.tweens.add({ targets: pop, y: pop.y - 38, alpha: 0, duration: 650, onComplete: () => pop.destroy() });

                s.destroy();
                this.shots.splice(i, 1);
            }
            else if (!inCoreY && s.x >= 532 && s.y >= 135 && s.y <= 475)
            {
                //  ARMOR DEFLECTION!
                this.armorSparks.explode(8, 532, s.y);
                const tink = this.add.text(516, s.y - 16, 'TINK! (0)', {
                    font: 'bold 15px Arial',
                    fill: '#cbd5e1',
                    stroke: '#000000',
                    strokeThickness: 3
                }).setOrigin(1, 0.5);
                this.tweens.add({ targets: tink, y: tink.y - 26, alpha: 0, duration: 520, onComplete: () => tink.destroy() });

                s.destroy();
                this.shots.splice(i, 1);
            }
            else if (s.x > 820)
            {
                s.destroy();
                this.shots.splice(i, 1);
            }
        }

        //  Draw Boss Core HP bar
        this.hpGfx.clear();
        this.hpGfx.fillStyle(0x0f172a, 0.9);
        this.hpGfx.fillRoundedRect(240, 90, 320, 16, 5);
        this.hpGfx.fillStyle(0xef4444, 1);
        this.hpGfx.fillRoundedRect(243, 93, 314 * (this.bossHp / this.bossMaxHp), 10, 4);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e2e',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
