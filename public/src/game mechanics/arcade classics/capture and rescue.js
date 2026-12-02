class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('stars', 'assets/skies/starfield.png');
        this.load.image('boss', 'assets/sprites/bsquadron3.png');
        this.load.image('ship', 'assets/sprites/xenon2_ship.png');
        this.load.image('bullet', 'assets/sprites/bullet.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.stars = this.add.tileSprite(400, 300, 800, 600, 'stars').setAlpha(0.4);
        this.beamGfx = this.add.graphics().setDepth(3);
        this.hpGfx = this.add.graphics().setDepth(9);

        this.boss = this.physics.add.sprite(400, 165, 'boss').setScale(1.25).setFlipY(true).setTint(0x38bdf8).setDepth(5);
        this.capturedShip = this.add.sprite(400, 445, 'ship').setScale(1.3).setDepth(6);
        this.playerShip = this.physics.add.sprite(240, 505, 'ship').setScale(1.3).setDepth(6);
        this.wingman = this.add.sprite(288, 505, 'ship').setScale(1.3).setDepth(6).setVisible(false);

        this.bullets = this.physics.add.group();
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow', 'white' ],
            speed: { min: 70, max: 220 },
            scale: { start: 0.45, end: 0 },
            lifespan: 380,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(8);

        this.phase = 'BEAMING'; //  BEAMING -> CAPTURED -> RESCUING -> DUAL
        this.phaseTime = 0.6;
        this.bossMaxHp = 3;
        this.bossHp = this.bossMaxHp;
        this.dualMode = false;
        this.manualControl = false;
        this.lastShot = 0;
        this.rescueTween = null;

        //  HUD
        this.add.text(400, 26, 'Capture and Rescue', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.stateText = this.add.text(24, 22, 'PHASE: TRACTOR BEAM!', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setDepth(10);

        this.cycleBtn = this.add.text(776, 22, 'REPLAY CAPTURE [R]', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
            color: '#facc15', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true });

        this.cycleBtn.on('pointerdown', () => this.resetCycle());

        this.callout = this.add.text(400, 86, 'BOSS CAPTURES YOUR FIGHTER — SHOOT THE BOSS TO FREE IT!', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#7dd3fc', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);

        this.add.text(400, 568, 'Arrows / WASD / Mouse to steer  •  Space / Click to shoot Boss & rescue for DUAL FIGHTER', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);

        //  Pass (sprite, group) so callback receives (boss, bullet) in the exact expected order
        this.physics.add.overlap(this.boss, this.bullets, (boss, bullet) =>
        {
            bullet.destroy();
            if (!boss.active || this.phase === 'RESCUING' || this.phase === 'DUAL')
            {
                return;
            }

            this.sparks.explode(12, boss.x, boss.y);
            boss.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(90, () =>
            {
                if (boss.active)
                {
                    boss.setTint(0x38bdf8).setTintMode(Phaser.TintModes.MULTIPLY);
                }
            });

            this.bossHp--;
            if (this.bossHp <= 0)
            {
                this.triggerRescue();
            }
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('A,D');
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.input.keyboard.on('keydown-R', () => this.resetCycle());

        this.input.on('pointermove', (p) =>
        {
            if (p.isDown && p.y > 70)
            {
                this.manualControl = true;
                this.playerShip.x = Phaser.Math.Clamp(p.x, 55, this.dualMode ? 695 : 745);
            }
        });

        this.input.on('pointerdown', (p) =>
        {
            if (p.y > 70)
            {
                this.manualControl = true;
                this.playerShip.x = Phaser.Math.Clamp(p.x, 55, this.dualMode ? 695 : 745);
                this.fireShot(this.time.now);
            }
        });
    }

    resetCycle ()
    {
        if (this.rescueTween)
        {
            this.rescueTween.stop();
            this.rescueTween = null;
        }

        this.bullets.clear(true, true);

        this.phase = 'BEAMING';
        this.phaseTime = 0;
        this.bossHp = this.bossMaxHp;
        this.dualMode = false;

        this.boss.setActive(true).setVisible(true).setPosition(400, 165);
        this.boss.setTint(0x38bdf8).setTintMode(Phaser.TintModes.MULTIPLY);
        this.boss.body.enable = true;

        this.capturedShip.setVisible(true).setPosition(400, 480).setRotation(0).clearTint();
        this.wingman.setVisible(false);
        this.playerShip.setPosition(230, 505).setVelocity(0, 0);

        this.stateText.setText('PHASE: TRACTOR BEAM!').setColor('#38bdf8');
        this.callout.setText('BOSS CAPTURES YOUR FIGHTER — SHOOT THE BOSS TO FREE IT!').setColor('#7dd3fc');
    }

    triggerRescue ()
    {
        this.phase = 'RESCUING';
        this.phaseTime = 0;
        this.sparks.explode(34, this.boss.x, this.boss.y);
        this.cameras.main.shake(140, 0.008);

        //  Disable instead of destroy so pressing [R] can cleanly revive the Boss
        this.boss.setActive(false).setVisible(false);
        this.boss.body.enable = false;

        this.capturedShip.clearTint();
        this.stateText.setText('PHASE: FIGHTER RESCUED!').setColor('#4ade80');
        this.callout.setText('SHIP FREED! DOCKING FOR DUAL FIGHTER!').setColor('#4ade80');

        const startX = this.capturedShip.x;
        const startY = this.capturedShip.y;
        const startAngle = this.capturedShip.angle;

        //  Dynamically track the live playerShip position as the freed fighter swoops down to dock!
        this.rescueTween = this.tweens.addCounter({
            from: 0,
            to: 1,
            duration: 950,
            ease: 'Sine.easeInOut',
            onUpdate: (tween) =>
            {
                const t = tween.getValue();
                const targetX = this.playerShip.x + 48;
                const targetY = this.playerShip.y;
                this.capturedShip.x = Phaser.Math.Linear(startX, targetX, t);
                this.capturedShip.y = Phaser.Math.Linear(startY, targetY, t);
                this.capturedShip.angle = startAngle + t * 360;
            },
            onComplete: () =>
            {
                this.rescueTween = null;
                this.phase = 'DUAL';
                this.phaseTime = 0;
                this.dualMode = true;
                this.capturedShip.setVisible(false);
                this.wingman.setVisible(true).setPosition(this.playerShip.x + 48, this.playerShip.y);
                this.sparks.explode(20, this.wingman.x, this.wingman.y);
                this.stateText.setText('PHASE: DUAL FIGHTER!').setColor('#facc15');
                this.callout.setText('DUAL FIGHTER ACTIVE — TWIN PARALLEL LASERS!  (Press R to replay)').setColor('#facc15');
            }
        });
    }

    fireShot (time)
    {
        this.lastShot = time;
        const b1 = this.bullets.create(this.playerShip.x, this.playerShip.y - 24, 'bullet').setScale(1.7).setTint(0xfacc15);
        b1.setVelocityY(-540);

        if (this.dualMode)
        {
            const b2 = this.bullets.create(this.wingman.x, this.wingman.y - 24, 'bullet').setScale(1.7).setTint(0x4ade80);
            b2.setVelocityY(-540);
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.phaseTime += dt;
        this.stars.tilePositionY -= 32 * dt;

        const left = this.cursors.left.isDown || this.wasd.A.isDown;
        const right = this.cursors.right.isDown || this.wasd.D.isDown;

        if (left || right || this.spaceKey.isDown)
        {
            this.manualControl = true;
        }

        if (this.manualControl)
        {
            const vx = (right ? 340 : 0) - (left ? 340 : 0);
            this.playerShip.setVelocityX(vx);
            this.playerShip.x = Phaser.Math.Clamp(this.playerShip.x, 55, this.dualMode ? 695 : 745);
            if (this.spaceKey.isDown && time - this.lastShot > 220)
            {
                this.fireShot(time);
            }
        }
        else
        {
            const goalX = this.phase === 'CAPTURED' ? this.boss.x : 220 + Math.sin(time * 0.002) * 100;
            this.playerShip.x = Phaser.Math.Linear(this.playerShip.x, goalX, 0.06);
            if ((this.phase === 'CAPTURED' || this.phase === 'DUAL') && time - this.lastShot > 460)
            {
                this.fireShot(time);
            }
        }

        if (this.dualMode)
        {
            this.wingman.setPosition(this.playerShip.x + 48, this.playerShip.y);
        }

        this.beamGfx.clear();
        this.hpGfx.clear();

        //  Draw Boss HP pips while Boss is active
        if (this.boss.active && this.boss.visible)
        {
            const pipW = 16;
            const gap = 5;
            const totalW = this.bossMaxHp * pipW + (this.bossMaxHp - 1) * gap;
            const startX = this.boss.x - totalW / 2;
            const py = this.boss.y - 36;

            for (let i = 0; i < this.bossMaxHp; i++)
            {
                this.hpGfx.fillStyle(i < this.bossHp ? 0x38bdf8 : 0x1e293b, 0.95);
                this.hpGfx.fillRoundedRect(startX + i * (pipW + gap), py, pipW, 6, 2);
                this.hpGfx.lineStyle(1, 0xe0f2fe, 0.6);
                this.hpGfx.strokeRoundedRect(startX + i * (pipW + gap), py, pipW, 6, 2);
            }
        }

        if (this.phase === 'BEAMING')
        {
            const p = Phaser.Math.Clamp(this.phaseTime / 2.4, 0, 1);
            //  Draw iconic animated Galaga tractor beam cone
            this.beamGfx.fillStyle(0x0ea5e9, 0.24);
            this.beamGfx.beginPath();
            this.beamGfx.moveTo(this.boss.x - 16, this.boss.y + 24);
            this.beamGfx.lineTo(this.boss.x + 16, this.boss.y + 24);
            this.beamGfx.lineTo(this.boss.x + 92, 510);
            this.beamGfx.lineTo(this.boss.x - 92, 510);
            this.beamGfx.closePath();
            this.beamGfx.fillPath();

            for (let i = 0; i < 8; i++)
            {
                const ry = ((time * 0.16 + i * 44) % 310);
                const w = 18 + (ry / 310) * 74;
                this.beamGfx.lineStyle(3, i % 2 === 0 ? 0x38bdf8 : 0xe0f2fe, 0.72);
                this.beamGfx.lineBetween(this.boss.x - w, this.boss.y + 26 + ry, this.boss.x + w, this.boss.y + 26 + ry);
            }

            this.capturedShip.x = this.boss.x + Math.sin(time * 0.015) * 8;
            this.capturedShip.y = Phaser.Math.Linear(480, this.boss.y - 52, p);
            this.capturedShip.rotation = time * 0.008;

            if (p >= 1)
            {
                this.phase = 'CAPTURED';
                this.phaseTime = 0;
                this.capturedShip.setRotation(0).setTint(0xff4d6d);
                this.stateText.setText('PHASE: SHIP CAPTURED!').setColor('#fb7185');
                this.callout.setText('FIGHTER HELD CAPTIVE — BLAST THE BOSS TO RESCUE IT!').setColor('#fb7185');
            }
        }
        else if (this.phase === 'CAPTURED')
        {
            this.boss.x = 400 + Math.sin(this.phaseTime * 1.9) * 165;
            this.capturedShip.setPosition(this.boss.x, this.boss.y - 54);
        }
        else if (this.phase === 'DUAL')
        {
            if (this.phaseTime > 4.2 && !this.manualControl)
            {
                this.resetCycle();
            }
        }

        this.bullets.children.forEach((b) =>
        {
            if (b.y < -20)
            {
                b.destroy();
            }
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#090d1f',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
