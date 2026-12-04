//  A dungeon to walk around, drawn sharp rather than chunky: the world is
//  drawn at twice the size of the game and scaled down, and its textures are
//  256 by 256, with mipmaps.
//
//  The level is a Tilemap, which also stops you walking through the walls.
//  A Free Control does the walking and the looking around. The doors open as
//  you come up to them. One particle emitter feeds the fire of every brazier,
//  and another fills the air around you with dust.
//
//  W, A, S and D to walk, the left and right cursor keys to turn, and drag
//  to look around. Hold shift to run. Press L for the mouse look of a first
//  person game: click to lock the pointer, and the escape key frees it.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('brick', 'castle-brick.png');
        this.load.image('stone', 'castle-wall.png');
        this.load.image('moss', 'crypt-moss.png');
        this.load.image('bone', 'crypt-bone.png');
        this.load.image('panel', 'office-wood-panel.png');
        this.load.image('floor', 'castle-flagstone.png');
        this.load.image('ceiling', 'castle-wood.png');
        this.load.image('door', 'castle-door.png');
        this.load.image('marble', 'castle-marble.png');
        this.load.image('crate', 'castle-ceiling.png');
        this.load.image('rust', 'industrial-rust.png');
    }

    create ()
    {
        //  The level. A capital letter is a wall, from the list below, and D is
        //  a door. A space is floor, an f is a brazier, a p is a pillar and a
        //  c is a crate.

        const level = [
            'BBBBBBBBBBBBBBBBSSSSSSSSSSSS',
            'B      B       BS    f     S',
            'B  f   B   p   BS  p    p  S',
            'B      D       DS          S',
            'B      B   p   BS  p    p  S',
            'B c    B       BS     f    S',
            'BBBDBBBBBBBDBBBBSSSSSSDSSSSS',
            'M     M      W      W      K',
            'M  f  M  cc  W  f   D   f  K',
            'M     D      W      W      K',
            'M p   M   f  D   p  W  cc  K',
            'M     M      W      W  c   K',
            'MMMDMMMWWWWWWWWWDWWWWKKKDKKK',
            'M     M      K             K',
            'M  f     p   K  p  f  p    K',
            'M     M      D             K',
            'MMMMMMMKKKKKKKKKKKKKKKKKKKKK'
        ];

        const walls = { B: 'brick', S: 'stone', M: 'moss', K: 'bone', W: 'panel' };

        //  The size of a tile, and the height of the walls, in the units of the world.
        const SIZE = 2;
        const HEIGHT = 3;

        //  The Tilemap holds what you can't walk through: 1 for a wall, a pillar or a crate, 2 for a door.
        const data = level.map(row => row.split('').map(letter =>
        {
            return (letter === 'D') ? 2 : (walls[letter] || letter === 'p' || letter === 'c') ? 1 : -1;
        }));

        const map = this.make.tilemap({ data, tileWidth: 32, tileHeight: 32 });

        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setBackgroundColor(0x050508);
        world.setAmbientColor(0x595560);
        world.setFog(0x050508, 8, 34);

        const width = map.width * SIZE;
        const depth = map.height * SIZE;

        //  The floor and the ceiling are each one mesh, which repeats its texture once for each tile.
        world.addPlane(width / 2, 0, depth / 2, width, depth, 'floor').setTextureRepeat(map.width, map.height);
        world.addPlane(width / 2, HEIGHT, depth / 2, width, depth, 'ceiling').setTextureRepeat(map.width, map.height).setRotation(Math.PI, 0, 0);

        this.braziers = [];
        this.doors = {};

        level.forEach((row, tileY) =>
        {
            row.split('').forEach((letter, tileX) =>
            {
                const x = (tileX + 0.5) * SIZE;
                const z = (tileY + 0.5) * SIZE;

                if (walls[letter])
                {
                    //  Every wall with the same texture is drawn in the same draw call.
                    world.addBox(x, HEIGHT / 2, z, SIZE, HEIGHT, SIZE, walls[letter]).setTextureRepeat(1, HEIGHT / SIZE);
                }
                else if (letter === 'D')
                {
                    //  A door is as thick as a wall, so it looks the same from both sides.
                    const door = world.addBox(x, HEIGHT / 2, z, SIZE, HEIGHT, SIZE * 0.3, 'door');

                    //  Turn it to block a way which runs along the x axis.
                    if (level[tileY][tileX - 1] === ' ' || level[tileY][tileX + 1] === ' ')
                    {
                        door.rotationY = Math.PI / 2;
                    }

                    this.doors[`${tileX},${tileY}`] = { mesh: door, x, z, open: 0 };
                }
                else if (letter === 'f')
                {
                    world.addCylinder(x, 0.45, z, 0.12, 0.9, 'rust', null, 8);
                    world.addCone(x, 1, z, 0.32, 0.3, 'rust', null, 12).setRotation(Math.PI, 0, 0);

                    this.braziers.push({ x, y: 1.15, z, light: world.addLight(x, 1.7, z, 9, 0xff9040, 1.8) });
                }
                else if (letter === 'p')
                {
                    world.addCylinder(x, HEIGHT / 2, z, 0.55, HEIGHT, 'marble', null, 20).setTextureRepeat(2, 2);
                }
                else if (letter === 'c')
                {
                    world.addBox(x, 0.7, z, 1.4, 1.4, 1.4, 'crate').setRotation(0, tileX * 0.7, 0);
                }
            });
        });

        //  One emitter for the fire of every brazier. It doesn't emit by
        //  itself: update asks it for a particle at each brazier in turn.
        this.fire = world.addParticles(0, 0, 0, 'flares', {
            frame: [ 'yellow', 'red' ],
            emitting: false,
            lifespan: { min: 350, max: 700 },
            speed: { min: 0.5, max: 1.3 },
            spread: 16,
            zone: { x: 0.3, y: 0, z: 0.3 },
            size: { start: 0.5, end: 0.05 },
            tint: { start: 0xffffff, end: 0xff3000 },
            alpha: { start: 0.9, end: 0 },
            maxParticles: 800,
            blendMode: 'ADD'
        });

        //  Dust, born in a box around the emitter, which update keeps on the camera.
        this.dust = world.addParticles(0, 0, 0, 'flares', {
            frame: 'white',
            lifespan: { min: 3000, max: 6000 },
            speed: { min: 0.02, max: 0.12 },
            zone: { x: 14, y: HEIGHT, z: 14 },
            size: 0.03,
            scale: { min: 0.5, max: 1.5 },
            alpha: { start: 0.5, end: 0 },
            tint: 0xffe0b0,
            frequency: 20,
            maxParticles: 400,
            blendMode: 'ADD'
        });

        world.camera.setPosition(1.5 * SIZE, 1.5, 4.5 * SIZE).lookAt(7 * SIZE, 1.5, 3 * SIZE).setPerspective(70, 0.05, 80);

        //  It walks, rather than flies, and the cursor keys turn it.
        this.control = world.createFreeControl({
            forward: [ 'W', 'UP' ],
            backward: [ 'S', 'DOWN' ],
            left: 'A',
            right: 'D',
            turnLeft: 'LEFT',
            turnRight: 'RIGHT',
            up: null,
            down: null,
            speed: 4,
            fastScale: 1.8,
            fly: false
        });

        this.input.keyboard.on('keydown-L', () =>
        {
            this.control.pointerLock = !this.control.pointerLock;

            if (!this.control.pointerLock)
            {
                this.input.mouse.releasePointerLock();
            }
        });

        //  A map, drawn by the Scene over the world.
        const minimap = this.add.graphics({ x: 800 - map.width * 5 - 10, y: 10 });

        minimap.fillStyle(0x000000, 0.5).fillRect(0, 0, map.width * 5, map.height * 5);

        map.forEachTile(tile =>
        {
            if (tile.index > 0)
            {
                minimap.fillStyle((tile.index === 2) ? 0xc08040 : 0x8088a0, 0.9).fillRect(tile.x * 5, tile.y * 5, 5, 5);
            }
        });

        this.marker = this.add.triangle(0, 0, 0, -5, 4, 4, -4, 4, 0xffff00).setOrigin(0, 0);

        this.minimap = minimap;
        this.map = map;
        this.world = world;
        this.size = SIZE;
        this.height = HEIGHT;
        this.fireTime = 0;

        this.last = { x: world.camera.x, z: world.camera.z };

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' }).setShadow(1, 1, '#000000', 2);
    }

    //  Is there room for someone of this radius to stand here?
    isFree (x, z, radius)
    {
        const size = this.size;

        for (let i = 0; i < 4; i++)
        {
            const tileX = Math.floor((x + ((i % 2) ? radius : -radius)) / size);
            const tileY = Math.floor((z + ((i < 2) ? radius : -radius)) / size);
            const tile = this.map.getTileAt(tileX, tileY);

            if (tile && !(tile.index === 2 && this.doors[`${tileX},${tileY}`].open > 0.85))
            {
                return false;
            }
        }

        return true;
    }

    update (time, delta)
    {
        const world = this.world;
        const camera = world.camera;
        const last = this.last;

        //  The control has moved the camera by now. Take each axis in turn,
        //  and put it back if it is in a wall, so you slide along a wall you walk into.
        const x = camera.x;
        const z = camera.z;

        camera.x = (this.isFree(x, last.z, 0.35)) ? x : last.x;
        camera.z = (this.isFree(camera.x, z, 0.35)) ? z : last.z;

        last.x = camera.x;
        last.z = camera.z;

        //  The doors rise into the ceiling as you come near, and drop behind you.
        for (const key in this.doors)
        {
            const door = this.doors[key];
            const near = Phaser.Math.Distance.Between(camera.x, camera.z, door.x, door.z) < 4.2;

            door.open = Phaser.Math.Clamp(door.open + ((near) ? 1 : -1) * delta / 700, 0, 1);

            door.mesh.y = this.height / 2 + door.open * (this.height - 0.1);
        }

        //  A flame at each brazier every 40 ms, and a light which flickers.
        this.fireTime += delta;

        const flames = Math.floor(this.fireTime / 40);

        this.fireTime -= flames * 40;

        this.braziers.forEach((brazier, i) =>
        {
            if (flames > 0)
            {
                this.fire.emitParticle(Math.min(flames, 4), brazier.x, brazier.y, brazier.z);
            }

            brazier.light.intensity = 1.7 + Math.sin(time / 70 + i * 2) * 0.2 + Math.sin(time / 31 + i) * 0.15;
        });

        this.dust.setPosition(camera.x, this.height / 2, camera.z);

        //  The marker on the map points the way the camera faces.
        this.marker.setPosition(this.minimap.x + camera.x / this.size * 5, this.minimap.y + camera.z / this.size * 5);
        this.marker.rotation = -camera.rotationY;

        this.label.setText([
            'WASD to walk, cursors to turn, drag to look, shift to run',
            `Mouse look (L): ${(this.control.pointerLock) ? 'on, click to lock the pointer' : 'off'}`,
            `Meshes: ${world.meshes.length}  Lights: ${world.lights.length}  Draw calls: ${world.drawCalls}`
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    render: {
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR'
    },
    scene: Example
};

const game = new Phaser.Game(config);
