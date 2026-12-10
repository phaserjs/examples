export default class Game extends Phaser.Scene
{
    constructor ()
    {
        super({
            key: 'Game',
            physics: {
                //  Arcade moves everything in the sea, Matter tows the skier behind the boat
                arcade: {},
                matter: {
                    gravity: { x: 0, y: 0 },
                    //  On, so the boat, skier and rope are given their debug colours, then hidden until you press D
                    debug: true
                }
            }
        });

        this.score = 0;
        this.scoreText;

        this.lives = 3;
        this.livesText;

        //  The push on the boat while a cursor key is held
        this.speed = 0.00042;
        this.lastKey = 0;
        this.ready = false;

        this.items;
        this.waves;
        this.itemDist = [ 'pole', 'pole', 'pole', 'rock', 'rock', 'rock', 'shark' ];
        this.itemInterval = { count: 0, min: 500, max: 1500 };

        this.boat;
        this.skier;
        this.rope;
        this.spring;
        this.ropeGraphics;
        this.line;
        this.emitter;

        this.boatBounds;
        this.skierBounds;

        this.cursors;
        this.debug;
        this.showDebug = false;
        this.paused = false;
    }

    init ()
    {
        this.score = 0;
        this.lives = 3;

        this.ready = false;
        this.lastKey = 0;

        this.itemInterval = { count: 0, min: 500, max: 1500 };

        this.showDebug = false;
        this.paused = false;
    }

    create ()
    {
        this.add.image(0, 0, 'sea').setOrigin(0);

        //  Bodies in the same negative collision group never collide, so the boat and skier can't bump into each other
        const group = this.matter.world.nextGroup(true);

        this.boat = this.matter.add.image(0, 0, 'boat');
        this.boat.setMass(1);
        this.boat.setFrictionAir(0.0115);
        this.boat.setFixedRotation();
        this.boat.setCollisionGroup(group);

        //  The skier is light, so the boat pulls him without slowing down, and drags in the water, so he doesn't swing for long
        this.skier = this.matter.add.image(0, 0, 'skier');
        this.skier.setMass(0.02);
        this.skier.setFrictionAir(0.05);
        this.skier.setFixedRotation();
        this.skier.setCollisionGroup(group);

        //  The tow rope: holds the back of the boat and the skier's hands 106 pixels apart
        this.rope = this.matter.add.constraint(this.boat, this.skier, 106, 1, {
            pointA: { x: -28, y: 0 },
            pointB: { x: 6, y: -1 }
        });

        //  A very weak spring to a point 140 pixels behind the boat, so after a swing the skier drifts back in line
        this.spring = this.matter.add.constraint(this.boat, this.skier, 0, 0.0001, {
            pointA: { x: -140, y: 0 }
        });

        //  The wake: 2 particles every 20ms, fanning out behind the boat
        this.emitter = this.add.particles(0, 0, 'water', {
            speedX: { min: -250, max: -100 },
            speedY: { min: -100, max: 100 },
            alpha: { start: 1, end: 0.2 },
            lifespan: 500,
            frequency: 20,
            quantity: 2
        });

        this.emitter.startFollow(this.boat, -16, 10);

        this.boatBounds = new Phaser.Geom.Rectangle(0, 0, 60, 10);
        this.skierBounds = new Phaser.Geom.Rectangle(0, 0, 30, 8);

        //  The things in the sea
        this.items = this.physics.add.group();

        //  Harmless eye candy: 8 rows of waves, 65 pixels deep, 8 waves in each
        this.waves = this.physics.add.group();

        const area = new Phaser.Geom.Rectangle(0, 80, 800, 65);

        for (let i = 1; i <= 8; i++)
        {
            for (let w = 0; w < 8; w++)
            {
                const p = area.getRandomPoint();
                const wave = this.waves.create(p.x, p.y, 'waves', Phaser.Math.Between(0, 2));

                wave.setOrigin(0, -1.5);
                wave.setDepth(wave.y);
                wave.setVelocityX(-120 + (i * -30));
            }

            area.y += 65;
        }

        //  The rope is drawn every frame, along this line
        this.line = new Phaser.Geom.Line();
        this.ropeGraphics = this.add.graphics().setDepth(1000);

        this.scoreText = this.add.bitmapText(16, 0, 'fat-and-tiny', 'SCORE: 0', 32).setDepth(1001);
        this.livesText = this.add.bitmapText(680, 0, 'fat-and-tiny', 'LIVES: ' + this.lives, 32).setDepth(1001);

        this.debug = this.add.graphics().setDepth(1002);
        this.matter.world.drawDebug = false;

        this.cursors = this.input.keyboard.createCursorKeys();

        //  Press P to pause and resume the game
        this.input.keyboard.addKey('P').on('down', this.togglePause, this);

        //  Press D to toggle the debug display
        this.input.keyboard.addKey('D').on('down', this.toggleDebug, this);

        //  Matter runs this before each of its steps, 60 a second, whatever the display's refresh rate
        this.matter.world.on('beforeupdate', this.updateBoat, this);

        this.bringBoatOn();
    }

    togglePause ()
    {
        this.paused = !this.paused;

        if (this.paused)
        {
            this.matter.world.pause();
            this.physics.pause();
            this.emitter.pause();
            this.time.paused = true;
        }
        else
        {
            this.matter.world.resume();
            this.physics.resume();
            this.emitter.resume();
            this.time.paused = false;
        }
    }

    toggleDebug ()
    {
        this.showDebug = !this.showDebug;

        this.matter.world.drawDebug = this.showDebug;
        this.matter.world.debugGraphic.clear();
    }

    bringBoatOn ()
    {
        this.ready = false;

        this.boat.setPosition(-64, 300);

        this.skier.setVisible(true);
        this.skier.setPosition(-264, 300);

        //  300 pixels per second. Matter measures velocity in pixels per 60th of a second
        this.boat.setVelocity(5, 0);
    }

    boatReady ()
    {
        this.ready = true;

        this.boat.setVelocity(0, 0);

        this.time.delayedCall(this.itemInterval.max, this.releaseItem, [], this);
    }

    releaseItem (x = 800, y = Phaser.Math.Between(80, 487))
    {
        const key = Phaser.Math.RND.pick(this.itemDist);

        //  Recycles an item that has left the screen, or makes a new one
        const item = this.items.get(x, y, key);

        item.setTexture(key);
        item.setOrigin(0);
        item.enableBody(true, x, y, true, true);

        if (key === 'shark')
        {
            item.setBodySize(32, 14, false).setOffset(0, 16);
        }
        else
        {
            item.setBodySize(16, 8, false).setOffset(0, 24);
        }

        //  Rows 65 pixels deep: each row down the screen moves 30 pixels a second faster
        const row = Phaser.Math.Snap.Floor(y, 65, 0, true);

        item.setVelocityX(-120 + (row * -30));
        item.setDepth(y);

        this.itemInterval.count++;

        //  Every 10 new items we'll speed things up a bit
        if (this.itemInterval.min > 100 && this.itemInterval.count % 10 === 0)
        {
            this.itemInterval.min -= 10;
            this.itemInterval.max -= 10;
        }

        //  Is the player idle? Then release another item directly towards them
        if ((this.time.now - this.lastKey) > 200)
        {
            this.lastKey = this.time.now;
            this.releaseItem(800, this.skier.y - 16);
        }
        else
        {
            this.time.delayedCall(Phaser.Math.Between(this.itemInterval.min, this.itemInterval.max), this.releaseItem, [], this);
        }
    }

    updateBoat ()
    {
        if (!this.ready)
        {
            return;
        }

        //  Keep the boat inside its part of the sea. Matter clears the forces after every step, so there are none to zero
        if (this.boat.x < 200)
        {
            this.boat.x = 200;
        }
        else if (this.boat.x > 750)
        {
            this.boat.x = 750;
        }

        if (this.boat.y < 100)
        {
            this.boat.y = 100;
        }
        else if (this.boat.y > 550)
        {
            this.boat.y = 550;
        }

        const force = { x: 0, y: 0 };

        if (this.cursors.left.isDown)
        {
            force.x = -this.speed;
            this.lastKey = this.time.now;
        }
        else if (this.cursors.right.isDown)
        {
            force.x = this.speed;
            this.lastKey = this.time.now;
        }

        if (this.cursors.up.isDown)
        {
            force.y = -this.speed;
            this.lastKey = this.time.now;
        }
        else if (this.cursors.down.isDown)
        {
            force.y = this.speed;
            this.lastKey = this.time.now;
        }

        this.boat.applyForce(force);

        //  Score based on their position on the screen: the lower the skier, the more each step is worth
        this.score += Phaser.Math.Snap.Floor(this.skier.y, 65, 0, true);
    }

    update ()
    {
        if (this.paused)
        {
            return;
        }

        if (!this.ready)
        {
            if (this.skier.visible)
            {
                if (this.boat.x >= 250)
                {
                    this.boatReady();
                }
            }
            else if (this.boat.x >= 832)
            {
                this.bringBoatOn();
            }
        }

        //  Everything in the sea is drawn in order of its y position, so the skier can pass behind a pole
        this.boat.setDepth(this.boat.y);
        this.skier.setDepth(this.skier.y);

        Phaser.Geom.Rectangle.CenterOn(this.boatBounds, this.boat.x + 4, this.boat.y + 8);
        Phaser.Geom.Rectangle.CenterOn(this.skierBounds, this.skier.x + 2, this.skier.y + 10);

        this.items.getMatching('active', true).forEach(this.checkItem, this);

        this.waves.getChildren().forEach(wave =>
        {
            if (wave.x < -32)
            {
                wave.x = Phaser.Math.Between(800, 864);
            }
        });

        this.scoreText.setText('SCORE: ' + this.score);

        this.drawRope();
        this.drawDebug();
    }

    checkItem (item)
    {
        if (item.x < -32)
        {
            item.disableBody(true, true);
        }
        else if (this.ready && Phaser.Geom.Intersects.RectangleToRectangle(this.skierBounds, item.body))
        {
            this.loseLife();
        }
    }

    loseLife ()
    {
        if (this.lives === 0)
        {
            this.gameOver();
        }
        else
        {
            this.lives--;

            this.livesText.setText('LIVES: ' + this.lives);

            this.ready = false;

            //  Kill the surfer!
            this.skier.setVisible(false);

            //  Hide the rope
            this.ropeGraphics.clear();

            //  Speed the boat away, at 600 pixels per second
            this.boat.setVelocity(10, 0);

            this.itemInterval.min += 200;
            this.itemInterval.max += 200;
        }
    }

    gameOver ()
    {
        this.scene.start('MainMenu');
    }

    drawRope ()
    {
        //  From the back of the boat to the skier's hands
        this.line.setTo(this.boat.x - 28, this.boat.y, this.skier.x + 6, this.skier.y - 1);

        if (this.skier.visible)
        {
            this.ropeGraphics.clear();
            this.ropeGraphics.lineStyle(1, 0xffffff, 1);
            this.ropeGraphics.strokeLineShape(this.line);
        }
    }

    drawDebug ()
    {
        this.debug.clear();

        if (!this.showDebug)
        {
            return;
        }

        this.debug.fillStyle(0x00ff00, 0.4);
        this.debug.fillRectShape(this.boatBounds);
        this.debug.fillRectShape(this.skierBounds);

        this.items.getMatching('active', true).forEach(item =>
        {
            this.debug.fillRect(item.body.x, item.body.y, item.body.width, item.body.height);
        });

        this.debug.fillStyle(0xffff00, 1);
        this.debug.fillRect(this.skier.x, this.skier.y, 2, 2);
    }
}
