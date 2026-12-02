class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('ui', 'assets/ui/nine-slice.png', 'assets/ui/nine-slice.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 32, 'Interactive Drag-to-Resize NineSlice Panel', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Top-left origin makes resizing from the bottom-right handle effortless
        const startX = 160;
        const startY = 120;
        const startW = 420;
        const startH = 290;

        this.panel = this.add.nineslice(startX, startY, 'ui', 'blue-box', startW, startH, 24, 24, 24, 24)
            .setOrigin(0, 0);

        this.sizeLabel = this.add.text(startX + startW / 2, startY + startH / 2, `${startW} x ${startH}`, {
            fontFamily: 'monospace',
            fontSize: '26px',
            color: '#ffffff',
            stroke: '#0b2239',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Draggable bottom-right corner handle
        this.handle = this.add.circle(startX + startW, startY + startH, 16, 0xffcc33)
            .setStrokeStyle(3, 0xffffff)
            .setInteractive({ draggable: true, useHandCursor: true });

        this.handle.on('drag', (pointer, dragX, dragY) =>
        {
            const newW = Phaser.Math.Clamp(Math.round(dragX - startX), 110, 600);
            const newH = Phaser.Math.Clamp(Math.round(dragY - startY), 100, 420);

            this.panel.setSize(newW, newH);
            this.handle.setPosition(startX + newW, startY + newH);
            this.sizeLabel.setPosition(startX + newW / 2, startY + newH / 2);
            this.sizeLabel.setText(`${newW} x ${newH}`);
        });

        this.add.text(400, 564, 'Drag the golden handle at the bottom-right corner to live-resize via setSize(w, h)', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffe088'
        }).setOrigin(0.5);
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
