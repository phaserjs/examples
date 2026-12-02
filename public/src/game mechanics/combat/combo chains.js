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
        this.add.rectangle(400, 508, 800, 184, 0x1e1416, 0.92);
        this.add.rectangle(400, 418, 800, 4, 0x9a3412);

        this.add.text(400, 28, 'Combo Chains', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Three distinct slash animations for the combo chain
        this.anims.create({
            key: 'idle',
            frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });
        this.anims.create({
            key: 'atk1',
            frames: this.anims.generateFrameNames('knight', { prefix: 'attack_A/frame', start: 0, end: 13, zeroPad: 4 }),
            frameRate: 28,
            repeat: 0
        });
        this.anims.create({
            key: 'atk2',
            frames: this.anims.generateFrameNames('knight', { prefix: 'attack_B/frame', start: 0, end: 12, zeroPad: 4 }),
            frameRate: 28,
            repeat: 0
        });
        this.anims.create({
            key: 'atk3',
            frames: this.anims.generateFrameNames('knight', { prefix: 'attack_C/frame', start: 0, end: 13, zeroPad: 4 }),
            frameRate: 26,
            repeat: 0
        });

        this.knight = this.add.sprite(205, 418, 'knight', 'idle/frame0000').setOrigin(0.5, 1).setScale(3.1);
        this.knight.play('idle');

        this.ogre = this.add.image(385, 418, 'monsters', 'ogre').setOrigin(0.5, 1).setScale(0.92).setFlipX(true);
        this.ogreHomeX = 385;

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            lifespan: 420,
            speed: { min: 100, max: 280 },
            scale: { start: 0.5, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.barGfx = this.add.graphics();
        this.comboCount = 0;
        this.totalDamage = 0;
        this.windowTimer = 0;
        this.windowDuration = 750;
        this.cooldown = 0;
        this.autoDemo = true;

        //  Clean dark combo panel on right side (zero overlap with fighters)
        this.add.rectangle(662, 198, 232, 236, 0x0f172a, 0.78).setStrokeStyle(2, 0xf97316, 0.7);

        this.comboHeader = this.add.text(662, 98, 'COMBO CHAIN', {
            font: 'bold 16px Arial',
            fill: '#fdba74'
        }).setOrigin(0.5);

        //  Stacked hit feed (1 HIT, 2 HIT, 3 HIT, 4 HIT!)
        this.hitRows = [];
        for (let i = 0; i < 4; i++)
        {
            const t = this.add.text(662, 134 + i * 36, '', {
                font: 'bold 20px Arial',
                fill: '#64748b',
                stroke: '#000000',
                strokeThickness: 4
            }).setOrigin(0.5);
            this.hitRows.push(t);
        }

        this.dmgText = this.add.text(662, 294, 'TOTAL DMG: 0', {
            font: 'bold 15px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);

        this.windowLabel = this.add.text(400, 456, 'LINK WINDOW', {
            font: 'bold 14px Arial',
            fill: '#86efac'
        }).setOrigin(0.5);

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.triggerHit();
        });
        this.input.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.triggerHit();
        });

        this.add.text(400, 566, 'SPACE / Click rapidly during the green Link Window to chain escalating 4-hit combos', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        //  Auto-demo chains 1 -> 2 -> 3 -> 4 hits cleanly so thumbnail catches active combo
        this.runAutoCombo();
    }

    runAutoCombo ()
    {
        const delays = [ 180, 450, 740, 1080 ];
        delays.forEach((d) =>
        {
            this.time.delayedCall(d, () =>
            {
                if (this.autoDemo)
                {
                    this.triggerHit();
                }
            });
        });

        this.time.delayedCall(2600, () =>
        {
            if (this.autoDemo)
            {
                this.runAutoCombo();
            }
        });
    }

    triggerHit ()
    {
        if (this.cooldown > 0)
        {
            return;
        }

        if (this.comboCount >= 4)
        {
            this.resetCombo();
        }

        this.comboCount++;
        const anims = [ 'atk1', 'atk2', 'atk1', 'atk3' ];
        const damages = [ 10, 16, 24, 48 ];
        const names = [ '1 HIT  Jab', '2 HIT  Slash', '3 HIT  Cross', '4 HIT  FINISHER!' ];
        const dmg = damages[this.comboCount - 1];
        this.totalDamage += dmg;

        this.knight.play(anims[this.comboCount - 1], true);
        this.knight.once('animationcomplete', () => this.knight.play('idle', true));

        this.cooldown = 160;
        this.windowTimer = this.comboCount < 4 ? this.windowDuration : 900;

        //  Hit feedback scales with combo depth
        const isFinisher = this.comboCount === 4;
        this.ogre.setTint(isFinisher ? 0xfacc15 : 0xffffff).setTintMode(Phaser.TintModes.FILL);
        this.time.delayedCall(120, () => this.ogre.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));

        const push = 16 + this.comboCount * 14;
        this.tweens.add({
            targets: this.ogre,
            x: this.ogreHomeX + push,
            duration: 100,
            yoyo: !isFinisher,
            ease: 'Power2'
        });
        if (isFinisher)
        {
            this.cameras.main.shake(140, 0.009);
            this.time.delayedCall(600, () =>
            {
                this.tweens.add({ targets: this.ogre, x: this.ogreHomeX, duration: 300, ease: 'Sine.easeOut' });
            });
        }

        this.sparks.explode(10 + this.comboCount * 6, this.ogre.x - 25, this.ogre.y - 95);

        const pop = this.add.text(this.ogre.x - 10, this.ogre.y - 165, isFinisher ? `CRIT -${dmg}!` : `-${dmg}`, {
            font: isFinisher ? 'bold 30px Arial' : 'bold 22px Arial',
            fill: isFinisher ? '#facc15' : '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: pop.y - 50, alpha: 0, duration: 650, onComplete: () => pop.destroy() });

        //  Update stacked hit feed
        for (let i = 0; i < 4; i++)
        {
            if (i < this.comboCount)
            {
                const active = i === this.comboCount - 1;
                this.hitRows[i]
                    .setText(names[i])
                    .setColor(active ? (isFinisher ? '#facc15' : '#38bdf8') : '#94a3b8')
                    .setScale(active ? 1.12 : 0.92);
            }
            else
            {
                this.hitRows[i].setText('');
            }
        }
        this.dmgText.setText(`TOTAL DMG: ${this.totalDamage}`);
    }

    resetCombo ()
    {
        this.comboCount = 0;
        this.totalDamage = 0;
        this.windowTimer = 0;
        this.hitRows.forEach((t) => t.setText(''));
        this.dmgText.setText('TOTAL DMG: 0');
    }

    update (time, delta)
    {
        if (this.cooldown > 0)
        {
            this.cooldown = Math.max(0, this.cooldown - delta);
        }

        if (this.windowTimer > 0)
        {
            this.windowTimer -= delta;
            if (this.windowTimer <= 0)
            {
                this.resetCombo();
            }
        }

        //  Draw link timing window gauge
        this.barGfx.clear();
        this.barGfx.fillStyle(0x0f172a, 0.9);
        this.barGfx.fillRoundedRect(240, 474, 320, 22, 6);
        this.barGfx.lineStyle(2, 0x475569, 1);
        this.barGfx.strokeRoundedRect(240, 474, 320, 22, 6);

        if (this.windowTimer > 0)
        {
            const ratio = Phaser.Math.Clamp(this.windowTimer / this.windowDuration, 0, 1);
            const color = this.comboCount === 4 ? 0xfacc15 : (ratio > 0.25 ? 0x22c55e : 0xf97316);
            this.barGfx.fillStyle(color, 1);
            this.barGfx.fillRoundedRect(243, 477, 314 * ratio, 16, 4);
            this.windowLabel.setText(this.comboCount === 4 ? 'FINISHER COMPLETE!' : 'LINK WINDOW OPEN — HIT AGAIN!');
        }
        else
        {
            this.windowLabel.setText('PRESS SPACE / CLICK TO START COMBO');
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
