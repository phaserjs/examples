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

        this.add.text(400, 26, 'Hidden Roles', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Council table panel
        const g = this.add.graphics();
        g.fillStyle(0x0b1720, 0.86);
        g.fillRoundedRect(34, 62, 732, 412, 16);
        g.lineStyle(2, 0xd4af37, 0.85);
        g.strokeRoundedRect(34, 62, 732, 412, 16);

        this.banner = this.add.text(400, 92, 'WHO IS THE TRAITOR?  Read clues & click a suspect to accuse!', {
            font: 'bold 16px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);

        const roster = [
            { name: 'WARRIOR', frame: 'hero-warrior' },
            { name: 'MAGE', frame: 'hero-mage' },
            { name: 'RANGER', frame: 'hero-ranger' },
            { name: 'SCOUT', frame: 'scout' },
            { name: 'PIRATE', frame: 'swashbuckler' }
        ];

        this.suspects = roster.map((s, i) =>
        {
            const x = 112 + i * 144;
            const ring = this.add.circle(x, 224, 48, 0x1e293b).setStrokeStyle(3, 0x64748b);
            const hero = this.add.image(x, 220, 'monsters', s.frame).setScale(0.54);
            const nameTxt = this.add.text(x, 282, s.name, { font: 'bold 13px Arial', fill: '#f8fafc' }).setOrigin(0.5);

            const clueTxt = this.add.text(x, 142, '', {
                font: '11px Arial',
                fill: '#e2e8f0',
                backgroundColor: '#1e293b',
                padding: { x: 6, y: 4 },
                align: 'center'
            }).setOrigin(0.5);

            const card = this.add.image(x, 368, 'cards', 'back')
                .setScale(0.58)
                .setInteractive({ useHandCursor: true });

            const roleTxt = this.add.text(x, 444, '? SECRET ?', {
                font: 'bold 13px Arial',
                fill: '#94a3b8'
            }).setOrigin(0.5);

            const node = { ...s, x, ring, hero, nameTxt, clueTxt, card, roleTxt, revealed: false };

            card.on('pointerover', () =>
            {
                if (!node.revealed) card.setScale(0.64);
            });
            card.on('pointerout', () => card.setScale(0.58));
            card.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.accuse(i);
            });

            return node;
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow' ],
            lifespan: 450,
            speed: { min: 60, max: 160 },
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(20);

        this.makeButton(286, 514, 174, 38, 'REVEAL ALL ROLES', 0xdc2626, () =>
        {
            this.autoDemo = false;
            this.revealAll();
        });
        this.makeButton(514, 514, 174, 38, 'SHUFFLE NEW ROUND', 0x2563eb, () =>
        {
            this.autoDemo = false;
            this.startRound();
        });

        this.add.text(400, 570, 'One secret Traitor hides among 4 Loyal heroes — inspect the clues and click a card to flip their hidden role!', {
            font: '14px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.autoDemo = true;
        this.startRound(3);

        //  Auto-demo reveals one innocent, then dramatically reveals the Traitor
        this.time.delayedCall(500, () =>
        {
            if (this.autoDemo)
            {
                this.accuse(3);
            }
        });

        this.time.addEvent({
            delay: 3200,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                if (this.suspects[this.traitorIdx].revealed)
                {
                    this.startRound();
                }
                else
                {
                    this.accuse(this.traitorIdx);
                }
            }
        });
    }

    makeButton (x, y, w, h, label, color, onClick)
    {
        const btn = this.add.rectangle(x, y, w, h, color)
            .setStrokeStyle(2, 0xffffff, 0.75)
            .setInteractive({ useHandCursor: true });
        this.add.text(x, y, label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        btn.on('pointerdown', onClick);
        return btn;
    }

    startRound (forcedTraitor)
    {
        this.traitorIdx = forcedTraitor !== undefined ? forcedTraitor : Phaser.Math.Between(0, 4);
        const loyalClues = [
            '"I guarded the\nmain gate."',
            '"Saw shadow near\nwest vault."',
            '"Was brewing\npotions."',
            '"Checking watch\ntower logs."'
        ];

        let c = 0;
        this.suspects.forEach((s, i) =>
        {
            s.revealed = false;
            s.card.setFrame('back').setScale(0.58).clearTint();
            s.ring.setStrokeStyle(3, 0x64748b);
            s.roleTxt.setText('? SECRET ?').setFill('#94a3b8');
            if (i === this.traitorIdx)
            {
                s.clueTxt.setText('"Vault? I was...\nuh, asleep!"').setFill('#fca5a5');
            }
            else
            {
                s.clueTxt.setText(loyalClues[c++]).setFill('#e2e8f0');
            }
        });

        this.banner.setText('WHO IS THE TRAITOR?  Click a face-down card to accuse!').setFill('#fde047');
    }

    accuse (index)
    {
        const s = this.suspects[index];
        if (s.revealed)
        {
            return;
        }
        s.revealed = true;
        const isTraitor = index === this.traitorIdx;

        //  Crisp 2-stage card flip tween
        this.tweens.add({
            targets: s.card,
            scaleX: 0,
            duration: 140,
            onComplete: () =>
            {
                s.card.setFrame(isTraitor ? 'joker' : 'heartsAce');
                if (isTraitor)
                {
                    s.card.setTint(0xff8888);
                }
                this.tweens.add({ targets: s.card, scaleX: 0.58, duration: 160, ease: 'Back.easeOut' });

                s.ring.setStrokeStyle(4, isTraitor ? 0xef4444 : 0x22c55e);
                s.roleTxt.setText(isTraitor ? '★ TRAITOR! ★' : 'LOYAL').setFill(isTraitor ? '#f87171' : '#4ade80');
                this.sparks.explode(isTraitor ? 22 : 10, s.x, 368);

                if (isTraitor)
                {
                    this.banner.setText(`CAUGHT! ${s.name} WAS THE SECRET TRAITOR!`).setFill('#f87171');
                }
                else
                {
                    this.banner.setText(`${s.name} is LOYAL — keep searching for the Traitor!`).setFill('#4ade80');
                }
            }
        });
    }

    revealAll ()
    {
        this.suspects.forEach((_, i) => this.accuse(i));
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
