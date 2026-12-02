//  #7137: Images that use a DynamicTexture frame should stay visible when scaled down,
//  with a mipmapFilter set in the game config. All four images should be visible.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('uv', 'assets/pics/uv-grid-4096-ian-maclachlan.png');
    }

    create ()
    {
        const dt = this.textures.addDynamicTexture('main', 4096, 4096);

        dt.draw('uv', 0, 0);
        dt.render();
        dt.add('AABB', 0, 0, 0, 512, 512);

        this.add.image(0, 300, 'main', 'AABB').setOrigin(0, 0).setDisplaySize(512, 512);
        this.add.image(0, 0, 'main', 'AABB').setOrigin(0, 0).setDisplaySize(300, 300);
        this.add.image(300, 0, 'main', 'AABB').setOrigin(0, 0).setDisplaySize(200, 200);
        this.add.image(500, 0, 'main', 'AABB').setOrigin(0, 0).setDisplaySize(100, 100);

        //  Read the center of each image after it has rendered
        const points = [ [ 256, 556 ], [ 150, 150 ], [ 400, 100 ], [ 550, 50 ] ];
        const results = [];

        //  The renderer takes one snapshot at a time, so read the pixels in turn
        const readPixel = (i) =>
        {
            if (i === points.length)
            {
                this.add.text(620, 10, results.join('\n'), { backgroundColor: '#000' });

                window.auditResults = results;

                return;
            }

            const [ x, y ] = points[i];

            this.renderer.snapshotPixel(x, y, (color) =>
            {
                const visible = (color.r + color.g + color.b) > 0;

                results.push(`${visible ? 'PASS' : 'FAIL'}: image ${i + 1} is visible (${color.r}, ${color.g}, ${color.b})`);

                this.time.delayedCall(20, () => readPixel(i + 1));
            });
        };

        this.time.delayedCall(200, () => readPixel(0));
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 820,
    backgroundColor: '#000000',
    parent: 'phaser-example',
    mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    scene: Example
};

const game = new Phaser.Game(config);
