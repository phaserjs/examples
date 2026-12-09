//  A Tileset drawn by a TilemapGPULayer can now be changed. setTileSize, setSpacing and setImage, and
//  addTilesetImage for a tileset the map already has, which calls all three, now remake the animation data
//  texture of the Tileset. Before, each threw an error once a GPU layer had been made with the Tileset.
//  Destroying a TilemapGPULayer now deletes its layer data texture, and the animation data texture of its
//  Tileset once no other layer of the map uses it, so the WebGL Renderer holds as many textures as it did
//  before the layers were made. Before, both stayed until the game ended. And remaking the layer data texture,
//  or the animation data texture, no longer leaves the old one, destroyed, on the renderer's list of textures,
//  which made the restore of a lost WebGL context throw.

const mapData = {
    width: 12,
    height: 9,
    tilewidth: 64,
    tileheight: 64,
    orientation: 'orthogonal',
    renderorder: 'right-down',
    infinite: false,
    layers: [
        { type: 'tilelayer', id: 1, name: 'ground', width: 12, height: 9, x: 0, y: 0, opacity: 1, visible: true, data: new Array(108).fill(0).map((v, i) => 1 + (i % 4)) },
        { type: 'tilelayer', id: 2, name: 'walls', width: 12, height: 9, x: 0, y: 0, opacity: 1, visible: true, data: new Array(108).fill(0).map((v, i) => (i % 5 === 0) ? 2 : 0) }
    ],
    tilesets: [
        { firstgid: 1, name: 'tiles', tilewidth: 64, tileheight: 64, margin: 0, spacing: 0, columns: 2, tilecount: 4, image: 'tiles.png', imagewidth: 128, imageheight: 128 }
    ]
};

class Example extends Phaser.Scene
{
    create ()
    {
        const renderer = this.renderer;

        //  A 2 x 2 tileset of solid colored 64 x 64 tiles
        const canvas = this.textures.createCanvas('tiles', 128, 128);
        const ctx = canvas.getContext();
        const colors = [ '#4a7a4a', '#c08040', '#406080', '#808080' ];

        colors.forEach((color, i) =>
        {
            ctx.fillStyle = color;
            ctx.fillRect((i % 2) * 64, Math.floor(i / 2) * 64, 64, 64);
        });

        canvas.refresh();

        this.cache.tilemap.add('map', { format: Phaser.Tilemaps.Formats.TILED_JSON, data: mapData });

        //  A map to show, which the checks leave alone
        const shown = this.make.tilemap({ key: 'map' });

        shown.createLayer('ground', shown.addTilesetImage('tiles'), 0, 0, true).setAlpha(0.6);

        const errors = [];

        const attempt = (name, fn) =>
        {
            try
            {
                fn();

                return true;
            }
            catch (error)
            {
                errors.push(`${name} threw: ${error.message}`);

                return false;
            }
        };

        const map = this.make.tilemap({ key: 'map' });
        const tileset = map.addTilesetImage('tiles');
        const ground = map.createLayer('ground', tileset, 0, 0, true);
        const walls = map.createLayer('walls', tileset, 0, 0, true);

        const checks = [
            { label: 'Tileset.setTileSize did not throw', pass: attempt('setTileSize', () => tileset.setTileSize(64, 64)) },
            { label: 'Tileset.setSpacing did not throw', pass: attempt('setSpacing', () => tileset.setSpacing(0, 0)) },
            { label: 'Tileset.setImage did not throw', pass: attempt('setImage', () => tileset.setImage(this.textures.get('tiles'))) },
            { label: 'addTilesetImage for a tileset the map has did not throw', pass: attempt('addTilesetImage', () => map.addTilesetImage('tiles')) }
        ];

        attempt('generateLayerDataTexture', () =>
        {
            ground.generateLayerDataTexture();
            ground.generateLayerDataTexture();
        });

        checks.push({ label: 'no destroyed texture is left on the renderer\'s list', pass: renderer.glTextureWrappers.every(wrapper => wrapper.renderer) });

        const shared = tileset._animationDataTexture;

        //  After the layers have been drawn, destroy them. The map has three textures:
        //  the layer data texture of each layer, and the animation data texture of the Tileset.
        this.game.events.once('postrender', () =>
        {
            const start = renderer.glTextureWrappers.length;

            ground.destroy();

            const oneLayer = renderer.glTextureWrappers.length;

            checks.push({ label: 'destroying a layer deleted its layer data texture', pass: oneLayer === start - 1 });
            checks.push({ label: 'the Tileset texture stays while the other layer uses it', pass: renderer.glTextureWrappers.includes(shared) });

            walls.destroy();

            const after = renderer.glTextureWrappers.length;

            checks.push({ label: `destroying the last layer deleted the Tileset texture too (${start - after} of 3 deleted)`, pass: after === start - 3 });

            this.report(checks.concat(errors));
        });
    }

    report (checks)
    {
        const results = checks.map(check => (typeof check === 'string') ? check : `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

        results.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080', backgroundColor: '#000000' }).setDepth(1);
        });

        window.auditResults = results;
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
