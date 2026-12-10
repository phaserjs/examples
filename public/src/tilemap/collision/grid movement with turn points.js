//  Continuous movement through a tilemap maze. Press a direction early and the car
//  turns exactly at the centre of the next tile that opens that way.
//  Based on Phaser Coding Tips 5 (2015).

//  Phaser.UP, Phaser.DOWN, Phaser.LEFT, Phaser.RIGHT and Phaser.NONE are direction constants
const DIRECTIONS = [ Phaser.UP, Phaser.DOWN, Phaser.LEFT, Phaser.RIGHT ];

const HEADINGS = {
    [Phaser.UP]: { x: 0, y: -1, angle: 0, opposite: Phaser.DOWN },
    [Phaser.DOWN]: { x: 0, y: 1, angle: 180, opposite: Phaser.UP },
    [Phaser.LEFT]: { x: -1, y: 0, angle: -90, opposite: Phaser.RIGHT },
    [Phaser.RIGHT]: { x: 1, y: 0, angle: 90, opposite: Phaser.LEFT }
};

class Example extends Phaser.Scene
{
    floorTile = 15;
    dotTile = 22;

    speed = 150;
    threshold = 3;
    turnSpeed = 150;
    bufferTime = 200;

    marker = new Phaser.Math.Vector2();
    turnPoint = new Phaser.Math.Vector2();
    directions = {};

    current = Phaser.NONE;
    turning = Phaser.NONE;
    queued = Phaser.NONE;
    queuedTime = 0;

    demo = true;
    demoTile = null;
    demoDirection = Phaser.NONE;

    score = 0;
    round = 1;
    showSensors = true;

    preload ()
    {
        this.load.image('tiles', 'assets/tilemaps/tiles/gridtiles.png');
        this.load.tilemapTiledJSON('maze', 'assets/games/grid-movement/maze.json');
        this.load.image('car', 'assets/sprites/car.png');
    }

    create ()
    {
        const map = this.make.tilemap({ key: 'maze' });
        const tileset = map.addTilesetImage('gridtiles', 'tiles');

        this.layer = map.createLayer('Maze', tileset, 32, 48);

        //  A plain dot, drawn once into a texture
        const graphics = this.make.graphics({ add: false });

        graphics.fillStyle(0xffe27a);
        graphics.fillCircle(4, 4, 4);
        graphics.generateTexture('dot', 8, 8);
        graphics.destroy();

        //  Every dot tile becomes a dot sprite, centred on its tile, and the tile becomes floor
        const dots = this.layer.createFromTiles(this.dotTile, this.floorTile, { key: 'dot' });

        this.dots = this.physics.add.staticGroup(dots);

        //  Everything that isn't floor is wall
        this.layer.setCollisionByExclusion([ this.floorTile ]);

        const start = this.layer.getTileAt(11, 13);

        this.car = this.physics.add.sprite(start.getCenterX(), start.getCenterY(), 'car');

        //  The sensor view is drawn over everything, so the turn point shows on top of the car
        this.sensors = this.add.graphics();

        this.physics.add.collider(this.car, this.layer);
        this.physics.add.overlap(this.car, this.dots, this.eatDot, null, this);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');

        this.input.keyboard.addKey('SPACE').on('down', () =>
        {
            this.showSensors = !this.showSensors;
            this.legend.setVisible(this.showSensors);
        });

        this.createHud();

        this.move(Phaser.LEFT);
    }

    update (time)
    {
        //  Which tile is the car in?
        this.layer.worldToTileXY(this.car.x, this.car.y, true, this.marker);

        const x = this.marker.x;
        const y = this.marker.y;

        //  The four tiles around it, or null where there is no tile
        this.directions[Phaser.LEFT] = this.layer.getTileAt(x - 1, y);
        this.directions[Phaser.RIGHT] = this.layer.getTileAt(x + 1, y);
        this.directions[Phaser.UP] = this.layer.getTileAt(x, y - 1);
        this.directions[Phaser.DOWN] = this.layer.getTileAt(x, y + 1);

        this.readInput(time);

        //  Work the turn out afresh every frame, from the queued direction
        this.turning = Phaser.NONE;

        if (this.queued !== Phaser.NONE && this.queued !== this.current)
        {
            this.checkDirection(this.queued);
        }

        if (this.turning !== Phaser.NONE)
        {
            this.turn();
        }

        this.drawSensors();
    }

    readInput (time)
    {
        const pointer = this.input.activePointer;

        let held = Phaser.NONE;

        if (this.cursors.left.isDown || this.wasd.A.isDown)
        {
            held = Phaser.LEFT;
        }
        else if (this.cursors.right.isDown || this.wasd.D.isDown)
        {
            held = Phaser.RIGHT;
        }
        else if (this.cursors.up.isDown || this.wasd.W.isDown)
        {
            held = Phaser.UP;
        }
        else if (this.cursors.down.isDown || this.wasd.S.isDown)
        {
            held = Phaser.DOWN;
        }
        else if (pointer.isDown)
        {
            //  Steer towards the pointer, along whichever axis is further away
            const dx = pointer.worldX - this.car.x;
            const dy = pointer.worldY - this.car.y;

            if (Math.abs(dx) > Math.abs(dy))
            {
                held = (dx < 0) ? Phaser.LEFT : Phaser.RIGHT;
            }
            else
            {
                held = (dy < 0) ? Phaser.UP : Phaser.DOWN;
            }
        }

        if (held !== Phaser.NONE && this.demo)
        {
            this.demo = false;
            this.modeText.setText('ROUND ' + this.round);
        }

        if (this.demo)
        {
            held = this.pickDemoDirection();
        }

        if (held !== Phaser.NONE)
        {
            this.queued = held;
            this.queuedTime = time;
        }
        else if (time > this.queuedTime + this.bufferTime)
        {
            //  A released key stays queued for bufferTime ms, then it's forgotten
            this.queued = Phaser.NONE;
        }
    }

    checkDirection (turnTo)
    {
        const tile = this.directions[turnTo];

        //  No tile that way, or it is a wall: the car can't turn this way here
        if (!tile || tile.index !== this.floorTile)
        {
            return;
        }

        if (turnTo === HEADINGS[this.current].opposite)
        {
            //  Reversing needs no turn point, so do it now
            this.move(turnTo);
        }
        else
        {
            //  Turn when the car reaches the centre of the tile it's in
            const here = this.layer.getTileAt(this.marker.x, this.marker.y);

            this.turning = turnTo;
            this.turnPoint.set(here.getCenterX(), here.getCenterY());
        }
    }

    turn ()
    {
        //  The car rarely lands on the exact pixel, so close enough counts
        if (!Phaser.Math.Fuzzy.Equal(this.car.x, this.turnPoint.x, this.threshold) ||
            !Phaser.Math.Fuzzy.Equal(this.car.y, this.turnPoint.y, this.threshold))
        {
            return;
        }

        //  Snap the car, and its body, to the centre of the tile
        this.car.body.reset(this.turnPoint.x, this.turnPoint.y);

        this.move(this.turning);

        this.turning = Phaser.NONE;
    }

    move (direction)
    {
        const heading = HEADINGS[direction];

        this.car.setVelocity(heading.x * this.speed, heading.y * this.speed);

        //  Swing the car round to its new heading, the short way
        const rotate = Phaser.Math.Angle.ShortestBetween(this.car.angle, heading.angle);

        this.tweens.killTweensOf(this.car);

        this.tweens.add({
            targets: this.car,
            angle: this.car.angle + rotate,
            duration: this.turnSpeed
        });

        this.current = direction;
    }

    eatDot (car, dot)
    {
        this.dots.killAndHide(dot);
        dot.body.enable = false;

        this.score += 10;
        this.scoreText.setText('SCORE ' + this.score);

        if (this.dots.countActive() === 0)
        {
            this.time.delayedCall(500, () => this.refill());
        }
    }

    refill ()
    {
        const dots = this.dots.getChildren();

        for (const dot of dots)
        {
            dot.setActive(true).setVisible(true);
            dot.body.enable = true;
        }

        this.tweens.add({
            targets: dots,
            scale: { from: 0, to: 1 },
            duration: 300,
            delay: this.tweens.stagger(4)
        });

        this.round++;

        if (!this.demo)
        {
            this.modeText.setText('ROUND ' + this.round);
        }
    }

    pickDemoDirection ()
    {
        const here = this.layer.getTileAt(this.marker.x, this.marker.y);

        //  Choose once per tile, or again if the car has stopped against a wall
        if (here === this.demoTile && this.car.body.speed > 0)
        {
            return this.demoDirection;
        }

        const back = HEADINGS[this.current].opposite;

        const open = DIRECTIONS.filter(direction =>
        {
            const tile = this.directions[direction];

            return direction !== back && tile && tile.index === this.floorTile;
        });

        this.demoTile = here;
        this.demoDirection = (open.length > 0) ? Phaser.Utils.Array.GetRandom(open) : back;

        return this.demoDirection;
    }

    drawSensors ()
    {
        this.sensors.clear();

        if (!this.showSensors)
        {
            return;
        }

        for (const direction of DIRECTIONS)
        {
            const tile = this.directions[direction];

            if (!tile)
            {
                continue;
            }

            //  Green for floor, red for wall, and white for the way the car is heading
            let color = (tile.index === this.floorTile) ? 0x00ff00 : 0xff0000;

            if (direction === this.current)
            {
                color = 0xffffff;
            }

            this.sensors.fillStyle(color, 0.5);
            this.sensors.fillRect(tile.getLeft(), tile.getTop(), tile.width, tile.height);
        }

        if (this.turning !== Phaser.NONE)
        {
            this.sensors.fillStyle(0xffff00);
            this.sensors.lineStyle(2, 0x000000);
            this.sensors.fillCircle(this.turnPoint.x, this.turnPoint.y, 5);
            this.sensors.strokeCircle(this.turnPoint.x, this.turnPoint.y, 5);
        }
    }

    createHud ()
    {
        const hud = { fontFamily: 'monospace', fontSize: '16px', fontStyle: 'bold', color: '#ffe27a' };
        const small = { fontFamily: 'Arial', fontSize: '14px', color: '#ffffff', stroke: '#000000', strokeThickness: 4 };

        this.add.text(400, 24, 'Grid Movement', { fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);

        this.scoreText = this.add.text(32, 24, 'SCORE 0', hud).setOrigin(0, 0.5);
        this.modeText = this.add.text(768, 24, 'DEMO', hud).setOrigin(1, 0.5);

        this.legend = this.add.text(400, 546, 'Sensors:  green = open    red = wall    white = heading    yellow = turn point', small).setOrigin(0.5).setColor('#c8cde0');

        this.add.text(400, 570, 'Arrows / WASD / click to steer  •  SPACE to show or hide the sensors', small).setOrigin(0.5);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b0d1a',
    parent: 'phaser-example',
    pixelArt: true,
    physics: {
        default: 'arcade'
    },
    scene: Example
};

const game = new Phaser.Game(config);
