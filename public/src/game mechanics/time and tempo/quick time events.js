class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.image('boulder', 'assets/sprites/spikedball.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Cinematic letterbox framing & stone ruin floor
        this.add.rectangle(400, 30, 800, 60, 0x05070e, 0.94);
        this.add.rectangle(400, 520, 800, 160, 0x111827, 0.96);
        this.add.rectangle(400, 442, 800, 6, 0x64748b);

        //  Title
        this.add.text(400, 28, 'Quick Time Events', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Knight animations
        this.anims.create({
            key: 'run',
            frames: this.anims.generateFrameNames('knight', { prefix: 'run/frame', start: 0, end: 7, zeroPad: 4 }),
            frameRate: 14,
            repeat: -1
        });
        this.anims.create({
            key: 'guard',
            frames: this.anims.generateFrameNames('knight', { prefix: 'guard/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 10,
            repeat: -1
        });

        this.groundY = 442;
        this.knight = this.add.sprite(195, this.groundY, 'knight', 'guard/frame0000').setOrigin(0.5, 1).setScale(2.5);
        this.knight.play('guard');

        //  Rolling spiked boulder hazard
        this.boulder = this.add.image(690, this.groundY - 46, 'boulder').setScale(1.0);

        //  Danger lane guide
        this.add.text(105, 84, 'STREAK: 0', { font: 'bold 16px Arial', fill: '#fde047', stroke: '#000000', strokeThickness: 3 }).setOrigin(0.5);
        this.streakText = this.children.list[this.children.list.length - 1];

        //  Center-screen QTE Radial Prompt Container
        this.qteX = 400;
        this.qteY = 210;
        this.arcGfx = this.add.graphics();
        this.qteCircle = this.add.circle(this.qteX, this.qteY, 46, 0x0f172a, 0.94)
            .setStrokeStyle(4, 0xf8fafc)
            .setInteractive({ useHandCursor: true });
        this.qteKeyText = this.add.text(this.qteX, this.qteY, 'SPACE', {
            font: 'bold 20px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);
        this.qteCallout = this.add.text(this.qteX, this.qteY + 84, 'PRESS [ SPACE ] NOW!', {
            font: 'bold 18px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Result banner
        this.resultText = this.add.text(400, 210, '', {
            font: 'bold 34px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5).setVisible(false);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'white' ],
            speed: { min: 90, max: 240 },
            lifespan: 550,
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.9).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Press the Prompted Key (SPACE / E / A / D) or Click the Ring Before Time Expires to Dodge!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        //  QTE keys and clickable prompt
        this.prompts = [
            { label: 'SPACE', code: 'Space' },
            { label: 'E', code: 'KeyE' },
            { label: 'A', code: 'KeyA' },
            { label: 'D', code: 'KeyD' }
        ];
        this.promptIdx = 0;
        this.streak = 2;
        this.autoDemo = true;

        this.qteCircle.on('pointerdown', () =>
        {
            this.autoDemo = false;
            if (this.state === 'PROMPT')
            {
                this.resolveSuccess();
            }
        });

        this.input.keyboard.on('keydown', (ev) =>
        {
            this.autoDemo = false;
            if (this.state !== 'PROMPT')
            {
                return;
            }
            if (ev.code === this.currentPrompt.code)
            {
                this.resolveSuccess();
            }
            else if ([ 'Space', 'KeyE', 'KeyA', 'KeyD' ].includes(ev.code))
            {
                this.resolveFail('WRONG KEY!');
            }
        });

        this.startSequence();
    }

    startSequence ()
    {
        this.state = 'PROMPT';
        this.currentPrompt = this.prompts[this.promptIdx % this.prompts.length];
        this.promptIdx++;

        this.boulder.setPosition(695, this.groundY - 46).setAngle(0);
        this.knight.setPosition(195, this.groundY).clearTint().setTintMode(Phaser.TintModes.MULTIPLY).play('guard');

        this.qteDuration = 1.65;
        this.qteRemaining = this.qteDuration;

        this.qteCircle.setVisible(true).setScale(1);
        this.qteKeyText.setText(this.currentPrompt.label).setVisible(true);
        this.qteCallout.setText(`PRESS [ ${this.currentPrompt.label} ] NOW!`).setVisible(true);
        this.resultText.setVisible(false);
        this.streakText.setText(`STREAK: ${this.streak}`);
    }

    hidePrompt ()
    {
        this.arcGfx.clear();
        this.qteCircle.setVisible(false);
        this.qteKeyText.setVisible(false);
        this.qteCallout.setVisible(false);
    }

    resolveSuccess ()
    {
        this.state = 'RESOLVE';
        this.streak++;
        this.streakText.setText(`STREAK: ${this.streak}`);
        this.hidePrompt();

        this.sparks.explode(24, this.qteX, this.qteY);
        this.resultText.setText('PERFECT DODGE!').setColor('#4ade80').setVisible(true).setScale(1.15);
        this.tweens.add({ targets: this.resultText, scale: 1, duration: 250 });

        //  Heroic vault over the boulder
        this.knight.play('run');
        this.tweens.add({
            targets: this.knight,
            y: this.groundY - 135,
            duration: 320,
            yoyo: true,
            ease: 'Quad.easeOut'
        });
        this.tweens.add({
            targets: this.boulder,
            x: -80,
            angle: -540,
            duration: 780,
            onComplete: () => this.time.delayedCall(500, () => this.startSequence())
        });
    }

    resolveFail (msg)
    {
        this.state = 'RESOLVE';
        this.streak = 0;
        this.streakText.setText('STREAK: 0');
        this.hidePrompt();

        this.cameras.main.shake(200, 0.01);
        this.knight.setTint(0xff4444).setTintMode(Phaser.TintModes.FILL);
        this.resultText.setText(msg).setColor('#f87171').setVisible(true);

        this.tweens.add({
            targets: this.boulder,
            x: 220,
            angle: -300,
            duration: 280,
            onComplete: () => this.time.delayedCall(850, () => this.startSequence())
        });
    }

    update (time, delta)
    {
        if (this.state !== 'PROMPT')
        {
            return;
        }

        const dt = delta / 1000;
        this.qteRemaining = Math.max(0, this.qteRemaining - dt);
        const pct = this.qteRemaining / this.qteDuration;

        //  Roll boulder closer during slow-mo QTE suspense window
        this.boulder.x = Phaser.Math.Linear(300, 695, pct);
        this.boulder.angle -= 210 * dt;

        //  Pulse prompt circle & draw draining radial countdown arc
        const pulse = 1 + Math.sin(time * 0.016) * 0.06;
        this.qteCircle.setScale(pulse);

        const g = this.arcGfx;
        g.clear();
        g.lineStyle(10, 0x1e293b, 0.85);
        g.strokeCircle(this.qteX, this.qteY, 62);

        const col = pct > 0.45 ? 0xfbbf24 : 0xef4444;
        g.lineStyle(10, col, 1);
        g.beginPath();
        g.arc(this.qteX, this.qteY, 62, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2, false);
        g.strokePath();

        //  Auto-demo nails the dodge cleanly just before expiry
        if (this.autoDemo && pct < 0.22)
        {
            this.resolveSuccess();
        }
        else if (this.qteRemaining <= 0)
        {
            this.resolveFail('TOO SLOW! HIT!');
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
