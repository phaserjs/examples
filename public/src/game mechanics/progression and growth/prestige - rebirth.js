class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/nebula.jpg');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setDisplaySize(800, 600);
        this.add.rectangle(400, 300, 800, 600, 0x090d16, 0.52);

        this.add.text(400, 26, 'Prestige / Rebirth', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Start on Run 3 (x3 permanent multiplier) nearly full so rebirth loop shines immediately!
        this.rebirths = 2;
        this.mult = 3;
        this.gold = 340;
        this.goal = 500;
        this.autoDemo = true;

        //  Left Vault Bar showing current Run progress filling up
        this.add.rectangle(160, 304, 210, 420, 0x0f172a, 0.9).setStrokeStyle(2, 0x475569);
        this.add.text(160, 118, 'RUN GOLD VAULT', { font: 'bold 15px Arial', fill: '#fde047' }).setOrigin(0.5);
        this.vaultGfx = this.add.graphics();
        this.vaultTxt = this.add.text(160, 476, '', { font: 'bold 16px Arial', fill: '#ffffff' }).setOrigin(0.5);
        this.rateTxt = this.add.text(160, 498, '', { font: 'bold 13px Arial', fill: '#4ade80' }).setOrigin(0.5);

        //  Right Cosmic Multiplier Panel
        this.add.rectangle(535, 224, 444, 256, 0x0f172a, 0.9).setStrokeStyle(3, 0xa855f7);
        this.ring = this.add.circle(406, 224, 72, 0xa855f7, 0.16).setStrokeStyle(4, 0xfacc15);
        this.multText = this.add.text(406, 214, 'x3', {
            font: 'bold 54px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5);
        this.add.text(406, 258, 'PERMANENT MULT', { font: 'bold 11px Arial', fill: '#e9d5ff' }).setOrigin(0.5);

        this.runText = this.add.text(516, 134, '', { font: 'bold 20px Arial', fill: '#f8fafc' });
        this.historyText = this.add.text(516, 174, '', {
            font: 'bold 14px Arial',
            fill: '#cbd5e1',
            lineSpacing: 10
        });

        this.coinIcon = this.add.image(160, 152, 'match3', 'Match3_Icon_28').setDisplaySize(38, 38);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'white' ],
            lifespan: 550,
            speed: { min: 70, max: 240 },
            scale: { start: 0.48, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Interactive Mine & Rebirth buttons
        const mineBtn = this.add.rectangle(418, 412, 206, 52, 0x2563eb)
            .setStrokeStyle(2, 0x93c5fd)
            .setInteractive({ useHandCursor: true });
        this.add.text(418, 412, '[SPACE] MINE GOLD', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);

        this.rebirthBtn = this.add.rectangle(648, 412, 218, 52, 0x334155)
            .setStrokeStyle(3, 0xfacc15)
            .setInteractive({ useHandCursor: true });
        this.rebirthTxt = this.add.text(648, 412, 'REBIRTH (500G)', { font: 'bold 14px Arial', fill: '#fde047' }).setOrigin(0.5);

        mineBtn.on('pointerdown', () => { this.autoDemo = false; this.mineBurst(); });
        this.rebirthBtn.on('pointerdown', () => { this.autoDemo = false; this.doRebirth(); });
        this.input.keyboard.on('keydown-SPACE', () => { this.autoDemo = false; this.mineBurst(); });

        this.resetBanner = this.add.text(535, 482, 'Reset gold to 0 at 500G to gain +1x permanent speed!', {
            font: 'bold 15px Arial',
            fill: '#c084fc'
        }).setOrigin(0.5);

        this.refreshText();

        this.add.text(400, 568, 'Press SPACE to mine faster, then click REBIRTH at 500G to reset progress for a permanent multiplier!', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);
    }

    mineBurst ()
    {
        const gain = 32 * this.mult;
        this.gold = Math.min(this.goal, this.gold + gain);
        this.sparks.explode(10, 160, 220);

        const pop = this.add.text(160, 210, `+${gain}G`, {
            font: 'bold 18px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: 160, alpha: 0, duration: 550, onComplete: () => pop.destroy() });
    }

    doRebirth ()
    {
        if (this.gold < this.goal)
        {
            return;
        }
        this.gold = 0;
        this.rebirths++;
        this.mult = 1 + this.rebirths;
        this.sparks.explode(42, 406, 224);
        this.tweens.add({ targets: this.multText, scale: 1.35, duration: 220, yoyo: true, ease: 'Back.easeOut' });

        this.resetBanner.setText(`REBIRTH!  Progress Reset -> Permanent x${this.mult} Speed!`).setColor('#facc15');
        this.refreshText();
    }

    refreshText ()
    {
        this.multText.setText(`x${this.mult}`);
        this.runText.setText(`RUN ${this.rebirths + 1}   (Rebirths: ${this.rebirths})`);
        this.historyText.setText([
            `Run 1:   x1  (Base Rate)`,
            `Run 2:   x2  (2x Faster)`,
            `Run 3:   x3  (3x Faster)`,
            `Next :   x${this.mult + 1}  at ${this.goal}G`
        ].join('\n'));
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const perSec = 38 * this.mult;
        this.gold = Math.min(this.goal, this.gold + perSec * dt);

        if (this.autoDemo && this.gold >= this.goal)
        {
            this.doRebirth();
            if (this.rebirths > 5)
            {
                this.rebirths = 0;
                this.mult = 1;
                this.refreshText();
            }
        }

        const ratio = Phaser.Math.Clamp(this.gold / this.goal, 0, 1);
        const ready = this.gold >= this.goal;

        this.vaultTxt.setText(`${Math.floor(this.gold)} / ${this.goal} G`);
        this.rateTxt.setText(`+${perSec} G / sec`);
        this.ring.setScale(1 + Math.sin(time * 0.005) * 0.05);

        this.rebirthBtn.setFillStyle(ready ? 0xd97706 : 0x1e293b);
        this.rebirthTxt.setText(ready ? `REBIRTH! -> x${this.mult + 1}` : `REBIRTH (${this.goal}G)`).setColor(ready ? '#ffffff' : '#94a3b8');

        this.vaultGfx.clear();
        this.vaultGfx.fillStyle(0x1e293b, 1);
        this.vaultGfx.fillRoundedRect(102, 184, 116, 266, 10);
        const fillH = Math.max(8, 258 * ratio);
        this.vaultGfx.fillStyle(ready ? 0x4ade80 : 0xfacc15, 1);
        this.vaultGfx.fillRoundedRect(106, 188 + (258 - fillH), 108, fillH, 8);
        this.vaultGfx.lineStyle(2, 0x64748b, 1);
        this.vaultGfx.strokeRoundedRect(102, 184, 116, 266, 10);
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
