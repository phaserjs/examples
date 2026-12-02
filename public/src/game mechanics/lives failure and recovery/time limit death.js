class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/ms3-sky.png');
        this.load.image('trees', 'assets/skies/ms3-trees.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.image('crate', 'assets/sprites/crate32.png');
        this.load.image('heart', 'assets/sprites/heart.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'sky').setDisplaySize(800, 600);
        this.add.tileSprite(400, 434, 800, 320, 'trees').setOrigin(0.5, 1);

        //  Sprint track floor
        this.groundY = 434;
        this.add.rectangle(400, 517, 800, 166, 0x1e293b, 0.94);
        this.add.rectangle(400, this.groundY, 800, 10, 0x22c55e);

        //  Title
        this.add.text(400, 26, 'Time Limit Death', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#0f172a',
            strokeThickness: 5
        }).setOrigin(0.5);

        //  Top-Left Lives Stock
        this.add.rectangle(118, 86, 184, 54, 0x0f172a, 0.86).setStrokeStyle(2, 0x475569);
        this.lives = 3;
        this.hearts = [];
        for (let i = 0; i < 3; i++)
        {
            this.hearts.push(this.add.image(68 + i * 48, 86, 'heart').setScale(0.28));
        }

        //  Urgent Countdown Timer Bezel (top-right / center-right)
        this.add.rectangle(515, 92, 460, 74, 0x0f172a, 0.9).setStrokeStyle(2.5, 0xef4444, 0.9);
        this.timerText = this.add.text(392, 82, 'TIME  02.4', {
            font: 'bold 34px Courier',
            fill: '#f87171',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.urgencyText = this.add.text(632, 82, 'HURRY UP!', {
            font: 'bold 20px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);
        this.timerBarGfx = this.add.graphics();

        //  Goal Flagpole at far right (x = 730)
        this.goalX = 730;
        const flagGfx = this.add.graphics();
        flagGfx.fillStyle(0xe2e8f0, 1);
        flagGfx.fillRect(this.goalX - 3, this.groundY - 120, 6, 120);
        flagGfx.fillStyle(0x22c55e, 1);
        flagGfx.fillTriangle(this.goalX + 3, this.groundY - 118, this.goalX + 50, this.groundY - 98, this.goalX + 3, this.groundY - 78);
        this.add.text(this.goalX, this.groundY - 138, 'GOAL', {
            font: 'bold 14px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Low crate hurdles along the track
        this.hurdles = [
            this.add.image(330, this.groundY - 18, 'crate').setScale(1.15),
            this.add.image(545, this.groundY - 18, 'crate').setScale(1.15)
        ];

        //  Animations
        this.anims.create({
            key: 'idle',
            frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });
        this.anims.create({
            key: 'run',
            frames: this.anims.generateFrameNames('knight', { prefix: 'run/frame', start: 0, end: 7, zeroPad: 4 }),
            frameRate: 16,
            repeat: -1
        });

        //  Sprinting Hero
        this.knight = this.add.sprite(195, this.groundY, 'knight', 'run/frame0000').setOrigin(0.5, 1).setScale(2.45);
        this.knight.play('run');
        this.vy = 0;
        this.onGround = true;

        this.burst = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'white' ],
            speed: { min: 90, max: 240 },
            lifespan: 550,
            scale: { start: 0.48, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Urgency red edge pulse
        this.warnGfx = this.add.graphics();

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keyR = this.input.keyboard.addKey('R');
        this.input.keyboard.on('keydown', () =>
        {
            if (this.autoDemo)
            {
                this.autoDemo = false;
                this.startRound(7.0);
            }
        });

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Hold RIGHT to Sprint  |  SPACE / UP to Jump Hurdles  |  Reach the Goal Flag before TIME hits 0.0!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.maxTime = 7.0;
        this.timeLeft = 2.9; //  Start auto-demo in urgent red countdown so thumbnail immediately conveys time pressure!
        this.isLocked = false;
        this.autoDemo = true;
    }

    startRound (seconds)
    {
        this.maxTime = 7.0;
        this.timeLeft = seconds;
        this.isLocked = false;
        this.knight.setPosition(82, this.groundY).setAlpha(1).clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        this.vy = 0;
        this.onGround = true;
    }

    triggerTimeUp ()
    {
        this.isLocked = true;
        this.lives = Math.max(0, this.lives - 1);
        this.cameras.main.shake(180, 0.01);
        this.burst.explode(24, this.knight.x, this.knight.y - 40);

        if (this.hearts[this.lives])
        {
            this.hearts[this.lives].setAlpha(0.18);
        }

        //  Classic Mario-style TIME UP! flash and fade
        this.knight.setTint(0xff3b3b).setTintMode(Phaser.TintModes.FILL);
        this.tweens.add({ targets: this.knight, alpha: 0, duration: 700 });

        const pop = this.add.text(400, 235, 'TIME UP!  -1 LIFE', {
            font: 'bold 40px Courier',
            fill: '#ef4444',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: 195, alpha: 0, duration: 1200, onComplete: () => pop.destroy() });

        this.time.delayedCall(1350, () =>
        {
            if (this.lives === 0)
            {
                this.lives = 3;
                this.hearts.forEach((h) => h.setAlpha(1));
            }
            this.startRound(this.autoDemo ? 3.2 : 7.0);
        });
    }

    reachGoal ()
    {
        this.isLocked = true;
        this.burst.explode(26, this.goalX, this.groundY - 75);
        const pop = this.add.text(400, 230, `STAGE CLEAR! (+${this.timeLeft.toFixed(1)}s LEFT)`, {
            font: 'bold 30px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: 185, alpha: 0, duration: 1100, onComplete: () => pop.destroy() });

        this.time.delayedCall(1200, () => this.startRound(7.0));
    }

    update (time, delta)
    {
        if (Phaser.Input.Keyboard.JustDown(this.keyR))
        {
            this.autoDemo = false;
            this.lives = 3;
            this.hearts.forEach((h) => h.setAlpha(1));
            this.startRound(7.0);
            return;
        }

        const dt = delta / 1000;

        if (!this.isLocked)
        {
            //  Tick down level timer
            this.timeLeft = Math.max(0, this.timeLeft - dt);
            if (this.timeLeft <= 0)
            {
                this.triggerTimeUp();
                return;
            }

            let move = 0;
            if (this.autoDemo)
            {
                move = 0.72; //  Sprints hard toward flag, just shy as time expires!
                for (const h of this.hurdles)
                {
                    if (this.onGround && h.x - this.knight.x > 16 && h.x - this.knight.x < 68)
                    {
                        this.vy = -500;
                        this.onGround = false;
                    }
                }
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
                //  Slow briefly if bumping directly into a hurdle without jumping
                let speed = 225;
                for (const h of this.hurdles)
                {
                    if (Math.abs(this.knight.x - h.x) < 28 && this.knight.y > this.groundY - 34)
                    {
                        speed = 55;
                    }
                }
                this.knight.x = Phaser.Math.Clamp(this.knight.x + move * speed * dt, 48, 760);
                this.knight.setFlipX(move < 0);
                this.knight.play('run', true);
            }
            else
            {
                this.knight.play('idle', true);
            }

            if (!this.onGround)
            {
                this.vy += 1450 * dt;
                this.knight.y += this.vy * dt;
                if (this.knight.y >= this.groundY)
                {
                    this.knight.y = this.groundY;
                    this.vy = 0;
                    this.onGround = true;
                }
            }

            if (this.knight.x >= this.goalX - 18)
            {
                this.reachGoal();
            }
        }

        //  Update Countdown HUD & Urgent Pulse
        const urgent = this.timeLeft <= 3.5;
        this.timerText.setText(`TIME  ${this.timeLeft.toFixed(1).padStart(4, '0')}`);
        this.timerText.setColor(urgent ? '#f87171' : '#ffffff');

        const flash = Math.sin(time * 0.018) > 0;
        this.urgencyText.setText(urgent ? 'HURRY UP!' : 'REACH GOAL!');
        this.urgencyText.setColor(urgent ? (flash ? '#ef4444' : '#fde047') : '#4ade80');

        const ratio = Phaser.Math.Clamp(this.timeLeft / this.maxTime, 0, 1);
        this.timerBarGfx.clear();
        this.timerBarGfx.fillStyle(0x1e293b, 1);
        this.timerBarGfx.fillRoundedRect(302, 108, 426, 12, 4);
        this.timerBarGfx.fillStyle(urgent ? 0xef4444 : 0x22c55e, 1);
        this.timerBarGfx.fillRoundedRect(304, 110, 422 * ratio, 8, 3);

        this.warnGfx.clear();
        if (urgent && !this.isLocked)
        {
            const a = 0.25 + Math.abs(Math.sin(time * 0.012)) * 0.35;
            this.warnGfx.lineStyle(12, 0xef4444, a);
            this.warnGfx.strokeRect(6, 6, 788, 588);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1e293b',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
