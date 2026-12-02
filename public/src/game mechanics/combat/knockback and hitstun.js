class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/cavern1.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 505, 800, 190, 0x1a1419, 0.94);
        this.add.rectangle(400, 412, 800, 4, 0xf97316);

        this.add.text(400, 28, 'Knockback & Hitstun', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Distance ruler along the ground
        for (let m = 0; m <= 5; m++)
        {
            const rx = 250 + m * 95;
            this.add.rectangle(rx, 422, 2, 16, 0x64748b);
            this.add.text(rx, 440, `${m}m`, { font: '13px Arial', fill: '#94a3b8' }).setOrigin(0.5);
        }

        this.anims.create({
            key: 'idle',
            frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });
        this.anims.create({
            key: 'smash',
            frames: this.anims.generateFrameNames('knight', { prefix: 'attack_C/frame', start: 0, end: 13, zeroPad: 4 }),
            frameRate: 26,
            repeat: 0
        });

        this.knight = this.add.sprite(165, 412, 'knight', 'idle/frame0000').setOrigin(0.5, 1).setScale(3);
        this.knight.play('idle');

        //  Physics floor & knockback target
        const floor = this.add.rectangle(400, 428, 800, 32, 0x000000, 0);
        this.physics.add.existing(floor, true);

        this.troll = this.physics.add.image(275, 345, 'monsters', 'troll').setScale(0.82).setFlipX(true);
        this.troll.body.setCollideWorldBounds(true);
        this.troll.body.setBounce(0.25, 0.25);
        this.troll.body.setDragX(460);
        this.physics.add.collider(this.troll, floor);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            lifespan: 420,
            speed: { min: 110, max: 300 },
            scale: { start: 0.5, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.hudGfx = this.add.graphics();
        this.hitstunTimer = 0;
        this.hitstunMax = 1;
        this.freezeTimer = 0;
        this.pendingLaunch = null;
        this.ghostTimer = 0;
        this.autoDemo = true;

        this.statusText = this.add.text(400, 96, 'READY — STRIKE TO APPLY KNOCKBACK & HITSTUN', {
            font: 'bold 17px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.makeBtn(240, 492, '[1] LIGHT JAB', 0x0284c7, () =>
        {
            this.autoDemo = false;
            this.strike(280, -210, 480, 'LIGHT KNOCKBACK');
        });
        this.makeBtn(415, 492, '[2] HEAVY LAUNCH', 0xea580c, () =>
        {
            this.autoDemo = false;
            this.strike(560, -390, 950, 'HEAVY LAUNCH!');
        });
        this.makeBtn(585, 492, '[R] RESET POS', 0x334155, () =>
        {
            this.autoDemo = false;
            this.resetTarget();
        });

        this.input.keyboard.on('keydown-ONE', () =>
        {
            this.autoDemo = false;
            this.strike(280, -210, 480, 'LIGHT KNOCKBACK');
        });
        this.input.keyboard.on('keydown-TWO', () =>
        {
            this.autoDemo = false;
            this.strike(560, -390, 950, 'HEAVY LAUNCH!');
        });
        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.strike(560, -390, 950, 'HEAVY LAUNCH!');
        });
        this.input.keyboard.on('keydown-R', () =>
        {
            this.autoDemo = false;
            this.resetTarget();
        });

        this.add.text(400, 566, '1: Light Jab  |  2 / SPACE: Heavy Launch  |  R: Reset  (Hits freeze target briefly, then launch in hitstun)', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        //  Auto-demo launches a heavy strike immediately so target is airborne in golden hitstun at capture
        this.time.delayedCall(60, () =>
        {
            if (this.autoDemo)
            {
                this.strike(520, -400, 1400, 'HEAVY LAUNCH!');
            }
        });
        this.time.addEvent({
            delay: 2300,
            loop: true,
            callback: () =>
            {
                if (this.autoDemo)
                {
                    this.resetTarget();
                    this.time.delayedCall(260, () =>
                    {
                        if (this.autoDemo)
                        {
                            this.strike(520, -400, 1400, 'HEAVY LAUNCH!');
                        }
                    });
                }
            }
        });
    }

    makeBtn (x, y, label, color, cb)
    {
        const bg = this.add.rectangle(x, y, 154, 38, color, 0.95)
            .setStrokeStyle(2, 0xffffff, 0.45)
            .setInteractive({ useHandCursor: true });
        this.add.text(x, y, label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        bg.on('pointerdown', cb);
    }

    resetTarget ()
    {
        this.troll.setPosition(275, 345);
        this.troll.body.setVelocity(0, 0);
        this.troll.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        this.hitstunTimer = 0;
        this.freezeTimer = 0;
    }

    strike (vx, vy, stunMs, label)
    {
        if (this.troll.x > 420)
        {
            this.resetTarget();
        }
        this.knight.play('smash', true);
        this.knight.once('animationcomplete', () => this.knight.play('idle', true));

        //  Brief impact hitstop freeze (90ms), then launch!
        this.freezeTimer = 95;
        this.hitstunTimer = stunMs;
        this.hitstunMax = stunMs;
        this.pendingLaunch = { vx, vy };
        this.troll.body.setVelocity(0, 0);
        this.troll.setTint(0xfacc15).setTintMode(Phaser.TintModes.FILL);

        this.sparks.explode(22, this.troll.x - 30, this.troll.y - 10);
        this.cameras.main.shake(110, 0.007);

        const pop = this.add.text(this.troll.x, this.troll.y - 105, label, {
            font: 'bold 22px Arial',
            fill: '#facc15',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: pop.y - 45, alpha: 0, duration: 750, onComplete: () => pop.destroy() });
    }

    update (time, delta)
    {
        if (this.freezeTimer > 0)
        {
            this.freezeTimer -= delta;
            this.troll.body.setAllowGravity(false);
            this.troll.x += (Math.floor(time / 25) % 2 === 0 ? 4 : -4);
            if (this.freezeTimer <= 0 && this.pendingLaunch)
            {
                this.troll.body.setAllowGravity(true);
                this.troll.body.setVelocity(this.pendingLaunch.vx, this.pendingLaunch.vy);
                this.pendingLaunch = null;
            }
        }
        else if (this.hitstunTimer > 0)
        {
            this.hitstunTimer = Math.max(0, this.hitstunTimer - delta);
            //  Spawn knockback motion trail ghosts
            this.ghostTimer += delta;
            if (this.ghostTimer >= 65 && this.troll.body.speed > 60)
            {
                this.ghostTimer = 0;
                const g = this.add.image(this.troll.x, this.troll.y, 'monsters', 'troll')
                    .setScale(0.82)
                    .setFlipX(true)
                    .setTint(0xf97316)
                    .setTintMode(Phaser.TintModes.FILL)
                    .setAlpha(0.35);
                this.tweens.add({ targets: g, alpha: 0, duration: 280, onComplete: () => g.destroy() });
            }

            if (this.hitstunTimer === 0)
            {
                this.troll.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
            }
        }

        //  Draw overhead HITSTUN bar on the troll
        this.hudGfx.clear();
        if (this.hitstunTimer > 0)
        {
            const ratio = this.hitstunTimer / this.hitstunMax;
            const bx = this.troll.x - 55;
            const by = this.troll.y - 115;
            this.hudGfx.fillStyle(0x0f172a, 0.9);
            this.hudGfx.fillRoundedRect(bx, by, 110, 14, 4);
            this.hudGfx.fillStyle(0xfacc15, 1);
            this.hudGfx.fillRoundedRect(bx + 2, by + 2, 106 * ratio, 10, 3);

            this.statusText.setText(`HITSTUN LOCKED (${Math.ceil(this.hitstunTimer)}ms) — CANNOT ACT`).setColor('#facc15');
        }
        else
        {
            this.statusText.setText('RECOVERED — TARGET CAN ACT AGAIN').setColor('#86efac');
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e2e',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 950 },
            debug: false
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
