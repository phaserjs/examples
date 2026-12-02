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

        this.add.text(400, 26, 'Card Drafting', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Center draft booster tray
        const g = this.add.graphics();
        g.fillStyle(0x0b1d15, 0.84);
        g.fillRoundedRect(120, 66, 560, 212, 14);
        g.lineStyle(2, 0xd4af37, 0.85);
        g.strokeRoundedRect(120, 66, 560, 212, 14);

        this.packLabel = this.add.text(400, 86, 'PICK 1 CARD — PASS THE REST TO RIVAL →', {
            font: 'bold 14px Arial',
            fill: '#fde68a'
        }).setOrigin(0.5);

        //  Player & Rival portraits + drafted zones
        g.fillStyle(0x0f172a, 0.85);
        g.fillRoundedRect(36, 308, 434, 224, 14);
        g.lineStyle(2, 0x4ade80, 0.8);
        g.strokeRoundedRect(36, 308, 434, 224, 14);

        g.fillStyle(0x0f172a, 0.85);
        g.fillRoundedRect(496, 308, 268, 224, 14);
        g.lineStyle(2, 0x38bdf8, 0.8);
        g.strokeRoundedRect(496, 308, 268, 224, 14);

        this.add.circle(90, 424, 44, 0x1e293b).setStrokeStyle(3, 0x4ade80);
        this.add.image(90, 420, 'monsters', 'hero-warrior').setScale(0.56);
        this.add.text(90, 496, 'YOU', { font: 'bold 15px Arial', fill: '#4ade80' }).setOrigin(0.5);
        this.add.text(154, 322, 'YOUR DRAFTED HAND', { font: 'bold 14px Arial', fill: '#e2e8f0' });

        this.add.circle(710, 424, 44, 0x1e293b).setStrokeStyle(3, 0x38bdf8);
        this.add.image(710, 420, 'monsters', 'hero-mage').setScale(0.52).setFlipX(true);
        this.add.text(710, 496, 'RIVAL', { font: 'bold 15px Arial', fill: '#38bdf8' }).setOrigin(0.5);
        this.add.text(514, 322, 'RIVAL DRAFTED', { font: 'bold 14px Arial', fill: '#e2e8f0' });

        this.add.text(722, 170, 'PASS\n→', {
            font: 'bold 18px Arial',
            fill: '#fde047',
            align: 'center',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 420,
            speed: { min: 50, max: 140 },
            scale: { start: 0.35, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.packSprites = [];
        this.playerSprites = [];
        this.rivalSprites = [];
        this.busy = false;
        this.autoDemo = true;

        this.allFrames = [
            'spadesAce', 'heartsKing', 'diamondsQueen', 'clubsJack', 'spades10',
            'hearts9', 'diamondsAce', 'clubsKing', 'spadesQueen', 'heartsJack'
        ];

        const btn = this.add.rectangle(400, 256, 140, 30, 0x2563eb)
            .setStrokeStyle(2, 0xffffff, 0.7)
            .setInteractive({ useHandCursor: true });
        this.add.text(400, 256, 'NEW BOOSTER', { font: 'bold 12px Arial', fill: '#ffffff' }).setOrigin(0.5);
        btn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.startFreshDraft();
        });

        this.add.text(400, 570, 'Click a card from the center pack to keep it — remaining cards pass to the Rival who passes back', {
            font: '14px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.startFreshDraft(true);

        //  Auto-demo picks a card smoothly after letting the full pack display clearly
        this.time.delayedCall(1200, () =>
        {
            if (this.autoDemo && this.packSprites.length > 0)
            {
                this.draftCard(Math.floor(this.packSprites.length / 2));
            }
        });

        this.time.addEvent({
            delay: 2500,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo || this.busy)
                {
                    return;
                }
                if (this.packSprites.length === 0)
                {
                    this.startFreshDraft(false);
                }
                else
                {
                    this.draftCard(0);
                }
            }
        });
    }

    startFreshDraft (preSeed)
    {
        this.busy = false;
        this.clearGroup(this.packSprites);
        this.clearGroup(this.playerSprites);
        this.clearGroup(this.rivalSprites);

        const pool = Phaser.Utils.Array.Shuffle([ ...this.allFrames ]);
        this.packFrames = pool.slice(0, 5);
        this.rivalPack = pool.slice(5, 10);

        if (preSeed)
        {
            //  Pre-seed 1 drafted card each so the mechanic reads instantly
            this.addDraftedCard(this.packFrames.pop(), true);
            this.addDraftedCard(this.rivalPack.pop(), false);
        }

        this.layoutPack();
    }

    clearGroup (arr)
    {
        arr.forEach((s) => s.destroy());
        arr.length = 0;
    }

    layoutPack ()
    {
        this.clearGroup(this.packSprites);
        const count = this.packFrames.length;
        if (count === 0)
        {
            this.packLabel.setText('DRAFT COMPLETE! Click NEW BOOSTER to draft again.');
            return;
        }

        this.packLabel.setText(`PICK 1 OF ${count} CARDS — PASS ${count - 1} TO RIVAL →`);
        const spacing = 104;
        const startX = 400 - ((count - 1) * spacing) / 2;

        this.packFrames.forEach((frame, i) =>
        {
            const card = this.add.image(startX + i * spacing, 170, 'cards', frame)
                .setScale(0.62)
                .setInteractive({ useHandCursor: true });

            card.on('pointerover', () => this.tweens.add({ targets: card, y: 156, scale: 0.68, duration: 120 }));
            card.on('pointerout', () => this.tweens.add({ targets: card, y: 170, scale: 0.62, duration: 120 }));
            card.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.draftCard(i);
            });

            this.packSprites.push(card);
        });
    }

    draftCard (index)
    {
        if (this.busy || index >= this.packSprites.length)
        {
            return;
        }
        this.busy = true;

        const chosenSprite = this.packSprites[index];
        const chosenFrame = this.packFrames[index];
        const remaining = this.packFrames.filter((_, i) => i !== index);
        const targetX = 192 + this.playerSprites.length * 56;

        //  Keep chosen card -> slides down to player's drafted hand
        this.tweens.add({
            targets: chosenSprite,
            x: targetX,
            y: 422,
            scale: 0.56,
            duration: 420,
            ease: 'Cubic.easeOut',
            onComplete: () => this.sparks.explode(12, targetX, 422)
        });

        //  Pass remaining cards right toward the Rival
        this.packSprites.forEach((s, i) =>
        {
            s.disableInteractive();
            if (i !== index)
            {
                this.tweens.add({
                    targets: s,
                    x: 680,
                    y: 200,
                    alpha: 0.15,
                    scale: 0.44,
                    duration: 450,
                    ease: 'Quad.easeIn'
                });
            }
        });

        this.time.delayedCall(540, () =>
        {
            this.addDraftedCard(chosenFrame, true);

            //  Rival drafts 1 card from their pack and swaps packs with you
            if (this.rivalPack.length > 0)
            {
                this.addDraftedCard(this.rivalPack.pop(), false);
            }
            this.packFrames = this.rivalPack;
            this.rivalPack = remaining;
            this.busy = false;
            this.layoutPack();
        });
    }

    addDraftedCard (frame, isPlayer)
    {
        if (isPlayer)
        {
            const x = 192 + this.playerSprites.length * 56;
            const img = this.add.image(x, 422, 'cards', frame).setScale(0.56);
            this.playerSprites.push(img);
        }
        else
        {
            const x = 542 + this.rivalSprites.length * 24;
            const img = this.add.image(x, 422, 'cards', 'back').setScale(0.52);
            this.rivalSprites.push(img);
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
