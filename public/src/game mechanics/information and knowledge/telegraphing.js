class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/cavern1.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 495, 800, 125, 0x1c1917, 0.92).setStrokeStyle(3, 0x78350f);

        this.add.text(400, 26, 'Telegraphing', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#1a0a06', strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        //  Attack phase indicator bar at top
        this.phaseText = this.add.text(400, 68, 'BOSS WIND-UP — READ THE TELL!', {
            fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold',
            color: '#fde047', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.add.rectangle(400, 98, 360, 16, 0x0f172a, 0.9).setStrokeStyle(2, 0xf59e0b);
        this.windupBar = this.add.rectangle(222, 98, 10, 12, 0xfacc15).setOrigin(0, 0.5);

        this.streakText = this.add.text(755, 68, 'DODGES: 0', {
            fontFamily: 'monospace', fontSize: '14px', fontStyle: 'bold',
            color: '#4ade80', stroke: '#000000', strokeThickness: 4
        }).setOrigin(1, 0.5);

        //  Telegraph lane & strike graphics
        this.teleGfx = this.add.graphics().setDepth(4);
        this.strikeGfx = this.add.graphics().setDepth(12);

        //  Hero (left) and Boss (right)
        this.heroBaseX = 215;
        this.heroBaseY = 408;
        this.hero = this.add.image(this.heroBaseX, this.heroBaseY, 'monsters', 'hero-warrior')
            .setScale(0.64).setDepth(8);

        this.bossBaseX = 615;
        this.bossBaseY = 368;
        this.boss = this.add.image(this.bossBaseX, this.bossBaseY, 'monsters', 'magmagolem')
            .setScale(0.95).setFlipX(true).setDepth(8);

        this.warnMark = this.add.text(this.bossBaseX - 18, 226, '!', {
            fontFamily: 'Arial', fontSize: '58px', fontStyle: 'bold',
            color: '#facc15', stroke: '#7f1d1d', strokeThickness: 8
        }).setOrigin(0.5).setDepth(15);

        this.cueLabel = this.add.text(420, 290, '', {
            fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold',
            color: '#fef08a', backgroundColor: '#7f1d1d', padding: { x: 10, y: 4 }
        }).setOrigin(0.5).setDepth(14);

        this.feedback = this.add.text(215, 292, '', {
            fontFamily: 'Arial', fontSize: '20px', fontStyle: 'bold',
            color: '#4ade80', stroke: '#000000', strokeThickness: 5
        }).setOrigin(0.5).setDepth(16).setAlpha(0);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow' ], lifespan: 380, speed: { min: 70, max: 190 },
            scale: { start: 0.45, end: 0 }, blendMode: 'ADD', emitting: false
        }).setDepth(15);

        //  Clickable dodge controls + keyboard
        this.makeBtn(245, 514, 'JUMP (UP / W)', 0x0284c7, () => this.triggerAction('JUMP'));
        this.makeBtn(400, 514, 'DUCK (DOWN / S)', 0x7c3aed, () => this.triggerAction('DUCK'));
        this.makeBtn(555, 514, 'DASH BACK (LEFT)', 0x059669, () => this.triggerAction('BACK'));

        this.add.text(400, 572, 'Watch the Boss telegraph & red danger lane, then JUMP, DUCK, or DASH BACK before the strike lands!', {
            fontFamily: 'Arial', fontSize: '13px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('W,S,A,SPACE');

        this.attacks = [
            { name: 'HIGH FIRE BEAM', counter: 'DUCK', y: 365, h: 62, cue: 'TELEGRAPH: HIGH BEAM → DUCK!' },
            { name: 'LOW SHOCKWAVE', counter: 'JUMP', y: 446, h: 48, cue: 'TELEGRAPH: GROUND WAVE → JUMP!' },
            { name: 'METEOR LUNGE', counter: 'BACK', y: 404, h: 120, cue: 'TELEGRAPH: HEAVY SLAM → DASH BACK!' }
        ];

        this.autoDemo = true;
        this.dodges = 0;
        this.attackIdx = 0;
        this.phase = 'WINDUP';
        this.timer = 0.15; //  Guarantees glowing telegraph phase across the 500..1300ms window
        this.playerState = 'IDLE';
        this.playerTimer = 0;
        this.resolvedThisStrike = false;
    }

    makeBtn (x, y, text, fill, fn)
    {
        const b = this.add.rectangle(x, y, 144, 34, fill)
            .setStrokeStyle(2, 0xffffff, 0.75).setInteractive({ useHandCursor: true }).setDepth(18);
        this.add.text(x, y, text, { fontFamily: 'Arial', fontSize: '12px', fontStyle: 'bold', color: '#ffffff' })
            .setOrigin(0.5).setDepth(19);
        b.on('pointerdown', () =>
        {
            this.autoDemo = false;
            fn();
        });
    }

    triggerAction (action)
    {
        this.playerState = action;
        this.playerTimer = 0.68;
    }

    showFeedback (msg, color)
    {
        this.feedback.setText(msg).setColor(color).setPosition(this.hero.x, 300).setAlpha(1);
        this.tweens.killTweensOf(this.feedback);
        this.tweens.add({ targets: this.feedback, y: 262, alpha: 0, duration: 750, ease: 'Cubic.easeOut' });
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const atk = this.attacks[this.attackIdx];

        //  Read player keyboard input
        if (Phaser.Input.Keyboard.JustDown(this.cursors.up) || Phaser.Input.Keyboard.JustDown(this.keys.W) || Phaser.Input.Keyboard.JustDown(this.keys.SPACE))
        {
            this.autoDemo = false;
            this.triggerAction('JUMP');
        }
        else if (Phaser.Input.Keyboard.JustDown(this.cursors.down) || Phaser.Input.Keyboard.JustDown(this.keys.S))
        {
            this.autoDemo = false;
            this.triggerAction('DUCK');
        }
        else if (Phaser.Input.Keyboard.JustDown(this.cursors.left) || Phaser.Input.Keyboard.JustDown(this.keys.A))
        {
            this.autoDemo = false;
            this.triggerAction('BACK');
        }

        //  Update hero dodge pose
        if (this.playerTimer > 0)
        {
            this.playerTimer = Math.max(0, this.playerTimer - dt);
            if (this.playerTimer === 0)
            {
                this.playerState = 'IDLE';
            }
        }

        const targetX = this.playerState === 'BACK' ? this.heroBaseX - 115 : this.heroBaseX;
        const targetY = this.playerState === 'JUMP' ? this.heroBaseY - 108 : (this.playerState === 'DUCK' ? this.heroBaseY + 34 : this.heroBaseY);
        const targetScaleY = this.playerState === 'DUCK' ? 0.36 : 0.64;

        this.hero.x = Phaser.Math.Linear(this.hero.x, targetX, dt * 16);
        this.hero.y = Phaser.Math.Linear(this.hero.y, targetY, dt * 16);
        this.hero.scaleY = Phaser.Math.Linear(this.hero.scaleY, targetScaleY, dt * 16);

        //  Boss telegraph -> strike -> recover cycle
        this.timer += dt;
        this.teleGfx.clear();
        this.strikeGfx.clear();

        if (this.phase === 'WINDUP')
        {
            const p = Phaser.Math.Clamp(this.timer / 1.65, 0, 1);
            this.windupBar.width = Math.max(6, p * 356);
            this.windupBar.setFillStyle(p > 0.72 ? 0xef4444 : 0xfacc15);
            this.phaseText.setText(`1. TELEGRAPH: ${atk.name} (${Math.round(p * 100)}%)`).setColor('#fde047');
            this.cueLabel.setText(atk.cue).setVisible(true);

            //  Boss rears back and pulses bright warning glow
            this.boss.x = this.bossBaseX + p * 34;
            this.boss.setTint(Math.floor(time / 90) % 2 ? 0xffbb55 : 0xffffff);
            this.warnMark.setVisible(true).setScale(0.95 + Math.sin(time * 0.025) * 0.16);

            //  Draw unmistakable red danger zone preview
            const flash = 0.22 + Math.abs(Math.sin(time * 0.015)) * 0.22;
            const zoneX = atk.counter === 'BACK' ? 140 : 40;
            const zoneW = atk.counter === 'BACK' ? 430 : 530;
            this.teleGfx.fillStyle(0xef4444, flash);
            this.teleGfx.fillRect(zoneX, atk.y - atk.h / 2, zoneW, atk.h);
            this.teleGfx.lineStyle(3, 0xfef08a, 0.9);
            this.teleGfx.strokeRect(zoneX, atk.y - atk.h / 2, zoneW, atk.h);

            //  Auto-demo reacts cleanly right before the strike fires
            if (this.autoDemo && p > 0.78 && this.playerState === 'IDLE')
            {
                this.triggerAction(atk.counter);
            }

            if (this.timer >= 1.65)
            {
                this.phase = 'STRIKE';
                this.timer = 0;
                this.resolvedThisStrike = false;
                this.sparks.explode(20, this.bossBaseX - 60, atk.y);
            }
        }
        else if (this.phase === 'STRIKE')
        {
            const p = Phaser.Math.Clamp(this.timer / 0.45, 0, 1);
            this.boss.x = Phaser.Math.Linear(this.boss.x, this.bossBaseX - 54, dt * 18);
            this.boss.clearTint();
            this.warnMark.setVisible(false);
            this.cueLabel.setVisible(false);
            this.phaseText.setText(`2. STRIKE! ${atk.name}`).setColor('#f87171');

            const beamX = Phaser.Math.Linear(560, 40, Math.min(1, p * 2.2));
            this.strikeGfx.fillStyle(0xf97316, 0.9);
            this.strikeGfx.fillRoundedRect(beamX, atk.y - atk.h * 0.36, 560 - beamX, atk.h * 0.72, 12);
            this.strikeGfx.fillStyle(0xfef08a, 0.95);
            this.strikeGfx.fillRoundedRect(beamX + 8, atk.y - atk.h * 0.16, Math.max(10, 550 - beamX), atk.h * 0.32, 6);

            if (!this.resolvedThisStrike && p > 0.25)
            {
                this.resolvedThisStrike = true;
                if (this.playerState === atk.counter)
                {
                    this.dodges++;
                    this.streakText.setText(`DODGES: ${this.dodges}`);
                    this.showFeedback('PERFECT DODGE!', '#4ade80');
                    this.sparks.explode(14, this.hero.x, this.hero.y);
                }
                else
                {
                    this.dodges = 0;
                    this.streakText.setText('DODGES: 0');
                    this.cameras.main.shake(150, 0.01);
                    this.showFeedback('HIT! WATCH THE TELL', '#f87171');
                }
            }

            if (this.timer >= 0.45)
            {
                this.phase = 'RECOVER';
                this.timer = 0;
            }
        }
        else
        {
            this.boss.x = Phaser.Math.Linear(this.boss.x, this.bossBaseX, dt * 6);
            this.windupBar.width = 6;
            this.phaseText.setText('3. RECOVERY — NEXT TELEGRAPH INCOMING...').setColor('#94a3b8');

            if (this.timer >= 0.85)
            {
                this.attackIdx = (this.attackIdx + 1) % this.attacks.length;
                this.phase = 'WINDUP';
                this.timer = 0;
            }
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
