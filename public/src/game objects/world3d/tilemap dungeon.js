//  A first person dungeon made from a Tilemap, in the style of the shooters of
//  the early 1990s. World3D.addTilemapLayer makes a box for each tile of the
//  walls layer, and draws the whole layer in one draw call. The same Tilemap
//  stops you walking through the walls.
//
//  Arrow keys or WASD to walk and turn. Q and E to step sideways.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('retro', 'assets/atlas/retro-textures.png', 'assets/atlas/retro-textures.json');
        this.load.spritesheet('mummy', 'assets/animations/mummy37x45.png', { frameWidth: 37, frameHeight: 45 });
        this.load.image('candle', 'assets/sprites/skullcandle.png');
    }

    create ()
    {
        //  The level. Each letter is a wall, from the list below. A space is
        //  floor, a c is a candle and an m is a mummy.

        const level = [
            'SSSSSSSSSSSSBBBBBBBBBBBB',
            'S     S    SB    c     B',
            'S  c  S    SB  WWWWWW  B',
            'S     D    SB  W    W  B',
            'S     S    SB  W m  D  B',
            'SSDSSSS  m  D  WWWWWW  B',
            'M     M    SB          B',
            'M  m  MSSDSSBBBBBDBBBBBB',
            'M     M      C         C',
            'M  c  D   c  C  m   c  C',
            'M     M      C         C',
            'MMMMMMMCCCCCCCCCCCCCCCCC'
        ];

        const walls = {
            S: 'castle-wall',
            B: 'castle-brick',
            W: 'castle-wood',
            M: 'crypt-moss',
            C: 'crypt-crypt',
            D: 'castle-gate'
        };

        //  The atlas of retro textures is laid out as a grid, so it is a
        //  tileset too. The index of a tile is the index of its frame.
        const names = this.textures.get('retro').getFrameNames();

        const data = level.map(row => row.split('').map(letter => (walls[letter]) ? names.indexOf(walls[letter]) : -1));

        const map = this.make.tilemap({ data, tileWidth: 64, tileHeight: 64 });

        map.addTilesetImage('retro', 'retro', 64, 64, 2, 4);

        const world = this.add.world3D(400, 300, 800, 600);

        world.setBackgroundColor(0x000000);
        world.setAmbientColor(0x484050);
        world.setFog(0x000000, 2, 12);

        //  A box, 1 unit across and 1 high, for each tile of the walls.
        world.addTilemapLayer(map, 0, 1, 1);

        //  The floor and the ceiling are each one mesh, which repeats its frame once for each tile.
        const width = map.width;
        const depth = map.height;

        world.addPlane(width / 2, 0, depth / 2, width, depth, 'retro', 'castle-floor').setTextureRepeat(width, depth);
        world.addPlane(width / 2, 1, depth / 2, width, depth, 'retro', 'castle-ceiling').setTextureRepeat(width, depth).setRotation(Math.PI, 0, 0);

        this.anims.create({ key: 'walk', frames: this.anims.generateFrameNumbers('mummy'), frameRate: 12, repeat: -1 });

        this.mummies = [];

        level.forEach((row, tileY) =>
        {
            row.split('').forEach((letter, tileX) =>
            {
                const x = tileX + 0.5;
                const z = tileY + 0.5;

                if (letter === 'c')
                {
                    //  A candle, which isn't lit itself, and a light above it.
                    world.addBillboard(x, 0, z, 'candle').setSizeToFrame(1 / 96).setLighting(false);
                    world.addLight(x, 0.6, z, 4, 0xffa040, 1.6);
                }
                else if (letter === 'm')
                {
                    const mummy = world.addBillboard(x, 0, z, 'mummy').setSizeToFrame(1 / 64).play('walk');

                    mummy.data = { x, z, angle: Math.random() * Math.PI * 2 };

                    this.mummies.push(mummy);
                }
            });
        });

        world.camera.setPosition(3.5, 0.5, 3.5).setPerspective(70, 0.05, 50);

        this.map = map;
        this.world = world;

        this.keys = this.input.keyboard.addKeys('W,A,S,D,Q,E,UP,DOWN,LEFT,RIGHT');

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' });
    }

    //  Is there floor for someone of this radius to stand on here?
    isFree (x, z, radius)
    {
        const map = this.map;

        return !map.getTileAt(Math.floor(x - radius), Math.floor(z - radius)) &&
            !map.getTileAt(Math.floor(x + radius), Math.floor(z - radius)) &&
            !map.getTileAt(Math.floor(x - radius), Math.floor(z + radius)) &&
            !map.getTileAt(Math.floor(x + radius), Math.floor(z + radius));
    }

    update (time, delta)
    {
        const keys = this.keys;
        const camera = this.world.camera;
        const seconds = delta / 1000;

        if (keys.LEFT.isDown || keys.A.isDown)
        {
            camera.rotationY += 2 * seconds;
        }
        else if (keys.RIGHT.isDown || keys.D.isDown)
        {
            camera.rotationY -= 2 * seconds;
        }

        const forward = ((keys.UP.isDown || keys.W.isDown) ? 1 : 0) - ((keys.DOWN.isDown || keys.S.isDown) ? 1 : 0);
        const sideways = ((keys.E.isDown) ? 1 : 0) - ((keys.Q.isDown) ? 1 : 0);

        //  Move along each axis in turn, so you slide along a wall you walk into.
        const oldX = camera.x;
        const oldZ = camera.z;

        camera.moveForward(forward * 3 * seconds).moveRight(sideways * 3 * seconds);

        const newX = camera.x;
        const newZ = camera.z;

        camera.x = (this.isFree(newX, oldZ, 0.2)) ? newX : oldX;
        camera.z = (this.isFree(camera.x, newZ, 0.2)) ? newZ : oldZ;

        //  The mummies wander around the spot they started on.
        this.mummies.forEach(mummy =>
        {
            const home = mummy.data;

            home.angle += seconds * 0.6;

            mummy.setPosition(home.x + Math.cos(home.angle) * 0.6, 0, home.z + Math.sin(home.angle * 2) * 0.3);

            mummy.flipX = Math.sin(home.angle) > 0;
        });

        this.label.setText([
            `Meshes: ${this.world.meshes.length}`,
            `Point lights: ${this.world.lights.length}`,
            `Draw calls: ${this.world.drawCalls}`
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    pixelArt: true,
    scene: Example
};

const game = new Phaser.Game(config);
