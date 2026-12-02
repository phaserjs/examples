import Maze, { FRUITS } from './Maze.js';
import Pacman from './Pacman.js';
import Ghost from './Ghost.js';

//  Classic arcade Scatter / Chase wave timings (milliseconds)
const MODE_SCHEDULE = [
    { mode: 'scatter', duration: 7000 },
    { mode: 'chase', duration: 20000 },
    { mode: 'scatter', duration: 7000 },
    { mode: 'chase', duration: 20000 },
    { mode: 'scatter', duration: 5000 },
    { mode: 'chase', duration: 20000 },
    { mode: 'scatter', duration: 5000 },
    { mode: 'chase', duration: Infinity }
];

//  Spawn positions, release rules, and scatter corners for the 4 classic ghosts
const GHOST_ROSTER = [
    { name: 'blinky', startX: 224, startY: 232, startInHouse: false, releaseDelay: 0, releaseDots: 0, scatterTarget: { x: 25, y: 0 } },
    { name: 'pinky', startX: 224, startY: 280, startInHouse: true, releaseDelay: 600, releaseDots: 0, scatterTarget: { x: 2, y: 0 } },
    { name: 'inky', startX: 192, startY: 280, startInHouse: true, releaseDelay: 4500, releaseDots: 30, scatterTarget: { x: 27, y: 35 } },
    { name: 'clyde', startX: 256, startY: 280, startInHouse: true, releaseDelay: 9000, releaseDots: 60, scatterTarget: { x: 0, y: 35 } }
];

//  MainGame coordinates the Maze, Pacman, and Ghost modules along with global
//  ghost mode waves, frightened combos, HUD counters, and level transitions.

export default class MainGame extends Phaser.Scene
{
    constructor ()
    {
        super('MainGame');

        this.maze;
        this.pacman;
        this.ghosts = [];
        this.readyImage;

        this.scoreText;
        this.highScoreText;
        this.lifeIcons = [];
        this.levelFruitIcons = [];

        this.score = 0;
        this.highScore = 0;
        this.lives = 3;
        this.level = 1;
        this.baseSpeed = 112;

        this.state = 'ready';
        this.roundElapsed = 0;
        this.globalGhostMode = 'scatter';
        this.modeIndex = 0;
        this.modeTimer = 0;
        this.frightenedUntil = 0;
        this.ghostCombo = 0;
        this.freezeUntil = 0;
        this.chompToggle = false;
    }

    create ()
    {
        this.score = 0;
        this.highScore = this.registry.get('highscore') || 0;
        this.lives = 3;
        this.level = 1;
        this.lifeIcons = [];
        this.levelFruitIcons = [];

        //  Create core modular game objects
        this.maze = new Maze(this);
        this.pacman = new Pacman(this, this.maze, 224, 424);
        this.ghosts = GHOST_ROSTER.map((cfg) => new Ghost(this, this.maze, cfg));

        this.createHUD();
        this.startLevel(1);
    }

    createHUD ()
    {
        //  Top score bar
        this.add.bitmapText(16, 4, 'arcade', '1UP', 14).setTint(0xffffff).setDepth(10);
        this.scoreText = this.add.bitmapText(16, 24, 'arcade', '00', 14).setTint(0xffffff).setDepth(10);

        this.add.bitmapText(224, 4, 'arcade', 'HIGH SCORE', 14).setOrigin(0.5, 0).setTint(0xffffff).setDepth(10);
        this.highScoreText = this.add.bitmapText(224, 24, 'arcade', String(this.highScore).padStart(2, '0'), 14)
            .setOrigin(0.5, 0)
            .setTint(0xffffff)
            .setDepth(10);

        //  Bottom lives icons
        for (let i = 0; i < 4; i++)
        {
            const icon = this.add.image(34 + (i * 30), 560, 'sprites', 4).setScale(0.8).setDepth(10);
            this.lifeIcons.push(icon);
        }

        //  PLAYER ONE / READY! banner aligned over the ghost house
        this.readyImage = this.add.image(224, 280, 'ready').setDepth(20);
    }

    startLevel (levelNum)
    {
        this.level = levelNum;
        this.baseSpeed = Math.min(112 + ((this.level - 1) * 8), 152);

        this.maze.buildDots();
        this.updateLifeIcons();
        this.updateLevelFruitIcons();
        this.resetRound();
    }

    resetRound ()
    {
        this.state = 'ready';
        this.roundElapsed = 0;
        this.globalGhostMode = 'scatter';
        this.modeIndex = 0;
        this.modeTimer = 0;
        this.frightenedUntil = 0;
        this.ghostCombo = 0;
        this.freezeUntil = 0;

        this.maze.hideFruit();
        this.pacman.reset();

        for (const ghost of this.ghosts)
        {
            ghost.reset();
        }

        this.readyImage.setVisible(true);

        this.time.delayedCall(1500, () =>
        {
            if (this.state !== 'ready')
            {
                return;
            }

            this.readyImage.setVisible(false);
            this.state = 'playing';
            this.pacman.startMoving();
        });
    }

    checkPickups ()
    {
        const eaten = this.maze.consumeDotAt(this.pacman.x, this.pacman.y);

        if (eaten)
        {
            if (eaten.isPower)
            {
                this.addScore(50);
                this.sound.play('pellet', { volume: 0.45 });
                this.triggerFrightenedMode();
            }
            else
            {
                this.addScore(10);
                this.chompToggle = !this.chompToggle;
                this.sound.play('chomp', {
                    volume: 0.14,
                    detune: this.chompToggle ? -250 : 100
                });
            }

            //  Spawn classic bonus fruit at 70 and 170 dots eaten
            if (eaten.dotsEaten === 70 || eaten.dotsEaten === 170)
            {
                this.maze.spawnFruit(this.level);
            }

            if (eaten.cleared)
            {
                this.handleLevelClear();
                return;
            }
        }

        const fruitPoints = this.maze.tryCollectFruit(this.pacman.x, this.pacman.y);

        if (fruitPoints > 0)
        {
            this.addScore(fruitPoints);
            this.sound.play('eatFruit', { volume: 0.5 });
        }
    }

    triggerFrightenedMode ()
    {
        const duration = Math.max(2500, 7500 - ((this.level - 1) * 900));
        this.frightenedUntil = this.time.now + duration;
        this.ghostCombo = 0;

        for (const ghost of this.ghosts)
        {
            ghost.setFrightened(true);
        }
    }

    checkGhostCollisions ()
    {
        for (const ghost of this.ghosts)
        {
            if (ghost.mode === 'eaten' || ghost.mode === 'entering')
            {
                continue;
            }

            const dist = Phaser.Math.Distance.Between(
                this.pacman.x, this.pacman.y,
                ghost.sprite.x, ghost.sprite.y
            );

            if (dist < 13)
            {
                if (ghost.frightened)
                {
                    this.eatGhost(ghost);
                }
                else
                {
                    this.handlePacmanDeath();
                }

                return;
            }
        }
    }

    eatGhost (ghost)
    {
        const scores = [ 200, 400, 800, 1600 ];
        const scoreFrames = [ 110, 111, 112, 113 ];
        const idx = Math.min(this.ghostCombo, 3);

        this.ghostCombo++;
        this.addScore(scores[idx]);
        this.sound.play('eatGhost', { volume: 0.6 });

        ghost.setEaten();

        //  Classic arcade hit-pause showing the cyan point sprite (200 / 400 / 800 / 1600)
        const popup = this.add.image(ghost.sprite.x, ghost.sprite.y, 'sprites', scoreFrames[idx]).setDepth(18);

        this.pacman.setVisible(false);
        ghost.sprite.setVisible(false);
        this.freezeUntil = this.time.now + 380;

        this.time.delayedCall(380, () =>
        {
            popup.destroy();

            if (this.state === 'playing')
            {
                this.pacman.setVisible(true);
                ghost.sprite.setVisible(true);
            }
        });
    }

    handlePacmanDeath ()
    {
        this.state = 'dying';
        this.maze.hideFruit();

        for (const ghost of this.ghosts)
        {
            ghost.sprite.anims.stop();
        }

        this.pacman.anims.stop();
        this.sound.play('death', { volume: 0.6 });

        this.time.delayedCall(350, () =>
        {
            for (const ghost of this.ghosts)
            {
                ghost.sprite.setVisible(false);
            }

            this.pacman.playDeath(() =>
            {
                this.lives--;
                this.updateLifeIcons();

                this.time.delayedCall(600, () =>
                {
                    if (this.lives <= 0)
                    {
                        this.triggerGameOver();
                    }
                    else
                    {
                        this.resetRound();
                    }
                });
            });
        });
    }

    handleLevelClear ()
    {
        this.state = 'levelclear';
        this.maze.hideFruit();
        this.pacman.anims.stop();
        this.pacman.setFrame(2);

        for (const ghost of this.ghosts)
        {
            ghost.sprite.setVisible(false);
        }

        this.maze.flashClear(() => this.startLevel(this.level + 1));
    }

    triggerGameOver ()
    {
        this.state = 'gameover';

        if (this.score > this.highScore)
        {
            this.highScore = this.score;
            this.registry.set('highscore', this.highScore);
        }

        this.add.bitmapText(224, 328, 'arcade', 'GAME  OVER', 18)
            .setOrigin(0.5)
            .setTint(0xff2222)
            .setDepth(20);

        const prompt = this.add.bitmapText(224, 366, 'arcade', 'CLICK OR SPACE', 12)
            .setOrigin(0.5)
            .setTint(0xffffff)
            .setDepth(20);

        this.tweens.add({
            targets: prompt,
            alpha: 0.2,
            duration: 500,
            yoyo: true,
            repeat: -1
        });

        const returnToMenu = () => this.scene.start('MainMenu');

        this.time.delayedCall(500, () =>
        {
            this.input.once('pointerdown', returnToMenu);
            this.input.keyboard.once('keydown-SPACE', returnToMenu);
            this.input.keyboard.once('keydown-ENTER', returnToMenu);
        });
    }

    addScore (points)
    {
        this.score += points;
        this.scoreText.setText(String(this.score));

        if (this.score > this.highScore)
        {
            this.highScore = this.score;
            this.registry.set('highscore', this.highScore);
            this.highScoreText.setText(String(this.highScore));
        }
    }

    updateLifeIcons ()
    {
        const displayLives = Math.max(0, this.lives - 1);

        for (let i = 0; i < this.lifeIcons.length; i++)
        {
            this.lifeIcons[i].setVisible(i < displayLives);
        }
    }

    updateLevelFruitIcons ()
    {
        for (const icon of this.levelFruitIcons)
        {
            icon.destroy();
        }
        this.levelFruitIcons = [];

        const count = Math.min(this.level, 7);

        for (let i = 0; i < count; i++)
        {
            const levelIdx = Math.min((this.level - count + i), FRUITS.length - 1);
            const icon = this.add.image(422 - (i * 28), 560, 'sprites', FRUITS[levelIdx].frame)
                .setScale(0.75)
                .setDepth(10);

            this.levelFruitIcons.push(icon);
        }
    }

    updateGhostSchedule (time, delta)
    {
        //  End frightened mode when its timer expires
        if (this.frightenedUntil > 0 && time >= this.frightenedUntil)
        {
            this.frightenedUntil = 0;
            this.ghostCombo = 0;

            for (const ghost of this.ghosts)
            {
                ghost.setFrightened(false);
            }
        }

        //  Scatter / Chase wave timer pauses while ghosts are frightened
        if (this.frightenedUntil > 0)
        {
            return;
        }

        this.modeTimer += delta;
        const currentWave = MODE_SCHEDULE[this.modeIndex];

        if (this.modeTimer >= currentWave.duration)
        {
            this.modeTimer = 0;
            this.modeIndex = Math.min(this.modeIndex + 1, MODE_SCHEDULE.length - 1);
            this.globalGhostMode = MODE_SCHEDULE[this.modeIndex].mode;

            for (const ghost of this.ghosts)
            {
                if (ghost.mode === 'scatter' || ghost.mode === 'chase')
                {
                    ghost.mode = this.globalGhostMode;
                    ghost.reverseDirection();
                }
            }
        }
    }

    update (time, delta)
    {
        this.maze.updatePelletBlink(time);

        if (this.state !== 'playing' || time < this.freezeUntil)
        {
            return;
        }

        const dt = Math.min(delta, 40) / 1000;
        this.roundElapsed += delta;

        this.updateGhostSchedule(time, delta);

        this.pacman.move(dt, this.baseSpeed);
        this.checkPickups();

        if (this.state !== 'playing')
        {
            return;
        }

        for (const ghost of this.ghosts)
        {
            ghost.update(dt, this.roundElapsed, this.maze.dotsEaten);
        }

        this.checkGhostCollisions();
    }
}
