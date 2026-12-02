class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.image('saw', 'assets/sprites/spikedball.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 505, 800, 190, 0x111827, 0.94);
        this.add.rectangle(400, 412, 800, 4, 0x38bdf8);

        this.add.text(400, 28, 'Dodge Roll & i-Frames', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.anims.create({
            key: 'idle',
            frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });
        this.anims.create({
            key: 'run',
            frames: this.anims.generateFrameNames('knight', { prefix: 'run/frame', start: 0, end: 7, zeroPad: 4 }),
            frameRate: 14,
            repeat: -1
        });

        this.knight = this.add.sprite(240, 412, 'knight', 'idle/frame0000').setOrigin(0.5, 1).setScale(2.8);
        this.knight.play('idle');

        this.golem = this.add.image(690, 412, 'monsters', 'stonegolem').setOrigin(0.5, 1).setScale(0.82).setFlipX(true);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white' ],
            lifespan: 360,
            speed: { min: 70, max: 190 },
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.hudGfx = this.add.graphics();
        this.iframeBadge = this.add.text(400, 102, 'READY TO DODGE', {
            font: 'bold 20px Arial',
            fill: '#94a3b8',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.evadedText = this.add.text(400, 142, 'Evaded Through i-Frames: 0', {
            font: 'bold 15px Arial',
            fill: '#38bdf8'
        }).setOrigin(0.5);

        this.rollTimer = 0;
        this.rollDuration = 580;
        this.iframeStart = 30;
        this.iframeEnd = 490;
        this.rollDir = 1;
        this.afterimageTimer = 0;
        this.evadedCount = 0;
        this.autoDemo = true;
        this.hazards = [];

        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.startRoll(this.cursors.left.isDown ? -1 : 1);
        });
        this.input.on('pointerdown', (pointer) =>
        {
            this.autoDemo = false;
            this.startRoll(pointer.x < this.knight.x ? -1 : 1);
        });

        this.add.text(400, 566, 'SPACE / Click: Dodge Roll forward through projectiles with brief invulnerability (i-frames)  |  Left/Right: Move', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        //  Spawn opening hazard right in front of knight so he rolls through it immediately with cyan afterimages
        this.spawnHazard(395);
        this.time.addEvent({
            delay: 1450,
            loop: true,
            callback: () => this.spawnHazard(650)
        });
    }

    spawnHazard (x)
    {
        const s = this.add.image(x, 368, 'saw').setScale(0.55);
        s.evaded = false;
        s.hit = false;
        this.hazards.push(s);
    }

    startRoll (dir)
    {
        if (this.rollTimer > 0)
        {
            return;
        }
        this.rollDir = dir;
        this.rollTimer = this.rollDuration;
        this.knight.setFlipX(dir < 0);
        this.knight.setTint(0x38bdf8);
        this.knight.setAlpha(0.55);
        this.tweens.add({
            targets: this.knight,
            angle: dir * 360,
            duration: this.rollDuration,
            ease: 'Cubic.easeOut',
            onComplete: () =>
            {
                this.knight.setAngle(0);
                this.knight.clearTint();
                this.knight.setAlpha(1);
                this.knight.setFlipX(false);
            }
        });
    }

    isInvulnerable ()
    {
        if (this.rollTimer <= 0)
        {
            return false;
        }
        const elapsed = this.rollDuration - this.rollTimer;
        return elapsed >= this.iframeStart && elapsed <= this.iframeEnd;
    }

    update (time, delta)
    {
        const invuln = this.isInvulnerable();

        if (this.rollTimer > 0)
        {
            this.rollTimer = Math.max(0, this.rollTimer - delta);
            this.knight.x = Phaser.Math.Clamp(this.knight.x + this.rollDir * 420 * (delta / 1000), 110, 560);

            this.afterimageTimer += delta;
            if (this.afterimageTimer >= 45)
            {
                this.afterimageTimer = 0;
                const ghost = this.add.image(this.knight.x, this.knight.y, 'knight', this.knight.frame.name)
                    .setOrigin(0.5, 1)
                    .setScale(2.8)
                    .setAngle(this.knight.angle)
                    .setTint(0x38bdf8)
                    .setTintMode(Phaser.TintModes.FILL)
                    .setAlpha(0.45);
                this.tweens.add({ targets: ghost, alpha: 0, duration: 280, onComplete: () => ghost.destroy() });
            }
        }
        else if (!this.autoDemo)
        {
            if (this.cursors.left.isDown)
            {
                this.knight.x = Phaser.Math.Clamp(this.knight.x - 210 * (delta / 1000), 110, 560);
            }
            else if (this.cursors.right.isDown)
            {
                this.knight.x = Phaser.Math.Clamp(this.knight.x + 210 * (delta / 1000), 110, 560);
            }
        }
        else if (this.knight.x > 250)
        {
            //  Auto-demo smoothly returns to starting stance between dodges
            this.knight.x -= 140 * (delta / 1000);
        }

        //  Move hazards & check i-frame pass-through
        for (let i = this.hazards.length - 1; i >= 0; i--)
        {
            const h = this.hazards[i];
            h.x -= 300 * (delta / 1000);
            h.angle -= 360 * (delta / 1000);

            if (this.autoDemo && this.rollTimer === 0 && h.x - this.knight.x < 145 && h.x - this.knight.x > 65)
            {
                this.startRoll(1);
            }

            if (Math.abs(h.x - this.knight.x) < 42)
            {
                if (invuln && !h.evaded)
                {
                    h.evaded = true;
                    this.evadedCount++;
                    this.evadedText.setText(`Evaded Through i-Frames: ${this.evadedCount}`);
                    this.sparks.explode(14, this.knight.x, this.knight.y - 60);
                    const pop = this.add.text(this.knight.x, this.knight.y - 140, 'I-FRAME EVADE!', {
                        font: 'bold 20px Arial',
                        fill: '#38bdf8',
                        stroke: '#000000',
                        strokeThickness: 4
                    }).setOrigin(0.5);
                    this.tweens.add({ targets: pop, y: pop.y - 45, alpha: 0, duration: 700, onComplete: () => pop.destroy() });
                }
                else if (!invuln && !h.evaded && !h.hit)
                {
                    h.hit = true;
                    this.knight.setTint(0xff4444).setTintMode(Phaser.TintModes.FILL);
                    this.time.delayedCall(150, () => this.knight.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
                    const pop = this.add.text(this.knight.x, this.knight.y - 140, 'HIT!', {
                        font: 'bold 22px Arial',
                        fill: '#f87171',
                        stroke: '#000000',
                        strokeThickness: 4
                    }).setOrigin(0.5);
                    this.tweens.add({ targets: pop, y: pop.y - 40, alpha: 0, duration: 600, onComplete: () => pop.destroy() });
                }
            }

            if (h.x < -50)
            {
                h.destroy();
                this.hazards.splice(i, 1);
            }
        }

        //  Draw i-frame timeline indicator
        this.hudGfx.clear();
        this.hudGfx.fillStyle(0x1e293b, 0.9);
        this.hudGfx.fillRoundedRect(240, 166, 320, 18, 5);
        //  Highlight invulnerable segment
        const s0 = (this.iframeStart / this.rollDuration) * 320;
        const s1 = ((this.iframeEnd - this.iframeStart) / this.rollDuration) * 320;
        this.hudGfx.fillStyle(0x38bdf8, invuln ? 0.95 : 0.35);
        this.hudGfx.fillRect(240 + s0, 166, s1, 18);

        if (this.rollTimer > 0)
        {
            const p = (this.rollDuration - this.rollTimer) / this.rollDuration;
            this.hudGfx.fillStyle(0xffffff, 1);
            this.hudGfx.fillRect(240 + p * 320 - 2, 162, 4, 26);
        }

        this.iframeBadge
            .setText(invuln ? 'I-FRAMES ACTIVE (INVULNERABLE)' : (this.rollTimer > 0 ? 'ROLL RECOVERY' : 'VULNERABLE — READY TO ROLL'))
            .setColor(invuln ? '#38bdf8' : (this.rollTimer > 0 ? '#facc15' : '#94a3b8'));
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
