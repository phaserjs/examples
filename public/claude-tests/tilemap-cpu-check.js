//  Phaser 4.3 PR check: #7421 must not change CPU TilemapLayer rendering.
//  Renders a set of awkward TilemapLayer setups, then stores a snapshot of the canvas for pixel comparison.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.tilemapTiledJSON('map', 'assets/tilemaps/maps/super-mario.json');
        this.load.image('tiles', 'assets/tilemaps/tiles/super-mario.png');
    }

    makeLayer (x, y)
    {
        const map = this.make.tilemap({ key: 'map' });
        const tileset = map.addTilesetImage('SuperMarioBros-World1-1', 'tiles');

        return map.createLayer('World1', tileset, x, y);
    }

    create ()
    {
        //  Plain layer, scrolled by the camera
        this.makeLayer(0, 0);

        //  Rotated and scaled layer at an offset
        this.makeLayer(420, 60).setScale(1.5).setRotation(0.3).setAlpha(0.9);

        //  Layer inside a transformed Container
        const container = this.add.container(200, 330);
        container.add(this.makeLayer(0, 0).setScale(0.75));
        container.setRotation(-0.2).setScale(1.2, 0.9);

        //  Layer with flipped and rotated tiles, tinted
        const special = this.makeLayer(30, 420).setTint(0xff8080, 0x80ff80, 0x8080ff, 0xffffff);

        special.forEachTile(function (tile)
        {
            if (tile.index === -1) { return; }

            const n = tile.x + tile.y;

            tile.flipX = (n % 3 === 0);
            tile.flipY = (n % 4 === 0);
            tile.rotation = (n % 5 === 0) ? Math.PI / 2 : ((n % 7 === 0) ? Math.PI : 0);
        });

        this.cameras.main.setScroll(37, 11);

        //  Second camera: zoomed, rotated and scrolled
        const cam2 = this.cameras.add(560, 380, 230, 210);
        cam2.setZoom(1.7).setRotation(0.25).setScroll(120, 40).setBackgroundColor(0x202040);

        this.frames = 0;
    }

    update ()
    {
        this.frames++;

        if (this.frames === 5)
        {
            this.game.renderer.snapshot(function (image)
            {
                const canvas = document.createElement('canvas');
                canvas.width = image.width;
                canvas.height = image.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(image, 0, 0);
                window.snapPixels = ctx.getImageData(0, 0, image.width, image.height).data;
            });
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#5c94fc',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
