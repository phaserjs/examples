class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/casinotable.png');
        this.load.atlas('cards', 'assets/atlas/cards.png', 'assets/atlas/cards.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Shuffled Decks', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Known 7-card pool (like a Tetris 7-bag or card deck)
        this.pool = [
            { frame: 'spadesAce', label: 'A♠', color: '#f8fafc' },
            { frame: 'heartsKing', label: 'K♥', color: '#fca5a5' },
            { frame: 'diamondsQueen', label: 'Q♦', color: '#fca5a5' },
            { frame: 'clubsJack', label: 'J♣', color: '#f8fafc' },
            { frame: 'spades10', label: '10♠', color: '#f8fafc' },
            { frame: 'hearts7', label: '7♥', color: '#fca5a5' },
            { frame: 'diamonds2', label: '2♦', color: '#fca5a5' }
        ];

        //  Draw pile panel & Drawn sequence panel
        const gfx = this.add.graphics();
        gfx.fillStyle(0x0b1d15, 0.78);
        gfx.fillRoundedRect(46, 58, 708, 174, 12);
        gfx.lineStyle(2, 0xd4af37, 0.8);
        gfx.strokeRoundedRect(46, 58, 708, 174, 12);

        gfx.fillStyle(0x0f172a, 0.85);
        gfx.fillRoundedRect(46, 246, 708, 42, 10);
        gfx.lineStyle(1.5, 0x38bdf8, 0.7);
        gfx.strokeRoundedRect(46, 246, 708, 42, 10);

        gfx.fillStyle(0x0b1d15, 0.78);
        gfx.fillRoundedRect(46, 302, 708, 174, 12);
        gfx.lineStyle(2, 0x4ade80, 0.75);
        gfx.strokeRoundedRect(46, 302, 708, 174, 12);

        //  Subtle 7-bag card slot outlines in both rows
        gfx.lineStyle(1.5, 0x334155, 0.75);
        for (let i = 0; i < 7; i++)
        {
            const sx = 112 + i * 96 - 40;
            gfx.strokeRoundedRect(sx, 105, 80, 108, 6);
            gfx.strokeRoundedRect(sx, 349, 80, 108, 6);
        }

        this.bagHeader = this.add.text(64, 68, 'SHUFFLED DRAW BAG', {
            font: 'bold 14px Arial',
            fill: '#fde047'
        });

        this.bagNumText = this.add.text(736, 68, 'BAG #1', {
            font: 'bold 14px Arial',
            fill: '#94a3b8'
        }).setOrigin(1, 0);

        this.add.text(64, 312, 'DRAWN SEQUENCE (PLAYED ORDER)', {
            font: 'bold 14px Arial',
            fill: '#86efac'
        });

        //  Known pool tracker pills (lets the player count remaining cards!)
        this.add.text(64, 267, 'KNOWN POOL:', {
            font: 'bold 13px Arial',
            fill: '#38bdf8'
        }).setOrigin(0, 0.5);

        this.trackerPills = this.pool.map((card, i) =>
        {
            const px = 208 + i * 78;
            const bg = this.add.rectangle(px, 267, 64, 26, 0x1e293b).setStrokeStyle(1.5, 0x4ade80);
            const txt = this.add.text(px, 267, card.label, {
                font: 'bold 14px Arial',
                fill: card.color
            }).setOrigin(0.5);
            return { frame: card.frame, bg, txt };
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 380,
            speed: { min: 50, max: 140 },
            scale: { start: 0.32, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.bagNumber = 0;
        this.peekMode = false;
        this.autoDemo = true;
        this.deckSprites = [];
        this.drawnCount = 0;

        //  Interactive buttons
        this.makeButton(196, 512, 198, 40, 'DRAW CARD (SPACE)', 0x16a34a, () =>
        {
            this.autoDemo = false;
            this.drawNextCard();
        });

        this.makeButton(410, 512, 184, 40, 'RESHUFFLE (R)', 0x2563eb, () =>
        {
            this.autoDemo = false;
            this.shuffleNewBag();
        });

        const peekBtn = this.makeButton(612, 512, 174, 40, 'PEEK BAG: OFF', 0x475569, () =>
        {
            this.autoDemo = false;
            this.peekMode = !this.peekMode;
            peekBtn.label.setText(this.peekMode ? 'PEEK BAG: ON' : 'PEEK BAG: OFF');
            this.refreshCardFaces();
        });

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.drawNextCard();
        });
        this.input.keyboard.on('keydown-R', () =>
        {
            this.autoDemo = false;
            this.shuffleNewBag();
        });

        this.add.text(400, 570, 'SPACE to draw  |  R to Fisher-Yates shuffle via Phaser.Utils.Array.Shuffle  |  Count cards still in bag', {
            font: '14px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Start with 1 shuffled bag cleanly laid out + 3 drawn cards so both rows & tracker look crisp right away
        this.shuffleNewBag(true);
        this.drawNextCard(true);
        this.drawNextCard(true);
        this.drawNextCard(true);

        this.time.addEvent({
            delay: 1450,
            loop: true,
            callback: () =>
            {
                if (this.autoDemo)
                {
                    if (this.drawnCount >= this.pool.length)
                    {
                        this.shuffleNewBag(false);
                    }
                    else
                    {
                        this.drawNextCard(false);
                    }
                }
            }
        });
    }

    makeButton (x, y, w, h, label, color, onClick)
    {
        const btn = this.add.rectangle(x, y, w, h, color)
            .setStrokeStyle(2, 0xffffff, 0.7)
            .setInteractive({ useHandCursor: true });
        const txt = this.add.text(x, y, label, { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        btn.on('pointerover', () => btn.setScale(1.04));
        btn.on('pointerout', () => btn.setScale(1));
        btn.on('pointerdown', onClick);
        return { btn, label: txt };
    }

    shuffleNewBag (instant)
    {
        for (const item of this.deckSprites)
        {
            item.sprite.destroy();
        }
        this.deckSprites = [];
        this.drawnCount = 0;
        this.bagNumber++;
        this.bagNumText.setText(`BAG #${this.bagNumber}`);

        //  Fisher-Yates shuffle of our known 7-card pool
        const order = Phaser.Utils.Array.Shuffle([ ...this.pool ]);

        order.forEach((card, i) =>
        {
            const x = 112 + i * 96;
            const sprite = this.add.image(instant ? x : 400, 158, 'cards', this.peekMode ? card.frame : 'back')
                .setScale(0.56)
                .setInteractive({ useHandCursor: true });

            sprite.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.drawNextCard(false);
            });

            if (!instant)
            {
                this.tweens.add({
                    targets: sprite,
                    x,
                    duration: 300,
                    delay: i * 24,
                    ease: 'Cubic.easeOut'
                });
            }

            this.deckSprites.push({ card, sprite, drawn: false });
        });

        this.updateUI();
    }

    drawNextCard (instant)
    {
        if (this.drawnCount >= this.deckSprites.length)
        {
            this.shuffleNewBag();
            return;
        }

        const idx = this.drawnCount;
        const entry = this.deckSprites[idx];
        entry.drawn = true;
        this.drawnCount++;

        const targetX = 112 + idx * 96;
        const targetY = 402;

        if (instant)
        {
            entry.sprite.setPosition(targetX, targetY).setFrame(entry.card.frame).setScale(0.56);
        }
        else
        {
            this.tweens.add({
                targets: entry.sprite,
                x: targetX,
                y: targetY,
                duration: 280,
                ease: 'Cubic.easeOut'
            });

            //  3D-style horizontal flip reveal
            this.tweens.add({
                targets: entry.sprite,
                scaleX: 0,
                duration: 130,
                onComplete: () =>
                {
                    entry.sprite.setFrame(entry.card.frame);
                    this.sparks.explode(10, targetX, targetY);
                    this.tweens.add({
                        targets: entry.sprite,
                        scaleX: 0.56,
                        duration: 150,
                        ease: 'Back.easeOut'
                    });
                }
            });
        }

        this.updateUI();
    }

    refreshCardFaces ()
    {
        for (const entry of this.deckSprites)
        {
            if (!entry.drawn)
            {
                entry.sprite.setFrame(this.peekMode ? entry.card.frame : 'back');
            }
        }
    }

    updateUI ()
    {
        const remaining = this.pool.length - this.drawnCount;
        this.bagHeader.setText(`SHUFFLED DRAW BAG  (${remaining} of ${this.pool.length} remaining)`);

        const drawnFrames = new Set(this.deckSprites.filter((d) => d.drawn).map((d) => d.card.frame));
        for (const pill of this.trackerPills)
        {
            const isDrawn = drawnFrames.has(pill.frame);
            pill.bg.setFillStyle(isDrawn ? 0x0f172a : 0x14532d, isDrawn ? 0.5 : 0.95);
            pill.bg.setStrokeStyle(1.5, isDrawn ? 0x334155 : 0x4ade80);
            pill.txt.setAlpha(isDrawn ? 0.35 : 1);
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
