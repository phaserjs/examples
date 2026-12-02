import { TILE_SIZE, DIR_VECTORS, OPPOSITE } from './directions.js';

//  Pacman encapsulates the player character: keyboard input buffering,
//  sub-stepped tile-aligned corridor movement, instant 180-degree reversals,
//  warp tunnel wrapping, directional chomp animations, and death playback.

export default class Pacman extends Phaser.GameObjects.Sprite
{
    constructor (scene, maze, x, y)
    {
        super(scene, x, y, 'sprites', 2);

        scene.add.existing(this);

        this.maze = maze;
        this.spawnX = x;
        this.spawnY = y;

        this.setDepth(7);

        this.dir = 'left';
        this.nextDir = 'left';

        //  Bind both Arrow keys and WASD
        this.cursors = scene.input.keyboard.createCursorKeys();
        this.wasd = scene.input.keyboard.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.W,
            down: Phaser.Input.Keyboard.KeyCodes.S,
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D
        });
    }

    reset ()
    {
        this.setPosition(this.spawnX, this.spawnY);
        this.setVisible(true);
        this.anims.stop();
        this.setFrame(2);
        this.dir = 'left';
        this.nextDir = 'left';
    }

    startMoving ()
    {
        this.play('pac-left');
    }

    getTile ()
    {
        return {
            x: Phaser.Math.Clamp(Math.floor(this.x / TILE_SIZE), 0, 27),
            y: Phaser.Math.Clamp(Math.floor(this.y / TILE_SIZE), 0, 35)
        };
    }

    readInput ()
    {
        //  Buffer the desired turn so pressing a key slightly before a corner executes cleanly
        if (this.cursors.left.isDown || this.wasd.left.isDown)
        {
            this.nextDir = 'left';
        }
        else if (this.cursors.right.isDown || this.wasd.right.isDown)
        {
            this.nextDir = 'right';
        }
        else if (this.cursors.up.isDown || this.wasd.up.isDown)
        {
            this.nextDir = 'up';
        }
        else if (this.cursors.down.isDown || this.wasd.down.isDown)
        {
            this.nextDir = 'down';
        }
    }

    move (dt, speed)
    {
        this.readInput();

        //  Instant 180-degree reversal along the current corridor
        if (this.nextDir === OPPOSITE[this.dir])
        {
            this.dir = this.nextDir;
            this.playDirectionalAnim(this.dir);
        }

        //  Sub-step movement to <= 4px so lag spikes can never skip past a tile center
        let remaining = speed * dt;

        while (remaining > 0)
        {
            const step = Math.min(remaining, 4);
            remaining -= step;

            const vec = DIR_VECTORS[this.dir];
            const prevX = this.x;
            const prevY = this.y;
            const nextX = prevX + (vec.x * step);
            const nextY = prevY + (vec.y * step);

            const tx = Math.floor(prevX / TILE_SIZE);
            const ty = Math.floor(prevY / TILE_SIZE);
            const cx = (tx * TILE_SIZE) + 8;
            const cy = (ty * TILE_SIZE) + 8;

            const crossedCenterX = vec.x !== 0 && ((prevX <= cx && nextX >= cx) || (prevX >= cx && nextX <= cx));
            const crossedCenterY = vec.y !== 0 && ((prevY <= cy && nextY >= cy) || (prevY >= cy && nextY <= cy));
            const atCenter = Math.abs(prevX - cx) < 0.5 && Math.abs(prevY - cy) < 0.5;

            if (crossedCenterX || crossedCenterY || atCenter)
            {
                const distToCenter = Math.abs(cx - prevX) + Math.abs(cy - prevY);
                const leftover = Math.max(0, step - distToCenter);

                //  Attempt buffered perpendicular turn at the tile center first
                if (this.nextDir !== this.dir)
                {
                    const nv = DIR_VECTORS[this.nextDir];

                    if (this.maze.isWalkable(tx + nv.x, ty + nv.y))
                    {
                        this.dir = this.nextDir;
                        this.setPosition(cx + (nv.x * leftover), cy + (nv.y * leftover));
                        this.playDirectionalAnim(this.dir);
                        this.wrapTunnel();
                        continue;
                    }
                }

                //  Stop cleanly on the tile center if a wall lies directly ahead
                if (!this.maze.isWalkable(tx + vec.x, ty + vec.y))
                {
                    this.setPosition(cx, cy);
                    this.anims.pause();
                    return;
                }
            }

            this.setPosition(nextX, nextY);
            this.playDirectionalAnim(this.dir);
            this.wrapTunnel();
        }
    }

    playDirectionalAnim (dir)
    {
        const key = 'pac-' + dir;

        if (this.anims.currentAnim?.key !== key)
        {
            this.play(key);
        }
        else if (this.anims.isPaused)
        {
            this.anims.resume();
        }
    }

    wrapTunnel ()
    {
        if (this.x < -8)
        {
            this.x = 456;
        }
        else if (this.x > 456)
        {
            this.x = -8;
        }
    }

    playDeath (onComplete)
    {
        this.play('pac-death');
        this.once('animationcomplete', () =>
        {
            this.setVisible(false);

            if (onComplete)
            {
                onComplete();
            }
        });
    }
}
