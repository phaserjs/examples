class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Ground track
        this.add.rectangle(400, 515, 800, 170, 0x161925, 0.94);
        this.add.rectangle(400, 432, 800, 5, 0x475569);

        //  Title
        this.add.text(400, 26, 'Checkpoints', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Knight animations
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

        //  Level landmarks: Start (x=76), Midway Checkpoint (x=345), Goal (x=728)
        this.startX = 76;
        this.checkpointX = 345;
        this.groundY = 432;

        //  Start signpost
        this.add.rectangle(this.startX, this.groundY - 26, 6, 52, 0x64748b);
        this.add.text(this.startX, this.groundY - 64, 'START', {
            font: 'bold 13px Arial',
            fill: '#94a3b8',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Checkpoint flagpole + pennant flag (gray until reached, bright green once active)
        this.flagGfx = this.add.graphics();
        this.checkpointBadge = this.add.text(this.checkpointX, this.groundY - 124, 'CHECKPOINT\nRESTART HERE', {
            font: 'bold 14px Arial',
            fill: '#4ade80',
            align: 'center',
            stroke: '#052e16',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Goal star on far right
        this.goal = this.add.image(730, this.groundY - 40, 'star').setScale(0.42);
        this.tweens.add({ targets: this.goal, y: this.groundY - 52, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.add.text(730, this.groundY - 82, 'GOAL', {
            font: 'bold 13px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Respawn path visualization graphics
        this.arcGfx = this.add.graphics();

        //  Particles
        this.cpSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'white' ],
            speed: { min: 70, max: 190 },
            lifespan: 600,
            scale: { start: 0.42, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });
        this.hitSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow' ],
            speed: { min: 90, max: 220 },
            lifespan: 450,
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Patrolling Slime Hazard past the checkpoint
        this.slime = this.add.image(565, this.groundY, 'monsters', 'slime').setOrigin(0.5, 1).setScale(0.55);
        this.slimeDir = -1;

        //  Player Knight
        this.knight = this.add.sprite(360, this.groundY, 'knight', 'run/frame0000').setOrigin(0.5, 1).setScale(2.5);
        this.knight.play('run');
        this.vy = 0;
        this.onGround = true;

        //  Status banner (cleanly positioned clear of right-side Clear Flag button)
        this.statusText = this.add.text(320, 74, 'CHECKPOINT ACTIVE — RESPAWN AT MIDWAY FLAG', {
            font: 'bold 16px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Reset Checkpoint button
        const resetBtn = this.add.rectangle(706, 74, 140, 34, 0x1e293b, 0.88)
            .setStrokeStyle(2, 0x64748b)
            .setInteractive({ useHandCursor: true });
        this.add.text(706, 74, 'Clear Flag (R)', { font: 'bold 13px Arial', fill: '#e2e8f0' }).setOrigin(0.5);
        resetBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.resetToStart();
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keyR = this.input.keyboard.addKey('R');
        this.input.keyboard.on('keydown', () =>
        {
            this.autoDemo = false;
        });

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.86).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'ARROWS to Move  |  SPACE / UP to Jump Slime  |  Pass Flag to save Checkpoint  |  R to Reset Level', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.checkpointReached = true;
        this.isRespawning = false;
        this.invulnTimer = 0;
        this.autoDemo = true;

        //  Start right past the active checkpoint heading toward the slime so collision & checkpoint return happen quickly
        this.knight.x = 425;
        this.drawFlag();
        this.drawRespawnArc(560);
    }

    drawFlag ()
    {
        this.flagGfx.clear();
        //  Pole + pedestal
        this.flagGfx.fillStyle(0x475569, 1);
        this.flagGfx.fillRect(this.checkpointX - 14, this.groundY - 8, 28, 8);
        this.flagGfx.fillStyle(0xe2e8f0, 1);
        this.flagGfx.fillRect(this.checkpointX - 2, this.groundY - 96, 5, 92);

        //  Pennant flag
        const color = this.checkpointReached ? 0x22c55e : 0x64748b;
        this.flagGfx.fillStyle(color, 1);
        this.flagGfx.fillTriangle(
            this.checkpointX + 3, this.groundY - 94,
            this.checkpointX + 46, this.groundY - 78,
            this.checkpointX + 3, this.groundY - 62
        );

        this.checkpointBadge.setVisible(this.checkpointReached);
    }

    drawRespawnArc (fromX)
    {
        this.arcGfx.clear();
        if (!this.checkpointReached)
        {
            return;
        }
        const toX = this.checkpointX;
        const steps = 16;
        for (let i = 1; i < steps; i++)
        {
            const t = i / steps;
            const px = Phaser.Math.Linear(fromX, toX, t);
            const py = this.groundY - 58 - Math.sin(t * Math.PI) * 95;
            this.arcGfx.fillStyle(0x0f172a, 0.85);
            this.arcGfx.fillCircle(px, py, 6);
            this.arcGfx.fillStyle(0x4ade80, 1);
            this.arcGfx.fillCircle(px, py, 3.8);
        }
    }

    activateCheckpoint ()
    {
        this.checkpointReached = true;
        this.drawFlag();
        this.cpSparks.explode(22, this.checkpointX + 12, this.groundY - 78);
        this.statusText.setText('CHECKPOINT REACHED! FUTURE DEATHS RESTART HERE').setColor('#4ade80');

        const pop = this.add.text(this.checkpointX, this.groundY - 148, 'CHECKPOINT SAVED!', {
            font: 'bold 18px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: pop.y - 36, alpha: 0, duration: 900, onComplete: () => pop.destroy() });
    }

    hitHazard ()
    {
        this.isRespawning = true;
        const deathX = this.knight.x;
        this.hitSparks.explode(20, deathX, this.groundY - 35);
        this.cameras.main.shake(120, 0.006);

        const respawnX = this.checkpointReached ? this.checkpointX : this.startX;
        this.drawRespawnArc(deathX);

        const pop = this.add.text(deathX, this.groundY - 96, this.checkpointReached ? 'KO! -> BACK TO CHECKPOINT' : 'KO! -> BACK TO START', {
            font: 'bold 18px Arial',
            fill: '#f87171',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: pop.y - 42, alpha: 0, duration: 1000, onComplete: () => pop.destroy() });

        this.knight.setTint(0xff4444).setTintMode(Phaser.TintModes.FILL);

        //  Arc back to checkpoint (or start if flag not yet passed)
        this.tweens.add({
            targets: this.knight,
            x: respawnX,
            duration: 520,
            ease: 'Sine.easeInOut',
            onUpdate: (tween) =>
            {
                const p = tween.progress;
                this.knight.y = this.groundY - Math.sin(p * Math.PI) * 95;
            },
            onComplete: () =>
            {
                this.knight.y = this.groundY;
                this.knight.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
                this.cpSparks.explode(16, respawnX, this.groundY - 40);
                this.invulnTimer = 1100;
                this.isRespawning = false;
                this.tweens.add({ targets: this.knight, alpha: { from: 0.3, to: 1 }, duration: 100, repeat: 5, yoyo: true });
            }
        });
    }

    resetToStart ()
    {
        this.checkpointReached = false;
        this.isRespawning = false;
        this.knight.setPosition(this.startX, this.groundY).clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        this.vy = 0;
        this.onGround = true;
        this.arcGfx.clear();
        this.drawFlag();
        this.statusText.setText('NO CHECKPOINT YET — REACH THE MIDWAY FLAG').setColor('#fde047');
    }

    update (time, delta)
    {
        if (Phaser.Input.Keyboard.JustDown(this.keyR))
        {
            this.autoDemo = false;
            this.resetToStart();
            return;
        }

        const dt = delta / 1000;

        //  Patrol slime hazard
        this.slime.x += this.slimeDir * 78 * dt;
        if (this.slime.x < 500)
        {
            this.slimeDir = 1;
            this.slime.setFlipX(true);
        }
        else if (this.slime.x > 640)
        {
            this.slimeDir = -1;
            this.slime.setFlipX(false);
        }

        if (this.invulnTimer > 0)
        {
            this.invulnTimer = Math.max(0, this.invulnTimer - delta);
        }

        if (this.isRespawning)
        {
            return;
        }

        let move = 0;
        if (this.autoDemo)
        {
            move = 1;
        }
        else
        {
            if (this.cursors.left.isDown)
            {
                move = -1;
            }
            else if (this.cursors.right.isDown)
            {
                move = 1;
            }

            if ((this.cursors.up.isDown || this.cursors.space.isDown) && this.onGround)
            {
                this.vy = -520;
                this.onGround = false;
            }
        }

        if (move !== 0)
        {
            this.knight.x = Phaser.Math.Clamp(this.knight.x + move * 215 * dt, 40, 760);
            this.knight.setFlipX(move < 0);
            this.knight.play('run', true);
        }
        else
        {
            this.knight.play('idle', true);
        }

        //  Vertical jump physics
        if (!this.onGround)
        {
            this.vy += 1350 * dt;
            this.knight.y += this.vy * dt;
            if (this.knight.y >= this.groundY)
            {
                this.knight.y = this.groundY;
                this.vy = 0;
                this.onGround = true;
            }
        }

        //  Activate midway checkpoint flag on pass
        if (!this.checkpointReached && this.knight.x >= this.checkpointX)
        {
            this.activateCheckpoint();
        }

        //  Check slime hazard collision
        if (this.invulnTimer <= 0 && Math.abs(this.knight.x - this.slime.x) < 42 && this.knight.y > this.groundY - 56)
        {
            this.hitHazard();
        }

        //  Goal celebration
        if (Math.abs(this.knight.x - this.goal.x) < 36)
        {
            this.cpSparks.explode(24, this.goal.x, this.goal.y);
            this.statusText.setText('STAGE COMPLETE! PRESS R TO REPLAY FROM START').setColor('#fde047');
            this.knight.x = this.startX;
        }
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
