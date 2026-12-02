class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/casinotable.png');
        this.load.atlas('cards', 'assets/atlas/cards.png', 'assets/atlas/cards.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Bluffing', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Felt poker showdown ring
        const g = this.add.graphics();
        g.fillStyle(0x0b1d15, 0.84);
        g.fillRoundedRect(54, 62, 692, 396, 18);
        g.lineStyle(3, 0xd4af37, 0.9);
        g.strokeRoundedRect(54, 62, 692, 396, 18);

        //  Left: Bluffer (Rival) & Right: Caller (You)
        this.add.image(152, 306, 'monsters', 'swashbuckler').setScale(0.84);
        this.add.image(648, 306, 'monsters', 'hero-warrior').setScale(0.74).setFlipX(true);

        this.rivalChips = 10;
        this.youChips = 10;
        this.autoDemo = true;
        this.resolved = false;

        this.rivalChipsTxt = this.add.text(152, 392, '', { font: 'bold 16px Arial', fill: '#fb923c' }).setOrigin(0.5);
        this.youChipsTxt = this.add.text(648, 392, '', { font: 'bold 16px Arial', fill: '#38bdf8' }).setOrigin(0.5);

        //  Speech bubbles above both players
        this.claimBubble = this.makeBubble(210, 146, 224, 52, 0x1e293b, 0xfacc15, '"I PLAYED AN ACE!"');
        this.callBubble = this.makeBubble(590, 146, 212, 52, 0x1e293b, 0x94a3b8, 'CALL OR TRUST?');

        //  Center secret face-down card
        this.secretCard = this.add.image(400, 276, 'cards', 'back').setScale(0.82);

        this.verdictText = this.add.text(400, 412, '', {
            font: 'bold 22px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'green' ],
            lifespan: 460,
            speed: { min: 60, max: 170 },
            scale: { start: 0.42, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(20);

        //  Interactive Call / Believe / Next Hand buttons
        this.makeButton(218, 506, 172, 40, 'CALL "LIAR!"', 0xdc2626, () =>
        {
            this.autoDemo = false;
            this.resolve('call');
        });
        this.makeButton(406, 506, 166, 40, 'BELIEVE CLAIM', 0x16a34a, () =>
        {
            this.autoDemo = false;
            this.resolve('trust');
        });
        this.makeButton(590, 506, 158, 40, 'NEXT HAND', 0x2563eb, () =>
        {
            this.autoDemo = false;
            this.dealHand();
        });

        this.add.text(400, 570, 'Rival places a card face-down claiming "ACE!" — click CALL "LIAR!" to expose a bluff or BELIEVE to fold', {
            font: '14px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.dealHand(true);

        //  Auto-demo calls LIAR! right away to flip and expose the 2 of Clubs bluff!
        this.time.delayedCall(480, () =>
        {
            if (this.autoDemo && !this.resolved)
            {
                this.resolve('call');
            }
        });

        this.time.addEvent({
            delay: 2800,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                if (this.resolved)
                {
                    this.dealHand();
                }
                else
                {
                    this.resolve(Phaser.Math.RND.frac() < 0.7 ? 'call' : 'trust');
                }
            }
        });
    }

    makeBubble (x, y, w, h, fill, stroke, text)
    {
        const box = this.add.rectangle(x, y, w, h, fill, 0.95).setStrokeStyle(3, stroke);
        const txt = this.add.text(x, y, text, { font: 'bold 17px Arial', fill: '#ffffff' }).setOrigin(0.5);
        return { box, txt };
    }

    makeButton (x, y, w, h, label, color, onClick)
    {
        const btn = this.add.rectangle(x, y, w, h, color)
            .setStrokeStyle(2, 0xffffff, 0.75)
            .setInteractive({ useHandCursor: true });
        this.add.text(x, y, label, { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        btn.on('pointerdown', onClick);
        return btn;
    }

    dealHand (forceBluff)
    {
        this.resolved = false;
        this.isBluff = forceBluff !== undefined ? forceBluff : Phaser.Math.RND.frac() < 0.55;
        this.actualFrame = this.isBluff ? 'clubs2' : 'spadesAce';

        this.secretCard.setFrame('back').setScale(0.82);
        this.tweens.add({ targets: this.secretCard, y: { from: 244, to: 276 }, duration: 240, ease: 'Back.easeOut' });

        this.claimBubble.txt.setText('"I PLAYED AN ACE!"').setFill('#fde047');
        this.callBubble.box.setStrokeStyle(3, 0x94a3b8);
        this.callBubble.txt.setText('CALL OR TRUST?').setFill('#cbd5e1');
        this.verdictText.setText('Is it really an Ace, or a bluff?').setFill('#e2e8f0');
        this.refreshHUD();
    }

    resolve (choice)
    {
        if (this.resolved)
        {
            return;
        }
        this.resolved = true;

        if (choice === 'call')
        {
            this.callBubble.box.setStrokeStyle(3, 0xef4444);
            this.callBubble.txt.setText('"LIAR! SHOW IT!"').setFill('#f87171');
        }
        else
        {
            this.callBubble.box.setStrokeStyle(3, 0x22c55e);
            this.callBubble.txt.setText('"I BELIEVE YOU."').setFill('#4ade80');
        }

        //  Flip the secret card to expose truth or bluff
        this.tweens.add({
            targets: this.secretCard,
            scaleX: 0,
            duration: 140,
            onComplete: () =>
            {
                this.secretCard.setFrame(this.actualFrame);
                this.tweens.add({ targets: this.secretCard, scaleX: 0.82, duration: 160, ease: 'Back.easeOut' });

                if (choice === 'call' && this.isBluff)
                {
                    this.youChips += 3;
                    this.rivalChips = Math.max(1, this.rivalChips - 3);
                    this.verdictText.setText('BLUFF CAUGHT! (It was a 2)  YOU +3 CHIPS!').setFill('#4ade80');
                }
                else if (choice === 'call' && !this.isBluff)
                {
                    this.rivalChips += 3;
                    this.youChips = Math.max(1, this.youChips - 3);
                    this.verdictText.setText('WRONG CALL! It WAS an Ace!  RIVAL +3 CHIPS').setFill('#f87171');
                }
                else
                {
                    this.rivalChips += 1;
                    this.verdictText.setText(this.isBluff ? 'BLUFF SUCCEEDED! Rival got away with a 2!' : 'GOOD FOLD — It really was an Ace!').setFill('#fde047');
                }

                this.sparks.explode(18, 400, 276);
                this.refreshHUD();
            }
        });
    }

    refreshHUD ()
    {
        this.rivalChipsTxt.setText(`RIVAL: ${this.rivalChips} CHIPS`);
        this.youChipsTxt.setText(`YOU: ${this.youChips} CHIPS`);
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
