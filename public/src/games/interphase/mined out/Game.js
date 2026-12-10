//  The tiles, as Tiled numbers them in tiles.png:
//  1 dirt (uncovered ground), 2 black (unexplored), 3 frog, 4 fence, 5 mine, 6 black (a hidden mine).
//  So any tile with an index over 3 is deadly.

export default class Game extends Phaser.Scene
{
    constructor ()
    {
        super('Game');
    }

    init (data)
    {
        //  The level and score arrive from the Scene that started this one
        this.level = data.level;
        this.score = data.score;

        this.minesNear = 0;
        this.history = [];
        this.playing = true;
    }

    create ()
    {
        //  Each level is a layer in the Tiled map, named Level1 to Level4
        this.map = this.make.tilemap({ key: 'levels' });

        const tiles = this.map.addTilesetImage('tiles');

        this.layer = this.map.createLayer('Level' + this.level, tiles);

        //  Swap every mine tile (5) for a black one (6) and make a mine sprite where each one was.
        //  The sprites go into a Layer, so we can hide and show them all at once
        this.mines = this.add.layer(this.layer.createFromTiles(5, 6, { key: 'mine' }));

        this.mines.setVisible(false);

        //  The player starts below the gap in the bottom fence: column 15, row 20
        this.player = this.add.image(15 * 25, 20 * 25, 'player').setOrigin(0);

        this.tx = 15;
        this.ty = 20;

        //  Uncover the starting tile, and make it the first step of the action replay
        this.history.push(this.layer.putTileAt(1, this.tx, this.ty));

        //  Warning bubble
        this.bubble = this.add.image(0, 0, 'bubble').setOrigin(0).setVisible(false);

        this.bubbleText = this.add.bitmapText(0, 0, 'fat-and-tiny', '1', 24).setTint(0xff0000).setVisible(false);

        //  UI Text
        this.minesText = this.add.bitmapText(25, 510, 'interfont', 'Adjacent Mines: 0', 24);
        this.levelText = this.add.bitmapText(625, 510, 'interfont', 'Level: ' + this.level, 24);
        this.scoreText = this.add.bitmapText(625, 540, 'interfont', 'Score: ' + this.score, 24);

        //  Controls: a Key's 'down' event fires once per press, never again while the key is held
        this.lastKey = this.time.now;

        this.cursors = this.input.keyboard.createCursorKeys();

        this.cursors.left.on('down', () => this.move(-1, 0));
        this.cursors.right.on('down', () => this.move(1, 0));
        this.cursors.up.on('down', () => this.move(0, -1));
        this.cursors.down.on('down', () => this.move(0, 1));

        //  Press D to show or hide the mines
        this.input.keyboard.addKey('D').on('down', () => this.mines.setVisible(!this.mines.visible));
    }

    move (x, y)
    {
        //  getTileAt returns null for a spot outside the map, so the player can't walk off its edge
        if (!this.playing || !this.layer.getTileAt(this.tx + x, this.ty + y))
        {
            return;
        }

        this.player.x += x * 25;
        this.player.y += y * 25;

        if (!this.checkMines())
        {
            this.updateMines();
        }
    }

    checkMines ()
    {
        //  The tile under the player. A Tile knows where it is in the map, in tiles and in pixels
        const tile = this.layer.getTileAtWorldXY(this.player.x, this.player.y);

        this.tx = tile.x;
        this.ty = tile.y;

        //  Every step is kept for the action replay
        this.history.push(tile);

        if (tile.index > 3)
        {
            //  A mine, or the fence
            this.gameOver();

            return true;
        }

        if (this.ty === 0)
        {
            //  They got through the gap in the top fence
            this.levelWon();

            return true;
        }

        if (tile.index === 3)
        {
            //  Rescued a frog!
            this.score += 500;
        }
        else if (tile.index === 2)
        {
            //  New ground
            this.scoreStep();
        }

        //  Mark the tile as uncovered, leaving a trail of dirt behind the player
        this.layer.putTileAt(1, this.tx, this.ty);

        return false;
    }

    scoreStep ()
    {
        //  The faster you stepped onto a new tile, the more it's worth
        const duration = this.time.now - this.lastKey;

        if (duration < 250)
        {
            this.score += 10;
        }
        else if (duration < 500)
        {
            this.score += 5;
        }
        else if (duration < 1000)
        {
            this.score += 2;
        }
        else
        {
            this.score += 1;
        }

        this.lastKey = this.time.now;
    }

    updateMines ()
    {
        //  The four tiles around the player. Any of them can be null at the edge of the map
        const around = [
            this.layer.getTileAt(this.tx, this.ty - 1),
            this.layer.getTileAt(this.tx, this.ty + 1),
            this.layer.getTileAt(this.tx - 1, this.ty),
            this.layer.getTileAt(this.tx + 1, this.ty)
        ];

        this.minesNear = around.filter((tile) => tile && tile.index > 3).length;

        if (this.minesNear === 0)
        {
            this.bubble.setVisible(false);
            this.bubbleText.setVisible(false);
        }
        else
        {
            this.bubble.setPosition(this.player.x, this.player.y - 32).setVisible(true);

            this.bubbleText.setPosition(this.bubble.x + 8, this.bubble.y - 4).setText(this.minesNear).setVisible(true);
        }

        this.scoreText.setText('Score: ' + this.score);
        this.minesText.setText('Adjacent Mines: ' + this.minesNear);
    }

    levelWon ()
    {
        this.playing = false;

        this.minesText.setText('Well Done! Level Complete!');

        this.bubble.setVisible(false);
        this.bubbleText.setVisible(false);

        this.mines.setVisible(true);

        //  Cover the path back up, ready for the replay to uncover it again
        this.layer.replaceByIndex(1, 2);

        this.time.delayedCall(1000, this.nextMove, [], this);
    }

    nextMove ()
    {
        if (this.history.length === 0)
        {
            this.levelComplete();

            return;
        }

        //  The oldest step comes off the front of the history
        const tile = this.history.shift();

        this.player.setPosition(tile.pixelX, tile.pixelY);

        this.layer.putTileAt(1, tile.x, tile.y);

        this.time.delayedCall(100, this.nextMove, [], this);
    }

    levelComplete ()
    {
        if (this.level === 4)
        {
            //  That was the last level
            this.scene.start('MainMenu');
        }
        else
        {
            //  Start this Scene again on the next level, keeping the score
            this.scene.restart({ level: this.level + 1, score: this.score });
        }
    }

    gameOver ()
    {
        this.playing = false;

        this.player.setVisible(false);
        this.bubble.setVisible(false);
        this.bubbleText.setVisible(false);

        this.mines.setVisible(true);

        this.minesText.setText('Game Over! Click to continue');

        this.input.once('pointerdown', () => this.scene.start('MainMenu'));
    }
}
