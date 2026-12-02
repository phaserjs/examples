class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sunset', 'assets/skies/sunset.png');
        this.load.image('mountains', 'assets/skies/mountains-tile.png');
        this.load.image('car', 'assets/sprites/car-yellow.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('darkui', 'assets/ui/dark-ui.png', 'assets/ui/dark-ui.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'sunset');
        this.mountains = this.add.tileSprite(400, 225, 800, 210, 'mountains').setAlpha(0.75);

        //  Highway asphalt and shoulder rails
        this.add.rectangle(400, 425, 800, 210, 0x1e2433);
        this.add.rectangle(400, 322, 800, 6, 0x94a3b8);
        this.add.rectangle(400, 528, 800, 6, 0x94a3b8);

        //  Scrolling dashed road markings
        this.dashes = [];
        for (let row = 0; row < 2; row++)
        {
            const y = 390 + row * 70;
            for (let i = 0; i < 10; i++)
            {
                this.dashes.push(this.add.rectangle(i * 96, y, 48, 5, 0xf8fafc, 0.7));
            }
        }

        //  Title
        this.add.text(400, 26, 'Countdown Timer', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Arcade Countdown HUD
        this.add.rectangle(400, 92, 230, 82, 0x0f172a, 0.88).setStrokeStyle(2, 0x38bdf8);
        this.add.text(400, 65, 'TIME LEFT', { font: 'bold 13px Arial', fill: '#94a3b8' }).setOrigin(0.5);
        this.timerText = this.add.text(400, 102, '18.0', {
            font: 'bold 42px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);

        //  Timer progress bar using dark-ui
        this.add.image(400, 148, 'darkui', 'track-empty').setDisplaySize(260, 14);
        this.timeBar = this.add.image(270, 148, 'darkui', 'track-aqua').setOrigin(0, 0.5).setDisplaySize(180, 14);

        this.stageText = this.add.text(95, 82, 'STAGE 1\nSPEED: 240', {
            font: 'bold 15px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Reset button
        const resetBtn = this.add.rectangle(710, 82, 130, 34, 0x1e293b, 0.9)
            .setStrokeStyle(2, 0x64748b)
            .setInteractive({ useHandCursor: true });
        this.add.text(710, 82, 'Restart (R)', { font: 'bold 13px Arial', fill: '#e2e8f0' }).setOrigin(0.5);
        resetBtn.on('pointerdown', () => this.resetRun());

        //  Checkpoint archway container
        this.gate = this.add.container(440, 425);
        const postTop = this.add.rectangle(0, -110, 14, 24, 0x22c55e);
        const beam = this.add.rectangle(0, 0, 10, 210, 0x22c55e, 0.45);
        const signBg = this.add.rectangle(0, -130, 152, 34, 0x052e16, 0.95).setStrokeStyle(2, 0x4ade80);
        const signLbl = this.add.text(0, -130, 'CHECKPOINT +12s', { font: 'bold 13px Arial', fill: '#4ade80' }).setOrigin(0.5);
        this.gate.add([ beam, postTop, signBg, signLbl ]);

        //  Player sports car
        this.lanes = [ 355, 425, 495 ];
        this.laneIdx = 1;
        this.car = this.add.image(210, this.lanes[1], 'car').setScale(0.85);

        //  Speed boost pickup star
        this.boostStar = this.add.image(670, this.lanes[0], 'star').setScale(0.32);

        //  Particles for checkpoint celebration & exhaust
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow', 'white' ],
            speed: { min: 90, max: 240 },
            lifespan: 650,
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'UP / DOWN to Change Lane  |  RIGHT or SPACE to Turbo Boost  |  Reach Checkpoints to Extend Time', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keyR = this.input.keyboard.addKey('R');
        this.input.on('pointerdown', (p) =>
        {
            if (p.y > 315 && p.y < 535)
            {
                this.laneIdx = p.y < 390 ? 0 : (p.y > 460 ? 2 : 1);
            }
        });

        this.resetRun();
        //  Place initial checkpoint close so thumbnail captures the live extension
        this.gate.x = 415;
    }

    resetRun ()
    {
        this.timeLeft = 18;
        this.maxTime = 30;
        this.stage = 1;
        this.gameOver = false;
        this.gate.x = 760;
        this.gatePassed = false;
        this.boostStar.setPosition(620, this.lanes[Phaser.Math.Between(0, 2)]).setVisible(true);
        if (this.overBanner)
        {
            this.overBanner.destroy();
            this.overBanner = null;
        }
    }

    triggerCheckpoint ()
    {
        this.gatePassed = true;
        this.stage++;
        this.timeLeft = Math.min(this.maxTime, this.timeLeft + 12);
        this.sparks.explode(26, this.car.x + 40, this.car.y);

        const pop = this.add.text(400, 212, 'EXTENDED!  +12 SEC', {
            font: 'bold 28px Arial',
            fill: '#4ade80',
            stroke: '#052e16',
            strokeThickness: 6
        }).setOrigin(0.5);

        this.tweens.add({
            targets: pop,
            y: 174,
            alpha: 0,
            duration: 1200,
            ease: 'Cubic.easeOut',
            onComplete: () => pop.destroy()
        });
    }

    update (time, delta)
    {
        if (Phaser.Input.Keyboard.JustDown(this.keyR))
        {
            this.resetRun();
            return;
        }

        if (this.gameOver)
        {
            return;
        }

        const dt = delta / 1000;

        //  Lane switching
        if (Phaser.Input.Keyboard.JustDown(this.cursors.up))
        {
            this.laneIdx = Math.max(0, this.laneIdx - 1);
        }
        else if (Phaser.Input.Keyboard.JustDown(this.cursors.down))
        {
            this.laneIdx = Math.min(2, this.laneIdx + 1);
        }
        this.car.y = Phaser.Math.Linear(this.car.y, this.lanes[this.laneIdx], Math.min(1, dt * 12));

        //  Speed and scrolling
        const boosting = this.cursors.right.isDown || this.cursors.space.isDown;
        const speed = boosting ? 470 : 310;
        this.mountains.tilePositionX += speed * 0.14 * dt;

        for (const dash of this.dashes)
        {
            dash.x -= speed * dt;
            if (dash.x < -48)
            {
                dash.x += 960;
            }
        }

        //  Checkpoint gate movement
        this.gate.x -= speed * dt;
        if (!this.gatePassed && this.gate.x <= this.car.x + 30)
        {
            this.triggerCheckpoint();
        }
        if (this.gate.x < -90)
        {
            this.gate.x = 890;
            this.gatePassed = false;
        }

        //  Bonus star pickup (+3s)
        this.boostStar.x -= speed * dt;
        this.boostStar.angle += 150 * dt;
        if (this.boostStar.visible && Phaser.Math.Distance.Between(this.car.x, this.car.y, this.boostStar.x, this.boostStar.y) < 52)
        {
            this.boostStar.setVisible(false);
            this.timeLeft = Math.min(this.maxTime, this.timeLeft + 3);
            this.sparks.explode(14, this.boostStar.x, this.boostStar.y);
        }
        if (this.boostStar.x < -50)
        {
            this.boostStar.setPosition(920, this.lanes[Phaser.Math.Between(0, 2)]).setVisible(true);
        }

        //  Countdown tick
        this.timeLeft = Math.max(0, this.timeLeft - dt * 1.6);
        const low = this.timeLeft < 10;
        this.timerText.setText(this.timeLeft.toFixed(1)).setColor(low ? '#f87171' : '#fde047');
        this.timeBar.setFrame(low ? 'track-red' : 'track-aqua');
        this.timeBar.setDisplaySize(Math.max(2, 260 * (this.timeLeft / this.maxTime)), 14);
        this.stageText.setText(`STAGE ${this.stage}\nSPEED: ${Math.round(speed * 0.78)}`);

        if (this.timeLeft <= 0)
        {
            this.gameOver = true;
            this.overBanner = this.add.text(400, 260, 'TIME OVER!  PRESS R TO RETRY', {
                font: 'bold 30px Arial',
                fill: '#f87171',
                stroke: '#000000',
                strokeThickness: 6
            }).setOrigin(0.5);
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
