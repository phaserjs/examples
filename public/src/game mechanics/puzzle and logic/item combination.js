class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('icons', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x28263e);

        this.add.text(400, 28, 'Item Combination', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#0b0918', strokeThickness: 5
        }).setOrigin(0.5);

        this.hudText = this.add.text(400, 68, 'RECIPES DISCOVERED: 0 / 3', {
            fontFamily: 'monospace', fontSize: '15px', fontStyle: 'bold', color: '#fde047'
        }).setOrigin(0.5);

        //  Workbench crafting panel
        this.add.rectangle(400, 224, 650, 224, 0x111528, 0.92).setStrokeStyle(3, 0x6366f1);
        this.add.text(400, 134, 'CRAFTING WORKBENCH', {
            fontFamily: 'monospace', fontSize: '13px', fontStyle: 'bold', color: '#94a3b8'
        }).setOrigin(0.5);

        this.slotA = { x: 210, y: 224 };
        this.slotB = { x: 370, y: 224 };
        this.slotOut = { x: 580, y: 224 };

        [ this.slotA, this.slotB ].forEach((s) =>
        {
            this.add.rectangle(s.x, s.y, 102, 102, 0x1e293b).setStrokeStyle(3, 0x64748b);
        });
        this.outFrame = this.add.rectangle(this.slotOut.x, this.slotOut.y, 118, 118, 0x1e293b).setStrokeStyle(3, 0xfacc15);

        this.add.text(290, 224, '+', { fontFamily: 'Arial', fontSize: '36px', fontStyle: 'bold', color: '#94a3b8' }).setOrigin(0.5);
        this.add.text(472, 224, '=', { fontFamily: 'Arial', fontSize: '36px', fontStyle: 'bold', color: '#facc15' }).setOrigin(0.5);

        this.resultLabel = this.add.text(this.slotOut.x, 304, 'SELECT 2 ITEMS', {
            fontFamily: 'monospace', fontSize: '14px', fontStyle: 'bold', color: '#4ade80'
        }).setOrigin(0.5);

        //  Inventory bar along bottom
        this.add.rectangle(400, 444, 690, 146, 0x0f172a, 0.94).setStrokeStyle(2, 0x475569);
        this.add.text(400, 386, 'INVENTORY  (CLICK ANY TWO ITEMS TO COMBINE)', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#94a3b8'
        }).setOrigin(0.5);

        this.add.text(400, 568, 'Click any two inventory items to combine them on the workbench and discover all 3 recipes', {
            fontFamily: 'Arial', fontSize: '14px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.burst = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'white', 'green' ],
            speed: { min: 55, max: 165 },
            scale: { start: 0.34, end: 0 },
            lifespan: 480,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(11);

        this.items = [
            { id: 'ruby', name: 'Ruby', frame: 'Match3_Icon_17' },
            { id: 'coin', name: 'Gold Coin', frame: 'Match3_Icon_28' },
            { id: 'apple', name: 'Apple', frame: 'Match3_Icon_10' },
            { id: 'jam', name: 'Berry Jam', frame: 'Match3_Icon_07' },
            { id: 'crystal', name: 'Ice Shard', frame: 'Match3_Icon_19' },
            { id: 'milk', name: 'Alch. Milk', frame: 'Match3_Icon_04' }
        ];

        this.recipes = [
            { a: 'ruby', b: 'coin', outName: 'SUN AMULET', key: 'star', frame: null, color: '#fde047' },
            { a: 'apple', b: 'jam', outName: 'MAGIC PIE', key: 'icons', frame: 'Match3_Icon_03', color: '#fb923c' },
            { a: 'crystal', b: 'milk', outName: 'FROST POTION', key: 'icons', frame: 'Match3_Icon_23', color: '#38bdf8' }
        ];

        this.cards = [];
        this.selected = [];
        this.discovered = new Set();
        this.tempSprites = [];
        this.manual = false;
        this.demoIdx = 0;

        this.items.forEach((item, i) =>
        {
            const x = 125 + i * 110;
            const y = 452;
            const box = this.add.rectangle(0, 0, 96, 102, 0x1e293b).setStrokeStyle(2, 0x64748b);
            const icon = this.add.image(0, -12, 'icons', item.frame).setDisplaySize(54, 54);
            const txt = this.add.text(0, 34, item.name, {
                fontFamily: 'Arial', fontSize: '12px', fontStyle: 'bold', color: '#f1f5f9'
            }).setOrigin(0.5);

            const cont = this.add.container(x, y, [ box, icon, txt ])
                .setSize(96, 102).setInteractive({ useHandCursor: true }).setDepth(6);
            const card = { ...item, x, y, box, cont };
            cont.on('pointerdown', () =>
            {
                this.manual = true;
                this.pickItem(card);
            });
            this.cards.push(card);
        });

        //  Auto-demo displays forged Recipe 1 right away, then cycles smoothly through all recipes
        this.combineCards(this.cards[0], this.cards[1], true);
        this.demoIdx = 1;
        this.time.addEvent({
            delay: 2400,
            loop: true,
            callback: () => { if (!this.manual) this.runDemoRecipe(); }
        });
    }

    runDemoRecipe ()
    {
        const rec = this.recipes[this.demoIdx % this.recipes.length];
        this.demoIdx++;
        this.clearBench();
        const cardA = this.cards.find((c) => c.id === rec.a);
        const cardB = this.cards.find((c) => c.id === rec.b);
        this.combineCards(cardA, cardB);
    }

    clearBench ()
    {
        this.tempSprites.forEach((s) => s.destroy());
        this.tempSprites = [];
        this.cards.forEach((c) => c.box.setStrokeStyle(2, 0x64748b));
        this.selected = [];
    }

    pickItem (card)
    {
        if (this.selected.length >= 2) this.clearBench();
        if (this.selected.includes(card)) return;

        this.selected.push(card);
        card.box.setStrokeStyle(3, 0xfacc15);

        if (this.selected.length === 1)
        {
            const s = this.add.image(card.x, card.y, 'icons', card.frame).setDisplaySize(58, 58).setDepth(10);
            this.tempSprites.push(s);
            this.tweens.add({ targets: s, x: this.slotA.x, y: this.slotA.y, duration: 220, ease: 'Quad.easeOut' });
            this.resultLabel.setText('PICK SECOND ITEM...').setColor('#94a3b8');
        }
        else
        {
            const [ a, b ] = this.selected;
            this.clearBench();
            this.combineCards(a, b);
        }
    }

    combineCards (cardA, cardB, instant = false)
    {
        cardA.box.setStrokeStyle(3, 0x4ade80);
        cardB.box.setStrokeStyle(3, 0x4ade80);

        const sA = this.add.image(instant ? this.slotA.x : cardA.x, instant ? this.slotA.y : cardA.y, 'icons', cardA.frame)
            .setDisplaySize(60, 60).setDepth(10);
        const sB = this.add.image(instant ? this.slotB.x : cardB.x, instant ? this.slotB.y : cardB.y, 'icons', cardB.frame)
            .setDisplaySize(60, 60).setDepth(10);
        this.tempSprites.push(sA, sB);

        const finishCombine = () =>
        {
            const rec = this.recipes.find((r) =>
                (r.a === cardA.id && r.b === cardB.id) || (r.a === cardB.id && r.b === cardA.id)
            );

            if (rec)
            {
                this.discovered.add(rec.outName);
                this.hudText.setText(`RECIPES DISCOVERED: ${this.discovered.size} / ${this.recipes.length}`);
                this.burst.explode(14, this.slotOut.x, this.slotOut.y);

                const res = this.add.image(this.slotOut.x, this.slotOut.y, rec.key, rec.frame)
                    .setDisplaySize(instant ? 78 : 10, instant ? 78 : 10).setDepth(14);
                this.tempSprites.push(res);
                if (!instant)
                {
                    this.tweens.add({ targets: res, displayWidth: 78, displayHeight: 78, duration: 260, ease: 'Back.easeOut' });
                }
                else
                {
                    this.tweens.add({ targets: res, scale: res.scale * 1.08, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
                }

                this.outFrame.setStrokeStyle(4, 0x4ade80);
                this.resultLabel.setText(`FORGED: ${rec.outName}!`).setColor(rec.color);
            }
            else
            {
                this.outFrame.setStrokeStyle(4, 0xf43f5e);
                this.resultLabel.setText('NO MATCH — TRY ANOTHER PAIR').setColor('#fb7185');
                this.tweens.add({ targets: [ sA, sB ], angle: { from: -12, to: 12 }, duration: 70, yoyo: true, repeat: 2 });
            }
        };

        if (instant)
        {
            finishCombine();
            return;
        }

        this.tweens.add({ targets: sA, x: this.slotA.x, y: this.slotA.y, duration: 200, ease: 'Back.easeOut' });
        this.tweens.add({
            targets: sB, x: this.slotB.x, y: this.slotB.y, duration: 200, ease: 'Back.easeOut',
            onComplete: finishCombine
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e0d1c',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
