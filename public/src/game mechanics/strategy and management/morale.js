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
        this.add.image(400, 300, 'bg').setDisplaySize(800, 600);
        this.add.rectangle(400, 466, 800, 68, 0x1e293b, 0.85);
        this.add.rectangle(400, 540, 800, 120, 0x0f172a, 0.95);

        this.add.text(400, 26, 'Morale', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top Squad Morale Meter with marked 30% Rout Threshold
        this.add.rectangle(400, 86, 610, 52, 0x0f172a, 0.9).setStrokeStyle(2, 0x475569);
        this.add.text(114, 86, 'MORALE', { font: 'bold 14px Arial', fill: '#cbd5e1' }).setOrigin(0, 0.5);
        this.add.rectangle(390, 86, 390, 24, 0x1e293b).setStrokeStyle(2, 0x475569);
        this.moraleFill = this.add.rectangle(197, 86, 200, 18, 0xef4444).setOrigin(0, 0.5);

        //  30% Rout threshold tick mark
        const tickX = 197 + 0.30 * 386;
        this.add.rectangle(tickX, 86, 3, 30, 0xffffff).setDepth(5);
        this.add.text(tickX, 118, 'ROUT (30%)', { font: 'bold 11px Arial', fill: '#fca5a5' }).setOrigin(0.5);

        this.moraleText = this.add.text(600, 86, '24%', { font: 'bold 20px Arial', fill: '#f87171' }).setOrigin(0, 0.5);

        //  Flashing ROUT! / STEADY status banner
        this.statusBanner = this.add.text(350, 188, 'ROUT! SQUAD FLEEING!', {
            font: 'bold 34px Arial',
            fill: '#ef4444',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5);

        //  Knight animations
        this.anims.create({
            key: 'guard',
            frames: this.anims.generateFrameNames('knight', { prefix: 'guard/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });
        this.anims.create({
            key: 'run',
            frames: this.anims.generateFrameNames('knight', { prefix: 'run/frame', start: 0, end: 7, zeroPad: 4 }),
            frameRate: 14,
            repeat: -1
        });

        //  6 Squad soldiers facing the Magma Golem
        this.soldiers = [];
        for (let i = 0; i < 6; i++)
        {
            const homeX = 155 + i * 56;
            const s = this.add.sprite(homeX, 444, 'knight', 'guard/frame0000')
                .setOrigin(0.5, 1)
                .setScale(2.3);
            s.homeX = homeX;
            s.play('guard');
            this.soldiers.push(s);
        }

        //  Menacing enemy monster on the right
        this.boss = this.add.image(672, 344, 'monsters', 'magmagolem').setScale(0.95);
        this.tweens.add({
            targets: this.boss,
            y: 334,
            duration: 900,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        this.shockwave = this.add.circle(650, 355, 24, 0xef4444, 0).setStrokeStyle(4, 0xf97316, 0);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            lifespan: 450,
            speed: { min: 60, max: 180 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(30);

        //  Interactive Morale commands
        const rallyBtn = this.add.rectangle(215, 514, 215, 44, 0x16a34a)
            .setStrokeStyle(2, 0x86efac)
            .setInteractive({ useHandCursor: true });
        this.add.text(215, 514, 'RALLY HORN (+55%)', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        rallyBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.rallySquad();
        });

        const fearBtn = this.add.rectangle(445, 514, 205, 44, 0xdc2626)
            .setStrokeStyle(2, 0xfca5a5)
            .setInteractive({ useHandCursor: true });
        this.add.text(445, 514, 'ENEMY WAR CRY (-35%)', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        fearBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.enemyWarCry();
        });

        const braceBtn = this.add.rectangle(640, 514, 152, 44, 0x2563eb)
            .setStrokeStyle(2, 0x93c5fd)
            .setInteractive({ useHandCursor: true });
        this.add.text(640, 514, 'HOLD LINE (+20%)', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        braceBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.morale = Math.min(100, this.morale + 20);
        });

        this.add.text(400, 574, 'Enemy intimidation drains squad Morale below 30% triggering a ROUT  |  Sound the Rally Horn to reform!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        //  Start near the breaking point so the ROUT! dramatic moment triggers right around 550ms
        this.morale = 42;
        this.autoDemo = true;
        this.routedTime = 0;
    }

    rallySquad ()
    {
        this.morale = Math.min(100, this.morale + 55);
        this.routedTime = 0;
        this.sparks.explode(22, 320, 380);
        this.soldiers.forEach((s) =>
        {
            if (s.x < 40)
            {
                s.x = 40;
            }
        });
    }

    enemyWarCry ()
    {
        this.morale = Math.max(5, this.morale - 35);
        this.shockwave.setPosition(645, 355).setScale(1).setStrokeStyle(5, 0xf97316, 0.9);
        this.tweens.add({
            targets: this.shockwave,
            scale: 9,
            alpha: 0,
            duration: 550,
            onComplete: () => { this.shockwave.setAlpha(1).setStrokeStyle(4, 0xf97316, 0); }
        });
        this.cameras.main.shake(160, 0.005);
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        //  Boss aura steadily erodes morale
        this.morale = Math.max(8, this.morale - dt * 24);
        const isRouting = this.morale < 30;
        const isWavering = !isRouting && this.morale < 55;

        //  Update morale meter & banner
        const col = isRouting ? 0xef4444 : isWavering ? 0xf59e0b : 0x22c55e;
        const hex = isRouting ? '#f87171' : isWavering ? '#fbbf24' : '#4ade80';
        this.moraleFill.width = (this.morale / 100) * 386;
        this.moraleFill.setFillStyle(col);
        this.moraleText.setText(`${Math.round(this.morale)}%`).setColor(hex);

        if (isRouting)
        {
            this.statusBanner.setText('ROUT!').setColor('#ef4444').setAlpha(0.6 + Math.sin(time * 0.015) * 0.4);
            this.routedTime += delta;
            if (this.autoDemo && this.routedTime >= 2200)
            {
                this.rallySquad();
            }
        }
        else if (isWavering)
        {
            this.statusBanner.setText('WAVERING...').setColor('#fbbf24').setAlpha(0.95);
        }
        else
        {
            this.statusBanner.setText('HOLDING THE LINE').setColor('#4ade80').setAlpha(0.95);
        }

        //  Animate squad behavior based on morale state
        for (let i = 0; i < this.soldiers.length; i++)
        {
            const s = this.soldiers[i];
            if (isRouting)
            {
                s.setFlipX(true);
                s.play('run', true);
                s.x = Math.max(44 + i * 44, s.x - (135 + i * 6) * dt);
                s.setTint(0xfca5a5);
            }
            else
            {
                s.clearTint();
                s.setFlipX(false);
                if (Math.abs(s.x - s.homeX) > 4)
                {
                    s.play('run', true);
                    s.x = Phaser.Math.Linear(s.x, s.homeX, dt * 4.5);
                }
                else
                {
                    s.play('guard', true);
                    s.x = s.homeX + (isWavering ? Math.sin(time * 0.04 + i) * 3 : 0);
                }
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
