class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.image('firstaid', 'assets/sprites/firstaid.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Persistent Consequences', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#090d16', strokeThickness: 5
        }).setOrigin(0.5);

        //  Split-screen panels: Chapter 1 (left) -> Chapter 5 (right)
        this.add.rectangle(202, 304, 360, 404, 0x0f172a, 0.9).setStrokeStyle(2.5, 0x38bdf8);
        this.add.rectangle(598, 304, 360, 404, 0x0f172a, 0.9).setStrokeStyle(2.5, 0xfacc15);
        this.add.rectangle(202, 350, 344, 10, 0x334155);
        this.add.rectangle(598, 350, 344, 10, 0x334155);

        this.add.text(202, 122, 'CHAPTER 1: THE CROSSROADS', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold', color: '#38bdf8'
        }).setOrigin(0.5);
        this.add.text(598, 122, 'CHAPTER 5: FINAL SIEGE', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold', color: '#fde047'
        }).setOrigin(0.5);

        //  Chapter 1 actors
        this.ch1Hero = this.add.image(118, 286, 'monsters', 'hero-warrior').setScale(0.62);
        this.ch1Mara = this.add.image(282, 290, 'monsters', 'swashbuckler').setScale(0.64).setFlipX(true);
        this.gift = this.add.image(154, 276, 'firstaid').setScale(1.05).setDepth(10);
        this.ch1Note = this.add.text(202, 154, '★ MARA WILL REMEMBER THAT', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#fde047',
            backgroundColor: '#1e293b', padding: { x: 8, y: 4 }
        }).setOrigin(0.5);

        //  Chapter 1 interactive choice buttons
        this.helpBtn = this.add.rectangle(116, 444, 158, 48, 0x15803d)
            .setStrokeStyle(2.5, 0x4ade80).setInteractive({ useHandCursor: true });
        this.add.text(116, 444, 'SHARE SUPPLIES\n(Save Mara)', {
            fontFamily: 'Arial', fontSize: '12px', fontStyle: 'bold', color: '#ffffff', align: 'center'
        }).setOrigin(0.5);

        this.refuseBtn = this.add.rectangle(288, 444, 158, 48, 0x991b1b)
            .setStrokeStyle(2.5, 0xf87171).setInteractive({ useHandCursor: true });
        this.add.text(288, 444, 'LEAVE HER BEHIND\n(Keep Supplies)', {
            fontFamily: 'Arial', fontSize: '12px', fontStyle: 'bold', color: '#ffffff', align: 'center'
        }).setOrigin(0.5);

        this.helpBtn.on('pointerdown', () => { this.autoDemo = false; this.setChoice(true); });
        this.refuseBtn.on('pointerdown', () => { this.autoDemo = false; this.setChoice(false); });

        //  Chapter 5 actors & dynamic consequence visuals
        this.ch5Hero = this.add.image(494, 286, 'monsters', 'hero-warrior').setScale(0.62);
        this.ch5Mara = this.add.image(586, 290, 'monsters', 'swashbuckler').setScale(0.64);
        this.ch5Boss = this.add.image(702, 272, 'monsters', 'troll').setScale(0.52).setFlipX(true);
        this.shieldGfx = this.add.graphics().setDepth(9);

        this.ch5Quote = this.add.text(598, 174, '', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold', color: '#4ade80',
            backgroundColor: '#052e16', padding: { x: 10, y: 5 }
        }).setOrigin(0.5);

        this.ch5Outcome = this.add.text(598, 444, '', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold', color: '#bbf7d0',
            align: 'center', wordWrap: { width: 320 }
        }).setOrigin(0.5);

        //  Central Story Flag bridge linking Ch 1 -> Ch 5
        this.flagBox = this.add.rectangle(400, 68, 278, 30, 0x14532d).setStrokeStyle(2, 0x4ade80).setDepth(12);
        this.flagText = this.add.text(400, 68, 'STORY FLAG: saved_mara = TRUE', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#bbf7d0'
        }).setOrigin(0.5).setDepth(13);

        this.add.text(400, 294, '▶', {
            fontFamily: 'Arial', fontSize: '28px', fontStyle: 'bold', color: '#fde047', stroke: '#000000', strokeThickness: 5
        }).setOrigin(0.5).setDepth(12);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow', 'red' ], lifespan: 440, speed: { min: 45, max: 130 },
            scale: { start: 0.36, end: 0 }, blendMode: 'ADD', emitting: false
        }).setDepth(14);

        this.add.text(400, 568, 'Change your Chapter 1 decision on the left to watch your persisted story flag reshape Chapter 5 on the right', {
            fontFamily: 'Arial', fontSize: '13px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.autoDemo = true;
        this.savedMara = true;
        this.setChoice(true);

        this.time.addEvent({
            delay: 3200,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                this.setChoice(!this.savedMara);
            }
        });
    }

    setChoice (saved)
    {
        this.savedMara = saved;
        this.tweens.killTweensOf([ this.gift, this.ch5Mara, this.ch5Boss ]);
        this.shieldGfx.clear();

        this.helpBtn.setStrokeStyle(saved ? 4 : 1.5, 0x4ade80);
        this.refuseBtn.setStrokeStyle(!saved ? 4 : 1.5, 0xf87171);

        if (saved)
        {
            this.flagBox.setFillStyle(0x14532d).setStrokeStyle(2, 0x4ade80);
            this.flagText.setText('STORY FLAG: saved_mara = TRUE').setColor('#bbf7d0');
            this.ch1Note.setText('★ MARA WILL REMEMBER YOUR KINDNESS').setColor('#4ade80');
            this.ch1Mara.clearTint();

            this.gift.setPosition(144, 276).setVisible(true);
            this.tweens.add({
                targets: this.gift, x: 256, y: 276, duration: 360, ease: 'Cubic.easeOut',
                onComplete: () => this.sparks.explode(12, 266, 276)
            });

            //  Chapter 5 Payoff: Mara arrives to shield the player and repel the troll
            this.ch5Mara.setPosition(578, 290).setFlipX(false).clearTint();
            this.ch5Boss.setPosition(708, 272);
            this.shieldGfx.lineStyle(5, 0x4ade80, 0.95);
            this.shieldGfx.strokeEllipse(614, 286, 26, 98);
            this.ch5Quote.setText('"I owe you my life!"').setStyle({ color: '#4ade80', backgroundColor: '#052e16' });
            this.ch5Outcome.setText('CONSEQUENCE: Mara arrives in Chapter 5 to shield you and drive back the Troll!').setColor('#bbf7d0');
            this.sparks.explode(16, 600, 286);
        }
        else
        {
            this.flagBox.setFillStyle(0x7f1d1d).setStrokeStyle(2, 0xf87171);
            this.flagText.setText('STORY FLAG: saved_mara = FALSE').setColor('#fecaca');
            this.ch1Note.setText('★ MARA WILL REMEMBER YOUR BETRAYAL').setColor('#f87171');
            this.ch1Mara.setTint(0xfca5a5);
            this.gift.setVisible(false);

            //  Chapter 5 Payoff: Mara sides with the enemy boss to ambush you!
            this.ch5Mara.setPosition(632, 290).setFlipX(true).setTint(0xfca5a5);
            this.ch5Boss.setPosition(704, 272);
            this.shieldGfx.lineStyle(4, 0xef4444, 0.9);
            this.shieldGfx.lineBetween(590, 276, 540, 276);
            this.ch5Quote.setText('"You left me to die!"').setStyle({ color: '#fca5a5', backgroundColor: '#7f1d1d' });
            this.ch5Outcome.setText('CONSEQUENCE: Bitter from Chapter 1, Mara joins the Troll to ambush you!').setColor('#fecaca');
            this.sparks.explode(16, 626, 286);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b101d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
