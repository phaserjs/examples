class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('darkui', 'assets/ui/dark-ui.png', 'assets/ui/dark-ui.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Energy Timers', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#0f172a',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.maxEnergy = 5;
        this.energy = 3;
        this.rechargeDuration = 5000;
        this.rechargeTimer = 2100;
        this.stagesCleared = 2;
        this.spentCents = 0;

        //  Top Energy Meter Panel
        this.add.rectangle(400, 114, 680, 110, 0x0f172a, 0.92).setStrokeStyle(2, 0xfacc15);

        this.energyCountText = this.add.text(88, 86, 'ENERGY: 3 / 5', {
            font: 'bold 18px Arial',
            fill: '#fde047'
        }).setOrigin(0, 0.5);

        this.timerText = this.add.text(712, 86, '', {
            font: 'bold 16px Arial',
            fill: '#38bdf8'
        }).setOrigin(1, 0.5);

        //  5 Energy Bolt Slots
        this.boltSlots = [];
        for (let i = 0; i < this.maxEnergy; i++)
        {
            const bx = 290 + i * 56;
            const by = 92;
            const slot = this.add.circle(bx, by, 21, 0x1e293b).setStrokeStyle(2, 0x475569);
            const bolt = this.add.text(bx, by, '⚡', { font: 'bold 24px Arial', fill: '#facc15' }).setOrigin(0.5);
            this.boltSlots.push({ slot, bolt, bx, by });
        }

        //  Recharge Progress Bar (dark-ui)
        this.add.image(110, 144, 'darkui', 'track-empty').setOrigin(0, 0.5).setDisplaySize(580, 16);
        this.barFill = this.add.image(110, 144, 'darkui', 'track-yellow').setOrigin(0, 0.5).setDisplaySize(580, 16);

        //  Playable Mini-Stage Arena
        this.add.rectangle(400, 306, 680, 224, 0x1e293b, 0.92).setStrokeStyle(2, 0x475569);
        this.add.rectangle(400, 390, 680, 56, 0x14532d);
        this.add.rectangle(400, 364, 680, 8, 0x22c55e);

        this.statsText = this.add.text(88, 218, 'STAGES CLEARED: 2', {
            font: 'bold 16px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0, 0.5);

        this.spendText = this.add.text(712, 218, 'SKIP SPEND: $0.00', {
            font: 'bold 15px Arial',
            fill: '#fda4af'
        }).setOrigin(1, 0.5);

        this.anims.create({
            key: 'et-idle',
            frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });
        this.anims.create({
            key: 'et-attack',
            frames: this.anims.generateFrameNames('knight', { prefix: 'attack_A/frame', start: 0, end: 13, zeroPad: 4 }),
            frameRate: 24,
            repeat: 0
        });

        this.knight = this.add.sprite(245, 366, 'knight', 'idle/frame0000').setOrigin(0.5, 1).setScale(2.5);
        this.knight.play('et-idle');
        this.knight.on('animationcomplete-et-attack', () => this.knight.play('et-idle'));

        this.enemy = this.add.image(555, 364, 'monsters', 'slime').setOrigin(0.5, 1).setScale(0.65);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 450,
            speed: { min: 70, max: 200 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Action Buttons
        this.playBtn = this.add.rectangle(210, 474, 240, 56, 0x2563eb)
            .setStrokeStyle(2, 0x93c5fd)
            .setInteractive({ useHandCursor: true });
        this.playLabel = this.add.text(210, 474, 'PLAY STAGE (-1 ⚡)', {
            font: 'bold 16px Arial',
            fill: '#ffffff'
        }).setOrigin(0.5);
        this.playBtn.on('pointerdown', () => this.playStage());

        this.refillBtn = this.add.rectangle(502, 474, 240, 56, 0xd97706)
            .setStrokeStyle(2, 0xfde047)
            .setInteractive({ useHandCursor: true });
        this.add.text(502, 474, 'REFILL FULL ($0.99)', {
            font: 'bold 16px Arial',
            fill: '#ffffff'
        }).setOrigin(0.5);
        this.refillBtn.on('pointerdown', () => this.refillEnergy());

        this.waitBtn = this.add.rectangle(692, 474, 110, 56, 0x334155)
            .setStrokeStyle(2, 0x64748b)
            .setInteractive({ useHandCursor: true });
        this.add.text(692, 474, 'WAIT +5s', {
            font: 'bold 14px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);
        this.waitBtn.on('pointerdown', () => this.addOneEnergy());

        this.add.text(400, 566, 'Click PLAY STAGE (-1 ⚡) to battle  |  Wait for passive recharge or click REFILL FULL ($0.99) to skip', {
            font: '14px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        this.refreshMeter();

        //  Auto-play two quick battles so the screenshot shows active energy drain + live timer
        this.time.delayedCall(220, () => this.playStage());
        this.time.delayedCall(560, () => this.playStage());
    }

    playStage ()
    {
        if (this.energy <= 0)
        {
            this.cameras.main.shake(120, 0.005);
            this.floatText(400, 275, 'OUT OF ENERGY — WAIT OR REFILL!', '#f87171');
            return;
        }

        if (this.energy === this.maxEnergy)
        {
            this.rechargeTimer = 0;
        }

        this.energy--;
        this.stagesCleared++;
        this.statsText.setText(`STAGES CLEARED: ${this.stagesCleared}`);

        this.knight.play('et-attack');
        this.tweens.add({ targets: this.knight, x: 420, duration: 150, yoyo: true, ease: 'Power2' });
        this.tweens.add({ targets: this.enemy, x: 585, duration: 90, yoyo: true });

        this.sparks.explode(16, this.enemy.x, this.enemy.y - 44);
        this.floatText(this.enemy.x, this.enemy.y - 95, 'STAGE CLEAR! -1 ⚡', '#fde047');

        this.refreshMeter();
    }

    refillEnergy ()
    {
        if (this.energy >= this.maxEnergy)
        {
            this.floatText(502, 434, 'ENERGY ALREADY FULL!', '#38bdf8');
            return;
        }

        this.energy = this.maxEnergy;
        this.rechargeTimer = 0;
        this.spentCents += 99;
        this.spendText.setText(`SKIP SPEND: $${(this.spentCents / 100).toFixed(2)}`);

        this.sparks.explode(26, 400, 92);
        this.floatText(400, 175, 'INSTANT FULL REFILL! (+5 ⚡)', '#4ade80');
        this.refreshMeter();
    }

    addOneEnergy ()
    {
        if (this.energy < this.maxEnergy)
        {
            this.energy++;
            this.rechargeTimer = 0;
            const slot = this.boltSlots[this.energy - 1];
            this.sparks.explode(12, slot.bx, slot.by);
            this.floatText(slot.bx, slot.by - 28, '+1 ⚡', '#4ade80');
            this.refreshMeter();
        }
    }

    floatText (x, y, text, color)
    {
        const t = this.add.text(x, y, text, {
            font: 'bold 16px Arial',
            fill: color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.tweens.add({ targets: t, y: y - 34, alpha: 0, duration: 850, onComplete: () => t.destroy() });
    }

    refreshMeter ()
    {
        this.energyCountText.setText(`ENERGY: ${this.energy} / ${this.maxEnergy}`);

        this.boltSlots.forEach((b, i) =>
        {
            const lit = i < this.energy;
            b.slot.setFillStyle(lit ? 0x422006 : 0x1e293b).setStrokeStyle(2, lit ? 0xfacc15 : 0x475569);
            b.bolt.setAlpha(lit ? 1 : 0.2);
        });

        const hasEnergy = this.energy > 0;
        this.playBtn.setFillStyle(hasEnergy ? 0x2563eb : 0x334155).setStrokeStyle(2, hasEnergy ? 0x93c5fd : 0x475569);
        this.playLabel.setColor(hasEnergy ? '#ffffff' : '#94a3b8');
    }

    update (time, delta)
    {
        if (this.energy < this.maxEnergy)
        {
            this.rechargeTimer += delta;
            if (this.rechargeTimer >= this.rechargeDuration)
            {
                this.rechargeTimer -= this.rechargeDuration;
                this.addOneEnergy();
            }

            const ratio = this.rechargeTimer / this.rechargeDuration;
            const secsLeft = Math.ceil((this.rechargeDuration - this.rechargeTimer) / 1000);
            this.timerText.setText(`Next ⚡ in 0:0${secsLeft}`);
            this.barFill.setCrop(0, 0, Math.max(4, Math.floor(592 * ratio)), 18);
        }
        else
        {
            this.timerText.setText('ENERGY FULL');
            this.barFill.setCrop(0, 0, 592, 18);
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
