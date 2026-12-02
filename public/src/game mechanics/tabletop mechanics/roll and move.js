class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/casinotable.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.createDiceAndPawn();

        this.add.text(400, 26, 'Roll and Move', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  16-space Monopoly/Mario-Party style looping board track
        this.spaceDefs = [
            { label: 'GO', sub: '+3G', color: 0x16a34a, delta: 3 },
            { label: 'COIN', sub: '+2G', color: 0xca8a04, delta: 2 },
            { label: 'TAX', sub: '-2G', color: 0xdc2626, delta: -2 },
            { label: 'CHEST', sub: '+4G', color: 0x2563eb, delta: 4 },
            { label: 'BOOST', sub: '+3G', color: 0x9333ea, delta: 3 },
            { label: 'GOLD', sub: '+2G', color: 0xca8a04, delta: 2 },
            { label: 'TRAP', sub: '-3G', color: 0xdc2626, delta: -3 },
            { label: 'GEM', sub: '+5G', color: 0x0891b2, delta: 5 },
            { label: 'INN', sub: '+1G', color: 0x16a34a, delta: 1 },
            { label: 'COIN', sub: '+2G', color: 0xca8a04, delta: 2 },
            { label: 'FINE', sub: '-2G', color: 0xdc2626, delta: -2 },
            { label: 'VAULT', sub: '+6G', color: 0x2563eb, delta: 6 },
            { label: 'LUCKY', sub: '+3G', color: 0x9333ea, delta: 3 },
            { label: 'GOLD', sub: '+2G', color: 0xca8a04, delta: 2 },
            { label: 'SPIKE', sub: '-2G', color: 0xdc2626, delta: -2 },
            { label: 'CROWN', sub: '+5G', color: 0x0891b2, delta: 5 }
        ];

        //  Perimeter coordinates: 6 top, 2 right, 6 bottom, 2 left
        const coords = [
            [ 105, 108 ], [ 223, 108 ], [ 341, 108 ], [ 459, 108 ], [ 577, 108 ], [ 695, 108 ],
            [ 695, 224 ], [ 695, 340 ],
            [ 695, 456 ], [ 577, 456 ], [ 459, 456 ], [ 341, 456 ], [ 223, 456 ], [ 105, 456 ],
            [ 105, 340 ], [ 105, 224 ]
        ];

        this.tiles = this.spaceDefs.map((def, i) =>
        {
            const [ x, y ] = coords[i];
            const box = this.add.rectangle(x, y, 108, 92, 0x0f172a, 0.94).setStrokeStyle(2, 0x64748b);
            this.add.rectangle(x, y - 32, 104, 24, def.color, 0.95);
            this.add.text(x, y - 32, def.label, { font: 'bold 12px Arial', fill: '#ffffff' }).setOrigin(0.5);
            this.add.text(x, y + 8, def.sub, { font: 'bold 17px Arial', fill: def.delta >= 0 ? '#fde047' : '#f87171' }).setOrigin(0.5);
            return { ...def, x, y, box };
        });

        //  Center dice tray
        const tray = this.add.graphics();
        tray.fillStyle(0x0b1d15, 0.9);
        tray.fillRoundedRect(178, 174, 444, 216, 16);
        tray.lineStyle(3, 0xd4af37, 0.85);
        tray.strokeRoundedRect(178, 174, 444, 216, 16);

        this.die = this.add.sprite(268, 256, 'die4').setInteractive({ useHandCursor: true });
        this.gold = 10;
        this.pos = 0;
        this.busy = false;
        this.autoDemo = true;

        this.goldText = this.add.text(468, 218, 'GOLD: 10G', { font: 'bold 24px Arial', fill: '#facc15' }).setOrigin(0.5);
        this.eventText = this.add.text(468, 264, 'Roll the die to hop around!', {
            font: 'bold 15px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        const rollBtn = this.add.rectangle(468, 332, 200, 42, 0x16a34a)
            .setStrokeStyle(2, 0xffffff, 0.8)
            .setInteractive({ useHandCursor: true });
        this.add.text(468, 332, 'ROLL DIE (SPACE)', { font: 'bold 15px Arial', fill: '#ffffff' }).setOrigin(0.5);

        const trigger = () =>
        {
            this.autoDemo = false;
            this.rollAndMove();
        };
        rollBtn.on('pointerdown', trigger);
        this.die.on('pointerdown', trigger);
        this.input.keyboard.on('keydown-SPACE', trigger);

        this.pawn = this.add.image(this.tiles[0].x, this.tiles[0].y + 10, 'pawn').setDepth(12);
        this.tiles[0].box.setStrokeStyle(3, 0xfacc15);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 420,
            speed: { min: 55, max: 150 },
            scale: { start: 0.36, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(15);

        this.add.text(400, 570, 'Click the die or press SPACE to roll 1–6, hop space-by-space along the track, and resolve the landed tile', {
            font: '14px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Auto-roll right away so the pawn is actively hopping across spaces
        this.time.delayedCall(250, () =>
        {
            if (this.autoDemo)
            {
                this.rollAndMove(4);
            }
        });

        this.time.addEvent({
            delay: 2800,
            loop: true,
            callback: () =>
            {
                if (this.autoDemo && !this.busy)
                {
                    this.rollAndMove();
                }
            }
        });
    }

    createDiceAndPawn ()
    {
        const pips = {
            1: [ [ 46, 46 ] ],
            2: [ [ 26, 26 ], [ 66, 66 ] ],
            3: [ [ 26, 26 ], [ 46, 46 ], [ 66, 66 ] ],
            4: [ [ 26, 26 ], [ 66, 26 ], [ 26, 66 ], [ 66, 66 ] ],
            5: [ [ 26, 26 ], [ 66, 26 ], [ 46, 46 ], [ 26, 66 ], [ 66, 66 ] ],
            6: [ [ 26, 22 ], [ 66, 22 ], [ 26, 46 ], [ 66, 46 ], [ 26, 70 ], [ 66, 70 ] ]
        };

        for (let n = 1; n <= 6; n++)
        {
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(0xfef9ef, 1);
            g.fillRoundedRect(4, 4, 84, 84, 14);
            g.lineStyle(3, 0xd6d3d1, 1);
            g.strokeRoundedRect(4, 4, 84, 84, 14);
            g.fillStyle(n === 1 ? 0xdc2626 : 0x1e293b, 1);
            for (const [ px, py ] of pips[n])
            {
                g.fillCircle(px, py, n === 1 ? 10 : 7.5);
            }
            g.generateTexture(`die${n}`, 92, 92);
            g.destroy();
        }

        const p = this.make.graphics({ x: 0, y: 0, add: false });
        p.fillStyle(0xf97316, 1);
        p.lineStyle(3, 0xffffff, 1);
        p.fillCircle(22, 14, 10);
        p.strokeCircle(22, 14, 10);
        p.fillTriangle(8, 46, 36, 46, 22, 20);
        p.strokeTriangle(8, 46, 36, 46, 22, 20);
        p.generateTexture('pawn', 44, 50);
        p.destroy();
    }

    rollAndMove (forced)
    {
        if (this.busy)
        {
            return;
        }
        this.busy = true;
        const steps = forced || Phaser.Math.RND.between(1, 6);
        this.eventText.setText('Rolling...').setFill('#fde047');

        let ticks = 0;
        this.tweens.add({ targets: this.die, angle: { from: -18, to: 18 }, duration: 75, yoyo: true, repeat: 2 });
        this.time.addEvent({
            delay: 60,
            repeat: 4,
            callback: () =>
            {
                ticks++;
                if (ticks < 5)
                {
                    this.die.setTexture(`die${Phaser.Math.RND.between(1, 6)}`);
                }
                else
                {
                    this.die.setTexture(`die${steps}`).setAngle(0);
                    this.eventText.setText(`Rolled ${steps}! Moving ${steps} spaces...`).setFill('#38bdf8');
                    this.hopSteps(steps);
                }
            }
        });
    }

    hopSteps (remaining)
    {
        if (remaining <= 0)
        {
            const tile = this.tiles[this.pos];
            this.gold = Math.max(0, this.gold + tile.delta);
            this.goldText.setText(`GOLD: ${this.gold}G`);
            this.eventText.setText(`Landed on ${tile.label}: ${tile.sub}!`).setFill(tile.delta >= 0 ? '#4ade80' : '#f87171');
            this.sparks.explode(16, tile.x, tile.y);
            this.busy = false;
            return;
        }

        this.tiles[this.pos].box.setStrokeStyle(2, 0x64748b);
        this.pos = (this.pos + 1) % this.tiles.length;
        const next = this.tiles[this.pos];
        next.box.setStrokeStyle(3, 0xfacc15);

        this.tweens.add({
            targets: this.pawn,
            x: next.x,
            y: next.y + 10,
            duration: 180,
            ease: 'Quad.easeInOut',
            onComplete: () => this.hopSteps(remaining - 1)
        });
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
