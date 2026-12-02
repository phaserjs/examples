class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.image('saw', 'assets/sprites/saw.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 524, 800, 152, 0x0f172a, 0.94);
        this.add.rectangle(400, 448, 800, 4, 0x64748b);

        this.add.text(400, 26, 'Loss on Death', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  HUD Pills: Carried Souls & Dropped Corpse Pile
        this.add.rectangle(166, 76, 262, 42, 0x0f172a, 0.88).setStrokeStyle(2, 0x94a3b8);
        this.carriedText = this.add.text(166, 76, 'CARRIED SOULS: 0', { font: 'bold 17px Arial', fill: '#94a3b8' }).setOrigin(0.5);

        this.add.rectangle(634, 76, 262, 42, 0x0f172a, 0.88).setStrokeStyle(2, 0xfacc15);
        this.droppedText = this.add.text(634, 76, 'DROPPED PILE: 250', { font: 'bold 17px Arial', fill: '#facc15' }).setOrigin(0.5);

        this.bannerText = this.add.text(400, 134, 'SOULS DROPPED ON DEATH — REACH YOUR ORB TO RECOVER!', {
            font: 'bold 17px Arial',
            fill: '#fbbf24',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Left Checkpoint Bonfire
        const gfx = this.add.graphics();
        gfx.fillStyle(0x78350f, 1);
        gfx.fillRect(68, 434, 48, 12);
        gfx.fillStyle(0x451a03, 1);
        gfx.fillRect(76, 426, 32, 10);
        this.add.text(92, 466, 'BONFIRE', { font: 'bold 12px Arial', fill: '#fbbf24' }).setOrigin(0.5);

        this.add.particles(92, 424, 'flares', {
            frame: [ 'red', 'yellow' ],
            lifespan: 480,
            speedY: { min: -75, max: -30 },
            speedX: { min: -16, max: 16 },
            scale: { start: 0.36, end: 0 },
            blendMode: 'ADD',
            frequency: 55
        });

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
            frameRate: 12,
            repeat: -1
        });
        this.anims.create({
            key: 'die',
            frames: this.anims.generateFrameNames('knight', { prefix: 'die/frame', start: 0, end: 9, zeroPad: 4 }),
            frameRate: 14,
            repeat: 0
        });

        this.groundY = 446;
        this.knight = this.add.sprite(225, this.groundY, 'knight', 'run/frame0000').setOrigin(0.5, 1).setScale(2.7);
        this.knight.play('run');
        this.vy = 0;
        this.isDead = false;

        //  Spinning saw hazard in the middle
        this.saw = this.add.image(420, 412, 'saw').setScale(0.55);

        //  Dropped soul orb / bloodstain (starts pre-dropped at right so mechanic is instantly clear!)
        this.orbHalo = this.add.graphics();
        this.droppedOrb = this.add.image(655, 404, 'match3', 'Match3_Icon_23').setDisplaySize(44, 44).setTint(0xfde047);
        this.droppedLabel = this.add.text(655, 358, '250 SOULS', {
            font: 'bold 15px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Bonus collectible soul gem on far right
        this.bonusSoul = this.add.image(742, 408, 'match3', 'Match3_Icon_31').setDisplaySize(32, 32);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'white' ],
            lifespan: 460,
            speed: { min: 65, max: 200 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.carriedSouls = 0;
        this.droppedSouls = 250;
        this.droppedX = 655;
        this.autoDemo = true;
        this.demoPhase = 'recover';

        //  Interactive Trigger Death test button
        const dieBtn = this.add.rectangle(682, 504, 186, 36, 0x991b1b)
            .setStrokeStyle(2, 0xf87171)
            .setInteractive({ useHandCursor: true });
        this.add.text(682, 504, 'TRIGGER DEATH [K]', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        dieBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.killKnight();
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keyA = this.input.keyboard.addKey('A');
        this.keyD = this.input.keyboard.addKey('D');
        this.keySpace = this.input.keyboard.addKey('SPACE');

        this.input.keyboard.on('keydown-K', () => { this.autoDemo = false; this.killKnight(); });
        this.input.keyboard.on('keydown', () => { this.autoDemo = false; });

        this.refreshHud();

        this.add.text(400, 568, 'LEFT / RIGHT (A / D) to run  |  UP / SPACE to jump the saw  |  Touch your glowing Soul Orb to recover!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    killKnight ()
    {
        if (this.isDead)
        {
            return;
        }
        this.isDead = true;
        this.knight.play('die');
        this.knight.setTint(0xff4444).setTintMode(Phaser.TintModes.FILL);
        this.time.delayedCall(180, () => this.knight.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));

        //  Drop carried souls at death site (overwriting any unrecovered pile!)
        if (this.carriedSouls > 0)
        {
            const lostPrev = this.droppedSouls > 0;
            this.droppedSouls = this.carriedSouls;
            this.carriedSouls = 0;
            this.droppedX = Phaser.Math.Clamp(this.knight.x, 190, 710);
            this.droppedOrb.setPosition(this.droppedX, 404).setVisible(true);
            this.droppedLabel.setPosition(this.droppedX, 358).setText(`${this.droppedSouls} SOULS`).setVisible(true);
            this.bannerText.setText(lostPrev ? 'YOU DIED — PREVIOUS PILE LOST!' : 'YOU DIED — SOULS DROPPED AT CORPSE!').setColor('#f87171');
        }
        else
        {
            this.bannerText.setText('YOU DIED — RESPAWNING AT BONFIRE...').setColor('#f87171');
        }

        this.refreshHud();

        this.time.delayedCall(1250, () =>
        {
            this.isDead = false;
            this.knight.setPosition(115, this.groundY).setFlipX(false);
            this.vy = 0;
            this.knight.play('idle');
            if (this.droppedSouls > 0)
            {
                this.bannerText.setText('SOULS DROPPED ON DEATH — REACH YOUR ORB TO RECOVER!').setColor('#fbbf24');
            }
            this.demoPhase = 'recover';
        });
    }

    refreshHud ()
    {
        this.carriedText.setText(`CARRIED SOULS: ${this.carriedSouls}`).setColor(this.carriedSouls > 0 ? '#facc15' : '#94a3b8');
        this.droppedText.setText(this.droppedSouls > 0 ? `DROPPED PILE: ${this.droppedSouls}` : 'DROPPED PILE: NONE');
        this.droppedText.setColor(this.droppedSouls > 0 ? '#facc15' : '#64748b');
    }

    floatMsg (x, y, text, color)
    {
        const t = this.add.text(x, y, text, {
            font: 'bold 18px Arial',
            fill: color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: t, y: y - 44, alpha: 0, duration: 820, onComplete: () => t.destroy() });
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.saw.rotation += 4.5 * dt;

        //  Pulse dropped soul orb
        this.orbHalo.clear();
        if (this.droppedSouls > 0)
        {
            const pulse = 0.6 + 0.4 * Math.sin(time * 0.008);
            this.orbHalo.fillStyle(0xfacc15, 0.22 * pulse);
            this.orbHalo.fillCircle(this.droppedX, 404, 34 + pulse * 8);
            this.orbHalo.lineStyle(2.5, 0xfde047, 0.85 * pulse);
            this.orbHalo.strokeCircle(this.droppedX, 404, 26 + pulse * 6);
            this.droppedOrb.y = 404 + Math.sin(time * 0.006) * 5;
        }

        if (this.bonusSoul.visible)
        {
            this.bonusSoul.y = 408 + Math.sin(time * 0.007 + 2) * 5;
        }

        if (this.isDead)
        {
            return;
        }

        let vx = 0;
        let wantJump = false;

        if (this.autoDemo)
        {
            if (this.demoPhase === 'recover')
            {
                vx = 148;
                //  Jump cleanly over the saw while recovering dropped souls
                if (this.knight.x > 330 && this.knight.x < 370 && this.knight.y >= this.groundY - 1)
                {
                    wantJump = true;
                }
            }
            else if (this.demoPhase === 'riskyReturn')
            {
                vx = -155;
            }
        }
        else
        {
            if (this.cursors.left.isDown || this.keyA.isDown)
            {
                vx = -210;
            }
            else if (this.cursors.right.isDown || this.keyD.isDown)
            {
                vx = 210;
            }
            if ((this.cursors.up.isDown || this.keySpace.isDown) && this.knight.y >= this.groundY - 1)
            {
                wantJump = true;
            }
        }

        if (wantJump)
        {
            this.vy = -490;
        }

        this.vy += 1280 * dt;
        this.knight.y = Math.min(this.groundY, this.knight.y + this.vy * dt);
        if (this.knight.y >= this.groundY)
        {
            this.vy = 0;
        }

        if (vx !== 0)
        {
            this.knight.x = Phaser.Math.Clamp(this.knight.x + vx * dt, 60, 760);
            this.knight.setFlipX(vx < 0);
            this.knight.play('run', true);
        }
        else
        {
            this.knight.play('idle', true);
        }

        //  Saw hazard collision
        if (Phaser.Math.Distance.Between(this.knight.x, this.knight.y - 30, this.saw.x, this.saw.y) < 42)
        {
            this.killKnight();
            return;
        }

        //  Recover dropped soul orb
        if (this.droppedSouls > 0 && Math.abs(this.knight.x - this.droppedX) < 34)
        {
            const recovered = this.droppedSouls;
            this.carriedSouls += recovered;
            this.droppedSouls = 0;
            this.droppedOrb.setVisible(false);
            this.droppedLabel.setVisible(false);
            this.sparks.explode(26, this.droppedX, 400);
            this.floatMsg(this.droppedX, 345, `+${recovered} SOULS RECOVERED!`, '#4ade80');
            this.bannerText.setText(`RECOVERED ${recovered} SOULS!`).setColor('#4ade80');
            this.refreshHud();

            if (this.autoDemo)
            {
                this.time.delayedCall(900, () => { this.demoPhase = 'riskyReturn'; });
            }
        }

        //  Bonus soul pickup on far right
        if (this.bonusSoul.visible && Math.abs(this.knight.x - this.bonusSoul.x) < 32)
        {
            this.carriedSouls += 100;
            this.bonusSoul.setVisible(false);
            this.sparks.explode(14, this.bonusSoul.x, 400);
            this.floatMsg(this.bonusSoul.x, 360, '+100 SOULS', '#38bdf8');
            this.refreshHud();
            this.time.delayedCall(4000, () => this.bonusSoul.setVisible(true));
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
