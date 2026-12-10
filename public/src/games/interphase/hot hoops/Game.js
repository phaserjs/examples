export default class Game extends Phaser.Scene
{
    constructor ()
    {
        super({
            key: 'Game',
            physics: {
                matter: {
                    //  300 pixels per second, per second: Matter's gravity of 1 is about 1000
                    gravity: { y: 0.3 },
                    //  On, so every body is given its debug colours, then hidden until you press D
                    debug: true
                }
            }
        });

        this.score = 0;
        this.scoreText;

        this.shotsLeft = 10;
        this.shotsLeftText;

        this.players;
        this.balls;

        this.board;
        this.basket;

        this.boardSpeed = 80;
        this.boardVelocity = 80;

        this.paused = false;
    }

    init ()
    {
        this.score = 0;
        this.shotsLeft = 10;
        this.boardVelocity = this.boardSpeed;
        this.paused = false;
    }

    create ()
    {
        //  Walls around all four edges of the screen. A shot that clears the board bounces off the top one
        this.matter.world.setBounds();

        this.matter.world.drawDebug = false;

        //  The backboard. Its body is the two sides of the net and the sensor, drawn in Physics Editor
        const shapes = this.cache.json.get('shapes');

        this.board = this.matter.add.image(400, 120, 'board', null, { shape: shapes.basket });

        this.board.setStatic(true);

        //  Matter puts a body's position at its centre of mass, and Phaser moves the image's origin there to match,
        //  so we place the board by the centre of its image instead
        Phaser.Display.Bounds.CenterOn(this.board, 400, 120);

        //  The balls are kept here and reused once they drop off the screen
        this.balls = this.add.group();

        //  The front of the net, drawn over the balls. Same size as the board, so the same origin lines them up
        this.basket = this.add.image(this.board.x, this.board.y, 'basket');
        this.basket.setOrigin(this.board.originX, this.board.originY);
        this.basket.setDepth(2);

        //  The team, 130 pixels apart, the middle player highest
        this.players = [
            this.add.sprite(60, 430, 'player', 'player1down'),
            this.add.sprite(190, 410, 'player', 'player2down'),
            this.add.sprite(320, 390, 'player', 'player3down'),
            this.add.sprite(450, 410, 'player', 'player4down'),
            this.add.sprite(580, 430, 'player', 'player5down')
        ];

        this.players.forEach((player, index) =>
        {
            player.setOrigin(0);
            player.setDepth(3);
            player.setName('player' + (index + 1));
            player.setInteractive();
            player.on('pointerdown', () => this.shoot(player));
        });

        this.scoreText = this.add.bitmapText(16, 0, 'fat-and-tiny', 'SCORE: 0', 32).setDepth(4);
        this.shotsLeftText = this.add.bitmapText(660, 0, 'fat-and-tiny', 'SHOTS: ' + this.shotsLeft, 32).setDepth(4);

        //  The board moves before every step of the physics, and every new contact comes through checkBall
        this.matter.world.on('beforeupdate', this.moveBoard, this);
        this.matter.world.on('collisionstart', this.checkBall, this);

        //  Press P to pause and resume the game
        this.input.keyboard.addKey('P').on('down', this.togglePause, this);

        //  Press D to toggle the debug display
        this.input.keyboard.addKey('D').on('down', this.toggleDebug, this);
    }

    togglePause ()
    {
        this.paused = !this.paused;

        if (this.paused)
        {
            this.matter.world.pause();
            this.tweens.pauseAll();
        }
        else
        {
            this.matter.world.resume();
            this.tweens.resumeAll();
        }
    }

    toggleDebug ()
    {
        this.matter.world.drawDebug = !this.matter.world.drawDebug;
        this.matter.world.debugGraphic.clear();
    }

    checkBall (event)
    {
        for (const pair of event.pairs)
        {
            //  The only sensor in the game is in the net, so a pair with a sensor in it is a ball reaching it
            if (!pair.isSensor)
            {
                continue;
            }

            //  One body is the sensor, so the ball is the other one
            let ball = pair.bodyA.gameObject;

            if (pair.bodyA.isSensor)
            {
                ball = pair.bodyB.gameObject;
            }

            if (ball.getVelocity().y < 0)
            {
                //  Ball is going UP through the net, so it's a foul
                ball.foul = true;
            }
            else if (!ball.foul)
            {
                this.score++;
                this.scoreText.setText('SCORE: ' + this.score);
            }
        }
    }

    shoot (player)
    {
        if (this.paused || this.shotsLeft === 0)
        {
            return;
        }

        let ball = this.balls.getFirstDead();

        if (ball)
        {
            //  Put a dropped ball back into play
            ball.setActive(true).setVisible(true);
            ball.setPosition(player.x + 80, player.y);

            this.matter.world.add(ball.body);
        }
        else
        {
            //  No friction: the ball can't spin, so any grip would let the moving net carry it along
            ball = this.matter.add.image(player.x + 80, player.y, 'ball', null, {
                shape: { type: 'circle', radius: 28 },
                restitution: 0.8,
                friction: 0,
                frictionAir: 0.002
            });

            ball.setFixedRotation();
            ball.setDepth(1);

            this.balls.add(ball);
        }

        ball.foul = false;

        //  Straight up at 520 pixels per second. Matter measures velocity in pixels per 60th of a second
        ball.setVelocity(0, -8.67);

        //  Jump, unless already in the air. A second jump started mid-air would leave the player floating
        if (!this.tweens.isTweening(player))
        {
            player.setFrame(player.name + 'up');

            this.tweens.add({
                targets: player,
                y: '-=32',
                duration: 250,
                ease: 'Sine.easeInOut',
                yoyo: true,
                onComplete: () => this.jumpOver(player)
            });
        }

        this.shotsLeft--;
        this.shotsLeftText.setText('SHOTS: ' + this.shotsLeft);
    }

    jumpOver (player)
    {
        player.setFrame(player.name + 'down');
    }

    moveBoard ()
    {
        //  The board is static, so Matter won't move it: we do, by boardVelocity / 60 pixels every step.
        //  Passing true lets Matter see it moving, so the net carries a ball it hits along with it
        this.matter.body.translate(this.board.body, { x: this.boardVelocity / 60, y: 0 }, true);

        if (this.board.x >= 715 && this.boardVelocity > 0)
        {
            this.boardVelocity = -this.boardSpeed;
        }
        else if (this.board.x <= 85 && this.boardVelocity < 0)
        {
            this.boardVelocity = this.boardSpeed;
        }
    }

    update ()
    {
        if (this.paused)
        {
            return;
        }

        this.balls.getMatching('active', true).forEach(this.checkY, this);

        //  The front of the net follows the board
        this.basket.setPosition(this.board.x, this.board.y);
    }

    checkY (ball)
    {
        if (ball.y > 550)
        {
            //  Out of play: hide it and take its body out of the world until it's shot again
            ball.setActive(false).setVisible(false);

            this.matter.world.remove(ball.body);

            if (this.shotsLeft === 0)
            {
                this.gameOver();
            }
        }
    }

    gameOver ()
    {
        this.scene.start('MainMenu');
    }
}
