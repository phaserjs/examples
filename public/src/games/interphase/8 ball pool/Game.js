//  The frames of the balls sprite sheet. Frame 4 is the shadow every ball casts.
const RED = 0;
const YELLOW = 1;
const WHITE = 2;
const BLACK = 3;
const SHADOW = 4;

export default class Game extends Phaser.Scene
{
    constructor ()
    {
        super({
            key: 'Game',
            physics: {
                matter: {
                    //  We look down on the table, so there's no gravity
                    gravity: false,

                    //  Step the physics 240 times a second, four times Matter's usual 60, so a fast ball
                    //  can't jump right through another between two steps
                    runner: { fps: 240 },

                    //  The colours of the debug view. The game turns it off as it starts: press D to see it.
                    debug: {
                        renderFill: true,
                        fillOpacity: 0.6,
                        staticFillColor: 0x700000,
                        staticLineColor: 0xff2020,
                        sensorFillColor: 0x6a1b6a,
                        sensorLineColor: 0xc060c0,
                        fillColor: 0xd040d0,
                        lineColor: 0xffffff
                    }
                }
            }
        });
    }

    init ()
    {
        this.score = 0;
        this.speed = 0;
        this.resetting = false;
        this.paused = false;

        //  The cue comes back once the cue ball is slower than this. Matter measures speed in
        //  pixels per 60th of a second, whatever its step.
        this.allowShotSpeed = 0.33;
    }

    create ()
    {
        //  The table, with the cushions traced in Physics Editor as its body
        const shapes = this.cache.json.get('table');

        this.table = this.matter.add.image(0, 0, 'table', null, { shape: shapes['pool-table-physics-shape'] });

        //  Matter positions a body by its centre of mass, so line up the top-left of its bounds with the
        //  top-left of the screen instead. The shapes land where they were traced, and the image with them.
        this.matter.alignBody(this.table, 0, 0, Phaser.Display.Align.TOP_LEFT);

        //  The pockets: six circles that sense the balls without pushing them
        const pocket = { isStatic: true, isSensor: true, label: 'pocket' };

        this.pockets = [
            this.matter.add.circle(64, 80, 32, pocket),
            this.matter.add.circle(400, 80, 16, pocket),
            this.matter.add.circle(736, 80, 32, pocket),

            this.matter.add.circle(64, 528, 32, pocket),
            this.matter.add.circle(400, 528, 16, pocket),
            this.matter.add.circle(736, 528, 32, pocket)
        ];

        //  Ball shadows
        this.shadows = this.add.layer();

        //  The cushions sit above the shadow layer
        this.add.image(0, 0, 'cushions').setOrigin(0);

        //  The balls
        this.balls = this.add.group();

        //  Row 1 (5 balls)

        let y = 241;

        this.makeBall(200, y, RED);
        this.makeBall(200, y + 32, YELLOW);
        this.makeBall(200, y + 64, YELLOW);
        this.makeBall(200, y + 96, RED);
        this.makeBall(200, y + 128, YELLOW);

        //  Row 2 (4 balls)

        y = 257;

        this.makeBall(232, y, YELLOW);
        this.makeBall(232, y + 32, RED);
        this.makeBall(232, y + 64, YELLOW);
        this.makeBall(232, y + 96, RED);

        //  Row 3 (3 balls including black)

        y = 273;

        this.makeBall(264, y, RED);
        this.makeBall(264, y + 32, BLACK);
        this.makeBall(264, y + 64, YELLOW);

        //  Row 4 (2 balls)

        y = 289;

        this.makeBall(296, y, YELLOW);
        this.makeBall(296, y + 32, RED);

        //  Row 5 (single red ball)

        this.makeBall(328, 305, RED);

        //  The cue ball

        this.cueball = this.makeBall(576, 305, WHITE);

        //  Our placing cue ball and its shadow
        this.placeball = this.add.image(0, 0, 'balls', WHITE).setVisible(false);

        this.placeballShadow = this.add.image(0, 0, 'balls', SHADOW).setVisible(false);

        this.shadows.add(this.placeballShadow);

        this.placeRect = new Phaser.Geom.Rectangle(112, 128, 576, 352);

        //  Matter has no contact materials. When two bodies touch it gives the pair the higher of their
        //  two restitutions, so ball against ball is 0.9. A ball against a cushion gets 0.6, set on the
        //  pair as the contact starts, before Matter works out the bounce.
        this.table.on('collide', (cushion, ball, pair) =>
        {
            pair.restitution = 0.6;
        });

        //  The cue
        this.cue = this.add.image(0, 0, 'cue').setOrigin(0, 0.5);

        this.fill = this.add.image(0, 0, 'fill').setOrigin(0, 0.5);

        this.aimLine = new Phaser.Geom.Line(this.cueball.x, this.cueball.y, this.cueball.x, this.cueball.y);

        //  Score

        this.scoreText = this.add.bitmapText(16, 0, 'fat-and-tiny', 'SCORE: 0', 32);

        //  The debug view starts off
        this.matter.world.drawDebug = false;

        //  On the cloth, where no body is drawn over it
        this.debugText = this.add.text(582, 124, '', { fontFamily: 'monospace', fontSize: '16px', lineSpacing: 6 }).setVisible(false);

        //  Press P to pause and resume the game
        this.input.keyboard.addKey('P').on('down', this.togglePause, this);

        //  Press D to toggle the debug display
        this.input.keyboard.addKey('D').on('down', this.toggleDebug, this);

        this.input.on('pointerdown', this.takeShot, this);
    }

    togglePause ()
    {
        this.paused = !this.paused;

        if (this.paused)
        {
            this.matter.pause();
        }
        else
        {
            this.matter.resume();
        }

        this.time.paused = this.paused;
    }

    toggleDebug ()
    {
        const world = this.matter.world;

        world.drawDebug = !world.drawDebug;

        world.debugGraphic.clear();

        this.debugText.setVisible(world.drawDebug);
    }

    makeBall (x, y, color)
    {
        const ball = this.matter.add.image(x, y, 'balls', color, {
            shape: { type: 'polygon', sides: 64, radius: 13 },
            restitution: 0.9,
            friction: 0,
            frictionAir: 0.0085
        });

        ball.setFixedRotation();

        ball.setOnCollideWith(this.pockets, () => this.hitPocket(ball));

        this.balls.add(ball);

        //  Link the two sprites together
        ball.shadow = this.add.image(x + 4, y + 4, 'balls', SHADOW);

        this.shadows.add(ball.shadow);

        return ball;
    }

    takeShot ()
    {
        if (this.paused || this.speed > this.allowShotSpeed)
        {
            return;
        }

        this.updateCue();

        //  The further the pointer is from the cue ball, the harder the shot, up to a speed of 37
        let speed = Phaser.Geom.Line.Length(this.aimLine) / 9;

        if (speed > 37)
        {
            speed = 37;
        }

        //  The cue is drawn back towards the pointer, so the ball goes the other way
        const angle = Phaser.Geom.Line.Angle(this.aimLine);
        const velocity = this.cueball.getVelocity();

        this.cueball.setVelocity(velocity.x - Math.cos(angle) * speed, velocity.y - Math.sin(angle) * speed);

        this.cue.setVisible(false);
        this.fill.setVisible(false);
    }

    hitPocket (ball)
    {
        //  Cue ball reset
        if (ball === this.cueball)
        {
            this.resetCueBall();
        }
        else
        {
            ball.shadow.destroy();
            ball.destroy();

            this.score += 100;
            this.scoreText.setText('SCORE: ' + this.score);

            if (this.balls.getLength() === 1)
            {
                this.time.delayedCall(3000, this.gameOver, [], this);
            }
        }
    }

    resetCueBall ()
    {
        this.cueball.setVelocity(0, 0);

        //  Move it to a 'safe' area
        this.cueball.setPosition(16, 16);

        this.resetting = true;

        //  We hide the real cue ball and stick the place ball to the pointer
        this.cueball.setVisible(false);
        this.cueball.shadow.setVisible(false);

        const pointer = this.input.activePointer;

        this.placeball.setPosition(pointer.x, pointer.y).setVisible(true);
        this.placeballShadow.setPosition(this.placeball.x + 10, this.placeball.y + 10).setVisible(true);

        this.input.off('pointerdown', this.takeShot, this);
        this.input.on('pointerdown', this.placeCueBall, this);
    }

    placeCueBall ()
    {
        if (this.paused)
        {
            return;
        }

        //  Check it's not colliding with other balls

        const a = new Phaser.Geom.Circle(this.placeball.x, this.placeball.y, 13);
        const b = new Phaser.Geom.Circle(0, 0, 13);

        for (const ball of this.balls.getChildren())
        {
            if (ball !== this.cueball)
            {
                b.setPosition(ball.x, ball.y);

                if (Phaser.Geom.Intersects.CircleToCircle(a, b))
                {
                    //  No point going any further
                    return;
                }
            }
        }

        this.cueball.setPosition(this.placeball.x, this.placeball.y);
        this.cueball.setVelocity(0, 0);
        this.cueball.setVisible(true);
        this.cueball.shadow.setVisible(true);

        this.placeball.setVisible(false);
        this.placeballShadow.setVisible(false);

        this.resetting = false;

        this.input.off('pointerdown', this.placeCueBall, this);
        this.input.on('pointerdown', this.takeShot, this);
    }

    updateCue ()
    {
        const pointer = this.input.activePointer;

        this.aimLine.setTo(this.cueball.x, this.cueball.y, pointer.x, pointer.y);

        const angle = Phaser.Geom.Line.Angle(this.aimLine);

        this.cue.setPosition(this.cueball.x, this.cueball.y).setRotation(angle);
        this.fill.setPosition(this.cueball.x, this.cueball.y).setRotation(angle);

        //  Show as much of the fill as the aim line is long
        this.fill.setCrop(0, 0, Phaser.Geom.Line.Length(this.aimLine), 6);
    }

    update ()
    {
        if (this.paused)
        {
            return;
        }

        if (this.resetting)
        {
            const pointer = this.input.activePointer;

            this.placeball.x = Phaser.Math.Clamp(pointer.x, this.placeRect.left, this.placeRect.right);
            this.placeball.y = Phaser.Math.Clamp(pointer.y, this.placeRect.top, this.placeRect.bottom);

            this.placeballShadow.setPosition(this.placeball.x + 10, this.placeball.y + 10);
        }
        else
        {
            this.updateSpeed();
            this.updateCue();
        }

        //  Matter has already stepped by the time update runs, so the balls are where they'll be drawn
        for (const ball of this.balls.getChildren())
        {
            ball.shadow.setPosition(ball.x + 4, ball.y + 4);
        }

        if (this.matter.world.drawDebug)
        {
            this.debugText.setText([
                'speed: ' + this.speed.toFixed(2),
                'power: ' + Math.min(Phaser.Geom.Line.Length(this.aimLine) / 9, 37).toFixed(2)
            ]);
        }
    }

    updateSpeed ()
    {
        this.speed = this.cueball.body.speed;

        if (this.speed < this.allowShotSpeed && !this.cue.visible)
        {
            this.cue.setVisible(true);
            this.fill.setVisible(true);
        }
    }

    gameOver ()
    {
        this.scene.start('MainMenu');
    }
}
