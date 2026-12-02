class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('logo', 'assets/sprites/phaser3-logo-small.png');
        this.load.image('elephant', 'assets/sprites/elephant.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'Image Display Size vs Aspect-Preserving Scale', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const boxes = [
            { x: 165, y: 295, w: 180, h: 180, mode: 'stretch', title: 'setDisplaySize(180, 180)\nStretched to fill box' },
            { x: 400, y: 295, w: 180, h: 180, mode: 'contain', title: 'Aspect Fit (Contain)\nMath.min(bw/w, bh/h)' },
            { x: 635, y: 295, w: 180, h: 180, mode: 'cover', title: 'Aspect Fill (Cover)\nMath.max(bw/w, bh/h)' }
        ];

        const frameGfx = this.add.graphics().setDepth(10);

        for (const box of boxes)
        {
            const img = this.add.image(box.x, box.y, 'logo');

            if (box.mode === 'stretch')
            {
                img.setDisplaySize(box.w, box.h);
            }
            else if (box.mode === 'contain')
            {
                const scale = Math.min(box.w / img.width, box.h / img.height);
                img.setScale(scale);
            }
            else
            {
                const scale = Math.max(box.w / img.width, box.h / img.height);
                img.setScale(scale);
                //  Crop overflow outside the 180x180 target frame
                const cropW = box.w / scale;
                const cropH = box.h / scale;
                img.setCrop((img.width - cropW) / 2, (img.height - cropH) / 2, cropW, cropH);
            }

            //  Draw target bounding frame
            frameGfx.lineStyle(2, 0x55ccff, 0.9);
            frameGfx.strokeRect(box.x - box.w / 2, box.y - box.h / 2, box.w, box.h);

            this.add.text(box.x, 440, box.title, {
                fontFamily: 'Arial',
                fontSize: '14px',
                color: '#d8eeff',
                align: 'center'
            }).setOrigin(0.5);
        }

        this.add.text(400, 540, 'Target container: 180 x 180  |  Source image: 382 x 83 (wide banner)', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#aaaaaa'
        }).setOrigin(0.5);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1b1d24',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
