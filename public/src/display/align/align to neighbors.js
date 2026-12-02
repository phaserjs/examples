class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.image('heart', 'assets/sprites/heart.png');
        this.load.image('apple', 'assets/sprites/apple.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 30, 'Phaser.Display.Align.To — Positioning Relative to Another Object', {
            fontFamily: 'Arial',
            fontSize: '20px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Central anchor card
        const card = this.add.rectangle(400, 310, 260, 170, 0x16324f, 0.92).setStrokeStyle(3, 0x66ccff);
        this.add.text(400, 310, 'ANCHOR\nCARD', {
            fontFamily: 'Arial',
            fontSize: '26px',
            fontStyle: 'bold',
            color: '#ffffff',
            align: 'center'
        }).setOrigin(0.5);

        const helpers = [
            { fn: 'TopCenter', key: 'star', scale: 0.55, ox: 0, oy: 12, label: 'TopCenter' },
            { fn: 'BottomCenter', key: 'heart', scale: 0.48, ox: 0, oy: 12, label: 'BottomCenter' },
            { fn: 'LeftCenter', key: 'diamond', scale: 1.5, ox: 14, oy: 0, label: 'LeftCenter' },
            { fn: 'RightCenter', key: 'apple', scale: 1.0, ox: 14, oy: 0, label: 'RightCenter' },
            { fn: 'TopLeft', key: 'diamond', scale: 1.1, ox: 0, oy: 10, label: 'TopLeft' },
            { fn: 'TopRight', key: 'diamond', scale: 1.1, ox: 0, oy: 10, label: 'TopRight' },
            { fn: 'BottomLeft', key: 'apple', scale: 0.85, ox: 0, oy: 10, label: 'BottomLeft' },
            { fn: 'BottomRight', key: 'apple', scale: 0.85, ox: 0, oy: 10, label: 'BottomRight' }
        ];

        for (const h of helpers)
        {
            const icon = this.add.image(0, 0, h.key).setScale(h.scale);

            //  Align icon right beside the anchor card with optional offset!
            Phaser.Display.Align.To[h.fn](icon, card, h.ox, h.oy);

            const txt = this.add.text(0, 0, h.label, {
                fontFamily: 'monospace',
                fontSize: '13px',
                color: '#ffee88',
                backgroundColor: '#00000088',
                padding: { x: 5, y: 2 }
            });
            Phaser.Display.Align.To.BottomCenter(txt, icon, 0, 4);
        }

        this.add.text(400, 560, 'Display.Align.To places labels, badges & icons cleanly next to any Game Object', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#cceeff'
        }).setOrigin(0.5);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e2840',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
