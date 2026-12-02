class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/grid.png');
        this.load.image('car', 'assets/sprites/car-yellow.png');
    }

    create ()
    {
        this.add.image(400, 440, 'bg').setAlpha(0.5);

        this.add.text(400, 34, 'Sprite Bounds & Corner Anchor Points', {
            fontFamily: 'Arial',
            fontSize: '25px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.sprite = this.add.sprite(400, 300, 'car').setScale(1.8);
        this.debug = this.add.graphics();

        this.info = this.add.text(400, 535, '', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#aaffcc',
            align: 'center'
        }).setOrigin(0.5);
    }

    update (time)
    {
        this.sprite.rotation = Math.sin(time * 0.0012) * 0.9;
        this.sprite.setScale(1.6 + Math.sin(time * 0.002) * 0.35);

        const bounds = this.sprite.getBounds();
        const tl = this.sprite.getTopLeft();
        const tr = this.sprite.getTopRight();
        const bl = this.sprite.getBottomLeft();
        const br = this.sprite.getBottomRight();
        const center = this.sprite.getCenter();

        this.debug.clear();

        //  Axis-aligned bounding box from getBounds()
        this.debug.lineStyle(2, 0x44ee88, 0.9);
        this.debug.strokeRectShape(bounds);

        //  Oriented quad connecting the 4 transformed corner points
        this.debug.lineStyle(2, 0x55ccff, 0.9);
        this.debug.beginPath();
        this.debug.moveTo(tl.x, tl.y);
        this.debug.lineTo(tr.x, tr.y);
        this.debug.lineTo(br.x, br.y);
        this.debug.lineTo(bl.x, bl.y);
        this.debug.closePath();
        this.debug.strokePath();

        //  Highlight corner dots + center dot
        this.debug.fillStyle(0xffdd44, 1);
        for (const pt of [ tl, tr, bl, br ])
        {
            this.debug.fillCircle(pt.x, pt.y, 5);
        }

        this.debug.fillStyle(0xff4477, 1);
        this.debug.fillCircle(center.x, center.y, 6);

        this.info.setText(
            `AABB getBounds(): x=${Math.round(bounds.x)} y=${Math.round(bounds.y)} ` +
            `w=${Math.round(bounds.width)} h=${Math.round(bounds.height)}\n` +
            `Green = Axis-Aligned Bounds  |  Blue/Gold = Transformed Corners  |  Pink = Center`
        );
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120c1f',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
