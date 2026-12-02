class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 505, 800, 190, 0x111827, 0.94);
        this.add.rectangle(400, 412, 800, 4, 0x22c55e);

        this.add.text(400, 28, 'Stamina', {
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
            key: 'slash',
            frames: this.anims.generateFrameNames('knight', { prefix: 'attack_A/frame', start: 0, end: 13, zeroPad: 4 }),
            frameRate: 26,
            repeat: 0
        });
        this.anims.create({
            key: 'guard',
            frames: this.anims.generateFrameNames('knight', { prefix: 'guard/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 10,
            repeat: -1
        });

        this.knight = this.add.sprite(285, 412, 'knight', 'idle/frame0000').setOrigin(0.5, 1).setScale(3);
        this.knight.play('idle');

        this.golem = this.add.image(525, 412, 'monsters', 'stonegolem').setOrigin(0.5, 1).setScale(0.84).setFlipX(true);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow', 'white' ],
            lifespan: 380,
            speed: { min: 90, max: 220 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Stamina state
        this.maxStamina = 100;
        this.stamina = 100;
        this.ghostStamina = 100;
        this.regenDelay = 0;
        this.exhausted = false;
        this.blocking = false;
        this.autoDemo = true;

        this.barGfx = this.add.graphics();
        this.staminaLabel = this.add.text(400, 86, 'STAMINA: 100 / 100', {
            font: 'bold 18px Arial',
            fill: '#86efac',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.stateText = this.add.text(400, 146, 'REGENERATING', {
            font: 'bold 14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        //  Interactive action buttons
        this.makeBtn(220, 488, '[1] SLASH (-28)', 0x16a34a, () =>
        {
            this.autoDemo = false;
            this.doSlash();
        });
        this.makeBtn(400, 488, '[2] DODGE (-35)', 0x0284c7, () =>
        {
            this.autoDemo = false;
            this.doDodge();
        });
        this.makeBtn(580, 488, '[3] HEAVY (-45)', 0xd97706, () =>
        {
            this.autoDemo = false;
            this.doHeavy();
        });

        this.input.keyboard.on('keydown-ONE', () => { this.autoDemo = false; this.doSlash(); });
        this.input.keyboard.on('keydown-SPACE', () => { this.autoDemo = false; this.doSlash(); });
        this.input.keyboard.on('keydown-TWO', () => { this.autoDemo = false; this.doDodge(); });
        this.input.keyboard.on('keydown-THREE', () => { this.autoDemo = false; this.doHeavy(); });

        this.add.text(400, 566, '1/SPACE: Slash (-28)  |  2: Dodge (-35)  |  3: Heavy (-45)  |  Draining to 0 triggers Exhaustion lock', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        //  Auto-demo slashes rapidly to drain stamina visibly, hits exhaustion, then regenerates
        this.runAutoCycle();
    }

    makeBtn (x, y, label, color, cb)
    {
        const bg = this.add.rectangle(x, y, 160, 40, color, 0.95)
            .setStrokeStyle(2, 0xffffff, 0.45)
            .setInteractive({ useHandCursor: true });
        this.add.text(x, y, label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        bg.on('pointerdown', cb);
    }

    runAutoCycle ()
    {
        [ 200, 620, 1060, 1480 ].forEach((d) =>
        {
            this.time.delayedCall(d, () =>
            {
                if (this.autoDemo)
                {
                    this.doSlash();
                }
            });
        });
        this.time.delayedCall(3900, () =>
        {
            if (this.autoDemo)
            {
                this.runAutoCycle();
            }
        });
    }

    spendStamina (cost)
    {
        if (this.exhausted)
        {
            this.popText(this.knight.x, this.knight.y - 160, 'EXHAUSTED!', '#f87171');
            return false;
        }
        this.stamina = Math.max(0, this.stamina - cost);
        this.regenDelay = 650;
        if (this.stamina === 0)
        {
            this.exhausted = true;
            this.regenDelay = 950;
            this.popText(this.knight.x, this.knight.y - 165, 'OUT OF STAMINA!', '#f87171');
        }
        else
        {
            this.popText(this.knight.x, this.knight.y - 150, `-${cost} STAMINA`, '#fde047');
        }
        return true;
    }

    doSlash ()
    {
        if (!this.spendStamina(28))
        {
            return;
        }
        this.knight.play('slash', true);
        this.knight.once('animationcomplete', () => this.knight.play('idle', true));
        this.sparks.explode(14, this.golem.x - 45, this.golem.y - 95);
        this.golem.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        this.time.delayedCall(110, () => this.golem.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
    }

    doDodge ()
    {
        if (!this.spendStamina(35))
        {
            return;
        }
        this.tweens.add({ targets: this.knight, x: 205, duration: 180, yoyo: true, ease: 'Cubic.easeOut' });
    }

    doHeavy ()
    {
        if (!this.spendStamina(45))
        {
            return;
        }
        this.knight.play('slash', true);
        this.knight.once('animationcomplete', () => this.knight.play('idle', true));
        this.sparks.explode(24, this.golem.x - 40, this.golem.y - 95);
        this.cameras.main.shake(110, 0.006);
        this.golem.setTint(0xfacc15).setTintMode(Phaser.TintModes.FILL);
        this.time.delayedCall(150, () => this.golem.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
    }

    popText (x, y, txt, color)
    {
        const t = this.add.text(x, y, txt, {
            font: 'bold 18px Arial',
            fill: color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: t, y: y - 40, alpha: 0, duration: 680, onComplete: () => t.destroy() });
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        if (this.regenDelay > 0)
        {
            this.regenDelay = Math.max(0, this.regenDelay - delta);
        }
        else if (this.stamina < this.maxStamina)
        {
            const rate = this.exhausted ? 26 : 38;
            this.stamina = Math.min(this.maxStamina, this.stamina + rate * dt);
            if (this.exhausted && this.stamina >= 40)
            {
                this.exhausted = false;
            }
        }

        this.ghostStamina = Phaser.Math.Linear(this.ghostStamina, this.stamina, Math.min(1, delta * 0.008));

        //  Draw Stamina Bar with cost notches and ghost drain
        this.barGfx.clear();
        const bx = 180;
        const by = 104;
        const bw = 440;
        const bh = 26;

        this.barGfx.fillStyle(0x0f172a, 0.95);
        this.barGfx.fillRoundedRect(bx, by, bw, bh, 6);
        this.barGfx.lineStyle(2, this.exhausted ? 0xef4444 : 0x475569, 1);
        this.barGfx.strokeRoundedRect(bx, by, bw, bh, 6);

        //  White ghost drain bar
        this.barGfx.fillStyle(0xffffff, 0.75);
        this.barGfx.fillRoundedRect(bx + 3, by + 3, (bw - 6) * (this.ghostStamina / this.maxStamina), bh - 6, 4);

        //  Active stamina fill
        const col = this.exhausted ? 0xef4444 : (this.stamina < 30 ? 0xf59e0b : 0x22c55e);
        this.barGfx.fillStyle(col, 1);
        this.barGfx.fillRoundedRect(bx + 3, by + 3, (bw - 6) * (this.stamina / this.maxStamina), bh - 6, 4);

        //  25% segment notches
        this.barGfx.lineStyle(2, 0x0f172a, 0.55);
        for (let i = 1; i < 4; i++)
        {
            const nx = bx + (bw / 4) * i;
            this.barGfx.lineBetween(nx, by + 2, nx, by + bh - 2);
        }

        this.staminaLabel
            .setText(`STAMINA: ${Math.round(this.stamina)} / ${this.maxStamina}`)
            .setColor(this.exhausted ? '#f87171' : '#86efac');

        if (this.exhausted)
        {
            this.stateText.setText('EXHAUSTED — MUST RECOVER TO 40% BEFORE ACTING').setColor('#f87171');
        }
        else if (this.regenDelay > 0)
        {
            this.stateText.setText('REGEN PAUSED AFTER ACTION').setColor('#fde047');
        }
        else if (this.stamina < 100)
        {
            this.stateText.setText('REGENERATING STAMINA...').setColor('#4ade80');
        }
        else
        {
            this.stateText.setText('FULL STAMINA — READY').setColor('#94a3b8');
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
