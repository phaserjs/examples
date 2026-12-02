class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sunset.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.image('heart', 'assets/sprites/heart.png');
        this.load.image('bolt', 'assets/sprites/orb-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Arena ground
        this.add.rectangle(400, 515, 800, 170, 0x1a1020, 0.94);
        this.add.rectangle(400, 432, 800, 5, 0xf43f5e);

        //  Title
        this.add.text(400, 26, 'One-Hit Death', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Fragile Single-Heart HUD badge (1 HP ONLY)
        this.add.rectangle(166, 86, 286, 56, 0x0f172a, 0.86).setStrokeStyle(2, 0xf43f5e, 0.85);
        this.heartIcon = this.add.image(56, 86, 'heart').setScale(0.32);
        this.heartCross = this.add.text(56, 86, '✕', {
            font: 'bold 34px Arial',
            fill: '#ef4444',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setVisible(false);
        this.tweens.add({ targets: this.heartIcon, scale: 0.36, duration: 550, yoyo: true, repeat: -1 });
        this.add.text(84, 72, 'x1 HP  —  INSTANT DEATH', {
            font: 'bold 15px Arial',
            fill: '#fda4af'
        });
        this.streakText = this.add.text(84, 93, 'ATTEMPT #1   |   DODGED: 0', {
            font: 'bold 13px Courier',
            fill: '#e2e8f0'
        });

        //  Animations
        this.anims.create({
            key: 'idle',
            frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });
        this.anims.create({
            key: 'jump',
            frames: this.anims.generateFrameNames('knight', { prefix: 'jump_loop/frame', start: 0, end: 1, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });

        //  Hero + Enemy Shooter
        this.groundY = 432;
        this.knight = this.add.sprite(220, this.groundY, 'knight', 'idle/frame0000').setOrigin(0.5, 1).setScale(2.7);
        this.knight.play('idle');
        this.vy = 0;
        this.onGround = true;

        this.shooter = this.add.image(675, this.groundY - 40, 'monsters', 'imp').setOrigin(0.5, 1).setScale(0.8).setFlipX(true);
        this.tweens.add({ targets: this.shooter, y: this.groundY - 56, duration: 750, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        //  Radial 8-way shatter burst particles + geometric shards
        this.shatterSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'white', 'yellow' ],
            speed: { min: 130, max: 320 },
            lifespan: 580,
            scale: { start: 0.55, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });
        this.shardGfx = this.add.graphics();
        this.shards = [];

        this.bolts = [];
        this.attempt = 1;
        this.dodged = 0;
        this.isDead = false;
        this.autoDemo = true;
        this.autoJumpNext = false;

        this.cursors = this.input.keyboard.createCursorKeys();
        const onJump = () =>
        {
            this.autoDemo = false;
            this.tryJump();
        };
        this.cursors.up.on('down', onJump);
        this.cursors.space.on('down', onJump);
        this.input.keyboard.on('keydown', () =>
        {
            this.autoDemo = false;
        });
        this.input.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.tryJump();
        });

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'SPACE / UP / Click to Jump incoming bolts  |  ARROWS to Move  |  A single hit shatters you instantly!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        //  Fire first bolt close enough to hit at ~520ms (thumbnail captures dramatic radial shatter + ONE-HIT KO!)
        this.fireBolt(460, this.groundY - 38);
        this.fireBolt(740, this.groundY - 38);

        this.time.addEvent({
            delay: 1250,
            loop: true,
            callback: () =>
            {
                if (!this.isDead)
                {
                    this.fireBolt(640, this.groundY - 38);
                }
            }
        });
    }

    fireBolt (x, y)
    {
        const b = this.add.image(x, y, 'bolt').setScale(1.65);
        b.setData('counted', false);
        this.bolts.push(b);
    }

    tryJump ()
    {
        if (!this.isDead && this.onGround)
        {
            this.vy = -560;
            this.onGround = false;
            this.knight.play('jump', true);
        }
    }

    triggerOneHitKO ()
    {
        this.isDead = true;
        const cx = this.knight.x;
        const cy = this.knight.y - 44;

        this.knight.setVisible(false);
        this.heartIcon.setAlpha(0.22);
        this.heartCross.setVisible(true);
        this.cameras.main.shake(170, 0.011);
        this.shatterSparks.explode(26, cx, cy);

        //  Classic arcade 8-way radial energy orbs expanding outward on death
        this.shards = [];
        for (let i = 0; i < 8; i++)
        {
            const angle = i * (Math.PI / 4);
            this.shards.push({ x: cx, y: cy, vx: Math.cos(angle) * 210, vy: Math.sin(angle) * 210, life: 1.0 });
        }

        const pop = this.add.text(cx + 12, cy - 68, 'ONE-HIT KO!', {
            font: 'bold 32px Arial',
            fill: '#ff4d6d',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: pop.y - 52, alpha: 0, duration: 950, onComplete: () => pop.destroy() });

        this.time.delayedCall(920, () =>
        {
            this.attempt++;
            this.dodged = 0;
            this.autoJumpNext = !this.autoJumpNext;
            this.isDead = false;
            this.knight.setPosition(220, this.groundY).setVisible(true);
            this.vy = 0;
            this.onGround = true;
            this.heartIcon.setAlpha(1);
            this.heartCross.setVisible(false);
            this.streakText.setText(`ATTEMPT #${this.attempt}   |   DODGED: ${this.dodged}`);
        });
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        //  Animate expanding radial shatter shards
        this.shardGfx.clear();
        for (let i = this.shards.length - 1; i >= 0; i--)
        {
            const s = this.shards[i];
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.life -= dt * 1.15;
            if (s.life <= 0)
            {
                this.shards.splice(i, 1);
            }
            else
            {
                this.shardGfx.fillStyle(0x38bdf8, s.life);
                this.shardGfx.fillCircle(s.x, s.y, 13 * s.life);
                this.shardGfx.fillStyle(0xffffff, s.life);
                this.shardGfx.fillCircle(s.x, s.y, 6 * s.life);
            }
        }

        //  Player controls (or auto-demo alternating hit & clean precision jump)
        if (!this.isDead)
        {
            if (this.autoDemo)
            {
                if (this.autoJumpNext && this.onGround)
                {
                    for (const b of this.bolts)
                    {
                        if (b.x > this.knight.x + 25 && b.x < this.knight.x + 125)
                        {
                            this.tryJump();
                            break;
                        }
                    }
                }
            }
            else
            {
                if (this.cursors.left.isDown)
                {
                    this.knight.x = Math.max(90, this.knight.x - 240 * dt);
                }
                else if (this.cursors.right.isDown)
                {
                    this.knight.x = Math.min(480, this.knight.x + 240 * dt);
                }
            }

            if (!this.onGround)
            {
                this.vy += 1550 * dt;
                this.knight.y += this.vy * dt;
                if (this.knight.y >= this.groundY)
                {
                    this.knight.y = this.groundY;
                    this.vy = 0;
                    this.onGround = true;
                    this.knight.play('idle', true);
                }
            }
        }

        //  Update fast lethal bolts
        for (let i = this.bolts.length - 1; i >= 0; i--)
        {
            const b = this.bolts[i];
            b.x -= 410 * dt;

            //  Single-touch lethal hit check
            if (!this.isDead && Math.abs(b.x - this.knight.x) < 30 && Math.abs(b.y - (this.knight.y - 42)) < 42)
            {
                b.destroy();
                this.bolts.splice(i, 1);
                this.triggerOneHitKO();
                continue;
            }

            //  Count cleanly dodged bolts
            if (!this.isDead && !b.getData('counted') && b.x < this.knight.x - 40)
            {
                b.setData('counted', true);
                this.dodged++;
                this.streakText.setText(`ATTEMPT #${this.attempt}   |   DODGED: ${this.dodged}`);
            }

            if (b.x < -30)
            {
                b.destroy();
                this.bolts.splice(i, 1);
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1f1024',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
