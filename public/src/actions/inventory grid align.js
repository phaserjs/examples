class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('icons', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 30, 'Dynamic Inventory Layout with Phaser.Actions.GridAlign', {
            fontFamily: 'Arial',
            fontSize: '22px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const iconFrames = [
            'Match3_Icon_02', 'Match3_Icon_05', 'Match3_Icon_06', 'Match3_Icon_09',
            'Match3_Icon_12', 'Match3_Icon_13', 'Match3_Icon_14', 'Match3_Icon_15',
            'Match3_Icon_16', 'Match3_Icon_17', 'Match3_Icon_19', 'Match3_Icon_20',
            'Match3_Icon_21', 'Match3_Icon_24', 'Match3_Icon_25', 'Match3_Icon_02',
            'Match3_Icon_05', 'Match3_Icon_06', 'Match3_Icon_09', 'Match3_Icon_12',
            'Match3_Icon_13', 'Match3_Icon_14', 'Match3_Icon_15', 'Match3_Icon_16'
        ];

        this.items = iconFrames.map((frame) =>
            this.add.sprite(400, 300, 'icons', frame).setDisplaySize(54, 54)
        );

        this.status = this.add.text(400, 495, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#ffee88'
        }).setOrigin(0.5);

        const layouts = [
            { x: 185, label: '4 Columns', cols: 4, cellW: 78, cellH: 64 },
            { x: 400, label: '6 Columns', cols: 6, cellW: 78, cellH: 78 },
            { x: 615, label: '8 Columns', cols: 8, cellW: 74, cellH: 92 }
        ];

        for (const l of layouts)
        {
            const btn = this.add.text(l.x, 548, l.label, {
                fontFamily: 'Arial',
                fontSize: '16px',
                fontStyle: 'bold',
                color: '#ffffff',
                backgroundColor: '#254264',
                padding: { x: 18, y: 9 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            btn.on('pointerdown', () => this.applyGrid(l.cols, l.cellW, l.cellH));
        }

        this.applyGrid(6, 78, 78);
    }

    applyGrid (cols, cellW, cellH)
    {
        const rows = Math.ceil(this.items.length / cols);
        const startX = 400 - ((cols - 1) * cellW) / 2;
        const startY = 275 - ((rows - 1) * cellH) / 2;

        //  Save previous positions, compute exact target slots via GridAlign, then tween smoothly
        const oldPos = this.items.map((item) => ({ x: item.x, y: item.y }));

        Phaser.Actions.GridAlign(this.items, {
            width: cols,
            height: rows,
            cellWidth: cellW,
            cellHeight: cellH,
            position: Phaser.Display.Align.CENTER,
            x: startX,
            y: startY
        });

        this.items.forEach((item, i) =>
        {
            const targetX = item.x;
            const targetY = item.y;
            item.setPosition(oldPos[i].x, oldPos[i].y);

            this.tweens.add({
                targets: item,
                x: targetX,
                y: targetY,
                duration: 280,
                ease: 'Back.easeOut'
            });
        });

        this.status.setText(`GridAlign({ width: ${cols}, cellWidth: ${cellW}, cellHeight: ${cellH} })  —  24 items`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e26',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
