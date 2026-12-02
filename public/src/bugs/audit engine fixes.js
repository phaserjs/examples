//  Checks for the engine bugs found by the 4.3 skills audit. Each line should say PASS.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.tilemapTiledJSON('mario', 'assets/tilemaps/maps/super-mario.json');
        this.load.image('mario-tiles', 'assets/tilemaps/tiles/super-mario.png');
    }

    create ()
    {
        const results = [];

        const check = (name, pass) => results.push(`${pass ? 'PASS' : 'FAIL'}: ${name}`);

        //  ParticleEmitter.setSortProperty should default to ascending order
        const emitter = this.add.particles(0, 0, '__DEFAULT', { emitting: false });

        emitter.setSortProperty('y');

        check('setSortProperty defaults to ascending', emitter.sortOrderAsc === true);

        //  ParticleEmitter.setSortCallback should use the given callback, and reset with no arguments
        const sorter = (a, b) => a.x - b.x;

        emitter.setSortCallback(sorter);

        check('setSortCallback uses the given callback', emitter.sortCallback === sorter);

        emitter.setSortCallback();

        check('setSortCallback() resets to the default', emitter.sortCallback === emitter.depthSortCallback);

        //  Tilemap.createFromObjects should sort the objects by y when sortByY is set
        this.cache.tilemap.add('objects', {
            format: Phaser.Tilemaps.Formats.TILED_JSON,
            data: {
                width: 10, height: 10, tilewidth: 32, tileheight: 32, orientation: 'orthogonal',
                version: '1.10', tiledversion: '1.10.0', type: 'map', infinite: false, nextobjectid: 4,
                tilesets: [],
                layers: [
                    {
                        type: 'objectgroup', name: 'objects', visible: true, opacity: 1, x: 0, y: 0, draworder: 'topdown',
                        objects: [
                            { id: 1, name: 'c', type: '', x: 10, y: 300, width: 16, height: 16, rotation: 0, visible: true },
                            { id: 2, name: 'a', type: '', x: 20, y: 100, width: 16, height: 16, rotation: 0, visible: true },
                            { id: 3, name: 'b', type: '', x: 30, y: 200, width: 16, height: 16, rotation: 0, visible: true }
                        ]
                    }
                ]
            }
        });

        const map = this.make.tilemap({ key: 'objects' });
        const sprites = map.createFromObjects('objects', { sortByY: true });

        check('createFromObjects sortByY sorts by y', sprites.map(s => s.name).join('') === 'abc');

        sprites.forEach(s => s.destroy());

        //  Group.shuffle should change the order of the children
        const group = this.add.group();

        for (let i = 0; i < 50; i++)
        {
            group.add(this.add.zone(i, 0, 1, 1));
        }

        group.shuffle();

        check('Group.shuffle changes the order', group.getChildren().some((child, index) => child.x !== index));

        //  Utils.Array.RemoveRandomElement should only pick from the start index onwards
        let inRange = true;

        for (let i = 0; i < 200; i++)
        {
            const array = [ 'a', 'b', 'c', 'd', 'e' ];

            if ([ 'd', 'e' ].indexOf(Phaser.Utils.Array.RemoveRandomElement(array, 3)) === -1)
            {
                inRange = false;
            }
        }

        check('RemoveRandomElement respects the start index', inRange);

        //  Each Game Object should have its own self-shadow settings
        const lit1 = this.add.image(0, 0, '__DEFAULT');
        const lit2 = this.add.image(0, 0, '__DEFAULT');

        lit1.setSelfShadow(true, 0.9);

        check('setSelfShadow only changes one Game Object', lit2.selfShadow.enabled === null && lit2.selfShadow.penumbra === 0.5);

        //  A TilemapGPULayer can be created and rendered from a map that uses insertNull,
        //  where the empty tiles (-1) are null
        const data = [
            [ 1, -1, 2, -1 ],
            [ -1, 3, -1, 4 ]
        ];

        let gpuError = null;

        try
        {
            const nullMap = this.make.tilemap({ data, tileWidth: 16, tileHeight: 16, insertNull: true });
            const tiles = nullMap.addTilesetImage('mario-tiles');

            nullMap.createLayer(0, tiles, 0, 200, true);

            check('the insertNull map has null tiles', nullMap.layers[0].data[0][1] === null);
        }
        catch (error)
        {
            gpuError = error;
        }

        //  Removing the main camera makes the next camera the main camera, and removing the last camera throws an error
        const cameras = this.cameras;
        const firstMain = cameras.main;
        const extraCam = cameras.add(0, 0, 800, 600);

        cameras.remove(firstMain);

        check('removing the main camera makes the next one main', cameras.main === extraCam);

        let lastCameraError = null;

        try
        {
            cameras.remove(extraCam);
        }
        catch (error)
        {
            lastCameraError = error;
        }

        check('removing the last camera throws an error', lastCameraError !== null && cameras.cameras.length === 1);

        //  A DynamicTexture capture applies scale, a non-zero angle takes priority over rotation, and both are restored
        const rt = this.add.renderTexture(0, 0, 64, 64).setVisible(false);
        const captured = this.add.image(0, 0, '__DEFAULT').setVisible(false);
        const cache = rt.texture.startCapture(captured, { scale: 2, scaleY: 3, angle: 90, rotation: 1 });
        const scaledOk = captured.scaleX === 2 && captured.scaleY === 3 && captured.angle === 90;

        rt.texture.finishCapture(captured, cache);

        check('capture applies scale and angle, then restores them', scaledOk && captured.scaleX === 1 && captured.scaleY === 1 && captured.rotation === 0);

        //  set30Hz changes the Matter Runner timestep
        this.matter.set30Hz();

        let t = 100000;
        const world = this.matter.world;

        world.runner.timeLastTick = t;

        for (let i = 0; i < 10; i++)
        {
            t += 1000 / 30;
            world.update(t, 1000 / 30);
        }

        check('Matter set30Hz steps the Engine at 30Hz', Math.abs(world.engine.timing.lastDelta - 1000 / 30) < 0.001);

        this.matter.set60Hz();

        //  Requesting fullscreen without a user input event fails, which should emit FULLSCREEN_FAILED
        let fullscreenFailed = false;

        this.scale.once('fullscreenfailed', () => { fullscreenFailed = true; });
        this.scale.startFullscreen();

        //  The layer data texture may only be built when the layer is rendered, so check after a few frames
        const errors = [];
        const onError = event => errors.push(event.message);

        window.addEventListener('error', onError);

        this.time.delayedCall(200, () =>
        {
            window.removeEventListener('error', onError);

            check('TilemapGPULayer works with insertNull', gpuError === null && errors.length === 0);

            check('startFullscreen without a user event emits FULLSCREEN_FAILED', fullscreenFailed);

            this.add.text(10, 10, results.join('\n'));

            window.auditResults = results;
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    physics: {
        default: 'matter'
    },
    scene: Example
};

const game = new Phaser.Game(config);
