//  Flip Screen Tilemaps, from Interphase 1 (2015), rewritten for Phaser 4.
//  The camera never follows the wizard. It shows one 640 x 480 room of the map at a time,
//  and when he walks or climbs out of a room, it slides across to the next one, the way
//  8-bit games did. Four rooms above ground, four caves below, joined by ladders.
//  The tiles are Surt's Fantasy Tiles (opengameart.org/content/fantasy-tiles), the map is from Tiled.

class Example extends Phaser.Scene
{
    //  One room is exactly one camera viewport
    roomWidth = 640;
    roomHeight = 480;

    room;
    climbing = false;
    flipping = false;

    preload ()
    {
        this.load.setPath('assets/games/interphase/');
        this.load.tilemapTiledJSON('map', 'flip-screen/map.json');
        this.load.image('tiles', 'flip-screen/fantasy_tiles_by_surt.png');
        this.load.image('sky', 'flip-screen/sky.png');
        this.load.spritesheet('wizard', 'flip-screen/wizard.png', { frameWidth: 32, frameHeight: 32 });
        this.load.bitmapFont('interfont', 'fonts/interfont.png', 'fonts/interfont.xml');
    }

    create ()
    {
        const camera = this.cameras.main;

        //  The room sits in the middle of the canvas, with space for a title above and help below
        camera.setViewport(80, 60, this.roomWidth, this.roomHeight);

        //  The sky doesn't scroll, so it's never left behind when the screen flips
        const sky = this.add.image(0, 0, 'sky').setOrigin(0).setScrollFactor(0);

        this.map = this.make.tilemap({ key: 'map' });

        const tiles = this.map.addTilesetImage('fantasy_tiles_by_surt', 'tiles');

        const background = this.map.createLayer('Background', tiles);

        this.layer = this.map.createLayer('World', tiles);

        //  In Tiled, every solid tile in the tileset has a 'collides' property
        this.layer.setCollisionByProperty({ collides: true });

        //  And every ladder tile has a 'ladder' property. The top rung of each ladder collides on its
        //  top edge only, so you can walk across it and stand on it, and climb down through it
        this.layer.forEachTile(tile =>
        {
            const above = this.layer.getTileAt(tile.x, tile.y - 1);

            if (tile.properties.ladder && !(above && above.properties.ladder))
            {
                tile.setCollision(false, false, true, false);
            }
        });

        const width = this.map.widthInPixels;
        const height = this.map.heightInPixels;

        this.physics.world.setBounds(0, 0, width, height);

        camera.setBounds(0, 0, width, height);

        this.anims.create({
            key: 'right',
            frames: this.anims.generateFrameNumbers('wizard', { start: 0, end: 7 }),
            frameRate: 8,
            repeat: -1
        });

        //  The left-facing row of the sprite sheet is the right one mirrored, so it runs backwards
        this.anims.create({
            key: 'left',
            frames: this.anims.generateFrameNumbers('wizard', { start: 15, end: 8 }),
            frameRate: 8,
            repeat: -1
        });

        this.player = this.physics.add.sprite(32, 400, 'wizard', 0);

        this.player.setBodySize(28, 32);
        this.player.setCollideWorldBounds(true);

        //  While he's climbing, the ladder tiles let him through
        this.physics.add.collider(this.player, this.layer, null, (player, tile) => !(this.climbing && tile.properties.ladder));

        this.cursors = this.input.keyboard.createCursorKeys();

        //  Start the camera on whichever room the wizard is in
        this.room = this.getRoom();

        camera.setScroll(this.room.x * this.roomWidth, this.room.y * this.roomHeight);

        this.createHUD([ sky, background, this.layer, this.player ]);
    }

    update ()
    {
        //  Everything holds still while the screen flips
        if (this.flipping)
        {
            return;
        }

        const player = this.player;
        const cursors = this.cursors;

        if (cursors.left.isDown)
        {
            player.setVelocityX(-200);
            player.play('left', true);
        }
        else if (cursors.right.isDown)
        {
            player.setVelocityX(200);
            player.play('right', true);
        }
        else
        {
            player.setVelocityX(0);
            player.stop();
        }

        this.updateClimbing();

        //  Which room is he in now? If it isn't the one on screen, flip to it
        const room = this.getRoom();

        if (room.x !== this.room.x || room.y !== this.room.y)
        {
            this.flip(room);
        }
    }

    updateClimbing ()
    {
        const player = this.player;
        const cursors = this.cursors;
        const body = player.body;

        //  The ladder tile his feet are in, and the one just below his feet
        const ladderHere = this.getLadder(player.x, body.bottom - 1);
        const ladderBelow = this.getLadder(player.x, body.bottom + 1);

        if (!this.climbing)
        {
            //  Up grabs a ladder he's standing in, down grabs one he's standing on
            const ladder = (cursors.up.isDown && ladderHere) || (cursors.down.isDown && ladderBelow);

            if (ladder)
            {
                this.climbing = true;

                body.setAllowGravity(false);

                //  Line him up with the ladder, so he fits down the hole it's in
                body.reset(ladder.getCenterX(), player.y);
            }
        }
        else if (!ladderHere && !ladderBelow)
        {
            //  He's climbed off the top, or stepped off the side
            this.climbing = false;

            body.setAllowGravity(true);
            player.setVelocityY(0);
        }

        if (this.climbing)
        {
            if (cursors.up.isDown)
            {
                player.setVelocityY(-100);
            }
            else if (cursors.down.isDown)
            {
                player.setVelocityY(100);
            }
            else
            {
                player.setVelocityY(0);
            }
        }
    }

    getLadder (x, y)
    {
        const tile = this.layer.getTileAtWorldXY(x, y);

        return (tile && tile.properties.ladder) ? tile : null;
    }

    getRoom ()
    {
        //  The map is a grid of rooms, each one the size of the camera
        return {
            x: Math.floor(this.player.x / this.roomWidth),
            y: Math.floor(this.player.y / this.roomHeight)
        };
    }

    flip (room)
    {
        const camera = this.cameras.main;

        this.room = room;
        this.flipping = true;

        this.physics.pause();
        this.player.anims.pause();

        //  Pan the camera to the middle of the new room over half a second
        camera.pan((room.x + 0.5) * this.roomWidth, (room.y + 0.5) * this.roomHeight, 500, 'Linear');

        camera.once('camerapancomplete', () =>
        {
            this.physics.resume();
            this.player.anims.resume();
            this.flipping = false;
        });

        this.drawMinimap();
    }

    createHUD (world)
    {
        //  A second camera, the size of the canvas, draws the title, the help and the room map
        const hud = this.cameras.add(0, 0, 800, 600);

        hud.ignore(world);

        const title = this.add.bitmapText(80, 30, 'interfont', 'FLIP SCREEN TILEMAPS', 24).setOrigin(0, 0.5).setTint(0xffd34d);
        const help = this.add.bitmapText(80, 570, 'interfont', 'ARROW KEYS TO WALK AND CLIMB, D FOR DEBUG', 16).setOrigin(0, 0.5).setTint(0xc9bfd8);

        this.minimap = this.add.graphics();
        this.debugGraphics = this.add.graphics().setVisible(false);

        this.cameras.main.ignore([ title, help, this.minimap ]);

        hud.ignore(this.debugGraphics);

        //  Press D to see which tiles collide, and which of their edges are solid
        this.layer.renderDebug(this.debugGraphics, {
            tileColor: null,
            collidingTileColor: new Phaser.Display.Color(60, 255, 120, 110),
            faceColor: new Phaser.Display.Color(255, 255, 255, 255)
        });

        this.input.keyboard.on('keydown-D', () =>
        {
            this.debugGraphics.setVisible(!this.debugGraphics.visible);
        });

        this.drawMinimap();
    }

    drawMinimap ()
    {
        //  One box per room, the room on screen lit up
        const columns = this.map.widthInPixels / this.roomWidth;
        const rows = this.map.heightInPixels / this.roomHeight;
        const g = this.minimap;

        g.clear();

        for (let y = 0; y < rows; y++)
        {
            for (let x = 0; x < columns; x++)
            {
                const lit = (x === this.room.x && y === this.room.y);

                g.fillStyle(lit ? 0xffd34d : 0x3b3350);
                g.fillRect(720 - (columns - x) * 28 + 4, 550 + y * 22, 24, 18);
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#17111c',
    parent: 'phaser-example',
    pixelArt: true,
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 300 }
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
